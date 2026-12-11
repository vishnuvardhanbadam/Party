// Changing the TV composition is local. Changing the selected scene is shared.
(() => {
  const dialog = document.createElement('dialog');
  dialog.className='scene-picker';
  dialog.setAttribute('aria-labelledby','scene-heading');
  document.body.append(dialog);

  JJ.sceneControls = (send, render) => {
    let active, room, display=false, synced=false;
    let stealTimer=null,stealer='';
    const key = () => 'jj-scene-'+room;
    function select(id) {
      const scene=JJ.sceneFor(id);
      active=scene;
      display=!!scene.display;
      sessionStorage.setItem(key(),active.id);
      if (synced) send({t:'scene',id:active.id});
      if (dialog.open) dialog.close();
      render();
    }
    function open() {
      dialog.innerHTML=`<header><h2 id="scene-heading">Party scenes</h2>
        <button aria-label="Close scenes" class="util" data-close>×</button></header>
        <div class="scene-options">${JJ.scenes.map((s,i)=>`<button data-scene-id="${s.id}" aria-pressed="${s===active}">
          <img src="/assets/${s.art}.webp" alt=""><span>${s.name}<kbd>${i+1}</kbd></span></button>`).join('')}</div>
        <p>Use 1–6 to switch scenes and Q to show or hide the join code.</p>`;
      dialog.showModal();
      dialog.querySelector('[aria-pressed=true]').focus();
    }
    dialog.addEventListener('click',e=>{
      const target=e.target.closest('[data-scene-id]');
      if(target) select(target.dataset.sceneId);
      else if(e.target===dialog || e.target.closest('[data-close]')) dialog.close();
    });
    return {
      sync(st) {
        synced=!!st.scene;
        if (room!==st.room || (synced && active?.id!==st.scene)) {
          room=st.room;
          active=JJ.sceneFor(st.scene || sessionStorage.getItem(key()));
          display=!!active.display;
        }
        if(st.mode!=='lobby' && dialog.open) dialog.close();
      },
      apply(mode) {
        if(mode!=='lobby' || active.id!=='gifts'){
          clearTimeout(stealTimer);
          stealTimer=null;stealer='';
        }
        JJ.showScene(active.id,mode);
        document.body.classList.toggle('display-only',mode==='lobby' && display);
      },
      controls() {
        return `<button class="scene-switch" data-host="scenes" aria-haspopup="dialog" title="Switch party scene (S)">
          <i></i>Scenes <span>· ${active.name}</span><svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="m3 6 5 5 5-5" stroke="currentColor" stroke-width="1.8"/></svg>
          </button>`+(active.id==='gifts'?'':`<button class="qr-toggle"  data-host="showQR" title="Toggle join code (Q)">${display?'Show QR':'Hide QR'}</button>`);
      },
      whiteElephant(players=[]) {
        const choices=players.filter(p=>p.connected).map(p=>{
          const name=JJ.esc(p.name);
          return `<button data-host="steal" data-name="${name}">${JJ.av(p.avatar,34)}${name}</button>`;
        }).join('');
        return `<section class="steal-stage" aria-live="polite">
          ${stealTimer===null?`<h1>White<br>Elephant</h1>
            <form class="steal-form" data-k="steal-form">
              <label for="stealer">Who stole a gift?</label>
              <div><input class="field" id="stealer" name="stealer" maxlength="28" placeholder="Enter a name" autocomplete="off" required>
                <button type="submit" class="btn gold">Announce</button></div>
            </form>
            ${choices?`<div class="steal-choices">${choices}</div>`:''}`:
          `<div class="steal-flash" data-k="steal">
            <svg viewBox="0 0 160 150" aria-hidden="true">
              <defs>
                <linearGradient id="gift-red" x2="0.8" y2="1"><stop stop-color="#ff6654"/><stop offset=".54" stop-color="#d71531"/><stop offset="1" stop-color="#820922"/></linearGradient>
                <linearGradient id="gift-gold"><stop stop-color="#d57b18"/><stop offset=".42" stop-color="#fff1ad"/><stop offset="1" stop-color="#e89c27"/></linearGradient>
              </defs>
              <g fill="none" stroke="url(#gift-gold)" stroke-width="10" stroke-linejoin="round">
                <path d="M80 51 C6 50 20 -32 80 51 C140 -32 154 50 80 51Z"/>
              </g>
              <rect x="23" y="61" width="114" height="79" rx="7" fill="url(#gift-red)"/>
              <path d="M23 72h114v8H23z" fill="#64061b" opacity=".6"/>
              <rect x="14" y="47" width="132" height="26" rx="6" fill="url(#gift-red)"/>
              <rect x="67" y="44" width="26" height="96" rx="3" fill="url(#gift-gold)"/>
              <path fill="#fff4bf" d="m13 84 3 11 10 3-10 3-3 11-3-11-10-3 10-3zM139 4l4 14 14 4-14 4-4 14-4-14-14-4 14-4z"/>
            </svg>
            <h1><strong>${JJ.esc(stealer)}</strong> has used their<br><em>one steal!</em></h1>
          </div>`}
        </section>`;
      },
      steal(name) {
        if(active.id!=='gifts' || stealTimer!==null || !name?.trim())return;
        stealer=name.trim().slice(0,28);
        stealTimer=setTimeout(()=>{stealTimer=null;stealer='';render();},3500);
        render();
      },
      caption() {
        const bars = active.id==='music' ? '<span class="meter" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span>' : '';
        return `<div class="scene-caption" data-k="${active.id}">${bars}${active.caption}</div>`;
      },
      open,
      toggle(){display=!display; render();},
      key(e) {
        if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return false;
        if (/^[1-6]$/.test(e.key)) select(JJ.scenes[Number(e.key)-1].id);
        else if(e.key.toLowerCase()==='s') dialog.open ? dialog.close() : open();
        else if(e.key.toLowerCase()==='q' && active.id!=='gifts') { if(dialog.open) dialog.close(); this.toggle(); }
        else return false;
        return true;
      }
    };
  };
})();
