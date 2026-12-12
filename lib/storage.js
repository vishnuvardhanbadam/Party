'use strict';

// Keep one lobby snapshot. Never serialize sockets, game inputs or private views.
module.exports = function storage(file) {
  if (!file) return { initial: {}, setups:{}, saveSetup(){}, save() {} };
  const { DatabaseSync } = require('node:sqlite');
  const db = new DatabaseSync(file);
  db.exec('CREATE TABLE IF NOT EXISTS party (id INTEGER PRIMARY KEY, snapshot TEXT NOT NULL)');
  const write = db.prepare('INSERT OR REPLACE INTO party (id, snapshot) VALUES (1, ?)');
  db.exec('CREATE TABLE IF NOT EXISTS game_settings (game TEXT PRIMARY KEY, data TEXT NOT NULL)');
  const storeSetup=db.prepare('INSERT OR REPLACE INTO game_settings (game,data) VALUES (?,?)');
  const setups=Object.fromEntries(db.prepare('SELECT game,data FROM game_settings').all().map(r=>[r.game,JSON.parse(r.data)]));
  let last = db.prepare('SELECT snapshot FROM party WHERE id = 1').get()?.snapshot;
  return {
    setups,
    saveSetup(id,entry){storeSetup.run(id,JSON.stringify(entry));},
    initial: last ? JSON.parse(last) : {},
    save(room, nextId, songs, volume) {
      const players = [...room.players.values()]
        .filter(p => !p.name.endsWith(' · Bot'))
        .map(({id, name, avatar, color, score, token}) => ({id, name, avatar, color, score, token}));
      const snapshot = JSON.stringify({
        code: room.code, scene: room.scene, gifts:room.gifts, players, nextId, volume,
        songs: songs.map(({finding, ...song}) => song)
      });
      if (last === snapshot) return;
      write.run(snapshot);
      last = snapshot;
    }
  };
};
