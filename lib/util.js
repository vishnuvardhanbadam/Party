'use strict';
const rand = (n) => Math.floor(Math.random() * n);
const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = rand(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pick = (a) => a[rand(a.length)];
const norm = (s) => String(s || '').toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9 ]/g, '').replace(/\b(the|a|an|my|of|to|some)\b/g, ' ').replace(/\s+/g, ' ').trim();
function lev(a, b) {
  if (a === b) return 0;
  const m = a.length, n = b.length;
  if (!m) return n; if (!n) return m;
  let prev = Array.from({ length: n + 1 }, (_, i) => i);
  for (let i = 1; i <= m; i++) {
    const cur = [i];
    for (let j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[n];
}
// crude singularizer so "presents" == "present"
const stem = (w) => w.replace(/ies$/, 'y').replace(/(ss)$/, '$1').replace(/([^s])s$/, '$1');
const key = (s) => norm(s).split(' ').map(stem).join(' ');
const similar = (a, b) => {
  const x = key(a), y = key(b);
  if (!x || !y) return false;
  if (x === y) return true;
  const xs = x.replace(/ /g, ''), ys = y.replace(/ /g, '');
  if (xs === ys) return true;
  const tol = Math.max(xs.length, ys.length) >= 9 ? 2 : Math.max(xs.length, ys.length) >= 5 ? 1 : 0;
  return lev(xs, ys) <= tol;
};
// deck cycling: never repeat until exhausted
function deck(items) { let q = []; return () => { if (!q.length) q = shuffle(items); return q.pop(); }; }
module.exports = { rand, shuffle, pick, norm, lev, key, similar, deck };
