/* Shared views for the three phone-first party games. */
(() => {
  const { esc, av, timer } = JJ;
  const games = ['beans', 'bluff', 'room'];
  const instructions = {
    beans: 'Vote on your phone. It takes two votes for a name to come up.',
    bluff: 'Did this really happen? Call the bluff on your phone.',
    room: 'What percentage said yes? Closest guesses get 100 points.'
  };
  function round(v) {
    return v.phase === 'write' ? 'Confessions' : v.size === 1 ? 'One round' : `Round ${v.index + 1} / ${v.size}`;
  }
  function prompt(v) {
    if (v.phase === 'write') return `Tell us about ${esc(v.prompt)}.`;
    return v.phase === 'guess' || v.result?.truth !== undefined ? `“${esc(v.prompt)}”` : esc(v.prompt);
  }
  function reveal(id, v, c) {
    const r = v.result;
    const name = pid => esc(c.players.find(p => p.id === pid)?.name || 'Former player');
    if (r.empty) return id === 'bluff' ? 'We need at least two stories. Secrets safe.' : 'Fewer than three votes. Lips sealed.';
    if (id === 'bluff') {
      const personal = v.correct === undefined ? '' : v.correct ? 'You called it. ' : 'They got you. ';
      return `${personal}${r.truth ? 'True story' : 'Total bluff'} · ${r.fooled} of ${r.count} fooled`;
    }
    const names = r.winners.map(name).join(' & ');
    if (id === 'room') return `${r.percent}% said yes<br><small>${names} · +100 ${r.distance ? '(' + r.distance + ' away)' : '(spot on)'}</small>`;
    if (!names) return 'Everyone picked someone different.';
    return `${names}<br><small>${r.high} votes${r.winners.length > 1 ? ' each' : ''}</small>`;
  }
  function host(id, v, c) {
    const game = c.st.games.find(g => g.id === id);
    return `<section class="broadcast" data-k="${id}-${v.turn}">
      <div class="broadcast-head">${JJ.cover(id)}<strong>${esc(game.name)}</strong><span>${round(v)}</span>${timer(v.endsAt,v.total)}</div>
      <div class="onair"><h2 data-emoji>${prompt(v)}</h2>
      ${v.result ? `<div class="outcome">${reveal(id,v,c)}</div>`
        : `<p>${v.phase === 'write' ? 'Your phone will tell you whether to lie. Leave names out.' : instructions[id]}</p>`}
      </div></section>`;
  }
  function phone(id, v, c) {
    const data = args => esc(JSON.stringify({ type:'vote', turn:v.turn, ...args }));
    const pass = `<button class="skip" data-send='${data({type:'pass'})}'>Pass privately</button>`;
    let content;
    if (v.result) content = `<div class="outcome">${reveal(id,v,c)}</div>`;
    else if (v.spectator) content = 'You’re watching this one. Join the next game.';
    else if (v.author) content = 'That’s your story. Keep a straight face.';
    else if (v.locked) content = 'All set. Watch the big screen.';
    else if (v.phase === 'write') content = `<form data-form='${data({})}'>
      <strong>${v.truth ? 'Tell the truth' : 'Make it up'}</strong><p>Shown without your name. Leave other names out, too.</p>
      <textarea class="field" required rows="4" maxlength="140" placeholder="I once…" aria-label="Your confession"></textarea>
      <button class="btn gold block">Seal my story</button></form>${pass}`;
    else if (v.phase === 'guess') content = `<button class="btn gold block" data-send='${data({truth:true})}'>True story</button>
      <button class="btn ghosty block" data-send='${data({truth:false})}'>Total bluff</button>${pass}`;
    else if (id === 'room') content = `<form class="poll" data-keep>
      <fieldset><legend>Your private answer</legend><label><input type="radio" name="answer" value="yes" required>Yes</label>
      <label><input type="radio" name="answer" value="no" required>No</label></fieldset>
      <label>Guess the share who said yes<output>50%</output><input name="guess" type="range" min="0" max="100" value="50"></label>
      <button class="btn gold block">Lock in</button></form>${pass}`;
    else content = `<p>Pick one. The room won’t see who voted for whom.</p>
      <div class="nominees">${c.players.filter(p => v.targets.includes(p.id)).map(p =>
        `<button data-send='${data({target:p.id})}'>${av(p.avatar,42,'still')}${esc(p.name)}</button>`).join('')}</div>${pass}`;
    return `<div class="screen scroll ballot" data-k="${id}-${v.turn}">${timer(v.endsAt,v.total)}
      <span class="kicker">${round(v)}</span><h2 data-emoji>${prompt(v)}</h2>${content}</div>`;
  }
  for (const id of games) {
    if (window.HG) HG[id] = { render:(v,c) => host(id,v,c) };
    else CG[id] = { render:(v,c) => phone(id,v,c), mount(root,v,c) {
      const form = root.querySelector('.poll');
      if (!form) return;
      form.oninput = () => { form.querySelector('output').value = form.elements.guess.value + '%'; };
      form.onsubmit = e => {
        e.preventDefault();
        c.send({type:'vote', turn:v.turn, yes:form.elements.answer.value === 'yes', guess:Number(form.elements.guess.value)});
      };
    }};
  }
})();
