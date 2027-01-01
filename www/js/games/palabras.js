import { clone, esc, fail, pushLog, shuffle, PLAYER_COLORS } from '../util.js';
import { chipsHTML, logHTML } from './common.js';
import { hasWord, dictReady, dictWords, loadDict } from './dict.js';

// Letras cruzadas: cada uno tiene 7 letras y por turnos forma palabras que se cruzan en el tablero.
// Las casillas de colores multiplican los puntos. Las palabras se comprueban con el diccionario.
const RACK = 7, BINGO = 50;
const VAL = { a: 1, e: 1, o: 1, i: 1, s: 1, n: 1, r: 1, u: 1, l: 1, t: 1, d: 2, g: 2, c: 3, b: 3, m: 3, p: 3, f: 4, h: 4, v: 4, y: 4, q: 5, j: 8, ñ: 8, x: 8, z: 10, k: 10, '?': 0 };
const BAG = { a: 13, e: 12, o: 10, i: 6, s: 6, n: 5, r: 6, u: 5, l: 4, t: 4, d: 5, c: 5, g: 2, b: 2, m: 2, p: 2, f: 1, h: 2, v: 1, y: 1, q: 1, j: 1, ñ: 1, x: 1, z: 1, k: 1, '?': 2 };
const LETTERS = 'abcdefghijklmnñopqrstuvwxyz'.split('');
const LIDX = Object.fromEntries(LETTERS.map((l, i) => [l, i]));

// casillas especiales: se definen en un octavo del tablero y se reflejan
const LAYOUTS = {
  15: { P3: [[0, 3]], P2: [[2, 6], [4, 4], [7, 7]], L3: [[1, 4], [5, 6]], L2: [[0, 0], [2, 2], [3, 7], [6, 4]] },
  11: { P3: [[0, 2]], P2: [[3, 3], [1, 5], [5, 5]], L3: [[1, 3], [4, 0]], L2: [[0, 0], [2, 2], [4, 4], [3, 5]] },
};
const PREM_CACHE = {};
export function premiums(S) {
  if (PREM_CACHE[S]) return PREM_CACHE[S];
  const out = Array(S * S).fill(null);
  for (const kind of ['P3', 'P2', 'L3', 'L2']) {
    for (const [r, c] of LAYOUTS[S][kind]) {
      for (const [a, b] of [[r, c], [c, r]]) for (const x of [a, S - 1 - a]) for (const y of [b, S - 1 - b]) if (!out[x * S + y]) out[x * S + y] = kind;
    }
  }
  return (PREM_CACHE[S] = out);
}
const PREM_LABEL = { P3: '3P', P2: '2P', L3: '3L', L2: '2L' };

function newBag() {
  const bag = [];
  let id = 0;
  Object.entries(BAG).forEach(([l, k]) => { for (let i = 0; i < k; i++) bag.push({ id: id++, l }); });
  return shuffle(bag);
}
const rackSum = (rack) => rack.reduce((a, t) => a + (t ? VAL[t.l] : 0), 0);
const up = (w) => w.toUpperCase();

// Comprueba una jugada (fichas nuevas {r, c, l, b}) y calcula sus puntos.
export function evaluate(s, tiles, useDict = true) {
  const S = s.size, B = s.board, P = premiums(S);
  const bad = (err, extra = {}) => ({ ok: false, err, ...extra });
  if (!tiles.length) return bad('Pon alguna ficha en el tablero');
  const at = new Map();
  for (const t of tiles) {
    if (!(t.r >= 0 && t.r < S && t.c >= 0 && t.c < S)) return bad('Fuera del tablero');
    const k = t.r * S + t.c;
    if (B[k] || at.has(k)) return bad('Esa casilla ya está ocupada');
    if (!/^[a-zñ]$/.test(t.l || '')) return bad('Elige qué letra es el comodín');
    at.set(k, t);
  }
  const get = (r, c) => (r < 0 || c < 0 || r >= S || c >= S ? null : B[r * S + c] || at.get(r * S + c) || null);
  const rows = new Set(tiles.map((t) => t.r)), cols = new Set(tiles.map((t) => t.c));
  let dr, dc;
  if (tiles.length === 1) { const t = tiles[0]; if (get(t.r, t.c - 1) || get(t.r, t.c + 1)) { dr = 0; dc = 1; } else { dr = 1; dc = 0; } }
  else if (rows.size === 1) { dr = 0; dc = 1; } else if (cols.size === 1) { dr = 1; dc = 0; } else return bad('Las letras tienen que ir en una sola fila o en una sola columna');
  const along = tiles.map((t) => (dr ? t.r : t.c)).sort((a, b) => a - b);
  const t0 = tiles[0];
  for (let p = along[0]; p <= along[along.length - 1]; p++) if (!(dr ? get(p, t0.c) : get(t0.r, p))) return bad('No puede haber huecos entre las letras');
  const empty = B.every((x) => !x);
  const mid = (S - 1) / 2;
  if (empty) {
    if (!at.has(mid * S + mid)) return bad('La primera palabra tiene que pasar por la estrella ★ del centro');
    if (tiles.length < 2) return bad('La primera palabra necesita al menos 2 letras');
  } else {
    const touch = tiles.some((t) => [[-1, 0], [1, 0], [0, -1], [0, 1]].some(([a, b]) => { const r = t.r + a, c = t.c + b; return r >= 0 && c >= 0 && r < S && c < S && B[r * S + c]; }));
    if (!touch) return bad('La palabra tiene que tocar o cruzar alguna del tablero');
  }
  const read = (r, c, a, b) => {
    while (get(r - a, c - b)) { r -= a; c -= b; }
    let w = '', sum = 0, mult = 1;
    const cells = [];
    while (get(r, c)) {
      const k = r * S + c, cell = get(r, c), isNew = at.has(k);
      let v = cell.b ? 0 : VAL[cell.l];
      if (isNew) { const pm = P[k]; if (pm === 'L2') v *= 2; else if (pm === 'L3') v *= 3; else if (pm === 'P2') mult *= 2; else if (pm === 'P3') mult *= 3; }
      w += cell.l; sum += v; cells.push(k);
      r += a; c += b;
    }
    return { w, pts: sum * mult, cells };
  };
  const words = [];
  const main = read(t0.r, t0.c, dr, dc);
  if (main.w.length >= 2) words.push(main);
  for (const t of tiles) { const x = read(t.r, t.c, dc, dr); if (x.w.length >= 2) words.push(x); }
  if (!words.length) return bad('Forma una palabra de al menos 2 letras');
  if (useDict) {
    const wrong = words.filter((x) => hasWord(x.w) === false);
    if (wrong.length) return bad(`«${wrong.map((x) => up(x.w)).join('», «')}» no está en el diccionario`, { badWords: wrong.map((x) => x.cells) });
  }
  const bingo = tiles.length === RACK;
  const score = words.reduce((a, x) => a + x.pts, 0) + (bingo ? BINGO : 0);
  return { ok: true, words: words.map((x) => ({ w: x.w, pts: x.pts })), score, bingo };
}

// ---------- la máquina: busca palabras del diccionario que quepan cruzando letras del tablero ----------
const LEN_CACHE = {};
function wordsUpTo(n) {
  const all = dictWords();
  const key = `${n}:${all.length}`;
  if (!LEN_CACHE[key]) LEN_CACHE[key] = all.filter((w) => w.length <= n);
  return LEN_CACHE[key];
}
export function findMoves(s, seat, maxLen = 8, budget = 1500) {
  const S = s.size, B = s.board, rack = s.racks[seat];
  const cnt = new Int8Array(LETTERS.length);
  let blanks = 0;
  rack.forEach((t) => { if (t.l === '?') blanks++; else cnt[LIDX[t.l]]++; });
  const onBoard = new Map();
  B.forEach((x, k) => { if (x) { if (!onBoard.has(x.l)) onBoard.set(x.l, []); onBoard.get(x.l).push(k); } });
  const empty = onBoard.size === 0;
  const mid = (S - 1) / 2;
  const moves = [];
  const t0 = Date.now();
  const need = new Int8Array(LETTERS.length);
  const list = wordsUpTo(Math.min(maxLen, S));
  const tryAt = (w, r0, c0, dr, dc) => {
    const L = w.length;
    const r1 = r0 + dr * (L - 1), c1 = c0 + dc * (L - 1);
    if (r0 < 0 || c0 < 0 || r1 >= S || c1 >= S) return;
    if (r0 - dr >= 0 && c0 - dc >= 0 && B[(r0 - dr) * S + c0 - dc]) return;
    if (r1 + dr < S && c1 + dc < S && B[(r1 + dr) * S + c1 + dc]) return;
    const used = new Set(), tiles = [];
    let viaBoard = false;
    for (let i = 0; i < L; i++) {
      const r = r0 + dr * i, c = c0 + dc * i, cell = B[r * S + c], l = w[i];
      if (cell) { if (cell.l !== l) return; viaBoard = true; continue; }
      let t = rack.find((x) => x.l === l && !used.has(x.id));
      if (!t) { t = rack.find((x) => x.l === '?' && !used.has(x.id)); if (!t) return; tiles.push({ id: t.id, r, c, l, b: true }); }
      else tiles.push({ id: t.id, r, c, l });
      used.add(t.id);
    }
    if (!tiles.length || (!empty && !viaBoard)) return;
    const ev = evaluate(s, tiles, true);
    if (ev.ok) moves.push({ tiles, score: ev.score, words: ev.words });
  };
  for (let wi = 0; wi < list.length; wi++) {
    if ((wi & 1023) === 0 && Date.now() - t0 > budget) break;
    const w = list[wi];
    if (w.length < 2) continue;
    // ¿cuántas letras faltan en el atril? (las tiene que poner el tablero o un comodín)
    let miss = 0, missOnBoard = true;
    for (let i = 0; i < w.length; i++) { const x = LIDX[w[i]]; need[x]++; if (need[x] > cnt[x]) { miss++; if (!onBoard.has(w[i])) missOnBoard = false; } }
    for (let i = 0; i < w.length; i++) need[LIDX[w[i]]] = 0;
    if (empty) {
      if (miss > blanks || w.length > RACK) continue;
      for (let c0 = mid - w.length + 1; c0 <= mid; c0++) tryAt(w, mid, c0, 0, 1);
      continue;
    }
    if (miss > blanks + 3 || (miss > blanks && !missOnBoard) || w.length - 1 > RACK + 2) continue;
    const seen = new Set();
    for (let j = 0; j < w.length; j++) {
      const cells = onBoard.get(w[j]);
      if (!cells) continue;
      for (const k of cells) {
        const r = (k / S) | 0, c = k % S;
        for (const [dr, dc] of [[0, 1], [1, 0]]) {
          const r0 = r - dr * j, c0 = c - dc * j, key = r0 * 64 + c0 + (dr ? 10000 : 0);
          if (seen.has(key)) continue;
          seen.add(key);
          tryAt(w, r0, c0, dr, dc);
        }
      }
    }
  }
  return moves;
}

function nextTurn(s) { s.turn = (s.turn + 1) % s.n; }
function draw(s, seat) { while (s.racks[seat].length < RACK && s.bag.length) s.racks[seat].push(s.bag.pop()); }
function endGame(s, finisher) {
  const left = s.racks.map(rackSum);
  if (finisher != null) {
    const gain = left.reduce((a, v, k) => (k === finisher ? a : a + v), 0);
    s.scores[finisher] += gain;
    s.racks.forEach((_, k) => { if (k !== finisher) s.scores[k] -= left[k]; });
    pushLog(s, `{${finisher}} se queda sin letras y suma ${gain} de las que les quedan a los demás`);
  } else {
    s.racks.forEach((_, k) => { s.scores[k] -= left[k]; });
    pushLog(s, 'Nadie puede seguir: se restan las letras que quedan');
  }
  s.over = true;
  let best = 0;
  s.scores.forEach((v, k) => { if (v > s.scores[best]) best = k; });
  s.winner = best;
  s.tie = s.scores.filter((v) => v === s.scores[best]).length > 1;
  s.fx = { id: s.v, type: 'win', text: `¡Gana {${best}} con ${s.scores[best]} puntos!`, emoji: '🏆' };
}

export default {
  id: 'palabras',
  name: 'Letras cruzadas',
  icon: '🔤',
  color: '#1c7ed6',
  cat: 'clasicos',
  minPlayers: 2,
  maxPlayers: 4,
  moveSound: 'move',
  blurb: 'Forma palabras con tus 7 letras cruzándolas en el tablero. ¡Las casillas de colores multiplican los puntos!',
  options: [
    { id: 'size', label: '🔲 Tablero', type: 'choice', def: 15, choices: [{ v: 15, label: '🟦 Grande (15×15)' }, { v: 11, label: '🟩 Pequeño (11×11, más rápido)' }] },
    { id: 'botlvl', label: '🤖 Nivel de la máquina', type: 'choice', def: 2, choices: [{ v: 1, label: '🟢 Fácil' }, { v: 2, label: '🟡 Normal' }, { v: 3, label: '🔴 Difícil' }] },
  ],
  rules: `
    <p>Cada jugador tiene <b>7 letras</b>. Por turnos, coloca letras en una sola fila o columna para formar una palabra que <b>toque o cruce</b> las que ya hay. La primera pasa por la estrella ★ del centro.</p>
    <ul class="ruleicons">
      <li><span>🔢</span><b>Puntos</b> — cada letra vale lo que pone en su esquina. Cuentan todas las palabras nuevas que se formen.</li>
      <li><span class="wleg L2">2L</span><b>Letra doble / triple</b> — esa letra vale el doble o el triple.</li>
      <li><span class="wleg P2">2P</span><b>Palabra doble / triple</b> — toda la palabra vale el doble o el triple.</li>
      <li><span>⭐</span><b>Comodín</b> — la ficha en blanco vale por la letra que quieras (0 puntos).</li>
      <li><span>🎉</span><b>¡Pleno!</b> — si usas tus 7 letras de golpe, +50.</li>
      <li><span>📖</span><b>Diccionario</b> — solo valen palabras que existan (sin nombres propios). Las tildes no cuentan.</li>
      <li><span>🔄</span><b>Cambiar o pasar</b> — en vez de jugar puedes cambiar letras por otras de la bolsa, o pasar.</li>
      <li><span>🏁</span><b>Final</b> — cuando se acaba la bolsa y alguien gasta todas sus letras (o nadie puede jugar). A cada uno se le restan las letras que le queden.</li>
    </ul>`,

  setup(n, opts = {}) {
    const o = opts.options || {};
    const size = +o.size === 11 ? 11 : 15;
    const bag = newBag();
    const racks = Array.from({ length: n }, () => bag.splice(-RACK));
    return { n, size, board: Array(size * size).fill(null), racks, bag, scores: Array(n).fill(0), turn: 0, v: 0, zeros: 0, last: [], botlvl: +o.botlvl || 2, log: ['🔤 ¡A formar palabras!'] };
  },
  turnOf: (s) => (s.over ? null : s.turn),
  isOver: (s) => !!s.over,

  viewFor(s, seat) {
    const v = { ...s, bagN: s.bag.length, bag: [] };
    v.racks = s.racks.map((r, k) => (k === seat || s.over ? r : r.map(() => null)));
    return v;
  },

  action(st, seat, a) {
    const s = clone(st);
    s.v++; s.fx = null;
    if (s.over) fail('La partida ha terminado');
    if (seat !== s.turn) fail('No es tu turno');
    const rack = s.racks[seat];
    if (a.type === 'play') {
      if (!Array.isArray(a.tiles) || !a.tiles.length || a.tiles.length > RACK) fail('Jugada no válida');
      if (!s.demo && !dictReady()) { loadDict(); fail('📖 El diccionario aún se está cargando, prueba en un momento'); }
      const ids = new Set();
      const tiles = a.tiles.map((t) => {
        const rt = rack.find((x) => x.id === t.id);
        if (!rt || ids.has(t.id)) fail('Esa letra no es tuya');
        ids.add(t.id);
        return rt.l === '?' ? { id: t.id, r: t.r, c: t.c, l: String(t.l || '').toLowerCase(), b: true } : { id: t.id, r: t.r, c: t.c, l: rt.l };
      });
      const ev = evaluate(s, tiles, !s.demo);
      if (!ev.ok) fail(ev.err);
      tiles.forEach((t) => { s.board[t.r * s.size + t.c] = t.b ? { l: t.l, b: true } : { l: t.l }; });
      s.racks[seat] = rack.filter((x) => !ids.has(x.id));
      s.scores[seat] += ev.score;
      s.last = tiles.map((t) => t.r * s.size + t.c);
      s.zeros = 0;
      pushLog(s, `{${seat}} forma ${ev.words.map((x) => `${up(x.w)} (${x.pts})`).join(', ')}${ev.bingo ? ' ¡PLENO +50!' : ''} → +${ev.score}`);
      s.fx = { id: s.v, type: ev.bingo ? 'special' : 'move', seat, cells: s.last, score: ev.score, text: ev.bingo ? `¡Pleno de {${seat}}! +${BINGO}` : null, emoji: '🎉' };
      draw(s, seat);
      if (!s.racks[seat].length && !s.bag.length) { endGame(s, seat); return s; }
      nextTurn(s);
      return s;
    }
    if (a.type === 'swap') {
      const ids = new Set(a.ids || []);
      if (!ids.size) fail('Elige qué letras quieres cambiar');
      if (s.bag.length < RACK) fail('Quedan menos de 7 letras en la bolsa: ya no se puede cambiar');
      const out = rack.filter((x) => ids.has(x.id));
      if (out.length !== ids.size) fail('Esa letra no es tuya');
      s.racks[seat] = rack.filter((x) => !ids.has(x.id));
      draw(s, seat);
      s.bag = shuffle([...s.bag, ...out]);
      pushLog(s, `{${seat}} cambia ${out.length} letra${out.length > 1 ? 's' : ''}`);
      s.last = [];
    } else if (a.type === 'pass') {
      pushLog(s, `{${seat}} pasa`);
    } else fail('Acción desconocida');
    s.zeros++;
    if (s.zeros >= s.n * 2) { endGame(s, null); return s; }
    nextTurn(s);
    return s;
  },

  bot(s, seat) {
    const lvl = s.botlvl || 2;
    if (!dictReady()) return { type: 'pass' };
    const moves = findMoves(s, seat, lvl === 1 ? 5 : lvl === 2 ? 7 : 9, lvl === 3 ? 2500 : 1200);
    if (moves.length) {
      moves.sort((x, y) => y.score - x.score);
      let m;
      if (lvl === 3) m = moves[0];
      else if (lvl === 2) m = moves[Math.floor(Math.random() * Math.max(1, Math.ceil(moves.length * 0.25)))];
      else { const lo = Math.floor(moves.length * 0.4), hi = Math.max(lo + 1, Math.ceil(moves.length * 0.8)); m = moves[lo + Math.floor(Math.random() * (hi - lo))]; }
      return { type: 'play', tiles: m.tiles.map(({ id, r, c, l }) => ({ id, r, c, l })) };
    }
    const rack = s.racks[seat];
    if (s.bag.length >= RACK) {
      // se queda con dos vocales como mucho y cambia el resto
      let keep = 0;
      const ids = rack.filter((t) => { if ('aeo'.includes(t.l) && keep < 2) { keep++; return false; } return true; }).map((t) => t.id);
      return { type: 'swap', ids: ids.length ? ids : rack.map((t) => t.id) };
    }
    return { type: 'pass' };
  },
  botDelay: () => 3200, // un poco de calma para que dé tiempo a ir probando palabras

  demo() {
    const s = this.setup(2, { options: { size: 11 } });
    const T = (id, l) => ({ id: 900 + id, l });
    s.racks[0] = [T(0, 'c'), T(1, 'a'), T(2, 's'), T(3, 'a'), T(4, 'r'), T(5, 't'), T(6, 'e')];
    s.racks[1] = [T(10, 'o'), T(11, 'l'), T(12, 'm'), T(13, 'i'), T(14, 'n'), T(15, 'e'), T(16, 'u')];
    s.bag = s.bag.filter((t) => t.l !== '?');
    return { state: s, steps: [
      { say: 'Cada uno tiene 7 letras. Ana forma CASA pasando por la estrella ★ del centro.', seat: 0, a: { type: 'play', tiles: [{ id: 900, r: 5, c: 3 }, { id: 901, r: 5, c: 4 }, { id: 902, r: 5, c: 5 }, { id: 903, r: 5, c: 6 }] }, wait: 3200 },
      { say: 'Leo cruza con SOL aprovechando la S de CASA. Solo cuentan las casillas especiales que tapan sus letras nuevas.', seat: 1, a: { type: 'play', tiles: [{ id: 910, r: 6, c: 5 }, { id: 911, r: 7, c: 5 }] }, wait: 3600 },
      { say: 'Ana baja CERO desde la C de CASA. Las casillas de colores multiplican: 2L/3L la letra, 2P/3P la palabra entera.', seat: 0, patch: (st) => { st.racks[0].push({ id: 920, l: 'o' }); }, a: { type: 'play', tiles: [{ id: 906, r: 6, c: 3 }, { id: 904, r: 7, c: 3 }, { id: 920, r: 8, c: 3 }] }, wait: 4200 },
      { say: 'Si usas tus 7 letras de golpe: ¡pleno, +50! Gana quien más sume cuando se acaban las letras.', wait: 3000 },
    ] };
  },

  render(el, s, ctx) {
    const S = s.size, P = premiums(S), mid = (S - 1) / 2;
    const me = ctx.mySeat;
    const myTurn = !s.over && me === s.turn;
    const ui = ctx.ui;
    if (ui.wzoom == null) ui.wzoom = (typeof innerWidth === 'number' ? innerWidth : 999) < 560; // en el móvil, tablero ampliado de entrada
    const rack = me != null && s.racks[me] ? s.racks[me].filter(Boolean) : [];
    const canPlan = !s.over && rack.length > 0; // se puede ir probando aunque no sea tu turno
    if (ui.wSeat !== me) { ui.wSeat = me; ui.pl = []; ui.order = []; ui.sel = null; ui.swap = null; }
    const bumped = (ui.pl || []).some((p) => rack.some((t) => t.id === p.id) && s.board[p.r * S + p.c]);
    ui.pl = (ui.pl || []).filter((p) => rack.some((t) => t.id === p.id) && !s.board[p.r * S + p.c]);
    if (bumped) ctx.toast('↩️ Han jugado donde probabas: esas letras vuelven a tu atril');
    ui.order = (ui.order || []).filter((id) => rack.some((t) => t.id === id));
    rack.forEach((t) => { if (!ui.order.includes(t.id)) ui.order.push(t.id); });
    if (ui.sel != null && !rack.some((t) => t.id === ui.sel && !ui.pl.some((p) => p.id === t.id))) ui.sel = null;
    if (!myTurn) ui.swap = null;
    if (!canPlan) ui.pick = null;
    const byId = Object.fromEntries(rack.map((t) => [t.id, t]));
    const placed = new Map(ui.pl.map((p) => [p.r * S + p.c, p]));
    const tiles = ui.pl.map((p) => ({ ...p, b: byId[p.id].l === '?' }));
    const ev = tiles.length ? evaluate(s, tiles, dictReady()) : null;
    const badCells = new Set(ev && ev.badWords ? ev.badWords.flat() : []);
    const last = new Set(s.last || []);
    let cells = '';
    for (let k = 0; k < S * S; k++) {
      const x = s.board[k], p = placed.get(k);
      if (x) cells += `<div class="wc tile ${x.b ? 'blank' : ''} ${last.has(k) ? 'last' : ''}" data-k="${k}"><b>${up(x.l)}</b><i>${x.b ? '' : VAL[x.l]}</i></div>`;
      else if (p) cells += `<button class="wc tile tent ${byId[p.id].l === '?' ? 'blank' : ''} ${badCells.has(k) ? 'bad' : ''}" data-tent="${p.id}"><b>${up(p.l)}</b><i>${byId[p.id].l === '?' ? '' : VAL[p.l]}</i></button>`;
      else {
        const pm = P[k], center = k === mid * S + mid;
        cells += `<button class="wc ${pm || ''} ${center ? 'mid' : ''} ${canPlan && ui.sel != null ? 'can' : ''}" data-cell="${k}" tabindex="-1">${center ? '★' : pm ? PREM_LABEL[pm] : ''}</button>`;
      }
    }
    const rackHTML = ui.order.map((id) => {
      const t = byId[id];
      if (ui.pl.some((p) => p.id === id)) return '<span class="wtile ghost"></span>';
      return `<button class="wtile ${t.l === '?' ? 'blank' : ''} ${ui.sel === id ? 'sel' : ''} ${ui.swap && ui.swap.includes(id) ? 'swp' : ''}" data-rk="${id}"><b>${t.l === '?' ? '★' : up(t.l)}</b><i>${t.l === '?' ? '' : VAL[t.l]}</i></button>`;
    }).join('');
    const bagN = s.bagN ?? s.bag.length;
    let status;
    if (s.over) status = s.tie ? '🤝 ¡Empate!' : `🏆 ¡Gana ${ctx.winnerName(s.winner)}!`;
    else if (myTurn) status = ui.swap ? '🔄 Toca las letras que quieres cambiar' : ui.sel != null ? '👇 Toca una casilla del tablero para poner la letra' : '👉 ¡Te toca! Toca una letra y luego una casilla';
    else status = `Turno de <b>${esc(ctx.players[s.turn])}</b>${canPlan ? (ui.sel != null ? ' · 👇 <small>toca una casilla para probar</small>' : ' · <small>tú ve probando 🧩</small>') : ''}`;
    let preview = '';
    if (canPlan && ev) {
      preview = !myTurn && ev.ok
        ? `<div class="wprev ok">✅ <b>¡Vale!</b> ${ev.words.map((x) => `<b>${up(x.w)}</b> ${x.pts}`).join(' · ')}${ev.bingo ? ' · 🎉 +50' : ''} = <b>${ev.score} puntos</b> <small>(déjala puesta y juégala cuando te toque)</small></div>`
        : ev.ok
        ? `<div class="wprev ok">✅ ${ev.words.map((x) => `<b>${up(x.w)}</b> ${x.pts}`).join(' · ')}${ev.bingo ? ' · 🎉 +50' : ''} = <b>${ev.score} puntos</b>${dictReady() ? '' : ' <small>(📖 cargando diccionario…)</small>'}</div>`
        : `<div class="wprev bad">❌ <b>No vale:</b> ${esc(ev.err)}</div>`;
    } else if (canPlan && !myTurn) {
      preview = '<div class="wprev wait">🧩 Mientras esperas, <b>prueba palabras</b>: toca una letra y luego una casilla. Te digo al momento si vale y cuántos puntos da.</div>';
    }
    let btns = '';
    if (myTurn) {
      if (ui.swap) btns = `<button class="btn c2" data-doswap ${ui.swap.length ? '' : 'disabled'}>🔄 Cambiar ${ui.swap.length || ''}</button><button class="btn" data-noswap>Cancelar</button>`;
      else btns = `<button class="btn c2 ${ev && ev.ok ? 'pulse' : ''}" data-play ${ev && ev.ok ? '' : 'disabled'}>✅ Jugar${ev && ev.ok ? ` (+${ev.score})` : ''}</button>
        ${ui.pl.length ? '<button class="btn" data-recall>↩️ Recoger</button>' : `<button class="btn" data-swap ${bagN >= RACK ? '' : 'disabled'}>🔄 Cambiar</button>`}
        <button class="btn" data-pass>${ui.passAsk ? '¿Seguro? ⏭️' : '⏭️ Pasar'}</button>`;
    } else if (canPlan && ui.pl.length) btns = '<button class="btn" data-recall>↩️ Recoger</button>';
    el.innerHTML = `
      <div class="players">${chipsHTML(s, ctx, (i) => `⭐${s.scores[i]}`)}</div>
      <div class="status">${status} <span class="wbag">🎒 ${bagN}</span></div>
      <div class="wwrap ${ui.wzoom ? 'zoom' : ''}"><div class="wboard" style="--S:${S}">${cells}</div></div>
      ${preview}
      ${me != null && rack.length ? `<div class="wrackrow"><button class="wsmall" data-shuf title="Mezclar">🔀</button><div class="wrack">${rackHTML}</div><button class="wsmall" data-zoom title="Ampliar">${ui.wzoom ? '🔎' : '🔍'}</button></div>` : ''}
      ${btns ? `<div class="wbtns">${btns}</div>` : ''}
      ${ui.pick ? `<div class="wpick"><div class="wpickin"><p>⭐ ¿Qué letra es el comodín?</p><div class="wpickg">${LETTERS.map((l) => `<button data-pl="${l}">${up(l)}</button>`).join('')}</div><button class="btn" data-pcancel>Cancelar</button></div></div>` : ''}
      ${logHTML(s, ctx, 2)}`;
    const wrap = el.querySelector('.wwrap');
    if (ui.wzoom && wrap) {
      if (ui.wscroll) wrap.scrollLeft = ui.wscroll[0], wrap.scrollTop = ui.wscroll[1];
      else requestAnimationFrame(() => { wrap.scrollLeft = (wrap.scrollWidth - wrap.clientWidth) / 2; wrap.scrollTop = (wrap.scrollHeight - wrap.clientHeight) / 2; });
      wrap.addEventListener('scroll', () => { ui.wscroll = [wrap.scrollLeft, wrap.scrollTop]; }, { passive: true });
    }
    const re = () => ctx.rerender();
    el.querySelectorAll('[data-rk]').forEach((b) => b.onclick = () => {
      const id = +b.dataset.rk;
      ui.passAsk = false;
      if (ui.swap) { ui.swap = ui.swap.includes(id) ? ui.swap.filter((x) => x !== id) : [...ui.swap, id]; return re(); }
      if (!canPlan) return;
      ui.sel = ui.sel === id ? null : id; re();
    });
    el.querySelectorAll('[data-cell]').forEach((b) => b.onclick = () => {
      if (!canPlan || ui.sel == null || ui.swap) return;
      const k = +b.dataset.cell, r = (k / S) | 0, c = k % S, t = byId[ui.sel];
      if (t.l === '?') { ui.pick = { id: t.id, r, c }; ui.sel = null; return re(); }
      ui.pl.push({ id: t.id, r, c, l: t.l });
      ui.sel = null; ui.passAsk = false;
      re();
    });
    el.querySelectorAll('[data-tent]').forEach((b) => b.onclick = () => { const id = +b.dataset.tent; ui.pl = ui.pl.filter((p) => p.id !== id); ui.sel = id; re(); });
    el.querySelectorAll('[data-pl]').forEach((b) => b.onclick = () => { ui.pl.push({ ...ui.pick, l: b.dataset.pl }); ui.pick = null; re(); });
    const on = (sel, f) => { const b = el.querySelector(sel); if (b) b.onclick = f; };
    on('[data-pcancel]', () => { ui.pick = null; re(); });
    on('[data-shuf]', () => { ui.order = shuffle(ui.order.slice()); re(); });
    on('[data-zoom]', () => { ui.wzoom = !ui.wzoom; ui.wscroll = null; re(); });
    on('[data-recall]', () => { ui.pl = []; ui.sel = null; re(); });
    on('[data-swap]', () => { ui.pl = []; ui.sel = null; ui.swap = []; re(); });
    on('[data-noswap]', () => { ui.swap = null; re(); });
    on('[data-doswap]', () => { const ids = ui.swap; ui.swap = null; ctx.send({ type: 'swap', ids }); });
    on('[data-play]', () => { ui.passAsk = false; ctx.send({ type: 'play', tiles: ui.pl.map(({ id, r, c, l }) => ({ id, r, c, l })) }); });
    on('[data-pass]', () => { if (!ui.passAsk) { ui.passAsk = true; return re(); } ui.passAsk = false; ui.pl = []; ctx.send({ type: 'pass' }); });
  },

  async animate(f, el, ctx) {
    if (!f.cells) return;
    const { fx } = ctx;
    const els = f.cells.map((k) => el.querySelector(`.wc[data-k="${k}"]`)).filter(Boolean);
    for (const e of els) {
      e.animate([{ transform: 'scale(0.2) rotate(-20deg)', opacity: 0 }, { transform: 'scale(1.25)', opacity: 1 }, { transform: 'scale(1)' }], { duration: 320, easing: 'ease-out' });
      ctx.sound('move');
      await fx.wait(110);
    }
    const lastEl = els[els.length - 1];
    if (lastEl) {
      const r = lastEl.getBoundingClientRect();
      fx.emojiRain(r.left + r.width / 2, r.top, '✨', 4, { up: true, speed: 2, size: 18 });
      const tag = document.createElement('div');
      tag.className = 'wplus';
      tag.textContent = `+${f.score}`;
      Object.assign(tag.style, { left: r.left + r.width / 2 + 'px', top: r.top + 'px', color: PLAYER_COLORS[f.seat] });
      document.body.appendChild(tag);
      setTimeout(() => tag.remove(), 1400);
    }
  },
};
