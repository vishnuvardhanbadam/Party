(() => {
  'use strict';
  const {esc,packs}=JJ;
  JJ.gameSetup=send=>{
    const dialog=document.createElement('dialog');
    dialog.className='setup-editor';
    dialog.setAttribute('aria-labelledby','setup-title');
    document.body.append(dialog);
    const find=q=>dialog.querySelector(q);
    let state,game,spec,revision,templates,request=0,waiting,dirty=false;
    const make=(action,text,style='')=>`<button type="button" class="${style}" data-edit="${action}">${text}</button>`;
    function note(message,error=false){
      const out=find('output');
      out.textContent=message;
      out.classList.toggle('error',error);
    }
    function finish(){
      clearTimeout(waiting);
      const save=find('[data-edit=save]');
      if(save)save.disabled=false;
    }
    function ask(t,data={}){
      finish();
      send({t,game:game.id,request:++request,...data});
      const save=find('[data-edit=save]');
      if(save)save.disabled=true;
      waiting=setTimeout(()=>{finish();note('No reply. Reopen settings to check your connection.',true);},8000);
    }
    function close(){
      if(!dirty || confirm('Discard your unsaved changes?'))dialog.close();
    }
    dialog.oncancel=e=>{e.preventDefault();close();};
    dialog.onclose=()=>{finish();request++;dialog.replaceChildren();dirty=false;};
    document.addEventListener('click',e=>{
      const target=e.target.closest('[data-setup]');
      if(!target || !state || state.mode==='game')return;
      game=state.games.find(g=>g.id===target.dataset.setup);
      if(!game)return;
      spec=packs.specs[game.id];
      dialog.innerHTML=`<header>${JJ.cover(game.id)}<div><small>Game settings</small><h2 id="setup-title">${esc(game.name)}</h2></div>
        <button type="button" aria-label="Close settings" data-edit="close">×</button></header>
        <main></main><output role="status">Loading settings…</output><footer></footer>`;
      dialog.showModal();
      ask('getSetup');
    });
    function options(entries,value){
      return entries.map(([id,name])=>`<option value="${esc(id)}" ${id===value?'selected':''}>${esc(name)}</option>`).join('');
    }
    function narratorOptions(narrator){
      const players=state.players.filter(p=>p.connected && !p.name.endsWith(' · Bot'));
      const seats=[['','Automatic'],...players.map(p=>[p.id,p.name])];
      if(narrator && !players.some(p=>p.id===narrator))seats.push([narrator,'Disconnected · choose again']);
      return options(seats,narrator||'');
    }
    function controls(config,narrator){
      const {id}=game, mafia=id==='mafia';
      const numeric=(key,label,placeholder,min,max)=>`<label>${label}<input type="number" name="${key}" min="${min}" max="${max}" inputmode="numeric" placeholder="${placeholder}" value="${config[key]??''}"></label>`;
      return `${mafia?`<div class="narrator-choice"><label>Mafia narrator<select name="narrator">${narratorOptions(narrator)}</select></label>
        <p>Choose a guest to read aloud and run each phase from their phone. You need five other players. The narrator sees every role and sits out of voting.</p></div>`:''}
        ${id==='antler'?`<div class="narrator-choice"><label>How should everyone help?<select name="clues">${options([['speak','Describe the word aloud'],['mime','Silent charades']],config.mime?'mime':'speak')}</select></label>
          <p>The guesser holds the phone facing out and guesses aloud. Only the guessing team scores.</p></div>`:''}
        <div class="setup-pair">${mafia?numeric('grinches','Grinches','Auto · 1–3',1,3):numeric('rounds',spec.turns?'Total turns':id==='bluff'?'Story cycles':'Rounds',spec.rounds,1,spec.turns?32:20)}
        ${numeric('seconds',(spec.clock||(spec.turns?'Turn time':'Answer time'))+' (sec)',spec.seconds,spec.turns||mafia?15:10,mafia?300:180)}</div>
        <p>${mafia?'One Grinch per three players at most.':spec.turns?'Cards can repeat on later turns.':id==='bluff'?'Everyone writes one story per cycle. Each guess lasts 24 seconds.':'Rounds stop when the selected questions run out.'} Leave fields empty for defaults.</p>`;
    }
    const quiz=(card={})=>`<div class="quiz-options">${['A','B','C','D'].map((letter,i)=>`<label>${letter}<input class="answer" maxlength="70" value="${esc(card.options?.[i])}"></label>`).join('')}
      <label>Correct answer<select class="correct">${options(['A','B','C','D'].map((x,i)=>[i,x]),card.correct??0)}</select></label></div>`;
    function row(item){
      const office=game.id==='office';
      const type=item?.type||'feud';
      return `<article>
        <div><b></b>${office?`<select aria-label="Question type" class="kind">${options(Object.entries(packs.types),type)}</select>`:''}
        <button type="button" aria-label="Remove prompt" data-edit="remove">×</button></div>
        <textarea class="prompt" aria-label="Prompt" placeholder="${esc(type==='memo'?'Fill in the blank with ___':spec.example)}" rows="2">${esc(item?.prompt??item)}</textarea>
        ${office && type==='quiz'?quiz(item):''}</article>`;
    }
    function count(){
      const rows=[...dialog.querySelectorAll('article')];
      rows.forEach((r,i)=>{r.querySelector('b').textContent=i+1;});
      find('.pack-count').textContent=rows.length?`${rows.length} custom`:'Built-in pack';
      find('.mix').hidden=!rows.length;
      find('.pack-empty').hidden=!!rows.length;
      find('[data-edit=clear]').hidden=!rows.length;
      find('[data-edit=export]').hidden=!rows.length;
      find('[data-edit=add]').disabled=rows.length>=packs.limit;
    }
    function display(items){
      find('.setup-list').innerHTML=items.map(row).join('');
      count();
    }
    function render(config,narrator){
      find('main').innerHTML=`${controls(config,narrator)}
        <section><div class="pack-title"><h3>${spec.label}</h3><span class="pack-count"></span></div>
        <div class="pack-tools">${make('add','+ Add prompt','accent')}${make('import','Upload file','accent')}${make('paste','Paste list')}
        <input hidden type="file" accept=".txt,.csv,.json" aria-label="Upload questions"></div>
        <div class="paste-pane" hidden><textarea rows="4" placeholder="One prompt per line" aria-label="Paste prompts"></textarea>${make('insert','Add to list')}</div>
        <p>TXT, CSV or JSON · Up to 200 prompts. Imports append to this list.${game.id==='office'?' Plain lines become Feud questions. Use ___ for memo blanks.':''}</p>
        <div class="pack-tools compact">${make('sample','Sample CSV')}${make('export','Export JSON')}${make('clear','Clear list')}</div>
        <label class="mix"><input type="checkbox" name="mix" ${config.mix?'checked':''}> Mix with built-in prompts</label>
        <div class="pack-empty"><p>${game.id==='antler'?'All decks available. Edit the office deck to start your own.':'The built-in prompts are ready to play.'}</p>${make('templates','Edit built-ins')}</div>
        <div class="setup-list"></div></section>`;
      find('footer').innerHTML=make('reset','Reset defaults')+make('save','Save settings','save');
      display(config.items);
      note('');
      find('main').scrollTop=0;
    }
    function collect(){
      const config={mix:find('[name=mix]').checked,mime:find('[name=clues]')?.value==='mime'};
      for(const key of ['rounds','seconds','grinches']){
        const input=find('[name='+key+']');
        if(input && (input.value || input.validity.badInput))config[key]=input.validity.badInput?NaN:Number(input.value);
      }
      config.items=[...dialog.querySelectorAll('article')].map(el=>{
        const prompt=el.querySelector('.prompt').value;
        if(game.id!=='office')return prompt;
        const type=el.querySelector('.kind').value;
        if(type!=='quiz')return {type,prompt};
        return {type,prompt,options:[...el.querySelectorAll('.answer')].map(el=>el.value),correct:Number(el.querySelector('.correct').value)};
      });
      return packs.validate(game.id,config);
    }
    function download(text,ext){
      const a=document.createElement('a');
      a.href=URL.createObjectURL(new Blob([text],{type:ext==='csv'?'text/csv':'application/json'}));
      a.download=game.id+'-prompts.'+ext;a.click();
      setTimeout(()=>URL.revokeObjectURL(a.href),1000);
    }
    function insert(text,format){
      const incoming=packs.parse(game.id,text,format);
      const config=collect();
      config.items.push(...incoming);
      packs.validate(game.id,config);
      display(config.items);
      dirty=true;find('.paste-pane').hidden=true;
      find('.paste-pane textarea').value='';
      note(`Added ${incoming.length}. Review the list and save when ready.`);
    }
    function problem(e){
      note(e.message,true);
      const i=e.message.match(/^Row (\d+)/);
      if(i)dialog.querySelectorAll('article')[Number(i[1])-1]?.scrollIntoView({block:'center'});
    }
    dialog.oninput=e=>{if(e.target.type!=='file')dirty=true;};
    dialog.onchange=async e=>{
      const el=e.target;
      if(el.matches('.kind')){
        const article=el.closest('article');
        article.querySelector('.quiz-options')?.remove();
        if(el.value==='quiz')article.insertAdjacentHTML('beforeend',quiz());
        article.querySelector('.prompt').placeholder=el.value==='memo'?'Fill in the blank with ___':spec.example;
      }
      if(el.type!=='file'||!el.files.length)return;
      const file=el.files[0], stamp=request;
      el.value='';
      try{
        const ext=file.name.split('.').pop().toLowerCase();
        if(!['csv','txt','json'].includes(ext))throw Error('Choose a TXT, CSV or JSON file.');
        if(file.size>160000)throw Error('Use a file smaller than 160 KB.');
        const text=await file.text();
        if(stamp===request && dialog.open)insert(text,ext);
      }catch(e){if(stamp===request && dialog.open)problem(e);}
    };
    dialog.onclick=e=>{
      if(e.target===dialog)return close();
      const target=e.target.closest('[data-edit]');
      if(!target)return;
      const action=target.dataset.edit;
      if(action==='close')return close();
      note('');
      try{
        switch(action){
          case 'add':
            find('.setup-list').insertAdjacentHTML('beforeend',row(''));
            dirty=true;count();find('article:last-child .prompt').focus();break;
          case 'remove':target.closest('article').remove();dirty=true;count();break;
          case 'clear':
            if(confirm('Clear this list and use built-in prompts?')){display([]);dirty=true;}break;
          case 'templates':display(templates);dirty=true;find('.setup-list').scrollIntoView({block:'start'});break;
          case 'import':find('input[type=file]').click();break;
          case 'paste':find('.paste-pane').hidden=!find('.paste-pane').hidden;find('.paste-pane textarea').focus();break;
          case 'insert':insert(find('.paste-pane textarea').value,'txt');break;
          case 'sample':
            download(game.id==='office'?'type,prompt,A,B,C,D,correct\nquiz,How many minutes in two hours?,60,100,120,200,C\nfeud,Name something everyone forgets on a video call.\nlikely,Who would give a pep talk to the printer?\nmemo,The secret to a great meeting is ___.\n':'prompt\n"'+spec.example+'"\n','csv');break;
          case 'export':download(JSON.stringify({game:game.id,items:collect().items},null,2),'json');break;
          case 'reset':
            if(confirm('Reset this game to its original settings and built-in questions? Save to apply.')){render({items:[]},null);dirty=true;}break;
          case 'save':
            if(find('.paste-pane textarea').value.trim())throw Error('Choose Add to list to include your pasted prompts.');
            ask('saveSetup',{revision,config:collect(),narrator:find('[name=narrator]')?.value||null});break;
        }
      }catch(err){problem(err);}
    };
    return {
      sync(s){
        if(!s||s.mode==='game'||s.room!==state?.room)dialog.close();
        const select=dialog.open && find('[name=narrator]');
        const old=state;
        state=s;
        if(select && JSON.stringify(old.players)!==JSON.stringify(s.players)){
          select.innerHTML=narratorOptions(select.value);
        }
      },
      button(g){
        const cfg=g.setup;
        if(!cfg)return '';
        const n=state?.players.find(p=>p.id===cfg.narrator);
        const detail=[cfg.count && cfg.count+' custom',cfg.mime && 'Silent charades',cfg.rounds && cfg.rounds+(packs.specs[g.id]?.turns?' turns':' rounds'),cfg.seconds && cfg.seconds+'s',
          cfg.grinches && cfg.grinches+' Grinch'+(cfg.grinches>1?'es':''),n && 'Narrator · '+n.name].filter(Boolean).join(' · ');
        return `<button class="setup-open" data-setup="${esc(g.id)}">Game settings${detail?`<small>${esc(detail)}</small>`:''}</button>`;
      },
      receive(m){
        if(!dialog.open||m.request!==request||m.game!==game.id)return;
        finish();
        if(m.error)return note(m.error,true);
        if(m.saved){dirty=false;dialog.close();return;}
        templates=m.templates;revision=m.revision;render(m.config,m.narrator);
      }
    };
  };
})();
