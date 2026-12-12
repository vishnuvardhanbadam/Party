'use strict';

// All three games share a timed, one-ballot-per-seat round. Only projections of
// the state go over the wire. The host never needs an individual ballot.
const tea = [
  'Who do you secretly hate working with?',
  'Who would you hit with a snowball after a 4:59 meeting invite?',
  'Whose “quick question” makes you close your laptop?',
  'Who would trade the entire team for a corner office?',
  'Who acts single the second the work trip starts?',
  'Who would you mute in real life if you could?',
  'Who do you trust with a secret for exactly eight minutes?',
  'Who would take credit for your idea while sharing your screen?',
  'Whose resignation would make you update your own résumé?',
  'Who’s the reason you have a second group chat?',
  'Who would you fake a dentist appointment to avoid carpooling with?',
  'Who would you tell about a job offer before telling your boss?',
  'Whose “per my last email” sounds like a threat?',
  'Who could expense a first date and get it approved?',
  'Who’s most likely to kiss a coworker and blame the mistletoe?',
  'Who would accidentally share the salary spreadsheet at the Christmas party?',
  'Who would you let read your DMs for ten seconds?',
  'Whose out-of-office reply brings you the most peace?',
  'Who would you hire as your boss if you actually got a vote?',
  'Who’s secretly running this place?',
  'Who could get a raise by threatening to take the office snacks with them?',
  'Who would flirt with someone in the comments of a shared spreadsheet?',
  'Who would you trust to fake a call so you could escape a bad date?',
  'Who would get a standing ovation for finally turning their mic off?',
  'Who could give a perfect presentation with absolutely no idea what the slides say?',
  'Who would accidentally send the roast straight to the person being roasted?',
  'Who would you pick as your office crush if you had to choose tonight?',
];
const survey = [
  'Have you ever had a crush on someone in this room?',
  'Have you ever called in sick for a job interview?',
  'Have you ever added a fake meeting to your calendar just to get some peace?',
  'Have you ever kept a coworker on mute outside of meetings?',
  'Would you let your team read your last three texts for a week of extra vacation?',
  'Have you ever looked up a coworker’s salary range before their first day?',
  'Would you take a 10% pay cut to never attend another meeting?',
  'Have you ever watched a coworker get in trouble for something you did?',
  'Have you typed “hahaha” while absolutely furious?',
  'Have you checked a coworker’s calendar to see if they were lying?',
  'Have you ever pretended your mic was broken?',
  'Would you take a 20% raise to give your boss access to your work DMs?',
  'Have you ever deleted a message because you sent it to the person it was about?',
  'Do you know exactly who you’d fire if you were in charge tomorrow?',
  'Have you ever dressed up for one specific coworker?',
  'Have you cried at work and blamed allergies?',
  'Would you quit today if your rent was covered for six months?',
  'Have you ever regifted your office Secret Santa present?',
  'Have you taken a meeting from bed without anyone knowing?',
  'Have you ever been on a date with a coworker?',
  'Have you taken a screenshot of a chat and sent it to someone else in this room?',
];
const festive = {
  beans: [
    'Who would steal their own gift back three times at White Elephant?',
    'Who would pick their Secret Santa by checking everyone’s handwriting?',
    'Who would say “one song” and take over Christmas karaoke?',
    'Who would forward the party photos to the one person who missed it?',
    'Who could talk their way off Santa’s naughty list?',
    'Who would keep the good biscuits and leave an empty tin in the break room?',
    'Who would bring a date to Christmas dinner just to make someone jealous?',
    'Who would show up in a full Santa suit and refuse to break character?',
  ],
  room: [
    'Have you ever pretended to love a Christmas present you hated?',
    'Have you ever bought your Secret Santa gift on the way to the party?',
    'Would you trade your year-end party for one extra day off?',
    'Have you ever peeked at your presents before Christmas morning?',
    'Have you ever muted the family chat on Christmas Day?',
    'Would you sing a solo Christmas carol for a $100 gift card?',
    'Have you ever blamed Santa for a gift you forgot to buy?',
    'Would you swap Christmas gifts for a snow day with your friends?',
  ]
};
const topics = ['a Christmas party disaster', 'your worst Secret Santa gift', 'a holiday lie you got away with',
  'a meeting you took from a ridiculous place', 'the time your manager caught you pretending to work',
  'an office rumor you accidentally started', 'a reply-all that still haunts you', 'a completely unnecessary lie you told HR',
  'the weirdest thing you’ve expensed', 'a lunchtime mission that ran late', 'an embarrassing autocorrect',
  'an unforgettable first day', 'the strangest thing you’ve done on mute', 'a time your pet joined a call',
  'a DM you regret', 'your pettiest act of office revenge', 'a close call on a video call',
  'a work crush', 'an excuse for missing a deadline', 'something you got away with at work'];

function makeDeck(ctx, id, config) {
  const custom = ctx.shuffle(config.items || []);
  const builtIn = id === 'bluff' ? ctx.shuffle(topics) : ctx.shuffle(id === 'beans' ? tea : survey);
  if (id !== 'bluff') {
    const seasonal = ctx.shuffle(festive[id]);
    builtIn.unshift(...ctx.shuffle([...seasonal.splice(0,2), ...builtIn.splice(0,3)]));
    builtIn.push(...seasonal);
  }
  if (!custom.length) return builtIn;
  // Start with a submission even on a short mixed game.
  const cards = config.mix ? custom.flatMap((q,i) => i < builtIn.length ? [q,builtIn[i]] : [q]).concat(builtIn.slice(custom.length)) : custom;
  return [...new Set(cards)];
}
function write(ctx, s) {
  s.index = 0;
  s.size = 0;
  s.tasks = new Map(s.ids.map(id => [id, !!ctx.rand(2)]));
  s.prompt = s.deck[s.cycle];
  open(ctx, s, 'write', s.seconds);
}
function open(ctx, s, phase, seconds) {
  s.extended = false;
  s.feedback = new Map();
  s.phase = phase;
  s.turn++;
  s.total = seconds * 1000;
  s.endsAt = seconds ? ctx.now() + s.total : null;
  s.votes = new Map();
  s.result = null;
  s.points = new Map();
  s.eligible = s.ids.filter(id => phase !== 'guess' || id !== s.stories[s.index].author);
}
function nextStory(ctx, s) {
  s.prompt = s.stories[s.index].text;
  open(ctx, s, 'guess', 24);
}
function resolve(ctx, s) {
  const valid = [...s.votes].filter(([, v]) => v !== null);
  if (s.phase === 'write') {
    s.stories = ctx.shuffle(valid.map(([author, text]) => ({ author, text, truth: s.tasks.get(author) })));
    s.tasks.clear();
    s.size = s.stories.length;
    if (s.size >= 2) return nextStory(ctx, s);
    s.stories = [];
    s.size = 1;
    s.result = { empty: true };
  } else if (s.phase === 'guess') {
    const truth = s.stories[s.index].truth;
    const fooled = valid.filter(([, vote]) => vote !== truth).length;
    s.result = { truth, fooled, count: valid.length };
    s.feedback.set(s.stories[s.index].author, { myStory:true });
    // Public score deltas could identify the author. Give private feedback only.
    for (const [id, vote] of valid) s.points.set(id, vote === truth);
  } else if (valid.length < 3) {
    s.result = { empty: true };
  } else if (s.id === 'beans') {
    const tally = new Map();
    for (const [, id] of valid) tally.set(id, 1 + (tally.get(id) || 0));
    const high = Math.max(...tally.values());
    s.result = { high, winners: high < 2 ? [] : s.ids.filter(id => tally.get(id) === high) };
    if (s.result.winners.length) {
      for (const [id,target] of valid) s.points.set(id,s.result.winners.includes(target));
    }
  } else {
    const yes = valid.filter(([, v]) => v.yes).length;
    const percent = Math.round(100 * yes / valid.length);
    const distance = Math.min(...valid.map(([, v]) => Math.abs(percent - v.guess)));
    const winners = valid.filter(([, v]) => Math.abs(percent - v.guess) === distance).map(([id]) => id);
    for (const id of winners) ctx.addScore(id, 100);
    for (const [id,v] of valid) s.feedback.set(id,{ guess:v.guess });
    s.result = { percent, winners, distance };
  }
  // These running stats stay on the player's screen, outside the public leaderboard.
  for (const [id,correct] of s.points) {
    const tally = s.tallies.get(id);
    if (correct) tally.hits++;
    tally.tries++;
    s.feedback.set(id,{hits:tally.hits,tries:tally.tries});
  }
  s.votes.clear();
  s.phase = 'reveal';
  s.turn++;
  s.endsAt = null;
  ctx.sound('bells');
}
function view(s) {
  return { phase: s.phase, turn: s.turn, prompt: s.prompt, index: s.index, size: s.size,
    cycle:s.cycle, cycles:s.cycles, endsAt: s.endsAt, total: s.total, result: s.result };
}
module.exports = function create(meta) {
  return {
    ...meta, min: 3, max: 16,
    templates: meta.id === 'bluff' ? topics.slice() : [...(meta.id === 'beans' ? tea : survey), ...festive[meta.id]],
    init(ctx, players, config={}) {
      const ids = players.map(p => p.id);
      const deck = makeDeck(ctx,meta.id,config);
      const bluff = meta.id === 'bluff';
      const rounds = Math.min(config.rounds || (bluff ? 1 : 5),deck.length);
      const s = { id:meta.id, ids, deck, index:0, turn:0, size:rounds, cycle:0, cycles:bluff ? rounds : 1,
        seconds:config.seconds || (bluff ? 75 : 35),
        tallies:new Map(ids.map(id=>[id,{hits:0,tries:0}])) };
      if (bluff) write(ctx,s);
      else {
        s.prompt = deck[0];
        open(ctx,s,'vote',s.seconds);
      }
      return s;
    },
    onInput(ctx, s, me, d) {
      const id = me.id;
      if (!s.endsAt || ctx.now() >= s.endsAt || d.turn !== s.turn || !s.eligible.includes(id) || s.votes.has(id)) return;
      if (d.type === 'pass') s.votes.set(id, null);
      else if (d.type !== 'vote') return;
      else if (s.phase === 'write') {
        const text = typeof d.text === 'string' && d.text.trim().slice(0, 140);
        if (text) s.votes.set(id, text);
      } else if (s.phase === 'guess') {
        if (typeof d.truth === 'boolean') s.votes.set(id, d.truth);
      } else if (s.id === 'room') {
        if (typeof d.yes === 'boolean' && Number.isInteger(d.guess) && d.guess >= 0 && d.guess <= 100)
          s.votes.set(id, { yes: d.yes, guess: d.guess });
      } else if (id !== d.target && s.ids.includes(d.target)) s.votes.set(id, d.target);
    },
    tick(ctx, s, now) {
      if (s.endsAt && (now >= s.endsAt || s.eligible.every(id => s.votes.has(id) || !ctx.isConnected(id)) && s.votes.size > 0)) resolve(ctx, s);
    },
    onHostInput(ctx, s, d) {
      if (d.turn !== s.turn) return;
      if (s.endsAt) {
        if (d.type === 'close') resolve(ctx, s);
        else if (d.type === 'extend' && !s.extended && ctx.now() < s.endsAt) {
          s.extended=true; s.endsAt+=15000; s.total+=15000;
        } else if (d.type === 'skip' && s.phase === 'write' && s.deck.length > s.cycles) {
          s.deck.splice(s.cycle,1);
          write(ctx,s);
        } else if (d.type === 'skip' && (s.id === 'beans' || s.id === 'room')) {
          if (s.size === s.deck.length) return;
          s.deck.splice(s.index, 1);
          s.prompt = s.deck[s.index];
          open(ctx, s, 'vote', s.seconds);
        }
      } else if (d.type === 'next') {
        if (++s.index >= s.size) {
          if (s.id === 'bluff' && ++s.cycle < s.cycles) return write(ctx,s);
          return ctx.end();
        }
        if (s.id === 'bluff') return nextStory(ctx, s);
        s.prompt = s.deck[s.index];
        open(ctx, s, 'vote', s.seconds);
      }
    },
    hostView(ctx, s) {
      const control = (label, type, big = true) => ({ label, big, send: { type, turn: s.turn } });
      const last = s.index + 1 === s.size;
      const next = last && s.cycle + 1 === s.cycles ? 'Finish' :
        s.id === 'bluff' ? (last ? 'Next topic' : 'Next story') : 'Next round';
      const controls = s.endsAt ? [control(s.phase === 'write' ? 'Start guessing' : 'Reveal now', 'close')]
        : [control(next,'next')];
      if (s.endsAt && !s.extended) controls.push(control('+15 seconds','extend',false));
      if (s.phase === 'write' && s.deck.length > s.cycles) controls.push(control('Skip topic','skip',false));
      if (s.endsAt && ['beans','room'].includes(s.id) && s.deck.length > s.size)
        controls.push(control('Skip question', 'skip', false));
      return { ...view(s), controls, responded:s.votes.size, eligible:s.eligible.length };
    },
    playerView(ctx, s, me) {
      const v = view(s);
      if (!s.ids.includes(me.id)) return { ...v, spectator: true };
      if (!s.endsAt) {
        Object.assign(v, s.feedback.get(me.id));
        if (s.points.has(me.id)) v.correct = s.points.get(me.id);
      } else if (!s.eligible.includes(me.id)) v.author = true;
      else if (s.votes.has(me.id)) v.locked = true;
      else if (s.phase === 'write') v.truth = s.tasks.get(me.id);
      else if (s.phase === 'vote' && s.id !== 'room') v.targets = s.ids.filter(id => id !== me.id && ctx.isConnected(id));
      return v;
    }
  };
};
