import { clone, fail, pushLog, esc, PLAYER_COLORS, shuffle } from '../util.js';
import { chipsHTML, logHTML } from './common.js';
import { deckES, cardES, nameES, SUITS_ES, RANKS_ES } from './cards.js';

// Chinchón: roba (del mazo o de la pila), descarta, y forma grupos (mismo número) y escaleras (mismo palo seguidas).
// Cierras cuando lo que te queda suelto suma 3 o menos. Las cartas sueltas suman puntos: gana quien menos tenga.
const IX = (r) => RANKS_ES.indexOf(r);
const pv = (c) => c.r; // sota 10, caballo 11, rey 12
const key = (c) => `${c.s}${c.r}`;
const sortHand = (h) => h.sort((a, b) => SUITS_ES.indexOf(a.s) - SUITS_ES.indexOf(b.s) || IX(a.r) - IX(b.r));

/** Mejor combinación de la mano: {dead, melds:[[idx...]], free:[idx]} */
export function best(hand) {
  const n = hand.length;
  const cands = [];
  // grupos
  const byR = {};
  hand.forEach((c, i) => (byR[c.r] = byR[c.r] || []).push(i));
  for (const r in byR) {
    const g = byR[r];
    if (g.length >= 3) {
      if (g.length === 4) { cands.push(g.slice()); for (let k = 0; k < 4; k++) cands.push(g.filter((_, j) => j !== k)); }
      else cands.push(g.slice());
    }
  }
  // escaleras
  for (const su of SUITS_ES) {
    const idx = hand.map((c, i) => (c.s === su ? i : -1)).filter((i) => i >= 0).sort((a, b) => IX(hand[a].r) - IX(hand[b].r));
    for (let a = 0; a < idx.length; a++) {
      let run = [idx[a]];
      for (let b = a + 1; b < idx.length; b++) {
        if (IX(hand[idx[b]].r) !== IX(hand[run[run.length - 1]].r) + 1) break;
        run = [...run, idx[b]];
        if (run.length >= 3) cands.push(run.slice());
      }
    }
  }
  let bestRes = { dead: hand.reduce((x, c) => x + pv(c), 0), melds: [] };
  const rec = (start, used, melds) => {
    const dead = hand.reduce((x, c, i) => (used & (1 << i) ? x : x + pv(c)), 0);
    if (dead < bestRes.dead) bestRes = { dead, melds: melds.slice() };
    for (let k = start; k < cands.length; k++) {
      const m = cands[k];
      let mask = 0, ok = true;
      for (const i of m) { if (used & (1 << i)) { ok = false; break; } mask |= 1 << i; }
      if (!ok) continue;
      melds.push(m); rec(k + 1, used | mask, melds); melds.pop();
    }
  };
  rec(0, 0, []);
  const inM = new Set(bestRes.melds.flat());
  bestRes.free = [...Array(n).keys()].filter((i) => !inM.has(i));
  return bestRes;
}
const isChinchon = (hand) => hand.length === 7 && best(hand).melds.some((m) => m.length === 7 && m.every((i) => hand[i].s === hand[m[0]].s));
// valor de una mano para el bot: puntos sueltos, pero las cartas sueltas con "pareja" (mismo número o vecina del palo) pesan menos
function evalHand(h) {
  const b = best(h);
  let v = b.dead;
  const free = b.free.map((i) => h[i]);
  free.forEach((c) => { if (free.some((o) => o !== c && (o.r === c.r || (o.s === c.s && Math.abs(IX(o.r) - IX(c.r)) <= 2)))) v -= pv(c) * 0.45; });
  return { v, dead: b.dead };
}
// mejor descarte: el que deja menos puntos sueltos
function bestDiscard(hand) {
  let bi = 0, bv = 1e9, bd = 1e9;
  hand.forEach((c, i) => { const e = evalHand(hand.filter((_, j) => j !== i)); if (e.v < bv) { bv = e.v; bi = i; bd = e.dead; } });
  return { i: bi, dead: bd, v: bv };
}

function deal(s) {
  s.deck = deckES();
  s.hands = Array.from({ length: s.n }, () => sortHand(s.deck.splice(0, 7)));
  s.pile = [s.deck.pop()];
  s.phase = 'draw'; s.timer = null; s.result = null; s.drew = null; s.draws = 0;
  s.turn = s.starter; s.starter = (s.starter + 1) % s.n;
  while (s.out[s.turn]) s.turn = (s.turn + 1) % s.n;
}
const nextAlive = (s, k) => { let j = k; do { j = (j + 1) % s.n; } while (s.out[j] && j !== k); return j; };

export default {
  id: 'chinchon',
  name: 'Chinchón',
  icon: '🀄',
  color: '#2b8a3e',
  cat: 'cartas',
  minPlayers: 2,
  maxPlayers: 5,
  teams: null,
  hidden: true,
  moveSound: 'deal',
  blurb: 'Forma grupos y escaleras con tus 7 cartas y cierra antes que nadie. ¡Con una escalera de 7 ganas de golpe!',
  options: [
    { id: 'limit', label: '💀 Te eliminan al llegar a', type: 'choice', def: 50, choices: [{ v: 30, label: '30 (corta)' }, { v: 50, label: '50' }, { v: 100, label: '100 (larga)' }] },
  ],
  rules: `<ol>
    <li>Baraja española de 40 cartas. Cada uno tiene <b>7 cartas</b>.</li>
    <li>En tu turno <b>robas una</b> (del mazo o la de arriba de la pila) y <b>tiras una</b> a la pila.</li>
    <li>Hay que combinar: <b>grupos</b> de 3 o 4 cartas del mismo número, o <b>escaleras</b> de 3 o más del mismo palo seguidas (el 7 va seguido de la sota).</li>
    <li>Cuando al tirar tus cartas sueltas sumen <b>3 o menos</b>, puedes <b>cerrar</b>. Entonces todos enseñan y suman lo que les queda suelto (sota 10, caballo 11, rey 12).</li>
    <li>Si cierras sin nada suelto, te <b>restas 10</b>. ¡Si consigues una escalera de 7 cartas del mismo palo (<b>chinchón</b>) ganas la partida al momento!</li>
    <li>Quien llega al límite de puntos queda eliminado. <b>Gana el último que queda</b>.</li></ol>`,

  setup(n, opts = {}) {
    const o = opts.options || {};
    const s = { n, limit: [30, 50, 100].includes(+o.limit) ? +o.limit : 50, pts: Array(n).fill(0), out: Array(n).fill(false), starter: 0, round: 1, v: 0, log: ['¡A por el chinchón!'] };
    deal(s);
    return s;
  },
  turnOf: (s) => (s.over || s.phase === 'end' ? null : s.turn),
  isOver: (s) => !!s.over,
  viewFor(s, seat) {
    if (s.phase === 'end' || s.over) return { ...s, deck: s.deck.map(() => ({})) };
    return { ...s, deck: s.deck.map(() => ({})), hands: s.hands.map((h, k) => (k === seat ? h : h.map(() => ({})))) };
  },

  action(st, seat, a) {
    const s = clone(st);
    s.v++; s.fx = null;
    if (s.over) fail('La partida ha terminado');
    if (seat === 'sys') {
      if (a.type !== 'next' || s.phase !== 'end') fail('Temporizador caducado');
      s.round++; deal(s);
      s.fx = { id: s.v, type: 'round', text: `Mano ${s.round}`, emoji: '🃏' };
      return s;
    }
    if (seat !== s.turn || s.phase === 'end') fail('No es tu turno');
    const hand = s.hands[seat];
    if (a.type === 'sort') { sortHand(hand); return s; }
    if (s.phase === 'draw') {
      if (a.type !== 'draw') fail('Primero roba una carta');
      let c;
      if (a.from === 'pile') { if (!s.pile.length) fail('La pila está vacía'); c = s.pile.pop(); pushLog(s, `{${seat}} coge el ${nameES(c)} de la pila`); }
      else {
        if (!s.deck.length) {
          if (s.pile.length < 2) return voidRound(s, seat);
          const top = s.pile.pop(); s.deck = shuffle(s.pile); s.pile = [top];
        }
        c = s.deck.pop(); pushLog(s, `{${seat}} roba del mazo`);
      }
      hand.push(c); s.drew = key(c);
      s.draws = (s.draws || 0) + 1;
      s.phase = 'discard';
      s.fx = { id: s.v, type: 'draw', seat, from: a.from === 'pile' ? 'pile' : 'deck', quiet: true };
      return s;
    }
    if (a.type !== 'discard' && a.type !== 'close') fail('Tira una carta');
    const c = hand[a.i];
    if (!c) fail('Elige la carta que tiras');
    const rest = hand.filter((_, j) => j !== a.i);
    if (a.type === 'close') {
      const b = best(rest);
      if (b.dead > 3) fail(`Aún te quedan ${b.dead} puntos sueltos: necesitas 3 o menos para cerrar`);
    }
    hand.splice(a.i, 1); s.pile.push(c); s.drew = null;
    s.fx = { id: s.v, type: 'discard', seat, c };
    if (a.type !== 'close') {
      if (s.draws >= 14 * s.n) return voidRound(s, seat);
      s.turn = nextAlive(s, seat); s.phase = 'draw'; return s;
    }
    // cierre
    const res = s.hands.map((h, k) => (s.out[k] ? null : { ...best(h), hand: h.slice() }));
    if (isChinchon(hand)) {
      s.over = true; s.winner = seat; s.phase = 'end'; s.result = { closer: seat, res, chinchon: true };
      pushLog(s, `{${seat}} hace ¡CHINCHÓN!`);
      s.fx = { ...s.fx, type: 'win', text: `¡CHINCHÓN de {${seat}}!`, emoji: '🀄', bannerDelay: 600 };
      return s;
    }
    return settle(s, seat, res, false);
  },

  bot(s, seat) {
    if (s.phase === 'end') return null;
    const hand = s.hands[seat];
    if (s.phase === 'draw') {
      const top = s.pile[s.pile.length - 1];
      if (top) {
        const now = evalHand(hand).v;
        const withTop = bestDiscard([...hand, top]);
        if (withTop.v < now - 2 && withTop.i !== hand.length) return { type: 'draw', from: 'pile' };
      }
      return { type: 'draw', from: 'deck' };
    }
    const d = bestDiscard(hand);
    let rest = hand.filter((_, j) => j !== d.i);
    // si con otro descarte puede cerrar, ciérralo
    if (d.dead > 3) {
      for (let i = 0; i < hand.length; i++) { const r = hand.filter((_, j) => j !== i); if (best(r).dead <= 3) return { type: 'close', i }; }
    }
    if (d.dead <= 3 && (d.dead === 0 || isChinchon(rest) || Math.random() < 0.85)) return { type: 'close', i: d.i };
    return { type: 'discard', i: d.i };
  },
  botDelay: () => 1300,

  demo() {
    const s = this.setup(2);
    s.hands = [
      sortHand([{ s: 'o', r: 3 }, { s: 'o', r: 4 }, { s: 'o', r: 5 }, { s: 'c', r: 7 }, { s: 'e', r: 7 }, { s: 'b', r: 12 }, { s: 'c', r: 1 }]),
      sortHand([{ s: 'c', r: 2 }, { s: 'c', r: 3 }, { s: 'e', r: 10 }, { s: 'e', r: 11 }, { s: 'b', r: 4 }, { s: 'b', r: 6 }, { s: 'o', r: 12 }]),
    ];
    s.pile = [{ s: 'b', r: 7 }];
    s.deck.push({ s: 'e', r: 1 }, { s: 'c', r: 4 });
    s.turn = 0;
    const hi = (c) => s.hands[0].findIndex((x) => x.s === c.s && x.r === c.r);
    return { state: s, steps: [
      { say: 'Ana tiene una escalera de oros (3-4-5) y dos sietes.', wait: 2600 },
      { say: 'En la pila hay un 7 de bastos: ¡le sirve para un grupo de sietes! Lo coge.', seat: 0, a: { type: 'draw', from: 'pile' } },
      { say: 'Ahora tira el rey de bastos, que suma mucho (12).', seat: 0, a: { type: 'discard', i: hi({ s: 'b', r: 12 }) } },
      { say: 'Leo roba del mazo…', seat: 1, a: { type: 'draw', from: 'deck' } },
      { say: '…y tira el rey de oros.', seat: 1, a: { type: 'discard', i: 0 } },
      { say: 'Ana roba el as de espadas: ¡ya solo tiene dos ases sueltos (2 puntos)!', seat: 0, a: { type: 'draw', from: 'deck' } },
      { say: 'Tira el as de copas y cierra con 1 punto suelto. Los demás suman lo que tengan suelto.', seat: 0, a: { type: 'close', i: 3 }, wait: 4500 },
    ] };
  },

  render(el, s, ctx) {
    const me = ctx.mySeat;
    const myTurn = !s.over && s.phase !== 'end' && me === s.turn;
    const hand = me != null ? s.hands[me] : [];
    const ui = ctx.ui;
    if (!myTurn || s.phase !== 'discard') ui.chSel = null;
    const b = hand.length && hand[0].s ? best(hand) : null;
    const meldOf = {};
    if (b) b.melds.forEach((m, k) => m.forEach((i) => (meldOf[i] = k + 1)));
    let closeInfo = null;
    if (myTurn && s.phase === 'discard' && ui.chSel != null && hand[ui.chSel]) {
      const d = best(hand.filter((_, j) => j !== ui.chSel)).dead;
      closeInfo = d;
    }
    const handHTML = hand.map((c, i) => `<button class="lcard chc ${meldOf[i] ? `m m${meldOf[i]}` : ''} ${ui.chSel === i ? 'sel' : ''} ${s.drew === key(c) ? 'new' : ''} ${myTurn && s.phase === 'discard' ? 'can' : ''}" data-i="${i}">${cardES(c)}</button>`).join('');
    const top = s.pile[s.pile.length - 1];
    let status;
    if (s.over) status = `🏆 ¡Gana ${ctx.winnerName(s.winner)}!`;
    else if (s.phase === 'end') status = s.result.closer == null ? '🫙 Se acabó el mazo' : `✋ ${esc(ctx.players[s.result.closer])} ha cerrado`;
    else if (myTurn) status = s.phase === 'draw' ? '👉 ¡Te toca! Roba del mazo o de la pila' : '👉 Toca la carta que quieres tirar';
    else status = `Turno de <b>${esc(ctx.players[s.turn])}</b>`;
    let result = '';
    if (s.result && (s.phase === 'end' || s.over)) {
      result = `<div class="chres">${s.result.res.map((r, k) => (r ? `<div class="chrow ${k === s.result.closer ? 'closer' : ''}"><b>${ctx.avatar(k)} ${esc(ctx.players[k])}</b><div class="chcards">${r.hand.map((c, i) => cardES(c, { small: true, cls: r.free.includes(i) ? 'loose' : '' })).join('')}</div><i>${s.result.chinchon ? (k === s.result.closer ? '🀄' : '') : (s.result.add[k] > 0 ? '+' : '') + s.result.add[k]}</i></div>` : '')).join('')}</div>`;
    }
    el.innerHTML = `
      <div class="players">${chipsHTML(s, ctx, (i) => (s.out[i] ? '💀 fuera' : `${s.pts[i]}/${s.limit}`), s.phase === 'end' || s.over ? null : s.turn)}</div>
      <div class="status">${status}</div>
      ${result || `<div class="chtable">
        <button class="chdeck ${myTurn && s.phase === 'draw' ? 'can' : ''}" data-from="deck">${cardES(null)}<b>${s.deck.length}</b><span>Mazo</span></button>
        <button class="chpile ${myTurn && s.phase === 'draw' && top ? 'can' : ''}" data-from="pile">${top ? cardES(top) : '<div class="naipe slot"></div>'}<span>Pila</span></button>
      </div>`}
      ${b && !s.over && s.phase !== 'end' ? `<div class="chinfo">Sueltas: <b>${b.dead}</b> puntos${b.melds.length ? ` · ${b.melds.length} combinación${b.melds.length > 1 ? 'es' : ''} ✨` : ''}</div>` : ''}
      ${myTurn && s.phase === 'discard' ? `<div class="chbtns">${ui.chSel == null ? '<span class="hint light">Elige una carta para tirarla</span>' : `<button class="btn big c1" data-disc>🗑️ Tirar</button>${closeInfo <= 3 ? `<button class="btn big c2 pulse" data-close>✋ Tirar y cerrar${closeInfo === 0 ? ' (−10)' : ''}</button>` : ''}`}</div>` : ''}
      <div class="lhand chhand">${handHTML}</div>
      ${logHTML(s, ctx, 2)}`;
    el.querySelectorAll('[data-from]').forEach((x) => { if (x.classList.contains('can')) x.onclick = () => ctx.send({ type: 'draw', from: x.dataset.from }); });
    el.querySelectorAll('.chc.can').forEach((x) => x.onclick = () => { const i = +x.dataset.i; ui.chSel = ui.chSel === i ? null : i; ctx.rerender(); });
    const on = (q, f) => { const x = el.querySelector(q); if (x) x.onclick = f; };
    on('[data-disc]', () => { const i = ui.chSel; ui.chSel = null; ctx.send({ type: 'discard', i }); });
    on('[data-close]', () => { const i = ui.chSel; ui.chSel = null; ctx.send({ type: 'close', i }); });
  },

  async animate(f, el, ctx) {
    const { fx } = ctx;
    if (f.type === 'draw') {
      ctx.sound('deal');
      const src = el.querySelector(f.from === 'pile' ? '.chpile' : '.chdeck');
      const dst = f.seat === ctx.mySeat ? el.querySelector('.chc.new') : el.querySelector(`[data-chip="${f.seat}"]`);
      if (src && dst) fx.fly(cardES(null, { small: true }), fx.center(src), fx.center(dst), { size: 44, arc: 60, duration: 450 });
    }
    if (f.type === 'discard' || f.type === 'close' || f.type === 'win') {
      ctx.sound('deal');
      const p = el.querySelector('.chpile .naipe');
      if (p) p.animate([{ transform: 'translateY(40px) rotate(20deg) scale(.7)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 350 });
      if (f.type !== 'discard') {
        ctx.sound('special');
        el.querySelectorAll('.chrow.closer').forEach((x) => { const q = fx.center(x); fx.sparkle(q.x, q.y, '#ffd43b', 20, 1.3); });
        if (f.type === 'win') { await fx.wait(700); fx.fireworksShow(el.getBoundingClientRect(), 5); }
      }
    }
  },
};

function settle(s, seat, res, isVoid) {
  const add = res.map((r, k) => (r ? (!isVoid && k === seat && r.dead === 0 ? -10 : r.dead) : 0));
  add.forEach((x, k) => { if (!s.out[k]) s.pts[k] += x; });
  if (isVoid) pushLog(s, 'Se acaba el mazo: todos suman sus puntos sueltos');
  else pushLog(s, `{${seat}} cierra${add[seat] === -10 ? ' sin nada suelto (−10)' : ''}`);
  const newOut = [];
  s.pts.forEach((p, k) => { if (!s.out[k] && p >= s.limit) { s.out[k] = true; newOut.push(k); pushLog(s, `{${k}} queda eliminado con ${p}`); } });
  s.result = { closer: isVoid ? null : seat, res, add, newOut };
  s.phase = 'end';
  const alive = s.out.map((o, k) => (o ? -1 : k)).filter((k) => k >= 0);
  s.fx = { ...(s.fx || { id: s.v }), type: 'close', text: isVoid ? '¡Se acabó el mazo!' : add[seat] === -10 ? `¡{${seat}} cierra limpio! −10` : `¡{${seat}} cierra!`, emoji: isVoid ? '🫙' : '✋', bannerDelay: 500 };
  if (alive.length <= 1) {
    s.over = true;
    s.winner = alive.length ? alive[0] : s.pts.indexOf(Math.min(...s.pts));
    s.fx = { ...s.fx, type: 'win', text: `¡{${s.winner}} gana el chinchón!`, emoji: '🏆', bannerDelay: 1200 };
  } else s.timer = { id: `r${s.v}`, ms: 6500, action: { type: 'next' } };
  return s;
}
function voidRound(s, seat) {
  const res = s.hands.map((h, k) => (s.out[k] ? null : { ...best(h), hand: h.slice() }));
  return settle(s, seat, res, true);
}
