(() => {
  const {esc,morph}=JJ;
  const icon='<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-width="1.9" aria-hidden="true"><path d="M9 18V5l12-2v13M9 9l12-2"/><ellipse cx="6" cy="18" rx="3" ry="2.5"/><ellipse cx="18" cy="16" rx="3" ry="2.5"/></svg>';
  const button=document.createElement('button');
  button.className='song-button';
  button.setAttribute('aria-haspopup','dialog');
  const panel=document.createElement('dialog');
  panel.className='music-panel scroll';
  panel.setAttribute('aria-labelledby','music-heading');
  document.body.append(button,panel);
  const head=title=>`<header><h2 id="music-heading">${title}</h2><button class="util" data-close aria-label="Close">×</button></header>`;
  panel.addEventListener('click',e=>{if(e.target.closest('[data-close]')) panel.close();});
  button.hidden=true;

  JJ.requestMusic=(send,status)=>{
    button.hidden=false;
    button.title='Suggest a song';
    button.setAttribute('aria-label',button.title);
    button.innerHTML=icon+'<span>Suggest a song</span>';
    panel.innerHTML=head('Suggest a song')+`<form class="song-form">
      <output class="playing"></output><label class="song-room">Room code<input class="field" autocomplete="off" maxlength="8" name="code" autocapitalize="characters"></label>
      <label>Song and artist<input class="field" name="song" maxlength="120" placeholder="Last Christmas — Wham!"></label>
      <button type="button" class="btn ghosty" data-find>Find recording</button><div class="song-options"></div>
      <label>YouTube Music link <small>Optional</small><input class="field" name="link" maxlength="500" type="url" placeholder="https://music.youtube.com/watch?…" autocomplete="off"></label>
      <p>Send a title or a song link. The host chooses what plays. Game timers keep running.</p>
      <output aria-live="polite"></output><button class="btn gold" type="submit">Send request</button></form>`;
    const form=panel.querySelector('form');
    let timeout;
    button.onclick=()=>{
      const {joined,invited,room}=status();
      panel.querySelector('.song-room').hidden=joined || invited;
      form.elements.code.value=room;
      form.querySelector('output[aria-live]').value='';
      panel.showModal();
    };
    function result(error) {
      clearTimeout(timeout);
      form.querySelector('button[type=submit]').disabled=false;
      form.querySelector('output[aria-live]').value=error||'Sent to the host for approval.';
      if(!error) { form.elements.song.value='';form.elements.link.value=''; }
    }
    form.onsubmit=e=>{
      e.preventDefault();
      let title=form.elements.song.value.trim(),link=form.elements.link.value.trim();
      if (!link && /^https:\/\//i.test(title)) {link=title;title='';}
      if (!status().online) return result('Reconnecting. Please try again.');
      if (!title&&!link) return result('Enter a song or paste a link.');
      form.querySelector('button[type=submit]').disabled=true;
      form.querySelector('output[aria-live]').value='Sending…';
      timeout=setTimeout(()=>result('No response. Check the connection.'),6500);
      send({t:'song',title,link,room:form.elements.code.value});
    };
    const options=form.querySelector('.song-options'), find=form.querySelector('[data-find]');
    let seq=0,searchTimer;
    function clear(){
      seq++;
      clearTimeout(searchTimer);
      options.replaceChildren();
      find.disabled=false;
    }
    form.addEventListener('submit',clear);
    form.elements.song.oninput=()=>{clear();if(form.elements.link.dataset.auto){form.elements.link.value='';delete form.elements.link.dataset.auto;}};
    form.elements.link.oninput=()=>{clear();delete form.elements.link.dataset.auto;};
    find.onclick=()=>{
      clear();
      const query=form.elements.song.value.trim();
      if(query.length<2){options.textContent='Enter a song and artist first.';return;}
      options.textContent='Searching YouTube Music…';
      find.disabled=true;
      searchTimer=setTimeout(()=>{clear();options.textContent='Search unavailable. Try a link.';},11000);
      send({t:'musicSearch',query,request:seq,room:form.elements.code.value});
    };
    result.nowPlaying=title=>{form.querySelector('.playing').value=title?'Now playing · '+title:'';};
    result.results=m=>{
      if(m.request!==seq)return;
      clear();
      if(!m.results?.length){options.textContent=m.error||'No results. Send the title or paste a YouTube link.';return;}
      for(const song of m.results){
        const b=document.createElement('button');
        b.type='button';b.textContent=song.title;
        b.onclick=()=>{
          clear();
          form.elements.song.value=song.title;
          form.elements.link.value='https://music.youtube.com/watch?v='+song.video;
          form.elements.link.dataset.auto='1';
        };
        options.append(b);
      }
    };
    return result;
  };

  JJ.hostMusic=(send,handoff,soundCheck,expand)=>{
    let songs=[],history='',state;
    const local=!!handoff && (location.protocol==='https:' || ['localhost','127.0.0.1','[::1]'].includes(location.hostname));
    button.title='Songs';
    button.setAttribute('aria-label',button.title);
    panel.innerHTML=head('Songs')+`<section class="host-picker"></section><div id="requests"></div><output aria-live="polite"></output>
      <footer>${local?'<button class="btn ghosty" data-remote>Phone remote</button>':''}
      <button class="btn ghosty" data-signout>${handoff?'Sign out of hosting':'Disconnect phone'}</button></footer>`;
    const list=panel.querySelector('#requests'), output=panel.querySelector('output');
    const picker=JJ.songPicker(panel.querySelector('.host-picker'),send);
    button.onclick=()=>{output.value='';panel.showModal();};
    list.onchange=e=>{
      if(e.target.matches('[data-volume]'))send({t:'transport',action:'volume',value:Number(e.target.value)});
    };
    panel.addEventListener('click',e=>{
      if(e.target.closest('[data-signout]')){
        if(confirm(handoff?'Sign out and release host controls?':'Disconnect this phone?'))send({t:'logout'});
        return;
      }
      if(e.target.closest('[data-remote]')){panel.close();return handoff();}
      if(e.target.closest('[data-check]') && local && !state.id){
        panel.close();
        return soundCheck(state.volume);
      }
      if(e.target.closest('[data-size]') && state?.id){
        if(expand){
          panel.close();
          expand(!state.expanded,true);
        } else send({t:'songSize',id:state.id,expanded:!state.expanded});
        return;
      }
      const control=e.target.closest('[data-control]');
      if(control)return send({t:'transport',action:control.dataset.control,id:state.id});
      const b=e.target.closest('[data-decision]');
      if(!b)return;
      const id=Number(b.dataset.id),action=b.dataset.decision;
      const song=songs.find(s=>s.id===id);
      if(!song)return;
      const link=b.closest('article').querySelector('input')?.value.trim();
      output.value='';
      if(action==='approve'){
        let video=song.video;
        if(link){
          try{
            const u=new URL(link);
            video=u.hostname==='youtu.be'?u.pathname.slice(1):u.searchParams.get('v');
            if(!/^https:\/\/(youtu\.be\/|((www|music|m)\.)?youtube\.com\/watch\?)/i.test(link)||!/^[\w-]{11}$/.test(video||''))throw Error();
          }catch{output.value='Paste a valid YouTube song link.';return;}
        }
        if(!video || (song.failed&&!link)){output.value='Paste a playable YouTube link first.';return;}
        if(songs.some(s=>s.approved&&s.video===video)){output.value='Already in the queue.';return;}
        if(!state.id && local)panel.close();
      }
      send({t:'songDecision',id,action,link});
    });
    function section(approved,label) {
      const rows=songs.filter(s=>s.approved===approved && s.id!==state.id);
      if(!rows.length) return '';
      return `<h3>${label} · ${rows.length}</h3>`+rows.map(s=>
        `<article data-k="song-${s.id}"><div><strong>${esc(s.match||s.title)}</strong>
        <small>${esc(s.by)}${s.match?' requested '+esc(s.title):''}${s.finding?' · Finding a recording…':''}${s.failed?' · Playback unavailable. Try another link.':''}</small>
        ${!s.approved&&!s.finding?`<details ${s.failed||!s.video?'open':''}><summary>${s.video?'Change recording':'Add recording'}</summary><input class="field" type="url" placeholder="Paste YouTube link" aria-label="Replacement recording"></details>`:''}</div>
        ${approved?'':`<button class="btn gold" data-decision="approve" data-id="${s.id}" ${s.finding?'disabled':''}>Approve</button>`}
        <button class="btn ghosty" data-decision="remove" data-id="${s.id}">${approved?'Remove':'Decline'}</button></article>`).join('');
    }
    return (data,playback,toast,room)=>{
      picker(data,playback,toast,room);
      button.hidden=!data;
      if(!data){panel.close();list.replaceChildren();songs=[];history='';return;}
      const key=JSON.stringify([data,playback]);
      if(key===history)return;
      history=key;songs=data;state=playback;
      const pending=songs.filter(s=>!s.approved).length;
      button.innerHTML=icon+'<span>Songs</span>'+(pending?`<b>${pending}</b>`:'');
      if(!state){list.textContent='Use the updated party server for music playback.';return;}
      const now=songs.find(s=>s.id===state.id);
      const status={disconnected:'Open /player on the party computer at localhost',blocked:'Click Start audio on the computer',offline:'Retry the player on the computer',playing:'Now playing',paused:'Paused',loading:'Loading…',idle:'Ready to play'};
      const paused=state.status==='paused';
      morph(list,`<div class="transport" data-k="transport"><p>${status[state.status]}</p>
        ${now?`<strong>${esc(now.match||now.title)}</strong><div>
        <button class="btn gold" data-control="${paused?'resume':'pause'}">${paused?'Play':'Pause'}</button>
        <button class="btn ghosty" data-control="skip">Skip</button>
        ${typeof state.expanded==='boolean'?`<button class="btn ghosty" data-size>${state.expanded?'Back to party':expand?'Fullscreen':'Fill host screen'}</button>`:''}</div>`:''}
        ${!now && local?'<div><button class="btn gold" data-check>Test YouTube audio</button><small>10 seconds · Last Christmas</small></div>':''}
        <label>Volume <input type="range" min="0" max="100" data-volume value="${state.volume}"> ${state.volume}%</label></div>`
        +section(false,'Requests')+section(true,'Up next')+(!songs.length?'<p class="no-requests">Guests can tap the music note on their phones.</p>':''));
    };
  };
})();
