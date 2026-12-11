'use strict';
// "The Holiday Office Party" — North Pole Workshop office, run by Manager Moose.
// Rounds: Office Feud (survey), Who's Most Likely (vote), Office Quiz (multiple choice), Fill-in-the-Blank Memo (write + vote).
const { shuffle, deck, similar, pick } = require('../lib/util');
const C = require('../lib/office-content');

const T = { feud: 40000, likely: 25000, quiz: 20000, memo: 60000, memoVote: 35000, intro: 5000, after: 10000, step: 2300 };
const MODES = {
  mix: ['quiz', 'feud', 'likely', 'memo', 'quiz', 'feud', 'likely', 'memo'],
  feud: Array(5).fill('feud'), likely: Array(5).fill('likely'), quiz: Array(6).fill('quiz'), memo: Array(4).fill('memo'),
};
const TYPE_NAME = { feud: 'Office Feud', likely: "Who's Most Likely", quiz: 'Office Quiz', memo: 'Fill-in-the-Blank Memo' };

function setPhase(s, name, ms) { s.phase = name; s.endsAt = ms ? Date.now() + ms : null; s.total = ms || 0; }
const need = (ctx, s) => s.pids.filter((id) => ctx.isConnected(id));
const answeredAll = (ctx, s, map) => need(ctx, s).every((id) => map[id] !== undefined);

function startRound(ctx, s) {
  s.ri++;
  if (s.ri >= s.seq.length) { setPhase(s, 'final'); s.moose = pick(C.MOOSE.final); finalize(ctx, s); return; }
  const type = s.seq[s.ri];
  const r = { type, earned: {} };
  if (type === 'feud') { r.prompt = s.decks.feud(); r.answers = {}; }
  if (type === 'likely') { r.prompt = s.decks.likely(); r.votes = {}; }
  if (type === 'quiz') {
    const q = s.decks.quiz(); const opts = shuffle(q.slice(1));
    r.prompt = q[0]; r.opts = opts; r.correct = opts.indexOf(q[1]); r.answers = {};
  }
  if (type === 'memo') { r.prompt = s.decks.memo(); r.answers = {}; r.votes = {}; }
  s.r = r; s.moose = pick(C.MOOSE[type]); s.step = 0;
  setPhase(s, 'intro', T.intro);
}
function finalize(ctx, s) {
  const best = Math.max(...Object.values(s.gs));
  s.winner = Object.keys(s.gs).filter((k) => s.gs[k] === best);
  ctx.sound('fanfare');
}
function award(ctx, s, id, n) { s.gs[id] = (s.gs[id] || 0) + n; ctx.addScore(id, n); s.r.earned[id] = (s.r.earned[id] || 0) + n; }

// ----- grouping / tallies -----
function groupFeud(s) {
  const groups = [];
  for (const [id, raw] of Object.entries(s.r.answers)) {
    const text = String(raw).trim(); if (!text) continue;
    const g = groups.find((x) => similar(x.label, text));
    if (g) g.ids.push(id); else groups.push({ label: text, ids: [id] });
  }
  groups.forEach((g) => { g.count = g.ids.length; });
  return groups.sort((a, b) => b.count - a.count);
}
function tallyLikely(s) {
  const t = {}; Object.values(s.r.votes).forEach((id) => (t[id] = (t[id] || 0) + 1));
  return Object.entries(t).map(([id, n]) => ({ id, n })).sort((a, b) => b.n - a.n);
}
function tallyMemo(s) {
  const t = {}; s.r.order.forEach((id) => (t[id] = []));
  Object.entries(s.r.votes).forEach(([voter, author]) => t[author] && t[author].push(voter));
  return s.r.order.map((id) => ({ id, text: s.r.answers[id], voters: t[id] })).sort((a, b) => b.voters.length - a.voters.length);
}

function toReveal(ctx, s) {
  const r = s.r; s.step = 0;
  if (r.type === 'feud') {
    r.groups = groupFeud(s);
    r.groups.forEach((g) => g.ids.forEach((id) => award(ctx, s, id, g.count > 1 ? Math.min(g.count, 6) * 80 : 25)));
    s.steps = Math.min(8, r.groups.length);
  } else if (r.type === 'likely') {
    r.tally = tallyLikely(s);
    r.tally.forEach((t, i) => award(ctx, s, t.id, t.n * 60 + (t.n === r.tally[0].n ? 100 : 0)));
    s.steps = Math.min(3, r.tally.length);
  } else if (r.type === 'quiz') {
    Object.entries(r.answers).forEach(([id, a]) => {
      if (a.i === r.correct) award(ctx, s, id, 100 + Math.round(200 * Math.max(0, (s.endsAt0 - a.at)) / T.quiz));
    });
    r.dist = r.opts.map((_, i) => Object.entries(r.answers).filter(([, a]) => a.i === i).map(([id]) => id));
    s.steps = 1; ctx.sound(Object.keys(r.earned).length ? 'ding' : 'buzz');
  } else if (r.type === 'memo') {
    r.tally = tallyMemo(s);
    r.tally.forEach((t, i) => award(ctx, s, t.id, t.voters.length * 100 + (t.voters.length > 0 && t.voters.length === r.tally[0].voters.length ? 150 : 0)));
    s.steps = Math.min(6, r.tally.length);
  }
  setPhase(s, 'reveal');
  s.stepAt = Date.now() + 1200;
  if (r.type !== 'quiz') ctx.sound('drumroll');
}
function afterAnswer(ctx, s) {
  if (s.r.type === 'memo') {
    const ids = Object.keys(s.r.answers).filter((id) => String(s.r.answers[id]).trim());
    if (ids.length < 2) { s.r.skipVote = true; s.r.order = ids; s.r.votes = {}; return toReveal(ctx, s); }
    s.r.order = shuffle(ids); setPhase(s, 'vote', T.memoVote); s.moose = pick(C.MOOSE.vote);
  } else toReveal(ctx, s);
}

module.exports = {
  id: 'office', name: 'The Holiday Office Party', tagline: 'Feud · Most Likely · Quiz · Memos', emoji: '🏢', icon: 'moose',
  desc: 'Manager Moose runs the North Pole office party: survey feud, superlatives, trivia and funny memos.', min: 3, max: 16,

  init(ctx, players) {
    const pids = players.map((p) => p.id);
    const s = {
      pids, names: Object.fromEntries(players.map((p) => [p.id, p.name])), gs: Object.fromEntries(pids.map((i) => [i, 0])),
      decks: { feud: deck(C.FEUD), likely: deck(C.LIKELY), quiz: deck(C.QUIZ), memo: deck(C.MEMO) },
      seq: [], ri: -1, r: null, step: 0, steps: 0, moose: pick(C.MOOSE.intro), winner: null,
    };
    setPhase(s, 'menu');
    return s;
  },

  onInput(ctx, s, me, d) {
    const id = me.id, r = s.r;
    if (!s.pids.includes(id) || !r) return;
    if (s.phase === 'answer') {
      if (r.type === 'feud' && d.type === 'text') r.answers[id] = String(d.text || '').slice(0, 40);
      else if (r.type === 'memo' && d.type === 'text') r.answers[id] = String(d.text || '').slice(0, 90);
      else if (r.type === 'likely' && d.type === 'pick' && d.id !== id && s.pids.includes(d.id)) r.votes[id] = d.id;
      else if (r.type === 'quiz' && d.type === 'choice' && !r.answers[id] && d.i >= 0 && d.i < r.opts.length) r.answers[id] = { i: d.i, at: Date.now() };
      else return;
      const map = r.type === 'likely' ? r.votes : r.answers;
      if (answeredAll(ctx, s, map)) s.advanceAt = Date.now() + 1500;
    } else if (s.phase === 'vote' && r.type === 'memo' && d.type === 'pick') {
      const author = r.order[d.i];
      if (author && author !== id) r.votes[id] = author;
      if (need(ctx, s).every((p) => r.votes[p])) s.advanceAt = Date.now() + 1500;
    }
  },

  onHostInput(ctx, s, d) {
    if (d.type === 'mode' && s.phase === 'menu' && MODES[d.mode]) { s.seq = MODES[d.mode]; startRound(ctx, s); }
    else if (d.type === 'skip') this.advance(ctx, s);
  },

  advance(ctx, s) {
    s.advanceAt = null;
    switch (s.phase) {
      case 'intro': s.endsAt0 = Date.now() + T[s.r.type]; setPhase(s, 'answer', T[s.r.type]); break;
      case 'answer': afterAnswer(ctx, s); break;
      case 'vote': toReveal(ctx, s); break;
      case 'reveal': if (s.step < s.steps) { s.step = s.steps; s.stepAt = null; setPhase(s, 'reveal', T.after); } else startRound(ctx, s); break;
    }
  },

  tick(ctx, s, now) {
    if (s.phase === 'menu' || s.phase === 'final') return;
    if (s.phase === 'reveal') {
      if (s.stepAt && now >= s.stepAt && s.step < s.steps) {
        s.step++; s.stepAt = now + T.step;
        if (s.r.type === 'feud' || s.r.type === 'memo') ctx.sound('pop');
        if (s.step >= s.steps) { s.stepAt = null; setPhase(s, 'reveal', T.after); if (s.r.type === 'likely') ctx.sound('fanfare'); }
      }
      if (s.step >= s.steps && s.endsAt && now >= s.endsAt) startRound(ctx, s);
      return;
    }
    if ((s.advanceAt && now >= s.advanceAt) || (s.endsAt && now >= s.endsAt)) this.advance(ctx, s);
  },

  hostView(ctx, s) {
    const r = s.r;
    const v = { phase: s.phase, endsAt: s.endsAt, total: s.total, moose: s.moose, typeNames: TYPE_NAME, round: s.ri + 1, rounds: s.seq.length, controls: [] };
    v.ranking = Object.entries(s.gs).sort((a, b) => b[1] - a[1]).map(([id, pts]) => ({ id, pts }));
    if (s.phase === 'menu') {
      v.controls = [{ label: '🎲 Mix (8 rounds)', send: { type: 'mode', mode: 'mix' } }, { label: '📊 Feud ×5', send: { type: 'mode', mode: 'feud' } }, { label: '🏆 Most Likely ×5', send: { type: 'mode', mode: 'likely' } }, { label: '🧠 Quiz ×6', send: { type: 'mode', mode: 'quiz' } }, { label: '📝 Memo ×4', send: { type: 'mode', mode: 'memo' } }];
      return v;
    }
    if (s.phase === 'final') { v.winner = s.winner; return v; }
    v.controls = [{ label: '⏭ Skip', send: { type: 'skip' } }];
    v.type = r.type; v.prompt = r.prompt;
    if (['answer', 'vote'].includes(s.phase)) {
      const map = s.phase === 'vote' ? r.votes : (r.type === 'likely' ? r.votes : r.answers);
      v.done = Object.keys(map).filter((id) => r.type !== 'memo' || s.phase === 'vote' || String(r.answers[id]).trim()); v.need = need(ctx, s);
      if (r.type === 'quiz') v.opts = r.opts;
      if (s.phase === 'vote') v.options = r.order.map((id, i) => ({ i, text: r.answers[id] }));
    }
    if (s.phase === 'reveal') {
      v.step = s.step; v.steps = s.steps; v.done = s.step >= s.steps;
      if (r.type === 'feud') {
        const g = r.groups.slice(0, 8), shownFrom = g.length - s.step;
        v.board = g.map((x, i) => (i >= shownFrom ? { label: x.label, ids: x.ids, count: x.count, shown: true } : { shown: false }));
        v.boardMore = Math.max(0, r.groups.length - 8);
      } else if (r.type === 'likely') {
        const top = r.tally.slice(0, 3); const shown = top.length - s.step;
        v.podium = top.map((t, i) => (i >= shown ? { id: t.id, n: t.n, shown: true } : { shown: false }));
        v.total = r.tally.length;
      } else if (r.type === 'quiz') { v.opts = r.opts; v.correct = r.correct; v.dist = r.dist; }
      else if (r.type === 'memo') {
        const t = r.tally.slice(0, 6), from = t.length - s.step;
        v.memosMore = Math.max(0, r.tally.length - 6);
        v.memos = t.map((x, i) => (i >= from ? { id: x.id, text: x.text, voters: x.voters, shown: true, winner: i === 0 && x.voters.length > 0 } : { shown: false }));
      }
    }
    return v;
  },

  playerView(ctx, s, me) {
    if (!s.pids.includes(me.id)) return { phase: 'wait', text: 'A game is in progress. You\'ll join the next one!' };
    const r = s.r, id = me.id;
    const v = { phase: s.phase, endsAt: s.endsAt, total: s.total, moose: s.moose, score: s.gs[id], round: s.ri + 1, rounds: s.seq.length };
    if (s.phase === 'menu') return v;
    if (s.phase === 'final') { v.winner = s.winner; v.rank = Object.entries(s.gs).sort((a, b) => b[1] - a[1]).findIndex(([k]) => k === id) + 1; return v; }
    v.type = r.type; v.typeName = TYPE_NAME[r.type]; v.prompt = r.prompt;
    if (s.phase === 'answer') {
      if (r.type === 'quiz') { v.opts = r.opts; v.my = r.answers[id] ? r.answers[id].i : null; }
      else if (r.type === 'likely') { v.targets = s.pids.filter((p) => p !== id); v.my = r.votes[id] || null; }
      else v.my = r.answers[id] !== undefined ? r.answers[id] : null;
    }
    if (s.phase === 'vote') { v.options = r.order.map((aid, i) => ({ i, text: r.answers[aid], mine: aid === id })); v.my = r.votes[id] ? r.order.indexOf(r.votes[id]) : null; }
    if (s.phase === 'reveal') {
      v.earned = r.earned[id] || 0;
      if (r.type === 'quiz') { v.correct = r.correct; v.opts = r.opts; v.my = r.answers[id] ? r.answers[id].i : null; }
    }
    return v;
  },
};
