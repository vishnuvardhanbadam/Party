(function () {
  const { esc, av, timer } = JJ;
  const P = (c, id) => JJ.player(c.players, id) || { name: '?', avatar: 'reindeer', id };
  const LETTERS = 'ABCDEFGHIJKLMNOP';
  const OPTC = ['c0', 'c1', 'c2', 'c3'], SH = ['▲', '◆', '●', '■'];

  // Original "Manager Moose" + sad printer + coffee machine + tree: the North Pole break room
  const ROOM = `<svg class="office-bg" viewBox="0 0 160 90" preserveAspectRatio="xMidYMax slice">
    <defs><linearGradient id="wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#27456d"/><stop offset="1" stop-color="#1a3254"/></linearGradient></defs>
    <rect width="160" height="90" fill="url(#wall)"/><rect y="70" width="160" height="20" fill="#3a2a30"/><rect y="70" width="160" height="1.2" fill="#5b4148"/>
    <g opacity=".95"><rect x="62" y="12" width="36" height="26" rx="2" fill="#0b1a33" stroke="#8a6a40" stroke-width="1.5"/><path d="M80 12 v26 M62 25 h36" stroke="#8a6a40" stroke-width="1"/><circle cx="70" cy="18" r=".5" fill="#fff"/><circle cx="90" cy="30" r=".6" fill="#fff"/><circle cx="74" cy="33" r=".4" fill="#fff"/></g>
    <g transform="translate(118 10)"><circle r="6" fill="#fffaf0" stroke="#8a6a40" stroke-width="1"/><path d="M0 0 V-4 M0 0 L3 1.5" stroke="#222" stroke-width=".7" stroke-linecap="round"/></g>
    <path d="M10 8 Q40 20 70 8 M90 8 Q120 20 150 8" fill="none" stroke="#ffd34d" stroke-width=".6" stroke-dasharray="1 2"/>
    <g transform="translate(12 40)"><polygon points="12,0 24,16 0,16" fill="#1f7a4d"/><polygon points="12,10 27,28 -3,28" fill="#1b6e45"/><polygon points="12,22 30,42 -6,42" fill="#165c3a"/><rect x="10" y="42" width="4" height="8" fill="#6b4425"/><polygon points="12,-3 13,0 16,0 13.5,2 14.5,5 12,3 9.5,5 10.5,2 8,0 11,0" fill="#ffd34d"/>
      <circle cx="8" cy="12" r="1.4" fill="#ff4d5e"/><circle cx="16" cy="20" r="1.4" fill="#58b5ff"/><circle cx="6" cy="30" r="1.4" fill="#ffd34d"/><circle cx="18" cy="34" r="1.4" fill="#ff4d5e"/><rect x="-4" y="46" width="10" height="6" fill="#d32f45"/><rect x="-4" y="48" width="10" height="1.2" fill="#ffd34d"/><rect x="16" y="46" width="9" height="7" fill="#2f9a6b"/></g>
    <g transform="translate(118 52)"><rect width="26" height="20" rx="2" fill="#cfd6e4" stroke="#7a8296" stroke-width=".8"/><rect x="3" y="4" width="20" height="6" fill="#98a2b8"/><circle cx="8" cy="7" r=".8" fill="#222"/><circle cx="14" cy="7" r=".8" fill="#222"/><path d="M8 9.5 Q11 8 14 9.5" stroke="#222" stroke-width=".5" fill="none"/>
      <rect x="4" y="-3" width="18" height="4" fill="#fff" stroke="#bbb" stroke-width=".3" transform="rotate(-4 13 -1)"/><rect x="6" y="-6" width="14" height="4" fill="#fff" stroke="#bbb" stroke-width=".3" transform="rotate(6 13 -4)"/><text x="13" y="-1.5" font-size="3" text-anchor="middle" fill="#c0283d" transform="rotate(-4 13 -1)">PAPER JAM</text>
      <rect x="2" y="12" width="22" height="2" fill="#7a8296"/><path d="M-2 -2 l3 -3 M27 -3 l3 -2" stroke="#ff4d5e" stroke-width=".8" stroke-linecap="round"/></g>
    <g transform="translate(88 50)"><rect width="16" height="22" rx="2" fill="#4a3a52" stroke="#2b1f33" stroke-width=".8"/><rect x="3" y="3" width="10" height="5" fill="#222"/><rect x="5" y="14" width="6" height="7" fill="#ddd"/><circle cx="8" cy="11" r="1.2" fill="#ff4d5e"/><path d="M6 10 q1 -3 0 -5 M10 10 q1 -3 0 -5" stroke="#fff" stroke-width=".5" fill="none" opacity=".6"/></g>
  </svg>`;
  const MOOSE = `<svg viewBox="0 0 120 150" class="moose-svg"><path d="M22 36 Q4 30 6 8 M22 36 Q8 16 24 4 M30 30 Q22 12 36 2 M98 36 Q116 30 114 8 M98 36 Q112 16 96 4 M90 30 Q98 12 84 2" fill="none" stroke="#7a4a28" stroke-width="7" stroke-linecap="round"/><path d="M6 8 l-4 -4 M24 4 l-3 -5 M36 2 l-2 -5 M114 8 l4 -4 M96 4 l3 -5 M84 2 l2 -5" stroke="#b98a58" stroke-width="3" stroke-linecap="round"/>
    <path d="M30 150 L34 100 Q60 90 86 100 L90 150Z" fill="#33415f" stroke="#1d2640" stroke-width="2.5"/><path d="M52 98 L60 112 L68 98Z" fill="#fff"/><path d="M57 106 L60 112 L63 106 L61 128 L59 128Z" fill="#c8283f"/>
    <ellipse cx="60" cy="56" rx="34" ry="36" fill="#8a5a36" stroke="#2b1d1a" stroke-width="3"/><ellipse cx="60" cy="76" rx="22" ry="17" fill="#c89a6a" stroke="#2b1d1a" stroke-width="2.5"/><ellipse cx="60" cy="68" rx="9" ry="6" fill="#2b1d1a"/>
    <ellipse cx="22" cy="52" rx="8" ry="12" transform="rotate(-25 22 52)" fill="#8a5a36" stroke="#2b1d1a" stroke-width="2.5"/><ellipse cx="98" cy="52" rx="8" ry="12" transform="rotate(25 98 52)" fill="#8a5a36" stroke="#2b1d1a" stroke-width="2.5"/>
    <circle cx="46" cy="50" r="5" fill="#2b1d1a"/><circle cx="74" cy="50" r="5" fill="#2b1d1a"/><circle cx="48" cy="48" r="1.8" fill="#fff"/><circle cx="76" cy="48" r="1.8" fill="#fff"/><path d="M36 42 l12 3 M84 42 l-12 3" stroke="#2b1d1a" stroke-width="3" stroke-linecap="round"/>
    <path d="M50 82 Q60 90 70 82" fill="none" stroke="#2b1d1a" stroke-width="2.5" stroke-linecap="round"/>
    <path d="M32 30 Q60 14 88 30 L84 36 Q60 24 36 36Z" fill="#c8283f" stroke="#2b1d1a" stroke-width="2"/><circle cx="90" cy="30" r="5" fill="#fff" stroke="#2b1d1a" stroke-width="2"/>
    <rect x="92" y="108" width="14" height="14" rx="2" fill="#fff" stroke="#2b1d1a" stroke-width="2"/><path d="M106 112 q6 0 6 5 q0 5 -6 5" fill="none" stroke="#2b1d1a" stroke-width="2"/></svg>`;
  const avs = (c, ids, size = 'min(4.5vh,4vw)') => ids.map((id) => `<span data-k="${id}">${av(P(c, id).avatar, size, 'still')}</span>`).join('');

  HG.office = {
    mount(root, v) {
      if (v.phase === 'final') JJ.fireOnce('of-win', () => JJ.confetti({ n: 220 }));
      if (v.phase === 'reveal' && v.done && v.type === 'quiz') JJ.fireOnce('of-q' + v.round, () => {});
    },
    render(v, c) {
      const hdr = `<div class="gtop"><div class="gname">🏢 The Holiday Office Party</div>${v.endsAt && v.phase !== 'reveal' ? timer(v.endsAt, v.total) : '<div style="flex:1"></div>'}${v.round && v.type ? `<span class="pill">${esc(v.typeNames[v.type] || '')} · ${Math.min(v.round,v.rounds)}/${v.rounds}</span>` : ''}</div>`;
      const mooseBox = `<div class="moosebox" data-k="moose">${MOOSE}<div class="mbubble" data-k="mb">${esc(v.moose || '')}</div></div>`;
      const bg = `<div class="office-wrap">${ROOM}</div>`;
      if (v.phase === 'menu') {
        return `${bg}${hdr}<div class="middle"><div class="bigmsg">Manager Moose's Agenda</div><div class="submsg">Choose today's meeting format below ↓</div><div class="agenda">${v.controls.map((k) => `<button class="btn gold agbtn pop" data-host="hostInput" data-payload='${esc(JSON.stringify(k.send))}'>${esc(k.label)}</button>`).join('')}</div></div>${mooseBox}`;
      }
      if (v.phase === 'final') {
        return `${bg}${hdr}${JJ.win({ title: 'Employee of the Year!', sub: v.ranking.slice(0, 5).map((r) => `${esc(P(c, r.id).name)} ${r.pts}`).join(' · '), winners: v.winner, players: c.players, key: 'of-win' })}${mooseBox}`;
      }
      const board = (inner) => `<div class="board">${inner}</div>`;
      let body = '';
      const prompt = esc(v.prompt);
      if (v.phase === 'intro') body = `<div class="bigmsg pop">${esc(v.typeNames[v.type])}</div><div class="submsg">Round ${v.round} of ${v.rounds}</div>`;
      else if (v.phase === 'answer' || v.phase === 'vote') {
        const done = new Set(v.done);
        const waiting = `<div class="avrow">${v.need.map((id) => `<div class="avitem ${done.has(id) ? 'done' : ''}" data-k="${id}">${av(P(c, id).avatar, 'min(6.5vh,5vw)', done.has(id) ? 'happy' : 'still')}<span class="nm">${done.has(id) ? '✓ ' : '…'}${esc(P(c, id).name)}</span></div>`).join('')}</div>`;
        if (v.phase === 'vote') body = board(`<div class="bq">Vote for the funniest memo!</div><div class="bq2">${esc(v.prompt)}</div><div class="memos">${v.options.map((o) => `<div class="memo pop" data-k="m${o.i}"><b>${LETTERS[o.i]}</b> ${esc(o.text)}</div>`).join('')}</div>${waiting}`);
        else if (v.type === 'quiz') body = board(`<div class="bq">${esc(v.prompt)}</div><div class="qopts">${v.opts.map((o, i) => `<div class="qo ${OPTC[i]}"><span>${SH[i]}</span>${esc(o)}</div>`).join('')}</div>${waiting}`);
        else body = board(`<div class="bq">${prompt}</div><div class="bq2">${v.type === 'memo' ? 'Write the funniest answer on your phone!' : v.type === 'likely' ? 'Tap a coworker on your phone!' : 'Answer on your phone — match the crowd!'}</div>${waiting}`);
      } else if (v.phase === 'reveal') {
        if (!v.steps) body = board(`<div class="bq">${prompt}</div><div class="bq2">No answers this time. Moving on…</div>`);
        else if (v.type === 'feud') {
          body = board(`<div class="bq">${esc(v.prompt)}</div><div class="feud">${v.board.map((b, i) => `<div class="fslot ${b.shown ? 'shown' : ''}" data-k="f${i}"><span class="rk">${i + 1}</span>${b.shown ? `<span class="ft pop">${esc(b.label)}</span><span class="fv">${avs(c, b.ids, 'min(4vh,3.4vw)')}</span><b class="fc">${b.count}</b>` : '<span class="ft">?</span>'}</div>`).join('')}</div>${v.boardMore ? `<div class="bq2">+${v.boardMore} more unique answers</div>` : ''}`);
        } else if (v.type === 'likely') {
          const order = [1, 0, 2];
          body = board(`<div class="bq">${prompt}</div><div class="podium">${order.filter((i) => v.podium[i] || (i < 3 && v.total > i)).map((i) => { const p = v.podium[i]; return `<div class="pod p${i + 1} ${p && p.shown ? 'shown' : ''}" data-k="pod${i}"><div class="pa">${p && p.shown ? av(P(c, p.id).avatar, 'min(16vh,14vw)', i === 0 ? 'happy' : 'still') : '<div class="mystery">?</div>'}</div><div class="pb">${p && p.shown ? `<b>${esc(P(c, p.id).name)}</b><span>${p.n} vote${p.n === 1 ? '' : 's'}</span>` : ''}<em>${i + 1}</em></div></div>`; }).join('')}</div>${v.total === 0 ? '<div class="bq2">Nobody voted!</div>' : ''}`);
        } else if (v.type === 'quiz') {
          body = board(`<div class="bq">${esc(v.prompt)}</div><div class="qopts">${v.opts.map((o, i) => `<div class="qo ${OPTC[i]} ${i === v.correct ? 'right' : 'wrong'}" data-k="q${i}"><span>${SH[i]}</span>${esc(o)}<div class="qv">${avs(c, v.dist[i])}</div></div>`).join('')}</div>
            <div class="quickest">${v.quickest ? `Fastest correct · ${esc(P(c,v.quickest.id).name)} in ${v.quickest.seconds.toFixed(1)}s` : 'Nobody got this one'}</div>`);
        } else {
          const winners = v.memos.filter(m=>m.winner);
          const completed = winners.length===1 && /_{2,}/.test(v.prompt);
          const memo = completed ? esc(v.prompt).replace(/_{2,}/,()=>`<mark>${esc(winners[0].text)}</mark>`) : prompt;
          body = board(`<div class="bq2 signed-memo">${memo}</div><div class="memos rv">${v.memos.map((m, i) => `<div class="memo ${m.shown ? 'shown pop' : 'hid'} ${m.winner ? 'win' : ''}" data-k="mr${i}">${m.shown ? `${m.winner ? '👑 ' : ''}${esc(m.text)}<div class="mw">${av(P(c, m.id).avatar, 'min(5vh,4.4vw)', 'still')}<b>${esc(P(c, m.id).name)}</b><span>${m.count} vote${m.count === 1 ? '' : 's'}</span></div>` : '<i>?</i>'}</div>`).join('')}</div>${v.memosMore ? `<div class="bq2">+${v.memosMore} more</div>` : ''}`);
        }
      }
      return `${bg}${hdr}<div class="middle ofmid${v.prompt.length>85?' long-copy':''}">${body}</div>${mooseBox}`;
    },
  };
})();
