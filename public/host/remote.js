(() => {
  const root=document.querySelector('#remote'),{esc,icon,morph}=JJ;
  const key='jj-remote';
  let code=location.hash.slice(1),api,state,tab='party',paired=false,notice='',noticeTimeout;
  if(code)history.replaceState(null,'',location.pathname);
  function send(action){
    if(!paired||!api?.open)return;
    if(action.t==='logout')return api.send({t:'unpair'});
    api.send({t:'phoneAction',action});
  }
  const music=JJ.hostMusic(send);
  const seat=JJ.hostSeat({
    render,
    openGames(){tab='games';render();document.body.scrollTop=0;},
    advance(){doControl(0);}
  });
  function doControl(index){
    const c=state?.controls[index];
    if(c)send({t:'control',index:Number(index),label:c.label,game:state.gameId,phase:state.phase});
  }
  function login(error=''){
    seat.close();
    state=null;paired=false;music(null);
    root.innerHTML=`<section class="login">
      <img src="/assets/christmas-party.webp" alt="Christmas Party">
      <div class="eyebrow">Sush’s Christmas Party</div>
      <h1>Phone remote</h1>
      <p>On your Mac, open the host screen and tap <b>Phone remote</b>. Enter the six digits shown there.</p>
      <form id="pair"><input class="field" name="pin" type="text" inputmode="numeric" pattern="[0-9]{6}" maxlength="6" placeholder="000000" autocomplete="one-time-code" required aria-label="Pairing code">
      <button class="btn gold">Connect to screen</button></form><output role="alert">${esc(error)}</output>
      <a href="/">Join as a player</a></section>`;
  }
  function hint(text){
    notice=text;clearTimeout(noticeTimeout);render();
    noticeTimeout=setTimeout(()=>{notice='';render();},3200);
  }
  function action(t,label,data='',primary=false,disabled=false){
    return `<button class="btn ${primary?'gold':'ghosty'}" data-do="${t}" ${data} ${disabled?'disabled':''}>${label}</button>`;
  }
  const connected=()=>state.players.filter(p=>p.connected);
  function party(){
    const s=state;
    const showGift=s.mode==='lobby' && s.scene==='gifts';
    return `${showGift?`<section class="announce" data-k="announce">
        <h2>Who stole a gift?</h2>
        <form id="steal"><input class="field" name="guest" placeholder="Enter a name" aria-label="Guest name" maxlength="28" autocomplete="off" required><button class="btn gold">Announce</button></form>
        <div class="chips">${connected().map(p=>action('steal',esc(p.name),`data-name="${esc(p.name)}"`)).join('')}</div>
      </section>`:''}
      <div class="section-label"><h2>Scenes</h2>${s.mode==='lobby'&&!showGift?action('qr',s.qr?'Hide QR':'Show QR'):''}</div>
      <div class="landscapes">${JJ.scenes.map(scene=>`<button data-do="scene" data-id="${scene.id}" aria-pressed="${s.mode==='lobby'&&s.scene===scene.id}">
        <img src="/assets/${scene.art}.webp" alt=""><span>${esc(scene.name)}</span></button>`).join('')}</div>
      <div class="row-actions">${s.mode==='scores'?action('lobby','Back to party'):action('scores',icon('trophy')+' Leaderboard')}${action('mute',s.muted?'Unmute effects':'Mute effects')}</div>
      ${s.mode==='scores'?action('resetScores','Reset scores'):''}`;
  }
  function games(){
    const ready=connected().length;
    return `<div class="section-label"><h2>Games</h2>${state.mode==='picking'?action('lobby','Back to party'):''}</div>
      <p>Preview a game on the big screen, then start it here.</p>
      <div class="stack">${state.games.map(g=>{
        const selected=state.mode==='picking' && state.selected===g.id;
        const missing=g.min-ready;
        const id='data-game="'+esc(g.id)+'"';
        return `<article class="game" data-k="${esc(g.id)}">
          <button class="game-pick" data-do="pick" ${id} aria-pressed="${selected}">${JJ.cover(g.id)}
          <span><b>${esc(g.name)}</b><small>${g.min}–${g.max} players</small></span>${icon('arrow')}</button>
          ${selected?`<p>${esc(g.desc)}</p>${missing>0?action('bots','Add '+missing+' bot'+(missing===1?'':'s'),'data-count="'+missing+'"',true,state.players.length+missing>16):action('start',ready>g.max?'Too many players':'Start game',id,true,ready>g.max)}`:''}</article>`;
      }).join('')}</div>`;
  }
  function live(){
    const s=state;
    return `<div class="section-label"><h2>Game controls</h2></div>
      <div class="stack">${s.controls.map((c,i)=>action('control',esc(c.label),'data-index="'+i+'"',c.big)).join('')}
      ${s.gameId==='mafia'?`<form id="say"><input class="field" aria-label="Announcement" name="message" maxlength="200" placeholder="Announcement" required><button class="btn gold">Say it</button></form>`:''}
      ${action('mute',s.muted?'Unmute effects':'Mute effects')}${action('end','End game & show scores')}</div>`;
  }
  function players(){
    const s=state;
    return `<div class="section-label"><h2>Guests · ${connected().length}</h2>${s.mode!=='game'?action('bots','+ Add bot','data-count="1"',true,s.players.length>=16):''}</div>
      <div class="stack">${s.players.map(p=>`<article class="person">${JJ.av(p.avatar,45)}<span><b>${esc(p.name)}</b><small>${p.score} pts${p.connected?'':' · Offline'}</small></span>
        ${s.mode!=='game'?action('kick','Remove','data-id="'+esc(p.id)+'"'):''}</article>`).join('')||'<p>Guests will appear here as they join.</p>'}
      ${s.bots && s.mode!=='game'?action('clearBots','Clear bots'):''}</div>`;
  }
  function render(){
    const s=state;if(!s)return;
    seat.update(s);
    const active=s.mode==='game';
    const view=active && tab!=='players'?'live':tab;
    const title=({picking:'Game library',game:s.games.find(g=>g.id===s.gameId)?.name,lobby:JJ.sceneFor(s.scene).name,scores:'Leaderboard'})[s.mode];
    const track=s.songs.find(x=>x.id===s.playback.id);
    morph(root,`<header class="remote-head"><div><small class="eyebrow">Sush’s Christmas Party</small><h1>Phone remote</h1></div>
      <button data-do="unpair" class="disconnect">Disconnect</button></header>
      <div class="on-screen" data-k="status"><div><span class="live-dot"></span>On screen · ${esc(s.room)}</div><strong>${esc(title)}${active&&s.phase?' · '+esc(s.phase):''}</strong>
        <small>${connected().length} connected${track?' &nbsp;·&nbsp; '+esc(s.playback.status)+' · '+esc(track.match||track.title):''}</small>
        ${seat.button(s)}</div>
      <nav>${[['party',active?'Controls':'Party'],...active?[]:[['games','Games']],['players','Guests']].map(([id,name])=>`<button data-do="tab" data-id="${id}" aria-pressed="${tab===id}">${name}</button>`).join('')}</nav>
      <output role="status">${esc(notice||s.toast?.text)}</output>
      <section data-k="${view}">${view==='live'?live():view==='games'?games():view==='players'?players():party()}</section>`);
  }
  root.addEventListener('submit',e=>{
    e.preventDefault();
    const f=e.target;
    if(f.id==='pair')return api.send({t:'pair',code:f.elements.pin.value.trim()});
    if(f.id==='steal' && f.elements.guest.value.trim()){
      const name=f.elements.guest.value.trim();f.reset();send({t:'steal',name});hint(name+' · Steal announced');
    }
    if(f.id==='say'){send({t:'say',text:f.elements.message.value});f.reset();}
  });
  root.addEventListener('click',e=>{
    const b=e.target.closest('[data-do]');
    if(!b||!state)return;
    const {do:t,id,game,index,count,name}=b.dataset;
    if(t==='tab'){tab=id;render();return;}
    if(t==='unpair'){api.send({t:'unpair'});return;}
    if(t==='control')return doControl(index);
    if(t==='seat')return seat.show();
    const caution={kick:'Remove this guest?',clearBots:'Remove all bots?',end:'End this game and show scores?',resetScores:'Reset all scores?'};
    if(caution[t]&&!confirm(caution[t]))return;
    if(t==='steal'){send({t,name});hint(name+' · Steal announced');return;}
    if(t==='bots')return send({t,count:Number(count)});
    if(t==='lobby')tab='party';
    send({t,id,game:t==='end'?state.gameId:game});
  });
  function message(m){
    if(m.t==='prompt'){
      if(!m.error && code){api.send({t:'pair',code});code='';return;}
      const token=sessionStorage.getItem(key);
      if(!m.error && token){api.send({t:'pair',token});return;}
      sessionStorage.removeItem(key);login(m.error);return;
    }
    if(m.t==='paired'){sessionStorage.setItem(key,m.token);paired=true;return;}
    if(m.t==='unpaired'){sessionStorage.removeItem(key);login('Phone disconnected.');return;}
    if(!paired||m.t!=='phoneState')return;
    if(m.data.mode==='game' && state?.mode!=='game'||m.data.mode==='scores'&&state?.mode!=='scores')tab='party';
    state=m.data;
    music(state.songs,state.playback,state.toast);
    render();
  }
  fetch('/api/info').then(r=>r.json()).then(info=>{
    const host=info.remote?location.host:location.hostname+':'+(Number(location.port)+1);
    api=JJ.connect('?role=remote',{message,close(){paired=false;state=null;music(null);root.innerHTML='<p>Reconnecting to the party…</p>';}},host);
    JJ.loadManifest().then(render);
  }).catch(()=>{root.innerHTML='<p>Check that you’re on the same Wi-Fi as the Mac.</p><a href="/remote.html">Try again</a>';});
})();
