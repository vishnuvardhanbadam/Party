// Changing the TV composition is local. Changing the selected scene is shared.
(() => {
  const dialog = document.createElement('dialog');
  dialog.className='scene-picker';
  dialog.setAttribute('aria-labelledby','scene-heading');
  document.body.append(dialog);

  JJ.sceneControls = (send, render) => {
    let active, room, display=false, synced=false;
    const gifts=JJ.giftTable(send,render);
    document.querySelector('#stage').addEventListener('click',e=>{
      const button=e.target.closest('[data-gift]');
      if(active?.id==='gifts' && button)gifts.act(button.dataset.gift,button.dataset.id);
    });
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
        <p>Use 1–6 to switch scenes and Q to show or hide the QR code.</p>`;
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
        gifts.sync(st);
        synced=!!st.scene;
        if (room!==st.room || (synced && active?.id!==st.scene)) {
          room=st.room;
          active=JJ.sceneFor(st.scene || sessionStorage.getItem(key()));
          display=!!active.display;
        }
        if(st.mode!=='lobby' && dialog.open) dialog.close();
      },
      apply(mode) {
        if(mode!=='lobby' || active.id!=='gifts')gifts.hide();
        JJ.showScene(active.id,mode);
        document.body.classList.toggle('display-only',mode==='lobby' && display);
      },
      controls() {
        return `<button class="scene-switch" data-host="scenes" aria-haspopup="dialog" title="Switch party scene (S)">
          <i></i>Scenes <span>· ${active.name}</span><svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="m3 6 5 5 5-5" stroke="currentColor" stroke-width="1.8"/></svg>
          </button>`+(active.id==='gifts'?'':`<button class="qr-toggle"  data-host="showQR" title="Toggle QR code (Q)">${display?'Show QR':'Hide QR'}</button>`);
      },
      whiteElephant:gifts.html,
      hideGifts:()=>gifts.sync(null),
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
