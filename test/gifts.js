'use strict';
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const scenes=require('../public/shared/scenes');
const gifts=require('../public/shared/gifts');
let state=gifts.initial();
const errors=m=>gifts.apply(state,{revision:state.revision,...m},Date.now()).error;
const step=m=>{
  const before=JSON.stringify(state);
  const result=gifts.apply(state,{revision:state.revision,...m},Date.now());
  assert.equal(result.error,undefined);
  assert.equal(JSON.stringify(state),before);
  state=result.state;
};
assert.ok(errors({action:'undo'}));
assert.ok(errors({action:'add',gift:'  ',owner:'Vish'}));
assert.ok(errors({action:'add',gift:'Gift',owner:123}));
step({action:'add',gift:' Tea set ',owner:' Vish '});
assert.ok(errors({action:'add',gift:'tea set',owner:'Jules'}));
assert.ok(errors({action:'steal',id:1,who:'vish'}));
assert.ok(errors({action:'steal',id:99,who:'Jules'}));
assert.ok(errors({action:'steal',revision:0,id:1,who:'Jules'}));
step({action:'steal',id:1,who:'Jules',owner:'Spoof',gift:'Spoof'});
step({action:'steal',id:1,who:'Abby'});
assert.deepEqual(gifts.table(state),[{id:1,gift:'Tea set',owner:'Abby',count:2}]);
assert.equal(state.events[1].from,'Vish');
assert.equal(state.events[2].from,'Jules');
step({action:'undo'});
assert.deepEqual(gifts.table(state),[{id:1,gift:'Tea set',owner:'Jules',count:1}]);
step({action:'steal',gift:'Candle',owner:'Taylor',who:'Vish'});
assert.equal(gifts.table(state)[1].owner,'Vish');
assert.equal(state.events.at(-1).from,'Taylor');
step({action:'clear'});
assert.deepEqual(state.events,[]);
const timers=new Map(),sent=[];
const env=vm.createContext({
  JJ:{scenes,av:()=>"",esc:s=>String(s).replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;"),sceneFor:id=>scenes.find(scene=>scene.id===id),showScene(){}},
  document:{querySelector:()=>({addEventListener(){}}),createElement:()=>({setAttribute(){},addEventListener(){}}),body:{append(){},classList:{toggle(){}}}},
  setTimeout(fn,ms){assert.equal(ms,4200);timers.set(1,fn);return 1;},
  clearTimeout(id){timers.delete(id);}
});
for(const file of ['shared/gifts','host/scenes'])vm.runInContext(fs.readFileSync('public/'+file+'.js','utf8'),env);
const ui=env.JJ.sceneControls(m=>sent.push(m),()=>{});
const switchTo=scene=>{ui.sync({scene,room:'TEST',mode:'lobby',gifts:state});ui.apply('lobby');};
switchTo('gifts');
assert.match(ui.whiteElephant(),/Open a gift/);
assert.doesNotMatch(ui.controls(),/showQR/);
step({action:'add',gift:'<Mug>',owner:'<Alex>'});
switchTo('gifts');
assert.match(ui.whiteElephant(),/&lt;Mug&gt;/);
assert.equal(timers.size,0);
step({action:'steal',id:state.events[0].id,who:'Vish'});
switchTo('gifts');
assert.match(ui.whiteElephant(),/class="gift-reveal"/);
assert.match(ui.whiteElephant(),/from <strong>&lt;Alex&gt;/);
timers.get(1)();
assert.doesNotMatch(ui.whiteElephant(),/class="gift-reveal"/);
assert.match(ui.whiteElephant(),/1 steal/);
switchTo('music');
assert.equal(timers.size,0);
switchTo('gifts');
assert.match(ui.whiteElephant(),/Record a steal/);
assert.equal(sent.length,0);
console.log('White Elephant ownership, manual steals, history, undo, stale actions, reset and announcements passed');
