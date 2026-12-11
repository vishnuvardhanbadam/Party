(function () {
  const { esc, av, timer } = JJ;
  const P = (c, id) => JJ.player(c.players, id) || { name: '?', avatar: 'reindeer', id };
  HG.antler = {
    mount(root, v) { if (v.phase === 'results') JJ.fireOnce('antler-win', () => JJ.confetti({ n: 200 })); },
    render(v, c) {
      if (v.phase === 'deck') {
        return `<div class="gtop"><div class="gname">🦌 Antler Up!</div></div><div class="middle"><div class="bigmsg">Pick a deck!</div><div class="decks">${v.decks.map((d) => `<button class="deck pop" data-host="hostInput" data-payload='${esc(JSON.stringify({ type: 'deck', id: d.id }))}'><span class="de">${d.emoji}</span><b>${esc(d.name)}</b><small>${d.count} cards</small></button>`).join('')}</div>
          <div class="submsg">One player holds the phone to their forehead. Everyone else sees the word on their phone and gives clues. <b>The word is never shown on this screen.</b></div></div>`;
      }
      const t = v.teamInfo;
      const teamPanel = (k) => `<div class="team ${v.team === k && v.phase !== 'results' ? 'active' : ''}" style="--tc:${t[k].color}" data-k="team${k}"><div class="tn">${esc(t[k].name)}</div><div class="ts">${v.score[k]}</div><div class="avrow">${v.teams[k].map((id) => `<span data-k="${id}">${av(P(c, id).avatar, 'min(7vh,6vw)', id === v.holder ? 'happy' : 'still')}</span>`).join('')}</div></div>`;
      if (v.phase === 'results') {
        const ids = v.winner === 'tie' ? v.teams.red.concat(v.teams.green) : v.teams[v.winner];
        return `<div class="gtop"><div class="gname">🦌 Antler Up!</div></div>${JJ.win({ title: v.winner === 'tie' ? "It's a tie!" : `${t[v.winner].name} win!`, sub: `${t.red.name} ${v.score.red} — ${v.score.green} ${t.green.name}`, winners: ids, players: c.players, key: 'antler-win' })}`;
      }
      const hp = P(c, v.holder);
      let mid = '';
      if (v.phase === 'ready') mid = `<div class="bigmsg pop">${esc(hp.name)}'s turn!</div><div class="submsg">Waiting for ${esc(hp.name)} to put the phone on their forehead…</div>`;
      else if (v.phase === 'countdown') mid = `<div class="bigmsg pop">Get ready…</div>${timer(v.endsAt, v.total, 'xl')}`;
      else if (v.phase === 'play') mid = `<div class="bigclock">${timer(v.endsAt, v.total, 'xl')}</div><div class="bigmsg">Give clues to ${esc(hp.name)}!</div><div class="scorebug"><span class="pop" data-k="g${v.gotCount}">✅ ${v.gotCount}</span><span>⏭ ${v.passCount}</span></div><div class="submsg">🙈 The word is hidden here — check your phones, clue-givers!</div>`;
      else if (v.phase === 'turnend') mid = `<div class="bigmsg pop">⏰ Time's up!</div><div class="bigmsg" style="color:var(--gold2)">${esc(hp.name)} got ${v.gotCount}!</div>`;
      return `<div class="gtop"><div class="gname">🦌 Antler Up! <small>${v.deck ? v.deck.emoji + ' ' + esc(v.deck.name) : ''}</small></div><span class="pill">Turn ${v.turn}/${v.turns}</span></div>
        <div class="antler-grid"><div class="side">${teamPanel('red')}</div><div class="middle" style="flex:1">
        <div class="spot" data-k="spot">${av(hp.avatar, 'min(22vh,18vw)', 'happy')}<div class="wname">${esc(hp.name)}</div></div>${mid}</div><div class="side">${teamPanel('green')}</div></div>`;
    },
  };
})();
