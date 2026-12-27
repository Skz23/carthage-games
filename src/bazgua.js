/* ---------- Bazgua : moteur (pur) ---------- */
// À deux. Phase 1 : chercher la bazgua (3 cartes à 9 ou moins), changements libres. Phase 2 (g.play) : s'approcher de 31.
// Les personnages (hchich) valent 10. Le 7 de carreau est un joker ; g.jv est son rang une fois choisi (null = pas encore), il ne change plus ensuite.
const LIMIT = 31, JOKER = 26, RESERVE = 10, PTS = { baz: 2, pair: 1, three: 6, four: 12, hs: 1, b31: 2, dkhoul: -1 };
const rval = r => r >= 7 ? 10 : r + 1, bval = c => rval(c % 10);
const fixed = h => h.filter(c => c !== JOKER), hasJ = h => h.includes(JOKER);
const low = (h, jv = null) => fixed(h).reduce((s, c) => s + bval(c), 0) + (hasJ(h) ? rval(jv ?? 0) : 0);   // joker pas encore choisi : compté 1
const isBaz = h => h.length === 3 && low(h) <= 9;
const firstB = g => 1 - g.dealer;   // le premier servi
// toutes les lectures possibles d'une main : total, points de combinaison, rang du joker
function reads(h, jv = null) {
  const n = Array(10).fill(0), f = fixed(h), base = f.reduce((s, c) => s + bval(c), 0); for (const c of f) n[c % 10]++;
  const pts = () => n.reduce((s, k) => s + [0, 0, PTS.pair, PTS.three, PTS.four][k], 0);
  if (!hasJ(h)) return [{ total: base, cmb: pts(), max: Math.max(...n), as: null }];
  return (jv != null ? [jv] : [...n.keys()]).map(r => { n[r]++; const o = { total: base + rval(r), cmb: pts(), max: Math.max(...n), as: r }; n[r]--; return o; });
}
const fits = (h, jv) => reads(h, jv).filter(r => r.total <= LIMIT);
const bestRead = (h, jv, rival = null) => fits(h, jv).map(r => ({ ...r, hs: rival != null && r.total > rival && r.total < LIMIT ? PTS.hs : 0, b31: r.total === LIMIT ? PTS.b31 : 0 }))
  .sort((a, b) => b.cmb + b.hs + b.b31 - a.cmb - a.hs - a.b31 || b.total - a.total)[0];

function newDealB(g) {
  Object.assign(g, { v: 3, deck: shuffle([...Array(40).keys()]), out: [], hands: [[], []], baz: [false, false], done: [false, false], ch: [0, 0], vis: [], jv: null, play: false, after: false, end: null, bazVal: null, open: false, phase: 'serve', turn: firstB(g) });
}
function canB(g, t) {
  const h = g.hands[g.turn];
  if (g.done[g.turn]) return false;
  if (t === 'baz') return !g.play && isBaz(h);
  if (t === 'pass') return g.after;
  if (t === 'change') return !g.play && !g.after && g.deck.length > RESERVE;
  if (t === 'play') return !g.play && !g.after;
  return g.play && (t === 'stop' || g.deck.length > 0);
}
// p annonce : la plus petite bazgua gagne ; à égalité, le premier servi
function duelB(g, p) {
  const q = 1 - p, a = low(g.hands[p], g.jv), b = low(g.hands[q], g.jv);
  if (!isBaz(g.hands[q]) || b > a) return p;
  return b < a ? q : firstB(g);
}
function openB(g, w = null) {   // la phase 2 commence, avec ou sans gagnant de la bazgua
  if (w != null) { g.baz[w] = true; g.bazVal = low(g.hands[w], g.jv); g.vis.push(...g.hands[w]); }
  g.play = true; g.after = false; g.turn = firstB(g);
}
function checkB(g, p) {
  const h = g.hands[p], ok = fits(h, g.jv), why = !ok.length ? 'bust' : ok.some(r => r.max === 4) ? 'four' : h.length === 3 && ok.some(r => r.max === 3) ? 'three' : null;
  if (why) { g.end = { why, p }; g.done = [true, true]; }
  return g.end;
}
// valeurs possibles du joker pour une bazgua, et choix de l'ordinateur (v : bazgua à battre)
const jokerRanks = h => [...Array(10).keys()].filter(r => low(h, r) <= 9);
function botJoker(h, v = null) { const ok = jokerRanks(h), pair = ok.find(r => reads(h, r)[0].cmb); return pair != null && low(h, pair) <= (v == null ? 5 : v - 1) ? pair : 0; }
// a : {t:'change', cards} | {t:'pass'} | {t:'play'} | {t:'card'} | {t:'stop'} ; l'annonce passe par duelB puis openB
function applyB(g, a) {
  const p = g.turn, q = 1 - p, h = g.hands[p];
  if (a.t === 'pass') { g.after = false; g.turn = q; return; }
  if (a.t === 'play') return openB(g);
  if (a.t === 'change') {
    for (const c of a.cards) { h[h.indexOf(c)] = g.deck.pop(); g.out.push(c); }
    g.ch[p]++; if (checkB(g, p)) return;
    if (isBaz(h)) g.after = true; else g.turn = q;
    return;
  }
  if (a.t === 'card') {
    const c = g.deck.pop(); h.push(c);
    if (h.length === 4) g.vis.push(c);   // seule la première carte demandée est découverte
    if (checkB(g, p) || low(h, g.jv) < LIMIT) return;
  }
  g.done[p] = true; if (!g.done[q]) g.turn = q;
}
function countB(g) {
  const e = g.end, H = g.hands, jv = g.jv;
  const row = (p, r, x) => { const o = { total: 0, bust: false, baz: g.baz[p] ? PTS.baz : 0, cmb: 0, hs: 0, b31: 0, as: null, ...r, ...x }; o.pts = o.bust ? PTS.dkhoul : o.out ? 0 : o.baz + o.cmb + o.hs + o.b31; return o; };
  if (e && e.why !== 'bust') return [0, 1].map(p => p === e.p
    ? row(p, fits(H[p], jv).find(r => r.max === (e.why === 'four' ? 4 : 3)), { cmb: PTS[e.why], hs: 0, b31: 0 }) : row(p, bestRead(H[p], jv), { out: true }));
  if (e) return [0, 1].map(p => p === e.p ? row(p, { total: low(H[p], jv) }, { bust: true }) : row(p, bestRead(H[p], jv, -1)));
  const j = hasJ(H[0]) ? 0 : 1, half = p => p === firstB(g) ? .5 : 0,   // à égalité, le premier servi marque
    fix = bestRead(H[1 - j], jv), jr = bestRead(H[j], jv, fix.total - half(j)), out = [];   // un seul joueur peut avoir le joker
  out[j] = row(j, jr); out[1 - j] = row(1 - j, fix, { hs: fix.total + half(1 - j) > jr.total && fix.total < LIMIT ? PTS.hs : 0 }); return out;
}
// L'ordinateur ne connaît que ses cartes et celles qui sont découvertes.
function thinkB(g, level) {
  const p = g.turn, q = 1 - p, h = g.hands[p], jv = g.jv, pool = [...Array(40).keys()].filter(c => !h.includes(c) && !g.vis.includes(c));
  if (canB(g, 'baz')) return { t: 'baz' };
  if (!g.play) {
    const worth = x => reads(x).some(r => r.max === 3) ? 6 : isBaz(x) ? 2.3 - low(x) * .08 : 0;
    if (canB(g, 'change') && g.ch[p] < [2, 4, 8][level]) {
      if (level === 0) return { t: 'change', cards: [h[Math.random() * 3 | 0]] };
      let best = h, bs = -1;
      for (let m = 1; m < 8; m++) {
        const cards = h.filter((_, i) => m >> i & 1), keep = h.filter((_, i) => !(m >> i & 1)); let s = 0; const N = 120;
        if (cards.includes(JOKER)) continue;
        for (let k = 0; k < N; k++) { const x = [...keep]; while (x.length < 3) { const c = pool[Math.random() * pool.length | 0]; if (!x.includes(c)) x.push(c); } s += worth(x); }
        if (s / N > bs) bs = s / N, best = cards;
      }
      return { t: 'change', cards: best };
    }
    return { t: 'play' };
  }
  if (!canB(g, 'card')) return { t: 'stop' };
  if (level === 0) return { t: bestRead(h, jv).total < 14 + Math.random() * 15 ? 'card' : 'stop' };   // facile : s'arrête un peu au hasard
  const known = g.done[q] && g.hands[q].every(c => g.vis.includes(c)) ? bestRead(g.hands[q], jv).total : null, base = g.baz[p] ? PTS.baz : 0;
  const stay = x => { const f = fits(x, jv); if (!f.length) return PTS.dkhoul - PTS.hs; return base + Math.max(...f.map(r => r.cmb + (r.total === LIMIT ? PTS.b31 : known != null ? (r.total > known ? 1 : 0) : Math.max(0, (r.total - 15) / 16) ** 1.7))); };
  const cnt = Array(10).fill(0); let jk = 0; for (const c of pool) c === JOKER ? jk = 1 : cnt[c % 10]++;
  const ev = (x, d) => {
    const s = stay(x); if (!d || !fits(x, jv).length) return s; let e = 0, n = jk; for (const k of cnt) n += k;
    for (let r = 0; r < 10; r++) if (cnt[r]) { cnt[r]--; const y = [...x, r]; e += (cnt[r] + 1) / n * (fits(y, jv).some(z => z.max === 4) ? base + 13 : ev(y, d - 1)); cnt[r]++; }
    if (jk) { jk = 0; e += ev([...x, JOKER], 0) / n; jk = 1; }
    return Math.max(s, e);
  };
  return { t: ev(h, level === 2 ? 3 : 2) > stay(h) + 1e-9 ? 'card' : 'stop' };
}
