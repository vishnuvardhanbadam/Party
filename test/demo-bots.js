'use strict';
// Demo bots: joins fake players to a running party and auto-plays whatever game the host starts.
// Usage: node test/demo-bots.js [port=3000] [room] [count=9]
const WebSocket = require('ws');
const port = process.argv[2] || 3000;
let room = process.argv[3];
const COUNT = +process.argv[4] || 9;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const pick = (a) => a[Math.floor(Math.random() * a.length)];

const CAST = [
  ['Rudy', 'reindeer'], ['Pip', 'penguin'], ['Bear', 'polarbear'], ['Foxy', 'fox'], ['Hoot', 'owl'],
  ['Luffy-ish', 'captain'], ['Zoro-ish', 'swordsman'], ['Speedy', 'redracer'], ['Tow', 'towtruck'],
  ['Biscuit', 'corgi'], ['Nami-ish', 'navigator'], ['Wreath', 'bluesports'],
].slice(0, COUNT);
const FEUD = ['Check their phone', 'Doodle', 'Nap', 'Eat snacks', 'Check email', 'Daydream', 'Look busy', 'Scroll socials'];
const MEMO = ['wear tiny scarves', 'unionize', 'nap in the sleigh', 'only communicate in jingles', 'file TPS reports', 'bring more cookies', 'stop eating the decorations'];
const GUESS = ['snowman', 'tree', 'santa', 'penguin', 'printer', 'sleigh', 'gift', 'coffee'];
const shared = { word: null, deadlineGuess: {} };

function bot(name, avatar, idx) {
  let st = null, myId = null;
  const ws = new WebSocket(`ws://localhost:${port}/ws`);
  const send = (d) => ws.readyState === 1 && ws.send(JSON.stringify({ t: 'input', d }));
  const once = {}; // fire each action once per key
  const later = (key, ms, fn) => { if (once[key]) return; once[key] = 1; setTimeout(fn, ms + Math.random() * 1200); };
  ws.on('message', (raw) => {
    const m = JSON.parse(raw);
    if (m.t === 'hello') ws.send(JSON.stringify({ t: 'join', room: room || m.room, name, avatar }));
    if (m.t === 'err') console.log(name, 'error:', m.text);
    if (m.t !== 's' || !m.view || m.mode !== 'game') return;
    st = m; const v = m.view, g = m.gameId;
    if (['beans','bluff','room'].includes(g)) {
      if (!v.endsAt || v.author || v.spectator || v.locked) return;
      const d = { type:'vote', turn:v.turn };
      if (v.targets) d.target = pick(v.targets);
      if (g === 'room') Object.assign(d, { yes:Math.random()<.5, guess:Math.floor(Math.random()*101) });
      if (v.phase === 'write') d.text = pick(['I once faked a client call to finish a sandwich.', 'I used my PTO for a nap.', 'My boss follows my cat on Instagram.', 'I took my work crush to a wedding.']);
      if (v.phase === 'guess') d.truth = Math.random()<.5;
      later(g+v.endsAt, 1100+idx*380, ()=>send(d));
    } else if (g === 'mafia') {
      const k = v.phase + (v.round || 0);
      if (v.phase.startsWith('night') && v.targets && !v.choice) later('n' + k, 1500, () => send({ type: 'pick', id: pick(v.targets) }));
      if (v.phase === 'vote' && v.targets && !v.myVote) later('v' + k, 2500 + idx * 700, () => send({ type: 'vote', id: Math.random() < 0.15 ? 'skip' : pick(v.targets) }));
      if (v.alive === false && v.phase === 'discuss') later('r' + k, 3000 + idx * 900, () => send({ type: 'react', emoji: pick(['👻', '😱', '😂', '🔥']) }));
    } else if (g === 'antler') {
      if (v.phase === 'ready' && v.isHolder) later('r' + v.holder + v.turn, 1500, () => send({ type: 'ready' }));
      if (v.phase === 'play' && v.isHolder && v.word) later('w' + v.word, 2500, () => send({ type: Math.random() < 0.7 ? 'ok' : 'pass' }));
    } else if (g === 'sketchy') {
      if (v.isDrawer && v.word) shared.word = v.word;
      if (v.isDrawer && v.phase === 'draw') {
        later('d' + v.endsAt, 500, async () => {
          for (let s = 0; s < 6; s++) {
            const pts = []; let x = Math.random(), y = Math.random();
            for (let i = 0; i < 25; i++) { x = Math.min(1, Math.max(0, x + (Math.random() - 0.5) * 0.12)); y = Math.min(1, Math.max(0, y + (Math.random() - 0.5) * 0.12)); pts.push([x, y]); }
            send({ type: 'seg', sid: 's' + s + Date.now(), c: pick(['#c0283d', '#1f7a4d', '#2a6fdb', '#222222']), w: 0.009, pts });
            await sleep(900);
          }
        });
      } else if (v.phase === 'draw' && !v.solved) {
        later('g' + v.endsAt, 1000, async () => {
          for (let i = 0; i < 2; i++) { send({ type: 'guess', text: pick(GUESS) }); await sleep(2500 + Math.random() * 3000); }
          if (shared.word && Math.random() < 0.8) send({ type: 'guess', text: shared.word });
        });
      }
    } else if (g === 'office') {
      const k = v.round + v.phase;
      if (v.phase === 'answer') {
        if (v.type === 'quiz') later('q' + k, 2000, () => send({ type: 'choice', i: Math.floor(Math.random() * 4) }));
        else if (v.type === 'likely') later('l' + k, 2000, () => send({ type: 'pick', id: pick(v.targets) }));
        else later('t' + k, 3000, () => send({ type: 'text', text: v.type === 'feud' ? pick(FEUD) : pick(MEMO) }));
      }
      if (v.phase === 'vote') later('m' + k, 3000, () => { const o = v.options.filter((x) => !x.mine); if (o.length) send({ type: 'pick', i: pick(o).i }); });
    }
  });
  ws.on('close', () => console.log(name, 'disconnected'));
  return ws;
}
(async () => {
  for (let i = 0; i < CAST.length; i++) { bot(CAST[i][0], CAST[i][1], i); await sleep(900); } // staggered so you see them walk in
  console.log(`${CAST.length} demo players joined. Start a game from the host screen — they'll play it. Ctrl+C to stop.`);
})();
