(() => {
  JJ.hostAccess = (stage,send) => {
    const key='jj-host-token';
    let ready=false, tried=false;
    function prompt(m) {
      document.body.dataset.mode='signin';
      JJ.showScene('winter','signin');
      const heading=m.setup?'Set your host password':'Host sign-in';
      stage.innerHTML=`<div class="host-login"><h1>${heading}</h1>
        <p>${m.waiting?'Open this party on the host computer at localhost first.':m.setup?'Use at least eight characters. This password lasts until the party server restarts.':'Already hosting on the Mac? Choose Phone remote there to pair one phone.'}</p>
        <form><input class="field" aria-label="Host password" type="password" maxlength="128" placeholder="Host password" value="12345678" required autocomplete="${m.setup?'new-password':'current-password'}" ${m.waiting?'hidden disabled':''}>
          ${m.waiting?'':'<small>Default password · 12345678</small>'}<output role="alert">${JJ.esc(m.error)}</output>
          <button class="btn gold">${m.waiting?'Check again':m.setup?'Start hosting':'Sign in'}</button></form>
        <a href="/remote.html" class="btn ghosty">Pair my phone</a>
        <a href="/">Join as a guest</a></div>`;
      const form=stage.querySelector('form');
      form.onsubmit=e=>{
        e.preventDefault();
        if(m.waiting) return location.reload();
        send({t:'login',password:form.querySelector('input').value,setup:m.setup});
        form.querySelector('input').value='';
      };
    }
    return {
      get ready(){return ready;},
      close(){ready=false;tried=false;},
      handle(m) {
        if(m.t==='hostAuth') {
          const token=sessionStorage.getItem(key);
          if(token && !tried && !m.setup && !m.waiting) {tried=true;send({t:'login',token});}
          else {sessionStorage.removeItem(key);prompt(m);}
          return true;
        }
        if(m.t==='hostReady'){sessionStorage.setItem(key,m.token);ready=true;return true;}
        if(m.t==='signedOut'){sessionStorage.removeItem(key);ready=false;return true;}
        if(!ready && m.t==='s') {
          stage.innerHTML='<div class="host-login"><h1>Update the party server</h1><p>This server is still running the version without host passwords. Use the updated host address.</p></div>';
        }
        return !ready;
      }
    };
  };
})();
