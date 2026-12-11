'use strict';
const assert = require('node:assert/strict');
const {spawn}=require('node:child_process');
const {randomBytes}=require('node:crypto');
const WebSocket=require('ws');
const scenes=require('../public/shared/scenes');
const {trackId}=require('../lib/party-host');
const fs=require('fs');
const port=4078;
const uri='ws://127.0.0.1:'+port+'/ws';
const sockets=[];
function client(host=false) {
  const ws=new WebSocket(uri+(host==='speaker'?'?role=speaker':host?'?role=host':''));
  sockets.push(ws);
  const messages=[];
  ws.on('message',data=>messages.push(JSON.parse(data)));
  return {
    ws,messages,
    send:m=>ws.send(JSON.stringify(m)),
    async get(type,check=()=>true) {
      for(let i=0;i<(type==="musicResults"?850:200);i++){
        const index=messages.findIndex(m=>m.t===type && check(m));
        if(index>=0) return messages.splice(index,1)[0];
        await new Promise(r=>setTimeout(r,15));
      }
      throw new Error('Missing message '+type);
    }
  };
}

async function run() {
  const env={...process.env,PORT:port,ROOM:'TEST'};
  delete env.HOST_PASSWORD;
  const server=spawn(process.execPath,['server.js'],{env,stdio:['ignore','pipe','inherit']});
  try {
    await new Promise((resolve,reject)=>{
      server.stdout.once('data',resolve);
      server.once('exit',()=>reject(new Error('test server exited')));
    });
    assert.equal(scenes.length,6);
    for(const s of scenes) assert.ok(fs.existsSync('public/assets/'+s.art+'.webp'));
    assert.equal(trackId('https://music.youtube.com/watch?v=abcdefghijk&si=123'),'abcdefghijk');
    assert.equal(trackId('https://youtu.be/abcdefghijk?t=5'),'abcdefghijk');
    assert.equal(trackId('https://example.org/watch?v=abcdefghijk'),null);
    const host=client(true), guest=client(), other=client(true);
    const password=randomBytes(16).toString('hex');
    assert.equal((await host.get('hostAuth')).setup,true);
    await guest.get('hello'); await other.get('hostAuth');
    other.send({t:'picking',on:true});
    host.send({t:'login',password,setup:true});
    const {token}=await host.get('hostReady');
    assert.ok(token);
    assert.equal((await host.get('s')).mode,'lobby');
    other.send({t:'login',password});
    assert.match((await other.get('hostAuth')).error,/already connected/);
    assert.ok(!other.messages.some(m=>m.t==='s'));
    for(const item of scenes.slice(1)){
      host.send({t:'scene',id:item.id});
      await guest.get('scene',m=>m.id===item.id);
      await host.get('s',m=>m.scene===item.id);
    }
    guest.send({t:'song',room:'TEST',title:'Before joining',link:'https://bad.invalid/track'});
    assert.ok((await guest.get('songResult')).error);
    let video='abcdefghijk',title='First track';
    if(process.env.LIVE_MUSIC==='1'){
      guest.send({t:'musicSearch',room:'TEST',query:'Last Christmas Wham',request:1});
      const response=await guest.get('musicResults',m=>m.request===1);
      assert.ok(response.results?.length,'No results from YouTube Music');
      ({video,title}=response.results[0]);
      console.log('YouTube Music returned',response.results.length,'recordings. First match',title);
      const meta=new URL('https://www.youtube.com/oembed');
      meta.searchParams.set('url','https://www.youtube.com/watch?v='+video);
      meta.searchParams.set('format','json');
      const [oembed,script]=await Promise.all([meta,'https://www.youtube.com/iframe_api'].map(url=>fetch(url,{signal:AbortSignal.timeout(9000)})));
      console.log('YouTube embed metadata HTTP',oembed.status,'player API HTTP',script.status);
      assert.equal(script.ok,true);
      assert.equal(oembed.ok,true);
      assert.match((await oembed.json()).html,new RegExp('/embed/'+video));
    }
    guest.send({t:'song',room:'TEST',title,link:'https://music.youtube.com/watch?v='+video});
    assert.equal((await guest.get('songResult')).error,'');
    const request=(await host.get('s',m=>m.songs.length===1)).songs[0];
    assert.equal(request.video,video);
    assert.equal(request.approved,false);
    const peers=[guest,client(),client()];
    for(const [i,p] of peers.entries()) {
      p.send({t:'join',room:'TEST',name:'Guest '+i,avatar:['fox','owl','penguin'][i]});
      await p.get('joined');
    }
    host.send({t:'scene',id:'gifts'});
    const gifts=await host.get('s',m=>m.scene==='gifts' && m.players.length===3);
    assert.ok(!('exchange' in gifts));
    assert.ok(!('exchange' in await guest.get('s',m=>m.scene==='gifts')));
    host.send({t:'scene',id:'arrivals'});
    guest.send({t:'songDecision',id:request.id,action:'approve'});
    host.send({t:'start',game:'beans'});
    const game=await host.get('s',m=>m.gameId==='beans');
    assert.equal(game.songs[0].approved,false);
    peers[1].send({t:'song',title:'Title search'});
    assert.equal((await peers[1].get('songResult')).error,'');
    const second=await host.get('s',m=>m.songs.length===2);
    assert.ok(!host.messages.some(m=>m.t==='deck' && m.song));
    host.send({t:'songDecision',id:request.id,action:'approve'});
    const first=await host.get('deck',m=>m.song?.id===request.id);
    assert.equal(first.song.video,video);
    console.log('Approved request reached the player',first.song.title);
    const report=(d,event)=>({t:'deckReport',id:d.song.id,command:d.command,event});
    guest.send(report(first,'ended'));
    host.send(report(first,'playing'));
    await host.get('s',m=>m.playback.status==='playing');
    host.send({t:'transport',action:'pause',id:first.song.id});
    const paused=await host.get('deck',m=>m.paused);
    host.send(report(first,'ended'));
    host.send(report(paused,'paused'));
    await host.get('s',m=>m.playback.status==='paused');
    host.send({t:'transport',action:'volume',value:36});
    await host.get('deck',m=>m.volume===36 && m.paused);
    host.send({t:'transport',action:'resume',id:first.song.id});
    const resumed=await host.get('deck',m=>m.command>paused.command);
    const next=second.songs.find(s=>s.id!==request.id);
    host.send({t:'songDecision',id:next.id,action:'approve',link:'https://youtu.be/12345678901'});
    await host.get('s',m=>m.songs.every(s=>s.approved) && m.songs.length===2);
    host.send(report(resumed,'ended'));
    const advanced=await host.get('deck',m=>m.song?.id===next.id);
    assert.equal(advanced.song.video,'12345678901');
    const speaker=client('speaker');
    const remote=await speaker.get('deck',m=>m.song?.id===next.id);
    host.send(report(advanced,'ended'));
    speaker.send(report(remote,'blocked'));
    await host.get('s',m=>m.playback.status==='blocked');
    speaker.send(report(remote,'unavailable'));
    await host.get('s',m=>m.songs.length===1 && m.songs[0].failed && !m.songs[0].approved);
    host.send({t:'songDecision',id:next.id,action:'approve',link:'https://youtu.be/12345678902'});
    await speaker.get('deck',m=>m.song?.video==='12345678902');
    host.send({t:'transport',action:'skip',id:next.id});
    await host.get('s',m=>!m.songs.length && m.playback.status==='idle');
    assert.ok(guest.messages.every(m=>!m.songs));
    host.send({t:'logout'}); await host.get('signedOut');
    other.send({t:'login',token}); assert.ok((await other.get('hostAuth')).error);
    other.send({t:'login',password:'incorrect'}); assert.ok((await other.get('hostAuth')).error);
    other.send({t:'login',password}); await other.get('hostReady');
    assert.equal((await other.get('s')).gameId,'beans');
    console.log('Six scenes, single host, song submissions before and during games, host-only moderation and sign-out passed');
  } finally {
    for(const ws of sockets) ws.terminate();
    server.kill();
  }
}
run().catch(e=>{console.error(e);process.exitCode=1;});
