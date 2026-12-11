/* Shared helpers for host + controller: DOM morph, avatars, FX (snow, lights, confetti), websocket client, timers. */
(function () {
  const JJ = (window.JJ = window.JJ || {});

  // ?still=1 fast-forwards CSS animations (used for screenshots/tests)
  if (/[?&]still/.test(location.search)) { const st = document.createElement('style'); st.textContent = '*,*::before,*::after{animation-delay:-20s!important}'; document.head.appendChild(st); }

  JJ.esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  JJ.$ = (s, r = document) => r.querySelector(s);
  JJ.$$ = (s, r = document) => [...r.querySelectorAll(s)];

  // ---------- DOM morph (keeps running CSS animations / focus / typed input intact) ----------
  const keyOf = (n) => (n.nodeType === 1 ? n.getAttribute('data-k') : null);
  function syncAttrs(a, b) {
    for (const at of [...a.attributes]) if (!b.hasAttribute(at.name)) a.removeAttribute(at.name);
    for (const at of [...b.attributes]) {
      if (at.name === 'value' && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA') && document.activeElement === a) continue;
      if (a.getAttribute(at.name) !== at.value) a.setAttribute(at.name, at.value);
    }
  }
  function patch(a, b) {
    if (a.nodeType === 3 || a.nodeType === 8) { if (a.nodeValue !== b.nodeValue) a.nodeValue = b.nodeValue; return; }
    syncAttrs(a, b);
    if (a.hasAttribute('data-keep') || a.hasAttribute('data-timer')) return;
    morphChildren(a, b);
  }
  function same(a, b) {
    return a.nodeType === b.nodeType && a.nodeName === b.nodeName && keyOf(a) === keyOf(b);
  }
  function morphChildren(a, b) {
    const bn = [...b.childNodes];
    let ai = 0;
    for (const nb of bn) {
      let na = a.childNodes[ai];
      const k = keyOf(nb);
      if (k != null && (!na || keyOf(na) !== k)) {
        const found = [...a.childNodes].slice(ai).find((x) => keyOf(x) === k);
        if (found) { a.insertBefore(found, na || null); na = found; }
      }
      if (na && same(na, nb)) { patch(na, nb); ai++; }
      else { a.insertBefore(nb.cloneNode(true), na || null); ai++; }
    }
    while (a.childNodes.length > ai) a.removeChild(a.lastChild);
  }
  // Keep the look grown-up: strip decorative emoji from text (opt back in with data-emoji on an ancestor).
  const EMOJI = /[\p{Extended_Pictographic}\uFE0F\u200D]+\s?/gu;
  function stripEmoji(root) {
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const nodes = []; while (w.nextNode()) nodes.push(w.currentNode);
    for (const n of nodes) {
      if (!EMOJI.test(n.nodeValue)) { EMOJI.lastIndex = 0; continue; }
      EMOJI.lastIndex = 0;
      if (n.parentElement && n.parentElement.closest('[data-emoji]')) continue;
      n.nodeValue = n.nodeValue.replace(EMOJI, '');
    }
  }
  JJ.morph = (el, html) => {
    const t = document.createElement('template');
    t.innerHTML = html;
    stripEmoji(t.content);
    morphChildren(el, t.content);
  };

  // ---------- avatars ----------
  JJ.manifest = [];
  JJ.byId = {};
  JJ.loadManifest = () =>
    fetch('/assets/avatars/manifest.json').then((r) => r.json()).then((m) => {
      JJ.manifest = m; JJ.byId = Object.fromEntries(m.map((a) => [a.id, a]));
      // preload
      new Set(m.map(a => a.file)).forEach(file => { const i = new Image(); i.src = file; });
    });
  const hash = (s) => { let h = 0; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
  // <span class="av av-animals"><img></span>; size in px or css
  JJ.av = (avatarId, size, extra = '') => {
    const a = JJ.byId[avatarId]; if (!a) return '';
    const anim = JJ.animOf(a.tab);
    const seed = hash(avatarId);
    const timing = `--d:-${(seed % 410) / 100}s;--beat:${3.4 + (seed % 15) / 10}s`;
    if (a.tile) {
      const [index, columns, rows] = a.tile;
      // Inset each tile slightly so rounding never exposes a neighbour's background.
      const offset = (i,n) => 100 * (i * 1.06 + .03) / (n * 1.06 - 1);
      const pos = offset(index % columns, columns) + '% ' + offset(Math.floor(index / columns), rows) + '%';
      const art = `background-image:url('${JJ.esc(a.file)}');background-position:${pos};background-size:${columns*106}% ${rows*106}%`;
      return `<span class="av av-${anim} portrait ${extra}" style="--s:${typeof size === 'string' ? size : size + 'px'};${timing};--rim:${a.color}"><span class="poster" style="${art}"></span></span>`;
    }
    if (a.portrait) return `<span class="av av-animals portrait ${extra}" style="--s:${typeof size === 'string' ? size : size + 'px'};${timing};--rim:${a.color}">${JJ.cover(a.portrait)}</span>`;
    return `<span class="av av-${anim} ${a.custom ? 'custom' : ''} ${extra}" style="--s:${typeof size === 'string' ? size : (size || 80) + 'px'};${timing}"><img alt="" draggable="false" src="${a.file}"></span>`;
  };
  // tab name -> idle animation family (custom tabs: folders named like cars/racers rev, pirates/anime sway, rest bounce)
  JJ.animOf = (tab) => { const t = String(tab).toLowerCase(); return /racer|car|vehicle/.test(t) ? 'racers' : /pirate|piece|anime|hero|ninja|manga/.test(t) ? 'pirates' : 'animals'; };
  JJ.tabOf = (avatarId) => (JJ.byId[avatarId] ? JJ.animOf(JJ.byId[avatarId].tab) : 'animals');
  // a tab-flavoured victory line
  const LINES = {
    animals: ['Merry winning, everyone!', 'Sleigh-ed it!', 'Fa-la-la-la-WIN!', 'Snow problem!'],
    pirates: ["I'm gonna be King of the Christmas Party!", 'Ho ho hoist the sails!', 'Treasure Claus is coming to town!'],
    racers: ['Ka-chow, ho ho ho!', 'Checkered flag, Christmas edition!', 'Speed, sleigh, repeat!'],
  };
  JJ.winLine = (avatarId) => { const l = LINES[JJ.tabOf(avatarId)]; return l[hash(avatarId + new Date().getMinutes()) % l.length]; };
  JJ.player = (list, id) => (list || []).find((p) => p.id === id);

  // ---------- clock + timers ----------
  JJ.offset = 0;
  JJ.now = () => Date.now() + JJ.offset;
  JJ.timer = (endsAt, total, cls = '') =>
    endsAt ? `<div class="timer ${cls}" data-timer data-end="${endsAt}" data-total="${total}"><div class="tbar"><i></i></div><b>--</b></div>` : '';
  function timerLoop() {
    const now = JJ.now();
    document.querySelectorAll('[data-timer]').forEach((el) => {
      const end = +el.dataset.end, tot = +el.dataset.total || 1;
      const left = Math.max(0, end - now);
      const b = el.querySelector('b'), i = el.querySelector('i');
      const sec = Math.ceil(left / 1000);
      const txt = sec >= 60 ? `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}` : String(sec);
      if (b && b.textContent !== txt) b.textContent = txt;
      if (i) i.style.transform = `scaleX(${Math.min(1, left / tot)})`;
      el.classList.toggle('low', left < 10000 && left > 0);
    });
    requestAnimationFrame(timerLoop);
  }
  requestAnimationFrame(timerLoop);

  // ---------- websocket w/ auto-reconnect ----------
  JJ.connect = (query, handlers, host=location.host) => {
    let ws, tries = 0, retry, stopped=false;
    const api = {
      send: (o) => { if (ws && ws.readyState === 1) ws.send(JSON.stringify(o)); },
      get open() { return ws && ws.readyState === 1; },
      stop(){stopped=true;clearTimeout(retry);ws?.close();},
    };
    function open() {
      clearTimeout(retry);
      if (stopped || (ws && ws.readyState !== WebSocket.CLOSED)) return;
      const proto = location.protocol === 'https:' ? 'wss' : 'ws';
      ws = new WebSocket(`${proto}://${host}/ws${query}`);
      ws.onopen = () => { tries = 0; handlers.open && handlers.open(api); };
      ws.onmessage = (e) => {
        let m; try { m = JSON.parse(e.data); } catch { return; }
        if (m.now) JJ.offset = m.now - Date.now();
        handlers.message && handlers.message(m, api);
      };
      ws.onclose = () => { if(stopped)return;handlers.close && handlers.close(api); retry = setTimeout(open, Math.min(4000, 500 + tries++ * 500)); };
      ws.onerror = () => { try { ws.close(); } catch {} };
    }
    open();
    // phones wake up -> reconnect quickly
    document.addEventListener('visibilitychange', () => { if (!document.hidden && (!ws || ws.readyState > 1)) open(); });
    return api;
  };

  // ---------- FX: confetti / snowball burst ----------
  let fx, fxc, parts = [], fxRun = false;
  function fxInit() {
    if (fx) return;
    fx = document.createElement('canvas'); fx.id = 'fxcanvas';
    fx.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:900';
    document.body.appendChild(fx); fxc = fx.getContext('2d');
    const rs = () => { fx.width = innerWidth * 1; fx.height = innerHeight * 1; }; rs(); addEventListener('resize', rs);
  }
  JJ.confetti = (opts = {}) => {
    fxInit();
    const x = opts.x == null ? innerWidth / 2 : opts.x, y = opts.y == null ? innerHeight * 0.55 : opts.y, n = opts.n || 140;
    const snow = opts.snow;
    const cols = snow ? ['#fff', '#e6f2ff', '#cfe4ff'] : ['#ff4d5e', '#ffd34d', '#4ddf8b', '#58b5ff', '#ff9d2e', '#ffffff', '#ff7ad9'];
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, sp = 4 + Math.random() * (opts.power || 11);
      parts.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 6, g: 0.22, r: snow ? 4 + Math.random() * 6 : 4 + Math.random() * 5, c: cols[i % cols.length], rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.4, life: 1, circ: snow || Math.random() < 0.3 });
    }
    if (!fxRun) { fxRun = true; requestAnimationFrame(fxFrame); }
  };
  function fxFrame() {
    fxc.clearRect(0, 0, fx.width, fx.height);
    parts = parts.filter((p) => p.life > 0 && p.y < fx.height + 30);
    for (const p of parts) {
      p.vy += p.g; p.x += p.vx; p.y += p.vy; p.vx *= 0.985; p.rot += p.vr; p.life -= 0.006;
      fxc.save(); fxc.globalAlpha = Math.max(0, Math.min(1, p.life * 1.6)); fxc.translate(p.x, p.y); fxc.rotate(p.rot); fxc.fillStyle = p.c;
      if (p.circ) { fxc.beginPath(); fxc.arc(0, 0, p.r, 0, 6.283); fxc.fill(); } else fxc.fillRect(-p.r, -p.r / 2, p.r * 2, p.r);
      fxc.restore();
    }
    if (parts.length) requestAnimationFrame(fxFrame); else fxRun = false;
  }
  JJ.haptic = (ms) => { try { navigator.vibrate && navigator.vibrate(ms || 12); } catch {} };
})();
