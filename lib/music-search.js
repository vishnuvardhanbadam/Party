'use strict';
// No account credentials. Only a submitted track title goes to YouTube Music.
const YTMusic = require('ytmusic-api');
let client;
const cache = new Map();
const recent = new WeakMap();
async function lookup(query) {
  if (!client) {
    const music = new YTMusic();
    client = music.initialize({HL:'en'}).then(()=>music);
  }
  const songs=await (await client).searchSongs(query);
  return songs.filter(s=>/^[\w-]{11}$/.test(s.videoId)).slice(0,5).map(s=>({
    video:s.videoId, title:[s.name,s.artist?.name].filter(Boolean).join(' — ').slice(0,120)
  }));
}

async function search(ws, input) {
  const query = typeof input==='string' ? input.trim() : '';
  if (query.length<2 || query.length>120 || /https?:\/\//i.test(query)) return [];
  const key=query.toLowerCase();
  if (cache.has(key)) return cache.get(key);
  if (Date.now()-(recent.get(ws)||0)<1200) return [];
  recent.set(ws,Date.now());
  let timer;
  try {
    const songs=await Promise.race([lookup(query),new Promise((_,reject)=>{
      timer=setTimeout(()=>reject(new Error('Music search timed out')),9000);
    })]);
    if(cache.size>=100) cache.delete(cache.keys().next().value);
    if(songs.length) cache.set(key,songs);
    return songs;
  } catch {
    client=null;
    return [];
  } finally {clearTimeout(timer);}
}
module.exports=search;
