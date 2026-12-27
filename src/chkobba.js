/* ---------- Moteur (pur) ---------- */
// carte = couleur*10 + (valeur-1) ; couleurs : 0 épée, 1 cœur, 2 carreau, 3 trèfle ; Q=8, V=9, K=10
const val = c => c % 10 + 1, suit = c => c / 10 | 0, SEPT = 26;
const shuffle = a => { for (let i = a.length; i > 1;) { const j = Math.random() * i-- | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };

// Toutes les prises possibles. Une carte de même valeur a priorité sur les sommes.
function options(card, table) {
  const v = val(card), same = table.filter(c => val(c) === v);
  if (same.length) return same.map(c => [c]);
  const out = [];
  (function go(i, left, pick) {
    if (!left) return out.push(pick);
    for (; i < table.length; i++) if (val(table[i]) <= left) go(i + 1, left - val(table[i]), [...pick, table[i]]);
  })(0, v, []);
  return out;
}

const seats = g => g.mode === '2v2' ? 4 : 2, team = p => p % 2;

function newDeal(g) {
  do { g.deck = shuffle([...Array(40).keys()]); g.table = g.deck.slice(-4); }
  while ([...Array(10).keys()].some(v => g.table.filter(c => c % 10 === v).length > 2));
  g.deck.length = 36;
  g.hands = Array.from({ length: seats(g) }, () => []);
  g.piles = [[], []]; g.chk = [0, 0]; g.last = null; g.turn = (g.dealer + 1) % seats(g);
}
function dealHands(g) { for (let k = 0; k < 3; k++) for (let i = 1; i <= seats(g); i++) g.hands[(g.dealer + i) % seats(g)].push(g.deck.pop()); }

// Joue une carte ; renvoie true si c'est une chkobba.
function applyMove(g, card, take) {
  const p = g.turn, t = team(p);
  g.hands[p] = g.hands[p].filter(c => c !== card);
  let chk = false;
  if (take.length) {
    g.table = g.table.filter(c => !take.includes(c));
    g.piles[t].push(card, ...take); g.last = t;
    const fin = !g.deck.length && g.hands.every(h => !h.length);
    if (!g.table.length && !fin) { g.chk[t]++; chk = true; }
  } else g.table.push(card);
  g.turn = (p + 1) % seats(g);
  return chk;
}

function count(g) {
  const n = f => g.piles.map(p => p.filter(f).length), win = ([a, b]) => a === b ? null : a > b ? 0 : 1;
  const cards = n(() => true), din = n(c => suit(c) === 2), s7 = n(c => val(c) === 7), s6 = n(c => val(c) === 6);
  const tie = s7[0] === s7[1];
  const rows = [
    ['Karta', 'le plus de cartes', cards, win(cards)],
    ['Dinari', 'le plus de carreaux', din, win(din)],
    ['Bermila', tie ? 'égalité de 7, on compte les 6' : 'le plus de 7', tie ? s6 : s7, tie ? win(s6) : win(s7)],
    ['Sept el haya', 'le 7 de carreau', n(c => c === SEPT), win(n(c => c === SEPT))]
  ];
  const pts = [0, 1].map(t => rows.filter(r => r[3] === t).length + g.chk[t]);
  return { rows, pts };
}

/* ---------- Ordinateur ---------- */
const worth = c => .09 + (suit(c) === 2 ? .2 : 0) + (val(c) === 7 ? .5 : val(c) === 6 ? .14 : 0) + (c === SEPT ? 1 : 0);
const gain = (card, take, left, fin) => take.length ? worth(card) + take.reduce((s, c) => s + worth(c), 0) + (left || fin ? 0 : 1.1) : 0;
function bestReply(hand, table, fin) {
  let b = 0;
  for (const c of hand) for (const o of options(c, table)) b = Math.max(b, gain(c, o, table.length - o.length, fin));
  return b;
}
function think(g, level) {
  const me = g.turn, hand = g.hands[me], moves = [];
  for (const c of hand) { const os = options(c, g.table); for (const o of os.length ? os : [[]]) moves.push([c, o]); }
  if (level === 0 && Math.random() < .35) return moves[Math.random() * moves.length | 0];
  // Cartes que ce joueur n'a pas vues : il ne regarde jamais les mains adverses.
  const seen = new Set([...hand, ...g.table, ...g.piles[0], ...g.piles[1]]);
  const unseen = [...Array(40).keys()].filter(c => !seen.has(c)), nx = (me + 1) % seats(g), n = g.hands[nx].length;
  const samples = level === 2 ? Array.from({ length: 60 }, () => shuffle([...unseen]).slice(0, n)) : [];
  const total = g.hands.reduce((s, h) => s + h.length, 0);
  let best, bs = -1e9;
  for (const [c, o] of moves) {
    const after = o.length ? g.table.filter(x => !o.includes(x)) : [...g.table, c];
    let s = gain(c, o, after.length, !g.deck.length && total === 1) + Math.random() * (level ? .01 : .5);
    if (!o.length) s -= worth(c) * .6;
    if (level === 1) { const sum = after.reduce((a, x) => a + val(x), 0); if (after.length && sum <= 10) s -= .35; }
    if (level === 2 && n) s -= samples.reduce((a, h) => a + bestReply(h, after, !g.deck.length && total === 2), 0) / samples.length * .85;
    if (s > bs) bs = s, best = [c, o];
  }
  return best;
}
