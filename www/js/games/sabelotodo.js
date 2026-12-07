import { clone, fail, pushLog, esc, shuffle, die, PLAYER_COLORS, diceCubeHTML, sameTeam } from '../util.js';
import { chipsHTML, logHTML } from './common.js';
import { QCATS, QUESTIONS, LEVELS } from './preguntas.js';

// Sabelotodo: tira el dado, avanza por el borde del tablero cuadrado y acierta preguntas. En las 6 casillas
// grandes con ⭐ ganas la estrella de ese color. Gana quien consiga antes las estrellas pedidas.
// El tablero es el borde de un cuadrado de LADO×LADO casillas (7 → 24 casillas, 9 → 32, 11 → 40).
const BOARDS = {};
export function boardOf(side = 7) {
  if (BOARDS[side]) return BOARDS[side];
  const L = side - 1, RING = 4 * L, h = L / 2;
  // estrellas en las esquinas y en el centro de los lados izquierdo y derecho; dados en el centro de arriba y abajo
  const STAR_AT = { 0: 0, [L]: 1, [L + h]: 2, [2 * L]: 3, [3 * L]: 4, [3 * L + h]: 5 };
  const AGAIN = new Set([h, 2 * L + h]);
  const SQUARES = Array.from({ length: RING }, (_, i) => {
    if (i in STAR_AT) return { cat: STAR_AT[i], star: true };
    if (AGAIN.has(i)) return { again: true };
    return { cat: (i * 5 + 1) % 6 };
  });
  // casilla i -> fila y columna (empieza arriba a la izquierda y va en el sentido del reloj)
  const cellRC = (i) => (i <= L ? [0, i] : i <= 2 * L ? [i - L, L] : i <= 3 * L ? [L, 3 * L - i] : [RING - i, 0]);
  const cellXY = (i) => { const [r, c] = cellRC(i); return [(c + 0.5) / side * 100, (r + 0.5) / side * 100]; };
  return (BOARDS[side] = { side, RING, SQUARES, cellRC, cellXY });
}
const B = (s) => boardOf(s.side || 7);

function teamStars(s, seat) {
  const set = new Set();
  s.stars.forEach((st, k) => { if (sameTeam(s, k, seat)) st.forEach((c) => set.add(c)); });
  return [...set];
}
// preguntas ya vistas (se guardan en el móvil que lleva la partida)
const SEEN_KEY = 'jca_sabe_vistas';
let SEEN = null;
const qid = (text) => { let h = 5381; for (let i = 0; i < text.length; i++) h = ((h * 33) ^ text.charCodeAt(i)) >>> 0; return h.toString(36); };
function seenList() {
  if (SEEN) return SEEN;
  try { SEEN = JSON.parse(globalThis.localStorage?.getItem(SEEN_KEY) || '[]'); if (!Array.isArray(SEEN)) SEEN = []; } catch { SEEN = []; }
  return SEEN;
}
function markSeen(id) {
  const H = seenList();
  const p = H.indexOf(id); if (p >= 0) H.splice(p, 1);
  H.push(id); if (H.length > 2000) H.splice(0, H.length - 2000);
  try { globalThis.localStorage?.setItem(SEEN_KEY, JSON.stringify(H)); } catch { /* sin almacenamiento */ }
}
function ask(s, cat) {
  const bank = QUESTIONS[QCATS[cat].id];
  const levels = s.level ? [s.level] : [1, 2, 3];
  const all = levels.flatMap((l) => bank[l].map((_, i) => `${l}:${i}`));
  let free = all.filter((k) => !s.used[cat].includes(k));
  if (!free.length) { s.used[cat] = []; free = all; }
  // memoria entre partidas: primero las que nunca han salido en este móvil, luego las más antiguas
  const H = seenList(), idOf = (k) => { const [l, i] = k.split(':'); return qid(bank[l][i][0]); };
  const age = (k) => { const p = H.lastIndexOf(idOf(k)); return p < 0 ? -1 : p; };
  const best = Math.min(...free.map(age));
  const pool = free.filter((k) => age(k) === best || (best >= 0 && age(k) < best + 40));
  const key = pool[(Math.random() * pool.length) | 0];
  s.used[cat].push(key);
  markSeen(idOf(key));
  const [lv, qi] = key.split(':').map(Number);
  const [text, ok, ...bad] = bank[lv][qi];
  const opts = shuffle([ok, ...bad]);
  s.q = { cat, lv, text, opts, ans: opts.indexOf(ok), picked: null };
  s.phase = 'ask';
  s.timer = { id: `q${s.v}`, ms: s.qMs, action: { type: 'timeout', v: s.v } };
}
function nextPlayer(s) {
  s.turn = (s.turn + 1) % s.n;
  s.phase = 'roll'; s.q = null; s.dests = null; s.timer = null;
}

export default {
  id: 'sabelotodo',
  name: 'Sabelotodo',
  icon: '🧠',
  color: '#5f3dc4',
  cat: 'fiesta',
  minPlayers: 2,
  maxPlayers: 6,
  teams: 'any',
  moveSound: 'move',
  blurb: '450 preguntas de geografía, cine, historia, ciencia, deportes y arte, en tres niveles. ¡Consigue las estrellas de colores!',
  options: [
    { id: 'level', label: '🎚️ Dificultad', type: 'choice', def: 2, choices: [{ v: 1, label: '🟢 Fácil' }, { v: 2, label: '🟡 Normal' }, { v: 3, label: '🔴 Difícil' }, { v: 0, label: '🌈 Mezcla' }] },
    { id: 'side', label: '🛣️ Tablero', type: 'choice', def: 9, choices: [{ v: 7, label: 'Corto (24 casillas)' }, { v: 9, label: 'Normal (32)' }, { v: 11, label: 'Largo (40)' }] },
    { id: 'goal', label: '⭐ Estrellas para ganar', type: 'choice', def: 4, choices: [{ v: 3, label: '3 (rápida)' }, { v: 4, label: '4' }, { v: 6, label: '6 (todas)' }] },
    { id: 'time', label: '⏱️ Tiempo para contestar', type: 'choice', def: 25, choices: [{ v: 15, label: '15 s' }, { v: 25, label: '25 s' }, { v: 45, label: '45 s' }] },
  ],
  rules: `<p>🎯 <b>Objetivo:</b> conseguir las estrellas de colores acertando preguntas en las casillas ⭐.</p><ol>
    <li>Todos empezáis en la esquina de arriba a la izquierda. Tira el dado y elige si vas <b>hacia un lado o hacia el otro</b> del borde: las dos casillas posibles brillan.</li>
    <li>El color y el dibujo de la casilla dicen la <b>categoría</b> de la pregunta: ${QCATS.map((c) => `${c.emoji} ${c.name}`).join(', ')}.</li>
    <li>Elige la respuesta correcta entre 4 antes de que se acabe el tiempo.</li>
    <li>Si aciertas, <b>vuelves a tirar</b>. Si fallas, le toca al siguiente.</li>
    <li>Hay 6 <b>casillas grandes con ⭐</b> (las esquinas y el centro de los lados), una de cada color. Si aciertas ahí, te llevas la estrella de ese color.</li>
    <li>🎲 Casilla de dado: tiras otra vez.</li>
    <li>Gana quien junte antes las estrellas pedidas (por equipos se juntan las del equipo).</li>
    <li><b>Dificultad:</b> 🟢 fácil (para peques), 🟡 normal, 🔴 difícil o 🌈 mezcla. Hay 25 preguntas por nivel en cada categoría.</li></ol>`,

  setup(n, opts = {}) {
    const o = opts.options || {};
    return { n, pos: Array(n).fill(0), stars: Array.from({ length: n }, () => []), turn: 0, phase: 'roll', side: o.side || 9, goal: o.goal || 4, level: o.level ?? 2, qMs: (o.time || 25) * 1000, used: QCATS.map(() => []), v: 0, teams: opts.teams || null, log: ['¡Que empiecen las preguntas!'], q: null, dieVal: 5 };
  },
  turnOf: (s) => (s.over ? null : s.turn),
  isOver: (s) => !!s.over,
  viewFor(s) {
    return s.q && s.phase === 'ask' ? { ...s, q: { ...s.q, ans: null } } : s;
  },

  action(st, seat, a) {
    const s = clone(st);
    s.v++; s.fx = null;
    if (s.over) fail('La partida ha terminado');
    if (seat === 'sys') {
      if (a.type === 'timeout' && s.phase === 'ask') {
        pushLog(s, `⏰ A {${s.turn}} se le acaba el tiempo`);
        s.q.picked = -1; s.phase = 'result';
        s.fx = { id: s.v, type: 'wrong', seat: s.turn, text: '¡Se acabó el tiempo!', emoji: '⏰' };
        s.timer = { id: `n${s.v}`, ms: 2600, action: { type: 'next' } };
        s.resultOk = false;
        return s;
      }
      if (a.type === 'next' && s.phase === 'result') {
        if (s.resultOk) { s.phase = 'roll'; s.q = null; s.timer = null; } else nextPlayer(s);
        return s;
      }
      fail('Temporizador caducado');
    }
    if (seat !== s.turn) fail('No es tu turno');
    if (a.type === 'roll') {
      if (s.phase !== 'roll') fail('Ahora no toca tirar');
      const d = die();
      s.dieVal = d; s.rollId = s.v;
      const p = s.pos[seat];
      const { RING } = B(s);
      s.dests = [...new Set([(p + d) % RING, (p - d + RING) % RING])];
      s.phase = 'move';
      pushLog(s, `{${seat}} saca un ${d}`);
      return s;
    }
    if (a.type === 'move') {
      if (s.phase !== 'move' || !s.dests.includes(a.to)) fail('Ahí no puedes ir');
      const from = s.pos[seat];
      s.pos[seat] = a.to;
      const sq = B(s).SQUARES[a.to];
      const fwd = (a.to - from + B(s).RING) % B(s).RING === s.dieVal;
      s.fx = { id: s.v, type: 'move', seat, from, to: a.to, dir: fwd ? 1 : -1, steps: s.dieVal, noFlip: [`tok${seat}`] };
      if (sq.again) {
        s.phase = 'roll'; s.dests = null;
        s.fx.text = '¡Tira otra vez!'; s.fx.emoji = '🎲'; s.fx.bannerDelay = 200 + s.dieVal * 120;
        return s;
      }
      ask(s, sq.cat);
      s.fx.ask = true;
      return s;
    }
    if (a.type === 'answer') {
      if (s.phase !== 'ask') fail('No hay pregunta');
      const ok = a.i === s.q.ans;
      s.q.picked = a.i;
      s.phase = 'result';
      s.resultOk = ok;
      s.timer = { id: `n${s.v}`, ms: ok ? 2200 : 3000, action: { type: 'next' } };
      const sq = B(s).SQUARES[s.pos[seat]];
      const cat = QCATS[s.q.cat];
      if (ok) {
        pushLog(s, `✅ {${seat}} acierta (${cat.name})`);
        s.fx = { id: s.v, type: 'right', seat, i: a.i };
        if (sq.star && !teamStars(s, seat).includes(sq.cat)) {
          s.stars[seat].push(sq.cat);
          s.fx = { id: s.v, type: 'star', seat, i: a.i, cat: sq.cat, text: `¡Estrella de ${cat.name}!`, emoji: '⭐', bannerDelay: 500 };
          if (teamStars(s, seat).length >= s.goal) {
            s.over = true; s.winner = seat; s.timer = null;
            s.fx = { ...s.fx, type: 'win', text: '¡{' + seat + '} es un Sabelotodo!', emoji: '🧠', bannerDelay: 900 };
            pushLog(s, `🏆 {${seat}} gana`);
          }
        }
      } else {
        pushLog(s, `❌ {${seat}} falla: era "${s.q.opts[s.q.ans]}"`);
        s.fx = { id: s.v, type: 'wrong', seat, i: a.i };
      }
      return s;
    }
    fail('Acción desconocida');
  },

  bot(s, seat) {
    if (s.phase === 'roll') return { type: 'roll' };
    if (s.phase === 'move') {
      // prefiere una estrella que no tenga, luego cualquier pregunta
      const mine = teamStars(s, seat);
      const score = (d) => { const q = B(s).SQUARES[d]; return q.star && !mine.includes(q.cat) ? 3 : q.again ? 2 : 1; };
      const best = s.dests.slice().sort((x, y) => score(y) - score(x))[0];
      return { type: 'move', to: best };
    }
    if (s.phase === 'ask') {
      const lv = (s.q && s.q.lv) || 2;
      const smart = Math.random() < [0, 0.8, 0.62, 0.45][lv];
      return { type: 'answer', i: smart && s.q.ans != null ? s.q.ans : (Math.random() * 4) | 0 };
    }
    return null;
  },
  botDelay: (s) => (s.phase === 'ask' ? 2500 + Math.random() * 3000 : 1100),

  demo() {
    const s = this.setup(2, { options: { goal: 1, side: 7 } });
    s.pos = [4, 0];
    return { state: s, steps: [
      { say: 'Ana tira el dado…', seat: 0, a: { type: 'roll' }, wait: 2400 },
      { say: 'Puede ir hacia un lado u otro del borde: las dos casillas brillan. Elige la esquina grande con estrella ⭐.', seat: 0, patch: (st) => { st.dieVal = 2; st.dests = [6, 2]; }, a: { type: 'move', to: 6 }, wait: 2400 },
      { say: 'Le sale una pregunta de esa categoría: cuatro respuestas y tiempo limitado.', wait: 2800 },
      { say: '¡Acierta! Se lleva la estrella. Con las estrellas pedidas, ¡gana!', seat: 0, patch: (st) => { const ok = st.q.opts[st.q.ans]; st.q.opts = [ok, ...st.q.opts.filter((o) => o !== ok)]; st.q.ans = 0; }, a: { type: 'answer', i: 0 }, wait: 3500 },
    ] };
  },

  render(el, s, ctx) {
    const me = ctx.mySeat;
    const myTurn = me === s.turn && !s.over;
    const dests = myTurn && s.phase === 'move' ? s.dests : [];
    const { SQUARES, cellRC, cellXY, side } = B(s);
    // estrellas de quien mira (o de quien juega en modo local / espectador)
    const seatStars = (k) => { const set = new Set(); s.stars.forEach((st, j) => { if (sameTeam(s, j, k)) st.forEach((c) => set.add(c)); }); return set; };
    const who = ctx.local || me == null || me < 0 ? s.turn : me;
    const have = seatStars(who);
    const sqHTML = SQUARES.map((q, i) => {
      const [r, c] = cellRC(i);
      const stCls = q.star ? (have.has(q.cat) ? 'have' : 'need') : '';
      const col = q.again ? '#868e96' : QCATS[q.cat].color;
      const dest = dests.includes(i);
      const label = q.again ? '🎲' : QCATS[q.cat].emoji;
      return `<button class="sbcell ${q.star ? 'star' : ''} ${stCls} ${q.again ? 'again' : ''} ${dest ? 'dest' : ''}" data-sq="${i}" style="grid-row:${r + 1};grid-column:${c + 1};--c:${col}" ${dest ? '' : 'tabindex="-1"'}>
        <span class="sbemo">${label}</span>${q.star ? `<i class="sbbadge">${stCls === 'have' ? '✅' : '⭐'}</i>` : ''}${dest ? '<i class="sbgo">👆</i>' : ''}</button>`;
    }).join('');
    // fichas encima de su casilla; si hay varias en la misma, se colocan en rejilla
    const toks = s.pos.map((p, k) => {
      const same = s.pos.filter((x) => x === p).length, idx = s.pos.slice(0, k).filter((x) => x === p).length;
      const [x, y] = cellXY(p);
      const cols = same > 2 ? 3 : same;
      const dx = same > 1 ? ((idx % cols) - (cols - 1) / 2) * (30 / side) : 0, dy = same > 1 ? (Math.floor(idx / cols) - (Math.ceil(same / cols) - 1) / 2) * (30 / side) : 0;
      return `<div class="sbtok ${k === s.turn ? 'turn' : ''} ${same > 1 ? 'small' : ''} ${side > 7 ? 'mini' : ''}" data-flip="tok${k}" data-tok="${k}" style="left:${x + dx}%;top:${y + dy}%;--pc:${PLAYER_COLORS[k]}">${ctx.avatar(k)}</div>`;
    }).join('');
    // leyenda del centro: qué categoría es cada color y qué estrellas tiene quien juega
    const whoTxt = who === me && !ctx.local ? 'Tus estrellas' : `Estrellas de ${esc(ctx.players[who])}`;
    const legend = `<div class="sblegtit">⭐ ${whoTxt}: <b>${have.size}</b> de ${s.goal}</div><div class="sblegend">${QCATS.map((c, ci) => `<div class="sbleg ${have.has(ci) ? 'got' : 'miss'}" style="--c:${c.color}"><span>${c.emoji}</span><b>${c.name}</b><i>${have.has(ci) ? '✅' : 'falta'}</i></div>`).join('')}</div>`;
    let center;
    if (s.q && (s.phase === 'ask' || s.phase === 'result')) {
      const cat = QCATS[s.q.cat];
      const canAnswer = myTurn && s.phase === 'ask';
      const lv = LEVELS.find((l) => l.v === s.q.lv);
      const starQ = SQUARES[s.pos[s.turn]].star;
      center = `<div class="sbq" style="--c:${cat.color}">
        <div class="sbqcat">${cat.emoji} ${cat.name}${lv ? `<span class="sblv">${lv.emoji} ${lv.name}</span>` : ''}${starQ ? '<span class="sblv starq">⭐ ¡Por la estrella!</span>' : ''}</div>
        <div class="sbqtext">${esc(s.q.text)}</div>
        ${s.phase === 'ask' ? '<div class="timerbar" data-timer></div>' : ''}
        <div class="sbopts">${s.q.opts.map((o, i) => {
          let cls = '';
          if (s.phase === 'result') { if (i === s.q.ans) cls = 'right'; else if (i === s.q.picked) cls = 'wrong'; }
          return `<button class="sbopt ${cls} ${canAnswer ? 'can' : ''}" data-ans="${i}" ${canAnswer ? '' : 'disabled'}><b>${'ABCD'[i]}</b> ${esc(o)}</button>`;
        }).join('')}</div></div>`;
    } else {
      center = `<div class="sbcenter"><button class="die3d" data-roll ${myTurn && s.phase === 'roll' ? '' : 'disabled'} style="--c:${PLAYER_COLORS[s.turn]}">${diceCubeHTML(s.dieVal || 5)}</button>
        <small>${myTurn && s.phase === 'roll' ? '👆 Toca el dado' : myTurn && s.phase === 'move' ? '👆 Toca una casilla que brilla' : `${ctx.avatar(s.turn)} ${esc(ctx.players[s.turn])}`}</small></div>`;
    }
    const starRow = (k) => { const h = seatStars(k); return QCATS.map((c, ci) => `<i class="sbstar ${h.has(ci) ? 'on' : ''}" style="--c:${c.color}" title="${c.name}"></i>`).join('') + `<em class="sbcount">${h.size}/${s.goal}</em>`; };
    let status;
    if (s.over) status = `🏆 ¡Gana ${ctx.winnerName(s.winner)}!`;
    else if (myTurn) status = s.phase === 'roll' ? '👉 ¡Te toca! Tira el dado' : s.phase === 'move' ? '👉 Elige hacia dónde moverte' : s.phase === 'ask' ? '🤔 ¡Contesta!' : s.resultOk ? '✅ ¡Bien! Vuelves a tirar' : '❌ Fallaste';
    else status = `Turno de <b>${esc(ctx.players[s.turn])}</b>`;
    el.innerHTML = `
      <div class="players sbplayers">${chipsHTML(s, ctx, (i) => `<span class="sbstars">${starRow(i)}</span>`)}</div>
      <div class="status">${status}</div>
      <div class="sbwrap"><div class="sbboard" style="--side:${side}">${sqHTML}<div class="sbmid">${s.phase === 'ask' || s.phase === 'result' ? '' : center}${legend}</div>${toks}</div>
      ${s.phase === 'ask' || s.phase === 'result' ? center.replace('class="sbq"', 'class="sbq over"') : ''}</div>
      <p class="hint light center">⭐ Necesitas ${s.goal} estrellas · ${(LEVELS.find((l) => l.v === s.level) || { emoji: '🌈', name: 'Mezcla' }).emoji} ${(LEVELS.find((l) => l.v === s.level) || { name: 'Mezcla' }).name}</p>
      ${logHTML(s, ctx, 2)}`;
    const rb = el.querySelector('[data-roll]'); if (rb && !rb.disabled) rb.onclick = () => ctx.send({ type: 'roll' });
    el.querySelectorAll('.sbcell.dest').forEach((b) => b.onclick = () => ctx.send({ type: 'move', to: +b.dataset.sq }));
    el.querySelectorAll('.sbopt.can').forEach((b) => b.onclick = () => ctx.send({ type: 'answer', i: +b.dataset.ans }));
  },

  async animate(f, el, ctx) {
    const { fx } = ctx;
    if (f.type === 'move') {
      const tok = el.querySelector(`[data-tok="${f.seat}"]`);
      const board = el.querySelector('.sbboard');
      if (tok && board) {
        const br = board.getBoundingClientRect();
        const frames = [];
        const { cellXY, RING } = B(ctx.state);
        const [ex, ey] = cellXY(f.to);
        for (let k = 0; k <= f.steps; k++) {
          const p = (f.from + f.dir * k + RING) % RING;
          const [px, py] = cellXY(p);
          const dx = (px - ex) / 100 * br.width, dy = (py - ey) / 100 * br.height;
          frames.push({ transform: `translate(${dx}px, ${dy}px) scale(1)` });
          if (k < f.steps) frames.push({ transform: `translate(${dx}px, ${dy - 14}px) scale(1.15)` });
        }
        for (let k = 0; k < f.steps; k++) setTimeout(() => ctx.sound('move'), k * 160);
        await tok.animate(frames, { duration: 160 * f.steps + 100, easing: 'linear' }).finished.catch(() => {});
        const p = fx.center(tok); fx.dust(p.x, p.y + 10, 30, 'rgba(255,255,255,.8)');
      }
      if (f.ask) {
        const q = el.querySelector('.sbq');
        if (q) q.animate([{ transform: 'rotateX(90deg) scale(.7)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 450, easing: 'cubic-bezier(.3,1.4,.6,1)' });
        ctx.sound('whoosh');
      }
    }
    if (f.type === 'right' || f.type === 'star' || f.type === 'win') {
      const b = el.querySelector(`[data-ans="${f.i}"]`) || el.querySelector('.sbopt.right');
      ctx.sound('ding');
      if (b) { const p = fx.center(b); fx.sparkle(p.x, p.y, '#69db7c', 22, 1.4); b.animate([{ transform: 'scale(1.1)' }, { transform: 'none' }], { duration: 300, iterations: 2 }); }
      if (f.type !== 'right') {
        const chip = el.querySelector(`[data-chip="${f.seat}"] .sbstar:nth-child(${f.cat + 1})`) || el.querySelector(`[data-chip="${f.seat}"]`);
        if (b && chip) {
          await fx.wait(300);
          await fx.fly(`<div class="flystar" style="--c:${QCATS[f.cat].color}">⭐</div>`, fx.center(b), fx.center(chip), { size: 56, arc: 140, duration: 900, spin: 1 });
          const p = fx.center(chip); fx.sparkle(p.x, p.y, QCATS[f.cat].color, 26, 1.5); ctx.sound('special');
        }
      }
      if (f.type === 'win') fx.fireworksShow(el.getBoundingClientRect(), 8);
    }
    if (f.type === 'wrong') {
      ctx.sound('buzz');
      const b = el.querySelector('.sbopt.wrong');
      if (b) { fx.shake(b); const p = fx.center(b); fx.burst(p.x, p.y, { color: '#ff6b6b', n: 14 }); }
      const r = el.querySelector('.sbopt.right');
      if (r) r.animate([{ boxShadow: '0 0 0 0 #69db7c' }, { boxShadow: '0 0 0 8px #69db7c88' }, { boxShadow: '0 0 0 0 #69db7c' }], { duration: 600, iterations: 2 });
    }
  },
};
