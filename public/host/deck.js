(() => {
  let loading;
  function youtube(){
    if(window.YT?.Player) return Promise.resolve(window.YT);
    if(!loading) loading=new Promise((resolve,reject)=>{
      const tag=document.createElement('script');
      const timeout=setTimeout(fail,14000);
      function fail(){clearTimeout(timeout);tag.remove();loading=null;reject(new Error('Player unavailable'));}
      window.onYouTubeIframeAPIReady=()=>{clearTimeout(timeout);resolve(window.YT);};
      tag.src='https://www.youtube.com/iframe_api';
      tag.onerror=fail;
      document.head.append(tag);
    });
    return loading;
  }
  JJ.createDeck=(send,onResize=()=>{})=>{
    const section=document.createElement('section');
    section.className='party-player';
    section.hidden=true;
    section.innerHTML=`<header><strong></strong>
      <button type="button" hidden></button>
      <button type="button" data-stop hidden>Stop test</button>
      <button type="button" data-move title="Move player to the other side" aria-label="Move player to the other side">⇆</button>
      <button type="button" data-expand>Fullscreen</button>
    </header><div class="video-slot"></div>`;
    (document.querySelector('#speaker-page')||document.body).append(section);
    const label=section.querySelector('strong'), button=section.querySelector('button'),slot=section.querySelector('.video-slot');
    section.querySelector('[data-move]').onclick=()=>section.classList.toggle('player-left');
    let state, player, ready=false, serial=0, timer,checkTimer;
    // Resize the existing iframe so playback and the current timestamp survive.
    const expand=section.querySelector('[data-expand]');
    let native=false;
    update.expanded=false;
    update.expand=(on,localClick=false)=>{
      if (on===update.expanded || (on && !state?.song)) return;
      update.expanded=on;
      section.classList.toggle('song-expanded',on);
      expand.textContent=on?'Back to party':'Fullscreen';
      if (on && localClick && document.fullscreenEnabled && !document.fullscreenElement) {
        // The window-filling layout remains available if fullscreen is denied.
        section.requestFullscreen().catch(()=>{});
      } else if (!on && document.fullscreenElement===section) {
        document.exitFullscreen().catch(()=>{});
      }
      onResize();
    };
    expand.onclick=()=>update.expand(!update.expanded,true);
    document.addEventListener('fullscreenchange',()=>{
      if (document.fullscreenElement===section) {
        native=true;
        if (!update.expanded) document.exitFullscreen().catch(()=>{});
      } else if (native && !section.contains(document.fullscreenElement)) {
        native=false;
        update.expand(false);
      }
    });
    document.addEventListener('keydown',e=>{
      if (!update.expanded || e.key!=='Escape' || document.querySelector('dialog[open]')) return;
      e.preventDefault();
      update.expand(false);
    });
    const stop=section.querySelector('[data-stop]');
    stop.onclick=()=>{if(state?.test)update(null);};
    function report(event){
      if(!state?.song) return;
      clearTimeout(timer);
      button.hidden=!['blocked','offline'].includes(event);
      button.textContent=event==='offline'?'Retry player':'Start audio';
      label.textContent=event==='offline'?'Check internet or YouTube access':state.song.match||state.song.title;
      if(state.test){
        if(event==='playing' && !checkTimer)checkTimer=setTimeout(()=>update(null),10000);
        if(event==='unavailable'){label.textContent='Test track unavailable';button.hidden=false;button.textContent='Retry';}
        if(event==='ended')update(null);
        return;
      }
      send({t:'deckReport',event,id:state.song.id,command:state.command});
    }
    function start(){
      if(!ready) return;
      button.hidden=true;
      clearTimeout(timer);
      if(state.paused){player.pauseVideo();report('paused');return;}
      timer=setTimeout(()=>report('blocked'),9000);
      player.playVideo();
    }
    button.onclick=()=>{
      if(!ready) return load();
      state.paused=false;
      player.unMute();
      start();
    };
    async function load(){
      const generation=++serial;
      clearTimeout(checkTimer);checkTimer=null;
      stop.hidden=!state?.test;
      clearTimeout(timer);
      ready=false;
      player?.destroy();
      player=null;
      slot.replaceChildren();
      section.hidden=!state?.song;
      if(section.hidden) return update.expand(false);
      label.textContent=state.song.match||state.song.title;
      button.hidden=true;
      const valid=fn=>e=>{if(serial===generation)fn(e);};
      try {
        const YT=await youtube();
        if(serial!==generation)return;
        const el=document.createElement('div');
        slot.append(el);
        timer=setTimeout(()=>report('offline'),14000);
        player=new YT.Player(el,{
          width:'100%',height:'100%',videoId:state.song.video,
          playerVars:{origin:location.origin,playsinline:1,controls:1,rel:0},
          events:{
            onReady:valid(()=>{ready=true;player.setVolume(state.volume);start();}),
            onAutoplayBlocked:valid(()=>report('blocked')),
            onStateChange:valid(e=>{
              if(!ready)return;
              if(e.data===0)report('ended');
              if(e.data===1)report('playing');
              if(e.data===2)report('paused');
              if(e.data===3){report('loading');timer=setTimeout(()=>{ready=false;report('offline');},25000);}
            }),
            onError:valid(e=>{ready=false;report([2,100,101,150].includes(e.data)?'unavailable':'offline');})
          }
        });
      }catch{if(serial===generation)report('offline');}
    }
    function update(m){
      const old=state;
      state=m;
      if(!m?.song||m.song.id!==old?.song?.id||m.song.video!==old.song.video) return load();
      if(ready) {
        player.setVolume(m.volume);
        if(m.command!==old.command) start();
      }
    }
    update.test=volume=>{
      if(state?.song && !state.test)return;
      return update({test:true,volume,paused:false,song:{id:'test',title:'Sound check · Last Christmas',video:'GJvGf_ifiKw'}});
    };
    return update;
  };
  const page=document.querySelector('#speaker-page');
  if(page){
    const info=page.querySelector('p');
    if(!['localhost','127.0.0.1','[::1]'].includes(location.hostname)){
      info.textContent='Open this page at localhost on the party computer.';
      return;
    }
    const deck=JJ.createDeck(m=>api.send(m));
    const api=JJ.connect('?role=speaker',{message(m){if(m.t==='deck')deck(m);},close(){deck(null);}});
    fetch('/api/info').then(r=>r.json()).then(i=>{
      info.textContent='Control songs from your phone at http://'+i.shortUrl+'/host';
    });
  }
})();
