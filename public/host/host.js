/* Host (big screen). Pure renderer: shows exactly what the server broadcasts. */
(function () {
  const { esc, $, morph, av } = JJ;
  const HG = (window.HG = {}); // HG.<gameId> = { render(v, c) -> html, mount?(root, v, c), onEvent?(msg) }
  const stage = $('#stage'), dock = $('#dock');
  const snow = JJ.snow($('#snow'));


  const H = { st: null, info: null, sel: 0, lastMode: null, lastGame: null, api: null };
  const send = (o) => H.api && H.api.send(o);
  window.HSend = (d) => send({ t: 'hostInput', ...d });

  fetch('/api/info').then((r) => r.json()).then((i) => { if (!i.online) { H.info = i; render(); } });

  const icon = JJ.icon;
  const practice = JJ.practice(send, showToast, render);
  const scenes = JJ.sceneControls(send, render);
  const access = JJ.hostAccess(stage,send);
  const deck=JJ.createDeck(send);
  const phone=JJ.hostPhone({H,send,practice,scenes,render});
  const music=JJ.hostMusic(send,phone.open,deck.test);
  function nav(action = '') {
    const util = (action, glyph, title) => `<button class="util" data-host="${action}" title="${title}" aria-label="${title}">${icon(glyph)}</button>`;
    return `<header class="mast">${JJ.brand(H.info?.title)}
      <nav>${scenes.controls()}<button class="score-link" data-host="scores" title="Leaderboard" aria-label="Leaderboard">${icon('trophy')}<span>Leaderboard</span></button>${util('mute', JJ.sound.muted ? 'muted' : 'sound',JJ.sound.muted ? 'Turn sound on' : 'Mute sound')}${util('fs','expand','Fullscreen')}${action}</nav></header>`;
  }
  function lobby(st) {
    const info = H.info;
    const guests=st.players.filter(p=>p.connected),ready=guests.length;
    const track=st.playback?.status==='playing' && st.songs.find(s=>s.id===st.playback.id);
    const last=guests.filter(p=>!p.name.endsWith(' · Bot')).at(-1)||guests.at(-1);
    const greeting=last?'Welcome, '+esc(last.name.replace(/ · Bot$/,''))+'!':'So glad you’re here!';
    const arrival=st.scene==='arrivals';
    const giftMode=st.scene==='gifts';
    const browse='<button class="btn gold browse" data-host="picking">Browse games '+icon('arrow')+'</button>';
    const actions=nav(browse);
    if(giftMode)return '<main class="waiting" data-k="white-elephant">'+actions+scenes.whiteElephant(st.players)+'</main>';
    return `<main class="waiting" data-k="lobby">
      ${actions}
      <div class="welcome">${JJ.headline}${arrival?`<div class="hello-party" aria-live="polite" data-k="hello-${last?.id||0}">${last?av(last.avatar,'clamp(42px,6.5vh,78px)'):''}<span>${greeting}</span></div>`:scenes.caption()}
        ${info ? `<div class="scan"><div class="ticket" data-k="qr-${esc(st.room)}" data-keep>${info.qr}</div><div>
          <strong>${arrival?'Scan to join the party':'Scan to join'}</strong><span>${info.online || info.ips.length ? JJ.esc(info.shortUrl) : 'Connect to Wi-Fi'}</span>
          <small>Room code</small><b>${esc(st.room)}</b></div></div>` : ''}
        ${arrival?`<div class="arrival-invite">${track?'Now playing · '+esc(track.match||track.title):'Pick a character, then request a song from your phone.'}</div>`:''}
      </div>
      <footer class="roster">
        <div class="practice-tools"><div class="presence"><i></i>${ready ? ready + (ready === 1 ? ' guest here' : ' guests here') : 'Be the first to join'} <span>·</span> ${ready < 3 ? (3-ready) + (ready ? ' more to start' : ' to start') : 'Ready to play'}</div>
          ${phone.local?'<button data-host="playSeat">Play as host</button>':''}
          <button class="bot-add" data-host="addBot" ${st.players.length>=16?'disabled':''}>+ Add bot</button>
          ${info?.online?'<button data-host="newParty">New party</button>':''}
          ${practice.count ? '<button data-host="clearBots">Clear bots</button>' : ''}
        </div>
        <div class="crew">${st.players.map(p => `<button class="seat ${p.connected?'':'away'}" data-k="${p.id}" data-host="kick" data-id="${p.id}" title="Remove ${esc(p.name)}">${av(p.avatar,'clamp(34px,6vh,76px)')}<span>${esc(p.name)}${p.connected?'':' · Offline'}</span></button>`).join('')}</div>
      </footer></main>`;
  }
  function picker(st) {
    H.sel = Math.max(0,Math.min(H.sel,st.games.length-1));
    const chosen = st.games[H.sel];
    const ready = st.players.filter(p => p.connected).length;
    const reason = ready < chosen.min ? `Need ${chosen.min-ready} more${ready?'':' players'}` : ready > chosen.max ? `Max ${chosen.max} players` : '';
    return `<div class="library" data-k="picker">
      <header><button class="backlink" data-host="unpick">${icon('back')} Lobby</button><h2>Pick a game</h2>
      <span>${icon('users')} ${ready} playing</span></header>
      <div class="shelf">${st.games.map((g,i) => `<button class="boxart" data-host="sel" data-i="${i}" aria-pressed="${i===H.sel}">
        ${JJ.cover(g.id)}<span class="caption"><small>${esc(g.tagline.split(' · ')[0])}</small>${esc(g.name)}</span></button>`).join('')}</div>
      <div class="synopsis"><div><strong>${esc(chosen.name)} <small>${chosen.min}–${chosen.max} players</small></strong>
      <p>${esc(chosen.desc)}</p></div>${ready < chosen.min && st.players.length + chosen.min - ready <= 16
        ? `<button class="btn gold" data-host="addBot" data-count="${chosen.min-ready}">Add ${chosen.min-ready} bot${chosen.min-ready===1?'':'s'}</button>`
        : `<button class="btn gold" data-host="start" data-game="${chosen.id}" ${reason?'disabled':''}>${reason || 'Start game ' + icon('arrow')}</button>`}</div></div>`;
  }
  function scores(st) {
    return `<div class="scoreboard" data-k="scores">${JJ.standings(st)}
      <div class="sb-actions"><button class="btn gold" data-host="lobby">Back to lobby</button><button class="btn ghosty" data-host="picking">Another game</button><button class="btn ghosty" data-host="resetScores">Reset scores</button></div></div>`;
  }

  // ---------- dock (host controls) ----------
  function dockHtml(st) {
    const v = st.view, inGame = st.mode === 'game';
    const ctl = (inGame && v && v.controls) || [];
    return `<div class="dockbar">
      ${ctl.map((c) => `<button class="btn dk ${c.big ? 'gold' : 'ghosty'}" data-host="hostInput" data-payload='${esc(JSON.stringify(c.send))}'>${esc(c.label)}</button>`).join('')}
      ${inGame ? '<button class="btn dk ghosty" data-host="end" title="End game, show scoreboard">⏹ End game</button><button class="btn dk ghosty" data-host="lobby">🏠 Lobby</button>' : ''}
      ${st.mode === 'lobby' ? '<button class="btn dk ghosty" data-host="scores">🏆 Scores</button>' : ''}
      <button class="btn dk ghosty" data-host="mute">${JJ.sound.muted ? 'Sound off' : 'Sound on'}</button><button class="btn dk ghosty" data-host="fs">⛶</button></div>`;
  }

  // ---------- main render ----------
  function render() {
    const st = H.st; if (!st) { if (stage.querySelector('.host-login')) return; morph(stage, '<div class="center-msg">Connecting…</div>'); return; }
    document.body.dataset.mode = st.mode;
    scenes.apply(st.mode);
    let html, g = HG[st.gameId];
    snow.heavy(false);
    document.body.classList.remove('night');
    if (st.mode === 'game' && g && st.view) {
      html = `<div class="gamewrap" data-game="${st.gameId}">${g.render(st.view, { st, players: st.players, send: window.HSend })}</div>`;
    } else if (st.mode === 'picking') html = picker(st);
    else if (st.mode === 'scores') html = scores(st);
    else html = lobby(st);
    morph(stage, html);
    morph(dock, dockHtml(st));
    if (st.mode === 'game' && g) { if (g.mount) g.mount(stage, st.view, { st, players: st.players, snow, send: window.HSend }); H.lastGame = st.gameId; }
    else if (H.lastGame) { HG[H.lastGame] && HG[H.lastGame].leave && HG[H.lastGame].leave(); H.lastGame = null; JJ.resetFired(''); }
    if (st.mode === 'scores' && H.lastMode !== 'scores') { JJ.sound.play('fanfare'); setTimeout(() => JJ.confetti({ n: 90 }), 300); }
    H.lastMode = st.mode;
    phone.sync();
    if (st.toast && H.toastId !== st.toast.id) { H.toastId = st.toast.id; showToast(st.toast.text); }
  }
  function showToast(t) { const el = $('#toast'); el.textContent = t; el.classList.add('show'); clearTimeout(showToast.t); showToast.t = setTimeout(() => el.classList.remove('show'), 3500); }

  // ---------- events ----------
  stage.addEventListener('submit',e=>{
    if(!e.target.matches('.steal-form'))return;
    e.preventDefault();
    const input=e.target.elements.stealer;
    if(!input.value.trim()){input.value='';input.reportValidity();return;}
    scenes.steal(input.value);
  });
  document.addEventListener('click', (e) => {
    const t = e.target.closest('[data-host]'); if (!t) return;
    const a = t.dataset.host;
    JJ.sound.unlock();
    switch (a) {
      case 'steal': scenes.steal(t.dataset.name); break;
      case 'scenes': scenes.open(); break;
      case 'showQR': scenes.toggle(); break;
      case 'picking': send({ t: 'picking', on: true }); H.sel = 0; break;
      case 'unpick': send({ t: 'picking', on: false }); break;
      case 'sel': H.sel = +t.dataset.i; render(); break;
      case 'prev': H.sel--; render(); break;
      case 'next': H.sel++; render(); break;
      case 'start': send({ t: 'start', game: t.dataset.game }); break;
      case 'playSeat': phone.play();break;
      case 'addBot': practice.add(Number(t.dataset.count)||1); break;
      case 'clearBots': practice.clear(); break;
      case 'kick': if (confirm('Remove this player?')) send({ t: 'kick', id: t.dataset.id }); break;
      case 'hostInput': send({ t: 'hostInput', ...JSON.parse(t.dataset.payload) }); break;
      case 'end': send({ t: 'end' }); break;
      case 'lobby': send({ t: 'lobby' }); break;
      case 'scores': send({ t: 'scores' }); break;
      case 'newParty':
        if (confirm('Remove everyone, clear scores and songs, and replace the guest code?')) {
          H.info=null;
          send({t:'newParty'});
        }
        break;
      case 'resetScores': if (confirm('Reset scores for everyone?')) send({ t: 'resetScores' }); break;
      case 'mute': JJ.sound.setMuted(!JJ.sound.muted); render(); break;
      case 'fs': document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen().catch(() => {}); break;
      case 'say': { const i = $('#say'); if (i) { send({ t: 'hostInput', type: 'say', text: i.value }); } break; }
    }
  });
  document.addEventListener('keydown', (e) => {
    if (!access.ready || document.querySelector('.music-panel[open]')) return;
    if (e.target.tagName === 'INPUT') { if (e.key === 'Enter' && e.target.id === 'say') send({ t: 'hostInput', type: 'say', text: e.target.value }); return; }
    if (H.st?.mode === 'lobby' && scenes.key(e)) { e.preventDefault(); return; }
    if (H.st && H.st.mode === 'picking') {
      if (['ArrowRight','ArrowLeft','ArrowUp','ArrowDown'].includes(e.key)) {
        e.preventDefault();
        const columns = matchMedia('(max-aspect-ratio: 6/5)').matches ? 2 : 4;
        H.sel += {ArrowRight:1,ArrowLeft:-1,ArrowUp:-columns,ArrowDown:columns}[e.key];
        render();
        document.querySelector('.boxart[aria-pressed=true]')?.focus();
      }
      else if (e.key === 'Enter' && (!e.target.closest('button') || e.target.matches('.boxart'))) { e.preventDefault(); const g = H.st.games[Math.max(0, Math.min(H.st.games.length - 1, H.sel))]; send({ t: 'start', game: g.id }); }
      else if (e.key === 'Escape') send({ t: 'picking', on: false });
    }
    if (e.key === 'm') { JJ.sound.setMuted(!JJ.sound.muted); render(); }
    if (e.key === 'f') document.documentElement.requestFullscreen().catch(() => {});
  });

  // ---------- connection ----------
  JJ.loadManifest().then(() => {
    H.api = JJ.connect('?role=host', {
      message(m) {
        if(access.handle(m)) return;
        if(m.t==='hostInfo'){ H.info=m.info; render(); return; }
        if(['phoneCode','phoneStatus','phoneAction'].includes(m.t))return phone.message(m);
        if(m.t==='deck')return deck(m);
        if (m.t === 's') {
          music(m.songs || [],m.playback,m.toast,m.room);
          // Older running rooms can still advertise the retired game until restart.
          m.games = m.games.filter(g => g.id !== 'crush');
          m.games.sort((a,b) => JJ.order.indexOf(a.id) - JJ.order.indexOf(b.id));
          H.st = m;
          scenes.sync(m);
          practice.sync(m);
          render();
        } else if (m.t === 'sfx') JJ.sound.play(m.name);
        else if (m.t === 'g' && H.st && HG[H.st.gameId] && HG[H.st.gameId].onEvent) HG[H.st.gameId].onEvent(m);
      },
      close() {
        phone.close(); access.close(); music(null); deck(null); H.st = null; if(H.info?.online) H.info=null;
        document.querySelector('.scene-picker')?.close();
        document.body.dataset.mode='signin';
        stage.replaceChildren(); dock.replaceChildren(); render();
      },
    });
  });
  render();
})();
