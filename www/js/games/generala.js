import { clone, fail, pushLog, esc, die } from '../util.js';
import { chipsHTML, logHTML } from './common.js';

// Generala: 5 dados, hasta 3 tiradas por turno guardando los que quieras, y se apunta una jugada en la hoja.
export const CATS = [
  { id: 1, name: 'Unos', icon: '⚀' }, { id: 2, name: 'Doses', icon: '⚁' }, { id: 3, name: 'Treses', icon: '⚂' },
  { id: 4, name: 'Cuatros', icon: '⚃' }, { id: 5, name: 'Cincos', icon: '⚄' }, { id: 6, name: 'Seises', icon: '⚅' },
  { id: 'E', name: 'Escalera', icon: '📶' }, { id: 'F', name: 'Full', icon: '🏠' }, { id: 'P', name: 'Póker', icon: '🃏' },
  { id: 'G', name: 'Generala', icon: '🎲' }, { id: 'D', name: 'Doble generala', icon: '💎' },
];
const counts = (d) => { const c = Array(7).fill(0); d.forEach((x) => c[x]++); return c; };
const isStraight = (d) => { const s = [...d].sort().join(''); return s === '12345' || s === '23456' || s === '13456'; };
// puntos de la jugada "cat" con los dados d; servida = en la primera tirada
export function score(cat, d, servida, sheet) {
  const c = counts(d);
  if (typeof cat === 'number') return c[cat] * cat;
  if (cat === 'E') return isStraight(d) ? (servida ? 25 : 20) : 0;
  if (cat === 'F') return c.includes(3) && c.includes(2) ? (servida ? 35 : 30) : 0;
  if (cat === 'P') return c.some((x) => x >= 4) ? (servida ? 45 : 40) : 0;
  if (cat === 'G') return c.includes(5) ? 50 : 0;
  if (cat === 'D') return c.includes(5) && sheet && sheet.G === 50 ? 100 : 0;
  return 0;
}
const total = (sheet) => Object.values(sheet).reduce((a, b) => a + (b || 0), 0);

export default {
  id: 'generala',
  name: 'Generala',
  icon: '🎲',
  color: '#2b8a3e',
  cat: 'mesa',
  minPlayers: 1,
  maxPlayers: 6,
  teams: null,
  moveSound: 'dice',
  blurb: 'Cinco dados y tres tiradas: escalera, full, póker… ¡y a por la generala!',
  options: [
    { id: 'servida', label: '🏆 Generala servida', type: 'choice', def: 'gana', choices: [{ v: 'gana', label: 'Gana la partida' }, { v: 'puntos', label: 'Vale 50 puntos' }] },
  ],
  rules: `<ol>
    <li>En tu turno tiras los <b>5 dados</b> hasta <b>3 veces</b>. Entre tirada y tirada toca los dados que quieras <b>guardar</b>.</li>
    <li>Al acabar, apunta la tirada en una casilla libre de tu hoja (si no vale nada, te la tachas con 0).</li>
    <li><b>Números</b>: se suman los dados de ese número (tres cincos = 15).</li>
    <li><b>Escalera</b> (1-2-3-4-5, 2-3-4-5-6 o 3-4-5-6-1): 20. <b>Full</b> (trío + pareja): 30. <b>Póker</b> (cuatro iguales): 40. Si salen en la primera tirada (<b>servida</b>) valen 5 más.</li>
    <li><b>Generala</b> (cinco iguales): 50. <b>Doble generala</b>: 100 (hace falta tener ya la generala).</li>
    <li>La <b>generala servida</b> gana la partida al momento (se puede cambiar en las opciones).</li>
    <li>Tras 11 rondas, gana quien más puntos sume.</li></ol>`,

  setup(n, opts = {}) {
    const o = opts.options || {};
    return { n, turn: 0, dice: [1, 2, 3, 4, 5], held: [false, false, false, false, false], rolls: 0, sheets: Array.from({ length: n }, () => ({})), servidaWins: o.servida !== 'puntos', v: 0, log: ['¡A tirar los dados!'] };
  },
  turnOf: (s) => (s.over ? null : s.turn),
  isOver: (s) => !!s.over,

  action(st, seat, a) {
    const s = clone(st);
    s.v++; s.fx = null;
    if (s.over) fail('La partida ha terminado');
    if (seat !== s.turn) fail('No es tu turno');
    if (a.type === 'roll') {
      if (s.rolls >= 3) fail('Ya has tirado 3 veces: apunta una jugada');
      if (s.rolls === 0) s.held = [false, false, false, false, false];
      const rolled = [];
      s.dice = s.dice.map((d, i) => { if (s.held[i]) return d; rolled.push(i); return die(); });
      s.rolls++;
      s.rollId = s.v;
      s.fx = { id: s.v, type: 'roll', seat, rolled };
      const c = counts(s.dice);
      if (s.rolls === 1 && c.includes(5)) {
        if (s.servidaWins) {
          s.over = true; s.winner = seat; s.servida = true;
          pushLog(s, `{${seat}} saca ¡GENERALA SERVIDA!`);
          s.fx = { ...s.fx, text: `¡Generala servida! Gana {${seat}}`, emoji: '🎲', bannerDelay: 900 };
        } else s.fx = { ...s.fx, text: '¡Generala servida!', emoji: '🎲', bannerDelay: 800 };
      } else if (s.rolls === 1 && (isStraight(s.dice) || (c.includes(3) && c.includes(2)) || c.some((x) => x >= 4))) {
        s.fx = { ...s.fx, text: '¡Servida!', emoji: '✨', bannerDelay: 800 };
      }
      return s;
    }
    if (a.type === 'hold') {
      if (s.rolls === 0 || s.rolls >= 3) fail('Ahora no se pueden guardar dados');
      if (!(a.i >= 0 && a.i < 5)) fail('Ese dado no existe');
      s.held[a.i] = !s.held[a.i];
      s.fx = { id: s.v, type: 'hold', quiet: true };
      return s;
    }
    if (a.type === 'score') {
      if (s.rolls === 0) fail('Primero tira los dados');
      const sh = s.sheets[seat];
      const cat = CATS.find((c) => String(c.id) === String(a.cat));
      if (!cat || sh[cat.id] != null) fail('Esa casilla ya está apuntada');
      const pts = score(cat.id, s.dice, s.rolls === 1, sh);
      sh[cat.id] = pts;
      pushLog(s, `{${seat}} apunta ${pts ? pts + ' a ' : 'un 0 en '}${cat.name}`);
      s.fx = { id: s.v, type: 'score', seat, cat: cat.id, pts };
      if (pts && (cat.id === 'G' || cat.id === 'D')) { s.fx.text = `¡${cat.name}!`; s.fx.emoji = cat.icon; s.fx.bannerDelay = 200; }
      s.rolls = 0; s.held = [false, false, false, false, false];
      if (s.sheets.every((x) => CATS.every((c) => x[c.id] != null))) {
        s.over = true;
        const tot = s.sheets.map(total);
        const best = Math.max(...tot);
        s.winner = tot.indexOf(best);
        s.tie = tot.filter((x) => x === best).length > 1;
        s.fx = { ...s.fx, type: 'win', text: s.tie ? '¡Empate!' : `¡{${s.winner}} gana con ${best} puntos!`, emoji: '🏆', bannerDelay: 600 };
        return s;
      }
      s.turn = (seat + 1) % s.n;
      return s;
    }
    fail('Jugada no válida');
  },

  bot(s, seat) {
    const sh = s.sheets[seat];
    const free = CATS.filter((c) => sh[c.id] == null);
    const c = counts(s.dice);
    const best = () => {
      let b = null, bp = -1;
      for (const cat of free) {
        let p = score(cat.id, s.dice, s.rolls === 1, sh);
        if (typeof cat.id === 'number') p = p - cat.id * 3; // los números valen "menos" si no hay 3 o más
        if (p > bp) { bp = p; b = cat; }
      }
      return { cat: b, p: bp };
    };
    if (s.rolls === 0) return { type: 'roll' };
    const { cat, p } = best();
    if (s.rolls >= 3 || (cat && p >= 25)) {
      if (p > 0) return { type: 'score', cat: cat.id };
      // tachar la jugada que menos duela
      const order = [1, 2, 'D', 3, 'G', 4, 'E', 'F', 5, 'P', 6];
      const t = order.find((id) => sh[id] == null);
      return { type: 'score', cat: t };
    }
    // guardar los dados del valor más repetido (o la escalera)
    const want = c.indexOf(Math.max(...c.slice(1)), 1);
    const needHold = s.dice.map((d) => d === want);
    const diff = needHold.findIndex((h, i) => h !== s.held[i]);
    if (diff >= 0) return { type: 'hold', i: diff };
    return { type: 'roll' };
  },
  botDelay: (s) => (s.rolls === 0 ? 1100 : 650),

  demo() {
    const s = this.setup(2);
    s.servidaWins = false; // que el ejemplo no acabe por una generala servida de casualidad
    return { state: s, steps: [
      { say: 'Cada uno tira 5 dados hasta 3 veces y apunta la jugada en su hoja.', wait: 2600 },
      { say: 'Ana tira los dados…', seat: 0, a: { type: 'roll' }, patch: null },
      { say: 'Salen tres cincos. Ana los guarda tocándolos.', patch: (st) => { st.dice = [5, 2, 5, 6, 5]; st.held = [true, false, true, false, true]; }, wait: 2600 },
      { say: '¡Vuelve a tirar los otros dos…', seat: 0, a: { type: 'roll' } },
      { say: 'y salen ¡dos seises! Trío de cincos y pareja de seises: ¡FULL!', patch: (st) => { st.dice = [5, 6, 5, 6, 5]; }, wait: 2600 },
      { say: 'Ana lo apunta en Full: 30 puntos.', seat: 0, a: { type: 'score', cat: 'F' }, wait: 3000 },
    ] };
  },

  render(el, s, ctx) {
    const me = ctx.mySeat;
    const myTurn = !s.over && me === s.turn;
    const view = me ?? s.turn;
    const sh = s.sheets[view] || {};
    const servida = s.rolls === 1;
    const pip = (n) => `<span class="gdie f${n}">${Array.from({ length: 9 }, (_, k) => `<i class="${({ 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] })[n].includes(k) ? 'p' : ''}"></i>`).join('')}</span>`;
    const dice = s.dice.map((d, i) => `<button class="gdbtn ${s.held[i] && s.rolls ? 'held' : ''} ${myTurn && s.rolls > 0 && s.rolls < 3 ? 'can' : ''}" data-d="${i}">${s.rolls || s.over ? pip(d) : '<span class="gdie q">?</span>'}${s.held[i] && s.rolls ? '<b>guardado</b>' : ''}</button>`).join('');
    const rows = CATS.map((c) => {
      const done = sh[c.id];
      const can = myTurn && s.rolls > 0 && done == null && view === me;
      const pot = can ? score(c.id, s.dice, servida, sh) : null;
      return `<button class="grow2 ${done != null ? 'done' : ''} ${can ? 'can' : ''} ${can && pot ? 'good' : ''}" data-cat="${c.id}" ${can ? '' : 'disabled'}>
        <span class="gcn">${c.icon} ${c.name}</span><b>${done != null ? done : can ? (pot ? `+${pot}` : 'tachar') : '—'}</b></button>`;
    }).join('');
    let status;
    if (s.over) status = s.servida ? `🎲 ¡Generala servida! Gana ${ctx.winnerName(s.winner)}` : s.tie ? '🤝 ¡Empate!' : `🏆 ¡Gana ${ctx.winnerName(s.winner)}!`;
    else if (myTurn) status = s.rolls === 0 ? '👉 ¡Te toca! Tira los dados' : s.rolls < 3 ? `Tirada ${s.rolls}/3 · toca los dados que quieras guardar` : 'Última tirada: apunta una jugada';
    else status = `Turno de <b>${esc(ctx.players[s.turn])}</b> · tirada ${s.rolls}/3`;
    el.innerHTML = `
      <div class="players">${chipsHTML(s, ctx, (i) => `⭐${total(s.sheets[i])}`)}</div>
      <div class="status">${status}</div>
      <div class="gdice">${dice}</div>
      ${myTurn && s.rolls < 3 ? `<button class="btn big c1 ${s.rolls === 0 ? 'pulse' : ''}" data-roll>🎲 ${s.rolls === 0 ? 'Tirar los dados' : `Volver a tirar (${3 - s.rolls} más)`}</button>` : ''}
      <div class="gsheet"><div class="gsh">${view === me ? '📋 Tu hoja' : `📋 Hoja de ${esc(ctx.players[view])}`}</div>${rows}</div>
      ${logHTML(s, ctx, 2)}`;
    el.querySelectorAll('.gdbtn.can').forEach((b) => b.onclick = () => ctx.send({ type: 'hold', i: +b.dataset.d }));
    el.querySelectorAll('.grow2.can').forEach((b) => b.onclick = () => ctx.send({ type: 'score', cat: isNaN(+b.dataset.cat) ? b.dataset.cat : +b.dataset.cat }));
    const r = el.querySelector('[data-roll]'); if (r) r.onclick = () => ctx.send({ type: 'roll' });
  },

  async animate(f, el, ctx) {
    const { fx } = ctx;
    if (f.type === 'roll') {
      ctx.sound('dice');
      f.rolled.forEach((i) => {
        const d = el.querySelector(`.gdbtn[data-d="${i}"] .gdie`);
        if (d) d.animate([{ transform: 'translateY(-40px) rotate(-300deg) scale(.6)' }, { transform: 'translateY(6px) rotate(20deg)' }, { transform: 'none' }], { duration: 520 + i * 60, easing: 'cubic-bezier(.3,1.4,.6,1)' });
      });
    }
    if (f.type === 'score' || f.type === 'win') {
      const row = el.querySelector(`.grow2[data-cat="${f.cat}"]`);
      if (row && f.pts) { const p = fx.center(row); fx.floatText(p.x, p.y, `+${f.pts}`, '#ffe066', 28); ctx.sound('coin'); }
      if (f.type === 'win') fx.fireworksShow(el.getBoundingClientRect(), 6);
    }
  },
};
