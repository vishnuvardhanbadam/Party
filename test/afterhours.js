'use strict';
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const roster = require('../public/assets/avatars/manifest.json');
const portraits = require('../scripts/office-pack.json');
const players = portraits.slice(0,4).map(({id:avatar}, i) => ({id:'id'+i, avatar, name:'<Guest '+i+'>'}));
assert.equal(new Set(roster.map(a=>a.id)).size, roster.length);
assert.deepEqual(roster.filter(a=>a.portrait), portraits);
for (const a of roster) assert.ok(fs.existsSync(__dirname+'/../public'+a.file));

function client(key) {
  const env = vm.createContext({ [key]:{}, location:{search:''}, requestAnimationFrame(){} });
  env.window = env;
  for (const file of ['ui','night','afterhours']) {
    vm.runInContext(fs.readFileSync(__dirname+'/../public/shared/'+file+'.js','utf8'),env);
  }
  env.JJ.byId = Object.fromEntries(roster.map(a=>[a.id,a]));
  for (const a of portraits) assert.match(env.JJ.av(a.id), /class="poster"/);
  return env[key];
}
const host = client('HG'), phone = client('CG');
for (const id of Object.keys(host)) {
  const game = require('../games/'+id);
  const ctx = { now:()=>100, rand:()=>0, shuffle:arr=>[...arr], isConnected:()=>true, sound(){}, addScore(){} };
  const s = game.init(ctx,players);
  const check = () => {
    const html = host[id].render(game.hostView(ctx,s),{st:{games:[game]},players});
    assert.ok(!html.includes('<Guest') && !html.includes('<script>'));
    for (const me of players) {
      const output = phone[id].render(game.playerView(ctx,s,me),{me,players});
      assert.ok(!output.includes('undefined') && !output.includes('<Guest') && !output.includes('<script>'));
    }
  };
  check();
  const vote = (i,params) => game.onInput(ctx,s,players[i],{type:'vote',turn:s.turn,...params});
  if (id==='bluff') {
    vote(0,{text:'<script>Oops</script>'});
    vote(1,{text:'Story two'});
    game.tick(ctx,s,s.endsAt);
    assert.equal(s.phase,'guess');
    check();
  } else if (id==='room') {
    vote(0,{yes:true,guess:101});
    vote(1,{yes:true,guess:-10});
    assert.equal(s.votes.size,0);
  } else {
    vote(0,{target:players[0].id});
    assert.equal(s.votes.size,0);
    vote(0,{target:players[1].id});
    vote(0,{target:players[2].id});
    assert.equal(s.votes.get(players[0].id),players[1].id);
    vote(1,{target:players[0].id});
  }
  game.tick(ctx,s,s.endsAt);
  assert.equal(s.phase,'reveal');
  assert.equal(s.votes.size,0);
  if (id==='beans' || id==='room') assert.equal(s.result.empty,true);
  check();
  console.log(game.name+' views, input validation and timeouts passed');
}
