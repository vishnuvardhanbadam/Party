'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const roster = require('../public/assets/avatars/manifest.json');
const sockets=[], pending=new Map(), storage=new Map(), kicked=[];
let seq=0;
class Socket {
  constructor(){ sockets.push(this); this.sent=[]; this.readyState=1; }
  recv(data){ this.onmessage({data:JSON.stringify(data)}); }
  send(data){ this.sent.push(JSON.parse(data)); }
  close(){this.readyState=3; this.onclose();}
}
const env=vm.createContext({
  JJ:{},location:{protocol:'http:',host:'test',search:''}, WebSocket:Socket, requestAnimationFrame(){},
  sessionStorage:{getItem:k=>storage.get(k), setItem:(k,v)=>storage.set(k,v)},
  setTimeout(fn){ pending.set(++seq,fn);return seq; },clearTimeout(id){pending.delete(id);}
});
env.window=env;
for(const file of ['shared/ui','shared/night','host/bots'])
  vm.runInContext(fs.readFileSync(__dirname+'/../public/'+file+'.js','utf8'),env);
env.JJ.manifest=roster;
env.JJ.byId=Object.fromEntries(roster.map(a=>[a.id,a]));
const portraits=roster.map(a=>env.JJ.av(a.id,64));
assert.equal(new Set(portraits).size,30);
assert.ok(portraits.every(h=>h.includes('class="poster"') && !h.includes('undefined')));
const practice=env.JJ.practice(m=>kicked.push(m.id), m=>assert.fail(m), ()=>{});
const state={room:'TEST',players:[{id:'human',name:'Guest',avatar:'cat'}]};
practice.sync(state);
practice.add(5);
for(const [i,socket] of sockets.entries()){
  socket.recv({t:'hello'});
  const join=socket.sent.shift();
  assert.equal(join.t,'join');
  assert.equal(join.room,'TEST');
  const id='b'+i;
  socket.recv({t:'joined',id,token:'token'+i});
  practice.sync(state); // Display still has the roster from before this join.
  assert.equal(practice.count,5);
  state.players.push({id,name:join.name,avatar:join.avatar});
}
practice.sync(state);
assert.equal(practice.count,5);
assert.equal(new Set(state.players.map(p=>p.avatar)).size,6);
const socket=sockets[0];
for(const [gameId,view,type] of [
  ['beans',{turn:1,targets:['human']},'vote'],
  ['room',{turn:1},'vote'],
  ['bluff',{turn:1,phase:'write'},'vote'],
  ['office',{phase:'answer',type:'quiz',opts:[1,2,3,4]},'choice'],
  ['mafia',{phase:'vote',targets:['human']},'vote'],
  ['antler',{phase:'ready',isHolder:true},'ready'],
  ['sketchy',{phase:'draw',isDrawer:true,word:'christmas tree'},'seg']
]){
  const m={t:'s',gameId,view:{...view,endsAt:1000}};
  socket.recv(m); socket.recv(m);
  for(const fn of pending.values()) fn();
  pending.clear();
  assert.ok(socket.sent.length && socket.sent.every(m=>m.d.type===type),gameId);
  if(type!=='seg') assert.equal(socket.sent.length,1);
  socket.sent=[];
}
practice.clear();
assert.deepEqual(kicked,['b0','b1','b2','b3','b4']);
assert.equal(practice.count,0);
assert.equal(pending.size,0);
console.log('30 portraits, practice joins, simulated moves in all seven games, and bot-only removal passed');
