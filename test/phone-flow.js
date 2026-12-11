'use strict';
// Drive the actual display-side phone adapter against an isolated room.
const {spawn}=require('node:child_process');
const {once}=require('node:events');
const fs=require('node:fs');
const vm=require('node:vm');
const assert=require('node:assert/strict');
const {randomBytes}=require('node:crypto');
const WebSocket=require('ws');
const port=4257;
const address='127.0.0.1:'+port;
const password=randomBytes(16).toString('hex');
const sockets=[];
function client(role){
  const ws=new WebSocket('ws://'+address+'/ws?role='+role,{origin:'http://'+address});
  sockets.push(ws);
  const inbox=[];
  ws.on('message',raw=>inbox.push(JSON.parse(raw)));
  return {
    send:m=>ws.send(JSON.stringify(m)),ws,
    async wait(t,match=()=>true){
      for(let i=0;i<200;i++){
        const idx=inbox.findIndex(m=>m.t===t && match(m));
        if(idx>=0)return inbox.splice(idx,1)[0];
        await new Promise(r=>setTimeout(r,15));
      }
      throw Error('No matching '+t+' for '+role);
    }
  };
}
async function run(){
  const server=spawn(process.execPath,['server.js'],{
    cwd:__dirname+'/..',env:{...process.env,HOST_PASSWORD:password,PORT:port},
    stdio:['ignore','pipe','inherit']
  });
  try{
    await once(server.stdout,'data');
    const H={info:await (await fetch('http://'+address+'/api/info')).json(),sel:0};
    assert.equal(H.info.remote,true);
    const screen=client('host');
    await screen.wait('hostAuth');
    screen.send({t:'login',password});
    await screen.wait('hostReady');
    H.st=await screen.wait('s');
    const env={location:{hostname:'localhost'},document:{
      createElement:()=>({setAttribute(){}}),body:{append(){},classList:{toggle(){},contains(){return false;}}}
    },JJ:{scenes:require('../public/shared/scenes'),sound:{muted:false}}};
    vm.runInNewContext(fs.readFileSync(__dirname+'/../public/host/phone.js','utf8'),env);
    const deck={expanded:false,expand(on){this.expanded=on;}};
    const adapter=env.JJ.hostPhone({H,deck,send:screen.send,practice:{count:0},scenes:{},render(){adapter.sync();}});
    screen.ws.on('message',raw=>{
      const m=JSON.parse(raw);
      if(m.t==='s'){H.st=m;adapter.sync();}
      if(['phoneStatus','phoneAction'].includes(m.t))adapter.message(m);
    });
    screen.send({t:'pairPhone'});
    const {code,qr}=await screen.wait('phoneCode');
    assert.match(code,/^\d{6}$/);
    assert.match(qr,/<svg/);
    const phone=client('remote'),other=client('remote');
    await phone.wait('prompt');await other.wait('prompt');
    phone.send({t:'pair',code:H.st.room});
    assert.ok((await phone.wait('prompt')).error);
    phone.send({t:'pair',code});
    const {token}=await phone.wait('paired');
    await phone.wait('phoneState');
    other.send({t:'pair',code});
    assert.ok((await other.wait('prompt')).error);
    const act=action=>phone.send({t:'phoneAction',action});
    const view=async check=>(await phone.wait('phoneState',m=>check(m.data))).data;
    act({t:'scene',id:'music'});
    await view(s=>s.scene==='music');
    act({t:'transport',action:'volume',value:31});
    await view(s=>s.playback.volume===31);
    const pick=(video,action='now')=>({t:'hostTrack',action,title:'Track '+video,link:'https://youtu.be/'+video});
    const outsider=client('player');
    await outsider.wait('hello');
    outsider.send(pick('unauth00001'));
    act(pick('abcdefghijk'));
    const first=await screen.wait('deck',m=>m.song?.video==='abcdefghijk');
    const playing=await view(s=>s.playback.id===first.song.id);
    assert.equal(playing.songs.length,1);
    assert.equal(first.song.by,'Host');
    assert.equal(first.song.approved,true);
    act({t:'songSize',id:first.song.id,expanded:true});
    await view(s=>s.playback.expanded===true);
    assert.equal(deck.expanded,true);
    act({t:'songSize',id:first.song.id,expanded:false});
    await view(s=>s.playback.id===first.song.id && !s.playback.expanded);
    assert.equal(deck.expanded,false);
    screen.send(pick('12345678901','queue'));
    const queued=await view(s=>s.songs.length===2);
    assert.equal(queued.playback.id,first.song.id);
    act(pick('12345678901','queue'));
    await view(s=>s.toast?.text==='Already in the queue.');
    act(pick('ZXCVBNMASDF'));
    const now=await screen.wait('deck',m=>m.song?.video==='ZXCVBNMASDF');
    const switched=await view(s=>s.playback.id===now.song.id);
    assert.deepEqual(switched.songs.map(s=>s.video),['ZXCVBNMASDF','12345678901']);
    screen.send({t:'deckReport',id:now.song.id,command:now.command,event:'ended'});
    await screen.wait('deck',m=>m.song?.video==='12345678901');
    console.log('Direct host and paired-phone playback, guest restriction, duplicate prevention and queue order passed.');
    // The host phone keeps a regular player socket alongside its remote.
    const seat=client('player');
    const {room}=await seat.wait('hello');
    seat.send({t:'join',avatar:'reindeer',name:'Taylor',room});
    const hostPlayer=await seat.wait('joined');
    for(const avatar of ['penguin','fox']){
      const guest=client('player');
      const {room}=await guest.wait('hello');
      guest.send({t:'join',avatar,name:avatar,room});
      await guest.wait('joined');
    }
    const readyRoom=await view(s=>s.players.length===3);
    assert.ok(readyRoom.players.find(p=>p.id===hostPlayer.id)?.connected);
    act({t:'start',game:'bluff'});
    const controls=await view(s=>s.gameId==='bluff' && s.phase==='write');
    const privateCard=await seat.wait('s',m=>m.gameId==='bluff');
    assert.equal(typeof privateCard.view.truth,'boolean');
    assert.ok(!('truth' in H.st.view) && !('truth' in controls) && !('view' in controls));
    seat.send({t:'input',d:{type:'vote',turn:privateCard.view.turn,text:'Host seat test story'}});
    await seat.wait('s',m=>m.view?.locked);
    assert.ok(!JSON.stringify(H.st).includes('Host seat test story'));
    act({t:'end',game:'bluff'});
    await view(s=>s.mode==='scores');
    await seat.wait('s',m=>m.mode==='scores' && m.me.id===hostPlayer.id);
    console.log('One host player plus two guests started a game. The host submitted privately while retaining controls.');
    act({t:'pick',game:'antler'});
    await view(s=>s.mode==='picking'&&s.selected==='antler');
    act({t:'start',game:'antler'});
    const menu=await view(s=>s.gameId==='antler' && s.phase==='deck');
    const index=menu.controls.findIndex(c=>c.send.id==='office');
    assert.ok(index>=0,'Office deck can be selected from the phone');
    act({t:'control',index,label:menu.controls[index].label,game:'antler',phase:'deck'});
    const ready=await view(s=>s.phase==='ready');
    assert.ok(!('view' in ready) && !('word' in ready));
    act({t:'end',game:'antler'});
    await view(s=>s.mode==='scores');
    phone.ws.close();
    await once(phone.ws,'close');
    other.send({t:'pair',token});
    await other.wait('paired');
    await other.wait('phoneState',m=>m.data.mode==='scores');
    screen.send({t:'unpairPhone'});
    await other.wait('unpaired');
    other.send({t:'pair',token});
    assert.ok((await other.wait('prompt')).error);
    console.log('Phone pairing, exclusivity, scenes, audio, game selection, deck controls, scores, reconnect and revocation passed.');
  }finally{
    sockets.forEach(ws=>ws.terminate());
    server.kill();
  }
}
run().catch(e=>{console.error(e);process.exitCode=1;});
