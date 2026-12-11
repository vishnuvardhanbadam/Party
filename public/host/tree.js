/* Scoreboard: animals/pirates climb a Christmas tree; cars drive up a snowy road beside it. Also win screens. */
(function () {
  const { esc, av } = JJ;
  // road bezier in the 160x90 scene space
  const R = [[78, 86], [150, 78], [88, 44], [132, 10]];
  const bez = (t) => {
    const u = 1 - t, [a, b, c, d] = R;
    return [0, 1].map((i) => u * u * u * a[i] + 3 * u * u * t * b[i] + 3 * u * t * t * c[i] + t * t * t * d[i]);
  };
  const half = (y) => 38 * Math.max(0.1, (y - 8) / 72);
  const LANES = [-0.62, 0.12, 0.7, -0.2, 0.45, -0.8, 0.0, 0.82];

  JJ.tree = function (players, opts = {}) {
    const max = Math.max(100, ...players.map((p) => p.score));
    const sorted = [...players].sort((a, b) => b.score - a.score);
    const roadPath = `M${R[0]} C${R[1]} ${R[2]} ${R[3]}`;
    let climbers = '', n = 0;
    players.forEach((p, i) => {
      const prog = Math.min(1, p.score / max) * 0.94;
      const tab = JJ.tabOf(p.avatar);
      let x, y, cls = 'climber';
      if (tab === 'racers') { const t = 0.05 + prog * 0.9; [x, y] = bez(t); cls += ' car'; }
      else { y = 76 - prog * 58 + ((n % 3) * 1.5); x = 55 + LANES[n % LANES.length] * half(y) * 0.8; n++; }
      const rank = sorted.findIndex((q) => q.id === p.id) + 1;
      climbers += `<div class="${cls}" data-k="${p.id}" style="left:${(x / 160) * 100}%;top:${(y / 90) * 100}%;z-index:${Math.round(y)}">
        ${rank === 1 && p.score > 0 ? '<i class="crown">👑</i>' : ''}${av(p.avatar, '8.2cqw', rank === 1 && p.score > 0 ? 'happy' : '')}<span class="tag">${esc(p.name)} <b>${p.score}</b></span></div>`;
    });
    return `<div class="scene" data-k="scene"><svg viewBox="0 0 160 90" preserveAspectRatio="xMidYMid slice">
      <defs><linearGradient id="g1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2f9a6b"/><stop offset="1" stop-color="#14573f"/></linearGradient>
      <radialGradient id="glow"><stop offset="0" stop-color="#ffe9a0"/><stop offset="1" stop-color="#ffe9a000"/></radialGradient></defs>
      <ellipse cx="80" cy="96" rx="110" ry="22" fill="#e9f2ff"/><ellipse cx="30" cy="92" rx="60" ry="14" fill="#fff" opacity=".6"/>
      <path d="${roadPath}" fill="none" stroke="#fff" stroke-width="13" stroke-linecap="round" opacity=".9"/>
      <path d="${roadPath}" fill="none" stroke="#3b4256" stroke-width="10" stroke-linecap="round"/>
      <path d="${roadPath}" fill="none" stroke="#ffd34d" stroke-width=".7" stroke-dasharray="3 3"/>
      <g transform="translate(132 8)"><rect x="-5" y="-3" width="10" height="6" fill="#fff"/><g fill="#222"><rect x="-5" y="-3" width="2.5" height="3"/><rect x="0" y="-3" width="2.5" height="3"/><rect x="-2.5" y="0" width="2.5" height="3"/><rect x="2.5" y="0" width="2.5" height="3"/></g><rect x="-5.6" y="-4" width=".8" height="14" fill="#8a6a40"/></g>
      <rect x="52" y="76" width="6" height="9" fill="#6b4425"/>
      <polygon points="55,8 93,40 17,40" fill="url(#g1)" stroke="#0e3a2c" stroke-width=".6"/><polygon points="55,24 100,62 10,62" fill="url(#g1)" stroke="#0e3a2c" stroke-width=".6"/><polygon points="55,42 106,80 4,80" fill="url(#g1)" stroke="#0e3a2c" stroke-width=".6"/>
      <path d="M26 38 Q55 46 84 38 M18 58 Q55 70 92 58 M12 76 Q55 90 98 76" fill="none" stroke="#ffd34d" stroke-width=".8" stroke-dasharray="1 1.6" stroke-linecap="round"/>
      ${[[40, 30, '#ff4d5e'], [66, 34, '#ffd34d'], [30, 54, '#58b5ff'], [78, 52, '#ff4d5e'], [55, 56, '#ffd34d'], [22, 72, '#ffd34d'], [90, 70, '#58b5ff'], [48, 72, '#ff4d5e'], [68, 74, '#ff7ad9']].map(([x, y, c]) => `<circle cx="${x}" cy="${y}" r="1.6" fill="${c}"/>`).join('')}
      <circle cx="55" cy="8" r="9" fill="url(#glow)"/><polygon points="55,2 56.6,6 61,6.2 57.5,8.8 58.8,13 55,10.5 51.2,13 52.5,8.8 49,6.2 53.4,6" fill="#ffd34d" stroke="#b98a20" stroke-width=".4"/>
    </svg>${climbers}</div>`;
  };

  JJ.win = function ({ title, sub, winners = [], players = [], extra = '', key = 'win', button }) {
    const ws = winners.map((id) => JJ.player(players, id)).filter(Boolean);
    return `<div class="win" data-k="${key}"><div class="win-title pop">${title}</div>${sub ? `<div class="win-sub">${sub}</div>` : ''}
      <div class="win-row">${ws.map((p, i) => `<div class="winner pop" style="animation-delay:${i * 0.12}s" data-k="${p.id}"><div class="bubble">${esc(JJ.winLine(p.avatar))}</div>${av(p.avatar, 'min(18vh,16vw)', 'happy')}<div class="wname">${esc(p.name)}</div></div>`).join('')}</div>
      ${extra}${button === false ? '' : '<button class="btn gold" data-host="end">🎄 See the scoreboard</button>'}</div>`;
  };
  let fired = {};
  JJ.fireOnce = (k, fn) => { if (fired[k]) return; fired[k] = 1; fn(); };
  JJ.resetFired = (prefix) => { for (const k in fired) if (k.startsWith(prefix)) delete fired[k]; };
})();
