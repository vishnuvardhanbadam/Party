// White Elephant. Derive the current table from a single bounded, undoable log.
(() => {
  const initial=()=>({revision:0,events:[]});
  const tidy=(value,max)=>{
    if(typeof value!=='string')return '';
    const s=value.trim().replace(/\s+/g,' ');
    return s.length<=max?s:'';
  };
  function table(state){
    const items=new Map();
    for(const e of state.events){
      const count=items.get(e.id)?.count||0;
      items.set(e.id,{id:e.id,gift:e.gift,owner:e.to,count:count+(e.from?1:0)});
    }
    return [...items.values()];
  }
  function apply(state,m,now){
    if(m?.revision!==state.revision)return {error:'The gift table changed. Choose again.'};
    const revision=state.revision+1;
    const save=events=>({state:{revision,events}});
    if(m.action==='clear')return save([]);
    if(m.action==='undo')return state.events.length?save(state.events.slice(0,-1)):{error:'Nothing to undo.'};
    if(!['steal','add'].includes(m.action))return {error:'Unknown gift action.'};
    if(state.events.length>=100)return {error:'The gift history is full. Clear the table to start over.'};
    const items=table(state);
    const steal=m.action==='steal';
    const current=steal && m.id!=null ? items.find(x=>x.id===m.id) : null;
    if(m.id!=null && !current)return {error:'Choose a gift on the table.'};
    const gift=current?.gift||tidy(m.gift,48);
    const from=steal?(current?.owner||tidy(m.owner,28)):'';
    const to=tidy(steal?m.who:m.owner,28);
    if(!gift || !to || (steal && !from))return {error:'Fill in the gift and the names.'};
    if(from.toLowerCase()===to.toLowerCase())return {error:'Choose someone other than the current owner.'};
    if(!current && items.some(x=>x.gift.toLowerCase()===gift.toLowerCase()))
      return {error:'That gift is already on the table. Select it or give this gift a different name.'};
    if(!current && items.length>=32)return {error:'The table holds up to 32 gifts.'};
    return save([...state.events,{id:current?.id||revision,gift,from,to,at:now}]);
  }
  if(typeof module!=='undefined'){module.exports={initial,apply,table};return;}

  const {esc}=JJ;
  const present=`<svg class="gift-art" viewBox="0 0 100 94" aria-hidden="true">
    <g fill="none" stroke="#ffda88" stroke-width="6" stroke-linejoin="round">
      <path d="M50 32C4 30 25-17 50 32C75-17 96 30 50 32Z"/>
    </g>
    <rect x="10" y="34" width="80" height="57" rx="6" fill="#bd2438"/>
    <path d="M10 46h80v9H10z" fill="#790f2a"/><rect x="5" y="29" width="90" height="18" rx="5" fill="#f24b56"/>
    <path d="M42 29h16v62H42z" fill="#ffcc74"/><path d="M43 29h6v62h-6z" fill="#ffeaaa"/>
    <path d="m9 6 2 7 6 2-6 2-2 7-2-7-6-2 6-2zm81 4 2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="#ffedc3"/>
  </svg>`;
  const description=e=>e.from
    ? `<b>${esc(e.to)}</b> stole <b>${esc(e.gift)}</b> from ${esc(e.from)}`
    : `<b>${esc(e.to)}</b> opened <b>${esc(e.gift)}</b>`;

  JJ.giftTable=(send,render,remote=false)=>{
    let state=initial(), room, players=[], announcement=null, timer=null, dialog;
    function dismiss(){
      clearTimeout(timer);timer=null;announcement=null;
    }
    function hide(){
      dismiss();
      if(dialog?.open)dialog.close();
      if(dialog)dialog.replaceChildren();
    }
    function sync(s){
      const active=s?.scene==='gifts' && s.mode==='lobby';
      const next=s?.gifts||initial();
      const changed=room!==s?.room || state.revision!==next.revision;
      const added=room===s?.room && next.events.length===state.events.length+1;
      if(!active || changed)hide();
      state=next;
      room=s?.room;
      players=s?.players||[];
      const event=state.events.at(-1);
      if(active && !remote && added && event?.from && Math.abs((s.now||Date.now())-event.at)<5000){
        announcement=event;
        timer=setTimeout(()=>{dismiss();render();},4200);
        JJ.sound?.play('bells');
      }
    }
    function showDialog(title,body){
      if(!dialog){
        dialog=document.createElement('dialog');
        dialog.className='gift-dialog';
        dialog.setAttribute('aria-labelledby','gift-title');
        dialog.addEventListener('keydown',e=>e.stopPropagation());
        dialog.onclick=e=>{if(e.target===dialog||e.target.closest('[data-gift-close]'))dialog.close();};
        document.body.append(dialog);
      }
      dialog.innerHTML=`<header><h2 id="gift-title">${title}</h2><button type="button" data-gift-close aria-label="Close">×</button></header>${body}`;
      dialog.showModal();
      return dialog;
    }
    function record(steal,selected){
      const items=table(state);
      const names=new Map();
      for(const n of [...players.map(p=>p.name),...state.events.flatMap(e=>[e.from,e.to])]){
        if(n)names.set(n.toLowerCase(),n);
      }
      const person=(name,label)=>`<div class="gift-person"><label>${label}
        ${names.size?`<select name="${name}" required><option value="">Choose a person</option>
          ${[...names.values()].map(n=>`<option value="${esc(n)}">${esc(n)}</option>`).join('')}
          <option value=" ">Enter another name…</option></select>`:''}
        <input aria-label="${label}" name="${name}Text" maxlength="28" placeholder="Enter a name" autocomplete="off" ${names.size?'hidden disabled':'required'}></label></div>`;
      const pick=steal && items.length;
      const box=showDialog(steal?'Record a steal':'Open a gift',`<form>
        ${pick?`<label>Which gift?<select name="parcel">
          ${items.map(g=>`<option value="${g.id}" ${selected===g.id?'selected':''}>${esc(g.gift)}</option>`).join('')}
          <option value="">A gift not listed yet…</option></select></label><p class="gift-owner"></p>`:''}
        <fieldset><label>Gift name<input name="gift" required maxlength="48" placeholder="e.g. Mini waffle maker" autocomplete="off"></label>
          ${person('owner',steal?'Who had it?':'Who opened it?')}</fieldset>
        ${steal?person('who','Who stole it?'):''}
        <output role="alert"></output>
        <button type="submit" class="gift-primary">${steal?'Announce steal':'Add to table'}</button>
      </form>`);
      const form=box.querySelector('form'), f=form.elements;
      const revision=state.revision;
      const chosen=()=>items.find(g=>g.id===Number(f.parcel?.value));
      function refresh(){
        const g=chosen(), fields=form.querySelector('fieldset');
        fields.hidden=fields.disabled=!!g;
        if(pick)form.querySelector('.gift-owner').textContent=g?'Currently with '+g.owner:'';
        for(const key of ['owner','who']){
          if(!f[key])continue;
          const input=f[key+'Text'];
          input.hidden=input.disabled=f[key].value!==' ';
          input.required=!input.disabled;
        }
        form.querySelector('output').textContent='';
      }
      refresh();
      form.onchange=refresh;
      form.onsubmit=e=>{
        e.preventDefault();
        const name=key=>f[key]?.value?.trim()||f[key+'Text']?.value;
        const msg={t:'gift',action:steal?'steal':'add',id:chosen()?.id,revision,gift:f.gift.value,owner:name('owner'),who:name('who')};
        const result=apply(state,msg,Date.now());
        if(result.error){form.querySelector('output').textContent=result.error;return;}
        send(msg);box.close();
      };
    }
    function act(action,id){
      if(action==='add'||action==='steal')return record(action==='steal',Number(id));
      if(action==='history')return showDialog('Gift history',`<ol class="gift-log">${state.events.slice().reverse().map(e=>`<li>${description(e)}</li>`).join('')}</ol>`);
      if(action==='clear' && !confirm('Clear all gifts, owners and steal history? This cannot be undone.'))return;
      if(action==='undo'||action==='clear')send({t:'gift',action,revision:state.revision});
    }
    function html(){
      const items=table(state),last=state.events.at(-1);
      const count=state.events.filter(e=>e.from).length;
      const current=items.slice().sort((a,b)=>Number(b.id===last?.id)-Number(a.id===last?.id));
      const intro=remote?'':`<h1>White Elephant</h1>`;
      return `<section class="gift-board" data-k="gift-board">
        ${intro}
        <div class="gift-table">
          <div class="gift-summary">${present}<div>
            <h2>${items.length?`${items.length} gift${items.length===1?'':'s'} · ${count} steal${count===1?'':'s'}`:'The gift table'}</h2>
            <p aria-live="polite">${last?description(last):'Add a gift as it opens, or start with a steal.'}</p>
          </div></div>
          <div class="gift-actions">
            <button class="gift-primary" data-gift="add">Open a gift</button>
            <button data-gift="steal">Record a steal</button>
          </div>
          ${items.length?`<div class="gift-list scroll">${current.map(g=>{
            const p=players.find(p=>p.name===g.owner);
            return `<button data-gift="steal" data-id="${g.id}" data-k="gift-${g.id}" aria-label="Steal ${esc(g.gift)} from ${esc(g.owner)}">
              <span class="gift-name"><b>${esc(g.gift)}</b><small>${g.count?g.count+(g.count===1?' steal':' steals'):'Just opened'}</small></span>
              <span class="gift-holder">${p?JJ.av(p.avatar,30,'still'):''}${esc(g.owner)}</span><i>›</i></button>`;
          }).join('')}</div>
          <footer><button data-gift="undo">Undo last</button><button data-gift="history">History</button><button data-gift="clear">Clear all</button></footer>`:''}
        </div>
        ${announcement?`<div class="gift-reveal" data-k="reveal-${state.revision}" role="status">
          ${present}<h2><strong>${esc(announcement.to)}</strong> stole<br><em>${esc(announcement.gift)}</em><br>from <strong>${esc(announcement.from)}</strong>!</h2>
        </div>`:''}
      </section>`;
    }
    return {html,sync,hide,act};
  };
})();
