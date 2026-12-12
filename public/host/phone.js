(() => {
  JJ.hostPhone=({H,send,practice,scenes,render,deck})=>{
    const local=location.protocol==='https:' || ['localhost','127.0.0.1','[::1]'].includes(location.hostname);
    const button=document.createElement('button'),dialog=document.createElement('dialog');
    button.className='phone-link';button.hidden=true;
    button.textContent='Phone remote';
    dialog.className='music-panel pair-phone';
    dialog.setAttribute('aria-label','Phone remote');
    document.body.append(button,dialog);
    let paired=false,bridge,previous='',timeout,playInvite=0;
    const transmit=m=>bridge?bridge.send(m):send(m);
    function open(){
      if(!local||!H.st)return;
      dialog.innerHTML='<header><h2>Phone remote</h2><button class="util" data-close aria-label="Close">×</button></header><div class="pair-body"></div>';
      dialog.showModal();
      const box=dialog.querySelector('.pair-body');
      if(paired){
        box.innerHTML='<p>Your phone is paired. This screen will keep playing music and showing games.</p><button class="btn ghosty" data-unpair>Disconnect phone</button>';
        return;
      }
      box.textContent='Getting a pairing code…';
      transmit({t:'pairPhone'});
      clearTimeout(timeout);
      timeout=setTimeout(()=>{box.innerHTML='<p>Could not connect to the remote. Check your Wi-Fi and try again.</p><button class="btn gold" data-retry>Retry</button>';},4500);
    }
    button.onclick=open;
    dialog.onclick=e=>{
      if(e.target.closest('[data-unpair]'))transmit({t:'unpairPhone'});
      if(e.target.closest('[data-retry]')){dialog.close();open();return;}
      if(e.target===dialog||e.target.closest('[data-close],[data-unpair]'))dialog.close();
    };
    dialog.onclose=()=>{clearTimeout(timeout);if(!paired && !dialog.open){playInvite=0;transmit({t:'cancelPhone'});}};
    // Antler Up renders the deck grid directly on the TV instead of using
    // the dock. Give the phone the same options, never the secret word.
    function controlsFor(s){
      const v=s.view;
      if(s.gameId==='antler' && v?.phase==='deck')
        return (v.decks||[]).map(d=>({label:d.name,send:{type:'deck',id:d.id}}));
      return v?.controls||[];
    }
    function sync(){
      const s=H.st;
      button.hidden=!local||!s;
      if(!local||!s||!H.info)return;
      if(!H.info.remote && !bridge){
        bridge=JJ.connect('?role=display',{message,open(){if(dialog.open&&!paired)transmit({t:'pairPhone'});},
          close(){setPaired(false);}},location.hostname+':'+(Number(location.port)+1));
      }
      if(!paired)return;
      const {room,scene,mode,gameId,games,players,playback,songs,view,toast}=s;
      const data={room,scene,mode,gameId,games,players,gifts:s.gifts,narratorId:view?.narratorId,playback:{...playback,expanded:deck?.expanded},songs,toast,playInvite,muted:JJ.sound.muted,bots:practice.count,
        qr:!document.body.classList.contains('display-only'),selected:games[H.sel]?.id,
        phase:view?.phase,controls:controlsFor(s)};
      const key=JSON.stringify(data);
      if(key!==previous){previous=key;transmit({t:'phoneState',data});}
    }
    function setPaired(value){
      paired=value;previous='';if(!value)playInvite=0;
      button.textContent=paired?'Phone paired':'Phone remote';
      document.body.classList.toggle('phone-paired',paired);
      if(dialog.open)dialog.close();
    }
    function message(m){
      if(!H.st)return;
      if(m.t==='phoneCode' && dialog.open){
        clearTimeout(timeout);
        const box=dialog.querySelector('.pair-body');
        box.innerHTML='<p>Scan to control this screen and play on your phone. Your cards stay private.</p><div class="pair-qr"></div><small>Or open '+JJ.esc(m.url)+' and enter</small><strong>'+JJ.esc(m.code)+'</strong><small>One phone · Code expires in 2 minutes</small>';
        box.querySelector('.pair-qr').innerHTML=m.qr;
        timeout=setTimeout(()=>{box.innerHTML='<button class="btn gold" data-retry>Get a new code</button>';},120000);
      }
      if(m.t==='phoneStatus'){setPaired(m.paired);sync();}
      if(m.t==='phoneAction' && paired)act(m.action);
    }
    function act(a){
      const s=H.st;
      if(!s || !a)return;
      const idle=s.mode!=='game';
      switch(a.t){
        case 'scene':
          if(idle && JJ.scenes.some(x=>x.id===a.id)){
            if(s.mode!=='lobby')send({t:'lobby'});
            send({t:'scene',id:a.id});
          }break;
        case 'qr': if(s.mode==='lobby'&&s.scene!=='gifts')scenes.toggle();break;
        case 'gift': if(s.mode==='lobby'&&s.scene==='gifts')send(a);break;
        case 'mute': JJ.sound.setMuted(!JJ.sound.muted);render();break;
        case 'bots': if(idle && Number.isInteger(a.count) && a.count>0 && a.count<=16)practice.add(a.count);break;
        case 'clearBots': if(idle)practice.clear();break;
        case 'kick': if(idle && s.players.some(p=>p.id===a.id))send({t:'kick',id:a.id});break;
        case 'pick': {
          const i=s.games.findIndex(g=>g.id===a.game);
          if(!idle||i<0)break;
          H.sel=i;
          if(s.mode!=='picking')send({t:'picking',on:true});
          else render();
          break;
        }
        case 'start': if(idle&&s.games.some(g=>g.id===a.game))send({t:'start',game:a.game});break;
        case 'control': {
          const c=Number.isInteger(a.index) && controlsFor(s)[a.index];
          if(!idle && a.game===s.gameId && a.phase===s.view?.phase && c && c.label===a.label)send({t:'hostInput',...c.send});
          break;
        }
        case 'say': if(s.gameId==='mafia'&&typeof a.text==='string')send({t:'hostInput',type:'say',text:a.text.slice(0,200)});break;
        case 'scores': if(idle&&s.mode!=='scores')send({t:'scores'});break;
        case 'end': if(!idle && a.game===s.gameId)send({t:'end'});break;
        case 'lobby': if(idle)send({t:'lobby'});break;
        case 'resetScores': if(s.mode==='scores')send({t:'resetScores'});break;
        case 'songSize':
          if (s.playback?.id && a.id===s.playback.id && typeof a.expanded==='boolean') deck?.expand(a.expanded);
          break;
        case 'transport': case 'songDecision': case 'hostTrack': send(a);break;
      }
      sync();
    }
    return {local,open,sync,message,play(){
      playInvite=Date.now();
      if(paired)sync();else open();
    },close(){
      button.hidden=true;
      setPaired(false);
      bridge?.stop();bridge=null;
    }};
  };
})();
