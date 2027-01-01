import { clone, fail, pushLog, esc, PLAYER_COLORS } from '../util.js';
import { chipsHTML, logHTML } from './common.js';

// Cinco en raya (gomoku): cinco fichas seguidas en línea en un tablero grande.
const DIRS = [[0, 1], [1, 0], [1, 1], [1, -1]];
function lineAt(b, N, i, seat) {
  const r0 = (i / N) | 0, c0 = i % N;
  for (const [dr, dc] of DIRS) {
    const cells = [i];
    for (const sg of [1, -1]) {
      let r = r0 + dr * sg, c = c0 + dc * sg;
      while (r >= 0 && r < N && c >= 0 && c < N && b[r * N + c] === seat) { cells.push(r * N + c); r += dr * sg; c += dc * sg; }
    }
    if (cells.length >= 5) return cells;
  }
  return null;
}
// valor de una casilla para "seat": cuanto más larga y abierta la línea que formaría, mejor
function potential(b, N, i, seat) {
  const r0 = (i / N) | 0, c0 = i % N;
  let v = 0;
  for (const [dr, dc] of DIRS) {
    let len = 1, open = 0;
    for (const sg of [1, -1]) {
      let r = r0 + dr * sg, c = c0 + dc * sg;
      while (r >= 0 && r < N && c >= 0 && c < N && b[r * N + c] === seat) { len++; r += dr * sg; c += dc * sg; }
      if (r >= 0 && r < N && c >= 0 && c < N && b[r * N + c] == null) open++;
    }
    if (len >= 5) v += 100000;
    else if (open) v += [0, 1, 12, 120, 1400][len] * (open === 2 ? 3 : 1);
  }
  return v;
}

export default {
  id: 'gomoku',
  name: 'Cinco en raya',
  icon: '⭐',
  color: '#1971c2',
  cat: 'clasicos',
  minPlayers: 2,
  maxPlayers: 2,
  teams: null,
  blurb: 'Como el tres en raya pero en grande: consigue cinco en línea antes que tu rival.',
  options: [
    { id: 'size', label: '📐 Tablero', type: 'choice', def: 11, choices: [{ v: 9, label: '9×9 (corta)' }, { v: 11, label: '11×11' }, { v: 13, label: '13×13 (larga)' }] },
    { id: 'skin', label: '🎨 Fichas', type: 'choice', def: 'clasico', choices: [{ v: 'clasico', label: '❌ ⭕' }, { v: 'piedras', label: '⚫ ⚪ Piedras' }, { v: 'frutas', label: '🍓 🍋' }] },
  ],
  rules: `<ol>
    <li>Por turnos, cada uno pone una ficha en una casilla libre del tablero.</li>
    <li>Gana el primero que consiga <b>cinco fichas seguidas</b> en línea: horizontal, vertical o diagonal.</li>
    <li>Ojo con las líneas de cuatro <b>abiertas por los dos lados</b>: ¡ya no se pueden tapar!</li>
    <li>Si se llena el tablero sin cinco en raya, es empate.</li></ol>`,

  setup(n, opts = {}) {
    const o = opts.options || {};
    const N = [9, 11, 13].includes(+o.size) ? +o.size : 11;
    return { n: 2, N, b: Array(N * N).fill(null), turn: 0, skin: ['clasico', 'piedras', 'frutas'].includes(o.skin) ? o.skin : 'clasico', v: 0, log: ['¡A por el cinco en raya!'] };
  },
  turnOf: (s) => (s.over ? null : s.turn),
  isOver: (s) => !!s.over,

  action(st, seat, a) {
    const s = clone(st);
    s.v++; s.fx = null;
    if (s.over) fail('La partida ha terminado');
    if (seat !== s.turn) fail('No es tu turno');
    if (a.type !== 'put' || !(a.i >= 0 && a.i < s.N * s.N) || s.b[a.i] != null) fail('Esa casilla está ocupada');
    s.b[a.i] = seat; s.last = a.i;
    s.fx = { id: s.v, type: 'put', seat, i: a.i };
    const l = lineAt(s.b, s.N, a.i, seat);
    if (l) {
      s.over = true; s.winner = seat; s.line = l;
      pushLog(s, `{${seat}} hace cinco en raya`);
      s.fx = { ...s.fx, type: 'win', line: l, text: `¡Cinco en raya de {${seat}}!`, emoji: '🏆', bannerDelay: 800 };
      return s;
    }
    if (s.b.every((x) => x != null)) { s.over = true; s.tie = true; s.winner = seat; s.fx.text = '¡Empate!'; s.fx.emoji = '🤝'; return s; }
    s.turn = 1 - seat;
    return s;
  },

  bot(s, seat) {
    const { N, b } = s;
    const empty = b.map((x, i) => (x == null ? i : -1)).filter((i) => i >= 0);
    if (empty.length === N * N) return { type: 'put', i: ((N / 2) | 0) * N + ((N / 2) | 0) };
    // solo casillas cerca de fichas
    const near = empty.filter((i) => { const r = (i / N) | 0, c = i % N; for (let dr = -2; dr <= 2; dr++) for (let dc = -2; dc <= 2; dc++) { const rr = r + dr, cc = c + dc; if (rr >= 0 && rr < N && cc >= 0 && cc < N && b[rr * N + cc] != null) return true; } return false; });
    let best = near[0] ?? empty[0], bv = -1;
    for (const i of near) {
      const v = potential(b, N, i, seat) * 1.1 + potential(b, N, i, 1 - seat) + Math.random() * 4;
      if (v > bv) { bv = v; best = i; }
    }
    return { type: 'put', i: best };
  },
  botDelay: () => 900,

  demo() {
    const s = this.setup(2, { options: { size: 9 } });
    const N = 9, at = (r, c) => r * N + c;
    const st = (seat, r, c, say, wait) => ({ seat, a: { type: 'put', i: at(r, c) }, say, wait });
    return { state: s, steps: [
      st(0, 4, 2, 'Ana empieza cerca del centro.'), st(1, 3, 3, 'Leo se pone en diagonal.'),
      st(0, 4, 3, 'Ana hace dos seguidas…'), st(1, 2, 2, 'Leo prepara su diagonal.'),
      st(0, 4, 4, '¡Tres en fila!'), st(1, 4, 5, 'Leo tapa por la derecha.'),
      st(0, 4, 1, '¡Cuatro! Queda un hueco libre a la izquierda…'), st(1, 1, 1, 'Leo se despista y alarga su diagonal.'),
      st(0, 4, 0, '¡Cinco en raya! 🎉', 3500),
    ] };
  },

  render(el, s, ctx) {
    const me = ctx.mySeat;
    const myTurn = !s.over && me === s.turn;
    const sk = { clasico: ['❌', '⭕'], piedras: null, frutas: ['🍓', '🍋'] }[s.skin];
    const piece = (x) => (sk ? `<span class="gkp">${sk[x]}</span>` : `<span class="gks ${x ? 'w' : 'b'}"></span>`);
    const line = new Set(s.line || []);
    const cells = s.b.map((x, i) => `<button class="gkc ${x == null && myTurn ? 'can' : ''} ${i === s.last ? 'last' : ''} ${line.has(i) ? 'win' : ''}" data-i="${i}" ${x == null && myTurn ? '' : 'tabindex="-1"'}>${x != null ? piece(x) : ''}</button>`).join('');
    let status;
    if (s.over) status = s.tie ? '🤝 ¡Empate!' : `🏆 ¡Gana ${ctx.winnerName(s.winner)}!`;
    else status = myTurn ? `👉 ¡Te toca! Pon tu ${sk ? sk[me] : 'piedra'}` : `Turno de <b>${esc(ctx.players[s.turn])}</b>`;
    el.innerHTML = `
      <div class="players">${chipsHTML(s, ctx, (i) => (sk ? sk[i] : i ? '⚪' : '⚫'))}</div>
      <div class="status">${status}</div>
      <div class="gkwrap"><div class="gkboard ${sk ? '' : 'stones'}" style="--N:${s.N}">${cells}</div></div>
      ${logHTML(s, ctx, 2)}`;
    el.querySelectorAll('.gkc.can').forEach((b) => b.onclick = () => ctx.send({ type: 'put', i: +b.dataset.i }));
  },

  async animate(f, el, ctx) {
    const { fx } = ctx;
    const p = el.querySelector(`.gkc[data-i="${f.i}"] > span`);
    if (p) p.animate([{ transform: 'scale(0) rotate(-90deg)' }, { transform: 'scale(1.3)' }, { transform: 'scale(1)' }], { duration: 320, easing: 'ease-out' });
    ctx.sound('place');
    if (f.type === 'win' && f.line) {
      await fx.wait(300); ctx.sound('special');
      f.line.forEach((k, j) => setTimeout(() => { const c = el.querySelector(`.gkc[data-i="${k}"]`); if (c) { const q = fx.center(c); fx.sparkle(q.x, q.y, PLAYER_COLORS[f.seat], 14); } }, j * 110));
      await fx.wait(700); fx.fireworksShow(el.querySelector('.gkboard').getBoundingClientRect(), 5);
    }
  },
};
