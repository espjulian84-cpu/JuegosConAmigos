import { clone, fail, pushLog, PLAYER_COLORS, esc } from '../util.js';
import { chipsHTML, logHTML } from './common.js';

// Bingo de 90 bolas (el de toda la vida): cartones de 3 filas × 9 columnas con 15 números.
// Las bolas salen solas cada pocos segundos (las saca quien manda la partida) y se cantan en voz alta.
// Premios: la primera LÍNEA (una fila completa) y el BINGO (el cartón entero), que gana la partida.

const CALLS = {
  1: 'el galán', 2: 'el patito', 5: 'la mano', 7: 'el bastón', 11: 'las dos patas', 13: 'la mala suerte',
  15: 'la niña bonita', 20: 'los veinte años', 22: 'los dos patitos', 33: 'la edad de Cristo', 44: 'las dos sillas',
  55: 'los dos cincos', 66: 'las dos seises', 69: 'el que va y viene', 77: 'las dos banderitas', 88: 'las dos gorditas', 90: 'el abuelo',
};
export const callName = (n) => CALLS[n] || '';
const SPEED = { lenta: 7000, normal: 5000, rapida: 3200 };

const rnd = (k) => Math.floor(Math.random() * k);
const colRange = (c) => (c === 0 ? [1, 9] : c === 8 ? [80, 90] : [c * 10, c * 10 + 9]);

// Cartón: 3 filas con 5 números cada una; cada columna tiene al menos un número y van de menor a mayor
export function makeCard() {
  for (;;) {
    const rows = [0, 1, 2].map(() => {
      const cols = [...Array(9).keys()];
      for (let i = cols.length - 1; i > 0; i--) { const j = rnd(i + 1); [cols[i], cols[j]] = [cols[j], cols[i]]; }
      return cols.slice(0, 5);
    });
    const count = Array(9).fill(0);
    rows.forEach((r) => r.forEach((c) => count[c]++));
    if (count.some((k) => k === 0)) continue;
    const card = [0, 1, 2].map(() => Array(9).fill(null));
    for (let c = 0; c < 9; c++) {
      const [lo, hi] = colRange(c);
      const pool = []; for (let x = lo; x <= hi; x++) pool.push(x);
      const nums = [];
      while (nums.length < count[c]) nums.push(pool.splice(rnd(pool.length), 1)[0]);
      nums.sort((a, b) => a - b);
      let k = 0;
      for (let r = 0; r < 3; r++) if (rows[r].includes(c)) card[r][c] = nums[k++];
    }
    return card;
  }
}
const nums = (card) => card.flat().filter((x) => x != null);
const rowDone = (row, has) => row.every((x) => x == null || has(x));
const hasLine = (cards, has) => cards.some((cd) => cd.some((row) => rowDone(row, has)));
const hasBingo = (cards, has) => cards.some((cd) => nums(cd).every(has));
const missing = (cards, has) => Math.min(...cards.map((cd) => nums(cd).filter((x) => !has(x)).length));
const drawnSet = (s) => { const set = new Set(s.drawn); return (x) => set.has(x); };
function nextTimer(s, ms) {
  if (s.demo || s.over || s.paused) { s.timer = null; return; }
  s.timer = { id: `b${s.drawn.length}:${s.v}`, ms: ms ?? s.speed, action: { type: 'draw', k: s.drawn.length } };
}

function award(s, what, seats) {
  if (!seats.length) return;
  if (what === 'linea') {
    s.line = seats;
    pushLog(s, seats.map((k) => `{${k}}`).join(' y ') + ' canta ¡LÍNEA!');
    s.fx = { id: s.v, type: 'line', seats, text: '¡LÍNEA!', emoji: '🎉', bannerDelay: 200 };
  } else {
    s.bingo = seats; s.winner = seats[0]; s.over = true; s.timer = null;
    pushLog(s, seats.map((k) => `{${k}}`).join(' y ') + ' canta ¡BINGO!');
    s.fx = { id: s.v, type: 'bingo', seats, text: `¡BINGO de {${seats[0]}}!`, emoji: '🏆', bannerDelay: 300 };
  }
}

export default {
  id: 'bingo',
  name: 'Bingo',
  icon: '🎱',
  color: '#e8590c',
  cat: 'fiesta',
  minPlayers: 2,
  maxPlayers: 6,
  teams: null,
  noFrenzy: true,
  blurb: 'Las bolas salen solas y se cantan en voz alta. ¡Línea y bingo con tus cartones!',
  options: [
    { id: 'cards', label: '🎫 Cartones por jugador', type: 'choice', def: 1, choices: [{ v: 1, label: '1' }, { v: 2, label: '2' }, { v: 3, label: '3' }] },
    { id: 'mode', label: '✍️ Marcar', type: 'choice', def: 'auto', choices: [{ v: 'auto', label: 'Solo (automático)' }, { v: 'manual', label: 'Yo marco y canto' }] },
    { id: 'speed', label: '⏱️ Velocidad', type: 'choice', def: 'normal', choices: [{ v: 'lenta', label: 'Lenta' }, { v: 'normal', label: 'Normal' }, { v: 'rapida', label: 'Rápida' }] },
  ],
  rules: `<ol>
    <li>Cada jugador tiene uno o varios <b>cartones</b> de 3 filas con 15 números del 1 al 90.</li>
    <li>Las <b>bolas salen solas</b> cada pocos segundos y se cantan en voz alta. Si el número está en tu cartón, se marca.</li>
    <li>El primero que completa una <b>fila entera</b> gana la <b>LÍNEA</b> 🎉 (solo hay una por partida).</li>
    <li>El primero que completa el <b>cartón entero</b> canta <b>¡BINGO!</b> 🏆 y gana la partida.</li>
    <li>En el modo <b>"Yo marco y canto"</b> tienes que tocar tú los números y pulsar <b>¡Línea!</b> o <b>¡Bingo!</b> a tiempo. Si cantas sin tenerlo, te quedas 3 bolas sin poder cantar.</li>
    <li>Cualquiera puede <b>pausar</b> las bolas con ⏸️.</li></ol>`,

  setup(n, opts = {}) {
    const o = opts.options || {};
    const k = [1, 2, 3].includes(+o.cards) ? +o.cards : 1;
    const s = {
      n, cards: Array.from({ length: n }, () => Array.from({ length: k }, makeCard)),
      drawn: [], marks: Array.from({ length: n }, () => []), ban: Array(n).fill(0),
      mode: o.mode === 'manual' ? 'manual' : 'auto', speedId: SPEED[o.speed] ? o.speed : 'normal',
      speed: SPEED[o.speed] || SPEED.normal, line: null, bingo: null, paused: false, v: 0, log: ['¡Empieza el bingo! 🎱'],
    };
    nextTimer(s, 2600);
    return s;
  },
  turnOf: () => null,
  // la máquina solo "actúa" para cantar línea o bingo en el modo manual
  actors: (s) => (s.over || s.mode !== 'manual' ? [] : [...Array(s.n).keys()].filter((k) => {
    const has = drawnSet(s);
    return s.ban[k] <= s.drawn.length && ((!s.line && hasLine(s.cards[k], has)) || hasBingo(s.cards[k], has));
  })),
  isOver: (s) => !!s.over,

  action(st, seat, a) {
    const s = clone(st);
    s.v++; s.fx = null;
    if (s.over) fail('La partida ha terminado');
    if (a.type === 'draw') {
      if (seat !== 'sys' && !s.demo) fail('Las bolas salen solas');
      if (!s.demo && a.k != null && a.k !== s.drawn.length) fail('Esa bola ya salió');
      if (s.paused) { s.timer = null; return s; }
      const left = []; for (let x = 1; x <= 90; x++) if (!s.drawn.includes(x)) left.push(x);
      if (!left.length) {
        // no quedan bolas: gana quien tenga el cartón con menos números por salir (en la práctica, el bingo)
        const has = drawnSet(s);
        const best = Math.min(...s.cards.map((c) => missing(c, has)));
        award(s, 'bingo', [...Array(s.n).keys()].filter((k) => missing(s.cards[k], has) === best));
        return s;
      }
      const num = s.demo && a.num && left.includes(a.num) ? a.num : left[rnd(left.length)];
      s.drawn.push(num);
      s.fx = { id: s.v, type: 'ball', num };
      if (s.mode === 'auto') {
        const has = drawnSet(s);
        const all = [...Array(s.n).keys()];
        const bingo = all.filter((k) => hasBingo(s.cards[k], has));
        if (!s.line) award(s, 'linea', all.filter((k) => hasLine(s.cards[k], has)));
        if (bingo.length) award(s, 'bingo', bingo);
        if (s.fx && s.fx.type !== 'ball') s.fx.num = num;
      }
      nextTimer(s, s.fx && s.fx.type === 'line' ? s.speed + 2200 : undefined);
      return s;
    }
    if (seat === 'sys' || seat == null) fail('Jugada no válida');
    if (a.type === 'pause') {
      s.paused = !s.paused;
      pushLog(s, s.paused ? `{${seat}} pausa las bolas ⏸️` : `{${seat}} reanuda las bolas ▶️`);
      nextTimer(s, s.paused ? undefined : 1500);
      return s;
    }
    if (a.type === 'mark') {
      if (s.mode !== 'manual') fail('Se marca solo');
      if (!s.drawn.includes(a.num)) fail(`El ${a.num} todavía no ha salido`);
      if (!s.cards[seat].some((c) => nums(c).includes(a.num))) fail('Ese número no está en tu cartón');
      const m = s.marks[seat];
      if (m.includes(a.num)) m.splice(m.indexOf(a.num), 1); else m.push(a.num);
      s.fx = { id: s.v, type: 'mark', seat, num: a.num, quiet: true };
      return s; // el temporizador de la bola sigue igual
    }
    if (a.type === 'claim') {
      if (s.mode !== 'manual') fail('Se canta solo');
      if (s.ban[seat] > s.drawn.length) fail(`Castigo: espera ${s.ban[seat] - s.drawn.length} bolas para volver a cantar`);
      const has = drawnSet(s);
      if (a.what === 'linea') {
        if (s.line) fail('La línea ya la cantó otro');
        if (!hasLine(s.cards[seat], has)) { s.ban[seat] = s.drawn.length + 3; pushLog(s, `{${seat}} canta línea sin tenerla 🙈`); s.fx = { id: s.v, type: 'false', seat, text: '¡No tienes línea!', emoji: '🙈' }; return s; }
        award(s, 'linea', [seat]);
        nextTimer(s, s.speed + 1500);
        return s;
      }
      if (a.what === 'bingo') {
        if (!hasBingo(s.cards[seat], has)) { s.ban[seat] = s.drawn.length + 3; pushLog(s, `{${seat}} canta bingo sin tenerlo 🙈`); s.fx = { id: s.v, type: 'false', seat, text: '¡No tienes bingo!', emoji: '🙈' }; return s; }
        award(s, 'bingo', [seat]);
        return s;
      }
    }
    fail('Jugada no válida');
  },

  bot(s, seat) {
    if (s.mode !== 'manual' || s.over) return null;
    const has = drawnSet(s);
    if (s.ban[seat] > s.drawn.length) return null;
    if (hasBingo(s.cards[seat], has)) return { type: 'claim', what: 'bingo' };
    if (!s.line && hasLine(s.cards[seat], has)) return { type: 'claim', what: 'linea' };
    return null;
  },
  botDelay: () => 1400 + Math.random() * 1600,

  demo() {
    const s = this.setup(2, { options: { cards: 1, mode: 'auto' } });
    s.demo = true; s.timer = null;
    s.cards[0] = [[[3, null, 21, null, 45, null, 62, null, 88], [null, 14, 27, 38, null, 56, null, 74, null], [8, null, null, 39, 47, null, 68, 79, null]]];
    s.cards[1] = [[[5, 12, null, 33, null, 51, null, 70, null], [null, 17, 24, null, 41, null, 66, null, 85], [9, null, 29, 36, null, 58, null, 77, null]]];
    const d = (num, say, wait) => ({ seat: 'sys', a: { type: 'draw', num }, say, wait });
    return { state: s, steps: [
      { say: 'Cada uno tiene su cartón: 3 filas con 15 números. Las bolas salen solas y se cantan.', wait: 3200 },
      d(21, '¡El 21! Ana lo tiene y se marca solo.'),
      d(45, 'El 45… ¡también es de Ana!'),
      d(12, 'El 12 es para Leo.'),
      d(88, 'El 88, las dos gorditas. ¡A Ana le faltan solo 2 para línea!'),
      d(3, 'El 3… ¡a Ana le falta uno!'),
      d(62, '¡El 62! Ana completa la primera fila: ¡LÍNEA! 🎉', 3400),
      d(33, 'Sigue el juego: ahora todos van a por el BINGO, el cartón entero.', 3200),
    ] };
  },

  render(el, s, ctx) {
    const me = ctx.mySeat;
    const has = drawnSet(s);
    const last = s.drawn[s.drawn.length - 1];
    const manual = s.mode === 'manual';
    const mine = me != null && s.cards[me] ? s.cards[me] : null;
    const marked = (x) => (manual ? s.marks[me].includes(x) : has(x));
    const info = (k) => {
      const f = missing(s.cards[k], has);
      return `${s.line && s.line.includes(k) ? '🎉 ' : ''}${s.bingo && s.bingo.includes(k) ? '🏆' : `faltan ${f}`}`;
    };
    const ballCls = (x) => `b${Math.min(8, Math.floor((x - 1) / 10))}`;
    const recent = s.drawn.slice(-6, -1).reverse().map((x) => `<span class="bgball sm ${ballCls(x)}">${x}</span>`).join('');
    let status;
    if (s.over) status = `🏆 ¡BINGO! Gana ${ctx.winnerName(s.winner)}`;
    else if (s.paused) status = '⏸️ Bolas en pausa';
    else if (!s.drawn.length) status = '🎱 ¡Atentos, que empieza!';
    else if (mine) {
      const f = missing(mine, has);
      status = f === 1 ? '😱 ¡Te falta <b>uno</b> para bingo!' : f <= 3 ? `🔥 ¡Te faltan <b>${f}</b>!` : `Te faltan <b>${f}</b> números`;
    } else status = `Han salido ${s.drawn.length} bolas`;
    const cardHTML = (cd, ci) => `<div class="bgcard" style="--pc:${PLAYER_COLORS[me]}">
      ${mine.length > 1 ? `<div class="bgcardn">Cartón ${ci + 1}</div>` : ''}
      <div class="bggrid">${cd.map((row) => row.map((x) => x == null ? '<span class="bgc empty"></span>'
        : `<button class="bgc ${marked(x) ? 'on' : ''} ${manual && has(x) && !marked(x) ? 'out' : ''} ${x === last ? 'last' : ''}" data-num="${x}">${x}</button>`).join('')).join('')}</div></div>`;
    const canClaim = manual && me != null && !s.over;
    el.innerHTML = `
      <div class="players">${chipsHTML(s, ctx, info, null)}</div>
      <div class="bgtop">
        <div class="bgnow">${last ? `<span class="bgball big ${ballCls(last)}" data-ball="${last}">${last}</span>` : '<span class="bgball big wait">?</span>'}
          <div class="bgcall">${last ? `<b>${esc(callName(last) || 'el ' + last)}</b>` : 'Primera bola…'}<small>${s.drawn.length}/90 bolas${s.line ? '' : ' · ¡la línea sigue libre!'}</small></div></div>
        <div class="bgrecent">${recent}</div>
      </div>
      <div class="status">${status}</div>
      ${mine ? mine.map(cardHTML).join('') : ''}
      ${canClaim ? `<div class="bgclaim"><button class="btn big c3" data-claim="linea" ${s.line ? 'disabled' : ''}>🎉 ¡Línea!</button><button class="btn big c1" data-claim="bingo">🏆 ¡BINGO!</button></div>` : ''}
      ${manual && me != null && !s.over ? '<p class="hint light center">Toca los números que vayan saliendo para marcarlos</p>' : ''}
      <div class="row wrap center bgtools">
        ${!s.over && me != null && !s.demo ? `<button class="btn small" data-pause>${s.paused ? '▶️ Seguir' : '⏸️ Pausa'}</button>` : ''}
        <button class="btn small" data-board>${ctx.ui.bgBoard ? '🙈 Ocultar bolas' : '🔢 Ver todas las bolas'}</button>
        <button class="btn small" data-voice>${ctx.ui.bgMute ? '🔇 Voz apagada' : '🗣️ Voz encendida'}</button>
      </div>
      ${ctx.ui.bgBoard ? `<div class="bgall">${Array.from({ length: 90 }, (_, i) => `<span class="${has(i + 1) ? 'on' : ''} ${i + 1 === last ? 'last' : ''}">${i + 1}</span>`).join('')}</div>` : ''}
      ${logHTML(s, ctx, 2)}`;
    if (manual && me != null && !s.over) el.querySelectorAll('.bgc[data-num]').forEach((b) => b.onclick = () => {
      const x = +b.dataset.num;
      if (!has(x)) { ctx.toast(`El ${x} todavía no ha salido`); ctx.fx.shake(b); return; }
      ctx.send({ type: 'mark', num: x });
    });
    el.querySelectorAll('[data-claim]').forEach((b) => b.onclick = () => ctx.send({ type: 'claim', what: b.dataset.claim }));
    const p = el.querySelector('[data-pause]'); if (p) p.onclick = () => ctx.send({ type: 'pause' });
    el.querySelector('[data-board]').onclick = () => { ctx.ui.bgBoard = !ctx.ui.bgBoard; ctx.rerender(); };
    el.querySelector('[data-voice]').onclick = () => { ctx.ui.bgMute = !ctx.ui.bgMute; ctx.rerender(); if (!ctx.ui.bgMute) say('Voz encendida'); };
  },

  async animate(f, el, ctx) {
    const { fx } = ctx;
    if (f.type === 'ball' || f.num) {
      const b = el.querySelector('.bgball.big');
      if (b) b.animate([{ transform: 'scale(0) rotate(-360deg)' }, { transform: 'scale(1.25) rotate(10deg)' }, { transform: 'scale(1)' }], { duration: 600, easing: 'cubic-bezier(.3,1.5,.6,1)' });
      ctx.sound('pop');
      if (!ctx.ui.bgMute) { const c = callName(f.num); say(c ? `${f.num}, ${c}` : `${f.num}`); }
      const cell = el.querySelector(`.bgc[data-num="${f.num}"]`);
      if (cell) { await fx.wait(350); const p = fx.center(cell); fx.sparkle(p.x, p.y, '#ffd43b', 14, 1); cell.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.3)' }, { transform: 'scale(1)' }], { duration: 450 }); }
    }
    if (f.type === 'mark') ctx.sound('place');
    if (f.type === 'line') { ctx.sound('special'); if (!ctx.ui.bgMute) setTimeout(() => say('¡Línea!'), 1400); }
    if (f.type === 'bingo') {
      ctx.sound('special');
      if (!ctx.ui.bgMute) setTimeout(() => say('¡Bingo!'), 1400);
      await fx.wait(700);
      const c = el.querySelector('.bgcard') || el;
      fx.fireworksShow(c.getBoundingClientRect(), 6);
    }
    if (f.type === 'false') ctx.sound('bad');
  },
};

// Voz: en el móvil, la voz de Android (complemento nativo); en el navegador, la del navegador
let ttsPlugin;
function say(text) {
  try {
    const C = typeof window !== 'undefined' && window.Capacitor;
    if (ttsPlugin === undefined) ttsPlugin = (C && C.isNativePlatform && C.isNativePlatform() && ((C.Plugins && C.Plugins.TextToSpeech) || (C.registerPlugin && C.registerPlugin('TextToSpeech')))) || null;
    if (ttsPlugin) { ttsPlugin.stop && ttsPlugin.stop().catch(() => {}); ttsPlugin.speak({ text, lang: 'es-ES', rate: 0.95, pitch: 1, volume: 1, queueStrategy: 0 }).catch(() => {}); return; }
    if (typeof speechSynthesis !== 'undefined') {
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text); u.lang = 'es-ES'; u.rate = 0.95;
      speechSynthesis.speak(u);
    }
  } catch {}
}
