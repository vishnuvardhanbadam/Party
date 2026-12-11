'use strict';
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const scenes=require('../public/shared/scenes');
const timers=new Map();
const env=vm.createContext({
  JJ:{scenes,av:()=>"",esc:s=>s.replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;"),sceneFor:id=>scenes.find(scene=>scene.id===id),showScene(){}},
  document:{createElement:()=>({setAttribute(){},addEventListener(){}}),body:{append(){},classList:{toggle(){}}}},
  setTimeout(fn,ms){assert.equal(ms,3500);timers.set(1,fn);return 1;},
  clearTimeout(id){timers.delete(id);}
});
vm.runInContext(fs.readFileSync('public/host/scenes.js','utf8'),env);
const ui=env.JJ.sceneControls(()=>assert.fail('No gift events should reach the server'),()=>{});
const switchTo=scene=>{ui.sync({scene,room:'TEST',mode:'lobby'});ui.apply('lobby');};
switchTo('gifts');
assert.match(ui.whiteElephant(),/Who stole a gift/);
assert.doesNotMatch(ui.controls(),/showQR/);
assert.match(ui.whiteElephant([{name:'Vish',connected:true}]),/data-name="Vish"/);
ui.steal('   ');
assert.equal(timers.size,0);
ui.steal('  Vish  ');
const finish=timers.get(1);
assert.match(ui.whiteElephant().replace(/<[^>]+>/g,' '),/Vish\s+has used their\s+one steal!/);
ui.steal('Alex');
assert.equal(timers.get(1),finish);
assert.match(ui.whiteElephant(),/Vish/);
finish();
assert.match(ui.whiteElephant(),/Who stole a gift/);
ui.steal('<Alex>');
assert.match(ui.whiteElephant(),/&lt;Alex&gt;/);
switchTo('music');
assert.equal(timers.size,0);
switchTo('gifts');
assert.match(ui.whiteElephant(),/Who stole a gift/);
console.log('White Elephant animation, automatic reset and scene changes passed');
