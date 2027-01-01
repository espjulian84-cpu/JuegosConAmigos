import { clone, fail, pushLog, esc, PLAYER_COLORS } from '../util.js';
import { chipsHTML, logHTML } from './common.js';

// Reversi: encierra fichas del rival en línea recta entre dos tuyas y se dan la vuelta.
const N = 8;
const DIRS = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]];
export function flips(b, seat, i) {
  if (b[i] != null) return [];
  const r0 = (i / N) | 0, c0 = i % N, out = [];
  for (const [dr, dc] of DIRS) {
    const line = [];
    let r = r0 + dr, c = c0 + dc;
    while (r >= 0 && r < N && c >= 0 && c < N && b[r * N + c] === 1 - seat) { line.push(r * N + c); r += dr; c += dc; }
    if (line.length && r >= 0 && r < N && c >= 0 && c < N && b[r * N + c] === seat) out.push(...line);
  }
  return out;
}
const legal = (b, seat) => b.map((_, i) => i).filter((i) => flips(b, seat, i).length);
const count = (b, seat) => b.filter((x) => x === seat).length;
// valor de cada casilla para la máquina: esquinas muy buenas, al lado de las esquinas malas
const W = [
  100, -20, 10, 5, 5, 10, -20, 100, -20, -40, -2, -2, -2, -2, -40, -20, 10, -2, 1, 1, 1, 1, -2, 10, 5, -2, 1, 0, 0, 1, -2, 5,
  5, -2, 1, 0, 0, 1, -2, 5, 10, -2, 1, 1, 1, 1, -2, 10, -20, -40, -2, -2, -2, -2, -40, -20, 100, -20, 10, 5, 5, 10, -20, 100,
];
const SKINS = { clasico: ['#1b1b1b', '#f8f9fa'], colores: null };

export default {
  id: 'reversi',
  name: 'Reversi',
  icon: '⚫',
  color: '#2f9e44',
  cat: 'clasicos',
  minPlayers: 2,
  maxPlayers: 2,
  teams: null,
  blurb: 'Encierra las fichas del rival y dales la vuelta. ¡Las esquinas valen oro!',
  options: [
    { id: 'skin', label: '🎨 Fichas', type: 'choice', def: 'clasico', choices: [{ v: 'clasico', label: '⚫ ⚪ Blancas y negras' }, { v: 'colores', label: '🔴 🔵 Colores de los jugadores' }] },
    { id: 'help', label: '💡 Marcar jugadas posibles', type: 'choice', def: 'si', choices: [{ v: 'si', label: 'Sí' }, { v: 'no', label: 'No' }] },
  ],
  rules: `<ol>
    <li>Tablero de 8×8 con 4 fichas en el centro. Empiezan las negras (o el primer color).</li>
    <li>Pon una ficha de forma que <b>encierres</b> en línea recta (horizontal, vertical o diagonal) una o más fichas del rival entre la tuya nueva y otra tuya.</li>
    <li>Todas las fichas encerradas <b>se dan la vuelta</b> y pasan a ser tuyas.</li>
    <li>Si no puedes encerrar nada, pasas turno. Cuando nadie puede jugar, se acaba.</li>
    <li><b>Gana quien tenga más fichas</b>. Truco: las esquinas no se pueden voltear nunca.</li></ol>`,

  setup(n, opts = {}) {
    const o = opts.options || {};
    const b = Array(64).fill(null);
    b[27] = 1; b[36] = 1; b[28] = 0; b[35] = 0;
    return { n: 2, b, turn: 0, skin: o.skin === 'colores' ? 'colores' : 'clasico', help: o.help !== 'no', v: 0, log: ['¡Empiezan las negras!'] };
  },
  turnOf: (s) => (s.over ? null : s.turn),
  isOver: (s) => !!s.over,

  action(st, seat, a) {
    const s = clone(st);
    s.v++; s.fx = null;
    if (s.over) fail('La partida ha terminado');
    if (seat !== s.turn) fail('No es tu turno');
    if (a.type !== 'put') fail('Jugada no válida');
    const f = flips(s.b, seat, a.i);
    if (!f.length) fail('Ahí no encierras ninguna ficha');
    s.b[a.i] = seat;
    f.forEach((k) => { s.b[k] = seat; });
    s.last = a.i;
    s.fx = { id: s.v, type: 'put', seat, i: a.i, flips: f };
    if (f.length >= 5) { s.fx.text = `¡${f.length} de golpe!`; s.fx.emoji = '🔄'; s.fx.bannerDelay = 600; }
    if ([0, 7, 56, 63].includes(a.i)) { s.fx.text = '¡Esquina!'; s.fx.emoji = '📐'; s.fx.bannerDelay = 600; }
    const other = 1 - seat;
    if (legal(s.b, other).length) s.turn = other;
    else if (legal(s.b, seat).length) { pushLog(s, `{${other}} no puede jugar y pasa`); s.fx.pass = other; }
    else {
      s.over = true;
      const c0 = count(s.b, 0), c1 = count(s.b, 1);
      s.tie = c0 === c1; s.winner = c0 >= c1 ? 0 : 1;
      s.fx = { ...s.fx, type: 'win', text: s.tie ? '¡Empate!' : `¡{${s.winner}} gana ${Math.max(c0, c1)} a ${Math.min(c0, c1)}!`, emoji: '🏆', bannerDelay: 900 };
    }
    return s;
  },

  bot(s, seat) {
    const ms = legal(s.b, seat);
    let best = ms[0], bv = -1e9;
    for (const i of ms) {
      const f = flips(s.b, seat, i);
      const b2 = s.b.slice(); b2[i] = seat; f.forEach((k) => { b2[k] = seat; });
      const opp = legal(b2, 1 - seat);
      const v = W[i] + f.length * 1.5 - opp.length * 2 - (opp.some((k) => [0, 7, 56, 63].includes(k)) ? 60 : 0) + Math.random() * 3;
      if (v > bv) { bv = v; best = i; }
    }
    return { type: 'put', i: best };
  },
  botDelay: () => 1100,

  demo() {
    const s = this.setup(2);
    return { state: s, steps: [
      { say: 'Empiezan las negras. Hay que encerrar fichas blancas entre dos negras.', wait: 2600 },
      { say: 'Ana pone aquí y encierra una blanca: ¡se da la vuelta!', seat: 0, a: { type: 'put', i: 19 }, wait: 2600 },
      { say: 'Leo hace lo mismo en diagonal.', seat: 1, a: { type: 'put', i: 18 }, wait: 2400 },
      { say: 'Ana vuelve a encerrar… Al final gana quien tenga más fichas de su color.', seat: 0, a: { type: 'put', i: 17 }, wait: 3000 },
    ] };
  },

  render(el, s, ctx) {
    const me = ctx.mySeat;
    const myTurn = !s.over && me === s.turn;
    const col = (k) => (s.skin === 'colores' ? PLAYER_COLORS[k] : SKINS.clasico[k]);
    const can = myTurn ? new Set(legal(s.b, me)) : new Set();
    const cells = s.b.map((x, i) => `<button class="rvc ${can.has(i) ? 'can' : ''} ${s.help && can.has(i) ? 'hint' : ''} ${i === s.last ? 'last' : ''}" data-i="${i}" ${can.has(i) ? '' : 'tabindex="-1"'}>${x != null ? `<span class="rvd" data-flip="rv${i}" style="--dc:${col(x)}"></span>` : ''}</button>`).join('');
    let status;
    if (s.over) status = s.tie ? '🤝 ¡Empate!' : `🏆 ¡Gana ${ctx.winnerName(s.winner)}!`;
    else status = myTurn ? '👉 ¡Te toca! Pon tu ficha encerrando alguna del rival' : `Turno de <b>${esc(ctx.players[s.turn])}</b>`;
    el.innerHTML = `
      <div class="players">${chipsHTML(s, ctx, (i) => `<span class="rvmini" style="--dc:${col(i)}"></span> ${count(s.b, i)}`)}</div>
      <div class="status">${status}</div>
      <div class="rvboard">${cells}</div>
      ${logHTML(s, ctx, 2)}`;
    el.querySelectorAll('.rvc.can').forEach((b) => b.onclick = () => ctx.send({ type: 'put', i: +b.dataset.i }));
  },

  async animate(f, el, ctx) {
    const { fx } = ctx;
    const put = el.querySelector(`.rvc[data-i="${f.i}"] .rvd`);
    if (put) { put.animate([{ transform: 'scale(0)' }, { transform: 'scale(1.2)' }, { transform: 'scale(1)' }], { duration: 300, easing: 'ease-out' }); ctx.sound('place'); }
    await fx.wait(200);
    f.flips.forEach((k, j) => setTimeout(() => {
      const d = el.querySelector(`.rvc[data-i="${k}"] .rvd`);
      if (d) d.animate([{ transform: 'rotateY(0)' }, { transform: 'rotateY(90deg)', filter: 'brightness(2)' }, { transform: 'rotateY(0)' }], { duration: 380 });
      ctx.sound('flip');
    }, j * 70));
    if (f.type === 'win') { await fx.wait(600); fx.fireworksShow(el.querySelector('.rvboard').getBoundingClientRect(), 5); }
  },
};
