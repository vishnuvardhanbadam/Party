(() => {
  const {esc,av,icon}=JJ;
  JJ.standings=st=>{
    const sorted=[...st.players].sort((a,b)=>b.score-a.score);
    const rank=p=>sorted.findIndex(q=>q.score===p.score)+1;
    const hasScore=sorted.some(p=>p.score!==0);
    const me=st.me;
    const top=hasScore?sorted.slice(0,3):[];
    const subtitle=!sorted.length?'Join the party to get on the board':!hasScore?'First game starts the race':me?'You’re #'+rank(me)+' · '+me.score+' pts':sorted.filter(p=>rank(p)===1).length>1?'Tied for first place':sorted[0].name+' leads the party';
    return `<div class="standings">
      <div class="g-label">${icon('trophy')} Sush’s Christmas Party</div>
      <h1>Leaderboard</h1><p>${esc(subtitle)}</p>
      ${top.length?`<div class="podium">${top.map(p=>`<div data-k="podium-${p.id}" class="place place-${rank(p)}">
      ${av(p.avatar,'clamp(56px,min(10vw,12vh),144px)','happy')}
      <div><small>#${rank(p)}</small><strong>${esc(p.name)}</strong><b>${p.score} pts</b></div></div>`).join('')}</div>`:''}
      <div class="placements">${sorted.slice(top.length).map(p=>`<div data-k="place-${p.id}" class="${p.id===me?.id?'personal':''}"><span>${hasScore?'#'+rank(p):'–'}</span>
        ${av(p.avatar,40)}<strong>${esc(p.name)}</strong><b>${p.score} pts</b></div>`).join('')}</div></div>`;
  };
})();
