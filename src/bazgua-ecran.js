/* ================= Bazgua : écran et déroulement ================= */
let pickB = [];
const labB = p => who(p) === 'Toi' ? ['Tu', 'as', 's'] : [who(p), 'a', ''];
function layoutB(stagger) {
  $('board').classList.add('bzon');
  const B = $('board'), W = B.clientWidth, H = B.clientHeight, R = 1.485, N = g.hands.length, tags = [], spots = new Map();
  const low1 = H < 400, hw = Math.min(H * (low1 ? .33 : .25) / R, W * .235, 150), hh = hw * R, sh = Math.min(H * .14, 92), sw = sh / R, hy = H - hh - 12, mid = W / 2;
  const put = (c, x, y, w, o) => spots.set(c, { x, y, w, r: 0, z: 1, ...o });
  const seats3 = { 2: [[.5, 0]], 3: [[.25, 0], [.75, 0]], 4: [[0, 1], [.5, 0], [1, 1]] }[N];
  g.hands.forEach((h, p) => {
    const rel = (p - view + N) % N, n = h.length, up = g.open || g.shown?.[p], seen = c => !!g.vis?.includes(c);
    if (!rel) {
      const room = Math.min(W - 24, hw * 6), st = n > 1 ? Math.min(hw + 7, (room - hw) / (n - 1)) : 0;
      h.forEach((c, i) => put(c, mid + (i - (n - 1) / 2) * st - hw / 2, hy, hw, { up: up || !hide || seen(c), z: 200 + i, mine: !hide }));
      return;
    }
    const [fx, side] = seats3[rel - 1], badge = g.baz[p] ? ` <b>Bazgua ${g.bazVal}</b>` : g.done[p] && !up ? ' (prêt)' : '';
    let tx, ty;
    if (side) {
      const w = sw * .8, dy = Math.min(sh * .34, H * .2 / Math.max(n - 1, 1)), x = fx ? W - 6 - w : 6, y = H * .3;
      h.forEach((c, i) => put(c, x, y + (i - (n - 1) / 2) * dy - w * R / 2, w, { up: up || seen(c), z: 20 + i })); tx = fx ? W - 58 : 58; ty = y + (n ? (n - 1) / 2 * dy : 0) + w * R / 2 + 14;
    } else {
      const st = Math.min(sw * .62, (W / (N === 3 ? 2 : 1.9) - sw - 14) / Math.max(n - 1, 1)); tx = W * fx; ty = sh + 16;
      h.forEach((c, i) => put(c, tx + (i - (n - 1) / 2) * st - sw / 2, 8, sw, { up: up || seen(c), z: 20 + i }));
    }
    tags.push(`<span class="tag ${g.turn === p && g.phase === 'play' ? 'on' : ''}" style="left:${tx}px;top:${ty}px">${who(p)}${N > 2 ? ' · ' + g.scores[p] : ''}${badge}</span>`);
  });
  const dw = Math.min(hw * .8, 84), dy = low1 ? sh + 34 : Math.max(sh + 40, (sh + 30 + hy - 146) / 2 - dw * R / 2);
  g.deck.forEach((c, i) => put(c, mid - dw - 6 + i * .12, dy - i * .12, dw, { z: i }));
  g.out.forEach((c, i) => put(c, mid + 8 + Math.min(i, 8) * .5, dy - Math.min(i, 8) * .5, dw, { z: i, r: c * 7 % 9 - 4 }));
  if (g.deck.length) tags.push(`<span class="pc" style="left:${mid - 6 - dw / 2}px;top:${dy + dw * R + 4}px">${g.deck.length}</span>`);
  let k = 0;
  for (const [c, s] of spots) {
    const e = el[c], key = [s.x, s.y, s.w].map(Math.round).join(), mine = s.mine && !busy && canB(g, 'change');
    e.style.transitionDelay = stagger && e.dataset.k !== key && !still && !g.deck.includes(c) ? k++ * 40 + 'ms' : ''; e.dataset.k = key;
    e.style.cssText += `;--x:${s.x}px;--y:${s.y}px;--w:${s.w}px;--r:${s.r}deg;z-index:${s.z}`;
    e.className = 'card' + (s.up ? ' up' : '') + (mine ? ' mine' : '') + (c === JOKER ? ' jok' : '') + (pickB.includes(c) ? ' sel' : '');
    e.tabIndex = mine ? 0 : -1; e.setAttribute('aria-label', s.up ? name(c) : 'Carte cachée');
  }
  $('tags').innerHTML = tags.join('');
  const opp = (view + 1) % N, P = PEOPLE[g.mode];
  $('s0').innerHTML = `${avatar(P[N > 2 ? 0 : 0][1])}<span>${who(0)}</span><strong>${g.scores[0]}</strong>`;
  $('s1').innerHTML = N === 2 ? `${avatar(P[1][1])}<span>${who(1)}</span><strong>${g.scores[1]}</strong>` : `<span>pour gagner</span><strong>${g.target}</strong>`;
  $('s0').className = 'side' + (g.phase === 'play' && g.turn === 0 ? ' on' : ''); $('s1').className = 'side' + (N === 2 && g.phase === 'play' && g.turn === 1 ? ' on' : '');
  const A = $('act'); A.className = 'bz';
  A.style.cssText = low1 ? `top:${sh + 30}px;height:${hy - sh - 34}px;left:${mid + dw + 24}px;right:8px` : `top:${hy - 144}px;height:128px`;
  if (busy) { A.innerHTML = msg ? `<p>${msg}</p>` : ''; return; }
  const h = g.hands[g.turn], R1 = bestRead(h, g.jv), J = hasJ(h), v = low(h);
  const b = (a, txt, cls = '') => `<button class="go ${cls}" data-b="${a}">${txt}</button>`;
  const info = !g.play ? `Total <b>${v}</b>${J ? ', joker compté 1' : ''}`
    : `Total <b>${R1.total}</b> sur 31${J ? ` (joker = ${rval(R1.as)}${g.jv == null ? ', pas encore fixé' : ''})` : ''}${g.baz[g.turn] ? ' · bazgua +2' : ''}${R1.cmb ? ` · combinaison +${R1.cmb}` : ''}`;
  const tip = g.after ? 'Tu as une bazgua ! Annonce-la, ou passe la main' : canB(g, 'baz') ? 'Annonce ta bazgua, ou touche des cartes à changer' : canB(g, 'change') ? 'Touche les cartes à changer si tu veux, ou joue' : '';
  A.innerHTML = `<p>${msg ? msg + '<br>' : ''}${info}${tip && !pickB.length && (!low1 || g.after) ? `<br><small>${tip}</small>` : ''}</p><div>` +
    (pickB.length ? b('change', `Changer ${pickB.length} carte${pickB.length > 1 ? 's' : ''}`) + b('none', 'Annuler', 'alt')
      : (canB(g, 'baz') ? b('baz', J ? 'Bazgua !' : `Bazgua de ${v} !`, 'gold') : '') + (canB(g, 'pass') ? b('pass', 'Passer', 'alt') : '')
        + (canB(g, 'play') && !canB(g, 'baz') ? b('play', 'Jouer sans bazgua') : '') + (canB(g, 'card') ? b('card', 'Une carte') : '') + (canB(g, 'stop') ? b('stop', "Je m'arrête", 'alt') : '')) + '</div>';
}

async function loopB() {
  const t = ++run; busy = true; pickB = [];
  if (g.phase === 'draw') {   // qui sert en premier : la plus grande carte
    let tied = g.scores.map((_, i) => i);
    while (true) {
      msg = tied.length < g.scores.length ? 'Égalité, on retire' : 'On tire pour savoir qui sert'; g.hands = g.scores.map(() => []); g.open = true; layoutB(); await sleep(600); if (t !== run) return;
      for (const p of tied) g.hands[p] = [g.deck.pop()]; snd('card'); layoutB(true); await sleep(1300); if (t !== run) return;
      const top = Math.max(...tied.map(p => val(g.hands[p][0]))); g.out.push(...g.hands.flat()); tied = tied.filter(p => val(g.hands[p][0]) === top);
      if (tied.length < 2) break;
    }
    const w = tied[0]; msg = who(w) === 'Toi' ? 'Ta carte est la plus grande : tu sers' : `${who(w)} a la plus grande carte et sert`; g.out = []; layoutB(); await sleep(1700); if (t !== run) return;
    g.dealer = w; newDealB(g); hide = g.mode === 'duo';
  }
  if (g.phase === 'serve') {
    const n = g.scores.length; msg = who(g.dealer) === 'Toi' ? 'Tu sers' : who(g.dealer) + ' sert'; hide = g.mode === 'duo'; layoutB(); await sleep(500); if (t !== run) return;
    for (let i = 0; i < 3 * n; i++) { g.hands[(g.dealer + 1 + i) % n].push(g.deck.pop()); snd('card'); layoutB(); await sleep(170); if (t !== run) return; }
    g.phase = 'play'; msg = ''; await sleep(300); if (t !== run) return;
    const order = [g.turn, 1 - g.turn];
    for (const p of order) g.end || checkB(g, p);
    if (g.end) { msg = stopMsg(); (g.shown ||= {})[g.end.p] = true; boom('Tiercé !'); layoutB(); await sleep(2200); if (t !== run) return; }
    else { const p = order.find(p => isBaz(g.hands[p])); if (p != null) { await sayB(p, t); if (t !== run) return; } }   // bazgua dès le service
  }
  save();
  if (g.done.every(Boolean)) return endB(t);
  if (human(g.turn)) {
    if (g.mode === 'duo' && (hide || view !== g.turn)) {
      hide = true; const last = msg; view = g.turn; layoutB(); await sleep(400); if (t !== run) return;
      return show(`<h2>Au tour de ${who(view)}</h2><p>${last ? last + '. ' : ''}Passe l'écran, puis montre les cartes.</p><div class="row"><button class="go" data-a="reveal">Montrer mes cartes</button></div>`, true);
    }
    return myTurnB();
  }
  layoutB(); await sleep(900); if (t !== run) return;
  await actB(thinkB(g, g.level), t);
}
function myTurnB() { hide = busy = false; pickB = []; layoutB(); }

const stopMsg = () => { const { why, p } = g.end, me = who(p) === 'Toi', S = me ? 'Tu as' : who(p) + ' a'; return why === 'bust' ? `Dkhoul ! ${me ? 'Tu dépasses' : who(p) + ' dépasse'} 31 avec ${low(g.hands[p], g.jv)} : 1 point de pénalité` : why === 'four' ? S + ' 4 cartes pareilles : 12 points' : S + ' un tiercé : 6 points'; };
// le joueur fixe la valeur de son joker pour sa bazgua (v : bazgua de l'autre, à battre)
const askJoker = (p, v) => new Promise(ok => {
  const h = g.hands[p];
  show(`<h2>${who(p) === 'Toi' ? 'Ton joker' : who(p) + ', ton joker'}</h2><p>${v != null ? `L'autre annonce ${v}. ` : ''}Tu as une bazgua avec le 7 de carreau. Choisis sa valeur : elle ne changera plus de la manche.</p><span class="mini big">${h.map(mini).join('')}</span>
    <div class="row">${jokerRanks(h).map(r => `<button class="go ${r ? 'alt' : ''}" data-j="${r}">${rval(r)} : bazgua de ${low(h, r)}${reads(h, r)[0].cmb ? ', avec une paire' : ''}</button>`).join('')}</div>`, true);
  $('dlgIn').onclick = e => { const b = e.target.closest('[data-j]'); if (b) { $('dlgIn').onclick = null; close(); ok(+b.dataset.j); } };
});
// annonce de p, réponse de l'autre, puis le gagnant montre ses cartes
async function sayB(p, t) {
  const me = x => who(x) === 'Toi', q = 1 - p, has = isBaz(g.hands[q]), joker = async (x, v) => { if (hasJ(g.hands[x])) g.jv = human(x) ? await askJoker(x, v) : botJoker(g.hands[x], v); };
  await joker(p); if (t !== run) return;
  const v = low(g.hands[p], g.jv);
  msg = `${me(p) ? 'Tu annonces' : who(p) + ' annonce'} une bazgua de ${v}`; boom(`Bazgua : ${v} !`); layoutB(); await sleep(1600); if (t !== run) return;
  if (has) await joker(q, v); if (t !== run) return;
  const w = duelB(g, p), v2 = low(g.hands[q], g.jv), eq = has && v2 === v;
  msg = !has ? `${me(q) ? "Tu n'as" : who(q) + " n'a"} pas de bazgua` : `${me(q) ? 'Tu as' : who(q) + ' a'} ${eq ? `aussi ${v2} : le premier servi gagne` : w === q ? `mieux : bazgua de ${v2}` : `${v2} : pas mieux`}`;
  layoutB(); await sleep(1700); if (t !== run) return;
  openB(g, w); snd('chk'); msg = `${me(w) ? 'Tu marques 2 points et montres tes' : who(w) + ' marque 2 points et montre ses'} cartes`; layoutB(); await sleep(1900);
}
async function actB(a, t) {
  const p = g.turn, q = 1 - p, [S] = labB(p), me = S === 'Tu', v = (tu, il) => `${S} ${me ? tu : il}`, n = a.cards?.length;
  busy = true; pickB = [];
  if (a.t === 'baz') { await sayB(p, t); if (t === run) loopB(); return; }
  applyB(g, a);
  msg = { change: `${v('changes', 'change')} ${n} carte${n > 1 ? 's' : ''}`, pass: v('passes', 'passe'), play: v('joues', 'joue') + ' sans bazgua', card: v('demandes', 'demande') + ' une carte', stop: v("t'arrêtes", "s'arrête") }[a.t];
  const nc = g.hands[p].at(-1), open1 = a.t === 'card' && g.vis.includes(nc);
  if (open1) msg += `, découverte : ${name(nc)}`;
  if (g.end) { msg = stopMsg(); (g.shown ||= {})[p] = true; if (g.end.why !== 'bust') boom(g.end.why === 'four' ? 'Carré !' : 'Tiercé !'); }
  if (a.t === 'change' || a.t === 'card') snd('card');
  layoutB(true); await sleep(g.end ? 2200 : open1 ? 1500 : 900); if (t !== run) return;
  if (a.t === 'play' && isBaz(g.hands[q])) { await sayB(q, t); if (t !== run) return; }   // l'autre avait une bazgua
  if (g.turn === p && !g.done[p] && human(p)) { msg = ''; save(); return myTurnB(); }   // il continue son tour
  loopB();
}

async function endB(t) {
  g.open = true; hide = false; g.phase = 'end'; msg = 'On montre les cartes'; layoutB(true); snd('card'); await sleep(1800); if (t !== run) return;
  const rs = countB(g); g.scores = g.scores.map((s, i) => s + rs[i].pts); msg = ''; layoutB();
  const top = Math.max(...g.scores), ws = g.scores.flatMap((s, i) => s === top ? [i] : []), over = top >= g.target && ws.length === 1, w = ws[0];
  if (over && human(w)) snd('chk');
  const jk = r => r.as != null ? ` (joker = ${RANKS[r.as].replace(/^(le |la |l')/, '')})` : '';
  const what = r => r.bust ? `Dkhoul (${r.total}) : tout est perdu, et 1 point de pénalité` : [`Total ${r.total}${jk(r)}`, r.out && 'rien ne compte', !r.out && r.baz && 'bazgua +2', !r.out && r.cmb && `${r.cmb === 12 ? '4 cartes' : r.cmb === 6 ? 'brelan' : r.cmb > 6 ? 'brelan et paires' : 'paire' + (r.cmb > 1 ? 's' : '')} +${r.cmb}`, !r.out && r.hs && 'lihssab +1', !r.out && r.b31 && '31 pile +2'].filter(Boolean).join(', ');
  show(`<h2>${!over ? 'Fin de la manche' : who(w) === 'Toi' ? 'Tu as gagné !' : who(w) + ' gagne la partie'}</h2>
    <table class="bzt"><thead><tr><th>Joueur</th><th>Manche</th><th>Sur ${g.target}</th></tr></thead><tbody>${rs.map((r, p) => `<tr><td><b>${who(p)}</b><span class="mini">${g.hands[p].map(mini).join('')}</span><small>${what(r)}</small></td><td class="${r.pts > 0 ? 'w' : ''}">${r.pts < 0 ? '−' + -r.pts : '+' + r.pts}</td><td><b>${g.scores[p]}</b></td></tr>`).join('')}</tbody></table>
    ${g.end ? `<p>${stopMsg()}.</p>` : rs[0].total === rs[1].total && rs[0].total < LIMIT ? `<p>Égalité à ${rs[0].total} : le premier servi marque le point.</p>` : ''}
    <div class="row">${over ? '<button class="go" data-a="again">Rejouer</button><button class="go alt" data-a="finish">Accueil</button>' : '<button class="go" data-a="next">Manche suivante</button>'}</div>`, true);
}
function clickB(e) {
  const b = e.target.closest('[data-b]')?.dataset.b, k = e.target.closest('.card.mine');
  if (b === 'none') { pickB = []; return layoutB(); }
  if (b) return canB(g, b) && actB(b === 'change' ? { t: b, cards: pickB } : { t: b }, run);
  if (k) toggleB(+k.id.slice(1));
}
function toggleB(c) {
  if (busy || c == null || !canB(g, 'change')) return;
  if (pickB.includes(c)) pickB = pickB.filter(x => x !== c); else if (pickB.length < g.deck.length) pickB = [...pickB, c];
  snd('card'); layoutB();
}
const RULES_B = `<h2>Règles de la bazgua</h2>
<p>À deux, avec les cartes de la chkobba. Le premier à 31 points gagne la partie. De l'as au 7, une carte vaut son chiffre. Les personnages (${FR ? 'D, V, R' : 'Q, V, K'}), les hchich, valent 10. Le <b>7 de carreau</b> est un joker : il peut remplacer n'importe quelle carte.</p>
<h3>Le service</h3><p>Chacun tire une carte : la plus grande sert en premier, puis on sert chacun son tour. Chacun reçoit 3 cartes cachées, une à la fois. <b>Tiercé</b> (3 cartes pareilles, joker compris) : 6 points, et on passe à la manche suivante.</p>
<h3>Phase 1 : la bazgua</h3>
<ul><li>Tu as une bazgua si tes 3 cartes font 9 ou moins. Si quelqu'un en a une dès le service, elle est annoncée tout de suite.</li>
<li>Sinon, à tour de rôle, tu peux changer 1, 2 ou 3 cartes si tu veux, ou jouer sans bazgua. Quand un joueur joue, l'autre annonce sa bazgua s'il en a une.</li>
<li>Quand un joueur annonce, les changements s'arrêtent et l'autre répond : la plus petite bazgua gagne 2 points. À égalité, c'est le premier servi. Le gagnant montre ses 3 cartes.</li></ul>
<h3>Phase 2 : s'approcher de 31</h3>
<ul><li>Le premier servi demande ses cartes, une par une, puis s'arrête. Ensuite, c'est à l'autre.</li>
<li>La première carte demandée est découverte, les suivantes restent cachées.</li>
<li><b>Dkhoul</b> : au-dessus de 31, tu perds tous tes points de la manche et 1 point de pénalité. La manche s'arrête et l'autre compte les siens.</li></ul>
<h3>Le joker</h3><p>Si tu t'en sers pour une bazgua, tu choisis sa valeur en l'annonçant et elle ne change plus. Sinon, il prend la meilleure valeur à la fin de la manche.</p>
<h3>Les points</h3>
<ul><li><b>Bazgua</b> : 2</li><li><b>Paire</b> : 1</li><li><b>Brelan</b> : 6</li><li><b>Carré</b>, 4 cartes pareilles sans dépasser 31 : 12, plus ta bazgua. L'autre ne marque rien et la manche s'arrête.</li><li><b>31 pile</b> : 2</li><li><b>Lihssab</b>, si personne n'a 31, le total le plus haut : 1. À égalité, le premier servi.</li></ul>
<p>Deux rois font une paire, mais pas un roi et une dame.</p>
<h3>Commandes</h3><p>Au clavier, 1, 2 et 3 choisissent les cartes à changer.</p>
<div class="row"><button class="go" data-a="close">Compris</button></div>`;
