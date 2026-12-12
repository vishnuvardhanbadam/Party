(function () {
  const { esc, av, timer, $ } = JJ;
  const P = (c, id) => JJ.player(c.players, id) || { name: '?', avatar: 'reindeer', id };
  const M = { strokes: [], cv: null };
  function paint() {
    const cv = M.cv; if (!cv) return; const x = cv.getContext('2d'); x.clearRect(0, 0, cv.width, cv.height);
    M.strokes.forEach((s) => seg(x, s, 0));
  }
  function seg(x, s, from) {
    const W = M.cv.width, H = M.cv.height, p = s.pts; if (!p.length) return;
    x.lineCap = 'round'; x.lineJoin = 'round'; x.lineWidth = s.w * W;
    x.globalCompositeOperation = s.c === 'erase' ? 'destination-out' : 'source-over'; x.strokeStyle = s.c === 'erase' ? '#000' : s.c;
    const a = Math.max(0, from - 1);
    x.beginPath(); x.moveTo(p[a][0] * W, p[a][1] * H);
    if (p.length === 1) x.lineTo(p[0][0] * W + 0.1, p[0][1] * H);
    for (let i = a + 1; i < p.length; i++) x.lineTo(p[i][0] * W, p[i][1] * H);
    x.stroke(); x.globalCompositeOperation = 'source-over';
  }
  function fit(cv) {
    const r = cv.getBoundingClientRect(); const w = Math.round(r.width * 1.5);
    if (w && cv.width !== w) { cv.width = w; cv.height = Math.round(w * 0.75); paint(); }
  }
  HG.sketchy = {
    onEvent(m) {
      if (m.ev === 'clear') M.strokes = [];
      else if (m.ev === 'full') M.strokes = m.strokes.map((s) => ({ ...s, pts: s.pts.slice() }));
      else if (m.ev === 'seg') {
        let s = M.strokes.find((x) => x.sid === m.sid);
        const from = s ? s.pts.length : 0;
        if (!s) { s = { sid: m.sid, c: m.c, w: m.w, pts: [] }; M.strokes.push(s); }
        s.pts.push(...m.pts);
        if (M.cv) seg(M.cv.getContext('2d'), s, from);
        return;
      }
      paint();
    },
    mount(root, v) {
      const cv = root.querySelector('#hcanvas');
      if (cv && cv !== M.cv) { M.cv = cv; new ResizeObserver(() => fit(cv)).observe(cv); fit(cv); paint(); }
      if (v.phase === 'results') JJ.fireOnce('sk-win', () => JJ.confetti({ n: 200 }));
      if (v.phase === 'reveal') JJ.fireOnce('sk-rev' + v.turn, () => { if (Object.keys(v.solved).length) JJ.confetti({ n: 60, power: 8, snow: true, y: innerHeight * 0.4 }); });
    },
    render(v, c) {
      if (v.phase === 'results') {
        return `<div class="gtop"><div class="gname">⛄ Sketchy Snowman</div></div>${JJ.win({ title: 'Best artists!', winners: v.winner, players: c.players, key: 'sk-win', sub: v.ranking.slice(0, 4).map((r) => `${esc(P(c, r.id).name)} ${r.pts}`).join(' · ') })}`;
      }
      const dp = P(c, v.drawer);
      const mask = (v.mask || []).map((ch) => (ch === ' ' ? '<i class="sp"></i>' : `<i class="lt">${ch === '_' ? '' : esc(ch)}</i>`)).join('');
      const feed = (v.feed || []).slice(-9).map((f) => `<div class="fl ${f.kind}" data-k="f${f.id}">${av(P(c, f.who).avatar, 28, 'still')}<b>${esc(P(c, f.who).name)}</b> ${f.kind === 'correct' ? `<span class="ok">guessed it! +${f.pts}</span>` : esc(f.text)}</div>`).join('');
      const nsolved = Object.keys(v.solved).length;
      return `<div class="gtop"><div class="gname">⛄ Sketchy Snowman</div>${v.phase === 'draw' ? timer(v.endsAt, v.total) : '<div style="flex:1"></div>'}<span class="pill">Turn ${v.turn}/${v.turns}</span></div>
        <div class="sk-main"><div class="sk-left"><div class="mask-row ${v.mask?.length>15?'wide-mask':''}" data-k="mrow" >${mask}</div>
          <div class="paper" data-k="paper"><canvas id="hcanvas" data-k="hc" data-keep></canvas>
            ${v.phase === 'intro' ? `<div class="paper-ov pop" data-k="ov1">${av(dp.avatar, 'min(18vh,16vw)')}<div class="bigmsg" style="color:#2b1d1a">${esc(dp.name)} is drawing!</div>${timer(v.endsAt, v.total)}</div>` : ''}
            ${v.phase === 'reveal' ? `<div class="paper-ov pop" data-k="ov2"><div class="submsg" style="color:#2b1d1a">The word was</div><div class="bigmsg sketch-answer" style="color:#c0283d">${esc(v.word)}</div><div class="submsg" style="color:#2b1d1a">${nsolved} guessed it</div></div>` : ''}</div></div>
          <div class="sk-right"><div class="drawer-chip">${av(dp.avatar, 56)}<div><small>Drawing</small><b>${esc(dp.name)}</b></div></div>
            <div class="gl">${v.guessers.map((id) => `<span class="gu ${v.solved[id] ? 'ok' : ''}" data-k="${id}">${av(P(c, id).avatar, 40, 'still')}${v.solved[id] ? '<i>✓</i>' : ''}</span>`).join('')}</div>
            <div class="feed">${feed}</div></div></div>`;
    },
  };
})();
