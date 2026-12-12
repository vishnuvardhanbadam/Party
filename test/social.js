'use strict';
const assert = require('node:assert/strict');
const players = ['p1','p2','p3'].map(id=>({id,name:id}));
const scores = {};
let ended = false;
const ctx = {shuffle:a=>a.slice(),now:Date.now,isConnected:()=>true,rand:()=>0,sound(){},
  addScore(id,n){scores[id]=(scores[id]||0)+n;},end(){ended=true;}};
const act=(game,s,type)=>game.onHostInput(ctx,s,{type,turn:s.turn});
const ballot=(game,s,i,v)=>game.onInput(ctx,s,players[i],{type:'vote',turn:s.turn,...v});

for (const id of ['beans','room','bluff']) {
  const game = require('../games/'+id);
  assert(game.templates.length>=20);
  const mixed = game.init(ctx,players,{items:['Imported'],rounds:2,mix:true});
  assert.equal(mixed.prompt,'Imported');
  assert(game.templates.includes(mixed.deck[1]));
  ended=false;
  const s = game.init(ctx,players,{items:['First','Second'],seconds:45,rounds:3});
  assert.equal(s.prompt,'First');
  assert.equal(s.total,45000);
  act(game,s,'extend');
  act(game,s,'extend');
  assert.equal(s.total,60000);
  for(let i=0;i<2;i++){
    assert.equal(s.prompt,['First','Second'][i]);
    if (id==='bluff') {
      ballot(game,s,0,{text:'Secret'});
      ballot(game,s,1,{text:'Other'});
      ballot(game,s,2,{type:'pass'});
      game.tick(ctx,s,ctx.now());
      for(let story=0;story<2;story++) {
        players.forEach((_,p)=>ballot(game,s,p,{truth:false}));
        game.tick(ctx,s,ctx.now());
        const v=game.hostView(ctx,s);
        assert.equal(v.result.count,2);
        assert.equal(v.author,undefined);
        assert.equal(v.tries,undefined);
        assert.equal(game.playerView(ctx,s,players[story]).myStory,true);
        assert.equal(game.playerView(ctx,s,players[2]).hits,2*i+story+1);
        act(game,s,'next');
      }
    } else {
      players.forEach((_,p)=>ballot(game,s,p,id==='room'?{yes:p===0,guess:p?70:33}:{target:p?'p1':'p2'}));
      game.tick(ctx,s,ctx.now());
      assert.equal(game.hostView(ctx,s).guess,undefined);
      const v=game.playerView(ctx,s,players[1]);
      if(id==='room') assert.equal(v.guess,70);
      else assert.equal(v.hits,i+1);
      act(game,s,'next');
    }
  }
  assert(ended);
}
const game=require('../games/office');
const quiz={type:'quiz',prompt:'Lunch?',options:['A','B','C','D'],correct:2};
const memo={type:'memo',prompt:'We love ___'};
const s=game.init(ctx,players,{items:[quiz,memo],rounds:10,seconds:15});
const mode=mode=>game.onHostInput(ctx,s,{type:'mode',mode});
const advance=()=>game.advance(ctx,s);
assert.deepEqual(game.hostView(ctx,s).controls.map(c=>c.send.mode),['mix','quiz','memo']);
mode('feud');assert.equal(s.phase,'menu');
mode('mix');assert.equal(s.seq.length,2);
advance();
assert.equal(s.total,15000);
assert.equal(game.hostView(ctx,s).correct,undefined);
game.onInput(ctx,s,players[0],{type:'choice',i:s.r.opts.indexOf('C')});
advance();
assert(s.gs.p1>100 && s.gs.p1<=300);
advance();advance();advance();
assert.equal(s.r.type,'memo');
players.forEach(p=>game.onInput(ctx,s,p,{type:'text',text:'story '+p.name}));
advance();
players.forEach(p=>game.onInput(ctx,s,p,{type:'pick',i:(s.r.order.indexOf(p.id)+1)%3}));
advance();advance();
assert(game.hostView(ctx,s).memos.every(m=>m.winner && m.count===1 && !m.voters));
advance();assert.equal(s.phase,'final');
const only=game.init(ctx,players,{items:[memo]});
assert.deepEqual(Object.keys(only.modes),['memo']);
game.onHostInput(ctx,only,{type:'mode',mode:'memo'});
game.advance(ctx,only);game.advance(ctx,only);
game.tick(ctx,only,Date.now()+12000);
assert.equal(only.phase,'final');
console.log('Custom packs, multi-topic bluff, private results, timers, agenda filtering, ties and empty rounds passed.');
