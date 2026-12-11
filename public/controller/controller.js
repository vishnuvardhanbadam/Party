/* Phone controller. Renders server state; sends input events only. */
(function () {
  const { esc, $, morph, av } = JJ;
  const CG = (window.CG = {}); // game modules: CG.<id> = { render(v, c) -> html, mount?(root, v, c) }
  const app = $('#app');
  JJ.snow($('#snow'));


  const params = new URLSearchParams(location.search);
  const embedded = params.has('hostSeat') && window.parent !== window;
  const store = embedded ? sessionStorage : localStorage;
  const prefix = embedded ? 'jj-seat-' : 'jj-';
  const LS = (k, v) => (v === undefined ? store.getItem(prefix + k) : store.setItem(prefix + k, v));
  function seatIdentity(id){
    if(embedded)window.parent.postMessage({t:'seatIdentity',id},location.origin);
  }
  document.body.classList.toggle('host-seat',embedded);
  let invited = !!params.get('r');
  let roomCode = (params.get('r') || LS('room') || '').toUpperCase();


  const S = { joined: false, hello: null, state: null, tab: 'animals', sel: LS('avatar') || null, name: LS('name') || '', err: '', taken: [], connected: false };
  let api;
  const songResult = JJ.requestMusic(m=>api.send(m),()=>({
    joined:S.joined,invited,room:roomCode,online:api?.open
  }));
  const ctxFor = () => ({ me: S.state && S.state.me, players: (S.state && S.state.players) || [], send: sendInput, state: S.state });
  function sendInput(d) { JJ.haptic(10); api.send({ t: 'input', d }); }
  window.CGsend = sendInput;
  function toast(t) { const el = $('#toast'); el.textContent = t; el.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('show'), 2600); }

  function tryJoin(auto) {
    const name = (!auto && $('#name') ? $('#name').value : S.name).trim();
    const room = (!auto && $('#room') ? $('#room').value : roomCode).trim().toUpperCase();
    if (!auto) { if (!name) { S.err = 'Type your name first'; return render(); } if (!S.sel) { S.err = 'Pick your character!'; return render(); } }
    S.name = name; roomCode = room; S.err = '';
    api.send({ t: 'join', room, name, avatar: S.sel, token: LS('token') });
  }

  // A LAN guest can pair to the running screen without taking its host login.
  const onHostComputer = ['localhost','127.0.0.1','[::1]'].includes(location.hostname);
  function joinScreen() {
    const tabs = [...new Set(JJ.manifest.map(a => a.tab))];
    if (tabs.includes('One Piece')) tabs.unshift(...tabs.splice(tabs.indexOf('One Piece'),1));
    const tl = { office:'Office', animals:'Animals', pirates:'Pirates', racers:'Cars' };
    if (!tabs.includes(S.tab)) S.tab = tabs[0];
    const err = `<div class="err" role="alert">${esc(S.err)}</div>`;
    if (!S.choosing) return `<main class="entry scroll" data-k="join">
      <header class="mast">${JJ.brand(S.hello?.title)}${embedded ? '' : `<a href="${onHostComputer ? '/host' : '/remote.html'}">${onHostComputer ? 'Host a party' : 'Phone remote'} ${JJ.icon('external')}</a>`}</header>
      <div class="welcome">${JJ.headline}
      <form id="entry" class="credentials">
        ${embedded?'<h2 class="guest-welcome">Play as host</h2>':S.hello?.scene==='arrivals'?'<h2 class="guest-welcome">So glad you’re here!</h2>':''}
        <div class="fields"><label>Your name<input id="name" required maxlength="14" autocomplete="off" autocapitalize="words" placeholder="Alex" value="${esc(S.name)}"></label>
        ${invited ? '' : `<label>Room code<input id="room" class="code${S.hello?.online?' online-code':''}" ${embedded?'readonly':''} required maxlength="8" autocomplete="off" spellcheck="false" autocapitalize="characters" placeholder="${S.hello?.online?'ABCDEFGH':'ABCD'}" value="${esc(roomCode)}"></label>`}</div>
        ${err}<button class="btn gold block" ${S.connected ? '' : 'disabled'}>${S.connected ? 'Choose character' : 'Connecting…'} ${JJ.icon('arrow')}</button>
      </form></div>
      <div class="strap">7 games <span>·</span> 3–16 players <span>·</span> One big screen</div>
    </main>`;
    return `<main class="wardrobe" data-k="wardrobe">
      <button class="backlink" data-act="edit">${JJ.icon('back')} ${esc(S.name)}${invited ? '' : ' · '+esc(roomCode)}</button>
      <h1>Pick your character</h1><p>All packs are free</p>
      <div class="tabs scroll">${tabs.map(t => `<button class="tab" aria-pressed="${S.tab===t}" data-act="tab" data-v="${esc(t)}">${esc(tl[t]||t)}</button>`).join('')}</div>
      <div class="avgrid scroll" data-pack="${esc(S.tab)}" data-k="${esc(S.tab)}">${JJ.manifest.filter(a=>a.tab===S.tab).map(a =>
        `<button class="avc" aria-pressed="${S.sel===a.id}" ${S.taken.includes(a.id)?'disabled':''} data-act="pick" data-v="${esc(a.id)}" data-k="${esc(a.id)}">${av(a.id,'clamp(60px,10vh,100px)',S.sel===a.id?'':'still')}<small>${S.taken.includes(a.id)?'Taken':esc(a.name)}</small></button>`).join('')}</div>
      ${err}<button class="btn gold block" data-act="join" ${S.connected && S.sel && !S.taken.includes(S.sel) ? '' : 'disabled'}>${S.connected?'Join party':'Connecting…'} ${JJ.icon('arrow')}</button>
    </main>`;
  }

  function topbar(me, label) {
    return `<div class="topbar" data-k="top">${av(me.avatar, 52)}<div class="who"><div class="nm" style="color:${me.color === '#1d3a72' ? '#9fb8ff' : me.color}">${esc(me.name)}</div><div class="gn">${esc(label)}</div></div><div class="pts">${me.score} pts</div></div>`;
  }

  function lobbyScreen(st) {
    return `<div class="screen center" data-k="lobby">
      <div class="pop" style="--s:1">${av(st.me.avatar, 170)}</div>
      <div class="big-title">Hi, ${esc(st.me.name)}!</div>
      ${embedded?'<div class="sub">You’re in! Tap Choose game above to get everyone playing.</div>':st.scene==='arrivals'?`<div class="sub">You’re on the guest list!<br>What should we play tonight?</div>
      <button class="btn gold guest-song" data-act="music">Request a song ${JJ.icon('arrow')}</button>`:
      `<div class="sub">Look at the big screen.<br>${JJ.sceneFor(st.scene).display ? JJ.sceneFor(st.scene).caption : 'The host will start a game soon.'}</div>`}
      <div class="row" style="flex:none;flex-wrap:wrap;justify-content:center;max-width:320px">${st.players.map((p) => `<span class="${p.connected ? '' : 'ghost'}" style="flex:none" title="${esc(p.name)}">${av(p.avatar, 40)}</span>`).join('')}</div>
      <div class="chip">${st.players.length} player${st.players.length === 1 ? '' : 's'} here</div></div>`;
  }
  function pickingScreen(st) {
    return `<div class="screen center" data-k="picking">${av(st.me.avatar,135)}<div class="big-title">Choosing a game…</div><div class="sub">The host is browsing the games.</div></div>`;
  }
  function scoresScreen(st) {
    return '<div class="screen scroll" data-k="scores">'+JJ.standings(st)+'</div>';
  }

  let lastGame = null, lastMountKey = '';
  function render() {
    const st = S.state;
    document.body.dataset.mode = S.joined && st ? st.mode : S.choosing ? 'choose' : 'join';
    JJ.showScene(S.joined && st ? st.scene : S.hello?.scene, document.body.dataset.mode);
    document.body.classList.toggle('dark', false);
    if (!S.joined || !st) { morph(app, joinScreen()); return; }
    let html;
    if (st.mode === 'game' && st.view && CG[st.gameId]) {
      const c = ctxFor();
      const g = CG[st.gameId];
      html = topbar(st.me, st.gameName) + g.render(st.view, c);
      morph(app, html);
      if (g.mount) g.mount(app, st.view, c);
      document.body.classList.toggle('dark', !!(g.dark && g.dark(st.view)));
      lastGame = st.gameId;
    } else {
      if (lastGame && CG[lastGame] && CG[lastGame].leave) CG[lastGame].leave();
      lastGame = null;
      html = topbar(st.me, st.mode === 'scores' ? 'Scoreboard' : 'Lobby') + (st.mode === 'picking' ? pickingScreen(st) : st.mode === 'scores' ? scoresScreen(st) : lobbyScreen(st));
      morph(app, html);
    }
  }

  // ---------- events ----------
  document.addEventListener('click', (e) => {
    const t = e.target.closest('[data-send],[data-act]');
    if (!t) return;
    if (t.dataset.send) { const d = JSON.parse(t.dataset.send); if (t.dataset.optimistic !== undefined) {} sendInput(d); return; }
    const a = t.dataset.act, v = t.dataset.v;
    JJ.haptic(8);
    if (a === 'music') return document.querySelector('.song-button').click();
    if (a === 'edit') { S.choosing = false; S.err = ''; render(); }
    else if (a === 'tab') { S.tab = v; S.sel = null; S.err = ''; render(); }
    else if (a === 'pick') { S.sel = v; S.err = ''; render(); }
    else if (a === 'join') { tryJoin(); }
    else if (window.CGact) window.CGact(a, v, t, e);
  });
  function chooseCharacter() {
    S.choosing = true;
    S.tab = JJ.manifest.find(a => a.id === S.sel)?.tab || (JJ.manifest.some(a=>a.tab === 'One Piece') ? 'One Piece' : S.tab);
    render();
  }
  document.addEventListener('submit', (e) => {
    if (e.target.id === 'entry') {
      e.preventDefault();
      S.name = $('#name').value.trim();
      if (!invited) roomCode = $('#room').value.trim().toUpperCase();
      S.err = '';
      if (!S.name) S.err = 'Enter a name';
      else if (S.hello?.online) return api.send({t:'checkRoom',room:roomCode});
      else if (roomCode !== S.hello?.room) { invited = false; S.err = 'Scan the current QR code to join.'; }
      else return chooseCharacter();
      render(); return;
    }
    const f = e.target.closest('[data-form]'); if (!f) return;
    e.preventDefault();
    const inp = f.querySelector('input,textarea');
    const text = inp ? inp.value.trim() : '';
    if (!text) return;
    const d = JSON.parse(f.dataset.form); d.text = text;
    sendInput(d);
    if (f.hasAttribute('data-clear')) inp.value = '';
    else if (inp) inp.blur();
  });
  ['gesturestart', 'gesturechange', 'gestureend'].forEach((n) => document.addEventListener(n, (e) => e.preventDefault()));
  document.addEventListener('touchmove', (e) => { if (!e.target.closest('.scroll,textarea,input')) e.preventDefault(); }, { passive: false });
  document.addEventListener('dblclick', (e) => e.preventDefault());
  document.addEventListener('input', (e) => { if (e.target.id === 'name') S.name = e.target.value; if (e.target.id === 'room') roomCode = e.target.value.toUpperCase(); });

  // ---------- connection ----------
  JJ.loadManifest().then(() => {
    render();
    api = JJ.connect('', {
      open() { S.connected = true; },
      close() { S.connected = false; render(); },
      message(m) {
        if(m.t==='musicResults')return songResult.results(m);
        if(m.t==='s')songResult.nowPlaying(m.playing);
        if (m.t === 'songResult') return songResult(m.error);
        if (m.t === 'roomReady') {
          S.hello.scene=m.scene;
          S.taken=m.taken;
          return chooseCharacter();
        }
        if (m.t === 'hello') {
          if (m.online) m.room=roomCode;
          if (!m.online && S.hello && S.hello.room !== m.room) { S.joined = false; S.choosing = false; S.state = null; roomCode = ''; }
          S.hello = m; S.taken = m.taken || []; S.connected = true;
          if (!params.has('r') && roomCode !== m.room) roomCode = '';
          // auto-reclaim after sleep / reconnect
          if (LS('token') && LS('name') && LS('avatar') && LS('room') === m.room && roomCode === m.room) {
            S.name = LS('name'); S.sel = LS('avatar'); roomCode = m.room; tryJoin(true);
          } else if (roomCode && roomCode !== m.room) { LS('token', ''); }
          render();
        } else if (m.t === 'scene' && S.hello) {
          S.hello.scene = m.id;
          if (!S.joined) JJ.showScene(m.id,document.body.dataset.mode);
        } else if (m.t === 'joined') {
          seatIdentity(m.id); S.joined = true; LS('token', m.token); LS('name', S.name || LS('name')); LS('avatar', S.sel || LS('avatar')); LS('room', roomCode);
        } else if (m.t === 's') {
          S.state = m; S.taken = m.taken || S.taken; if (m.me) S.joined = true; render();
        } else if (m.t === 'err') {
          if (m.code === 'room') invited = false;
          S.err = m.code === 'room' ? 'Scan the current QR code to join.' : m.text;
          if (['name','room'].includes(m.code)) { S.choosing = false; LS('token', ''); }
          if (S.joined) { S.joined = false; }
          seatIdentity(null);
          render();
        } else if (m.t === 'kicked') {
          seatIdentity(null); S.choosing = false; S.joined = false; S.state = null; LS('token', ''); LS('name', ''); S.err = 'You were removed from the party'; render();
        }
      },
    });
  });
  window.CGtoast = toast;
  document.addEventListener('visibilitychange', () => { if (!document.hidden) render(); });
})();
