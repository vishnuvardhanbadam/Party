'use strict';
// Use the actual display command handler with a small DOM fixture and two
// independent WebSocket clients. Neither test touches the live party.
const assert=require('node:assert/strict');
const {spawn}=require('node:child_process');
const {once}=require('node:events');
const fs=require('node:fs');
const vm=require('node:vm');
const WebSocket=require('ws');
const {randomBytes}=require('node:crypto');
const base=4186;
const sockets=[],children=[];
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function waitFor(fn,label){
  for(let i=0;i<200;i++){const v=fn();if(v)return v;await sleep(15);}
  throw new Error('Timed out on '+label);
}
async function start(file,env){
  const proc=spawn(process.execPath,[file],{env:{...process.env,PORT:base,ROOM:'DUAL',...env},stdio:['ignore','pipe','inherit']});
  children.push(proc);
  await once(proc.stdout,'data');
}
function socket(role,extra=0){
  const ws=new WebSocket('ws://127.0.0.1:'+(base+extra)+'/ws?role='+role,{origin:'http://127.0.0.1:'+base});
  sockets.push(ws);
  const pending=[];
  ws.on('message',data=>pending.push(JSON.parse(data)));
  return {ws,pending,send:m=>ws.send(JSON.stringify(m)),read:(type,match=()=>true)=>waitFor(()=>{
    const i=pending.findIndex(m=>m.t===type && match(m));
    if(i>=0)return pending.splice(i,1)[0];
  },type)};
}
function screen(host,state){
  const JJ={scenes:require('../public/shared/scenes'),sound:{muted:false}};
  const env={JJ,location:{hostname:'localhost'},document:{createElement:()=>({setAttribute(){}}),body:{append(){},classList:{contains:()=>false,toggle(){}}}}};
  vm.runInNewContext(fs.readFileSync('public/host/phone.js','utf8'),env);
  const H={st:state,info:{remote:true},sel:0};
  const ui=JJ.hostPhone({H,send:host.send,practice:{count:0},scenes:{},render(){}});
  return {ui,H};
}
async function pair(display,extra){
  const phone=socket('remote',extra),other=socket('remote',extra);
  await phone.read('prompt');await other.read('prompt');
  other.send({t:'phoneAction',action:{t:'lobby'}});
  display.send({t:'pairPhone'});
  const invite=await display.read('phoneCode');
  assert.match(invite.code,/^\d{6}$/);
  assert.match(invite.qr,/<svg/);
  assert.ok(invite.url.endsWith('/remote.html'));
  phone.send({t:'pair',code:'000000'});
  assert.ok((await phone.read('prompt')).error);
  phone.send({t:'pair',code:invite.code});
  const auth=await phone.read('paired');
  const status=await display.read('phoneStatus',m=>m.paired);
  other.send({t:'pair',code:invite.code});
  assert.ok((await other.read('prompt')).error);
  assert.ok(!display.pending.some(m=>m.t==='phoneAction'));
  return {phone,status,token:auth.token,other};
}
async function run(){
  const password=randomBytes(16).toString('hex');
  await start('server.js',{HOST_PASSWORD:password});
  await start('lib/remote.js',{});
  const baseUrl='http://127.0.0.1:'+base;
  for(const page of ['/remote.html','/remote','/host/phone.js','/host/remote.js','/host/remote.css']){
    assert.equal((await fetch(baseUrl+page)).status,200);
  }
  const host=socket('host'),guest=socket('guest');
  await host.read('hostAuth');host.send({t:'login',password});
  await host.read('hostReady');
  const first=await host.read('s');
  const {H,ui}=screen(host,first);
  const {phone,other,token,status}=await pair(host,0);
  ui.message(status);
  const data=(await phone.read('phoneState')).data;
  assert.equal(data.room,'DUAL');assert.equal(data.games.length,7);
  assert.ok(!('view' in data));
  async function press(client,action){
    client.send({t:'phoneAction',action});
    ui.message(await host.read('phoneAction'));
  }
  await press(phone,{t:'scene',id:'gifts'});
  H.st=await host.read('s',s=>s.scene==='gifts');
  ui.sync();
  await phone.read('phoneState',m=>m.data.scene==='gifts');
  await press(phone,{t:'gift',action:'add',revision:0,gift:'Mug',owner:'Vish'});
  H.st=await host.read('s',s=>s.gifts?.revision===1);
  ui.sync();
  await press(phone,{t:'gift',action:'steal',revision:1,id:1,who:'Alex'});
  H.st=await host.read('s',s=>s.gifts?.revision===2);
  ui.sync();
  const event=(await phone.read('phoneState',m=>m.data.gifts?.revision===2)).data.gifts.events.at(-1);
  assert.deepEqual([event.gift,event.from,event.to],['Mug','Vish','Alex']);
  await press(phone,{t:'pick',game:'mafia'});
  H.st=await host.read('s',m=>m.mode==='picking');
  assert.equal(H.st.games[H.sel].id,'mafia');
  guest.send({t:'song',room:'DUAL',title:'Test',link:'https://youtu.be/abcdefghijk'});
  H.st=await host.read('s',s=>s.songs.length===1);
  ui.sync();
  const queued=await phone.read('phoneState',m=>m.data.songs.length===1);
  await press(phone,{t:'songDecision',id:queued.data.songs[0].id,action:'approve'});
  const deck=await host.read('deck',d=>d.song);
  assert.equal(deck.song.video,'abcdefghijk');
  assert.ok(!phone.pending.some(m=>m.t==='deck'||m.t==='s'));
  assert.ok(!other.pending.some(m=>m.t==='phoneState'));
  phone.ws.terminate();
  const back=socket('remote');
  await back.read('prompt');back.send({t:'pair',token});
  const fresh=await back.read('paired');assert.notEqual(fresh.token,token);
  ui.message(await host.read('phoneStatus',m=>m.paired));
  await back.read('phoneState');
  await press(back,{t:'transport',action:'pause',id:deck.song.id});
  await host.read('deck',m=>m.paused);
  back.send({t:'unpair'});await back.read('unpaired');
  await host.read('phoneStatus',m=>!m.paired);
  back.send({t:'pair',token:fresh.token});assert.ok((await back.read('prompt')).error);
  host.send({t:'transport',action:'resume',id:deck.song.id});
  await host.read('deck',m=>m.song&&!m.paused);
  const bridge=socket('display',1);
  await once(bridge.ws,'open');
  const fallback=await pair(bridge,1);
  fallback.phone.send({t:'phoneAction',action:{t:'scores'}});
  assert.equal((await bridge.read('phoneAction')).action.t,'scores');
  bridge.ws.terminate();await fallback.phone.read('unpaired');
  console.log('Phone pairing, one-phone limit, guest separation, scenes, steals, game selection, playback routing, reconnect, disconnect and live-room bridge passed');
}
run().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>{
  for(const ws of sockets)ws.terminate();
  for(const child of children)child.kill();
});
