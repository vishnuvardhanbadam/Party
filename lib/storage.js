'use strict';

// Keep one lobby snapshot. Never serialize sockets, game inputs or private views.
module.exports = function storage(file) {
  if (!file) return { initial: {}, save() {} };
  const { DatabaseSync } = require('node:sqlite');
  const db = new DatabaseSync(file);
  db.exec('CREATE TABLE IF NOT EXISTS party (id INTEGER PRIMARY KEY, snapshot TEXT NOT NULL)');
  const write = db.prepare('INSERT OR REPLACE INTO party (id, snapshot) VALUES (1, ?)');
  let last = db.prepare('SELECT snapshot FROM party WHERE id = 1').get()?.snapshot;
  return {
    initial: last ? JSON.parse(last) : {},
    save(room, nextId, songs, volume) {
      const players = [...room.players.values()]
        .filter(p => !p.name.endsWith(' · Bot'))
        .map(({id, name, avatar, color, score, token}) => ({id, name, avatar, color, score, token}));
      const snapshot = JSON.stringify({
        code: room.code, scene: room.scene, players, nextId, volume,
        songs: songs.map(({finding, ...song}) => song)
      });
      if (last === snapshot) return;
      write.run(snapshot);
      last = snapshot;
    }
  };
};
