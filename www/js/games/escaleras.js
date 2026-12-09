import { clone, die, esc, fail, pushLog, PLAYER_COLORS, diceCubeHTML, rnd } from '../util.js';
import { chipsHTML, logHTML } from './common.js';
import { BG, PROPS, E } from './oca-board.js';

// Escaleras y toboganes: tablero de 100 casillas en zigzag. Las escaleras suben, los toboganes bajan.
const N = 100;
const W = 10, H = 10.9; // unidades del tablero (la fila de abajo de todo es la salida)
export function cellRC(n) {
  const row = Math.floor((n - 1) / 10), k = (n - 1) % 10;
  return [9 - row, row % 2 === 0 ? k : 9 - k];
}
function cellXY(n) { // en %, centro de la casilla
  if (n <= 0) return [5, (10.45 / H) * 100];
  const [r, c] = cellRC(n);
  return [((c + 0.5) / W) * 100, ((r + 0.5) / H) * 100];
}

const CLASSIC = {
  up: { 2: 18, 35: 53, 45: 62, 51: 70, 74: 92, 76: 86 },
  down: { 23: 11, 49: 31, 60: 43, 69: 52, 81: 61, 97: 77 },
};
// ¿choca un tramo nuevo con los que ya hay? (en casillas: columna, fila)
const cc = (n) => { const [r, c] = cellRC(n); return [c, r]; };
function segDist(p1, p2, q1, q2) {
  const d = (p, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy || 1; let u = ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L; u = Math.max(0, Math.min(1, u)); return Math.hypot(p[0] - a[0] - u * dx, p[1] - a[1] - u * dy); };
  const cr = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  if (cr(p1, p2, q1) * cr(p1, p2, q2) < 0 && cr(q1, q2, p1) * cr(q1, q2, p2) < 0) return 0;
  return Math.min(d(p1, q1, q2), d(p2, q1, q2), d(q1, p1, p2), d(q2, p1, p2));
}
export function clearOf(segs, lo, hi) {
  const a = cc(lo), b = cc(hi);
  return segs.every(([x, y]) => segDist(a, b, cc(x), cc(y)) >= 0.9);
}
function randomBoard() {
  for (let tries = 0; tries < 2000; tries++) {
    const used = new Set([1, N]), up = {}, down = {}, segs = [];
    const free = (x) => x > 1 && x < N && !used.has(x);
    let ok = true;
    for (let i = 0; i < 12 && ok; i++) {
      const isUp = i % 2 === 0;
      let placed = false;
      for (let t = 0; t < 300 && !placed; t++) {
        const a = 2 + rnd(N - 3), len = 10 + rnd(24);
        const lo = isUp ? a : a - len, hi = isUp ? a + len : a;
        if (lo < 2 || hi > 99 || !free(lo) || !free(hi)) continue;
        if (Math.floor((lo - 1) / 10) === Math.floor((hi - 1) / 10)) continue;
        if (!clearOf(segs, lo, hi)) continue;
        used.add(lo); used.add(hi); segs.push([lo, hi]);
        if (isUp) up[lo] = hi; else down[hi] = lo;
        placed = true;
      }
      if (!placed) ok = false;
    }
    if (ok) return { up, down };
  }
  return clone(CLASSIC);
}

// Tablero ilustrado (como el de la Oca): cada casilla es una viñeta; de abajo arriba
// pradera, playa, bosque, nieve, noche estrellada y jardín.
const ROW_THEME = ['meadow', 'meadow', 'beach', 'beach', 'forest', 'forest', 'snow', 'snow', 'night', 'garden'];
const SKY_DEFS = `<linearGradient id="skyDay" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#74c0fc"/><stop offset="1" stop-color="#e7f5ff"/></linearGradient>
  <linearGradient id="skyAutumn" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffc078"/><stop offset="1" stop-color="#fff4e6"/></linearGradient>
  <linearGradient id="skySnow" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#91a7ff"/><stop offset="1" stop-color="#edf2ff"/></linearGradient>
  <linearGradient id="skyNight" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1c1f5c"/><stop offset="1" stop-color="#5f3dc4"/></linearGradient>
  <linearGradient id="skySunset" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff8787"/><stop offset="1" stop-color="#ffe066"/></linearGradient>
  <pattern id="echeck" width="20" height="20" patternUnits="userSpaceOnUse"><rect width="20" height="20" fill="#fff"/><rect width="10" height="10" fill="#222"/><rect x="10" y="10" width="10" height="10" fill="#222"/></pattern>`;
function cellPic(n) {
  const th = ROW_THEME[Math.floor((n - 1) / 10)];
  let out = BG[th]();
  if (n === N) return BG.garden() + E('🏆', 50, 54, 52) + E('🎉', 20, 22, 20) + E('🎈', 82, 24, 22);
  const P = PROPS[th];
  const a = P[(n * 5) % P.length], b = P[(n * 7 + 3) % P.length];
  out += E(a, 66, 66, 34, (n % 3 - 1) * 10);
  if (n % 2) out += E(b, 30, 42, 22);
  return out;
}
const SCENE_CACHE = {};
function sceneSVG(b) {
  const key = 'scene';
  if (SCENE_CACHE[key]) return SCENE_CACHE[key];
  const S = 100, I = 4, out = [];
  out.push(`<svg class="escene" viewBox="0 0 1000 1090" preserveAspectRatio="none"><defs>${SKY_DEFS}</defs><rect width="1000" height="1090" fill="#8d5524"/>`);
  for (let n = 1; n <= N; n++) {
    const [r, c] = cellRC(n);
    const x = c * S + I, y = r * S + I, w = S - 2 * I;
    out.push(`<clipPath id="ec${n}"><rect x="${x}" y="${y}" width="${w}" height="${w}" rx="10"/></clipPath>`);
    out.push(`<g clip-path="url(#ec${n})"><svg x="${x}" y="${y}" width="${w}" height="${w}" viewBox="0 0 100 100">${cellPic(n)}</svg></g>`);
    out.push(`<rect x="${x}" y="${y}" width="${w}" height="${w}" rx="10" fill="none" stroke="#6f4518" stroke-width="2.5"/>`);
  }
  out.push(`<rect x="${I}" y="${1000 + I}" width="${1000 - 2 * I}" height="${90 - 2 * I}" rx="10" fill="url(#echeck)"/><rect x="${1000 - 200}" y="1027" width="180" height="36" rx="12" fill="#fff"/><text x="${1000 - 110}" y="1052" text-anchor="middle" font-size="22" font-weight="800" fill="#222">🏁 SALIDA</text></svg>`);
  return (SCENE_CACHE[key] = out.join(''));
}

const SLIDE_COLORS = ['#ff6b6b', '#4dabf7', '#ffa94d', '#da77f2', '#38d9a9', '#f783ac', '#ffd43b', '#74c0fc'];

function boardSVG(b) {
  const P = (n) => { const [x, y] = cellXY(n); return [x * 10, y * 10.9]; }; // viewBox 1000 x 1090
  let out = '';
  // toboganes: curva gruesa de colores con barandilla
  Object.entries(b.down).forEach(([from, to], i) => {
    const [x1, y1] = P(+from), [x2, y2] = P(to);
    const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy) || 1;
    const bend = (i % 2 ? 1 : -1) * Math.min(70, L * 0.18);
    const cx = (x1 + x2) / 2 - (dy / L) * bend, cy = (y1 + y2) / 2 + (dx / L) * bend;
    const col = SLIDE_COLORS[i % SLIDE_COLORS.length];
    const d = `M${x1} ${y1} Q${cx} ${cy} ${x2} ${y2}`;
    out += `<g class="eslide"><path d="${d}" stroke="rgba(0,0,0,.22)" stroke-width="28" fill="none" stroke-linecap="round" transform="translate(3 5)"/>
      <path d="${d}" stroke="${col}" stroke-width="26" fill="none" stroke-linecap="round"/>
      <path d="${d}" stroke="rgba(255,255,255,.5)" stroke-width="10" fill="none" stroke-linecap="round"/>
      <circle cx="${x2}" cy="${y2}" r="12" fill="${col}" stroke="#fff" stroke-width="3"/>
      <circle cx="${x1}" cy="${y1}" r="20" fill="${col}" stroke="#fff" stroke-width="4"/><text x="${x1}" y="${y1 + 8}" font-size="22" text-anchor="middle">🛝</text></g>`;
  });
  // escaleras: dos largueros y peldaños
  Object.entries(b.up).forEach(([from, to]) => {
    const [x1, y1] = P(+from), [x2, y2] = P(to);
    const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy) || 1;
    const ox = (-dy / L) * 14, oy = (dx / L) * 14;
    let rungs = '';
    const k = Math.max(2, Math.round(L / 36));
    for (let j = 1; j < k; j++) { const t = j / k; const x = x1 + dx * t, y = y1 + dy * t; rungs += `<line x1="${x - ox}" y1="${y - oy}" x2="${x + ox}" y2="${y + oy}"/>`; }
    out += `<g class="eladder"><g stroke="rgba(0,0,0,.25)" stroke-width="7" transform="translate(3 5)"><line x1="${x1 - ox}" y1="${y1 - oy}" x2="${x2 - ox}" y2="${y2 - oy}"/><line x1="${x1 + ox}" y1="${y1 + oy}" x2="${x2 + ox}" y2="${y2 + oy}"/></g>
      <g stroke="#8d5a2b" stroke-width="5" stroke-linecap="round">${rungs}</g>
      <g stroke="#c98a4b" stroke-width="7" stroke-linecap="round"><line x1="${x1 - ox}" y1="${y1 - oy}" x2="${x2 - ox}" y2="${y2 - oy}"/><line x1="${x1 + ox}" y1="${y1 + oy}" x2="${x2 + ox}" y2="${y2 + oy}"/></g></g>`;
  });
  return `<svg class="esvg" viewBox="0 0 1000 1090" preserveAspectRatio="none">${out}</svg>`;
}
// números de las casillas, siempre por encima de escaleras y toboganes
function numsSVG(b) {
  let out = '';
  for (let n = 1; n <= N; n++) {
    const [r, c] = cellRC(n), x = c * 100 + 4, y = r * 100 + 4;
    const col = b.up[n] ? '#2f9e44' : b.down[n] ? '#e03131' : n === N ? '#f59f00' : '#fff';
    out += `<circle cx="${x + 15}" cy="${y + 15}" r="14" fill="${col}" stroke="#6f4518" stroke-width="2"/><text x="${x + 15}" y="${y + 20.5}" text-anchor="middle" font-size="${n === N ? 12 : 15}" font-weight="800" fill="${col === '#fff' ? '#5c3d2e' : '#fff'}">${n}</text>`;
    const dest = b.up[n] || b.down[n];
    if (dest) out += `<text x="${x + 86}" y="${y + 90}" text-anchor="end" font-size="17" font-weight="800" fill="#fff" stroke="${col}" stroke-width="5" paint-order="stroke">${b.up[n] ? '⬆' : '⬇'}${dest}</text>`;
  }
  return `<svg class="esvg enums" viewBox="0 0 1000 1090" preserveAspectRatio="none">${out}</svg>`;
}

// punto del tobogán (misma curva que el dibujo) para la animación
function slidePath(b, from) {
  const keys = Object.keys(b.down);
  const i = keys.indexOf(String(from));
  const [x1, y1] = cellXY(from), [x2, y2] = cellXY(b.down[from]);
  const X1 = x1 * 10, Y1 = y1 * 10.9, X2 = x2 * 10, Y2 = y2 * 10.9;
  const dx = X2 - X1, dy = Y2 - Y1, L = Math.hypot(dx, dy) || 1;
  const bend = (i % 2 ? 1 : -1) * Math.min(140, L * 0.35);
  const cx = (X1 + X2) / 2 - (dy / L) * bend, cy = (Y1 + Y2) / 2 + (dx / L) * bend;
  const pts = [];
  for (let k = 1; k <= 10; k++) {
    const t = k / 10, u = 1 - t;
    pts.push([(u * u * X1 + 2 * u * t * cx + t * t * X2) / 10, (u * u * Y1 + 2 * u * t * cy + t * t * Y2) / 10.9]);
  }
  return pts;
}

export default {
  id: 'escaleras',
  name: 'Escaleras y toboganes',
  icon: '🪜',
  color: '#f08c00',
  cat: 'mesa',
  minPlayers: 2,
  maxPlayers: 6,
  moveSound: 'move',
  blurb: 'Tira el dado y sube por las escaleras… ¡pero cuidado con los toboganes! Gana quien llegue al 100.',
  options: [
    { id: 'tablero', label: '🗺️ Tablero', type: 'choice', def: 'clasico', choices: [{ v: 'clasico', label: '📋 Siempre el mismo' }, { v: 'aleatorio', label: '🔀 Distinto cada partida' }] },
    { id: 'exacto', label: '🎯 Hay que llegar justo al 100 (si te pasas, rebotas)', type: 'bool', def: true },
    { id: 'seis', label: '🎲 Con un 6 vuelves a tirar', type: 'bool', def: true },
  ],
  rules: `
    <p>Carrera por un tablero de <b>100 casillas</b> en zigzag. Por turnos, tira el dado y avanza.</p>
    <ul class="ruleicons">
      <li><span>🪜</span><b>Escalera</b> — si caes al pie de una escalera, subes hasta arriba.</li>
      <li><span>🛝</span><b>Tobogán</b> — si caes en lo alto de un tobogán, bajas hasta el final.</li>
      <li><span>🎲</span><b>Un 6</b> — vuelves a tirar (se puede quitar en las opciones). Con tres seises seguidos se acaba tu turno.</li>
      <li><span>🏆</span><b>Casilla 100</b> — gana el primero en llegar. Con la opción "justo", si te pasas rebotas hacia atrás.</li>
    </ul>`,

  setup(n, opts = {}) {
    const o = opts.options || {};
    const board = o.tablero === 'aleatorio' ? randomBoard() : clone(CLASSIC);
    return { n, pos: Array(n).fill(0), turn: 0, v: 0, dieVal: null, sixes: 0, board, exacto: o.exacto !== false, seis: o.seis !== false, log: ['🪜 ¡A subir escaleras!'] };
  },
  turnOf: (s) => (s.over ? null : s.turn),
  isOver: (s) => !!s.over,

  action(st, seat, a) {
    const s = clone(st);
    s.v++; s.fx = null;
    if (s.over) fail('La partida ha terminado');
    if (seat !== s.turn) fail('No es tu turno');
    if (a.type !== 'roll') fail('Acción desconocida');
    const d = s.demo && a.die ? a.die : die();
    s.dieVal = d; s.rollId = s.v;
    const from = s.pos[seat];
    const walk = [];
    let p = from;
    if (!s.exacto) { for (let k = 0; k < d && p < N; k++) walk.push(++p); }
    else for (let k = 0, dir = 1; k < d; k++) { if (p === N) dir = -1; p += dir; walk.push(p); }
    if (s.exacto && from + d > N) pushLog(s, `{${seat}} saca un ${d} y rebota hasta la ${p}`);
    else pushLog(s, `{${seat}} saca un ${d} → casilla ${p}`);
    let jump = null, text = null, emoji = null, type = 'move';
    const landed = p;
    if (s.board.up[p]) { jump = 'up'; p = s.board.up[p]; text = `¡Escalera! Sube a la ${p}`; emoji = '🪜'; type = 'special'; pushLog(s, `{${seat}} sube por la escalera hasta la ${p} 🪜`); }
    else if (s.board.down[p]) { jump = 'down'; p = s.board.down[p]; text = `¡Tobogán! Baja a la ${p}`; emoji = '🛝'; type = 'bad'; pushLog(s, `{${seat}} se tira por el tobogán hasta la ${p} 🛝`); }
    s.pos[seat] = p;
    const walkMs = walk.length * 190 + 150;
    s.fx = { id: s.v, type, seat, walk, from, landed, jump, to: p, text, emoji, noFlip: ['e' + seat], bannerDelay: walkMs };
    if (p === N) {
      s.over = true; s.winner = seat;
      s.fx = { ...s.fx, type: 'win', text: '¡Llegó a la casilla 100!', emoji: '🏆', goal: true };
      pushLog(s, `🏆 {${seat}} llega a la meta`);
      return s;
    }
    if (s.seis && d === 6 && s.sixes < 2) { s.sixes++; pushLog(s, `{${seat}} sacó un 6: ¡vuelve a tirar!`); return s; }
    s.sixes = 0;
    s.turn = (s.turn + 1) % s.n;
    return s;
  },

  bot: () => ({ type: 'roll' }),
  botDelay: (s) => (s.fx && s.fx.jump ? 3000 : 2000),

  demo() {
    const s = this.setup(2);
    return { state: s, steps: [
      { say: 'Por turnos, tira el dado y avanza por el camino en zigzag: de izquierda a derecha y luego al revés.', seat: 0, a: { type: 'roll', die: 5 }, wait: 2600 },
      { say: 'Leo saca un 2… ¡cae al pie de una escalera 🪜 y sube hasta la 18!', seat: 1, a: { type: 'roll', die: 2 }, wait: 3600 },
      { say: 'Ana saca un 2: casilla 7.', seat: 0, a: { type: 'roll', die: 2 }, wait: 2400 },
      { say: 'Ojo con lo alto de los toboganes 🛝: si caes ahí, bajas.', patch: (st) => { st.pos[1] = 21; }, wait: 1200 },
      { say: 'Leo saca un 2… ¡a la 23 y tobogán abajo hasta la 11!', seat: 1, a: { type: 'roll', die: 2 }, wait: 3800 },
      { say: 'Para ganar hay que llegar justo a la 100.', patch: (st) => { st.pos[0] = 96; st.turn = 0; }, wait: 1200 },
      { say: 'Ana saca un 4… ¡y gana!', seat: 0, a: { type: 'roll', die: 4 }, wait: 4000 },
    ] };
  },

  render(el, s, ctx) {
    const me = ctx.mySeat;
    const myTurn = me === s.turn && !s.over;
    const b = s.board;
    const cells = sceneSVG(b);
    const byPos = {};
    s.pos.forEach((p, i) => { (byPos[p] = byPos[p] || []).push(i); });
    const toks = s.pos.map((p, i) => {
      const g = byPos[p], k = g.indexOf(i), m = g.length;
      let [x, y] = cellXY(p);
      if (p === 0) x = 6 + i * 9;
      else if (m > 1) { const cols = m > 2 ? 3 : 2; x += ((k % cols) - (cols - 1) / 2) * 3.2; y += (Math.floor(k / cols) - (Math.ceil(m / cols) - 1) / 2) * 3; }
      return `<div class="etok ${m > 1 && p ? 'small' : ''} ${i === s.turn && !s.over ? 'turn' : ''}" data-flip="e${i}" data-etok="${i}" style="left:${x}%;top:${y}%;--pc:${PLAYER_COLORS[i]}">${ctx.avatar(i)}</div>`;
    }).join('');
    let status;
    if (s.over) status = `🏆 ¡Gana ${ctx.winnerName(s.winner)}!`;
    else if (myTurn) status = s.sixes ? '🎲 ¡Sacaste un 6! Tira otra vez' : '👉 ¡Te toca! Tira el dado';
    else status = `Turno de <b>${esc(ctx.players[s.turn])}</b>`;
    el.innerHTML = `
      <div class="players">${chipsHTML(s, ctx, (i) => `📍${s.pos[i]}`)}</div>
      <div class="status">${status}</div>
      <div class="ewrap"><div class="eboard ${ctx.ui.epeek ? 'peek' : ''}">${cells}${boardSVG(b)}${numsSVG(b)}${toks}</div><button class="epeekbtn" data-epeek>${ctx.ui.epeek ? '🪜 Ver escaleras' : '👁️ Ver casillas'}</button></div>
      <div class="dicebar">
        <button class="die3d" data-roll ${myTurn ? '' : 'disabled'} style="--c:${PLAYER_COLORS[s.turn]}">${diceCubeHTML(s.dieVal || 5)}</button>
        ${logHTML(s, ctx, 3)}
      </div>`;
    el.querySelector('[data-roll]').onclick = () => ctx.send({ type: 'roll' });
    el.querySelector('[data-epeek]').onclick = () => { ctx.ui.epeek = !ctx.ui.epeek; ctx.rerender(); };
  },

  async animate(f, el, ctx) {
    const { fx } = ctx;
    const board = el.querySelector('.eboard');
    const real = el.querySelector(`[data-etok="${f.seat}"]`);
    if (!board || !real || !f.walk) return;
    const br = board.getBoundingClientRect();
    const pt = (xy) => ({ x: br.left + (xy[0] / 100) * br.width, y: br.top + (xy[1] / 100) * br.height });
    const size = br.width / 10 * 0.72;
    const html = `<div class="etok ghost" style="--pc:${PLAYER_COLORS[f.seat]};font-size:${size * 0.55}px">${ctx.avatar(f.seat)}</div>`;
    real.style.opacity = '0';
    let at = f.from === 0 ? pt([6 + f.seat * 9, cellXY(0)[1]]) : pt(cellXY(f.from));
    for (const n of f.walk) {
      const to = pt(cellXY(n));
      ctx.sound('move');
      await fx.fly(html, at, to, { size, arc: 22, duration: 180, linear: true });
      at = to;
    }
    if (f.jump === 'up') {
      ctx.sound('special');
      fx.sparkle(at.x, at.y, '#ffd43b', 14);
      const to = pt(cellXY(f.to));
      await fx.fly(html, at, to, { size, arc: 0, duration: 260 + Math.hypot(to.x - at.x, to.y - at.y) * 2.2, linear: true });
      at = to;
      fx.sparkle(at.x, at.y, '#69db7c', 18);
    } else if (f.jump === 'down') {
      ctx.sound('whoosh');
      for (const p of slidePath(ctx.state.board, f.landed)) {
        const to = pt(p);
        await fx.fly(html, at, to, { size, arc: 0, duration: 70, linear: true, spin: 0.1 });
        at = to;
      }
      ctx.sound('bad');
      fx.emojiRain(at.x, at.y, '💨', 4, { up: true, speed: 2, size: 22 });
    }
    if (f.goal) { fx.fireworksShow(br, 9); ctx.sound('firework'); fx.sparkle(at.x, at.y, '#ffd43b', 30, 2); }
    real.style.opacity = '';
    real.animate([{ transform: 'translate(-50%,-50%) scale(1.6)' }, { transform: 'translate(-50%,-50%) scale(1)' }], { duration: 300, easing: 'cubic-bezier(.3,1.6,.6,1)' });
  },
};
