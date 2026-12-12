'use strict';
const assert = require('node:assert/strict');
const {spawn} = require('node:child_process');
const {once} = require('node:events');
const {randomBytes,scryptSync} = require('node:crypto');
const fs = require('node:fs');
const {tmpdir} = require('node:os');
const {join} = require('node:path');
const WebSocket = require('ws');

const dir = fs.mkdtempSync(join(tmpdir(),'party-'));
const password = randomBytes(18).toString('hex');
const salt = randomBytes(16);
const env = {...process.env, PORT:'4261', PUBLIC_URL:'https://party.example',
  NODE_ENV:'production', PARTY_DB:join(dir,'test.sqlite'),
  HOST_PASSWORD_HASH:salt.toString('hex')+':'+scryptSync(password,salt,32).toString('hex')};
const base = '127.0.0.1:'+env.PORT;
let server;
async function start(){
  server=spawn(process.execPath,['server.js'],{env,stdio:['ignore','pipe','inherit']});
  await Promise.race([once(server.stdout,'data'),once(server,'exit').then(()=>{throw Error('Startup failed');})]);
}
async function stop(){
  if(server?.exitCode===null && !server.signalCode){
    server.kill();
    await once(server,'exit');
  }
}
function client(role='',origin=env.PUBLIC_URL){
  const ws=new WebSocket('ws://'+base+'/ws?role='+role,{origin,headers:{Host:'party.example'}});
  const inbox=[];
  ws.on('message',raw=>inbox.push(JSON.parse(raw)));
  return {ws,send:m=>ws.send(JSON.stringify(m)),async get(t,test=()=>true){
    for(let n=0;n<300;n++){
      const i=inbox.findIndex(m=>m.t===t && test(m));
      if(i>=0)return inbox.splice(i,1)[0];
      await new Promise(resolve=>setTimeout(resolve,10));
    }
    throw Error('Missing '+t+' for '+role);
  }};
}
async function login(){
  const host=client('host');
  assert.equal((await host.get('hostAuth')).setup,false);
  host.send({t:'login',password});
  await host.get('hostReady');
  return host;
}
async function run(){
  await start();
  assert.deepEqual(Object.keys(await (await fetch('http://'+base+'/api/info')).json()).sort(),['online','remote','title']);
  await Promise.all([client('host','https://other.example'),client('speaker')].map(async c=>{
    assert.equal((await once(c.ws,'close'))[0],1008);
  }));
  const host=await login();
  const {room}=await host.get('s');
  assert.match(room,/^[A-Z]{8}$/);
  assert.equal((await host.get('hostInfo')).info.joinUrl,env.PUBLIC_URL+'/?r='+room);
  const guest=client();
  assert.deepEqual(Object.keys(await guest.get('hello')).sort(),['online','t','title']);
  guest.send({t:'checkRoom',room:'WRONG'});
  assert.equal((await guest.get('err')).code,'room');
  guest.send({t:'checkRoom',room});
  await guest.get('roomReady');
  const seat={t:'join',room,name:'Taylor',avatar:'fox'};
  guest.send(seat);
  const {token}=await guest.get('joined');
  host.send({t:'pairPhone'});
  const invite=await host.get('phoneCode');
  assert.equal(invite.url,env.PUBLIC_URL+'/remote.html');
  const phone=client('remote');
  await phone.get('prompt');
  phone.send({t:'pair',code:invite.code});
  await phone.get('paired');
  const game='room';
  const config={items:['Have you ever lost your badge?'],rounds:1,seconds:25};
  const command={t:'saveSetup',game,config,revision:0};
  guest.send(command);
  host.send({t:'getSetup',game});
  const original=await host.get('gameSetup');
  assert.equal(original.revision,0);
  assert.ok(original.templates.length);
  phone.send({t:'phoneAction',action:command});
  assert.equal((await phone.get('gameSetup')).saved,true);
  host.send(command);
  assert.match((await host.get('gameSetup')).error,/changed/);
  host.send({t:'scene',id:'gifts'});
  host.send({t:'gift',revision:0,action:'add',gift:'Candles',owner:'Alex'});
  host.send({t:'gift',revision:1,action:'steal',id:1,who:'Sam'});
  await host.get('s',s=>s.gifts?.revision===2);
  assert.equal((await guest.get('s',s=>s.scene==='gifts')).gifts,undefined);
  host.send({t:'transport',action:'volume',value:41});
  host.send({t:'hostTrack',link:'https://youtu.be/abcdefghijk',action:'now'});
  await host.get('deck',m=>m.song?.video==='abcdefghijk');
  await stop();
  await start();
  const second=await login();
  const state=await second.get('s');
  assert.equal(state.mode,'lobby');
  assert.equal(state.gifts.events.at(-1).to,'Sam');
  assert.equal(state.games.find(g=>g.id===game).setup.count,1);
  second.send({t:'getSetup',game});
  assert.deepEqual((await second.get('gameSetup')).config.items,config.items);
  assert.equal(state.room,room);
  assert.equal(state.players[0].connected,false);
  assert.equal(state.players[0].token,undefined);
  assert.equal(state.playback.volume,41);
  assert.equal(state.playback.id,state.songs[0].id);
  await second.get('deck',m=>m.song?.video==='abcdefghijk');
  const returning=client();
  await returning.get('hello');
  returning.send(seat);
  assert.equal((await returning.get('err')).code,'name');
  returning.send({...seat,token});
  assert.equal((await returning.get('joined')).reclaimed,true);
  second.send({t:'newParty'});
  const fresh=await second.get('s',m=>m.room!==room);
  assert.equal(fresh.players.length+fresh.songs.length,0);
  const stranger=client();
  await stranger.get('hello');
  stranger.send(seat);
  assert.equal((await stranger.get('err')).code,'room');
  console.log('Online access, pairing, restart, player recovery, playback and invite rotation passed.');
}
run().finally(async()=>{await stop();fs.rmSync(dir,{recursive:true,force:true});});
