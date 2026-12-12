'use strict';
// "Antler Up!" — Heads Up. Holder puts phone on forehead; everyone ELSE sees the word on their phone and gives clues.
// The host screen NEVER shows the word.
const { shuffle, deck } = require('../lib/util');

const L = (s) => s.split('|').map((x) => x.trim()).filter(Boolean);
const DECKS = {
  movies: { name: 'Christmas Movies', emoji: '🎬', cards: L('Elf|Home Alone|The Grinch|Polar Express|Die Hard|Love Actually|A Christmas Story|National Lampoon\'s Christmas Vacation|The Santa Clause|Jingle All the Way|Frozen|Rudolph the Red-Nosed Reindeer|Charlie Brown Christmas|It\'s a Wonderful Life|Miracle on 34th Street|The Nightmare Before Christmas|Arthur Christmas|Klaus|The Muppet Christmas Carol|Scrooged|Bad Santa|Fred Claus|Four Christmases|The Holiday|Deck the Halls|Christmas with the Kranks|Home Alone 2|White Christmas|The Christmas Chronicles|Noelle|Last Christmas|Santa Claus Is Comin\' to Town|Frosty the Snowman|How the Grinch Stole Christmas|Prancer|Surviving Christmas|The Family Stone|Eight Crazy Nights|Olaf\'s Frozen Adventure|A Charlie Brown Christmas|Santa Buddies|Mickey\'s Christmas Carol|The Year Without a Santa Claus') },
  foods: { name: 'Holiday Foods', emoji: '🍪', cards: L('Gingerbread House|Candy Cane|Eggnog|Fruitcake|Roast Turkey|Mashed Potatoes|Cranberry Sauce|Stuffing|Sugar Cookies|Hot Chocolate|Mince Pie|Yule Log|Christmas Pudding|Honey Ham|Pigs in Blankets|Peppermint Bark|Mulled Wine|Panettone|Roasted Chestnuts|Apple Cider|Fudge|Brussels Sprouts|Pumpkin Pie|Candied Yams|Green Bean Casserole|Cheese Ball|Shortbread|Marshmallows|Chocolate Coin|Gingerbread Man|Peanut Brittle|Spiced Nuts|Latkes|Tamales|Prime Rib|Dinner Rolls|Cinnamon Rolls|Snowball Cookies|Eggnog Latte|Peppermint Mocha|Truffles|Toffee|Popcorn Garland|Figgy Pudding|Cookies for Santa|Carrots for Reindeer') },
  animals: { name: 'Animals', emoji: '🦊', cards: L('Penguin|Reindeer|Polar Bear|Arctic Fox|Snowy Owl|Corgi|Hedgehog|Red Panda|Sloth|Giraffe|Octopus|Kangaroo|Flamingo|Hippo|Peacock|Platypus|Narwhal|Walrus|Seal|Moose|Squirrel|Raccoon|Goat|Llama|Alpaca|Pug|Chameleon|Dolphin|Tiger|Gorilla|Elephant|Camel|Skunk|Beaver|Otter|Koala|Panda|Lobster|Jellyfish|Rooster|Duck|Turkey|Woodpecker|Bat|Frog|Snail|Cow|Shark|Eagle|Seahorse') },
  office: { name: 'Office Things', emoji: '🖨️', cards: L('Printer Jam|Reply All|Stapler|Coffee Machine|Water Cooler|Conference Call|Meeting That Could Be an Email|Sticky Notes|Cubicle|Whiteboard|Spreadsheet|Lanyard|Out of Office|Mute Button|Awkward Elevator Ride|Free Donuts|Secret Santa|Ugly Sweater Day|Performance Review|Zoom Background|Standing Desk|Break Room Microwave|Office Plant|Paper Clip|Hole Puncher|Fax Machine|Password Reset|Dress Code|Casual Friday|Promotion|Team Building|Deadline|Quarterly Report|Slideshow|Lunch Meeting|Business Card|Swivel Chair|Mouse Pad|Keyboard Shortcut|Sick Day|Overtime|Inbox Zero|Calendar Invite|Open Floor Plan|Company Retreat|Name Badge|Photocopier|Pen Thief|Laptop Charger') },
  songs: { name: 'Christmas Songs', emoji: '🎶', cards: L('Jingle Bells|Silent Night|All I Want for Christmas Is You|Rudolph the Red-Nosed Reindeer|Last Christmas|Let It Snow|Frosty the Snowman|Deck the Halls|Joy to the World|White Christmas|Santa Claus Is Coming to Town|Feliz Navidad|Carol of the Bells|The Twelve Days of Christmas|Jingle Bell Rock|Rockin\' Around the Christmas Tree|Winter Wonderland|Do They Know It\'s Christmas|Baby It\'s Cold Outside|O Holy Night|Away in a Manger|Little Drummer Boy|Blue Christmas|Santa Baby|Mistletoe|Holly Jolly Christmas|It\'s Beginning to Look a Lot Like Christmas|Hark! The Herald Angels Sing|O Come All Ye Faithful|We Wish You a Merry Christmas|Wonderful Christmastime|Underneath the Tree|Run Rudolph Run|Sleigh Ride|Silver Bells|I Saw Mommy Kissing Santa Claus|Grandma Got Run Over by a Reindeer|The First Noel|Walking in the Air|Fairytale of New York|Happy Xmas|Christmas Tree Farm|Mele Kalikimaka|Little Saint Nick') },
};
DECKS.mixed = { name: 'Mixed Bag', emoji: '🎁', cards: Object.values(DECKS).flatMap((d) => d.cards) };

const TEAMS = { red: { name: 'Cranberry Crew', color: '#c0283d' }, green: { name: 'Pine Pals', color: '#2e8b57' } };
const READY_MS = 45000, COUNT_MS = 3000, PLAY_MS = 60000, END_MS = 9000;

function setPhase(s, name, ms) { s.phase = name; s.endsAt = ms ? Date.now() + ms : null; s.total = ms || 0; }
const holder = (s) => s.turns[s.ti].holder;
const teamOf = (s, id) => (s.teams.red.includes(id) ? 'red' : 'green');

function availableDecks(config) {
  if (!config.items?.length) return DECKS;
  const cards = [...new Set(config.items)];
  const custom = { name: 'Our cards', emoji: '⭐', cards };
  if (!config.mix) return { custom };
  // A small uploaded pack would otherwise disappear in the hundreds of house cards.
  return { custom: { ...custom, name: 'Our party mix', opening: cards, cards: [...new Set([...cards, ...DECKS.mixed.cards])] } };
}
function nextWord(s) {
  s.word = s.next();
  s.card++;
}
function beginTurn(s) {
  s.got = []; s.passed = []; s.word = null; s.streak = 0; s.best = 0;
  setPhase(s, 'ready', READY_MS);
}
function endTurn(ctx, s) {
  s.word = null;
  setPhase(s, 'turnend', END_MS);
  ctx.sound('buzz');
}
function nextTurn(ctx, s) {
  s.ti++;
  if (s.ti >= s.turns.length) {
    setPhase(s, 'results');
    const winner = s.score.red === s.score.green ? 'tie' : s.score.red > s.score.green ? 'red' : 'green';
    s.winner = winner;
    if (winner !== 'tie') s.teams[winner].forEach((id) => ctx.addScore(id, 100));
    ctx.sound('fanfare');
    return;
  }
  beginTurn(s);
}

module.exports = {
  id: 'antler', name: 'Antler Up!', tagline: 'Heads-up charades · 3+ players', emoji: '🦌', icon: 'antlers',
  desc: 'Guess the word on your forehead while everyone helps. Tilt down for correct or up to pass. Three in a row earns a team bonus.', min: 3, max: 16,
  decks: DECKS, templates: DECKS.office.cards,

  init(ctx, players, config = {}) {
    const ids = shuffle(players.map((p) => p.id));
    const teams = { red: [], green: [] };
    ids.forEach((id, i) => teams[i % 2 ? 'green' : 'red'].push(id));
    const turns = [];
    const count = config.rounds || teams.red.length * 2;
    for (let i = 0; i < count; i++) {
      const team = i % 2 ? 'green' : 'red';
      turns.push({ team, holder: teams[team][Math.floor(i / 2) % teams[team].length] });
    }
    const s = { mime:!!config.mime, decks: availableDecks(config), card: 0, playMs: config.seconds * 1000 || PLAY_MS, teams, turns, ti: 0, score: { red: 0, green: 0 }, deckId: null, names: Object.fromEntries(players.map((p) => [p.id, p.name])), got: [], passed: [], word: null, winner: null };
    setPhase(s, 'deck');
    return s;
  },

  onInput(ctx, s, me, d) {
    const id = me.id;
    if (!s.turns) return;
    if (s.phase === 'ready' && id === holder(s) && d.type === 'ready') { setPhase(s, 'countdown', COUNT_MS); }
    else if (s.phase === 'play' && id === holder(s) && (d.type === 'ok' || d.type === 'pass') && s.word) {
      if (d.card !== undefined && d.card !== s.card) return;
      if (d.type === 'ok') {
        s.got.push(s.word); s.score[s.turns[s.ti].team]++;
        ctx.addScore(id, 10); s.teams[teamOf(s, id)].forEach((m) => m !== id && ctx.addScore(m, 5));
        s.streak++;
        s.best = Math.max(s.best, s.streak);
        const bonus = s.streak % 3 === 0;
        if (bonus) s.teams[teamOf(s,id)].forEach(m => ctx.addScore(m, 5));
        ctx.sound(bonus ? 'bells' : 'ding');
      } else {
        s.streak = 0;
        s.passed.push(s.word);
      }
      // A tiny pack cannot be farmed indefinitely by tapping the same answer.
      if (s.got.length + s.passed.length >= s.decks[s.deckId].cards.length) endTurn(ctx, s);
      else nextWord(s);
    }
  },

  onHostInput(ctx, s, d) {
    if (d.type === 'deck' && s.phase === 'deck' && Object.hasOwn(s.decks,d.id)) {
      s.deckId = d.id;
      const cards = s.decks[d.id].cards;
      // Give party cards the opening slot when a small upload is mixed in.
      if (s.decks[d.id].opening) {
        const opening = shuffle(s.decks[d.id].opening);
        const rest = shuffle(cards.filter(card => !opening.includes(card)));
        const mixed = [];
        while (opening.length || rest.length) {
          if (opening.length) mixed.push(opening.pop());
          if (rest.length) mixed.push(rest.pop());
        }
        const cycle = deck(cards);
        s.next = () => mixed.shift() || cycle();
      } else s.next = deck(cards);
      beginTurn(s);
    } else if (d.type === 'skip') {
      if (s.phase === 'ready') setPhase(s, 'countdown', COUNT_MS);
      else if (s.phase === 'countdown') this.tick(ctx, s, s.endsAt);
      else if (s.phase === 'play') endTurn(ctx, s);
      else if (s.phase === 'turnend') nextTurn(ctx, s);
    } else if (d.type === 'skipturn' && ['ready', 'countdown', 'play'].includes(s.phase)) { nextTurn(ctx, s); }
  },

  tick(ctx, s, now) {
    if (!s.endsAt || now < s.endsAt) return;
    if (s.phase === 'ready') setPhase(s, 'countdown', COUNT_MS);
    else if (s.phase === 'countdown') { nextWord(s); setPhase(s, 'play', s.playMs); ctx.sound('go'); }
    else if (s.phase === 'play') endTurn(ctx, s);
    else if (s.phase === 'turnend') nextTurn(ctx, s);
  },

  hostView(ctx, s) {
    const v = { mime:s.mime, phase: s.phase, endsAt: s.endsAt, total: s.total, teamInfo: TEAMS, controls: [], narratorBox: false };
    if (s.phase === 'deck') {
      v.seconds = s.playMs/1000; v.turns = s.turns.length;
      v.decks = Object.entries(s.decks).map(([id, d]) => ({ id, name: d.name, emoji: d.emoji, count: d.cards.length }));
      v.controls = [];
      return v;
    }
    v.teams = s.teams; v.score = s.score; v.deck = s.decks[s.deckId] && { name: s.decks[s.deckId].name, emoji: s.decks[s.deckId].emoji };
    if (s.phase === 'results') { v.winner = s.winner; return v; }
    v.holder = holder(s); v.team = s.turns[s.ti].team; v.turn = s.ti + 1; v.turns = s.turns.length;
    v.gotCount = s.got.length; v.passCount = s.passed.length;
    v.streak = s.streak; v.best = s.best; v.next = s.turns[s.ti + 1]?.holder;
    v.controls = s.phase === 'turnend' ? [{ label: '⏭ Next turn', send: { type: 'skip' } }] : [{ label: s.phase === 'play' ? 'Finish turn' : 'Start now', send: { type: 'skip' } }, { label: '🚫 Skip player', send: { type: 'skipturn' } }];
    return v;
  },

  playerView(ctx, s, me) {
    if (![...s.teams.red,...s.teams.green].includes(me.id)) return { phase:'wait' };
    const v = { mime:s.mime, phase: s.phase };
    if (s.phase === 'deck') return v;
    if (s.phase === 'results') return { phase: 'results', winner: s.winner, score: s.score, myTeam: teamOf(s, me.id), teamInfo: TEAMS };
    const h = holder(s), team = s.turns[s.ti].team;
    Object.assign(v, { holder: h, team, myTeam: teamOf(s, me.id), isHolder: me.id === h, endsAt: s.endsAt, total: s.total, score: s.score, teamInfo: TEAMS, gotCount: s.got.length });
    if (s.phase === 'play') { v.word = s.word; v.card = s.card; v.streak = s.streak; }
    if (s.phase === 'turnend') { v.got = s.got; v.passed = s.passed; v.best = s.best; }
    return v;
  },
};
