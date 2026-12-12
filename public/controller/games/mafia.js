(function () {
  const { esc, av, timer } = JJ;
  const P = (c, id) => JJ.player(c.players, id) || { name: '?', avatar: 'reindeer' };
  const grid = (c, ids, sel, kind, extra = '') =>
    `<div class="tgrid scroll">${ids.map((id) => { const p = P(c, id); return `<button class="tgt ${sel === id ? 'sel' : ''}" data-k="${id}" data-send='${esc(JSON.stringify({ type: kind, id }))}'>${av(p.avatar, 46, 'still')}<span class="tn">${esc(p.name)}</span></button>`; }).join('')}${extra}</div>`;
  const EMO = ['🎅', '🎁', '😱', '😂', '👻', '❄️', '👏', '🔥'];
  const ROLE = { grinch: ['😈', 'Grinch'], detective: ['🔍', 'Elf Detective'], nurse: ['💉', 'Nurse Reindeer'], villager: ['🎁', 'Villager'] };

  function narrator(v,c) {
    const name=id=>esc(P(c,id).name);
    const send=action=>esc(JSON.stringify({type:'narrate',step:v.step,action}));
    const titles={reveal:'Deal the roles',night_grinch:'Grinches',night_detective:'Elf Detective',night_nurse:'Nurse Reindeer',
      dawn:'Morning',discuss:'Town meeting',vote:'Secret ballot',result:'Verdict',end:'Final reveal'};
    const notes=[];
    const night=v.night;
    if (night) {
      for(const [id,target] of Object.entries(night.picks)) notes.push(`${name(id)} chose ${name(target)}`);
      if (night.investigation) notes.push(`Detective checked ${name(night.investigation)} · ${night.result?'Grinch':'Clear'}`);
      if (night.protected) notes.push(`Nurse protected ${name(night.protected)}${night.saved?' · Saved':''}`);
    }
    const waiting=v.waiting.map(name).join(', ');
    const noActor=v.phase.startsWith('night_') && !v.roster.some(p=>p.acting);
    return `<div class="screen storyteller" data-k="moderator-${v.step}">
      <header><span>Private · Narrator</span><b>${v.round?'Round '+v.round:'Setup'}</b></header>
      <div class="scroll story-body">
        <h2>${titles[v.phase]}</h2>
        <section class="story-cue"><small>Read aloud</small><p>${esc(v.cue)}</p>
          ${v.endsAt?timer(v.endsAt,v.total):''}
        </section>
        ${v.endsAt?`<div class="story-actions"><button data-send='${send('add')}'>+30s</button>${v.canPrompt?`<button data-send='${send('prompt')}'>New prompt</button>`:''}</div>`:''}
        <div class="story-private">
          <small>For your eyes only</small>
          ${noActor?'<p>This role is out. Pause briefly before continuing.</p>':''}
          ${notes.map(t=>`<p>${t}</p>`).join('')}
          ${v.roster.map(p=>`<div class="story-person ${p.alive?'':'out'}" data-k="${p.id}">
            ${av(P(c,p.id).avatar,32,'still')}<b>${name(p.id)}${!p.alive?' · Out':!p.connected?' · Offline':''}</b>
            <span>${ROLE[p.role][1]}${p.acting&&p.choice?' ✓':''}</span>
          </div>`).join('')}
        </div>
      </div>
      ${v.next?`<footer>
        <p aria-live="polite">${waiting?'Waiting for '+waiting: v.phase==='discuss'?'Start voting when the group is ready.':'Advance when you’re ready.'}</p>
        <button class="btn gold block" data-send='${send('next')}'>${esc(v.next)}${waiting?' anyway':''}</button>
      </footer>`:''}
    </div>`;
  }

  function ghost(v, c) {
    return `<div class="screen" data-k="ghost"><div class="center" style="display:flex;flex-direction:column;align-items:center;gap:6px;text-align:center">
      <div class="chip">👻 Ghost of Christmas Past</div>
      <div class="sub" style="font-size:.95rem">${esc(v.prompt || v.narration)}</div>${v.endsAt && (!v.narratorId || v.phase==='discuss') ? timer(v.endsAt, v.total) : ''}</div>
      <div class="scroll" style="flex:1"><div class="sub" style="margin-bottom:6px">Secret roles (shh, ghosts!):</div>
        ${Object.entries(v.roles || {}).map(([id, r]) => { const p = P(c, id); return `<div class="rank" data-k="${id}">${av(p.avatar, 34, 'still')}<span>${esc(p.name)}</span><span class="s">${ROLE[r][0]} ${ROLE[r][1]}</span></div>`; }).join('')}</div>
      <div class="emo" data-emoji>${EMO.map((e) => `<button data-send='${esc(JSON.stringify({ type: 'react', emoji: e }))}'>${e}</button>`).join('')}</div></div>`;
  }
  function sleeping(v, text = 'Close your eyes…') {
    return `<div class="screen center" data-k="sleep"><div class="sleep" style="padding:40px 24px;width:100%"><div style="font-size:4rem">😴</div><div class="big-title">${text}</div><div class="sub" style="margin-top:8px">${esc(v.narration)}</div></div></div>`;
  }

  CG.mafia = {
    dark: (v) => v.phase && v.phase.startsWith('night'),
    render(v, c) {
      if (v.narrator) return narrator(v,c);
      if (v.phase === 'wait') return `<div class="screen center"><div class="big-title">Game in progress</div><div class="sub">${esc(v.text)}</div></div>`;
      if (!v.alive && v.phase !== 'end') return ghost(v, c);
      const t = v.endsAt && (!v.narratorId || v.phase==='discuss') ? timer(v.endsAt, v.total) : '';
      switch (v.phase) {
        case 'reveal': {
          const r = v.roleInfo;
          return `<div class="screen center" data-k="reveal"><div class="rolecard pop"><div class="em" data-emoji>${r.emoji}</div><div class="sub">Your secret role</div><div class="big-title">${r.name}</div><p class="sub">${r.blurb}</p>
            ${v.mates && v.mates.length ? `<div class="sub">Fellow Grinches:</div><div class="row" style="justify-content:center">${v.mates.map((id) => `<span style="flex:none">${av(P(c, id).avatar, 50)}</span>`).join('')}</div>` : ''}</div>${t}<div class="sub">Don't show anyone your screen!</div></div>`;
        }
        case 'night_grinch':
          if (v.role === 'grinch') return `<div class="screen" data-k="np"><div class="big-title">😈 Pick a house to rob</div>${t}${grid(c, v.targets, v.choice, 'pick')}<div class="sub" style="text-align:center">${v.mates.map(id=>v.aliveIds.includes(id) ? esc(P(c,id).name)+' picked '+(v.mateChoices[id] ? esc(P(c,v.mateChoices[id]).name) : '…') : '').filter(Boolean).join(' · ') || 'Choose wisely…'}</div></div>`;
          return sleeping(v);
        case 'night_detective':
          if (v.role === 'detective') return `<div class="screen" data-k="np"><div class="big-title">🔍 Investigate</div>${t}${v.choice ? `<div class="rolecard pop" style="text-align:center">${av(P(c, v.choice).avatar, 80)}<div class="big-title">${esc(P(c, v.choice).name)}</div><div class="big-title" style="color:${v.result ? '#ff7a8a' : '#7be0a8'}">${v.result ? '😈 IS a Grinch!' : '😇 Not a Grinch'}</div></div>` : grid(c, v.targets, v.choice, 'pick')}</div>`;
          return sleeping(v);
        case 'night_nurse':
          if (v.role === 'nurse') return `<div class="screen" data-k="np"><div class="big-title">💉 Who to protect?</div>${t}${grid(c, v.targets, v.choice, 'pick')}</div>`;
          return sleeping(v);
        case 'dawn': {
          const mine = v.dawn && v.dawn.victim === c.me.id;
          return `<div class="screen center" data-k="dawn"><div style="font-size:4rem">🌅</div><div class="big-title">${v.dawn && v.dawn.victim ? (mine ? 'Your presents were stolen!' : 'Someone was robbed!') : 'Everyone is safe!'}</div><div class="sub">${esc(v.narration)}</div>${mine ? '<div class="chip">You are now a ghost 👻</div>' : ''}</div>`;
        }
        case 'discuss':
          return `<div class="screen center scroll" data-k="discuss"><div class="active-kicker">Town meeting · Day ${v.round}</div>${t}<div class="town-prompt">${esc(v.prompt)}</div>
            ${v.notes?.length ? `<details class="case-notes"><summary>Private investigation notes</summary>${v.notes.map(n=>`<p>Night ${n.round} · ${esc(P(c,n.id).name)} · ${n.grinch?'Grinch':'Clear'}</p>`).join('')}</details>` : ''}<div class="row" style="flex:none;flex-wrap:wrap;justify-content:center">${v.aliveIds.map((id) => `<span style="flex:none" title="${esc(P(c, id).name)}">${av(P(c, id).avatar, 46)}</span>`).join('')}</div>
            <div class="chip">You are ${ROLE[v.role][0]} ${ROLE[v.role][1]}</div></div>`;
        case 'vote':
          return `<div class="screen" data-k="vote"><div class="big-title">${v.myVote?'Vote recorded':'Who’s the Grinch?'}</div>${t}${grid(c, v.targets, v.myVote, 'vote', `<button class="tgt ${v.myVote === 'skip' ? 'sel' : ''}" style="grid-column:1/-1;justify-content:center" data-send='${esc(JSON.stringify({ type: 'vote', id: 'skip' }))}'>🤷 Skip / Not sure</button>`).replace(/type&quot;:&quot;pick/g, 'type&quot;:&quot;vote')}</div>`;
        case 'result': {
          const r = v.result;
          return `<div class="screen center" data-k="result">${r.eliminated ? `${av(P(c, r.eliminated).avatar, 140, 'ghost')}<div class="big-title">${esc(P(c, r.eliminated).name)} was ${ROLE[r.role][1]}!</div><div style="font-size:3rem">${ROLE[r.role][0]}</div>` : '<div style="font-size:4rem">🤝</div><div class="big-title">No one was sent away</div>'}</div>`;
        }
        case 'end': {
          const won = (v.winner === 'grinch') === (v.role === 'grinch');
          return `<div class="screen center" data-k="end"><div style="font-size:4.5rem" class="pop">${won ? '🏆' : '🎄'}</div><div class="big-title">${won ? 'Your team won!' : 'Your team lost…'}</div><div class="sub">${v.winner === 'grinch' ? 'The Grinches stole Christmas!' : 'The village saved Christmas!'}</div>
          <div class="scroll" style="width:100%;max-height:40vh">${Object.entries(v.roles).map(([id, r]) => `<div class="rank" data-k="${id}">${av(P(c, id).avatar, 34, 'still')}<span>${esc(P(c, id).name)}</span><span class="s">${ROLE[r][0]} ${ROLE[r][1]}</span></div>`).join('')}</div></div>`;
        }
      }
      return '';
    },
    mount(root, v) { if (v.phase === 'end' && v.alive !== undefined && !CG.mafia._c) { CG.mafia._c = 1; JJ.haptic([60, 40, 60]); } if (v.phase !== 'end') CG.mafia._c = 0; },
  };
})();
