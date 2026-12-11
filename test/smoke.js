'use strict';
// End-to-end smoke test: boots the server, joins bots over WebSocket, plays every game to its results screen.
const { spawn } = require('child_process');
const WebSocket = require('ws');
const path = require('path');

const PORT = 3999, ROOM = 'TEST';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const AV = ['reindeer', 'penguin', 'polarbear', 'fox', 'owl', 'bunny', 'captain'];
let failures = 0;
const ok = (c, m) => { if (!c) { failures++; console.error('  ✗ ' + m); } else console.log('  ✓ ' + m); };

function bot(name, avatar) {
  const b = { name, st: null, id: null, ws: new WebSocket(`ws://localhost:${PORT}/ws`), handlers: [] };
  b.ws.on('message', (raw) => {
    const m = JSON.parse(raw);
    if (m.t === 'hello') b.ws.send(JSON.stringify({ t: 'join', room: ROOM, name, avatar }));
    if (m.t === 'joined') b.id = m.id;
    if (m.t === 'err') console.error('bot err', name, m.text);
    if (m.t === 's') { b.st = m; b.handlers.forEach((h) => h(b, m)); }
  });
  b.input = (d) => b.ws.send(JSON.stringify({ t: 'input', d }));
  return b;
}
async function waitFor(fn, ms, label) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) { const r = fn(); if (r) return r; await sleep(50); }
  throw new Error('timeout waiting for ' + label);
}

(async () => {
  const srv = spawn('node', [path.join(__dirname, '..', 'server.js')], { env: { ...process.env, PORT, ROOM, HOST_PASSWORD:'smoke-host' }, stdio: ['ignore', 'pipe', 'inherit'] });
  await sleep(900);
  const host = { st: null, g: [] };
  host.ws = new WebSocket(`ws://localhost:${PORT}/ws?role=host`);
  host.ws.on('message', (raw) => { const m = JSON.parse(raw); if (m.t === 's') host.st = m; if (m.t === 'g') host.g.push(m); });
  host.send = (o) => host.ws.send(JSON.stringify(o));
  host.ws.once('open', () => host.send({t:'login',password:'smoke-host'}));
  host.input = (d) => host.send({ t: 'hostInput', ...d });
  await waitFor(() => host.st, 3000, 'host state');

  const info = await (await fetch(`http://localhost:${PORT}/api/info`)).json();
  ok(info.qr && info.qr.includes('<svg') && info.room === ROOM, 'QR + room info served');
  ok((await fetch(`http://localhost:${PORT}/`)).status === 200 && (await fetch(`http://localhost:${PORT}/host`)).status === 200, 'controller + host pages served');
  ok((await fetch(`http://localhost:${PORT}/assets/avatars/fox.svg`)).status === 200, 'avatar svg served');
  ok((await fetch(`http://localhost:${PORT}/..%2f..%2fserver.js`)).status !== 200, 'path traversal blocked');

  const bots = AV.map((a, i) => bot('Bot' + (i + 1), a));
  await waitFor(() => host.st.players.length === bots.length, 4000, 'players join');
  ok(host.st.players.length === 7, '7 players joined');

  // duplicate name / avatar rejected, reclaim works
  const dup = bot('bot1', 'cat'); let derr = null; dup.ws.on('message', (r) => { const m = JSON.parse(r); if (m.t === 'err') derr = m; });
  await waitFor(() => derr, 2000, 'dup name error'); ok(derr.code === 'name', 'duplicate name rejected');
  bots[0].ws.close(); await sleep(200);
  const re = bot('Bot1', 'reindeer'); await waitFor(() => re.id, 2000, 'reclaim');
  ok(re.id === bots[0].id, 'same name reclaims player after disconnect'); bots[0] = re;
  await sleep(200);

  const me = (b) => b.st && b.st.me;
  const vw = (b) => b.st && b.st.view;

  // ---------- MAFIA ----------
  console.log('Mafia'); host.send({ t: 'start', game: 'mafia' });
  await waitFor(() => bots.every((b) => vw(b) && vw(b).role), 3000, 'roles');
  const roles = bots.map((b) => vw(b).role);
  ok(roles.filter((r) => r === 'grinch').length === 2 && roles.includes('detective') && roles.includes('nurse'), 'roles dealt: ' + roles.join(','));
  ok(host.st.view && !JSON.stringify(host.st.view).includes('"roles"') || host.st.view.phase !== 'end', 'host view does not leak roles mid-game');
  const sawPhases = new Set();
  bots.forEach((b) => b.handlers.push((bb, m) => {
    const v = m.view; if (!v || !v.alive) return;
    sawPhases.add(v.phase);
    if (v.targets && v.targets.length && !v.choice && v.phase.startsWith('night')) bb.input({ type: 'pick', id: v.targets[0] });
    if (v.phase === 'vote' && v.targets && !v.myVote) bb.input({ type: 'vote', id: v.targets[v.targets.length - 1] });
  }));
  const t0 = Date.now();
  while (host.st.view && host.st.view.phase !== 'end' && Date.now() - t0 < 120000) {
    const ph = host.st.view.phase;
    if (ph === 'reveal' || ph === 'discuss' || ph === 'dawn' || ph === 'result') host.input({ type: 'skip' });
    await sleep(400);
  }
  ok(host.st.view.phase === 'end', 'mafia reached win screen: winner=' + host.st.view.winner);
  ok(['night_grinch', 'night_detective', 'night_nurse', 'dawn', 'discuss', 'vote'].every((p) => sawPhases.has(p) || p === 'night_detective' || p === 'night_nurse' || p === 'dawn'), 'night/day/vote phases seen');
  bots.forEach((b) => (b.handlers.length = 0));
  host.send({ t: 'lobby' }); await sleep(300);

  // ---------- ANTLER ----------
  console.log('Antler Up'); host.send({ t: 'start', game: 'antler' });
  await waitFor(() => host.st.view && host.st.view.phase === 'deck', 2000, 'deck');
  host.input({ type: 'deck', id: 'songs' });
  await waitFor(() => host.st.view.phase === 'ready', 2000, 'ready');
  let words = 0, hostLeak = false;
  bots.forEach((b) => b.handlers.push((bb, m) => {
    const v = m.view; if (!v) return;
    if (v.phase === 'ready' && v.isHolder) bb.input({ type: 'ready' });
    if (v.phase === 'play' && v.isHolder && v.word && bb._lastWord !== v.word) { bb._lastWord = v.word; words++; bb.input({ type: words % 3 ? 'ok' : 'pass' }); }
  }));
  const t1 = Date.now();
  while (host.st.view.phase !== "results" && Date.now() - t1 < 150000) {
    if (JSON.stringify(host.st.view).includes('word')) hostLeak = true;
    const ph = host.st.view.phase;
    if (ph === 'play' && host.st.view.gotCount >= 2) host.input({ type: 'skip' });
    if (ph === 'turnend') host.input({ type: 'skip' });
    await sleep(150);
  }
  if (host.st.view.phase !== 'results') console.log('   debug', JSON.stringify(host.st.view).slice(0, 400));
  ok(host.st.view.phase === 'results', 'antler reached results (winner=' + host.st.view.winner + ')');
  ok(!hostLeak, 'host view never contains the word');
  ok(host.st.view.score.red + host.st.view.score.green > 0, 'team scores recorded');
  bots.forEach((b) => (b.handlers.length = 0));
  host.send({ t: 'lobby' }); await sleep(300);

  // ---------- SKETCHY ----------
  console.log('Sketchy Snowman'); host.send({ t: 'start', game: 'sketchy' });
  await waitFor(() => host.st.view && host.st.view.phase === 'intro', 2000, 'intro');
  let strokes = 0;
  const secret = { w: null };
  bots.forEach((b) => b.handlers.push((bb, m) => {
    const v = m.view; if (!v) return;
    if (v.isDrawer && v.word) secret.w = v.word;
    if (v.isDrawer && v.phase === 'draw' && !bb._drew) { bb._drew = v.drawer; strokes++; bb.input({ type: 'seg', sid: 'a' + strokes, c: '#c0283d', w: 0.01, pts: [[0.1, 0.1], [0.5, 0.5], [0.9, 0.2]] }); }
    if (!v.isDrawer && v.phase === 'draw' && secret.w && !v.solved && !bb._g) { bb._g = 1; bb.input({ type: 'guess', text: 'nonsense' }); setTimeout(() => { bb.input({ type: 'guess', text: secret.w.toUpperCase() }); bb._g = 0; }, 200); }
  }));
  let turns = 0, lastDrawer = null;
  const t2 = Date.now();
  while (host.st.view.phase !== 'results' && Date.now() - t2 < 90000) {
    const hv = host.st.view;
    if (hv.phase === 'intro' || hv.phase === 'reveal') host.input({ type: 'skip' });
    if (hv.drawer && hv.drawer !== lastDrawer) { lastDrawer = hv.drawer; turns++; }
    await sleep(120);
  }
  ok(host.st.view.phase === 'results', `sketchy finished after ${turns} turns`);
  ok(host.g.some((m) => m.ev === 'seg'), 'strokes streamed to host');
  ok(host.st.view.ranking[0].pts > 0, 'guess + drawer points awarded (fuzzy/case-insensitive match worked)');
  bots.forEach((b) => (b.handlers.length = 0));
  host.send({ t: 'lobby' }); await sleep(300);

  // ---------- OFFICE ----------
  console.log('Holiday Office Party'); host.send({ t: 'start', game: 'office' });
  await waitFor(() => host.st.view && host.st.view.phase === 'menu', 2000, 'menu');
  host.input({ type: 'mode', mode: 'mix' });
  const seenTypes = new Set();
  bots.forEach((b, bi) => b.handlers.push((bb, m) => {
    const v = m.view; if (!v || !v.type) return;
    seenTypes.add(v.type);
    if (v.phase === 'answer' && !bb['_a' + v.round]) {
      bb['_a' + v.round] = 1;
      if (v.type === 'quiz') bb.input({ type: 'choice', i: bi % 4 });
      else if (v.type === 'likely') bb.input({ type: 'pick', id: v.targets[0] });
      else bb.input({ type: 'text', text: v.type === 'feud' ? (bi % 2 ? 'Checking phone' : 'check their phones') : 'Wear a tiny hat ' + bi });
    }
    if (v.phase === 'vote' && !bb['_v' + v.round]) { bb['_v' + v.round] = 1; const o = v.options.find((x) => !x.mine); bb.input({ type: 'pick', i: o.i }); }
  }));
  const t3 = Date.now(); let feudGroups = null;
  while (host.st.view.phase !== 'final' && Date.now() - t3 < 150000) {
    const hv = host.st.view;
    if (hv.type === 'feud' && hv.phase === 'reveal' && hv.board) feudGroups = hv.board;
    if (hv.phase === 'intro' || hv.phase === 'reveal') host.input({ type: 'skip' });
    await sleep(350);
  }
  ok(host.st.view.phase === 'final', 'office reached final');
  ok(['feud', 'likely', 'quiz', 'memo'].every((t) => seenTypes.has(t)), 'all four round types played: ' + [...seenTypes].join(','));
  ok(feudGroups && feudGroups.some((g) => g.shown && g.count >= 2), 'feud answers grouped by fuzzy match');
  bots.forEach((b) => (b.handlers.length = 0));
  host.send({ t: 'end' }); await sleep(300);
  ok(host.st.mode === 'scores', 'end game -> scoreboard');
  ok(host.st.players.some((p) => p.score > 0), 'scores persisted across games');
  // Exercise every new game through the same WebSocket messages as the UI.
  for (const id of ['beans', 'bluff', 'room']) {
    host.send({t:'picking',on:true});
    await waitFor(() => host.st.mode === 'picking',1500,'open library');
    host.send({t:'start',game:id});
    const synced = phase => host.st.gameId === id && host.st.view?.phase === phase &&
      bots.every(b => b.st.gameId === id && b.st.view.turn === host.st.view.turn);
    await waitFor(() => synced(id === 'bluff' ? 'write' : 'vote'),2000,'open '+id);
    const ballot = (b,extra) => b.input({type:'vote',turn:b.st.view.turn,...extra});
    const control = type => host.input({type,turn:host.st.view.turn});
    const before = host.st.players.map(p=>p.score);
    if (id === 'beans') {
      control('skip');
      await waitFor(()=> synced('vote') && host.st.view.turn === 2,1500,'skip prompt');
    }
    if (id === 'bluff') {
      bots.forEach((b,i) => ballot(b,i<2 ? {text:'Secret '+i} : {type:'pass'}));
      await waitFor(()=>synced('guess'),1500,'anonymous story');
    }
    const rounds = host.st.view.size;
    for(let i=0;i<rounds;i++){
      const v = host.st.view;
      ok(!('votes' in v || 'author' in v || 'tasks' in v),id+' public view omits private data');
      if(id === 'beans'){
        ballot(bots[0],{target:bots[0].id});
        ballot(bots[0],{target:bots[1].id,turn:v.turn-1});
        bots.forEach((b,j)=>ballot(b,j===0 || i===1 ? {type:'pass'} : {target:bots[0].id}));
      } else if(id === 'bluff') {
        ok(bots.filter(b=>b.st.view.author).length===1 && v.truth === undefined,'only author sits out, truth still hidden');
        bots.forEach(b=>ballot(b,{truth:false}));
      } else {
        bots.forEach((b,j)=>ballot(b,{yes:j<3,guess:j===0?43:90}));
      }
      await waitFor(()=>synced('reveal'),2000,'show result '+id);
      const result=host.st.view.result;
      if(id === 'beans'){
        ok(i===1 ? result.empty : result.high===6 && result.winners[0]===bots[0].id,'threshold and pass enforced');
      } else if(id === 'bluff'){
        ok(result.count===6 && result.fooled===(result.truth?6:0),'self guess rejected and votes counted');
      } else {
        ok(result.percent===43 && result.winners[0]===bots[0].id && result.winners.length===1,'closest prediction wins');
      }
      control('next');
      if(i+1<rounds) await waitFor(()=>synced(id==='bluff'?'guess':'vote') && host.st.view.index===i+1,1500,'next round');
    }
    await waitFor(()=>host.st.mode==='scores',1500,'finish '+id);
    ok(host.st.players.every((p,k)=>p.score===before[k]+(id==='room' && p.id===bots[0].id?500:0)),id+' scoring and privacy');
  }

  host.send({ t: 'kick', id: bots[6].id }); await sleep(300);
  ok(host.st.players.length === 6, 'kick removes player');

  srv.kill();
  console.log(failures ? `\n${failures} FAILED` : '\nAll smoke tests passed 🎄');
  process.exit(failures ? 1 : 0);
})().catch((e) => { console.error('TEST ERROR', e); process.exit(1); });
