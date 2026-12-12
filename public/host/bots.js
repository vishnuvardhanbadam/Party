// Host-side practice players use the same sockets, views and input rules as phones.
(() => {
  const pick = list => list[Math.floor(Math.random()*list.length)];
  const names = ['Pip','Cocoa','Mochi','Noel','Biscuit','Maple','Juniper','Scout','Pepper','Kit','Juno','Ollie','Ginger','Dash','Kiwi','Waffles','Bean','Basil','Comet','Frost'];
  const stories = [
    'I bought my Secret Santa gift in the lobby on the way in.',
    'I changed my display name to Reconnecting for half a meeting.',
    'I pretended my dog sent the message.',
    'I hid my own gift under the tree so I could steal it back.',
    'I took a video call from a shopping mall Santa line.',
    'I brought store cookies and made up a family recipe.',
    'I once blamed the printer for a typo.',
    'I got locked out of the office wearing an elf costume.'
  ];
  const sketches = {
    tree: [[[.5,.12],[.28,.45],[.4,.45],[.23,.73],[.77,.73],[.6,.45],[.72,.45],[.5,.12]],[[.46,.73],[.46,.9],[.54,.9],[.54,.73]]],
    gift: [[[.23,.4],[.77,.4],[.77,.85],[.23,.85],[.23,.4]],[[.5,.4],[.5,.85]],[[.5,.4],[.34,.25],[.37,.17],[.5,.4],[.62,.17],[.68,.25],[.5,.4]]],
    mug: [[[.22,.36],[.72,.36],[.67,.8],[.28,.8],[.22,.36]],[[.72,.4],[.85,.42],[.82,.62],[.7,.65]],[[.43,.31],[.51,.22],[.45,.1]]],
    desk: [[[.2,.2],[.8,.2],[.8,.66],[.2,.66],[.2,.2]],[[.5,.66],[.5,.79]],[[.32,.79],[.68,.79]]],
    face: [[[.25,.35],[.19,.1],[.4,.26],[.6,.26],[.81,.1],[.75,.35],[.83,.6],[.65,.84],[.35,.84],[.17,.6],[.25,.35]],[[.34,.48],[.37,.48]],[[.63,.48],[.66,.48]],[[.44,.61],[.56,.61],[.5,.69],[.44,.61]]]
  };
  function draw(word) {
    if (/tree|north pole|pine/.test(word)) return sketches.tree;
    if (/coffee|chocolate|eggnog|water/.test(word)) return sketches.mug;
    if (/meeting|office|computer|laptop|zoom|desk|printer|email|spreadsheet/.test(word)) return sketches.desk;
    if (/santa|christmas|gift|bow|wrapping|workshop|paper/.test(word)) return sketches.gift;
    return sketches.face;
  }
  function play(m, later) {
    const v=m.view, g=m.gameId;
    if (!v || !v.endsAt || v.spectator || v.locked || v.author) return;
    if (g==='beans') return later(v.targets?.length ? {type:'vote',turn:v.turn,target:pick(v.targets)} : {type:'pass',turn:v.turn});
    if (g==='bluff') return later({type:'vote',turn:v.turn,...(v.phase==='write' ? {text:pick(stories)} : {truth:Math.random()<.5})});
    if (g==='room') return later({type:'vote',turn:v.turn,yes:Math.random()<.5,guess:Math.round(Math.random()*20)*5});
    if (g==='mafia' && v.targets?.length && !v.choice && !v.myVote)
      return later({type:v.phase==='vote'?'vote':'pick',id:pick(v.targets)});
    if (g==='antler' && v.isHolder) {
      if (v.phase==='ready') later({type:'ready'});
      if (v.phase==='play' && v.word) later({type:Math.random()<.64?'ok':'pass'},3200);
    }
    if (g==='office' && v.my == null) {
      if (v.phase==='vote') {
        const options=v.options.filter(o=>!o.mine);
        if (options.length) later({type:'pick',i:pick(options).i});
      } else if (v.phase==='answer') {
        if (v.type==='quiz') later({type:'choice',i:Math.floor(Math.random()*v.opts.length)});
        else if (v.type==='likely') later({type:'pick',id:pick(v.targets)});
        else later({type:'text',text:pick(v.type==='memo' ? ['hide the eggnog','cancel all meetings','bring an emotional support reindeer','blame the intern'] : ['Coffee','Check email','Santa','Snacks','Nap','A raise','Vacation'])});
      }
    }
    if (g==='sketchy' && v.phase==='draw') {
      if (v.isDrawer) draw(v.word).forEach((pts,i)=>later({type:'seg',sid:'bot'+i,pts,w:.012,c:'#222222'},700+800*i));
      else if (!v.solved) {
        const words=['snowman','penguin','cookie','gift bow','bunny','christmas tree','star on top','cat','santa claus','snowflake','laptop','reindeer','office party','polar bear','hot chocolate','ornament','corgi','fox','moose','elf on the shelf','candy cane','dog with antlers'];
        const possible=words.filter(w=>w.length===v.mask.length && v.mask.every((c,i)=>c==='_'||c===w[i]));
        if (possible.length) later({type:'guess',text:pick(possible)},5500);
      }
    }
  }
  JJ.practice = (hostSend, notify, repaint) => {
    let room, roster=[];
    const clients=new Map();
    const key=()=> 'jj-practice-'+room;
    function save() {
      sessionStorage.setItem(key(),JSON.stringify([...clients.values()].map(b=>b.seat)));
    }
    function drop(b) {
      clients.delete(b.seat.name);
      clearTimeout(b.retry);
      b.timers.forEach(clearTimeout);
      b.ws?.close();
      save();
    }
    function connect(b) {
      const ws=b.ws=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host+'/ws');
      let last='';
      ws.onmessage=e=>{
        if (clients.get(b.seat.name)!==b || ws!==b.ws) return;
        const m=JSON.parse(e.data);
        if (m.t==='hello') ws.send(JSON.stringify({t:'join',room,...b.seat}));
        if (m.t==='joined') { Object.assign(b.seat,{token:m.token,id:m.id}); save(); }
        if (m.t==='err'||m.t==='kicked') { drop(b); if (m.text) notify(m.text); repaint(); return; }
        if (m.t!=='s') return;
        const v=m.view||{};
        const phase=[m.gameId,v.phase,v.turn,v.round,v.endsAt,v.word,v.mask?.join('')].join('/');
        if (phase===last) return;
        last=phase;
        b.timers.forEach(clearTimeout);
        b.timers=[];
        play(m,(d,ms=1400)=>b.timers.push(setTimeout(()=>{
          if (ws===b.ws && ws.readyState===1) ws.send(JSON.stringify({t:'input',d}));
        },ms+Math.random()*1500)));
      };
      ws.onclose=()=>{
        if (clients.get(b.seat.name)===b && ws===b.ws) b.retry=setTimeout(()=>connect(b),1400);
      };
    }
    function start(seat) {
      const b={seat,timers:[]};
      clients.set(seat.name,b);
      connect(b);
    }
    return {
      sync(st) {
        roster=st.players;
        if (room!==st.room) {
          for (const b of clients.values()) drop(b);
          room=st.room;
          const saved=JSON.parse(sessionStorage.getItem(key())||'[]');
          for (const seat of saved) if (roster.some(p=>p.id===seat.id && p.avatar===seat.avatar && p.name===seat.name)) start(seat);
        }
        // The bot's join acknowledgement can beat an earlier roster update
        // on the display socket. Only drop a seat once the display has seen it.
        for (const b of clients.values()) {
          if (roster.some(p=>p.name===b.seat.name && p.avatar===b.seat.avatar)) b.listed=true;
          else if (b.listed) drop(b);
        }
      },
      add(count=1) {
        const used=[...roster,...[...clients.values()].map(b=>b.seat).filter(s=>!roster.some(p=>p.id===s.id))];
        for (let i=0;i<count;i++) {
          const available=JJ.manifest.filter(a=>!used.some(p=>p.avatar===a.id));
          const preferred=available.filter(a=>a.tab==='One Piece');
          const avatar=pick(preferred.length ? preferred : available);
          const name=pick(names.map(n=>n+' · Bot').filter(n=>!used.some(p=>p.name.toLowerCase()===n.toLowerCase())));
          if (used.length>=16 || !avatar || !name) { notify('No free seats left'); break; }
          const seat={name,avatar:avatar.id};
          used.push(seat); start(seat);
        }
        repaint();
      },
      get count(){return clients.size;},
      clear(){
        for (const b of clients.values()) {
          if (b.seat.id) hostSend({t:'kick',id:b.seat.id});
          drop(b);
        }
        repaint();
      }
    };
  };
})();
