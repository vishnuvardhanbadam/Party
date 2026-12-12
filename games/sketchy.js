'use strict';
// "Sketchy Snowman" — Pictionary. Strokes stream phone -> server -> host canvas.
const { shuffle, deck, similar, key } = require('../lib/util');

const WORDS = `reindeer printer jam|secret santa|penguin in a meeting|snowman|gingerbread man|candy cane|christmas tree|ugly sweater|sleigh ride|santa claus|elf on the shelf|mistletoe|stocking|snow globe|fireplace|wreath|nutcracker|north pole|rudolph|jingle bells|snowball fight|ice skating|hot chocolate|angel|star on top|wrapping paper|gift bow|candle|sled|igloo|polar bear|snowflake|carol singers|eggnog|fruitcake|toy workshop|santa's list|chimney|christmas lights|tinsel|ornament|advent calendar|cookies for santa|santa stuck in chimney|reindeer in traffic|elf on a laptop|grinch|frosty|yule log|mittens|scarf|snow angel|ice fishing|office party|coffee machine|stapler|water cooler|conference call|sticky note|cubicle|whiteboard|spreadsheet|reply all|standing desk|paper shredder|fax machine|mouse pad|laptop|desk plant|photocopier|boss on zoom|karaoke night|out of office|team meeting|pizza party|lunch break|elevator|name badge|calendar|paper clip|swivel chair|presentation|penguin|owl|fox|bunny|cat|corgi|hedgehog|red panda|moose|walrus|seal|squirrel|raccoon|llama|giraffe|octopus|flamingo|sloth|kangaroo|narwhal|hippo|cow|bat|turkey|dolphin|shark|elephant|snail|duck|frog|cat in a santa hat|dog with antlers|penguin sliding|owl at a desk|bear in pajamas|sloth on a sleigh|elf in a cubicle|snowman melting|reindeer with a latte|bunny in a sweater`.split('|');

const TURN_MS = 80000, INTRO_MS = 4500, REVEAL_MS = 7000;
const MAXPTS = 30000;
const LETTER = /[\p{L}\p{M}\p{N}]/u;
function matches(input, word) {
  const compact = s => s.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{M}\p{N}]/gu, '');
  const exact = compact(word);
  if (exact && compact(input) === exact) return true;
  // The fuzzy matcher only supports ASCII. It strips other scripts completely.
  return /^[\x00-\x7F]+$/.test(word + input) && similar(input, word);
}

function setPhase(s, name, ms) { s.phase = name; s.endsAt = Date.now() + ms; s.total = ms; }
function maskOf(s, now) {
  const letters = [...s.word];
  const frac = (now - s.startedAt) / s.turnMs;
  const n = frac > 0.8 ? 3 : frac > 0.6 ? 2 : frac > 0.35 ? 1 : 0;
  const rev = new Set(s.hintOrder.slice(0, Math.min(n + s.extraHints, Math.floor(s.hintOrder.length / 2))));
  return letters.map((ch, i) => (ch === ' ' ? ' ' : LETTER.test(ch) ? (rev.has(i) ? ch : '_') : ch));
}
function deal(s) {
  const old = s.word;
  s.word = s.next();
  if (s.canSwap && s.word === old) s.word = s.next();
  s.hintOrder = shuffle([...s.word].flatMap((c,i) => LETTER.test(c) ? [i] : []));
  s.extraHints = 0;
}
function startTurn(ctx, s) {
  s.drawer = s.turns[s.ti];
  s.canSwap = s.bankSize > 1;
  deal(s);
  s.strokes = []; s.npts = 0; s.solved = {}; s.feed = []; s.fseq = 0; s.undone = 0;
  s.startedAt = Date.now() + INTRO_MS;
  ctx.toHost({ t: 'g', ev: 'clear' });
  setPhase(s, 'intro', INTRO_MS);
}
function endTurn(ctx, s) {
  setPhase(s, 'reveal', REVEAL_MS);
  ctx.sound(Object.keys(s.solved).length ? 'ding' : 'buzz');
}
const guessers = (ctx, s) => s.pids.filter((id) => id !== s.drawer && ctx.isConnected(id));

module.exports = {
  id: 'sketchy', name: 'Sketchy Snowman', tagline: 'Draw & guess · 3+ players', emoji: '⛄', icon: 'snowman',
  desc: 'Draw the word on your phone while everyone guesses. Faster guesses score more!', min: 3, max: 16,

  templates: WORDS,
  init(ctx, players, config = {}) {
    const pids = shuffle(players.map((p) => p.id));
    const count = config.rounds || Math.min(10, pids.length * (pids.length <= 4 ? 2 : 1));
    const turns = Array.from({length:count}, (_,i)=>pids[i % pids.length]);
    const bank = config.items?.length ? [...new Set(config.mix ? [...config.items, ...WORDS] : config.items)] : WORDS;
    const cycle = deck(bank);
    // Open with a custom card, then shuffle the mixed deck as usual.
    let first = config.mix && config.items?.length ? shuffle(config.items)[0] : null;
    const next = () => {
      const value = first || cycle();
      first = null;
      return value;
    };
    const s = { pids, turns, turnMs: config.seconds * 1000 || TURN_MS, bankSize: bank.length, ti: 0, next, gs: Object.fromEntries(pids.map((i) => [i, 0])), names: Object.fromEntries(players.map((p) => [p.id, p.name])), winner: null };
    startTurn(ctx, s);
    return s;
  },

  onHostConnect(ctx, s) { ctx.toHost({ t: 'g', ev: 'full', strokes: s.strokes || [] }); },

  onInput(ctx, s, me, d) {
    if (!s.pids.includes(me.id)) return;
    const id = me.id;
    if (s.phase === 'intro' && id === s.drawer && d.type === 'swap' && s.canSwap) {
      deal(s);
      s.canSwap = false;
    } else if (s.phase === 'draw' && id === s.drawer) {
      if (d.type === 'seg' && Array.isArray(d.pts) && s.npts < MAXPTS) {
        const pts = d.pts.slice(0, Math.min(80,MAXPTS-s.npts)).filter(p=>Array.isArray(p) && Number.isFinite(p[0]) && Number.isFinite(p[1])).map((p) => [Math.max(0, Math.min(1, +p[0] || 0)), Math.max(0, Math.min(1, +p[1] || 0))]);
        if (!pts.length || typeof d.sid !== 'string' || d.sid.length>20) return;
        const c = ['#c0283d', '#1f7a4d', '#2a6fdb', '#222222', '#e6901e', '#8d4aba', 'erase'].includes(d.c) ? d.c : '#222222';
        const w = Math.max(0.002, Math.min(0.06, +d.w || 0.008));
        let st = s.strokes.find((x) => x.sid === d.sid);
        if (!st) { st = { sid: String(d.sid).slice(0, 20), c, w, pts: [] }; s.strokes.push(st); }
        st.pts.push(...pts); s.npts += pts.length;
        ctx.toHost({ t: 'g', ev: 'seg', sid: st.sid, c: st.c, w: st.w, pts });
      } else if (d.type === 'undo') { s.npts -= s.strokes.pop()?.pts.length || 0; ctx.toHost({ t: 'g', ev: 'full', strokes: s.strokes }); }
      else if (d.type === 'clear') { s.strokes = []; s.npts = 0; ctx.toHost({ t: 'g', ev: 'clear' }); }
    } else if (s.phase === 'draw' && id !== s.drawer && d.type === 'guess') {
      if (s.solved[id]) return;
      const text = String(d.text || '').trim().slice(0, 60);
      if (!text) return;
      if (matches(text, s.word)) {
        const left = Math.max(0, s.endsAt - Date.now());
        const pts = Math.round(50 + 150 * Math.min(1, left / s.turnMs));
        s.solved[id] = pts; s.gs[id] += pts; ctx.addScore(id, pts);
        s.gs[s.drawer] += 40; ctx.addScore(s.drawer, 40);
        s.feed.push({ id: ++s.fseq, who: id, kind: 'correct', pts });
        ctx.sound('ding');
        if (guessers(ctx, s).every((g) => s.solved[g])) endTurn(ctx, s);
      } else {
        const close = key(text).split(' ').some((w) => w.length > 3 && key(s.word).split(' ').includes(w));
        s.feed.push({ id: ++s.fseq, who: id, kind: close ? 'close' : 'guess', text });
      }
      s.feed = s.feed.slice(-14);
    }
  },

  onHostInput(ctx, s, d) {
    if (d.type === 'hint' && s.phase === 'draw' && s.extraHints < 2) {
      s.extraHints++;
      ctx.sound('bells');
    }
    if (d.type === 'skip') {
      if (s.phase === 'intro') { setPhase(s, 'draw', s.turnMs); s.startedAt = Date.now(); }
      else if (s.phase === 'draw') endTurn(ctx, s);
      else if (s.phase === 'reveal') this.advanceTurn(ctx, s);
    }
  },

  advanceTurn(ctx, s) {
    s.ti++;
    if (s.ti >= s.turns.length) {
      s.phase = 'results'; s.endsAt = null;
      const best = Math.max(...Object.values(s.gs));
      s.winner = Object.keys(s.gs).filter((k) => s.gs[k] === best);
      ctx.sound('fanfare');
    } else startTurn(ctx, s);
  },

  tick(ctx, s, now) {
    if (!s.endsAt || now < s.endsAt) return;
    if (s.phase === 'intro') { setPhase(s, 'draw', s.turnMs); s.startedAt = now; }
    else if (s.phase === 'draw') endTurn(ctx, s);
    else if (s.phase === 'reveal') this.advanceTurn(ctx, s);
  },

  hostView(ctx, s) {
    const action = {intro:'Start drawing', draw:'Reveal answer', reveal:'Next turn'}[s.phase];
    const v = { phase: s.phase, endsAt: s.endsAt, total: s.total, controls: action ? [{ label: action, send: { type: 'skip' } }] : [], turn: s.ti + 1, turns: s.turns.length };
    v.ranking = Object.entries(s.gs).sort((a, b) => b[1] - a[1]).map(([id, pts]) => ({ id, pts }));
    if (s.phase === 'results') { v.winner = s.winner; return v; }
    v.drawer = s.drawer; v.solved = s.solved;
    v.feed = s.feed.filter((f) => f.kind !== 'close').map((f) => (f.kind === 'correct' ? f : { id: f.id, who: f.who, kind: 'guess', text: f.text }));
    v.guessers = guessers(ctx, s);
    if (s.phase === 'draw') {
      v.mask = maskOf(s, Date.now());
      if (s.extraHints < 2 && v.mask.filter(c=>c==='_').length > Math.ceil(s.hintOrder.length/2))
        v.controls.push({label:'Reveal a letter', send:{type:'hint'}});
    }
    if (s.phase === 'intro') v.mask = [...s.word].map((c) => (c === ' ' ? ' ' : '_'));
    if (s.phase === 'reveal') v.word = s.word;
    return v;
  },

  playerView(ctx, s, me) {
    if (!s.pids.includes(me.id)) return { phase: 'wait', text: 'A game is in progress. You\'ll join the next one!' };
    if (s.phase === 'results') return { phase: 'results', winner: s.winner, gs: s.gs };
    const v = { phase: s.phase, endsAt: s.endsAt, total: s.total, drawer: s.drawer, isDrawer: me.id === s.drawer };
    if (me.id === s.drawer) { v.word = s.word; v.canSwap = s.phase === 'intro' && s.canSwap; v.solvedCount = Object.keys(s.solved).length; }
    else {
      v.mask = s.phase === 'draw' ? maskOf(s, Date.now()) : [...s.word].map((c) => (c === ' ' ? ' ' : '_'));
      v.solved = s.solved[me.id] || 0;
      v.myFeed = s.feed.filter((f) => f.who === me.id).slice(-5);
      if (s.phase === 'reveal') v.word = s.word;
    }
    return v;
  },
};
