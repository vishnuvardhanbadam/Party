'use strict';
// Jingle Jungle Party — server. Owns ALL game state. Phones send input events; the host screen only renders.
const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');
const { WebSocketServer } = require('ws');
const QRCode = require('qrcode');

const PORT = parseInt(process.env.PORT || '3000', 10);
const PUB = path.join(__dirname, 'public');
const MAX_PLAYERS = 16;
const SCENES = require('./public/shared/scenes');
const { hostGate, songQueue } = require('./lib/party-host');
const {randomBytes, randomInt} = require('node:crypto');
const online = !!(process.env.PUBLIC_URL || process.env.RAILWAY_PROJECT_ID || process.env.NODE_ENV === 'production');
const origin = online && new URL(process.env.PUBLIC_URL).origin;
if (online && (!origin.startsWith('https://') || !process.env.PARTY_DB ||
    (!process.env.HOST_PASSWORD_HASH && !(process.env.HOST_PASSWORD?.length >= 12)))) {
  throw Error('Online hosting requires HTTPS PUBLIC_URL, PARTY_DB and host credentials');
}
const authenticate = hostGate(process.env.HOST_PASSWORD, process.env.HOST_PASSWORD_HASH);
const storage = require('./lib/storage')(process.env.PARTY_DB);
const saved = storage.initial;
const gifts = require('./public/shared/gifts');
const packs = require('./public/shared/packs');
const setups = storage.setups;
let narrator = null; // A seat assignment is valid only in the current live room.
const songs = songQueue(saved.songs);
const playback = require('./lib/playback')(songs,send,saved.volume);
const search = require('./lib/music-search');
const remote=require('./lib/remote')(()=>online ? origin+'/remote.html' : `http://${lanIPs()[0]||'localhost'}:${PORT}/remote.html`);
const TICK_MS = 250;

// ---------- games (plug-ins) ----------
const GAMES = {};
for (const f of fs.readdirSync(path.join(__dirname, 'games'))) {
  if (!f.endsWith('.js')) continue;
  const g = require(path.join(__dirname, 'games', f));
  g.id = g.id || f.replace(/\.js$/, '');
  GAMES[g.id] = g;
}
const PARTY_NAME = process.env.PARTY_NAME || 'Sush’s Christmas Party';
const AV_DIR = path.join(PUB, 'assets/avatars');
const hueColor = (str) => { let h = 0; for (const c of str) h = (h * 31 + c.charCodeAt(0)) % 360; const f = (n) => { const k = (n + h / 30) % 12, a = 0.55 * Math.min(0.55, 1 - 0.55); const v = 0.55 - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)); return Math.round(v * 255).toString(16).padStart(2, '0'); }; return '#' + f(0) + f(8) + f(4); };
// built-in avatars + anything you drop into public/assets/avatars/custom/  (subfolder name = tab name)
function loadAvatars() {
  const base = JSON.parse(fs.readFileSync(path.join(AV_DIR, 'manifest.json'), 'utf8'));
  const root = path.join(AV_DIR, 'custom'), extra = [];
  const IMG = /\.(png|jpe?g|webp|gif|svg|avif)$/i;
  const pretty = (n) => n.replace(/[-_]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
  const scan = (dir, tab) => {
    let items = []; try { items = fs.readdirSync(dir, { withFileTypes: true }); } catch { return; }
    for (const it of items.sort((a, b) => a.name.localeCompare(b.name))) {
      if (it.name.startsWith('.')) continue;
      const rel = path.relative(AV_DIR, path.join(dir, it.name)).split(path.sep).map(encodeURIComponent).join('/');
      if (it.isDirectory() && dir === root) scan(path.join(dir, it.name), pretty(it.name));
      else if (it.isFile() && IMG.test(it.name)) {
        const nm = it.name.replace(/\.[^.]+$/, '');
        extra.push({ id: 'c_' + rel.replace(/[^a-z0-9]/gi, '_').toLowerCase(), name: pretty(nm), tab, color: hueColor(nm), file: '/assets/avatars/' + rel, custom: true });
      }
    }
  };
  scan(root, 'Custom');
  return base.concat(extra);
}
let AVATARS = loadAvatars();
let AVATAR_BY_ID = Object.fromEntries(AVATARS.map((a) => [a.id, a]));
const refreshAvatars = () => { AVATARS = loadAvatars(); AVATAR_BY_ID = Object.fromEntries(AVATARS.map((a) => [a.id, a])); };

// ---------- room ----------
const rand = (n) => Math.floor(Math.random() * n);
const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = rand(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const makeCode = () => Array.from({ length: online ? 8 : 4 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ'[randomInt(24)]).join('');
const room = {
  code: saved.code || (!online && process.env.ROOM) || makeCode(),
  scene: saved.scene || SCENES[0].id,
  mode: 'lobby', // lobby | picking | game | scores
  gameId: null,
  state: null,
  gifts: saved.gifts || gifts.initial(),
  players: new Map((saved.players || []).map(p => [p.id, {...p, connected:false, ws:null}])),
  hosts: new Set(),
  toast: null,
};
let pidSeq = saved.nextId || 1;

const pub = (p) => ({ id: p.id, name: p.name, avatar: p.avatar, color: p.color, score: p.score, connected: p.connected });
const allPlayers = () => [...room.players.values()];
const connected = () => allPlayers().filter((p) => p.connected);

function send(ws, msg) { if (ws && ws.readyState === 1) ws.send(JSON.stringify(msg)); }

// context handed to game modules
const ctx = {
  now: () => Date.now(),
  rand, shuffle,
  players: () => allPlayers().map(pub),
  player: (id) => { const p = room.players.get(id); return p ? pub(p) : null; },
  isConnected: (id) => !!(room.players.get(id) && room.players.get(id).connected),
  addScore: (id, n) => { const p = room.players.get(id); if (p) p.score += Math.round(n); },
  toHost: (msg) => room.hosts.forEach((h) => send(h, msg)),
  toPlayer: (id, msg) => { const p = room.players.get(id); if (p) send(p.ws, msg); },
  end: () => endGame(),
  sound: (name) => room.hosts.forEach((h) => send(h, { t: 'sfx', name })),
};

function startGame(id) {
  if (typeof id!=='string'||!Object.hasOwn(GAMES,id)) return;
  const g = GAMES[id];
  const config = {...setups[id]?.config};
  if (id==='mafia' && narrator) {
    if (!ctx.isConnected(narrator)) return toast('Reconnect the narrator or select a new one in Game settings.');
    config.narrator=narrator;
  }
  const n = connected().length - (config.narrator ? 1 : 0);
  if (n < g.min) { toast(`${g.name} needs at least ${g.min} players`); return; }
  if (g.max && n > g.max) { toast(`${g.name} supports up to ${g.max} players`); return; }
  room.mode = 'game';
  room.gameId = id;
  room.state = g.init(ctx, connected().map(pub), config);
}
function endGame(to = 'scores') {
  room.mode = to; room.gameId = null; room.state = null;
}
function toast(text) { room.toast = { text, id: Date.now() }; }

// ---------- views ----------
function gameMeta() {
  return Object.values(GAMES).map(g=>{
    const entry=setups[g.id], config=entry?.config;
    const extra=g.id==='mafia' && narrator ? 1 : 0;
    return {id:g.id,name:g.name,tagline:g.tagline,desc:g.desc,min:g.min+extra,max:(g.max||16)+extra,
      emoji:g.emoji,icon:g.icon,setup:{count:config?.items.length||0,revision:entry?.revision||0,
        rounds:config?.rounds,mime:config?.mime,seconds:config?.seconds,grinches:config?.grinches,narrator:extra?narrator:null}};
  });
}
function hostState() {
  const g = room.gameId && GAMES[room.gameId];
  return {
    t: 's', scene: room.scene, room: room.code, mode: room.mode, gameId: room.gameId,
    players: allPlayers().map(pub),
    games: gameMeta(), gifts:room.scene==='gifts' && room.mode==='lobby' ? room.gifts : undefined, songs: songs.items, playback: playback.view(),
    toast: room.toast,
    view: g ? g.hostView(ctx, room.state) : null,
  };
}
function playerState(p) {
  const g = room.gameId && GAMES[room.gameId];
  let view = null;
  if (g) view = g.playerView(ctx, room.state, pub(p));
  return {
    t: 's', scene: room.scene, mode: room.mode, gameId: room.gameId, me: pub(p),
    players: allPlayers().map(pub), gameName: g ? g.name : null, playing:playback.playing(),
    view,
  };
}

// dedupe sends: only push when the JSON changed (timers use absolute timestamps)
function flush(force) {
  storage.save(room, pidSeq, songs.items, playback.view().volume);
  const now = Date.now();
  const hs = JSON.stringify(Object.assign(hostState(), { now }));
  const hsKey = hs.replace(/"now":\d+/, '');
  room.hosts.forEach((h) => {
    if (force || h._last !== hsKey) { h._last = hsKey; if (h.readyState === 1) h.send(hs); }
  });
  for (const p of room.players.values()) {
    if (!p.ws || p.ws.readyState !== 1) continue;
    const s = JSON.stringify(Object.assign(playerState(p), { now, taken: takenAvatars() }));
    const key = s.replace(/"now":\d+/, '');
    if (force || p.ws._last !== key) { p.ws._last = key; p.ws.send(s); }
  }
}
const takenAvatars = () => allPlayers().map((p) => p.avatar);

// ---------- http ----------
const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp',
  '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav',
  '.ico': 'image/x-icon',
};
function lanIPs() {
  const out = [];
  for (const list of Object.values(os.networkInterfaces())) for (const i of list || []) {
    if (i.family === 'IPv4' && !i.internal) out.push(i.address);
  }
  // prefer typical home/office ranges
  return out.sort((a, b) => (/^(192\.168|10\.)/.test(b) ? 1 : 0) - (/^(192\.168|10\.)/.test(a) ? 1 : 0));
}
function serveFile(res, file) {
  fs.readFile(file, (err, buf) => {
    if (err) { res.writeHead(404); return res.end('Not found'); }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    res.end(buf);
  });
}
const server = http.createServer(async (req, res) => {
  res.setHeader('Referrer-Policy','strict-origin-when-cross-origin');
  res.setHeader('X-Frame-Options','SAMEORIGIN');
  let p;
  try {
    p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (p.includes('\0')) throw Error();
  } catch { res.writeHead(400); return res.end(); }
  if (p === '/health') return res.end('ok');
  if (p === '/remote' || p === '/remote/') return serveFile(res,path.join(PUB,'remote.html'));
  if (p === '/player') return serveFile(res,path.join(PUB,'host/player.html'));
  if (p === '/host' || p === '/host/') return serveFile(res, path.join(PUB, 'host/index.html'));
  if (p === '/' || p === '/index.html') return serveFile(res, path.join(PUB, 'controller/index.html'));
  if (p === '/assets/avatars/manifest.json') { refreshAvatars(); res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-cache' }); return res.end(JSON.stringify(AVATARS)); }
  if (p === '/api/info') {
    if (online) {
      res.writeHead(200, {'Content-Type':'application/json', 'Cache-Control':'no-store'});
      return res.end(JSON.stringify({online, remote:true, title:PARTY_NAME}));
    }
    const ip = lanIPs()[0] || 'localhost';
    const joinUrl = `http://${ip}:${PORT}/?r=${room.code}`;
    const qr = await QRCode.toString(joinUrl, { type: 'svg', margin: 1, color: { dark: '#0b2540', light: '#ffffff' } });
    res.writeHead(200, { 'Content-Type': 'application/json' });
    return res.end(JSON.stringify({ title: PARTY_NAME, room: room.code, joinUrl, remote:true, shortUrl: `${ip}:${PORT}`, qr, ips: lanIPs() }));
  }
  // static: /host/*, /controller/*, /shared/*, /assets/*
  const file = path.normalize(path.join(PUB, p));
  if (!file.startsWith(PUB + path.sep)) { res.writeHead(403); return res.end(); }
  serveFile(res, file);
});

// ---------- websockets ----------
const wss = new WebSocketServer({ server, path: '/ws', maxPayload: 256 * 1024 });
wss.on('connection', (ws, req) => {
  const url = new URL(req.url, 'http://x');
  ws.isAlive = true;
  ws.on('pong', () => { ws.isAlive = true; });
  ws.on('error', () => ws.terminate());
  if (online && req.headers.origin !== origin) return ws.close(1008);
  if (req.headers.origin) {
    try {
      const origin = new URL(req.headers.origin);
      if (origin.host !== req.headers.host || !['http:', 'https:'].includes(origin.protocol)) return ws.close(1008);
    } catch { return ws.close(1008); }
  }
  ws.localPlayer = !online && ['127.0.0.1','::1','::ffff:127.0.0.1'].includes(req.socket.remoteAddress)
    && /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/i.test(req.headers.host);
  if (url.searchParams.get('role') === 'remote') return remote.connect(ws,setupMessage);
  if (url.searchParams.get('role') === 'speaker') {
    if(!ws.localPlayer) return ws.close(1008);
    playback.attach(ws);
    ws.on('message',raw=>{
      let m;try {m=JSON.parse(raw);}catch{return;}
      if(m?.t==='deckReport') playback.report(ws,m);
    });
    return;
  }
  if (url.searchParams.get('role') === 'host') return authenticate(ws, req, send, onHost);
  onPlayerSocket(ws);
});

async function sendInvite(ws) {
  const code = room.code;
  const joinUrl = origin + '/?r=' + code;
  const qr = await QRCode.toString(joinUrl, {type:'svg',margin:1});
  if (room.hosts.has(ws) && room.code === code)
    send(ws,{t:'hostInfo',info:{online, remote:true, title:PARTY_NAME, joinUrl, qr, shortUrl:new URL(origin).host}});
}

function onHost(ws, revoke) {
  room.hosts.add(ws);
  if (online) sendInvite(ws);
  if (online || ws.localPlayer) {playback.attach(ws);remote.attach(ws);}
  ws._last = null;
  const g = room.gameId && GAMES[room.gameId];
  flush(true);
  if (g && g.onHostConnect) g.onHostConnect(ctx, room.state);
  ws.on('message', (raw) => {
    let m; try { m = JSON.parse(raw); } catch { return; }
    if (!m || !room.hosts.has(ws)) return;
    if (m.t === 'logout') {
      revoke();
      room.hosts.delete(ws);
      send(ws, {t:'signedOut'});
      return ws.close();
    }
    if (['pairPhone','cancelPhone','unpairPhone','phoneState'].includes(m.t)) return remote.fromScreen(ws,m);
    if (m.t==='getSetup'||m.t==='saveSetup') return setupMessage(ws,m);
    if (m.t==='deckReport') playback.report(ws,m);
    else if(m.t==='musicSearch') searchMusic(ws,m);
    else hostMsg(m);
    flush();
  });
  ws.on('close', () => room.hosts.delete(ws));
}

// Called only for the signed-in host or the authenticated paired phone.
// Full prompt packs never ride along with player views or the game clock.
function setupMessage(ws,m) {
  const id=m.game;
  if(typeof id!=='string'||!Object.hasOwn(GAMES,id))return;
  const reply=data=>send(ws,{t:'gameSetup',game:id,request:m.request,...data});
  if(room.mode==='game')return reply({error:'Finish the current game first.'});
  const entry=setups[id]||{revision:0,config:{items:[]}};
  if(m.t==='getSetup')return reply({...entry,templates:GAMES[id].templates,narrator:id==='mafia'?narrator:null});
  if(m.revision!==entry.revision)return reply({error:'Settings changed on another screen. Reopen to load the latest version.'});
  if(id==='mafia' && m.narrator && !connected().some(p=>p.id===m.narrator && !p.name.endsWith(' · Bot')))
    return reply({error:'Choose a connected guest to narrate.'});
  let config;
  try { config=packs.validate(id,m.config); }
  catch(e){return reply({error:e.message});}
  const next={config,revision:entry.revision+1};
  try { storage.saveSetup(id,next); }
  catch {return reply({error:'Unable to store settings. Try again.'});}
  setups[id]=next;
  if(id==='mafia')narrator=m.narrator||null;
  reply({saved:true});
  flush();
}

function hostMsg(m) {
  const g = room.gameId && GAMES[room.gameId];
  switch (m.t) {
    case 'hostTrack': {
      const error=playback.choose(m);
      if(error) room.toast={text:error,id:Date.now(),source:'hostTrack'};
      break;
    }
    case 'songDecision': playback.decide(m); break;
    case 'transport': playback.control(m); break;
    case 'scene':
      if (room.mode === 'lobby' && SCENES.some(s => s.id === m.id) && room.scene !== m.id) {
        room.scene = m.id;
        // Guests still entering their names do not receive player state yet.
        if (!online) wss.clients.forEach(client => send(client, {t:'scene',id:room.scene}));
      }
      break;
    case 'picking': if (room.mode !== 'game') room.mode = m.on ? 'picking' : 'lobby'; break;
    case 'start': if (room.mode !== 'game') startGame(m.game); break;
    case 'lobby': endGame('lobby'); break;
    case 'scores': if (room.mode !== 'game') room.mode = room.mode === 'scores' ? 'lobby' : 'scores'; break;
    case 'end': if (room.mode === 'game') { const gg = g; if (gg && gg.onEnd) gg.onEnd(ctx, room.state); endGame('scores'); } break;
    case 'gift': {
      if (room.mode!=='lobby' || room.scene!=='gifts') break;
      const result=gifts.apply(room.gifts,m,Date.now());
      if(result.error)toast(result.error);
      else room.gifts=result.state;
      break;
    }
    case 'newParty':
      if (!online || room.mode !== 'lobby') break;
      for (const p of room.players.values()) {
        send(p.ws,{t:'kicked'});
        p.ws?.close();
      }
      room.players.clear();
      room.gifts=gifts.initial();
      narrator=null;
      room.hosts.forEach(h=>remote.fromScreen(h,{t:"unpairPhone"}));
      room.code = makeCode();
      room.scene = SCENES[0].id;
      room.toast = null;
      playback.reset();
      room.hosts.forEach(sendInvite);
      break;
    case 'resetScores': allPlayers().forEach((p) => (p.score = 0)); break;
    case 'kick': {
      const p = room.players.get(m.id);
      if (p && p.id===narrator) narrator=null;
      if (p) { send(p.ws, { t: 'kicked' }); try { p.ws && p.ws.close(); } catch {} room.players.delete(p.id); }
      break;
    }
    case 'hostInput': if (g) g.onHostInput && g.onHostInput(ctx, room.state, m); break;
  }
}

async function searchMusic(ws,m) {
  const results=await search(ws,m.query);
  send(ws,{t:'musicResults',results,request:Number(m.request)});
}
function onPlayerSocket(ws) {
  let player = null;
  let misses = 0;
  if (online) send(ws,{t:'hello',online,title:PARTY_NAME});
  else send(ws, { t: 'hello', scene: room.scene, title: PARTY_NAME, room: room.code, taken: takenAvatars(), mode: room.mode, count: room.players.size });
  ws.on('message', (raw) => {
    let m; try { m = JSON.parse(raw); } catch { return; }
    if (!m) return;
    if (online && !player && ['checkRoom','join','song','musicSearch'].includes(m.t)) {
      const valid = typeof m.room === 'string' && m.room.trim().toUpperCase() === room.code;
      if (!valid && ++misses >= 8) return ws.close(1008);
      if (m.t === 'checkRoom') return send(ws, valid
        ? {t:'roomReady', scene:room.scene, taken:takenAvatars()}
        : {t:'err',code:'room',text:'Check the code on the host screen'});
      if (!valid) m.room = '';
    }
    if (m.t==='musicSearch') {
      if(!player && String(m.room||'').trim().toUpperCase()!==room.code)
        return send(ws,{t:'musicResults',error:'Enter the room code first.',request:Number(m.request)});
      return searchMusic(ws,m);
    }
    if (m.t === 'song') {
      const error = !player && String(m.room || '').trim().toUpperCase() !== room.code
        ? 'Enter the room code shown on the host screen.'
        : songs.request(ws,player,m);
      send(ws,{t:'songResult',error});
      if (!error) {
        const song=songs.items.at(-1);
        if (!song.video) {
          song.finding=true;
          search(ws,song.title).then(results=>{
            if(!song.approved && !song.video && results.length){
              song.video=results[0].video;
              song.match=results[0].title;
            }
            delete song.finding;
            flush();
          });
        }
        flush();
      }
      return;
    }
    if (m.t === 'join') {
      if (player) return;
      if (String(m.room || '').toUpperCase() !== room.code) return send(ws, { t: 'err', code: 'room', text: 'Wrong room code' });
      const name = (typeof m.name === 'string' ? m.name : '').trim().slice(0, 14);
      if (!name) return send(ws, { t: 'err', code: 'name', text: 'Pick a name' });
      let existing = allPlayers().find((p) => p.name.toLowerCase() === name.toLowerCase());
      if (existing) {
        // Private results must only return to the same device during play.
        if ((online || room.mode === 'game') && existing.token !== m.token)
          return send(ws, { t: 'err', code: 'name', text: online ? 'That name is reserved. Pick another name.' : 'That seat is reserved during the game' });
        if (existing.connected && existing.token !== m.token && existing.ws && existing.ws.readyState === 1)
          return send(ws, { t: 'err', code: 'name', text: 'That name is taken — pick another' });
        if (existing.ws && existing.ws !== ws) { try { existing.ws.close(); } catch {} }
        existing.ws = ws; existing.connected = true;
        player = existing;
        send(ws, { t: 'joined', token: existing.token, id: existing.id, reclaimed: true });
        ctx.sound('bells');
      } else {
        if (room.players.size >= MAX_PLAYERS) return send(ws, { t: 'err', code: 'full', text: 'Party is full (16 max)' });
        refreshAvatars();
        const av = typeof m.avatar === 'string' && AVATAR_BY_ID[m.avatar];
        if (typeof m.avatar !== 'string' || !Object.hasOwn(AVATAR_BY_ID,m.avatar)) return send(ws, { t: 'err', code: 'avatar', text: 'Pick a character' });
        if (takenAvatars().includes(av.id)) return send(ws, { t: 'err', code: 'avatar', text: 'Someone grabbed that character!' });
        const id = 'p' + pidSeq++;
        player = { id, token: randomBytes(24).toString('hex'), name, avatar: av.id, color: av.color, score: 0, connected: true, ws };
        room.players.set(id, player);
        send(ws, { t: 'joined', token: player.token, id });
        ctx.sound('bells');
      }
      flush(true);
      return;
    }
    if (!player || player.ws !== ws || !room.players.has(player.id)) return;
    if (m.t === 'input') {
      const g = room.gameId && GAMES[room.gameId];
      if (g) { try { g.onInput(ctx, room.state, pub(player), m.d || {}); } catch (e) { console.error('onInput', e); } }
      flush();
    }
  });
  ws.on('close', () => {
    if (player && player.ws === ws) { player.connected = false; flush(); }
  });
}

// ---------- loop ----------
setInterval(() => {
  const g = room.gameId && GAMES[room.gameId];
  if (g) { try { g.tick(ctx, room.state, Date.now()); } catch (e) { console.error('tick', e); } }
  if (room.toast && Date.now() - room.toast.id > 4000) room.toast = null;
  flush();
}, TICK_MS);
setInterval(() => {
  wss.clients.forEach((ws) => { if (!ws.isAlive) return ws.terminate(); ws.isAlive = false; ws.ping(); });
}, 15000);

server.listen(PORT, '0.0.0.0', () => {
  if (online) return console.log('Party online at',origin);
  const ips = lanIPs();
  console.log('\n🎄  Sush’s Christmas Party is running!\n');
  console.log(`   Room code : ${room.code}`);
  console.log(`   Host screen (TV / laptop): http://localhost:${PORT}/host`);
  if (ips.length) ips.forEach((ip) => console.log(`   Phones join at           : http://${ip}:${PORT}   (or scan the QR on the host screen)`));
  else console.log('   ⚠  No LAN address found — connect to wifi or start a hotspot.');
  console.log('');
});
