'use strict';
const assert=require('node:assert/strict');
const fs=require('fs');
const vm=require('vm');
const nodes={},players=[];
function element(){
  return {classList:{toggle(){}},append(){},replaceChildren(){},querySelector(name){return nodes[name] ||= element();}};
}
class Player {
  constructor(el,opts){this.opts=opts;this.events=opts.events;players.push(this);}
  playVideo(){this.played=true;}
  pauseVideo(){this.paused=true;}
  setVolume(v){this.volume=v;}
  unMute(){this.unmuted=true;}
  destroy(){this.destroyed=true;}
}
const env=vm.createContext({
  location:{search:'',origin:'http://localhost:3000'},YT:{Player},JJ:{},
  document:{createElement:element,body:element(),querySelector:()=>null,addEventListener(){}},
  setTimeout,clearTimeout,requestAnimationFrame(){}
});
env.window=env;
for(const file of ['shared/ui','shared/night','shared/party','host/deck']){
  vm.runInContext(fs.readFileSync(__dirname+'/../public/'+file+'.js','utf8'),env);
}
const roster=[100,100,50,30].map((score,i)=>({id:'p'+i,name:'P <'+i+'>',avatar:'fox',score,connected:true}));
const board=env.JJ.standings({players:roster,me:roster[1]});
assert.match(board,/You’re #1/);
assert.equal((board.match(/place-1"/g)||[]).length,2);
assert.match(board,/place-3"/);
assert.match(board,/P &lt;0&gt;/);
async function check(){
  const reports=[];
  const deck=env.JJ.createDeck(m=>reports.push(m));
  await deck.test(43);
  const check=players.pop();
  check.events.onReady();
  assert.ok(check.played);
  assert.equal(check.volume,43);
  check.events.onStateChange({data:1});
  nodes['[data-stop]'].onclick();
  assert.equal(reports.length,0);
  assert.ok(check.destroyed);
  const msg={song:{id:1,title:'First',video:'abcdefghijk'},volume:65,paused:false,command:1};
  await deck(msg);
  const first=players[0];
  await deck.test(30);
  assert.equal(players.length,1);
  assert.equal(first.destroyed,undefined);
  first.events.onReady();
  assert.equal(first.volume,65);assert.ok(first.played);
  first.events.onAutoplayBlocked();
  assert.equal(reports.at(-1).event,'blocked');
  nodes.button.onclick();assert.ok(first.unmuted);
  first.events.onStateChange({data:1});
  assert.equal(reports.at(-1).event,'playing');
  nodes['[data-expand]'].onclick();
  assert.equal(deck.expanded,true);
  assert.equal(players.length,1);
  assert.equal(first.destroyed,undefined);
  assert.equal(nodes['[data-expand]'].textContent,'Back to party');
  nodes['[data-expand]'].onclick();
  assert.equal(deck.expanded,false);
  deck.expand(true);
  assert.equal(first.destroyed,undefined);
  await deck({...msg,command:2,paused:true,volume:37});
  assert.equal(first.volume,37);assert.ok(first.paused);
  assert.equal(reports.at(-1).event,'paused');
  await deck({...msg,command:3});
  first.events.onStateChange({data:0});
  assert.equal(reports.at(-1).event,'ended');
  await deck({...msg,command:4,song:{id:2,title:'Next',video:'12345678901'}});
  assert.ok(first.destroyed);
  assert.equal(deck.expanded,true);
  const second=players[1];
  second.events.onReady();
  second.events.onError({data:101});
  first.events.onStateChange({data:0});
  assert.equal(reports.at(-1).event,'unavailable');
  assert.equal(reports.at(-1).id,2);
  await deck(null);
  assert.ok(second.destroyed);
  assert.equal(deck.expanded,false);
  console.log('Podium ties, turn controls and simulated YouTube player events passed');
}
check().catch(e=>{console.error(e);process.exitCode=1;});
