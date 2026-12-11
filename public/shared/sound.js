/* Synthesized sounds (WebAudio) — nothing to download, works offline. */
(function () {
  const JJ = (window.JJ = window.JJ || {});
  let ac, master, muted = localStorage.getItem('jj-muted') === '1';
  const unlockHint = () => document.documentElement.classList.toggle('sound-locked', !ac || ac.state !== 'running');

  function ensure() {
    if (!ac) {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
      ac = new AC(); master = ac.createGain(); master.gain.value = muted ? 0 : 0.7; master.connect(ac.destination);
    }
    if (ac.state === 'suspended') ac.resume().then(unlockHint).catch(() => {});
    return ac;
  }
  ['pointerdown', 'keydown', 'touchstart'].forEach((e) => addEventListener(e, () => { ensure(); unlockHint(); }, { passive: true }));

  function tone(freq, t0, dur, type = 'sine', vol = 0.25, attack = 0.005, detune = 0) {
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.value = freq; o.detune.value = detune;
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + attack); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(master); o.start(t0); o.stop(t0 + dur + 0.05);
  }
  function noise(t0, dur, vol, freq = 800, q = 1) {
    const len = Math.floor(ac.sampleRate * dur), buf = ac.createBuffer(1, len, ac.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const s = ac.createBufferSource(); s.buffer = buf;
    const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
    const g = ac.createGain(); g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    s.connect(f); f.connect(g); g.connect(master); s.start(t0);
  }
  const PENTA = [1046.5, 1174.7, 1318.5, 1568, 1760, 2093];
  const S = {
    bells() { // soft sleigh bells: shimmering high partials + a few shaken jingles
      const t = ac.currentTime;
      for (let i = 0; i < 6; i++) {
        const f = PENTA[Math.floor(Math.random() * PENTA.length)], at = t + i * 0.07 + Math.random() * 0.03;
        tone(f, at, 0.9, 'sine', 0.09); tone(f * 2.76, at, 0.5, 'sine', 0.04); tone(f * 4.07, at, 0.3, 'sine', 0.02);
      }
      for (let i = 0; i < 8; i++) noise(t + i * 0.045, 0.05, 0.05, 6500 + Math.random() * 2500, 8);
    },
    ding() { const t = ac.currentTime; tone(988, t, 0.5, 'sine', 0.28); tone(1319, t + 0.09, 0.8, 'sine', 0.26); tone(2637, t + 0.09, 0.3, 'sine', 0.05); },
    pop() { const t = ac.currentTime; tone(520, t, 0.12, 'sine', 0.2); tone(780, t + 0.05, 0.14, 'triangle', 0.12); },
    go() { const t = ac.currentTime; [523, 659, 784, 1047].forEach((f, i) => tone(f, t + i * 0.07, 0.3, 'triangle', 0.16)); },
    tick() { tone(1200, ac.currentTime, 0.04, 'square', 0.05); },
    buzz() { const t = ac.currentTime; tone(150, t, 0.35, 'sawtooth', 0.14); tone(110, t + 0.02, 0.4, 'square', 0.08); },
    sting() { const t = ac.currentTime; tone(110, t, 1.2, 'sawtooth', 0.12); tone(116.5, t, 1.2, 'sawtooth', 0.1); tone(164.8, t + 0.3, 1.2, 'triangle', 0.1); },
    drumroll() {
      const t = ac.currentTime; let at = 0, gap = 0.11;
      while (at < 1.8) { noise(t + at, 0.07, 0.14 + at * 0.1, 220 + at * 80, 0.7); tone(95, t + at, 0.08, 'sine', 0.2); at += gap; gap = Math.max(0.03, gap * 0.93); }
      noise(t + 1.85, 0.5, 0.25, 4000, 0.5); tone(70, t + 1.85, 0.5, 'sine', 0.4); tone(1568, t + 1.9, 0.9, 'triangle', 0.12);
    },
    fanfare() {
      const t = ac.currentTime;
      [[523, 0], [659, 0.14], [784, 0.28], [1047, 0.44], [784, 0.7], [1047, 0.84], [1319, 1.0]].forEach(([f, d]) => { tone(f, t + d, 0.45, 'triangle', 0.18); tone(f * 2, t + d, 0.3, 'sine', 0.05); });
      for (let i = 0; i < 10; i++) noise(t + 1.0 + i * 0.05, 0.06, 0.05, 7000, 8);
    },
    whoosh() { const t = ac.currentTime; noise(t, 0.5, 0.08, 1200, 0.6); },
  };
  JJ.sound = {
    play(name) { if (muted) return; if (!ensure()) return; if (ac.state !== 'running') return; (S[name] || S.pop)(); },
    get muted() { return muted; },
    setMuted(m) { muted = m; localStorage.setItem('jj-muted', m ? '1' : '0'); if (master) master.gain.value = m ? 0 : 0.7; },
    unlock: () => { ensure(); unlockHint(); },
  };
  unlockHint();
})();
