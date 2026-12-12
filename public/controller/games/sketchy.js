(function () {
  const { esc, av, timer, $ } = JJ;
  const P = (c, id) => JJ.player(c.players, id) || { name: '?', avatar: 'reindeer' };
  const COLORS = ['#c0283d', '#1f7a4d', '#2a6fdb', '#222222', '#e6901e', '#8d4aba'];
  const colorNames = ['Cherry', 'Pine', 'Blue', 'Ink', 'Orange', 'Purple'];
  const D = { width: .009, color: COLORS[3], strokes: [], cur: null, sid: 0, queue: [], timer: null, canvas: null, active: false };

  function redraw() {
    const cv = D.canvas; if (!cv) return; const x = cv.getContext('2d'); x.clearRect(0, 0, cv.width, cv.height);
    D.strokes.forEach((s) => drawStroke(x, s, 0));
  }
  function drawStroke(x, s, from) {
    const W = D.canvas.width, H = D.canvas.height;
    x.lineCap = 'round'; x.lineJoin = 'round'; x.lineWidth = s.w * W;
    x.globalCompositeOperation = s.c === 'erase' ? 'destination-out' : 'source-over'; x.strokeStyle = s.c === 'erase' ? '#000' : s.c;
    const p = s.pts; if (!p.length) return;
    x.beginPath(); x.moveTo(p[Math.max(0, from - 1)][0] * W, p[Math.max(0, from - 1)][1] * H);
    if (p.length - from <= 1 && from === 0) x.lineTo(p[0][0] * W + 0.1, p[0][1] * H);
    for (let i = Math.max(1, from); i < p.length; i++) x.lineTo(p[i][0] * W, p[i][1] * H);
    x.stroke(); x.globalCompositeOperation = 'source-over';
  }
  function flushQ() {
    if (!D.cur) return;
    const n = D.cur.pts.length;
    if (D.cur.sent >= n) return;
    CGsend2({ type: 'seg', sid: D.cur.sid, c: D.cur.c, w: D.cur.w, pts: D.cur.pts.slice(D.cur.sent).map((p) => [+p[0].toFixed(4), +p[1].toFixed(4)]) });
    D.cur.sent = n;
  }
  const CGsend2 = (d) => window.CGsend(d);
  function setupCanvas(cv) {
    if (cv._ready) return; cv._ready = true; D.canvas = cv;
    const size = () => { const r = cv.getBoundingClientRect(); const dpr = Math.min(2, devicePixelRatio || 1); if (cv.width !== Math.round(r.width * dpr)) { cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr); redraw(); } };
    size(); new ResizeObserver(size).observe(cv);
    const pt = (e) => { const r = cv.getBoundingClientRect(); return [Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), Math.min(1, Math.max(0, (e.clientY - r.top) / r.height))]; };
    cv.addEventListener('pointerdown', (e) => {
      cv.setPointerCapture(e.pointerId); e.preventDefault();
      const er = D.color === 'erase';
      D.cur = { sid: 's' + Date.now().toString(36) + (D.sid++), c: D.color, w: er ? 0.045 : D.width, pts: [pt(e)], sent: 0 };
      D.strokes.push(D.cur); drawStroke(cv.getContext('2d'), D.cur, 0); JJ.haptic(4);
      clearInterval(D.timer); D.timer = setInterval(flushQ, 70);
    });
    cv.addEventListener('pointermove', (e) => {
      if (!D.cur) return; e.preventDefault();
      const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
      for (const ev of evs) { D.cur.pts.push(pt(ev)); }
      drawStroke(cv.getContext('2d'), D.cur, Math.max(1, D.cur.pts.length - evs.length - 0));
    });
    const up = () => { if (!D.cur) return; flushQ(); clearInterval(D.timer); D.cur = null; };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  }
  const prevAct = window.CGact;
  window.CGact = (a, v, t, e) => {
    if (a === 'color') { D.color = v; document.querySelectorAll('.sw,.tbtn.er').forEach((n) => n.classList.toggle('sel', n.dataset.v === v)); JJ.haptic(6); }
    else if (a === 'brush') {
      D.width = Number(v);
      document.querySelectorAll('[data-act=brush]').forEach(n=>n.setAttribute('aria-pressed',String(n.dataset.v===v)));
    }
    else if (a === 'undo') { D.strokes.pop(); redraw(); CGsend2({ type: 'undo' }); }
    else if (a === 'clear') { if (D.strokes.length && !confirm('Clear this drawing?')) return; D.strokes = []; redraw(); CGsend2({ type: 'clear' }); }
    else if (prevAct) prevAct(a, v, t, e);
  };
  let lastKey = '';

  CG.sketchy = {
    leave() { clearInterval(D.timer); D.cur = null; D.canvas = null; lastKey=''; },
    mount(root, v) {
      if (v.phase!=='draw') {clearInterval(D.timer); D.cur=null;}
      const key = v.phase + '|' + v.drawer;
      if (v.isDrawer && v.phase === 'draw') { const cv = root.querySelector('canvas'); if (cv) setupCanvas(cv); }
      if (key !== lastKey) { lastKey = key; if (v.phase === 'intro') { D.strokes = []; D.cur = null; if (D.canvas) redraw(); } }
    },
    render(v, c) {
      if (v.phase === 'wait') return `<div class="screen center"><div class="big-title">Game in progress</div></div>`;
      if (v.phase === 'results') return `<div class="screen center"><div style="font-size:4.5rem" class="pop">⛄</div><div class="big-title">${v.winner.includes(c.me.id) ? 'You won!' : 'Great drawing!'}</div><div class="sub">You scored ${v.gs[c.me.id]} this game.</div></div>`;
      const dp = P(c, v.drawer), t = timer(v.endsAt, v.total);
      if (v.phase === 'intro') {
        return v.isDrawer ? `<div class="screen center" data-k="intro"><div class="big-title">You're drawing!</div><div class="bigword">${esc(v.word)}</div><div class="sub">No letters or numbers!</div>${v.canSwap?`<button class="btn ghosty" data-send='{"type":"swap"}'>Swap once</button>`:''}${t}</div>`
          : `<div class="screen center" data-k="intro">${av(dp.avatar, 130)}<div class="big-title">${esc(dp.name)} is drawing next</div><div class="sub">Guess on your phone!</div>${t}</div>`;
      }
      if (v.phase === 'reveal') return `<div class="screen center" data-k="rev"><div class="sub">The word was</div><div class="bigword pop">${esc(v.word || '')}</div>${v.isDrawer ? `<div class="chip">${v.solvedCount} guessed it!</div>` : v.solved ? `<div class="chip">+${v.solved} pts 🎉</div>` : '<div class="chip">Not this time!</div>'}</div>`;
      if (v.isDrawer) {
        return `<div class="screen scroll sketch-tools" data-k="draw"><div class="sketch-subject">${esc(v.word)}</div>${t}
          <div class="canvaswrap" data-k="cvw" data-keep><canvas data-k="cv"></canvas></div>
          <div class="tools" data-k="tools">${COLORS.map((col,i) => `<button aria-label="${colorNames[i]}" class="sw ${D.color === col ? 'sel' : ''}" style="background:${col}" data-act="color" data-v="${col}"></button>`).join('')}</div>
          <div class="sketch-actions">
            ${[.009,.022,.036].map((width,i)=>`<button data-act="brush" data-v="${width}" aria-pressed="${D.width===width}" aria-label="${['Fine','Medium','Bold'][i]} brush"><i style="width:${5+i*5}px"></i></button>`).join('')}
            <button class="er tbtn ${D.color === 'erase' ? 'sel' : ''}" data-act="color" data-v="erase">Erase</button>
            <button data-act="undo">Undo</button><button data-act="clear">Clear</button></div>
          <div class="sub" style="text-align:center">${v.solvedCount?`${v.solvedCount} solved · +${v.solvedCount*40} points`:'Earn 40 points for each correct guess.'}</div></div>`;
      }
      return `<div class="screen" data-k="guess"><div class="row" style="flex:none;align-items:center">${av(dp.avatar, 44)}<div class="sub" style="flex:2">${esc(dp.name)} is drawing</div></div>${t}
        <div class="mask ${v.mask.length>15?'wide-mask':''}" data-k="mask">${esc(v.mask.join(' ').replace(/  /g, '   '))}</div>
        ${v.solved ? `<div class="rolecard pop center" style="text-align:center"><div class="big-title">🎉 You got it! +${v.solved}</div><div class="sub">Shh — don't spoil it for others.</div></div>` :
          `<form data-form='{"type":"guess"}' data-clear class="row" style="flex:none"><input class="field" style="flex:3" maxlength="60" placeholder="Type your guess…" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="send"><button class="btn gold" style="flex:1;padding:14px 8px">Go</button></form>`}
        <div class="scroll" style="flex:1">${(v.myFeed || []).slice().reverse().map((f) => `<div class="feedline ${f.kind === 'close' ? 'close' : ''}" data-k="f${f.id}">${f.kind === 'correct' ? '✅ Correct!' : esc(f.text) + (f.kind === 'close' ? ' — so close! 🔥' : '')}</div>`).join('')}</div></div>`;
    },
  };
})();
