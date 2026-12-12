(function () {
  const { esc, av, timer } = JJ;
  const P = (c, id) => JJ.player(c.players, id) || { name: '?', avatar: 'reindeer' };
  const SHAPES = ['▲', '◆', '●', '■'];
  const moose = (v) => (v.moose ? `<div class="moose" data-k="moose"><b>🫎</b><span>${esc(v.moose)}</span></div>` : '');

  CG.office = {
    render(v, c) {
      if (v.phase === 'wait') return `<div class="screen center"><div class="big-title">Game in progress</div><div class="sub">${esc(v.text)}</div></div>`;
      if (v.phase === 'menu') return `<div class="screen center"><div style="font-size:4.5rem">🫎</div><div class="big-title">Manager Moose is setting up…</div><div class="sub">Host is choosing the agenda.</div></div>`;
      if (v.phase === 'final') return `<div class="screen center"><div style="font-size:4.5rem" class="pop">${v.winner.includes(c.me.id) ? '🏆' : '🎄'}</div><div class="big-title">${v.winner.includes(c.me.id) ? 'Employee of the Year!' : `You finished #${v.rank}`}</div><div class="sub">Final score: ${v.score}</div></div>`;
      const t = timer(v.endsAt, v.total);
      const head = `<div class="chip" style="align-self:center">${esc(v.typeName)} · ${v.round}/${v.rounds}</div>`;
      if (v.phase === 'intro') return `<div class="screen center" data-k="intro">${head}<div class="big-title">${esc(v.typeName)}</div>${moose(v)}</div>`;
      if (v.phase === 'answer') {
        if (v.type === 'quiz') {
          return `<div class="screen scroll office-quiz" data-k="quiz">${head}<div class="big-title" style="font-size:1.35rem;text-align:center">${esc(v.prompt)}</div>${t}
            <div class="opt4">${v.opts.map((o, i) => `<button ${v.my!=null?'disabled':''} class="opt c${i} ${v.my === i ? 'mine' : v.my != null ? 'dim' : ''}" data-send='${esc(JSON.stringify({ type: 'choice', i }))}'><span class="sh">${SHAPES[i]}</span>${esc(o)}</button>`).join('')}</div></div>`;
        }
        if (v.type === 'likely') {
          return `<div class="screen" data-k="likely">${head}<div class="big-title" style="font-size:1.35rem;text-align:center">${esc(v.prompt)}</div>${t}
            <div class="tgrid scroll" style="flex:1">${v.targets.map((id) => `<button class="tgt ${v.my === id ? 'sel' : ''}" data-k="${id}" data-send='${esc(JSON.stringify({ type: 'pick', id }))}'>${av(P(c, id).avatar, 46, 'still')}<span class="tn">${esc(P(c, id).name)}</span></button>`).join('')}</div></div>`;
        }
        const memo = v.type === 'memo';
        return `<div class="screen scroll" data-k="text">${head}<div class="big-title" style="font-size:1.35rem;text-align:center">${esc(v.prompt)}</div>${t}
          <form data-form='{"type":"text"}' style="display:flex;flex-direction:column;gap:10px;flex:1">
            ${memo ? `<textarea class="field" style="flex:1;resize:none" maxlength="90" placeholder="Fill in the blank…" autocomplete="off">${esc(v.my || '')}</textarea>` : `<input class="field" maxlength="40" placeholder="Your answer…" autocomplete="off" autocapitalize="off" value="${esc(v.my || '')}">`}
            <button class="btn gold block">${v.my ? '✓ Locked in — tap to update' : 'Submit'}</button></form>
          ${memo ? '' : '<div class="sub" style="text-align:center">Think like the whole office! Popular answers score more.</div>'}</div>`;
      }
      if (v.phase === 'vote') {
        return `<div class="screen" data-k="mvote">${head}<div class="big-title" style="font-size:1.25rem;text-align:center">Vote for the funniest!</div><div class="sub" style="text-align:center">${esc(v.prompt)}</div>${t}
          <div class="scroll" style="flex:1">${v.options.map((o) => `<button ${o.mine?'disabled':''} class="listbtn ${v.my === o.i ? 'sel' : ''} ${o.mine ? 'off' : ''}" data-k="o${o.i}" data-send='${esc(JSON.stringify({ type: 'pick', i: o.i }))}'>${String.fromCharCode(65 + o.i)} · ${esc(o.text)}${o.mine ? ' <small>(yours)</small>' : ''}</button>`).join('')}</div></div>`;
      }
      if (v.phase === 'reveal') {
        let msg = '';
        if (v.type==='feud') msg = v.matches>1 ? `<div class="big-title">${v.matches} people said it!</div>`
          : v.matches ? '<div class="big-title">One of a kind</div>' : '';
        if (v.type==='likely') msg = `<div class="big-title">${v.nominations} nomination${v.nominations===1?'':'s'}</div>`;
        if (v.type==='memo' && v.votes!==undefined) msg = `<div class="big-title">${v.votes} vote${v.votes===1?'':'s'} for your memo</div>`;
        if (v.type === 'quiz') msg = v.my === v.correct ? `<div class="big-title">✅ Correct!</div>` : `<div class="big-title">${v.my == null ? '⏰ Too slow!' : '❌ Not quite'}</div><div class="sub">Answer: ${esc(v.opts[v.correct])}</div>`;
        return `<div class="screen center" data-k="rev">${head}${msg}<div class="chip pop" style="font-size:1.4rem">${v.earned ? '+' + v.earned + ' pts 🎉' : 'No points this time'}</div><div class="sub">Your game score · ${v.score}</div></div>`;
      }
      return '';
    },
  };
})();
