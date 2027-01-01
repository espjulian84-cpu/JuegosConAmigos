import { clone, fail, pushLog, esc, PLAYER_COLORS } from '../util.js';
import { chipsHTML, logHTML } from './common.js';

// Mancala (Kalah): 6 hoyos por jugador y un granero. Se reparten las semillas de un hoyo de una en una.
// Índices: 0-5 hoyos del jugador 0, 6 su granero, 7-12 hoyos del jugador 1, 13 su granero.
const STORE = [6, 13];
const own = (seat, i) => (seat === 0 ? i >= 0 && i <= 5 : i >= 7 && i <= 12);
export function sow(b, seat, i) {
  b = b.slice();
  let n = b[i]; b[i] = 0;
  let k = i;
  while (n > 0) {
    k = (k + 1) % 14;
    if (k === STORE[1 - seat]) continue;
    b[k]++; n--;
  }
  let extra = k === STORE[seat], cap = 0;
  if (!extra && own(seat, k) && b[k] === 1 && b[12 - k] > 0) {
    cap = b[12 - k] + 1;
    b[STORE[seat]] += cap; b[k] = 0; b[12 - k] = 0;
  }
  return { b, last: k, extra, cap };
}
const sideEmpty = (b, seat) => (seat === 0 ? b.slice(0, 6) : b.slice(7, 13)).every((x) => x === 0);
const moves = (b, seat) => [...Array(6).keys()].map((j) => (seat === 0 ? j : 7 + j)).filter((i) => b[i] > 0);

export default {
  id: 'mancala',
  name: 'Mancala',
  icon: '🫘',
  color: '#a0522d',
  cat: 'clasicos',
  minPlayers: 2,
  maxPlayers: 2,
  teams: null,
  blurb: 'El juego africano de semillas: siembra, encadena turnos y captura las semillas del rival.',
  options: [
    { id: 'seeds', label: '🫘 Semillas por hoyo', type: 'choice', def: 4, choices: [{ v: 3, label: '3 (rápida)' }, { v: 4, label: '4' }, { v: 5, label: '5' }, { v: 6, label: '6 (larga)' }] },
  ],
  rules: `<ol>
    <li>Cada jugador tiene <b>6 hoyos</b> (su fila, la de abajo) y un <b>granero</b> a su derecha.</li>
    <li>En tu turno coges todas las semillas de uno de tus hoyos y las vas dejando <b>de una en una</b> hacia la derecha, pasando por tu granero y por los hoyos del rival (el granero del rival se salta).</li>
    <li>Si la última semilla cae en <b>tu granero</b>, ¡vuelves a jugar!</li>
    <li>Si la última cae en un <b>hoyo tuyo vacío</b>, capturas esa semilla y todas las del hoyo de enfrente.</li>
    <li>Cuando un jugador se queda sin semillas en su fila, el otro se guarda las suyas. <b>Gana quien tenga más en su granero.</b></li></ol>`,

  setup(n, opts = {}) {
    const k = (opts.options || {}).seeds || 4;
    const b = Array(14).fill(k); b[6] = 0; b[13] = 0;
    return { n: 2, b, turn: 0, v: 0, log: ['¡A sembrar!'] };
  },
  turnOf: (s) => (s.over ? null : s.turn),
  isOver: (s) => !!s.over,

  action(st, seat, a) {
    const s = clone(st);
    s.v++; s.fx = null;
    if (s.over) fail('La partida ha terminado');
    if (seat !== s.turn) fail('No es tu turno');
    if (a.type !== 'sow' || !own(seat, a.i) || !s.b[a.i]) fail('Elige uno de tus hoyos con semillas');
    const before = s.b;
    const r = sow(s.b, seat, a.i);
    s.b = r.b;
    s.fx = { id: s.v, type: 'sow', seat, from: a.i, n: before[a.i], last: r.last, cap: r.cap, extra: r.extra };
    if (r.cap) { pushLog(s, `{${seat}} captura ${r.cap} semillas`); s.fx.text = `¡Captura ${r.cap}!`; s.fx.emoji = '🫳'; s.fx.bannerDelay = 700; }
    if (sideEmpty(s.b, 0) || sideEmpty(s.b, 1)) {
      for (let j = 0; j < 6; j++) { s.b[6] += s.b[j]; s.b[j] = 0; s.b[13] += s.b[7 + j]; s.b[7 + j] = 0; }
      s.over = true;
      s.tie = s.b[6] === s.b[13];
      s.winner = s.b[6] >= s.b[13] ? 0 : 1;
      s.fx = { ...s.fx, type: 'win', text: s.tie ? '¡Empate!' : `¡{${s.winner}} gana ${Math.max(s.b[6], s.b[13])} a ${Math.min(s.b[6], s.b[13])}!`, emoji: '🏆', bannerDelay: 900 };
      return s;
    }
    if (r.extra) { pushLog(s, `{${seat}} acaba en su granero: ¡otra vez!`); s.fx.text = '¡Otra vez!'; s.fx.emoji = '🔁'; s.fx.bannerDelay = 600; }
    else s.turn = 1 - seat;
    return s;
  },

  bot(s, seat) {
    const ms = moves(s.b, seat);
    let best = ms[0], bv = -1e9;
    for (const i of ms) {
      const r = sow(s.b, seat, i);
      let v = (r.b[STORE[seat]] - s.b[STORE[seat]]) * 2 + (r.extra ? 5 : 0) + r.cap;
      // lo peor que puede hacer el rival después
      if (!r.extra) {
        let worst = 0;
        for (const j of moves(r.b, 1 - seat)) { const q = sow(r.b, 1 - seat, j); worst = Math.max(worst, q.b[STORE[1 - seat]] - r.b[STORE[1 - seat]] + (q.extra ? 3 : 0)); }
        v -= worst * 1.5;
      }
      v += Math.random() * 0.8;
      if (v > bv) { bv = v; best = i; }
    }
    return { type: 'sow', i: best };
  },
  botDelay: () => 1300,

  demo() {
    const s = this.setup(2);
    return { state: s, steps: [
      { say: 'Cada uno tiene 6 hoyos con 4 semillas y un granero a su derecha.', wait: 2600 },
      { say: 'Ana siembra el 3.er hoyo: 4 semillas, de una en una… ¡la última cae en su granero!', seat: 0, a: { type: 'sow', i: 2 }, wait: 3000 },
      { say: 'Por caer en su granero, Ana vuelve a jugar.', seat: 0, a: { type: 'sow', i: 5 }, wait: 2600 },
      { say: 'Ahora juega Leo. Si la última semilla cae en un hoyo suyo vacío, ¡capturaría las de enfrente!', seat: 1, a: { type: 'sow', i: 8 }, wait: 3200 },
    ] };
  },

  render(el, s, ctx) {
    const me = ctx.mySeat;
    const bottom = me === 1 ? 1 : 0; // mi fila siempre abajo
    const myTurn = !s.over && me === s.turn;
    const seeds = (n) => {
      const show = Math.min(n, 14);
      return `${Array.from({ length: show }, (_, k) => `<i style="--a:${(k * 137) % 360}deg;--r:${k === 0 ? 0 : 8 + (k % 3) * 7}%"></i>`).join('')}<b>${n}</b>`;
    };
    const pit = (i) => {
      const mine = own(s.turn, i) && myTurn && s.b[i] > 0;
      return `<button class="mpit ${mine ? 'can' : ''}" data-pit="${i}" ${mine ? '' : 'tabindex="-1"'}>${seeds(s.b[i])}</button>`;
    };
    const rowB = bottom === 0 ? [0, 1, 2, 3, 4, 5] : [7, 8, 9, 10, 11, 12];
    const rowT = bottom === 0 ? [12, 11, 10, 9, 8, 7] : [5, 4, 3, 2, 1, 0];
    const topSeat = 1 - bottom;
    let status;
    if (s.over) status = s.tie ? '🤝 ¡Empate!' : `🏆 ¡Gana ${ctx.winnerName(s.winner)}!`;
    else status = myTurn ? '👉 ¡Te toca! Toca uno de tus hoyos (abajo)' : `Turno de <b>${esc(ctx.players[s.turn])}</b>`;
    el.innerHTML = `
      <div class="players">${chipsHTML(s, ctx, (i) => `🫘 ${s.b[STORE[i]]}`)}</div>
      <div class="status">${status}</div>
      <div class="mkboard">
        <div class="mstore" data-pit="${STORE[topSeat]}" style="--pc:${PLAYER_COLORS[topSeat]}">${seeds(s.b[STORE[topSeat]])}</div>
        <div class="mrows"><div class="mrow top">${rowT.map(pit).join('')}</div><div class="mrow">${rowB.map(pit).join('')}</div></div>
        <div class="mstore" data-pit="${STORE[bottom]}" style="--pc:${PLAYER_COLORS[bottom]}">${seeds(s.b[STORE[bottom]])}</div>
      </div>
      <p class="hint light center">Tus hoyos son los de abajo · tu granero, el de la derecha · se siembra hacia la derecha ➡️</p>
      ${logHTML(s, ctx, 2)}`;
    el.querySelectorAll('.mpit.can').forEach((b) => b.onclick = () => ctx.send({ type: 'sow', i: +b.dataset.pit }));
  },

  async animate(f, el, ctx) {
    const { fx } = ctx;
    const from = el.querySelector(`[data-pit="${f.from}"]`);
    if (!from) return;
    const seat = f.seat;
    let k = f.from, n = f.n;
    const path = [];
    while (n > 0) { k = (k + 1) % 14; if (k === STORE[1 - seat]) continue; path.push(k); n--; }
    const a = fx.center(from);
    for (let j = 0; j < path.length; j++) {
      const t = el.querySelector(`[data-pit="${path[j]}"]`);
      if (!t) continue;
      const b = fx.center(t);
      fx.fly('<i class="mseedfly"></i>', a, b, { size: 14, arc: 40, duration: 260 });
      setTimeout(() => { t.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.12)' }, { transform: 'scale(1)' }], { duration: 200 }); ctx.sound('tick'); }, 240);
      await fx.wait(Math.max(70, 200 - path.length * 6));
    }
    if (f.cap) { const st = el.querySelector(`[data-pit="${STORE[seat]}"]`); if (st) { const p = fx.center(st); fx.sparkle(p.x, p.y, PLAYER_COLORS[seat], 20, 1.3); } ctx.sound('special'); }
    if (f.type === 'win') { await fx.wait(500); fx.fireworksShow(el.getBoundingClientRect(), 5); }
  },
};
