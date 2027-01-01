import { clone, fail, pushLog, esc, PLAYER_COLORS } from '../util.js';
import { chipsHTML, logHTML } from './common.js';
import { deckES, cardES, nameES, SUITS_ES, RANKS_ES, SUIT_NAME_ES } from './cards.js';

// Cinquillo: se reparten todas las cartas; se empieza con el 5 de oros y se van colocando cartas
// en escalera por palo a partir de los cincos. Gana quien se queda antes sin cartas.
const IDX = (r) => RANKS_ES.indexOf(r); // 5 -> 4
const sortHand = (h) => h.sort((a, b) => SUITS_ES.indexOf(a.s) - SUITS_ES.indexOf(b.s) || IDX(a.r) - IDX(b.r));
export function canPlay(s, c) {
  if (!s.rows.o) return c.s === 'o' && c.r === 5;
  const row = s.rows[c.s];
  if (!row) return c.r === 5;
  const i = IDX(c.r);
  return i === row[0] - 1 || i === row[1] + 1;
}
const playable = (s, seat) => s.hands[seat].map((c, i) => (canPlay(s, c) ? i : -1)).filter((i) => i >= 0);

export default {
  id: 'cinquillo',
  name: 'Cinquillo',
  icon: '5️⃣',
  color: '#f08c00',
  cat: 'cartas',
  minPlayers: 2,
  maxPlayers: 6,
  teams: null,
  hidden: true,
  moveSound: 'deal',
  blurb: 'Se empieza con el 5 de oros y se colocan las cartas en escalera. ¡Quédate sin cartas el primero!',
  options: [
    { id: 'rounds', label: '🔁 Partida', type: 'choice', def: 1, choices: [{ v: 1, label: '1 mano' }, { v: 3, label: 'A 3 manos (puntos)' }] },
  ],
  rules: `<ol>
    <li>Se reparten <b>todas las cartas</b> de la baraja española.</li>
    <li>Empieza quien tenga el <b>5 de oros</b>, que lo pone en la mesa.</li>
    <li>Por turnos, cada uno coloca una carta: un <b>5</b> de otro palo (abre su fila), o la carta <b>siguiente o anterior</b> a las que ya hay en la fila de su palo (4 y 6, luego 3 y 7… tras el 7 va la sota, el caballo y el rey).</li>
    <li>Si no puedes poner ninguna, <b>pasas</b>. Si puedes, tienes que poner.</li>
    <li><b>Gana quien se queda antes sin cartas.</b> A 3 manos: cada mano da puntos (el primero 3, el segundo 2…).</li></ol>`,

  setup(n, opts = {}) {
    const o = opts.options || {};
    const s = { n, rounds: o.rounds === 3 ? 3 : 1, round: 1, pts: Array(n).fill(0), v: 0, log: ['¡Empieza quien tenga el 5 de oros!'] };
    deal(s);
    return s;
  },
  turnOf: (s) => (s.over || s.phase === 'end' ? null : s.turn),
  isOver: (s) => !!s.over,
  viewFor(s, seat) {
    return { ...s, hands: s.hands.map((h, k) => (k === seat || s.over || s.phase === 'end' ? h : h.map(() => ({})))) };
  },

  action(st, seat, a) {
    const s = clone(st);
    s.v++; s.fx = null;
    if (s.over) fail('La partida ha terminado');
    if (seat === 'sys') {
      if (a.type !== 'next' || s.phase !== 'end') fail('Temporizador caducado');
      s.round++; deal(s);
      s.fx = { id: s.v, type: 'round', text: `Mano ${s.round} de ${s.rounds}`, emoji: '🃏' };
      return s;
    }
    if (seat !== s.turn || s.phase === 'end') fail('No es tu turno');
    if (a.type === 'pass') {
      if (playable(s, seat).length) fail('Puedes poner una carta: ¡tienes que jugar!');
      pushLog(s, `{${seat}} pasa`);
      s.fx = { id: s.v, type: 'pass', seat };
      s.turn = nextIn(s, seat);
      return s;
    }
    if (a.type !== 'play') fail('Jugada no válida');
    const c = s.hands[seat][a.i];
    if (!c || !canPlay(s, c)) fail('Esa carta no se puede poner ahora');
    s.hands[seat].splice(a.i, 1);
    const i = IDX(c.r);
    if (!s.rows[c.s]) s.rows[c.s] = [i, i];
    else if (i < s.rows[c.s][0]) s.rows[c.s][0] = i; else s.rows[c.s][1] = i;
    s.fx = { id: s.v, type: 'play', seat, c };
    if (c.r === 5) s.fx.text = `¡Abre ${SUIT_NAME_ES[c.s]}!`, s.fx.emoji = '5️⃣';
    pushLog(s, `{${seat}} pone el ${nameES(c)}`);
    if (!s.hands[seat].length) {
      s.finish.push(seat);
      pushLog(s, `{${seat}} se queda sin cartas`);
      const still = [...Array(s.n).keys()].filter((k) => s.hands[k].length);
      if (s.rounds === 1) { s.over = true; s.winner = seat; s.fx = { ...s.fx, type: 'win', text: `¡{${seat}} se queda sin cartas!`, emoji: '🏆', bannerDelay: 800 }; return s; }
      // a varias manos: se reparten puntos por orden (el primero n, y el resto según las cartas que les quedan)
      const order = [seat, ...still.sort((x, y) => s.hands[x].length - s.hands[y].length)];
      order.forEach((k, j) => { s.pts[k] += Math.max(0, 3 - j); });
      s.phase = 'end';
      if (s.round >= s.rounds) {
        s.over = true;
        const best = Math.max(...s.pts);
        s.winner = s.pts.indexOf(best);
        s.tie = s.pts.filter((x) => x === best).length > 1;
        s.fx = { ...s.fx, type: 'win', text: s.tie ? '¡Empate a puntos!' : `¡{${s.winner}} gana con ${best} puntos!`, emoji: '🏆', bannerDelay: 900 };
      } else {
        s.timer = { id: `r${s.v}`, ms: 4200, action: { type: 'next' } };
        s.fx = { ...s.fx, text: `¡{${seat}} gana la mano!`, emoji: '🎉', bannerDelay: 700 };
      }
      return s;
    }
    s.turn = nextIn(s, seat);
    return s;
  },

  bot(s, seat) {
    const ps = playable(s, seat);
    if (!ps.length) return { type: 'pass' };
    const hand = s.hands[seat];
    // prefiere cartas que le abren camino a otras suyas, y guardar cincos si bloquean a los demás
    let best = ps[0], bv = -1e9;
    for (const i of ps) {
      const c = hand[i];
      const mine = hand.filter((x) => x.s === c.s).length;
      const v = mine * 2 + (c.r === 5 ? (mine > 1 ? 3 : -2) : 0) + Math.abs(IDX(c.r) - 4) * 0.3 + Math.random();
      if (v > bv) { bv = v; best = i; }
    }
    return { type: 'play', i: best };
  },
  botDelay: () => 1000,

  demo() {
    const s = this.setup(3);
    s.hands = [
      sortHand([{ s: 'o', r: 5 }, { s: 'o', r: 6 }, { s: 'c', r: 5 }, { s: 'b', r: 7 }]),
      sortHand([{ s: 'o', r: 4 }, { s: 'c', r: 4 }, { s: 'e', r: 12 }, { s: 'b', r: 1 }]),
      sortHand([{ s: 'o', r: 7 }, { s: 'e', r: 5 }, { s: 'c', r: 6 }, { s: 'b', r: 2 }]),
    ];
    s.turn = 0;
    return { state: s, steps: [
      { say: 'Ana tiene el 5 de oros: ¡ella empieza!', wait: 2200 },
      { say: 'Pone el 5 de oros en la mesa.', seat: 0, a: { type: 'play', i: 0 } },
      { say: 'Leo coloca el 4 de oros, a la izquierda del 5.', seat: 1, a: { type: 'play', i: 0 } },
      { say: 'Marta abre las espadas con su 5.', seat: 2, a: { type: 'play', i: 2 } },
      { say: 'Ana pone el 6 de oros, a la derecha del 5. ¡Así hasta quedarse sin cartas!', seat: 0, a: { type: 'play', i: 0 }, wait: 3200 },
    ] };
  },

  render(el, s, ctx) {
    const me = ctx.mySeat;
    const myTurn = !s.over && s.phase !== 'end' && me === s.turn;
    const hand = me != null ? s.hands[me] : [];
    const can = myTurn ? new Set(playable(s, me)) : new Set();
    const rows = SUITS_ES.map((su) => {
      const r = s.rows[su];
      const cells = RANKS_ES.map((rk, i) => {
        const on = r && i >= r[0] && i <= r[1];
        return `<div class="cqcell ${i === 4 ? 'five' : ''}">${on ? cardES({ s: su, r: rk }, { small: true }) : ''}</div>`;
      }).join('');
      return `<div class="cqrow"><span class="cqsuit">${SUIT_NAME_ES[su]}</span><div class="cqcells">${cells}</div></div>`;
    }).join('');
    const handHTML = hand.map((c, i) => `<button class="lcard ${can.has(i) ? 'can' : myTurn ? 'off' : ''}" data-i="${i}">${cardES(c)}</button>`).join('');
    let status;
    if (s.over) status = s.tie ? '🤝 ¡Empate!' : `🏆 ¡Gana ${ctx.winnerName(s.winner)}!`;
    else if (s.phase === 'end') status = 'Fin de la mano…';
    else if (myTurn) status = can.size ? '👉 ¡Te toca! Pon una carta que brille' : '😕 No puedes poner ninguna: pasa';
    else status = `Turno de <b>${esc(ctx.players[s.turn])}</b>`;
    el.innerHTML = `
      <div class="players">${chipsHTML(s, ctx, (i) => `🂠 ${s.hands[i].length}${s.rounds > 1 ? ` · ⭐${s.pts[i]}` : ''}`, myTurn || (!s.over && s.phase !== 'end') ? s.turn : null)}</div>
      <div class="status">${status}</div>
      <div class="cqtable">${rows}</div>
      ${myTurn && !can.size ? '<button class="btn big c3 pulse" data-pass>⏭️ Paso</button>' : ''}
      <div class="lhand">${handHTML}</div>
      ${logHTML(s, ctx, 2)}`;
    el.querySelectorAll('.lcard.can').forEach((b) => b.onclick = () => ctx.send({ type: 'play', i: +b.dataset.i }));
    const ps = el.querySelector('[data-pass]'); if (ps) ps.onclick = () => ctx.send({ type: 'pass' });
  },

  async animate(f, el, ctx) {
    const { fx } = ctx;
    if (f.type === 'play' || f.type === 'win') {
      ctx.sound('deal');
      const row = el.querySelectorAll('.cqrow')[SUITS_ES.indexOf(f.c.s)];
      const cell = row && row.querySelectorAll('.cqcell')[RANKS_ES.indexOf(f.c.r)];
      const chip = el.querySelector(`[data-chip="${f.seat}"]`);
      if (cell && chip) {
        const a = fx.center(chip), b = fx.center(cell);
        const n = cell.firstElementChild;
        if (n) n.animate([{ transform: `translate(${a.x - b.x}px, ${a.y - b.y}px) scale(.6) rotate(-20deg)` }, { transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.2,.8,.3,1.2)' });
        if (f.c.r === 5) { await fx.wait(420); fx.sparkle(b.x, b.y, '#ffd43b', 14); }
      }
      if (f.type === 'win') { await fx.wait(500); fx.fireworksShow(el.getBoundingClientRect(), 5); }
    }
    if (f.type === 'pass') ctx.sound('knock');
  },
};

function deal(s) {
  const deck = deckES();
  s.hands = Array.from({ length: s.n }, () => []);
  deck.forEach((c, i) => s.hands[i % s.n].push(c));
  s.hands.forEach(sortHand);
  s.rows = {}; s.finish = []; s.phase = 'play'; s.timer = null;
  s.turn = s.hands.findIndex((h) => h.some((c) => c.s === 'o' && c.r === 5));
}
function nextIn(s, seat) { return (seat + 1) % s.n; }
