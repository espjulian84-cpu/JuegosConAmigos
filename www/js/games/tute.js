import { clone, fail, pushLog, esc, PLAYER_COLORS, sameTeam } from '../util.js';
import { chipsHTML, logHTML } from './common.js';
import { deckES, cardES, nameES, SUIT_NAME_ES, SUITS_ES } from './cards.js';

// Tute: hay que asistir al palo y matar si se puede; el triunfo manda. Al ganar una baza puedes cantar
// rey y caballo del mismo palo (20, o 40 si es de triunfo). Con los 4 reyes o los 4 caballos: ¡tute y ganas!
const ORDER = [2, 4, 5, 6, 7, 10, 11, 12, 3, 1];
const PTS = { 1: 11, 3: 10, 12: 4, 11: 3, 10: 2 };
const pts = (c) => PTS[c.r] || 0;
const power = (c) => ORDER.indexOf(c.r);
const sortHand = (h, T) => h.sort((a, b) => (a.s === T) - (b.s === T) || SUITS_ES.indexOf(a.s) - SUITS_ES.indexOf(b.s) || power(a) - power(b));
const beats = (c, w, T) => (c.s === w.s ? power(c) > power(w) : c.s === T);
function trickWinner(table, T) { let b = table[0]; for (const t of table.slice(1)) if (beats(t.c, b.c, T)) b = t; return b; }
export function legal(s, seat) {
  const hand = s.hands[seat];
  const all = hand.map((_, i) => i);
  if (!s.table.length || (s.deck.length && s.n === 2)) return all; // con mazo (a 2) se echa lo que se quiera
  const T = s.trump, L = s.table[0].c.s, W = trickWinner(s.table, T).c;
  const follow = all.filter((i) => hand[i].s === L);
  if (follow.length) {
    if (W.s === L) { const up = follow.filter((i) => power(hand[i]) > power(W)); return up.length ? up : follow; }
    return follow;
  }
  const trumps = all.filter((i) => hand[i].s === T);
  if (trumps.length) {
    if (W.s === T) { const up = trumps.filter((i) => power(hand[i]) > power(W)); return up.length ? up : all; }
    return trumps;
  }
  return all;
}
function singable(s, seat) {
  if (s.canSing !== seat) return [];
  const h = s.hands[seat];
  const out = [];
  const reyes = h.filter((c) => c.r === 12).length, cab = h.filter((c) => c.r === 11).length;
  if (reyes === 4 || cab === 4) out.push({ tute: true });
  for (const su of SUITS_ES) if (!s.sung.includes(su) && h.some((c) => c.s === su && c.r === 12) && h.some((c) => c.s === su && c.r === 11)) out.push({ suit: su, v: su === s.trump ? 40 : 20 });
  return out;
}
const seatPts = (s, k) => s.won[k].reduce((x, c) => x + pts(c), 0) + s.cantes[k] + (s.ultimas === k ? 10 : 0);
const teamPts = (s, k) => [...Array(s.n).keys()].reduce((a, j) => (sameTeam(s, j, k) ? a + seatPts(s, j) : a), 0);

function deal(s) {
  let deck = deckES();
  if (s.n === 3) deck.splice(deck.findIndex((c) => c.r === 2), 1);
  const per = s.n === 2 ? 8 : deck.length / s.n;
  s.hands = Array.from({ length: s.n }, () => deck.splice(0, per));
  if (s.n === 2) { s.muestra = deck.pop(); s.deck = deck; } else { s.muestra = s.hands[s.n - 1][per - 1]; s.deck = []; }
  s.trump = s.muestra.s;
  if (s.n > 2) s.muestra = null;
  s.hands.forEach((h) => sortHand(h, s.trump));
  s.table = []; s.won = Array.from({ length: s.n }, () => []); s.cantes = Array(s.n).fill(0); s.sung = []; s.canSing = null; s.ultimas = null;
  s.phase = 'play'; s.timer = null;
  s.turn = s.leader = s.starter; s.starter = (s.starter + 1) % s.n;
}

export default {
  id: 'tute',
  name: 'Tute',
  icon: '👑',
  color: '#862e9c',
  cat: 'cartas',
  minPlayers: 2,
  maxPlayers: 4,
  teams: 'pairs4',
  hidden: true,
  moveSound: 'deal',
  blurb: 'Asiste, mata y canta las veinte o las cuarenta. ¡Y si juntas los cuatro reyes, tute y a casa!',
  options: [
    { id: 'rounds', label: '🔁 Partida', type: 'choice', def: 1, choices: [{ v: 1, label: '1 mano' }, { v: 3, label: '3 manos (se suman)' }] },
  ],
  rules: `<ol>
    <li>Baraja española. El palo de la carta que se enseña es el <b>triunfo</b> (el que manda).</li>
    <li>Orden de más a menos: <b>As, 3, Rey, Caballo, Sota, 7, 6, 5, 4, 2</b>. Puntos: As 11, Tres 10, Rey 4, Caballo 3, Sota 2.</li>
    <li><b>Hay que asistir</b> al palo que sale y <b>matar si puedes</b>. Si no tienes de ese palo, tienes que echar triunfo (y subir si puedes). (A 2 jugadores, mientras quede mazo se echa lo que se quiera y se roba tras cada baza.)</li>
    <li>Al ganar una baza puedes <b>cantar</b> si tienes el rey y el caballo del mismo palo: <b>las veinte</b>, o <b>las cuarenta</b> si son de triunfo.</li>
    <li>Si juntas los <b>4 reyes o los 4 caballos</b>, cantas <b>¡tute!</b> y ganas la mano al momento.</li>
    <li>La última baza vale 10 más. <b>Gana quien más puntos sume</b> (por parejas se suman).</li></ol>`,

  setup(n, opts = {}) {
    const o = opts.options || {};
    const s = { n, teams: opts.teams || null, rounds: o.rounds === 3 ? 3 : 1, round: 1, total: Array(n).fill(0), starter: 0, v: 0, log: [] };
    deal(s);
    s.log = [`Pintan ${SUIT_NAME_ES[s.trump]}`];
    return s;
  },
  turnOf: (s) => (s.over || s.phase !== 'play' ? null : s.turn),
  isOver: (s) => !!s.over,
  viewFor(s, seat) {
    return { ...s, hands: s.hands.map((h, k) => (k === seat || s.over || s.phase === 'end' ? h : h.map(() => ({})))), deck: s.deck.map(() => ({})) };
  },

  action(st, seat, a) {
    const s = clone(st);
    s.v++; s.fx = null;
    if (s.over) fail('La partida ha terminado');
    if (seat === 'sys') {
      if (a.type === 'next' && s.phase === 'end') { s.round++; deal(s); pushLog(s, `Mano ${s.round}: pintan ${SUIT_NAME_ES[s.trump]}`); s.fx = { id: s.v, type: 'round', text: `Mano ${s.round}: pintan ${SUIT_NAME_ES[s.trump]}`, emoji: '👑' }; return s; }
      if (a.type !== 'collect' || s.phase !== 'collect') fail('Temporizador caducado');
      const w = trickWinner(s.table, s.trump).seat;
      const got = s.table.reduce((x, t) => x + pts(t.c), 0);
      s.won[w].push(...s.table.map((t) => t.c));
      const cards = s.table;
      s.table = []; s.phase = 'play'; s.timer = null;
      if (s.n === 2) for (let k = 0; k < 2; k++) { const p = (w + k) % 2; if (s.deck.length) s.hands[p].push(s.deck.shift()); else if (s.muestra) { s.hands[p].push(s.muestra); s.muestra = null; } }
      s.hands.forEach((h) => sortHand(h, s.trump));
      s.turn = s.leader = w;
      s.canSing = w;
      pushLog(s, `{${w}} gana la baza (${got} puntos)`);
      s.fx = { id: s.v, type: 'collect', seat: w, pts: got, cards };
      if (s.hands.every((h) => !h.length)) { s.ultimas = w; return endHand(s, null); }
      return s;
    }
    if (s.phase !== 'play' || seat !== s.turn) fail('No es tu turno');
    if (a.type === 'sing') {
      const opts = singable(s, seat);
      const o = a.tute ? opts.find((x) => x.tute) : opts.find((x) => x.suit === a.suit);
      if (!o) fail('Ahora no puedes cantar eso');
      if (o.tute) { pushLog(s, `{${seat}} canta ¡TUTE!`); return endHand(s, seat); }
      s.cantes[seat] += o.v; s.sung.push(o.suit); s.canSing = null;
      pushLog(s, `{${seat}} canta las ${o.v === 40 ? 'cuarenta' : 'veinte'} en ${SUIT_NAME_ES[o.suit]}`);
      s.fx = { id: s.v, type: 'sing', seat, suit: o.suit, text: `¡{${seat}} canta las ${o.v === 40 ? 'cuarenta' : 'veinte'}!`, emoji: o.v === 40 ? '🎺' : '🎵' };
      return s;
    }
    if (a.type !== 'play') fail('Jugada no válida');
    const c = s.hands[seat][a.i];
    if (!c) fail('Esa carta no existe');
    if (!legal(s, seat).includes(a.i)) {
      const L = s.table[0].c.s;
      fail(s.hands[seat].some((x) => x.s === L) ? `Tienes que echar ${SUIT_NAME_ES[L]} y matar si puedes` : `No tienes ${SUIT_NAME_ES[L]}: tienes que echar triunfo`);
    }
    s.canSing = null;
    s.hands[seat].splice(a.i, 1);
    s.table.push({ seat, c });
    const fx = { id: s.v, type: 'play', seat, c };
    if (s.table.length === s.n) {
      s.phase = 'collect';
      s.timer = { id: `c${s.v}`, ms: 1700, action: { type: 'collect' } };
      fx.winner = trickWinner(s.table, s.trump).seat;
    } else s.turn = (seat + 1) % s.n;
    s.fx = fx;
    return s;
  },

  bot(s, seat) {
    if (s.phase !== 'play' || s.turn !== seat) return null;
    const sg = singable(s, seat);
    if (sg.length) { const t = sg.find((x) => x.tute) || sg.sort((a, b) => b.v - a.v)[0]; return t.tute ? { type: 'sing', tute: true } : { type: 'sing', suit: t.suit }; }
    const hand = s.hands[seat];
    const T = s.trump;
    const L = legal(s, seat);
    const keepSing = (i) => { const c = hand[i]; return (c.r === 12 || c.r === 11) && !s.sung.includes(c.s) && hand.some((x) => x.s === c.s && x.r === (c.r === 12 ? 11 : 12)); };
    const cheap = (idx) => idx.slice().sort((a, b) => keepSing(a) - keepSing(b) || pts(hand[a]) - pts(hand[b]) || (hand[a].s === T) - (hand[b].s === T) || power(hand[a]) - power(hand[b]))[0];
    if (!s.table.length) {
      // salir con un As o un 3 de palo no triunfo si lo tiene, si no con lo más flojo
      const strong = L.filter((i) => hand[i].s !== T && hand[i].r === 1);
      return { type: 'play', i: strong.length ? strong[0] : cheap(L) };
    }
    const cur = trickWinner(s.table, T);
    if (s.teams && sameTeam(s, cur.seat, seat)) {
      const give = L.filter((i) => hand[i].s !== T && !keepSing(i)).sort((a, b) => pts(hand[b]) - pts(hand[a]));
      return { type: 'play', i: give.length && s.table.length === s.n - 1 ? give[0] : cheap(L) };
    }
    const win = L.filter((i) => beats(hand[i], cur.c, T));
    if (win.length) return { type: 'play', i: win.sort((a, b) => power(hand[a]) - power(hand[b]) + ((hand[a].s === T) - (hand[b].s === T)) * 10)[0] };
    return { type: 'play', i: cheap(L) };
  },
  botDelay: () => 1200,

  demo() {
    const s = this.setup(2);
    s.muestra = { s: 'o', r: 6 }; s.trump = 'o';
    s.hands = [[{ s: 'c', r: 1 }, { s: 'c', r: 4 }, { s: 'e', r: 12 }, { s: 'e', r: 11 }, { s: 'o', r: 2 }, { s: 'b', r: 5 }, { s: 'b', r: 7 }, { s: 'o', r: 10 }],
      [{ s: 'c', r: 3 }, { s: 'c', r: 5 }, { s: 'b', r: 1 }, { s: 'b', r: 4 }, { s: 'e', r: 2 }, { s: 'o', r: 3 }, { s: 'e', r: 6 }, { s: 'o', r: 4 }]];
    s.hands.forEach((h) => sortHand(h, 'o'));
    s.turn = s.leader = 0;
    s.log = ['Pintan oros'];
    const f = (k, su, r) => s.hands[k].findIndex((c) => c.s === su && c.r === r);
    return { state: s, steps: [
      { say: 'La carta enseñada es el 6 de oros: los oros son triunfo.', wait: 2400 },
      { say: 'Ana sale con el As de copas.', seat: 0, a: { type: 'play', i: f(0, 'c', 1) } },
      { say: 'Leo echa el 3 de copas: no llega, el As es más alto. ¡21 puntos para Ana!', seat: 1, a: { type: 'play', i: f(1, 'c', 3) }, wait: 3000 },
      { say: 'Ana ha ganado la baza y tiene rey y caballo de espadas: ¡canta las veinte!', seat: 0, a: { type: 'sing', suit: 'e' }, wait: 3000 },
      { say: 'Cuando se acabe el mazo habrá que asistir al palo y matar si se puede. ¡Gana quien más puntos sume!', wait: 3000 },
    ] };
  },

  render(el, s, ctx) {
    const me = ctx.mySeat ?? 0;
    const myTurn = ctx.mySeat === s.turn && !s.over && s.phase === 'play';
    const rel = (k) => (k - me + s.n) % s.n;
    const posName = (k) => { const r = rel(k); if (s.n === 2) return r ? 'top' : 'bottom'; if (s.n === 3) return ['bottom', 'right', 'left'][r]; return ['bottom', 'right', 'top', 'left'][r]; };
    const opp = [...Array(s.n).keys()].filter((k) => k !== me).map((k) => `<div class="bropp pos-${posName(k)}">${s.hands[k].slice(0, 10).map((c) => (s.over || s.phase === 'end' ? cardES(c, { small: true }) : cardES(null, { small: true }))).join('')}</div>`).join('');
    const table = s.table.map((t) => `<div class="brslot pos-${posName(t.seat)}" data-tab="${t.seat}">${cardES(t.c, { cls: t.c.s === s.trump ? 'trumpglow' : '' })}</div>`).join('');
    const L = myTurn ? new Set(legal(s, me)) : new Set();
    const sg = myTurn ? singable(s, me) : [];
    const hand = (s.hands[me] || []).map((c, i) => `<button class="brcard ${L.has(i) ? 'can' : myTurn ? 'off' : ''}" data-i="${i}">${cardES(c, { cls: c.s === s.trump ? 'trumpglow' : '' })}</button>`).join('');
    const tp = [...Array(s.n).keys()].map((k) => teamPts(s, k));
    let status;
    if (s.over) status = s.tie ? '🤝 ¡Empate!' : `🏆 ¡Gana ${ctx.winnerName(s.winner)}!`;
    else if (s.phase === 'end') status = 'Fin de la mano…';
    else if (s.phase === 'collect') status = 'Recogiendo la baza…';
    else if (myTurn) status = s.table.length && L.size < s.hands[me].length ? '👉 ¡Te toca! Solo valen las cartas que brillan' : '👉 ¡Te toca! Echa una carta';
    else status = `Turno de <b>${esc(ctx.players[s.turn])}</b>`;
    el.innerHTML = `
      <div class="players">${chipsHTML(s, ctx, (i) => `${s.rounds > 1 ? `Σ${s.total[i] + (s.phase === 'end' || s.over ? 0 : tp[i])}` : `${tp[i]} pts`}${s.cantes[i] ? ` 🎵${s.cantes[i]}` : ''}`, s.over || s.phase !== 'play' ? null : s.turn)}</div>
      <div class="status">${status}</div>
      <div class="brtable n${s.n}">
        ${opp}
        <div class="brcenter">${table}</div>
        <div class="brdeck">${s.deck.length ? `<div class="deckstack">${cardES(null, { small: true })}<b>${s.deck.length}</b></div>` : ''}${s.muestra ? `<div class="muestra">${cardES(s.muestra, { small: true })}</div>` : `<div class="muestra empty">Triunfo:<br>${SUIT_NAME_ES[s.trump]}</div>`}</div>
      </div>
      <div class="trumpnote">Triunfo: <b>${SUIT_NAME_ES[s.trump]}</b>${s.sung.length ? ` · cantado: ${s.sung.map((x) => SUIT_NAME_ES[x]).join(', ')}` : ''}</div>
      ${sg.length ? `<div class="chbtns">${sg.map((o) => (o.tute ? '<button class="btn big c2 pulse" data-tute>👑 ¡TUTE!</button>' : `<button class="btn c3 pulse" data-sing="${o.suit}">🎵 Cantar las ${o.v === 40 ? 'cuarenta' : 'veinte'} (${SUIT_NAME_ES[o.suit]})</button>`)).join('')}</div>` : ''}
      <div class="brhand tuhand">${hand}</div>
      ${logHTML(s, ctx, 2)}`;
    el.querySelectorAll('.brcard.can').forEach((b) => b.onclick = () => ctx.send({ type: 'play', i: +b.dataset.i }));
    el.querySelectorAll('[data-sing]').forEach((b) => b.onclick = () => ctx.send({ type: 'sing', suit: b.dataset.sing }));
    const t = el.querySelector('[data-tute]'); if (t) t.onclick = () => ctx.send({ type: 'sing', tute: true });
  },

  async animate(f, el, ctx) {
    const { fx } = ctx;
    if (f.type === 'play') {
      ctx.sound('deal');
      const slot = el.querySelector(`[data-tab="${f.seat}"]`);
      const chip = el.querySelector(`[data-chip="${f.seat}"]`);
      if (slot && chip) { const a = fx.center(f.seat === ctx.mySeat ? el.querySelector('.brhand') : chip), b = fx.center(slot); slot.animate([{ transform: `translate(${a.x - b.x}px, ${a.y - b.y}px) scale(.6)` }, { transform: 'none' }], { duration: 380, easing: 'cubic-bezier(.2,.8,.3,1.2)' }); }
      if (f.winner != null) { await fx.wait(700); const w = el.querySelector(`[data-tab="${f.winner}"]`); if (w) { w.classList.add('trickwin'); const p = fx.center(w); fx.sparkle(p.x, p.y, PLAYER_COLORS[f.winner], 20, 1.3); ctx.sound('special'); } }
    }
    if (f.type === 'collect') {
      const chip = el.querySelector(`[data-chip="${f.seat}"]`), c = el.querySelector('.brcenter');
      if (chip && c) { const a = fx.center(c), b = fx.center(chip); f.cards.forEach((t, k) => setTimeout(() => fx.fly(cardES(t.c, { small: true }), { x: a.x + (k - 1) * 20, y: a.y }, b, { size: 44, arc: 80, duration: 550 }), k * 80)); await fx.wait(600); if (f.pts) { fx.floatText(b.x, b.y - 10, `+${f.pts}`, '#ffe066', 28); ctx.sound('coin'); } }
    }
    if (f.type === 'sing') { ctx.sound('special'); const chip = el.querySelector(`[data-chip="${f.seat}"]`); if (chip) { const p = fx.center(chip); fx.sparkle(p.x, p.y, '#ffd43b', 26, 1.4); } }
    if (f.type === 'win' || f.type === 'end') { await fx.wait(500); if (f.type === 'win') fx.fireworksShow(el.getBoundingClientRect(), 6); }
  },
};

function endHand(s, tuteBy) {
  s.phase = 'end'; s.canSing = null; s.timer = null;
  let hw;
  if (tuteBy != null) hw = tuteBy;
  else { hw = 0; for (let k = 1; k < s.n; k++) if (teamPts(s, k) > teamPts(s, hw)) hw = k; }
  const add = [...Array(s.n).keys()].map((k) => (tuteBy != null ? (sameTeam(s, k, tuteBy) ? 200 : 0) : teamPts(s, k)));
  add.forEach((x, k) => { s.total[k] += x; });
  const fxBase = s.fx || { id: s.v };
  s.fx = { ...fxBase, type: 'end', text: tuteBy != null ? `¡TUTE de {${tuteBy}}!` : `¡Mano para {${hw}} con ${teamPts(s, hw)}!`, emoji: tuteBy != null ? '👑' : '🎉', bannerDelay: 900 };
  if (s.round >= s.rounds) {
    s.over = true;
    let best = 0; for (let k = 1; k < s.n; k++) if (s.total[k] > s.total[best]) best = k;
    s.winner = best;
    s.tie = [...Array(s.n).keys()].some((k) => !sameTeam(s, k, best) && s.total[k] === s.total[best]);
    s.fx = { ...s.fx, type: 'win', text: tuteBy != null ? `¡TUTE! {${tuteBy}} gana` : s.tie ? '¡Empate!' : `¡{${best}} gana con ${s.total[best]} puntos!`, emoji: '🏆', bannerDelay: 1200 };
  } else s.timer = { id: `n${s.v}`, ms: 5000, action: { type: 'next' } };
  return s;
}
