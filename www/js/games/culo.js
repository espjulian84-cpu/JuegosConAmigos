import { clone, fail, pushLog, esc, PLAYER_COLORS } from '../util.js';
import { chipsHTML, logHTML } from './common.js';
import { deckES, cardES, nameES, RANK_NAME_ES } from './cards.js';

// El Culo (o presidente): échate cartas iguales más altas que las de la mesa y quédate sin cartas el primero.
// El primero en acabar es el Presi; el último, el Culo, que en la siguiente mano le da su mejor carta.
const ORDER = [3, 4, 5, 6, 7, 10, 11, 12, 1, 2]; // de menos a más: el 2 es la más alta
const pw = (c) => ORDER.indexOf(c.r);
const sortHand = (h) => h.sort((a, b) => pw(a) - pw(b) || a.s.localeCompare(b.s));
const rname = (r, n) => { const b = RANK_NAME_ES[r] || String(r); if (n === 1) return b; return { as: 'ases', sota: 'sotas', caballo: 'caballos', rey: 'reyes' }[b] || `${b}s`; };
const TITLES = (n) => (n === 2 ? ['👑 Presi', '🍑 Culo'] : n === 3 ? ['👑 Presi', '😐 Neutro', '🍑 Culo'] : ['👑 Presi', '🎩 Vice', ...Array(n - 4).fill('😐 Neutro'), '💩 Vicecu', '🍑 Culo']);

function deal(s) {
  const deck = deckES();
  s.hands = Array.from({ length: s.n }, () => []);
  deck.forEach((c, i) => s.hands[i % s.n].push(c));
  s.hands.forEach(sortHand);
  s.table = null; s.lastPlayer = null; s.passes = 0; s.done = []; s.phase = 'play'; s.timer = null; s.swap = null;
  // intercambio: el culo da su mejor carta al presi y recibe la peor
  if (s.rank) {
    const presi = s.rank[0], culo = s.rank[s.n - 1];
    const best = s.hands[culo].pop();
    const worst = s.hands[presi].shift();
    s.hands[presi].push(best); s.hands[culo].push(worst);
    sortHand(s.hands[presi]); sortHand(s.hands[culo]);
    s.swap = { presi, culo, best, worst };
    s.turn = culo; // empieza el culo
  } else s.turn = s.hands.findIndex((h) => h.some((c) => c.r === 3 && c.s === 'o'));
}
function nextActive(s, k) { for (let j = 1; j <= s.n; j++) { const x = (k + j) % s.n; if (s.hands[x].length) return x; } return k; }

export default {
  id: 'culo',
  name: 'El Culo',
  icon: '🍑',
  color: '#d6336c',
  cat: 'cartas',
  minPlayers: 3,
  maxPlayers: 6,
  teams: null,
  hidden: true,
  moveSound: 'deal',
  blurb: 'Tira cartas iguales más altas que las de la mesa. El primero en acabar es el Presi… ¡y el último, el Culo!',
  options: [
    { id: 'rounds', label: '🔁 Manos', type: 'choice', def: 3, choices: [{ v: 3, label: '3' }, { v: 5, label: '5' }, { v: 8, label: '8' }] },
  ],
  rules: `<ol>
    <li>Se reparten <b>todas las cartas</b>. De menos a más valen: 3, 4, 5, 6, 7, sota, caballo, rey, as y <b>el 2, que es la más alta</b>.</li>
    <li>Quien sale echa 1, 2, 3 o 4 cartas <b>del mismo número</b>. Los siguientes tienen que echar <b>las mismas cartas</b> pero de número <b>más alto</b>… o pasar.</li>
    <li>Cuando todos pasan, quien echó lo último limpia la mesa y sale con lo que quiera.</li>
    <li>El primero en quedarse sin cartas es el <b>Presi</b> 👑 y el último el <b>Culo</b> 🍑.</li>
    <li>En la siguiente mano, el Culo le da su <b>mejor carta</b> al Presi y recibe la peor. ¡Y empieza el Culo!</li>
    <li>Puntos por mano: el Presi se lleva más. <b>Gana quien más puntos sume</b> al final.</li></ol>`,

  setup(n, opts = {}) {
    const o = opts.options || {};
    const s = { n, rounds: [3, 5, 8].includes(+o.rounds) ? +o.rounds : 3, round: 1, pts: Array(n).fill(0), rank: null, v: 0, log: ['Empieza quien tenga el 3 de oros'] };
    deal(s);
    return s;
  },
  turnOf: (s) => (s.over || s.phase !== 'play' ? null : s.turn),
  isOver: (s) => !!s.over,
  viewFor(s, seat) {
    return { ...s, hands: s.hands.map((h, k) => (k === seat || s.over ? h : h.map(() => ({})))) };
  },

  action(st, seat, a) {
    const s = clone(st);
    s.v++; s.fx = null;
    if (s.over) fail('La partida ha terminado');
    if (seat === 'sys') {
      if (a.type !== 'next' || s.phase !== 'end') fail('Temporizador caducado');
      s.round++; deal(s);
      s.fx = { id: s.v, type: 'round', text: `Mano ${s.round}: el Culo da su mejor carta al Presi`, emoji: '🍑' };
      return s;
    }
    if (s.phase !== 'play' || seat !== s.turn) fail('No es tu turno');
    const hand = s.hands[seat];
    if (a.type === 'pass') {
      if (!s.table) fail('Sales tú: echa alguna carta');
      s.passes++;
      pushLog(s, `{${seat}} pasa`);
      s.fx = { id: s.v, type: 'pass', seat };
      advance(s, seat);
      return s;
    }
    if (a.type !== 'play') fail('Jugada no válida');
    const idx = [...new Set(a.idx || [])].filter((i) => hand[i]);
    if (!idx.length) fail('Elige cartas');
    const cards = idx.map((i) => hand[i]);
    if (!cards.every((c) => c.r === cards[0].r)) fail('Tienen que ser del mismo número');
    if (s.table) {
      if (cards.length !== s.table.cards.length) fail(`Tienes que echar ${s.table.cards.length} carta${s.table.cards.length > 1 ? 's' : ''}`);
      if (pw(cards[0]) <= pw(s.table.cards[0])) fail('Tienen que ser más altas que las de la mesa');
    }
    s.hands[seat] = hand.filter((_, i) => !idx.includes(i));
    s.table = { cards, seat };
    s.lastPlayer = seat; s.passes = 0;
    pushLog(s, `{${seat}} echa ${cards.length > 1 ? `${cards.length} ` : 'un '}${rname(cards[0].r, cards.length)}`);
    s.fx = { id: s.v, type: 'play', seat, cards };
    if (cards[0].r === 2) { s.fx.text = '¡Doses! Nadie puede superarlo'; s.fx.emoji = '💥'; }
    if (!s.hands[seat].length) {
      s.done.push(seat);
      pushLog(s, `{${seat}} se queda sin cartas: ¡${TITLES(s.n)[s.done.length - 1]}!`);
      s.fx.text = `¡{${seat}} es ${TITLES(s.n)[s.done.length - 1]}!`; s.fx.emoji = s.done.length === 1 ? '👑' : '🎉';
      const left = [...Array(s.n).keys()].filter((k) => s.hands[k].length);
      if (left.length === 1) { s.done.push(left[0]); return endRound(s); }
    }
    // un 2 cierra la baza directamente
    if (cards[0].r === 2) { clearTrick(s, seat); return s; }
    advance(s, seat);
    return s;
  },

  bot(s, seat) {
    const hand = s.hands[seat];
    const groups = {};
    hand.forEach((c, i) => (groups[c.r] = groups[c.r] || []).push(i));
    const opts = Object.entries(groups).map(([r, idx]) => ({ r: +r, idx, p: ORDER.indexOf(+r) }));
    if (!s.table) {
      // salir con lo más bajo (y con todas las de ese número)
      opts.sort((a, b) => a.p - b.p || b.idx.length - a.idx.length);
      return { type: 'play', idx: opts[0].idx };
    }
    const need = s.table.cards.length, tp = pw(s.table.cards[0]);
    const can = opts.filter((o) => o.idx.length >= need && o.p > tp).sort((a, b) => a.p - b.p);
    if (!can.length) return { type: 'pass' };
    const c = can[0];
    // no gastar doses o ases pronto si hay alternativas o quedan muchas cartas
    if (c.p >= 8 && hand.length > 5 && Math.random() < 0.6) return { type: 'pass' };
    // mejor no romper grupos grandes si se puede
    const exact = can.find((o) => o.idx.length === need && o.p < 8);
    return { type: 'play', idx: (exact || c).idx.slice(0, need) };
  },
  botDelay: () => 1100,

  demo() {
    const s = this.setup(3);
    s.hands = [
      sortHand([{ s: 'o', r: 3 }, { s: 'c', r: 3 }, { s: 'e', r: 7 }, { s: 'b', r: 2 }]),
      sortHand([{ s: 'o', r: 5 }, { s: 'c', r: 5 }, { s: 'e', r: 11 }, { s: 'b', r: 4 }]),
      sortHand([{ s: 'o', r: 12 }, { s: 'c', r: 12 }, { s: 'e', r: 6 }, { s: 'b', r: 10 }]),
    ];
    s.turn = 0;
    return { state: s, steps: [
      { say: 'Ana sale con dos treses (el 3 es la carta más baja).', seat: 0, a: { type: 'play', idx: [0, 1] } },
      { say: 'Leo tiene que echar DOS cartas iguales más altas: dos cincos.', seat: 1, a: { type: 'play', idx: [1, 2] } },
      { say: 'Marta echa dos reyes. ¡Muy altos!', seat: 2, a: { type: 'play', idx: [2, 3] } },
      { say: 'Ana no tiene pareja más alta: pasa.', seat: 0, a: { type: 'pass' } },
      { say: 'Leo también pasa. Marta limpia la mesa y vuelve a salir.', seat: 1, a: { type: 'pass' }, wait: 3000 },
      { say: 'El primero en quedarse sin cartas será el Presi… ¡y el último, el Culo!', wait: 2800 },
    ] };
  },

  render(el, s, ctx) {
    const me = ctx.mySeat;
    const myTurn = !s.over && s.phase === 'play' && me === s.turn;
    const hand = me != null ? s.hands[me] : [];
    const ui = ctx.ui;
    ui.cuSel = (ui.cuSel || []).filter((i) => hand[i]);
    if (!myTurn) ui.cuSel = [];
    const selCards = ui.cuSel.map((i) => hand[i]);
    const sameR = selCards.length && selCards.every((c) => c.r === selCards[0].r);
    const valid = sameR && (!s.table || (selCards.length === s.table.cards.length && pw(selCards[0]) > pw(s.table.cards[0])));
    const titles = TITLES(s.n);
    const title = (k) => { const d = s.done.indexOf(k); if (d >= 0) return titles[d]; if (s.rank) return `<small>(${titles[s.rank.indexOf(k)]})</small>`; return ''; };
    const handHTML = hand.map((c, i) => `<button class="lcard ${ui.cuSel.includes(i) ? 'sel' : ''} ${myTurn ? 'can' : ''}" data-i="${i}">${cardES(c)}</button>`).join('');
    let status;
    if (s.over) status = `🏆 ¡Gana ${ctx.winnerName(s.winner)}!`;
    else if (s.phase === 'end') status = 'Fin de la mano…';
    else if (myTurn) status = s.table ? `👉 Echa ${s.table.cards.length} carta${s.table.cards.length > 1 ? 's' : ''} más alta${s.table.cards.length > 1 ? 's' : ''} o pasa` : '👉 ¡Sales tú! Echa las que quieras del mismo número';
    else status = `Turno de <b>${esc(ctx.players[s.turn])}</b>`;
    const swap = s.swap && s.round > 1 && !s.table && s.done.length === 0 ? `<div class="cuswap">🍑 ${esc(ctx.players[s.swap.culo])} le da su ${nameES(s.swap.best)} a 👑 ${esc(ctx.players[s.swap.presi])} y recibe el ${nameES(s.swap.worst)}</div>` : '';
    el.innerHTML = `
      <div class="players">${chipsHTML(s, ctx, (i) => `🂠${s.hands[i].length} ⭐${s.pts[i]} ${title(i)}`, myTurn || (!s.over && s.phase === 'play') ? s.turn : null)}</div>
      <div class="status">${status}</div>
      ${swap}
      <div class="cutable">${s.table ? `<div class="cucards">${s.table.cards.map((c) => cardES(c)).join('')}</div><span>de ${esc(ctx.players[s.table.seat])}</span>` : '<span class="cuempty">Mesa limpia</span>'}</div>
      ${myTurn ? `<div class="chbtns">${valid ? `<button class="btn big c2" data-play>⬆️ Echar ${selCards.length}</button>` : `<span class="hint light">${selCards.length ? (sameR ? 'No valen: tienen que superar a la mesa' : 'Tienen que ser del mismo número') : 'Toca las cartas que quieras echar'}</span>`}${s.table ? '<button class="btn big c3" data-pass>⏭️ Paso</button>' : ''}</div>` : ''}
      <div class="lhand">${handHTML}</div>
      <p class="hint light center">Mano ${s.round}/${s.rounds} · el 2 es la más alta</p>
      ${logHTML(s, ctx, 2)}`;
    el.querySelectorAll('.lcard.can').forEach((b) => b.onclick = () => {
      const i = +b.dataset.i;
      // al tocar una carta, se seleccionan automáticamente las necesarias del mismo número
      if (ui.cuSel.includes(i)) ui.cuSel = ui.cuSel.filter((x) => x !== i);
      else {
        const c = hand[i];
        if (ui.cuSel.length && hand[ui.cuSel[0]].r !== c.r) ui.cuSel = [];
        ui.cuSel.push(i);
        if (s.table && ui.cuSel.length === 1) {
          const same = hand.map((x, j) => (x.r === c.r && j !== i ? j : -1)).filter((j) => j >= 0);
          ui.cuSel.push(...same.slice(0, s.table.cards.length - 1));
        }
      }
      ctx.rerender();
    });
    const on = (q, f) => { const x = el.querySelector(q); if (x) x.onclick = f; };
    on('[data-play]', () => { const idx = ui.cuSel.slice(); ui.cuSel = []; ctx.send({ type: 'play', idx }); });
    on('[data-pass]', () => { ui.cuSel = []; ctx.send({ type: 'pass' }); });
  },

  async animate(f, el, ctx) {
    const { fx } = ctx;
    if (f.type === 'play') {
      ctx.sound('deal');
      const chip = el.querySelector(`[data-chip="${f.seat}"]`);
      const t = el.querySelector('.cucards');
      if (chip && t) { const a = fx.center(chip), b = fx.center(t); t.animate([{ transform: `translate(${a.x - b.x}px, ${a.y - b.y}px) scale(.5)` }, { transform: 'none' }], { duration: 400, easing: 'cubic-bezier(.2,.8,.3,1.2)' }); }
      if (f.text) { await fx.wait(400); ctx.sound('special'); if (t) { const p = fx.center(t); fx.sparkle(p.x, p.y, '#ffd43b', 18); } }
    }
    if (f.type === 'clear') { ctx.sound('flip'); }
    if (f.type === 'pass') ctx.sound('knock');
    if (f.type === 'win') { await fx.wait(600); fx.fireworksShow(el.getBoundingClientRect(), 5); }
  },
};

function clearTrick(s, winner) {
  s.table = null; s.passes = 0;
  pushLog(s, `{${winner}} limpia la mesa`);
  s.turn = s.hands[winner].length ? winner : nextActive(s, winner);
}
function advance(s, seat) {
  const active = [...Array(s.n).keys()].filter((k) => s.hands[k].length);
  const nx = nextActive(s, seat);
  // si todos los demás activos han pasado desde la última jugada, limpia quien jugó lo último
  const others = active.filter((k) => k !== s.lastPlayer).length;
  if (s.table && s.passes >= others) { clearTrick(s, s.lastPlayer); return; }
  s.turn = nx;
}
function endRound(s) {
  const pts = (pos) => Math.max(0, s.n - 1 - pos) + (pos === 0 ? 1 : 0);
  s.done.forEach((k, pos) => { s.pts[k] += pts(pos); });
  s.rank = s.done.slice();
  s.phase = 'end';
  const t = TITLES(s.n);
  s.fx = { ...(s.fx || { id: s.v }), type: 'end', text: `👑 {${s.rank[0]}} es Presi · 🍑 {${s.rank[s.n - 1]}} es el Culo`, emoji: '🍑', bannerDelay: 900 };
  void t;
  if (s.round >= s.rounds) {
    s.over = true;
    const best = Math.max(...s.pts);
    s.winner = s.pts.indexOf(best);
    s.tie = s.pts.filter((x) => x === best).length > 1;
    s.fx = { ...s.fx, type: 'win', text: s.tie ? '¡Empate a puntos!' : `¡{${s.winner}} gana con ${best} puntos!`, emoji: '🏆', bannerDelay: 1400 };
  } else s.timer = { id: `r${s.v}`, ms: 5000, action: { type: 'next' } };
  return s;
}
