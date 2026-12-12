(function () {
  const { esc, av, timer, $ } = JJ;
  const P = (c, id) => JJ.player(c.players, id) || { name: '?', avatar: 'reindeer' };

  // ---- tilt controller: screen faces the floor = correct, faces the ceiling = pass ----
  const Tilt = {
    on: false, permitted: false, armed: true, last: 0,
    async request() {
      try {
        if (window.DeviceOrientationEvent && typeof DeviceOrientationEvent.requestPermission === 'function') {
          this.permitted = (await DeviceOrientationEvent.requestPermission()) === 'granted';
        } else this.permitted = !!window.DeviceOrientationEvent;
      } catch { this.permitted = false; }
      return this.permitted;
    },
    handler(e) {
      if (e.beta == null || e.gamma == null) return;
      const b = (e.beta * Math.PI) / 180, g = (e.gamma * Math.PI) / 180;
      const up = Math.cos(b) * Math.cos(g); // + : screen faces ceiling, - : faces floor
      const now = Date.now();
      if (Math.abs(up) < 0.3) { Tilt.armed = true; return; }
      if (!Tilt.armed || now - Tilt.last < 900) return;
      if (up < -0.6) { Tilt.armed = false; Tilt.last = now; Tilt.fire('ok'); }
      else if (up > 0.6) { Tilt.armed = false; Tilt.last = now; Tilt.fire('pass'); }
    },
    fire(kind) { flash(kind); CGsend({ type: kind, card: Tilt.card }); JJ.haptic(kind === 'ok' ? [30, 30, 30] : 40); },
    start() { if (this.on || !this.permitted) return; this.on = true; this.armed = false; this.last = Date.now() + 600; window.addEventListener('deviceorientation', this.handler); },
    stop() { if (!this.on) return; this.on = false; window.removeEventListener('deviceorientation', this.handler); },
  };
  function flash(kind) {
    const f = $('#flash'); f.className = 'show ' + kind; f.innerHTML = `<span>${kind === 'ok' ? 'CORRECT!' : 'PASS'}</span>`;
    clearTimeout(flash.t); flash.t = setTimeout(() => (f.className = ''), 750);
  }
  window.CGact = (a, v, t) => {
    if (a === 'ready') { Tilt.request().then(() => CGsend({ type: 'ready' })); if (!Tilt.permitted) { /* fallback buttons are always available */ } }
  };

  CG.antler = {
    leave() { Tilt.stop(); },
    mount(root, v) { Tilt.card = v.card; if (v.phase === 'play' && v.isHolder) Tilt.start(); else Tilt.stop(); },
    render(v, c) {
      const ti = v.teamInfo || {};
      const teamTag = (k) => `<span class="chip" style="background:${ti[k] ? ti[k].color : '#444'}">${ti[k] ? ti[k].name : ''}</span>`;
      const hp = v.holder ? P(c, v.holder) : null;
      if (v.phase === 'wait') return `<div class="screen center"><div class="big-title">Game in progress</div></div>`;
      if (v.phase === 'deck') return `<div class="screen center"><div style="font-size:4rem">🦌</div><div class="big-title">Antler Up!</div><div class="sub">Host is picking a deck…</div></div>`;
      if (v.phase === 'results') {
        const won = v.winner === v.myTeam;
        return `<div class="screen center"><div style="font-size:4.5rem" class="pop">${v.winner === 'tie' ? '🤝' : won ? '🏆' : '🎄'}</div><div class="big-title">${v.winner === 'tie' ? "It's a tie!" : won ? 'Your team won!' : 'So close!'}</div><div class="sub">${esc(ti.red.name)} ${v.score.red} — ${v.score.green} ${esc(ti.green.name)}</div></div>`;
      }
      if (v.phase === 'turnend') {
        return `<div class="screen" data-k="te"><div class="big-title" style="text-align:center">Time!</div><div class="sub" style="text-align:center">${esc(hp.name)} got ${v.got.length} · Best streak ${v.best}</div>
          <div class="scroll" style="flex:1">${v.got.map((w) => `<div class="feedline">Correct · ${esc(w)}</div>`).join('')}${v.passed.map((w) => `<div class="feedline" style="opacity:.6">Pass · ${esc(w)}</div>`).join('')}</div></div>`;
      }
      if (v.isHolder) {
        if (v.phase === 'ready') return `<div class="screen center" data-k="h-ready"><div class="big-title">Your turn!</div><div class="sub">Hold your phone against your forehead, screen facing out. ${v.mime?'Guess what everyone is acting out.':'Listen to their clues and guess aloud.'} Tilt <b>down</b> = correct, tilt <b>up</b> = pass.</div>
          ${av(c.me.avatar, 120)}<button class="btn gold huge" data-act="ready">I'm ready!</button></div>`;
        if (v.phase === 'countdown') return `<div class="screen center" data-k="h-cd"><div class="big-title">📱 Forehead time!</div><div class="sub">Starting…</div>${timer(v.endsAt, v.total)}</div>`;
        if (v.phase === 'play') {
          return `<div class="holder" data-k="holder"><div class="timer" data-timer data-end="${v.endsAt}" data-total="${v.total}"><div class="tbar"><i></i></div><b>--</b></div>
            <button class="tz l" data-send='{"type":"ok","card":${v.card}}'>Got it</button><div class="word ${v.word?.length>24?'long-card':''}" data-k="w">${esc(v.word || '')}</div><button class="tz r" data-send='{"type":"pass","card":${v.card}}'>Pass</button>
            <div class="hint">Tilt down for correct · Tilt up to pass · ${v.gotCount} correct</div></div>`;
        }
      }
      // everyone else: clue-givers see the word
      if (v.phase === 'ready' || v.phase === 'countdown') return `<div class="screen center" data-k="o-r">${av(hp.avatar, 130)}<div class="big-title">${esc(hp.name)} is up!</div>${teamTag(v.team)}<div class="sub">${v.mime ? 'Act it out without making a sound!' : v.myTeam === v.team ? "That's your team — get ready to give clues!" : "Other team's turn. Help them guess without saying the answer!"}</div>${v.phase === 'countdown' ? timer(v.endsAt, v.total) : ''}</div>`;
      if (v.phase === 'play') return `<div class="screen center" data-k="o-p">${timer(v.endsAt, v.total)}<div class="sub">${v.mime?'Act it out for':'Give clues to'} <b>${esc(hp.name)}</b> · ${v.mime?'No talking!':"Don’t say the word!"}</div><div class="bigword" data-k="bw">${esc(v.word || '…')}</div><div class="chip">${v.gotCount} correct · ${v.streak} in a row</div>${teamTag(v.team)}</div>`;
      return '';
    },
  };
})();
