'use strict';
// "Who Stole Christmas?" — Mafia. Roles: Grinch (mafia), Elf Detective, Nurse Reindeer, Villager.
const { shuffle, rand } = require('../lib/util');

const DUR = { reveal: 14000, grinch: 40000, detective: 28000, nurse: 28000, dawn: 9000, discuss: 90000, vote: 50000, result: 9000 };
const ROLE_INFO = {
  grinch: { name: 'Grinch', emoji: '😈', blurb: 'You want to steal Christmas! Each night, pick a present-owner to rob. Blend in by day.' },
  detective: { name: 'Elf Detective', emoji: '🔍', blurb: 'Each night, investigate one player to learn if they are a Grinch.' },
  nurse: { name: 'Nurse Reindeer', emoji: '💉', blurb: 'Each night, pick one player to protect from the Grinches.' },
  villager: { name: 'Villager', emoji: '🎁', blurb: 'Find the Grinches! Discuss and vote wisely by day.' },
};

function setPhase(s, name, ms) { s.phase = name; s.endsAt = Date.now() + ms; s.total = ms; s.advanceAt = null; }
const alivePids = (s) => s.pids.filter((id) => s.alive[id]);
const aliveWith = (s, role) => alivePids(s).filter((id) => s.roles[id] === role);

function narrate(s) {
  if (s.say && s.say.until > Date.now()) return s.say.text;
  const n = (id) => (id && s.names[id]) || 'someone';
  switch (s.phase) {
    case 'reveal': return 'Shhh… check your phone to see your secret role. Don\'t show anyone!';
    case 'night_grinch': return `Night ${s.round} falls over the North Pole. Everyone, close your eyes… Grinches, wake up and choose whose presents to steal.`;
    case 'night_detective': return 'Grinches, go back to sleep. Elf Detective, wake up and investigate one player.';
    case 'night_nurse': return 'Detective, go to sleep. Nurse Reindeer, wake up and choose someone to protect.';
    case 'dawn': return s.dawn && s.dawn.victim ? `Last night, the presents of ${n(s.dawn.victim)} were stolen!` : 'Morning comes… and every present is still under the tree. Nobody was robbed!';
    case 'discuss': return 'Discuss! Who has been acting suspicious? Defend yourself, accuse others, but no peeking at phones.';
    case 'vote': return 'Time to vote! Pick who you think is a Grinch — or skip. Ties mean nobody is eliminated.';
    case 'result': return s.result && s.result.eliminated ? `${n(s.result.eliminated)} has been sent away… and they were ${ROLE_INFO[s.result.role].name}!` : 'The vote was tied or skipped. No one is eliminated today.';
    case 'end': return s.winner === 'grinch' ? 'The Grinches stole Christmas!' : 'The village saved Christmas!';
  }
  return '';
}

function resolveNight(s) {
  const votes = Object.entries(s.night.grinch).filter(([g]) => s.alive[g]).map(([, t]) => t).filter((t) => s.alive[t]);
  let victim = null;
  if (votes.length) {
    const c = {}; votes.forEach((t) => (c[t] = (c[t] || 0) + 1));
    const max = Math.max(...Object.values(c));
    victim = shuffle(Object.keys(c).filter((k) => c[k] === max))[0];
  }
  const saved = victim && s.night.nurse === victim;
  if (victim && !saved) { s.alive[victim] = false; s.dead.push({ id: victim, role: s.roles[victim], how: 'stolen', round: s.round }); }
  s.dawn = { victim: victim && !saved ? victim : null, saved: !!saved };
}

function checkWin(ctx, s) {
  const g = aliveWith(s, 'grinch').length;
  const o = alivePids(s).length - g;
  if (g === 0) return 'village';
  if (g >= o) return 'grinch';
  return null;
}
function finish(ctx, s, winner) {
  s.winner = winner;
  setPhase(s, 'end', 1e9);
  s.pids.forEach((id) => {
    const team = s.roles[id] === 'grinch' ? 'grinch' : 'village';
    if (team === winner) ctx.addScore(id, 150 + (s.alive[id] ? 50 : 0));
  });
  ctx.sound('fanfare');
}

function startNight(s) { s.round++; s.night = { grinch: {}, detective: null, nurse: null, detResult: null }; s.dawn = null; setPhase(s, 'night_grinch', DUR.grinch); }

function advance(ctx, s) {
  switch (s.phase) {
    case 'reveal': return startNight(s);
    case 'night_grinch': return setPhase(s, 'night_detective', aliveWith(s, 'detective').length ? DUR.detective : 5000 + rand(5000));
    case 'night_detective': return setPhase(s, 'night_nurse', aliveWith(s, 'nurse').length ? DUR.nurse : 5000 + rand(5000));
    case 'night_nurse': resolveNight(s); setPhase(s, 'dawn', DUR.dawn); if (s.dawn.victim) ctx.sound('sting'); return;
    case 'dawn': {
      const w = checkWin(ctx, s); if (w) return finish(ctx, s, w);
      s.votes = {}; return setPhase(s, 'discuss', s.discussMs);
    }
    case 'discuss': s.votes = {}; return setPhase(s, 'vote', DUR.vote);
    case 'vote': {
      const tally = {}; Object.values(s.votes).forEach((t) => { if (t !== 'skip') tally[t] = (tally[t] || 0) + 1; });
      const skips = Object.values(s.votes).filter((t) => t === 'skip').length;
      let elim = null; const max = Math.max(0, ...Object.values(tally));
      if (max > 0) { const top = Object.keys(tally).filter((k) => tally[k] === max); if (top.length === 1 && max > skips) elim = top[0]; }
      s.result = { eliminated: elim, role: elim ? s.roles[elim] : null, votes: { ...s.votes } };
      if (elim) { s.alive[elim] = false; s.dead.push({ id: elim, role: s.roles[elim], how: 'voted', round: s.round }); }
      ctx.sound(elim ? 'drumroll' : 'buzz');
      return setPhase(s, 'result', DUR.result);
    }
    case 'result': { const w = checkWin(ctx, s); if (w) return finish(ctx, s, w); return startNight(s); }
  }
}

module.exports = {
  id: 'mafia', name: 'Who Stole Christmas?', tagline: 'Hidden roles · 5–12 players', emoji: '🎭', icon: 'grinch',
  desc: 'A Grinch is among you! Secret roles, sneaky nights, loud debates.', min: 5, max: 12,

  init(ctx, players) {
    const ids = shuffle(players.map((p) => p.id));
    const nG = Math.max(1, Math.round(ids.length / 4));
    const roles = {};
    ids.forEach((id, i) => { roles[id] = i < nG ? 'grinch' : i === nG ? 'detective' : i === nG + 1 ? 'nurse' : 'villager'; });
    const s = {
      pids: ids, roles, alive: Object.fromEntries(ids.map((i) => [i, true])), names: Object.fromEntries(players.map((p) => [p.id, p.name])),
      dead: [], round: 0, votes: {}, night: { grinch: {} }, dawn: null, result: null, winner: null, reactions: [], rseq: 0, say: null, discussMs: DUR.discuss,
    };
    setPhase(s, 'reveal', DUR.reveal);
    return s;
  },

  onInput(ctx, s, me, d) {
    const id = me.id;
    if (!s.pids.includes(id)) return;
    if (!s.alive[id]) {
      if (d.type === 'react' && typeof d.emoji === 'string') {
        s.reactions.push({ id: ++s.rseq, who: id, emoji: d.emoji.slice(0, 4), at: Date.now() });
        s.reactions = s.reactions.slice(-12);
      }
      return;
    }
    const role = s.roles[id];
    if (d.type === 'pick') {
      const t = d.id;
      if (!s.alive[t]) return;
      if (s.phase === 'night_grinch' && role === 'grinch' && s.roles[t] !== 'grinch') {
        s.night.grinch[id] = t;
        if (aliveWith(s, 'grinch').every((g) => s.night.grinch[g])) s.advanceAt = Date.now() + 1800;
      } else if (s.phase === 'night_detective' && role === 'detective' && !s.night.detective && t !== id) {
        s.night.detective = t; s.night.detResult = s.roles[t] === 'grinch'; s.advanceAt = Date.now() + 4500;
      } else if (s.phase === 'night_nurse' && role === 'nurse') {
        s.night.nurse = t; s.advanceAt = Date.now() + 1800;
      }
    } else if (d.type === 'vote' && s.phase === 'vote') {
      if (d.id === 'skip' || (s.alive[d.id] && d.id !== id)) s.votes[id] = d.id;
      if (alivePids(s).every((p) => s.votes[p])) s.advanceAt = Date.now() + 2000;
    }
  },

  onHostInput(ctx, s, d) {
    if (d.type === 'skip' && s.phase !== 'end') advance(ctx, s);
    else if (d.type === 'add' && s.phase !== 'end') { s.endsAt += (d.secs || 30) * 1000; s.total += (d.secs || 30) * 1000; }
    else if (d.type === 'say') s.say = d.text ? { text: String(d.text).slice(0, 200), until: Date.now() + 20000 } : null;
  },

  tick(ctx, s, now) {
    if (s.phase === 'end') return;
    s.reactions = s.reactions.filter((r) => now - r.at < 7000);
    if ((s.advanceAt && now >= s.advanceAt) || now >= s.endsAt) advance(ctx, s);
  },

  hostView(ctx, s) {
    const night = s.phase.startsWith('night');
    const v = {
      phase: s.phase, endsAt: s.phase === 'end' ? null : s.endsAt, total: s.total, round: s.round, night,
      actor: night ? s.phase.replace('night_', '') : null,
      alive: alivePids(s), dead: s.dead, narration: narrate(s), reactions: s.reactions,
      roleInfo: ROLE_INFO, counts: { grinch: s.pids.filter((i) => s.roles[i] === 'grinch').length },
      controls: s.phase === 'end' ? [] : [{ label: '＋30s', send: { type: 'add', secs: 30 } }, { label: '⏭ Skip', send: { type: 'skip' } }],
      narratorBox: true,
    };
    if (s.phase === 'dawn') v.dawn = s.dawn;
    if (s.phase === 'vote' || s.phase === 'result') v.votes = s.phase === 'vote' ? s.votes : s.result.votes;
    if (s.phase === 'result') v.result = { eliminated: s.result.eliminated, role: s.result.role };
    if (s.phase === 'end') { v.winner = s.winner; v.roles = s.roles; }
    return v;
  },

  playerView(ctx, s, me) {
    if (!s.pids.includes(me.id)) return { phase: 'wait', text: 'A game is in progress. You\'ll join the next one!' };
    const alive = !!s.alive[me.id];
    const role = s.roles[me.id];
    const v = {
      phase: s.phase, endsAt: s.phase === 'end' ? null : s.endsAt, total: s.total, alive, role, roleInfo: ROLE_INFO[role],
      aliveIds: alivePids(s), round: s.round, narration: narrate(s),
    };
    if (role === 'grinch') v.mates = s.pids.filter((i) => s.roles[i] === 'grinch' && i !== me.id);
    if (!alive) { v.roles = s.roles; v.deadInfo = s.dead.find((d) => d.id === me.id); }
    const ph = s.phase;
    if (ph === 'night_grinch' && alive && role === 'grinch') { v.choice = s.night.grinch[me.id] || null; v.targets = alivePids(s).filter((i) => s.roles[i] !== 'grinch'); v.mateChoices = Object.fromEntries(Object.entries(s.night.grinch)); }
    if (ph === 'night_detective' && alive && role === 'detective') { v.choice = s.night.detective; v.targets = alivePids(s).filter((i) => i !== me.id); if (s.night.detective) v.result = s.night.detResult; }
    if (ph === 'night_nurse' && alive && role === 'nurse') { v.choice = s.night.nurse; v.targets = alivePids(s); }
    if (ph === 'dawn') v.dawn = s.dawn;
    if (ph === 'vote' && alive) { v.myVote = s.votes[me.id] || null; v.targets = alivePids(s).filter((i) => i !== me.id); }
    if (ph === 'vote' && !alive) v.votes = s.votes;
    if (ph === 'result') v.result = { eliminated: s.result.eliminated, role: s.result.role };
    if (ph === 'end') { v.winner = s.winner; v.roles = s.roles; }
    return v;
  },
};
