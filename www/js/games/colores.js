import { clone, fail, pushLog, esc, PLAYER_COLORS, shuffle } from '../util.js';
import { chipsHTML, logHTML } from './common.js';

// Colores: echa una carta del mismo color o del mismo número/símbolo. Cartas especiales: salto, cambio de sentido,
// roba 2, comodín y comodín roba 4. Gana quien se queda antes sin cartas.
const COLS = { r: { n: 'rojo', h: '#e03131' }, a: { n: 'azul', h: '#1971c2' }, v: { n: 'verde', h: '#2f9e44' }, m: { n: 'amarillo', h: '#f59f00' } };
const CK = Object.keys(COLS);
const SYM = { salta: '⊘', gira: '⇄', '+2': '+2', com: '🌈', '+4': '+4' };
const isWild = (c) => c.t === 'com' || c.t === '+4';
function makeDeck() {
  const d = [];
  let id = 0;
  for (const c of CK) {
    d.push({ id: id++, c, t: '0' });
    for (let k = 0; k < 2; k++) { for (let n = 1; n <= 9; n++) d.push({ id: id++, c, t: String(n) }); ['salta', 'gira', '+2'].forEach((t) => d.push({ id: id++, c, t })); }
  }
  for (let k = 0; k < 4; k++) { d.push({ id: id++, c: null, t: 'com' }); d.push({ id: id++, c: null, t: '+4' }); }
  return shuffle(d);
}
const top = (s) => s.pile[s.pile.length - 1];
function canPlay(s, c) {
  if (s.pending) return s.stack && (c.t === s.pendingType);
  if (isWild(c)) return true;
  const t = top(s);
  return c.c === s.color || c.t === t.t;
}
const playable = (s, seat) => s.hands[seat].map((c, i) => (canPlay(s, c) ? i : -1)).filter((i) => i >= 0);
function draw(s, seat, k) {
  const got = [];
  for (let j = 0; j < k; j++) {
    if (!s.deck.length) { const t = s.pile.pop(); s.deck = shuffle(s.pile.map((c) => (isWild(c) ? { ...c, c: null } : c))); s.pile = [t]; }
    if (!s.deck.length) break;
    const c = s.deck.pop(); s.hands[seat].push(c); got.push(c);
  }
  return got;
}
const step = (s, from, k = 1) => (from + s.dir * k + s.n * 4) % s.n;

export function cardHTML(c, opts = {}) {
  if (!c || c.t == null) return `<div class="clcard back ${opts.small ? 'sm' : ''}"><span>🎨</span></div>`;
  const col = c.c ? COLS[c.c].h : null;
  const lab = SYM[c.t] || c.t;
  return `<div class="clcard ${isWild(c) ? 'wild' : ''} ${opts.small ? 'sm' : ''} ${opts.cls || ''}" style="${col ? `--cc:${col}` : ''}"><i>${lab}</i><b>${lab}</b><i class="br">${lab}</i></div>`;
}

export default {
  id: 'colores',
  name: 'Colores',
  icon: '🌈',
  color: '#e8590c',
  cat: 'cartas',
  minPlayers: 2,
  maxPlayers: 6,
  teams: null,
  hidden: true,
  moveSound: 'deal',
  blurb: 'Echa cartas del mismo color o número, fastidia con los saltos y los «roba 2»… ¡y quédate sin cartas!',
  options: [
    { id: 'cards', label: '🃏 Cartas al empezar', type: 'choice', def: 7, choices: [{ v: 5, label: '5 (rápida)' }, { v: 7, label: '7' }, { v: 10, label: '10 (larga)' }] },
    { id: 'stack', label: '➕ Acumular «roba»', type: 'choice', def: 'si', choices: [{ v: 'si', label: 'Sí: un +2 se salva con otro +2' }, { v: 'no', label: 'No' }] },
  ],
  rules: `<ol>
    <li>Cada uno empieza con <b>7 cartas</b>. Se vuelve una carta en la mesa.</li>
    <li>En tu turno echa una carta <b>del mismo color</b> o <b>del mismo número o símbolo</b> que la de la mesa.</li>
    <li>Si no puedes (o no quieres), <b>robas una</b>. Si te vale, puedes echarla; si no, pasas.</li>
    <li>Especiales: <b>⊘ Salto</b> (el siguiente pierde el turno), <b>⇄ Cambio</b> (cambia el sentido), <b>+2</b> (el siguiente roba 2 y pierde el turno), <b>🌈 Comodín</b> (eliges color) y <b>+4</b> (eliges color y el siguiente roba 4).</li>
    <li>Con la opción de <b>acumular</b>, si te echan un +2 puedes salvarte echando otro +2 (y el siguiente roba 4…). Igual con el +4.</li>
    <li>Cuando te queda una carta, ¡todos lo verán! <b>Gana el primero que se queda sin cartas</b>.</li></ol>`,

  setup(n, opts = {}) {
    const o = opts.options || {};
    const k = [5, 7, 10].includes(+o.cards) ? +o.cards : 7;
    const deck = makeDeck();
    const hands = Array.from({ length: n }, () => deck.splice(0, k));
    let first = deck.findIndex((c) => /^\d$/.test(c.t));
    const pile = deck.splice(first, 1);
    return { n, hands, deck, pile, color: pile[0].c, dir: 1, turn: 0, drawn: null, pending: 0, pendingType: null, stack: o.stack !== 'no', v: 0, log: ['¡A por los colores!'] };
  },
  turnOf: (s) => (s.over ? null : s.turn),
  isOver: (s) => !!s.over,
  viewFor(s, seat) {
    return { ...s, deck: s.deck.map(() => ({})), hands: s.hands.map((h, k) => (k === seat || s.over ? h : h.map(() => ({})))) };
  },

  action(st, seat, a) {
    const s = clone(st);
    s.v++; s.fx = null;
    if (s.over) fail('La partida ha terminado');
    if (seat !== s.turn) fail('No es tu turno');
    const hand = s.hands[seat];
    if (a.type === 'draw') {
      if (s.pending) {
        const got = draw(s, seat, s.pending);
        pushLog(s, `{${seat}} roba ${got.length}`);
        s.fx = { id: s.v, type: 'draw', seat, k: got.length, text: `¡{${seat}} roba ${got.length}!`, emoji: '😱' };
        s.pending = 0; s.pendingType = null; s.drawn = null;
        s.turn = step(s, seat);
        return s;
      }
      if (s.drawn != null) fail('Ya has robado');
      const got = draw(s, seat, 1);
      s.fx = { id: s.v, type: 'draw', seat, k: got.length };
      if (got.length && canPlay(s, got[0])) { s.drawn = got[0].id; pushLog(s, `{${seat}} roba una carta`); return s; }
      pushLog(s, `{${seat}} roba y pasa`);
      s.drawn = null; s.turn = step(s, seat);
      return s;
    }
    if (a.type === 'pass') {
      if (s.drawn == null) fail('Antes tienes que robar');
      s.drawn = null; s.turn = step(s, seat);
      pushLog(s, `{${seat}} pasa`);
      s.fx = { id: s.v, type: 'pass', seat, quiet: true };
      return s;
    }
    if (a.type !== 'play') fail('Jugada no válida');
    const c = hand[a.i];
    if (!c) fail('Esa carta no existe');
    if (s.drawn != null && c.id !== s.drawn) fail('Solo puedes echar la carta que has robado');
    if (!canPlay(s, c)) fail(s.pending ? `Tienes que echar otro ${s.pendingType} o robar ${s.pending}` : 'No pega: tiene que ser del mismo color o número');
    if (isWild(c) && !CK.includes(a.color)) fail('Elige un color');
    hand.splice(a.i, 1);
    const played = isWild(c) ? { ...c, c: a.color } : c;
    s.pile.push(played);
    s.color = played.c; s.drawn = null;
    s.fx = { id: s.v, type: 'play', seat, c: played };
    pushLog(s, `{${seat}} echa ${isWild(c) ? `${c.t === '+4' ? '+4' : 'comodín'} → ${COLS[a.color].n}` : `${SYM[c.t] || c.t} ${COLS[c.c].n}`}`);
    if (!hand.length) {
      s.over = true; s.winner = seat;
      s.fx = { ...s.fx, type: 'win', text: `¡{${seat}} se queda sin cartas!`, emoji: '🏆', bannerDelay: 700 };
      return s;
    }
    if (hand.length === 1) { s.fx.text = `¡A {${seat}} le queda UNA!`; s.fx.emoji = '☝️'; }
    let skip = 1;
    if (c.t === 'salta') { skip = 2; s.fx.text = s.fx.text || `¡{${step(s, seat)}} se queda sin turno!`; s.fx.emoji = s.fx.emoji || '⊘'; }
    if (c.t === 'gira') { s.dir = -s.dir; if (s.n === 2) skip = 2; s.fx.text = s.fx.text || '¡Cambio de sentido!'; s.fx.emoji = s.fx.emoji || '🔄'; }
    if (c.t === '+2' || c.t === '+4') {
      const k = c.t === '+2' ? 2 : 4;
      if (s.stack) { s.pending += k; s.pendingType = c.t; s.fx.text = s.fx.text || `¡+${s.pending}!`; s.fx.emoji = s.fx.emoji || '💣'; }
      else {
        const v = step(s, seat);
        const got = draw(s, v, k);
        pushLog(s, `{${v}} roba ${got.length} y pierde el turno`);
        s.fx.text = s.fx.text || `¡{${v}} roba ${got.length}!`; s.fx.emoji = s.fx.emoji || '😱';
        skip = 2;
      }
    }
    if (c.t === 'com' && !s.fx.text) { s.fx.text = `¡Ahora ${COLS[a.color].n}!`; s.fx.emoji = '🌈'; }
    s.turn = step(s, seat, skip);
    return s;
  },

  bot(s, seat) {
    const hand = s.hands[seat];
    const ps = playable(s, seat).filter((i) => s.drawn == null || hand[i].id === s.drawn);
    if (!ps.length) return s.drawn != null ? { type: 'pass' } : { type: 'draw' };
    // color que más tengo
    const cnt = {};
    hand.forEach((c) => { if (c.c) cnt[c.c] = (cnt[c.c] || 0) + 1; });
    const fav = CK.slice().sort((a, b) => (cnt[b] || 0) - (cnt[a] || 0))[0];
    const nextN = s.hands[step(s, seat)].length;
    const score = (i) => {
      const c = hand[i];
      let v = 0;
      if (isWild(c)) v -= 6; // guardar comodines
      if (['salta', '+2', 'gira'].includes(c.t)) v += nextN <= 2 ? 8 : 2;
      if (c.t === '+4') v += nextN <= 2 ? 7 : -2;
      if (c.c === fav) v += 2;
      return v + Math.random();
    };
    const i = ps.sort((a, b) => score(b) - score(a))[0];
    return { type: 'play', i, color: isWild(hand[i]) ? fav || CK[0] : undefined };
  },
  botDelay: () => 1000,

  demo() {
    const s = this.setup(3, { options: { cards: 5 } });
    s.pile = [{ id: 900, c: 'r', t: '5' }]; s.color = 'r';
    s.hands = [
      [{ id: 901, c: 'r', t: '8' }, { id: 902, c: 'a', t: '5' }, { id: 903, c: null, t: 'com' }, { id: 904, c: 'v', t: '2' }],
      [{ id: 911, c: 'r', t: 'salta' }, { id: 912, c: 'm', t: '3' }, { id: 913, c: 'a', t: '1' }],
      [{ id: 921, c: 'v', t: '+2' }, { id: 922, c: 'm', t: '9' }, { id: 923, c: 'r', t: '2' }],
    ];
    s.deck.push({ id: 930, c: 'm', t: '7' });
    return { state: s, steps: [
      { say: 'En la mesa hay un 5 rojo. Ana puede echar algo rojo o un 5.', wait: 2400 },
      { say: 'Ana echa el 8 rojo.', seat: 0, a: { type: 'play', i: 0 } },
      { say: 'Leo echa un salto rojo: ¡Marta pierde el turno!', seat: 1, a: { type: 'play', i: 0 } },
      { say: 'Vuelve a tocarle a Ana: echa el comodín y elige verde.', seat: 0, a: { type: 'play', i: 1, color: 'v' } },
      { say: 'Leo no tiene verde: roba una carta… y no le vale, así que pasa.', seat: 1, a: { type: 'draw' } },
      { say: 'Marta echa un +2 verde: ¡Ana tendrá que robar 2! Gana quien se quede antes sin cartas.', seat: 2, a: { type: 'play', i: 0 }, wait: 3600 },
    ] };
  },

  render(el, s, ctx) {
    const me = ctx.mySeat;
    const myTurn = !s.over && me === s.turn;
    const hand = me != null ? s.hands[me] : [];
    const ui = ctx.ui;
    if (!myTurn) ui.clWild = null;
    const ps = myTurn ? new Set(playable(s, me).filter((i) => s.drawn == null || hand[i].id === s.drawn)) : new Set();
    const handHTML = hand.map((c, i) => `<button class="clbtn ${ps.has(i) ? 'can' : myTurn ? 'off' : ''} ${c.id === s.drawn ? 'new' : ''}" data-i="${i}">${cardHTML(c)}</button>`).join('');
    const t = top(s);
    let status;
    if (s.over) status = `🏆 ¡Gana ${ctx.winnerName(s.winner)}!`;
    else if (myTurn && s.pending) status = ps.size ? `💣 ¡Te caen ${s.pending}! Échale otro ${s.pendingType} o roba` : `💣 ¡Te toca robar ${s.pending}!`;
    else if (myTurn) status = s.drawn != null ? '👉 ¡La carta robada te vale! Échala o pasa' : ps.size ? '👉 ¡Te toca! Echa una carta que pegue' : '😕 No tienes nada que pegue: roba';
    else status = `Turno de <b>${esc(ctx.players[s.turn])}</b> ${s.dir > 0 ? '↻' : '↺'}`;
    el.innerHTML = `
      <div class="players">${chipsHTML(s, ctx, (i) => `🂠 ${s.hands[i].length}${s.hands[i].length === 1 ? ' ☝️' : ''}`, s.over ? null : s.turn)}</div>
      <div class="status">${status}</div>
      <div class="cltable" style="--cur:${COLS[s.color] ? COLS[s.color].h : '#888'}">
        <button class="cldeck ${myTurn && s.drawn == null ? 'can' : ''}" data-draw>${cardHTML(null)}<span>${s.pending && myTurn ? `Robar ${s.pending}` : 'Robar'}</span></button>
        <div class="clpile">${cardHTML(t)}</div>
        <div class="clcolor"><b>${s.dir > 0 ? '↻' : '↺'}</b><span>${COLS[s.color] ? COLS[s.color].n : ''}</span></div>
      </div>
      ${ui.clWild != null ? `<div class="clpick"><span>Elige color:</span>${CK.map((k) => `<button data-col="${k}" style="--cc:${COLS[k].h}">${COLS[k].n}</button>`).join('')}</div>` : ''}
      ${myTurn && s.drawn != null ? '<div class="chbtns"><button class="btn big c3" data-pass>⏭️ Paso</button></div>' : ''}
      <div class="clhand">${handHTML}</div>
      ${logHTML(s, ctx, 2)}`;
    el.querySelectorAll('.clbtn.can').forEach((b) => b.onclick = () => {
      const i = +b.dataset.i;
      if (isWild(hand[i])) { ui.clWild = i; ctx.rerender(); return; }
      ctx.send({ type: 'play', i });
    });
    el.querySelectorAll('[data-col]').forEach((b) => b.onclick = () => { const i = ui.clWild; ui.clWild = null; ctx.send({ type: 'play', i, color: b.dataset.col }); });
    const on = (q, f) => { const x = el.querySelector(q); if (x) x.onclick = f; };
    if (myTurn && s.drawn == null) on('[data-draw]', () => ctx.send({ type: 'draw' }));
    on('[data-pass]', () => ctx.send({ type: 'pass' }));
  },

  async animate(f, el, ctx) {
    const { fx } = ctx;
    if (f.type === 'play' || f.type === 'win') {
      ctx.sound('deal');
      const p = el.querySelector('.clpile .clcard');
      const chip = el.querySelector(`[data-chip="${f.seat}"]`);
      if (p && chip) { const a = fx.center(chip), b = fx.center(p); p.animate([{ transform: `translate(${a.x - b.x}px, ${a.y - b.y}px) rotate(-200deg) scale(.5)` }, { transform: 'none' }], { duration: 450, easing: 'cubic-bezier(.2,.8,.3,1.2)' }); }
      if (f.text) { await fx.wait(450); ctx.sound('special'); if (p) { const q = fx.center(p); fx.sparkle(q.x, q.y, COLS[f.c.c] ? COLS[f.c.c].h : '#fff', 22, 1.3); } }
      if (f.type === 'win') { await fx.wait(500); fx.fireworksShow(el.getBoundingClientRect(), 5); }
    }
    if (f.type === 'draw') {
      ctx.sound(f.k > 1 ? 'bad' : 'deal');
      const d = el.querySelector('.cldeck'), chip = el.querySelector(`[data-chip="${f.seat}"]`);
      if (d && chip) for (let k = 0; k < Math.min(f.k, 6); k++) setTimeout(() => fx.fly(cardHTML(null, { small: true }), fx.center(d), fx.center(chip), { size: 40, arc: 50, duration: 420 }), k * 110);
    }
  },
};
