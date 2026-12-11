(() => {
  const {esc}=JJ;
  const validVideo=id=>typeof id==='string' && /^[a-zA-Z0-9_-]{11}$/.test(id);
  function videoFromLink(text) {
    try {
      const u=new URL(text);
      if(u.protocol!=='https:' || u.username || u.password || u.port)return;
      const id=u.hostname==='youtu.be' ? u.pathname.slice(1) :
        ['music.youtube.com','youtube.com','m.youtube.com','www.youtube.com'].includes(u.hostname)
        && u.pathname==='/watch' && u.searchParams.get('v');
      if(validVideo(id))return id;
    } catch {}
  }

  // Search privately from either device using the existing music catalogue
  // endpoint. No player seat is created. Playback always goes through the host.
  function queryRoom(room,message,done){
    const ws=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host+'/ws');
    const timer=setTimeout(()=>finish({error:'No reply. Check Wi-Fi or try a YouTube link.'}),11500);
    function stop(){
      clearTimeout(timer);
      ws.onclose=ws.onmessage=null;
      ws.close();
    }
    function finish(result){stop();done(result);}
    ws.onclose=()=>finish({error:'Disconnected. Try again.'});
    ws.onmessage=e=>{
      const m=JSON.parse(e.data);
      if(m.t==='hello')ws.send(JSON.stringify({...message,room:room||m.room}));
      if(m.t==='musicResults' || m.t==='songResult')finish(m);
    };
    return stop;
  }

  JJ.songPicker=(container,send)=>{
    container.innerHTML=`<form class="track-search">
      <label for="track-query">Pick a song</label>
      <div><input id="track-query" type="search" class="field" maxlength="500" required
        placeholder="Song, artist or YouTube link" enterkeyhint="search" autocomplete="off">
        <button class="btn gold">Search</button></div>
      </form><output role="status" aria-live="polite"></output><div class="track-results"></div>`;
    const form=container.querySelector('form'),input=form.querySelector('input');
    const results=container.querySelector('.track-results'),note=container.querySelector('output');
    let room,songs=[],playback,choices=[],pending,timeout,cancel;
    function status(text){note.textContent=text;}
    function render(){
      results.innerHTML=choices.map(({title,video},i)=>{
        const known=songs.find(s=>s.video===video && s.approved);
        const playing=known && known.id===playback.id;
        const busy=pending?'disabled':'';
        return `<article>
          <div><strong>${esc(title)}</strong></div>
          <button type="button" class="btn gold" data-play="now" data-i="${i}" ${busy|| (playing?'disabled':'')}>${playing?'On player':'Play now'}</button>
          ${playing?'':`<button type="button" class="btn ghosty" data-play="queue" data-i="${i}" ${busy|| (known?'disabled':'')}>${known?'Queued':'Add to queue'}</button>`}
        </article>`;
      }).join('');
    }
    function clear(){
      cancel?.();cancel=null;
      choices=[];results.replaceChildren();status('');
    }
    function finish(text,success=false){
      clearTimeout(timeout);
      pending=null;
      form.querySelector('button').disabled=input.disabled=false;
      if(success){clear();input.value='';}else render();
      status(text);
    }
    input.oninput=()=>{
      clear();
      const video=videoFromLink(input.value.trim());
      if(video){choices=[{video,title:'YouTube · '+video}];render();}
    };
    form.onsubmit=e=>{
      e.preventDefault();
      if(pending)return;
      const query=input.value.trim();
      input.oninput();
      if(choices.length)return;
      if(/https?:\/\//i.test(query))return status('Use a YouTube or YouTube Music song link.');
      if(query.length<2 || query.length>120)return status('Enter a song or artist using 2–120 characters.');
      status('Searching YouTube Music…');
      cancel=queryRoom(room,{t:'musicSearch',request:1,query},m=>{
        cancel=null;
        choices=(m.results||[]).filter(r=>validVideo(r.video));
        status(m.error || (choices.length?'':'No recordings found. Try a YouTube link.'));
        render();
      });
    };

    // Parties started before direct selection was installed already support
    // requests and authenticated approval. Keep the running room intact.
    function legacyStep(){
      const p=pending;
      const song=songs.find(s=>s.video===p.video);
      if(!song || p.waiting)return;
      if(!song.approved && !p.approving){
        p.approving=true;
        send({t:'songDecision',id:song.id,action:'approve'});
      }else if(song.approved && p.action==='now' && playback.id!==song.id && !p.skipping){
        const next=songs.find(s=>s.approved && s.id!==playback.id);
        if(next!==song || playback.id!==p.current)
          return finish('Added to the queue. This running room already has another song up next.',true);
        p.skipping=true;
        send({t:'transport',action:'skip',id:playback.id});
      }
    }
    function sync(){
      if(!pending)return;
      const song=songs.find(s=>s.video===pending.video && s.approved);
      if(song && playback.id===song.id)return finish('Sent to the player.',true);
      if(song && pending.action==='queue')return finish('Added to the queue.',true);
      if(!playback.direct)legacyStep();
    }
    results.onclick=e=>{
      const b=e.target.closest('[data-play]');
      if(!b || pending || !playback)return;
      const track=choices[Number(b.dataset.i)];
      if(!track)return;
      const {title,video}=track,action=b.dataset.play;
      const link='https://music.youtube.com/watch?v='+video;
      if(!playback.direct && action==='now'){
        const next=songs.find(s=>s.approved && s.id!==playback.id);
        if(next && next.video!==video)
          return status('Another track is up next in this older room. Use Add to queue or restart after the party for instant switching.');
      }
      pending={video,action,current:playback.id};
      status('Sending to the player…');
      form.querySelector('button').disabled=input.disabled=true;
      render();
      timeout=setTimeout(()=>{cancel?.();finish('No confirmation. Check the queue and try again.');},13500);
      if(playback.direct)return send({t:'hostTrack',action,title,link});
      if(songs.some(s=>s.video===video))return sync();
      pending.waiting=true;
      cancel=queryRoom(room,{t:'song',title,link},m=>{
        cancel=null;
        if(m.error)return finish(m.error);
        pending.waiting=false;sync();
      });
    };
    let lastError;
    return (items,state,toast,code)=>{
      room=code;
      songs=items||[];playback=state;
      if(!items || !state){clear();finish('');return;}
      if(toast?.source==='hostTrack' && toast.id!==lastError){
        lastError=toast.id;
        if(pending)return finish(toast.text);
      }
      sync();
      if(choices.length)render();
    };
  };
})();
