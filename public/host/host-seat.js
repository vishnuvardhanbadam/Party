// The phone keeps its paired control socket and one ordinary player socket.
// Only the seat ID crosses between these views. Private cards stay in the player.
(() => {
  JJ.hostSeat=({render,openGames,advance})=>{
    const panel=document.querySelector('#host-seat');
    const back=panel.querySelector('[data-controls]');
    const quick=panel.querySelector('[data-quick]');
    const main=document.querySelector('#remote');
    const storageKey='jj-playing-room';
    let frame,room,id,latest,previous,invite;
    function setVisible(on){
      panel.hidden=!on;
      main.inert=on;
      document.body.classList.toggle('playing-host',on);
      if(!on)main.querySelector('[data-do=seat]')?.focus({preventScroll:true});
    }
    function mount(){
      if(frame)return;
      frame=document.createElement('iframe');
      frame.title='Your private player screen';
      frame.allow='accelerometer; gyroscope';
      frame.src='/?hostSeat=1&r='+encodeURIComponent(room);
      panel.append(frame);
    }
    function show(){
      if(!latest)return;
      mount();
      setVisible(true);
    }
    function close(){
      setVisible(false);
      frame?.remove();frame=null;
      latest=previous=room=id=invite=null;
      sessionStorage.removeItem(storageKey);
    }
    back.onclick=()=>setVisible(false);
    quick.onclick=()=>{
      if(latest?.mode==='game')advance();
      else {setVisible(false);openGames();}
    };
    window.addEventListener('message',e=>{
      if(!frame || e.source!==frame.contentWindow || e.origin!==location.origin || e.data?.t!=='seatIdentity')return;
      const rejoined=!id && e.data.id && latest?.mode==='game';
      id=e.data.id;
      if(rejoined && !['deck','menu'].includes(latest.phase))show();
      if(id)sessionStorage.setItem(storageKey,room);
      else sessionStorage.removeItem(storageKey);
      render();
    });
    function update(s){
      if(room && s.room!==room)close();
      room=s.room;latest=s;
      if(!frame && sessionStorage.getItem(storageKey)===room)mount();
      const inGame=s.mode==='game';
      const setup=inGame && ['deck','menu'].includes(s.phase);
      const next=inGame && s.phase==='reveal' && s.controls[0]?.send?.type==='next';
      quick.hidden=!id || (inGame && !next);
      quick.textContent=next?s.controls[0].label:'Choose game';
      const started=inGame && !setup && (!previous || previous.mode!=='game' ||
        previous.gameId!==s.gameId || ['deck','menu'].includes(previous.phase));
      if(started && id)show();
      if(setup || (previous?.mode==='game' && !inGame))setVisible(false);
      if(s.playInvite && invite!==s.playInvite){invite=s.playInvite;show();}
      previous=s;
    }
    function button(s){
      const me=id && s.players.find(p=>p.id===id);
      const label=me ? 'My game · '+JJ.esc(me.name) : 'Play as host';
      const unavailable=!me && !frame && s.players.length>=16;
      return `<button data-do="seat" class="seat-link" ${unavailable?'disabled':''}>
        ${me ? JJ.av(me.avatar,36,'still') : JJ.icon('users')}
        <span>${unavailable?'Room full':label}</span>${JJ.icon('arrow')}</button>`+
        (!me && s.mode==='game' && !unavailable?'<small>Join now to play the next game.</small>':'');
    }
    return {button,show,close,update};
  };
})();
