'use strict';
const {randomBytes, timingSafeEqual, scrypt, scryptSync} = require('node:crypto');

function hostGate(password, encoded) {
  if (encoded && !/^[a-f0-9]{32}:[a-f0-9]{64}$/.test(encoded)) throw Error('Invalid HOST_PASSWORD_HASH');
  const salt=encoded ? Buffer.from(encoded.split(':')[0],'hex') : randomBytes(16);
  let digest=encoded ? Buffer.from(encoded.split(':')[1],'hex') : password ? scryptSync(password,salt,32) : null;
  let current=null, token=null, checking=false;
  const attempts=new Map();
  return (ws,req,send,accept) => {
    const ip=req.socket.remoteAddress;
    const local=['127.0.0.1','::1','::ffff:127.0.0.1'].includes(ip)
      && /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/i.test(req.headers.host);
    const ask=error=>send(ws,{t:'hostAuth',setup:!digest && local,waiting:!digest && !local,error});
    const grant=()=>{
      if (ws.readyState!==1) return;
      if (current && current.readyState===1) return ask('A host is already connected. Sign out on that screen first.');
      current=ws;
      token=randomBytes(32).toString('hex');
      ws.removeListener('message',login);
      ws.on('close',()=>{if(current===ws) current=null;});
      send(ws,{t:'hostReady',token});
      accept(ws,()=>{if(current===ws) token=null;});
    };
    function login(raw) {
      let m;
      try {m=JSON.parse(raw);} catch {return;}
      if (m?.t!=='login') return;
      if (current && current.readyState===1) return ask('A host is already connected. Sign out on that screen first.');
      if (token && m.token===token) return grant();
      if (m.token) return ask('Sign in again to host.');
      if (!digest && !local) return ask('Set up hosting on the laptop first.');
      const create=!digest;
      if (create!==!!m.setup) return ask('Host setup changed. Please try again.');
      const pw=m.password;
      if(typeof pw!=='string'||!pw.trim()||pw.length>128||(create&&pw.length<8))
        return ask('Choose a password of 8–128 characters.');
      const now=Date.now();
      const failures=(attempts.get(ip)||[]).filter(t=>now-t<60000);
      if(failures.length>=5) return ask('Too many tries. Wait one minute before trying again.');
      if(checking) return ask('A sign-in is in progress. Try again in a moment.');
      checking=true;
      scrypt(pw,salt,32,(error,hash)=>{
        checking=false;
        if(ws.readyState!==1) return;
        if(error) return ask('Please try again.');
        if(create) digest=hash;
        if(!timingSafeEqual(digest,hash)){
          attempts.set(ip,[...failures,now]);
          return ask('Incorrect host password.');
        }
        attempts.delete(ip);
        grant();
      });
    }
    ws.on('message',login);
    ask('');
  };
}

// Only store video IDs. Browser destinations are always built from a fixed origin.
function trackId(input) {
  try {
    const u=new URL(input);
    if(u.protocol!=='https:' || u.username || u.password || u.port) return null;
    let id;
    if(u.hostname==='youtu.be') id=u.pathname.slice(1);
    else if(['music.youtube.com','youtube.com','m.youtube.com','www.youtube.com'].includes(u.hostname) && u.pathname==='/watch')
      id=u.searchParams.get('v');
    return /^[a-zA-Z0-9_-]{11}$/.test(id||'') ? id : null;
  } catch {return null;}
}
function songQueue(items=[]) {
  let seq=Math.max(0,...items.map(s=>s.id));
  const last=new WeakMap();
  function request(ws,player,m) {
    const title=typeof m.title==='string'?m.title.trim():'';
    const link=typeof m.link==='string'?m.link.trim():'';
    const video=link?trackId(link):null;
    if(link&&!video) return 'Use a YouTube Music or YouTube song link.';
    if((!title&&!video)||title.length>120) return 'Add a title or song link.';
    if(items.length>=80) return 'The request list is full. Try again later.';
    const author=player||ws;
    if(Date.now()-(last.get(author)||0)<8000) return 'Wait a few seconds between requests.';
    if(items.some(s=>video ? s.video===video : s.title.toLowerCase()===title.toLowerCase())) return 'Already on the request list.';
    items.push({id:++seq,title:title||'YouTube Music · '+video,video,by:player?.name||'Guest',approved:false});
    last.set(author,Date.now());
    return '';
  }
  function decide(id,action) {
    const i=items.findIndex(s=>s.id===id);
    if(i===-1) return;
    if(action==='approve' && !items[i].approved) {
      const [song]=items.splice(i,1);
      song.approved=true;
      items.push(song);
    }
    if(action==='remove') items.splice(i,1);
  }
  // Only the authenticated display can select a recording directly. Reuse a
  // matching request so the guest keeps credit and the song plays just once.
  function choose(m,current) {
    const video=trackId(m.link);
    const title=typeof m.title==='string'?m.title.trim():'';
    if (!video || title.length>120 || !['now','queue'].includes(m.action))
      return 'Choose a song or use a YouTube Music link.';
    let song=items.find(s=>s.video===video && s.approved) || items.find(s=>s.video===video);
    if (song && song===current) return 'This song is already on the player.';
    if (song?.approved && m.action==='queue') return 'Already in the queue.';
    if (!song) {
      if(items.length>=80) return 'The queue is full. Remove a song first.';
      song={id:++seq,title:title||'YouTube Music · '+video,video,by:'Host'};
    } else items.splice(items.indexOf(song),1);
    song.approved=true;
    delete song.failed;
    if (m.action==='now') {
      if(current) decide(current.id,'remove');
      items.unshift(song);
    } else items.push(song);
    return '';
  }
  return {items,request,decide,choose};
}
module.exports={hostGate,songQueue,trackId};
