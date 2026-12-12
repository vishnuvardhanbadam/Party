'use strict';
// "Who Stole Christmas?" — Mafia. Roles: Grinch (mafia), Elf Detective, Nurse Reindeer, Villager.
const { shuffle, rand, deck } = require('../lib/util');

const PROMPTS = [
  'The presents vanished during the all-hands. Who had their camera off?',
  'Name one person you trust and one you would never leave alone with the gift table.',
  'Someone deleted the security footage. Who here knows how to use the shared drive?',
  'Give your alibi in five words. The last person to speak goes first.',
  'Who would blame the intern? Give that person ten seconds to defend themselves.',
  'Which two people seem a little too eager to agree with each other?',
  'Who changed their story since the last vote?',
  'The thief left a coffee cup behind. Whose order was on it?',
  'Go around the room. Everyone gets one sentence to clear their name.',
  'Who has been suspiciously quiet? Let them question anyone they choose.',
  'If you had to swap votes with someone, who would you pick and why?',
  'Who could sneak a whole sack of gifts past reception without raising an eyebrow?'
];

const DUR = { reveal: 14000, grinch: 40000, detective: 28000, nurse: 28000, dawn: 9000, discuss: 90000, vote: 50000, result: 9000 };
const ROLE_INFO = {
  grinch: { name: 'Grinch', emoji: '😈', blurb: 'You want to steal Christmas! Each night, pick a present-owner to rob. Blend in by day.' },
  detective: { name: 'Elf Detective', emoji: '🔍', blurb: 'Each night, investigate one player to learn if they are a Grinch.' },
  nurse: { name: 'Nurse Reindeer', emoji: '💉', blurb: 'Each night, pick one player to protect from the Grinches.' },
  villager: { name: 'Villager', emoji: '🎁', blurb: 'Find the Grinches! Discuss and vote wisely by day.' },
};

function setPhase(s, name, ms) {
  s.phase = name;
  s.step++;
  s.endsAt = Date.now() + ms;
  s.total = ms;
  s.advanceAt = null;
}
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

function narratorView(ctx, s) {
  const {phase, round, step, roles, winner} = s;
  const actor = phase.startsWith('night_') ? phase.slice(6) : null;
  const active = actor ? aliveWith(s, actor) : phase === 'vote' ? alivePids(s) : [];
  const choice = id => {
    if (actor === 'grinch') return s.night.grinch[id];
    if (actor) return s.night[actor];
    if (phase === 'vote') return s.votes[id] ? 'voted' : null;
  };
  const waiting = active.filter(id=>!choice(id));
  const next = {
    reveal:'Start the first night', night_grinch:'Wake the detective',
    night_detective:'Wake the nurse', night_nurse:'Reveal the morning',
    dawn:checkWin(ctx,s) ? 'Reveal the winners' : 'Open discussion',
    discuss:'Start the vote', vote:'Reveal the vote',
    result:checkWin(ctx,s) ? 'Reveal the winners' : 'Start the next night'
  }[phase];
  return {
    narrator:true, phase, round, step, winner, next, waiting,
    cue:phase === 'discuss' ? s.prompt : narrate(s),
    canPrompt: phase === 'discuss' && s.promptCount > 1,
    endsAt:phase === 'discuss' ? s.endsAt : null, total:s.total,
    roster:s.pids.map(id=>({
      id, role:roles[id], alive:s.alive[id], connected:ctx.isConnected(id),
      acting:active.includes(id), choice:active.includes(id) ? choice(id) : null
    })),
    night:round ? {
      picks:{...s.night.grinch}, investigation:s.night.detective, result:s.night.detResult,
      protected:s.night.nurse, saved:s.dawn?.saved
    } : null
  };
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
  if (!s.narratorId) ctx.sound('fanfare');
}

function startNight(s) { s.round++; s.night = { grinch: {}, detective: null, nurse: null, detResult: null }; s.dawn = null; setPhase(s, 'night_grinch', DUR.grinch); }

function advance(ctx, s) {
  switch (s.phase) {
    case 'reveal': return startNight(s);
    case 'night_grinch': return setPhase(s, 'night_detective', aliveWith(s, 'detective').length ? DUR.detective : 5000 + rand(5000));
    case 'night_detective': return setPhase(s, 'night_nurse', aliveWith(s, 'nurse').length ? DUR.nurse : 5000 + rand(5000));
    case 'night_nurse': resolveNight(s); setPhase(s, 'dawn', DUR.dawn); if (s.dawn.victim && !s.narratorId) ctx.sound('sting'); return;
    case 'dawn': {
      const w = checkWin(ctx, s); if (w) return finish(ctx, s, w);
      s.votes = {}; s.prompt = s.nextPrompt(); return setPhase(s, 'discuss', s.discussMs);
    }
    case 'discuss': s.votes = {}; return setPhase(s, 'vote', DUR.vote);
    case 'vote': {
      const tally = {}; Object.values(s.votes).forEach((t) => { if (t !== 'skip') tally[t] = (tally[t] || 0) + 1; });
      const skips = Object.values(s.votes).filter((t) => t === 'skip').length;
      let elim = null; const max = Math.max(0, ...Object.values(tally));
      if (max > 0) { const top = Object.keys(tally).filter((k) => tally[k] === max); if (top.length === 1 && max > skips) elim = top[0]; }
      s.result = { eliminated: elim, role: elim ? s.roles[elim] : null, votes: { ...s.votes } };
      if (elim) { s.alive[elim] = false; s.dead.push({ id: elim, role: s.roles[elim], how: 'voted', round: s.round }); }
      if (!s.narratorId) ctx.sound(elim ? 'drumroll' : 'buzz');
      return setPhase(s, 'result', DUR.result);
    }
    case 'result': { const w = checkWin(ctx, s); if (w) return finish(ctx, s, w); return startNight(s); }
  }
}

module.exports = {
  id: 'mafia', name: 'Who Stole Christmas?', tagline: 'Hidden roles · 5–12 players', emoji: '🎭', icon: 'grinch',
  desc: 'A Grinch is among you! Secret roles, sneaky nights, loud debates.', min: 5, max: 12,

  templates: PROMPTS,
  init(ctx, players, config = {}) {
    const narratorId = players.find(p => p.id === config.narrator)?.id || null;
    const ids = shuffle(players.map((p) => p.id).filter(id => id !== narratorId));
    const nG = Math.max(1, Math.min(3, Math.floor(ids.length / 3), config.grinches || Math.round(ids.length / 4)));
    const prompts = config.items?.length ? config.mix ? [...new Set([...config.items,...PROMPTS])] : config.items : PROMPTS;
    const cycle = deck(prompts);
    // In a short game, make sure even a single uploaded prompt gets an airing.
    let first = config.mix && config.items?.length ? shuffle(config.items)[0] : null;
    let previous;
    const nextPrompt = () => {
      let prompt = first || cycle();
      first = null;
      if (prompt === previous && prompts.length > 1) prompt = cycle();
      previous = prompt;
      return prompt;
    };
    const roles = {};
    ids.forEach((id, i) => { roles[id] = i < nG ? 'grinch' : i === nG ? 'detective' : i === nG + 1 ? 'nurse' : 'villager'; });
    const s = {
      // Never send the assignment order. The first seats in it are always the thieves.
      narratorId, step:0, pids: shuffle(ids), roles, notes: [], nextPrompt, promptCount: prompts.length, alive: Object.fromEntries(ids.map((i) => [i, true])), names: Object.fromEntries(players.map((p) => [p.id, p.name])),
      dead: [], round: 0, votes: {}, night: { grinch: {} }, dawn: null, result: null, winner: null, reactions: [], rseq: 0, say: null, discussMs: config.seconds * 1000 || DUR.discuss,
    };
    setPhase(s, 'reveal', DUR.reveal);
    return s;
  },

  onInput(ctx, s, me, d) {
    const id = me.id;
    if (id === s.narratorId) {
      // A delayed command after a double tap or host override cannot skip a second phase.
      if (s.phase === 'end' || d.type !== 'narrate' || d.step !== s.step) return;
      if (d.action === 'next') advance(ctx,s);
      else if (s.phase === 'discuss' && d.action === 'prompt') s.prompt = s.nextPrompt();
      else if (s.phase === 'discuss' && d.action === 'add') {
        s.endsAt = Math.max(Date.now(),s.endsAt) + 30000;
        s.total += 30000;
      }
      return;
    }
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
      if (!s.pids.includes(t) || !s.alive[t]) return;
      if (s.phase === 'night_grinch' && role === 'grinch' && s.roles[t] !== 'grinch') {
        s.night.grinch[id] = t;
        if (aliveWith(s, 'grinch').every((g) => s.night.grinch[g])) s.advanceAt = Date.now() + 1800;
      } else if (s.phase === 'night_detective' && role === 'detective' && !s.night.detective && t !== id) {
        s.night.detective = t; s.night.detResult = s.roles[t] === 'grinch'; s.advanceAt = Date.now() + 4500;
        s.notes.push({round:s.round, id:t, grinch:s.night.detResult});
      } else if (s.phase === 'night_nurse' && role === 'nurse') {
        s.night.nurse = t; s.advanceAt = Date.now() + 1800;
      }
    } else if (d.type === 'vote' && s.phase === 'vote') {
      if (d.id === 'skip' || (s.pids.includes(d.id) && s.alive[d.id] && d.id !== id)) s.votes[id] = d.id;
      if (alivePids(s).every((p) => s.votes[p])) s.advanceAt = Date.now() + 2000;
    }
  },

  onHostInput(ctx, s, d) {
    if (d.step !== undefined && d.step !== s.step) return;
    if (d.type === 'auto' && s.narratorId && !ctx.isConnected(s.narratorId) && s.phase !== 'end') {
      // The former moderator remains a spectator and never receives a role.
      s.narratorId = null;
      setPhase(s, s.phase, s.total);
    } else if (d.type === 'skip' && s.phase !== 'end') advance(ctx, s);
    else if (d.type === 'prompt' && s.phase === 'discuss') {
      s.prompt = s.nextPrompt();
    } else if (d.type === 'add' && s.phase !== 'end') {
      s.endsAt = Math.max(Date.now(),s.endsAt) + 30000;
      s.total += 30000;
      s.advanceAt = null;
    } else if (d.type === 'say' && !s.narratorId) s.say = d.text ? { text: String(d.text).slice(0, 200), until: Date.now() + 20000 } : null;
  },

  tick(ctx, s, now) {
    if (s.phase === 'end') return;
    s.reactions = s.reactions.filter((r) => now - r.at < 7000);
    if (s.narratorId) return;
    if ((s.advanceAt && now >= s.advanceAt) || now >= s.endsAt) advance(ctx, s);
  },

  hostView(ctx, s) {
    const night = s.phase.startsWith('night');
    const v = {
      phase: s.phase, endsAt: s.phase === 'end' ? null : s.endsAt, total: s.total, round: s.round, night,
      actor: night ? s.phase.replace('night_', '') : null,
      alive: alivePids(s), dead: s.dead.map(({id,how,round}) => ({id,how,round})), narration: narrate(s), reactions: s.reactions,
      roleInfo: ROLE_INFO, counts: { grinch: s.pids.filter((i) => s.roles[i] === 'grinch').length },
      controls: s.phase === 'end' ? [] : [{ label: '＋30s', send: { type: 'add', secs: 30 } }, { label: '⏭ Skip', send: { type: 'skip' } }],
      narratorBox: !s.narratorId,
    };
    if (s.narratorId) {
      v.narratorId = s.narratorId;
      v.narratorName = s.names[s.narratorId];
      v.narratorOnline = ctx.isConnected(s.narratorId);
      v.narration = '';
      if (s.phase !== 'discuss') v.endsAt = null;
      v.controls = [];
      if (s.phase !== 'end') {
        v.controls.push({label:'Advance phase',send:{type:'skip',step:s.step}});
        if (s.phase === 'discuss') v.controls.push({label:'+30s',send:{type:'add',step:s.step}});
        if (!v.narratorOnline) v.controls.push({label:'Switch to automatic',send:{type:'auto',step:s.step}});
      }
    }
    if (s.phase === 'dawn') v.dawn = s.dawn;
    if (s.phase === 'discuss') {
      v.prompt = s.prompt;
      if (s.promptCount > 1) v.controls.push({label:'New prompt',send:{type:'prompt'}});
    }
    // Keep the live ballot secret until voting closes.
    if (s.phase === 'vote') v.ballots = Object.keys(s.votes).length;
    if (s.phase === 'result') v.votes = s.result.votes;
    if (s.phase === 'result') v.result = { eliminated: s.result.eliminated, role: s.result.role };
    if (s.phase === 'end') { v.winner = s.winner; v.roles = s.roles; }
    return v;
  },

  playerView(ctx, s, me) {
    if (me.id === s.narratorId) return narratorView(ctx,s);
    if (!s.pids.includes(me.id)) return { phase: 'wait', text: 'A game is in progress. You\'ll join the next one!' };
    const alive = !!s.alive[me.id];
    const role = s.roles[me.id];
    const v = {
      phase: s.phase, endsAt: s.phase === 'end' ? null : s.endsAt, total: s.total, alive, role, roleInfo: ROLE_INFO[role],
      aliveIds: alivePids(s), round: s.round, narratorId:s.narratorId,
      narration:s.narratorId ? '' : narrate(s),
    };
    if (role === 'grinch') v.mates = s.pids.filter((i) => s.roles[i] === 'grinch' && i !== me.id);
    if (!alive) { v.roles = s.roles; v.deadInfo = s.dead.find((d) => d.id === me.id); }
    const ph = s.phase;
    if (ph === 'night_grinch' && alive && role === 'grinch') { v.choice = s.night.grinch[me.id] || null; v.targets = alivePids(s).filter((i) => s.roles[i] !== 'grinch'); v.mateChoices = Object.fromEntries(Object.entries(s.night.grinch)); }
    if (ph === 'night_detective' && alive && role === 'detective') { v.choice = s.night.detective; v.targets = alivePids(s).filter((i) => i !== me.id); if (s.night.detective) v.result = s.night.detResult; }
    if (ph === 'night_nurse' && alive && role === 'nurse') { v.choice = s.night.nurse; v.targets = alivePids(s); }
    if (ph === 'dawn') v.dawn = s.dawn;
    if (ph === 'vote' && alive) { v.myVote = s.votes[me.id] || null; v.targets = alivePids(s).filter((i) => i !== me.id); }
    if (ph === 'discuss') {
      v.prompt = s.prompt;
      if (alive && role === 'detective') v.notes = s.notes;
    }
    if (ph === 'result') v.result = { eliminated: s.result.eliminated, role: s.result.role };
    if (ph === 'end') { v.winner = s.winner; v.roles = s.roles; }
    return v;
  },
};
