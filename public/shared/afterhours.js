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
    const topic = v.cycles>1 ? `Topic ${v.cycle+1}/${v.cycles} · ` : '';
    if (v.phase === 'write' || (v.cycles>1 && v.result?.empty)) return topic+'Confessions';
    const name = v.phase==='guess' || v.result?.truth!==undefined ? 'Story' : 'Round';
    return `${topic}${name} ${v.index + 1}/${v.size}`;
  }
  function prompt(v) {
    if (v.phase === 'write') return /[?!.]$/.test(v.prompt) ? esc(v.prompt) : `Tell us about ${esc(v.prompt)}.`;
    return v.phase === 'guess' || v.result?.truth !== undefined ? `“${esc(v.prompt)}”` : esc(v.prompt);
  }
  function reveal(id, v, c) {
    const r = v.result;
    const name = pid => esc(c.players.find(p => p.id === pid)?.name || 'Former player');
    if (r.empty) return id === 'bluff' ? 'We need at least two stories. Secrets safe.' : 'Fewer than three votes. Lips sealed.';
    const receipt = text=>`<div class="private-recap">${text}</div>`;
    if (id === 'bluff') {
      const feedback = v.myStory ? receipt(`You fooled ${r.fooled} of ${r.count} people.`)
        : v.correct===undefined ? '' : receipt(`${v.correct?'You called it!':'They got you.'} · ${v.hits}/${v.tries} correct so far`);
      return `${r.truth ? 'True story' : 'Total bluff'}<br><small>${r.count ? r.fooled+' of '+r.count+' fooled' : 'No guesses this time.'}</small>${feedback}`;
    }
    const names = r.winners.map(name).join(' & ');
    if (id === 'room') {
      const delta = Math.abs(v.guess-r.percent);
      const detail = v.guess===undefined ? '' : receipt(`Your guess was ${v.guess}% · ${delta ? delta+' point'+(delta===1?'':'s')+' off' : 'Spot on!'}`);
      return `<div class="poll-split"><span>Yes ${r.percent}%</span><span>No ${100-r.percent}%</span></div>
        <div class="poll-meter"><i style="width:${r.percent}%"></i>${v.guess!==undefined?`<b style="left:${v.guess}%"></b>`:''}</div>
        <small>${names} · +100 ${r.distance ? '(' + r.distance + ' away)' : '(spot on)'}</small>${detail}`;
    }
    if (!names) return 'Everyone picked someone different.';
    const portraits = r.winners.map(pid=>c.players.find(p=>p.id===pid)).filter(Boolean)
      .map(p=>av(p.avatar,'clamp(50px,8vh,110px)','happy')).join('');
    const feedback = v.correct===undefined ? '' : receipt(`${v.correct?'You matched the room!':'You went your own way.'} · ${v.hits}/${v.tries} matches`);
    return `<div class="roast-winners">${portraits}</div>${names}<br><small>${r.high} votes${r.winners.length > 1 ? ' each' : ''}</small>${feedback}`;
  }
  function host(id, v, c) {
    const game = c.st.games.find(g => g.id === id);
    return `<section class="broadcast" data-k="${id}-${v.turn}">
      <div class="broadcast-head">${JJ.cover(id)}<strong>${esc(game.name)}</strong><span>${round(v)}</span>${timer(v.endsAt,v.total)}</div>
      <div class="onair${v.prompt.length>85?' long-copy':''}"><h2 data-emoji>${prompt(v)}</h2>
      ${v.result ? `<div class="outcome">${reveal(id,v,c)}</div>`
        : `<p>${v.phase === 'write' ? 'Your phone will tell you whether to lie. Leave names out.' : instructions[id]}</p>
        <div class="sealed-count" aria-live="polite"><span aria-hidden="true">${Array.from({length:v.eligible},(_,i)=>`<i class="${i<v.responded?'sealed':''}"></i>`).join('')}</span>${v.responded} / ${v.eligible} responded</div>`}
      </div></section>`;
  }
  function phone(id, v, c) {
    const data = args => esc(JSON.stringify({ type:'vote', turn:v.turn, ...args }));
    const pass = `<button class="skip" data-send='${data({type:'pass'})}'>Pass privately</button>`;
    let content;
    if (v.result) content = `<div class="outcome">${reveal(id,v,c)}</div>`;
    else if (v.spectator) content = 'You’re watching this one. Join the next game.';
    else if (v.author) content = 'That’s your story. Keep a straight face.';
    else if (v.locked) content = '<div class="private-recap">All set. Watch the big screen.</div>';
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
