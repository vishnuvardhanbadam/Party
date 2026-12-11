'use strict';
const {trackId}=require('./party-host');

// The speaker only receives the front of the approved queue. Reject stale
// reports from a previous track or laptop connection.
module.exports = function playback(queue,send,initialVolume=65) {
  let speaker=null, current=null, status='idle', volume=initialVolume, command=0, paused=false;
  function publish() {
    send(speaker,{t:'deck',song:current,volume,command,paused});
  }
  function advance() {
    const next=queue.items.find(s=>s.approved && s.video) || null;
    if (current===next) return;
    current=next;
    status=current?'loading':'idle';
    command++; paused=false;
    publish();
  }
  function attach(ws) {
    if (speaker && speaker!==ws) send(speaker,{t:'deck',song:null});
    advance();
    speaker=ws;
    status=current?'loading':'idle';
    ws.once('close',()=>{if (ws===speaker) speaker=null;});
    publish();
  }
  function decide(m) {
    const song=queue.items.find(s=>s.id===m.id);
    if(!song) return;
    if(m.action==='approve' && !song.approved) {
      if(m.link) {
        const video=trackId(m.link);
        if(!video) return;
        song.video=video;delete song.match;
      }
      if(!song.video || queue.items.some(s=>s!==song && s.video===song.video && s.approved)) return;
      delete song.failed;
      queue.decide(song.id,'approve');
    } else if(m.action==='remove') queue.decide(song.id,'remove');
    advance();
  }
  function choose(m) {
    const error=queue.choose(m,current);
    if(!error) advance();
    return error;
  }
  function control(m) {
    if (m.action==='volume' && Number.isInteger(m.value) && m.value>=0 && m.value<=100) {
      volume=m.value;publish();return;
    }
    if(!current || m.id!==current.id) return;
    if(m.action==='skip') return decide({id:current.id,action:'remove'});
    if(m.action==='pause'||m.action==='resume'){
      paused=m.action==='pause';
      command++;
      publish();
    }
  }
  function report(ws,m) {
    if(ws!==speaker || !current || m.id!==current.id || m.command!==command) return;
    if(m.event==='ended') return decide({id:current.id,action:'remove'});
    if(m.event==='unavailable') {
      current.failed=true;current.approved=false;
      return advance();
    }
    if(['playing','paused','blocked','loading','offline'].includes(m.event)) {
      status=m.event;
      if(status==='playing'||status==='paused') paused=status==='paused';
    }
  }
  return {reset(){queue.items.length=0;advance();},attach,decide,choose,control,report,
    view:()=>({direct:true,connected:!!speaker,status:speaker?status:'disconnected',volume,id:current?.id||null}),
    playing:()=>speaker && current && status==='playing' ? (current.match||current.title) : null
  };
};
