(function () {
  const { esc, av, timer } = JJ;
  const ROLE = { grinch: ['😈', 'Grinch'], detective: ['🔍', 'Elf Detective'], nurse: ['💉', 'Nurse Reindeer'], villager: ['🎁', 'Villager'] };
  const P = (c, id) => JJ.player(c.players, id) || { name: '?', avatar: 'reindeer', id };
  const h = (s) => { let x = 0; for (const ch of String(s)) x = (x * 31 + ch.charCodeAt(0)) >>> 0; return x; };
  const avItem = (c, id, size, cls = '') => `<div class="avitem ${cls}" data-k="${id}">${av(P(c, id).avatar, size, cls.includes('dead') ? 'ghost' : '')}<span class="nm">${esc(P(c, id).name)}</span></div>`;
  const ACTOR = { grinch: ['😈 The Grinches are sneaking around…', 'Choosing whose presents to steal'], detective: ['🔍 The Elf Detective is investigating…', 'Following a suspicious trail'], nurse: ['💉 Nurse Reindeer is on night duty…', 'Deciding who to protect'] };

  HG.mafia = {
    mount(root, v, c) {
      c.snow.heavy(v.night); document.body.classList.toggle('night', !!v.night);
      if (v.phase === 'end') JJ.fireOnce('mafia-end', () => { JJ.confetti({ n: 200 }); setTimeout(() => JJ.confetti({ n: 120, snow: true }), 700); });
      if (v.phase === 'discuss' && !v.narratorId) JJ.fireOnce('mafia-r' + v.round + 'd', () => JJ.sound.play('bells'));
    },
    leave() { document.body.classList.remove('night'); },
    render(v, c) {
      const all = c.players.filter((p) => v.alive.includes(p.id) || v.dead.some((d) => d.id === p.id));
      const top = `<div class="gtop"><div class="gname">🎭 Who Stole Christmas?</div>${v.endsAt ? timer(v.endsAt, v.total) : '<div style="flex:1"></div>'}<span class="pill">${v.round ? 'Round ' + v.round : 'Roles'} · ${v.alive.length} alive</span></div>`;
      let mid = '';
      switch (v.phase) {
        case 'reveal': mid = `<div class="bigmsg pop">🤫 Check your phone!</div><div class="submsg">Each of you has a secret role. ${v.counts.grinch} Grinch${v.counts.grinch > 1 ? 'es are' : ' is'} hiding among you…</div><div class="avrow">${all.map((p) => avItem(c, p.id, 'min(14vh,12vw)')).join('')}</div>`; break;
        case 'night_grinch': case 'night_detective': case 'night_nurse': {
          const [a, b] = v.narratorId
            ? [`Night ${v.round}`, 'Follow your narrator’s lead.']
            : ACTOR[v.actor];
          mid = `<div class="moon" data-emoji>🌙</div><div class="bigmsg" data-k="nt">${a}</div><div class="submsg">${b}</div><div class="avrow sleepers">${v.alive.map((id) => `<div class="avitem" data-k="${id}">${av(P(c, id).avatar, 'min(10vh,9vw)', 'still')}<span class="nm">${esc(P(c, id).name)}</span><i class="zzz">z</i></div>`).join('')}</div>`; break;
        }
        case 'dawn':
          mid = v.dawn && v.dawn.victim
            ? `<div class="bigmsg pop">Last night, the presents of</div><div class="victim pop">${av(P(c, v.dawn.victim).avatar, 'min(26vh,22vw)', 'ghost')}<div class="vname">${esc(P(c, v.dawn.victim).name)}</div></div><div class="bigmsg pop" style="animation-delay:.4s">were stolen! 🎁💨</div>`
            : `<div class="bigmsg pop">🌅 A quiet night…</div><div class="submsg">Every present is still under the tree. Nobody was robbed!${v.dawn && v.dawn.saved ? ' (Somebody was looking out for you…)' : ''}</div>`;
          break;
        case 'discuss': mid = `<div class="active-kicker">Town meeting · Day ${v.round}</div><div class="town-prompt" data-k="discussion">${esc(v.prompt)}</div><div class="avrow">${v.alive.map((id) => avItem(c, id, 'min(11vh,9vw)')).join('')}</div>`; break;
        case 'vote': case 'result': {
          const votes = v.votes || {}, by = {};
          Object.entries(votes).forEach(([voter, t]) => (by[t] = by[t] || []).push(voter));
          const ids = v.phase === 'vote' ? v.alive : v.alive.concat(v.result.eliminated ? [v.result.eliminated] : []);
          const cols = ids.map((id) => {
            const vs = by[id] || [], out = v.phase === 'result' && v.result.eliminated === id;
            return `<div class="votecol ${out ? 'out' : ''}" data-k="${id}">${av(P(c, id).avatar, 'min(12vh,10vw)', out ? 'ghost' : '')}<span class="nm">${esc(P(c, id).name)}</span><div class="voters">${vs.map((vid) => `<span class="pop" data-k="v${vid}">${av(P(c, vid).avatar, 'min(5vh,4.5vw)', 'still')}</span>`).join('')}</div><b class="vc">${vs.length || ''}</b></div>`;
          }).join('');
          const skips = (by.skip || []).length;
          mid = (v.phase === 'vote' ? `<div class="bigmsg">${v.ballots} of ${v.alive.length} votes in</div><div class="submsg">Votes stay hidden until the reveal.</div>` : v.result.eliminated ? `<div class="bigmsg pop">${esc(P(c, v.result.eliminated).name)} was a ${ROLE[v.result.role][0]} ${ROLE[v.result.role][1]}!</div>` : '<div class="bigmsg pop">🤝 No one is eliminated</div>') + `<div class="avrow votes">${cols}</div>${skips ? `<div class="pill">🤷 ${skips} skipped</div>` : ''}`;
          break;
        }
        case 'end': {
          const gw = v.winner === 'grinch';
          const ids = Object.keys(v.roles).filter((id) => (v.roles[id] === 'grinch') === gw);
          return `${top}${JJ.win({ title: gw ? '😈 The Grinches stole Christmas!' : '🎄 The village saved Christmas!', sub: gw ? 'Bah humbug!' : 'Every present is safe!', winners: ids, players: c.players, key: 'mafia-win',
            extra: `<div class="avrow rolereveal">${Object.entries(v.roles).map(([id, r]) => `<div class="avitem ${v.alive.includes(id) ? '' : 'dead'}" data-k="${id}">${av(P(c, id).avatar, 'min(8vh,7vw)', 'still')}<span class="nm">${esc(P(c, id).name)} · ${ROLE[r][1]}</span></div>`).join('')}</div>` })}`;
        }
      }
      const narr = v.narratorId
        ? `<div class="narrator live-narrator">
            <b>${esc(v.narratorName)} · Narrator</b>
            ${v.narratorOnline ? 'Your narrator controls the pace.' : 'Offline. Wait for them to rejoin, advance manually or switch to automatic.'}
          </div>`
        : `<div class="narrator"><div class="ntxt" data-k="ntx"><b>🎙️ Narrator</b> ${esc(v.narration)}</div><div class="nin"><input id="say" class="field" placeholder="Type a custom announcement…" maxlength="200" autocomplete="off"><button class="btn dk" data-host="say">Say it</button></div></div>`;
      const floats = (v.reactions || []).map((r) => `<div class="floatemo" data-emoji data-k="r${r.id}" style="left:${8 + (h(r.id) % 84)}%">${esc(r.emoji)}<small>${esc(P(c, r.who).name)}</small></div>`).join('');
      return `${top}<div class="middle ${v.night ? 'nightmid' : ''}">${mid}</div>${v.phase === 'end' ? '' : narr}<div class="floats">${floats}</div>`;
    },
  };
})();
