'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const mafia = require('../games/mafia');
const antler = require('../games/antler');
const sketchy = require('../games/sketchy');
const players = Array.from({length:7},(_,i)=>({id:'p'+i,name:'Player '+i,avatar:'fox'}));
const scores = {};
const ctx = {
  isConnected:()=>true, sound(){}, toHost(){},
  addScore(id,n){ scores[id]=(scores[id]||0)+n; }
};
const skip = (game,state)=>game.onHostInput(ctx,state,{type:'skip'});
const get = id=>players.find(p=>p.id===id);
const ui = {JJ:{esc:s=>String(s).replaceAll('<','&lt;'),player:(_,id)=>get(id),timer:()=>'',av:()=>'',win:()=>''},HG:{},CG:{}};
ui.window=ui;
for(const game of [mafia,antler,sketchy]){
  assert.ok(game.templates.length>=10 && game.templates.every(t=>typeof t==='string'));
  for(const client of ['controller','host'])
    vm.runInNewContext(fs.readFileSync(__dirname+'/../public/'+client+'/games/'+game.id+'.js','utf8'),ui);
}
function render(game,s){
  const host = ui.HG[game.id].render(game.hostView(ctx,s),{players});
  assert.ok(host && !host.includes('<script>'));
  for(const me of players){
    const screen=ui.CG[game.id].render(game.playerView(ctx,s,me),{players,me});
    assert.ok(screen && !screen.includes('<script>'));
  }
  return host;
}
{
  const s=antler.init(ctx,players,{rounds:2,seconds:25,items:['<script>','Payroll','Out of office']});
  assert.equal(antler.hostView(ctx,s).decks.length,1);
  render(antler,s);
  antler.onHostInput(ctx,s,{type:'deck',id:'movies'});
  assert.equal(s.phase,'deck');
  antler.onHostInput(ctx,s,{type:'deck',id:'custom'});
  const holder=get(s.turns[0].holder);
  assert.equal(s.turns.length,2);
  skip(antler,s);skip(antler,s);
  assert.equal(s.total,25000);
  for(let i=0;i<3;i++){
    assert.ok(!JSON.stringify(antler.hostView(ctx,s)).includes(s.word));
    render(antler,s);
    antler.onInput(ctx,s,holder,{type:'ok',card:s.card-1});
    assert.equal(s.got.length,i);
    antler.onInput(ctx,s,holder,{type:'ok',card:s.card});
  }
  assert.equal(s.phase,'turnend');assert.equal(scores[holder.id],35);
  assert.equal(new Set(s.got).size,3);assert.equal(s.best,3);
  render(antler,s);
  skip(antler,s);antler.onHostInput(ctx,s,{type:'skipturn'});
  assert.equal(s.phase,'results');render(antler,s);
  const mixed=antler.init(ctx,players,{mix:true,mime:true,items:['Staff party']});
  antler.onHostInput(ctx,mixed,{type:'deck',id:'custom'});
  skip(antler,mixed);skip(antler,mixed);
  assert.equal(mixed.word,'Staff party');
  assert.match(render(antler,mixed),/Act it out/);
  assert.equal(antler.playerView(ctx,mixed,players[0]).mime,true);
}
{
  const mixed=sketchy.init(ctx,players,{mix:true,items:['Late lunch']});
  assert.equal(mixed.word,'Late lunch');
  const s=sketchy.init(ctx,players,{seconds:22,rounds:12,items:['<script>','東京タワー']});
  assert.equal(s.turns.length,12);
  const drawer=get(s.drawer), guesser=players.find(p=>p!==drawer);
  const first=s.word;
  render(sketchy,s);
  sketchy.onInput(ctx,s,guesser,{type:'swap'});assert.equal(s.word,first);
  sketchy.onInput(ctx,s,drawer,{type:'swap'});assert.notEqual(s.word,first);
  sketchy.onInput(ctx,s,drawer,{type:'swap'});assert.notEqual(s.word,first);
  skip(sketchy,s);assert.equal(s.total,22000);
  assert.ok(!sketchy.hostView(ctx,s).word && !sketchy.playerView(ctx,s,guesser).word);
  const hidden=()=>sketchy.hostView(ctx,s).mask.filter(ch=>ch==='_').length;
  const before=hidden();assert.ok(before>=5);
  sketchy.onHostInput(ctx,s,{type:'hint'});assert.equal(hidden(),before-1);
  sketchy.onInput(ctx,s,drawer,{type:'seg',sid:'pen',pts:[[0,0],[1,1]],c:'#8d4aba'});
  assert.equal(s.strokes[0].c,'#8d4aba');
  sketchy.onInput(ctx,s,drawer,{type:'undo'});assert.equal(s.npts,0);
  sketchy.onInput(ctx,s,guesser,{type:'guess',text:'!!!'});assert.ok(!s.solved[guesser.id]);
  sketchy.onInput(ctx,s,guesser,{type:'guess',text:s.word});assert.ok(s.solved[guesser.id]>0);
  render(sketchy,s);skip(sketchy,s);render(sketchy,s);
}
{
  const mixed=mafia.init(ctx,players,{mix:true,items:['Who called HR?']});
  assert.equal(mixed.nextPrompt(),'Who called HR?');
  const s=mafia.init(ctx,players,{seconds:55,grinches:3,items:['Where did it go?','<script>']});
  const role=r=>get(s.pids.find(id=>s.roles[id]===r));
  assert.equal(mafia.hostView(ctx,s).counts.grinch,2);
  const detective=role('detective'), thief=role('grinch'), villager=role('villager');
  render(mafia,s);skip(mafia,s);render(mafia,s);skip(mafia,s);
  mafia.onInput(ctx,s,detective,{type:'pick',id:thief.id});
  skip(mafia,s);skip(mafia,s);skip(mafia,s);
  assert.equal(s.phase,'discuss');assert.equal(s.total,55000);
  const old=s.prompt;mafia.onHostInput(ctx,s,{type:'prompt'});assert.notEqual(s.prompt,old);
  assert.equal(mafia.playerView(ctx,s,detective).notes[0].grinch,true);
  assert.ok(!mafia.playerView(ctx,s,villager).notes && !mafia.hostView(ctx,s).notes);
  assert.equal(mafia.playerView(ctx,s,villager).prompt,s.prompt);
  render(mafia,s);skip(mafia,s);
  mafia.onInput(ctx,s,villager,{type:'vote',id:thief.id});
  assert.equal(mafia.hostView(ctx,s).ballots,1);assert.ok(!mafia.hostView(ctx,s).votes);
  render(mafia,s);skip(mafia,s);render(mafia,s);
  assert.equal(mafia.hostView(ctx,s).votes[villager.id],thief.id);
}
{
  const narrator=players[0], online=new Set(players.map(p=>p.id)), awards=[], sounds=[];
  const context={...ctx,isConnected:id=>online.has(id),addScore:id=>awards.push(id),sound:e=>sounds.push(e)};
  const start=()=>mafia.init(context,players,{narrator:narrator.id,grinches:1,seconds:21,items:['Talk now','Try again']});
  const s=start();
  const view=(p=narrator)=>mafia.playerView(context,s,p);
  const host=()=>mafia.hostView(context,s);
  const role=name=>get(s.pids.find(id=>s.roles[id]===name));
  const thief=role('grinch'),detective=role('detective'),nurse=role('nurse'),villager=role('villager');
  const act=(p,d)=>mafia.onInput(context,s,p,d);
  const next=(action='next')=>act(narrator,{type:'narrate',step:s.step,action});
  assert.equal(s.pids.length,6);
  assert.ok(!s.roles[narrator.id] && !s.alive[narrator.id]);
  assert.equal(host().narratorName,narrator.name);
  assert.equal(host().narratorBox,false);
  assert.equal(host().narration,'');
  assert.ok(!host().roles && !host().roster && !view(villager).roster);
  assert.equal(view().roster.length,6);
  assert.match(ui.CG.mafia.render(view(),{players,me:narrator}),/Read aloud/);
  assert.doesNotMatch(render(mafia,s),/Type a custom announcement/);
  const cmd={type:'narrate',action:'next',step:s.step};
  act(thief,cmd); assert.equal(s.phase,'reveal');
  act(narrator,cmd); act(narrator,cmd);
  assert.equal(s.phase,'night_grinch');
  act(thief,{type:'pick',id:narrator.id});
  assert.ok(!s.night.grinch[thief.id]);
  act(thief,{type:'pick',id:villager.id});
  assert.equal(view().night.picks[thief.id],villager.id);
  assert.ok(!view(villager).night && !host().night?.picks);
  mafia.tick(context,s,s.endsAt+100000);
  assert.equal(s.phase,'night_grinch');
  next();act(detective,{type:'pick',id:thief.id});
  assert.equal(view().night.result,true);
  assert.ok(!view(villager).result);
  next();act(nurse,{type:'pick',id:villager.id});next();
  assert.equal(view().night.saved,true);
  next();assert.equal(s.phase,'discuss');
  const old=view().cue;
  next('prompt'); assert.notEqual(view().cue,old);
  const ends=s.endsAt;
  next('add');assert.equal(s.endsAt,ends+30000);
  mafia.tick(context,s,s.endsAt+10000);
  assert.equal(s.phase,'discuss');
  next();assert.equal(s.phase,'vote');
  act(narrator,{type:'vote',id:thief.id});
  act(villager,{type:'vote',id:narrator.id});
  assert.equal(host().ballots,0);
  act(villager,{type:'vote',id:thief.id});
  assert.equal(host().ballots,1);
  assert.equal(view().roster.find(p=>p.id===villager.id).choice,'voted');
  next();next();assert.equal(s.phase,'end');
  assert.ok(awards.length && !awards.includes(narrator.id));
  assert.equal(sounds.length,0);
  render(mafia,s);

  const fallback=start();
  mafia.onHostInput(context,fallback,{type:'auto'});
  assert.equal(fallback.narratorId,narrator.id);
  online.delete(narrator.id);
  const stalled=mafia.hostView(context,fallback);
  assert.equal(stalled.narratorOnline,false);
  assert.ok(stalled.controls.some(c=>c.send.type==='auto'));
  mafia.onHostInput(context,fallback,{type:'skip'});
  assert.equal(fallback.phase,'night_grinch');
  mafia.onHostInput(context,fallback,{type:'auto'});
  assert.equal(fallback.narratorId,null);
  assert.equal(mafia.playerView(context,fallback,narrator).phase,'wait');
  mafia.tick(context,fallback,fallback.endsAt+1);
  assert.equal(fallback.phase,'night_detective');
  console.log('Human narrator privacy, controls, ballot exclusion, scoring and offline recovery passed.');
}
console.log('Custom decks, turn counts, timers, streaks, sketches, private ballots and game views passed.');
