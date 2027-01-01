import { clone, fail, pushLog, esc, PLAYER_COLORS } from '../util.js';
import { chipsHTML, logHTML } from './common.js';
import { deckES, cardES } from './cards.js';

// Siete y media: pide cartas para acercarte a 7 y medio sin pasarte. Las figuras valen medio punto.
// La primera carta va boca abajo (solo la ves tú). Gana la mano quien más se acerque.
export const val = (c) => (c.r >= 10 ? 0.5 : c.r);
export const sum = (h) => h.reduce((a, c) => a + val(c), 0);
const fmt = (x) => (x % 1 ? `${Math.floor(x) || ''}${Math.floor(x) ? ' y medio' : 'medio'}` : String(x));

function newHand(s) {
  s.deck = deckES();
  s.hands = Array.from({ length: s.n }, () => [s.deck.pop()]);
  s.state = Array(s.n).fill('play'); // play | stand | bust
  s.phase = 'play'; s.timer = null; s.result = null;
  s.turn = s.starter; s.starter = (s.starter + 1) % s.n;
  if (s.bank && s.turn === s.n - 1) s.timer = { id: `b0${s.v}`, ms: 1400, action: { type: 'bank' } };
}
function nextTurn(s, seat) {
  for (let k = 1; k <= s.n; k++) { const j = (seat + k) % s.n; if (s.state[j] === 'play') { s.turn = j; return; } }
  // todos han terminado: se resuelve la mano
  const score = s.hands.map((h, k) => (s.state[k] === 'bust' ? -1 : sum(h)));
  const best = Math.max(...score);
  let winners = best < 0 ? [] : score.map((x, k) => (x === best ? k : -1)).filter((k) => k >= 0);
  if (winners.length > 1) { const fewest = Math.min(...winners.map((k) => s.hands[k].length)); winners = winners.filter((k) => s.hands[k].length === fewest); }
  const gain = best === 7.5 ? 2 : 1;
  winners.forEach((k) => { s.pts[k] += gain; });
  s.result = { score, winners, gain };
  s.phase = 'end';
  pushLog(s, winners.length ? `${winners.map((k) => `{${k}}`).join(' y ')} gana${winners.length > 1 ? 'n' : ''} la mano con ${fmt(best)}` : 'Todos se pasan: nadie gana la mano');
  s.fx = { ...(s.fx || { id: s.v }), type: 'result', text: winners.length ? (best === 7.5 ? '¡Siete y media!' : `¡Mano para {${winners[0]}}!`) : '¡Todos se pasan!', emoji: best === 7.5 ? '🌟' : winners.length ? '🎉' : '💥', bannerDelay: 900 };
  const top = Math.max(...s.pts);
  const leaders = s.pts.map((x, k) => (x === top ? k : -1)).filter((k) => k >= 0);
  if (top >= s.target && leaders.length === 1) {
    s.over = true; s.winner = leaders[0];
    s.fx = { ...s.fx, type: 'win', text: `¡{${s.winner}} gana la partida!`, emoji: '🏆', bannerDelay: 1400 };
  } else s.timer = { id: `h${s.v}`, ms: 4600, action: { type: 'next' } };
}

export default {
  id: 'sieteymedia',
  name: 'Siete y media',
  icon: '7️⃣',
  color: '#1864ab',
  cat: 'cartas',
  minPlayers: 1,
  maxPlayers: 6,
  teams: null,
  hidden: true,
  moveSound: 'deal',
  blurb: 'Pide cartas y acércate a siete y medio sin pasarte. ¡Las figuras valen medio!',
  options: [
    { id: 'target', label: '🏆 Partida a', type: 'choice', def: 5, choices: [{ v: 3, label: '3 puntos' }, { v: 5, label: '5 puntos' }, { v: 8, label: '8 puntos' }] },
    { id: 'bank', label: '🤖 Contra la banca', type: 'choice', def: 'no', choices: [{ v: 'no', label: 'No, entre nosotros' }, { v: 'si', label: 'Sí, también juega la banca' }] },
  ],
  rules: `<ol>
    <li>Baraja española de 40 cartas. Las cartas del 1 al 7 valen su número y las <b>figuras</b> (sota, caballo y rey) <b>medio punto</b>.</li>
    <li>Cada uno recibe una carta <b>boca abajo</b> que solo ve él.</li>
    <li>En tu turno puedes <b>pedir carta</b> (boca arriba) las veces que quieras, o <b>plantarte</b>. Si pasas de 7 y medio, <b>te pasas</b> y pierdes la mano.</li>
    <li>Cuando todos han terminado se descubren las cartas: gana la mano <b>quien más se acerque a 7 y medio</b> (si empatan, quien tenga menos cartas). Sacar justo 7 y medio da <b>2 puntos</b>.</li>
    <li>Con la <b>banca</b>, el móvil juega también y se planta con 6 o más.</li>
    <li>Gana quien antes llegue a los puntos de la partida.</li></ol>`,

  setup(n, opts = {}) {
    const o = opts.options || {};
    const bank = o.bank === 'si' || n === 1;
    const N = n + (bank ? 1 : 0);
    const s = { n: N, humans: n, bank, target: [3, 5, 8].includes(+o.target) ? +o.target : 5, pts: Array(N).fill(0), starter: 0, v: 0, log: ['¡A por el siete y medio!'] };
    newHand(s);
    return s;
  },
  turnOf: (s) => (s.over || s.phase !== 'play' || (s.bank && s.turn === s.n - 1) ? null : s.turn),
  isOver: (s) => !!s.over,
  viewFor(s, seat) {
    if (s.phase !== 'play') return { ...s, deck: [] };
    return { ...s, deck: [], hands: s.hands.map((h, k) => (k === seat ? h : [{}, ...h.slice(1)])) };
  },

  action(st, seat, a) {
    const s = clone(st);
    s.v++; s.fx = null;
    if (s.over) fail('La partida ha terminado');
    if (seat === 'sys') {
      if (a.type === 'next' && s.phase === 'end') { newHand(s); s.fx = { id: s.v, type: 'deal', quiet: true }; return s; }
      if (a.type === 'bank' && s.phase === 'play' && s.bank && s.turn === s.n - 1) seat = s.n - 1;
      else fail('Temporizador caducado');
    }
    if (s.phase !== 'play' || seat !== s.turn) fail('No es tu turno');
    const bankTurn = s.bank && seat === s.n - 1;
    const doAct = bankTurn ? (sum(s.hands[seat]) < 6 ? 'hit' : 'stand') : a.type;
    if (doAct === 'hit') {
      const c = s.deck.pop();
      s.hands[seat].push(c);
      const t = sum(s.hands[seat]);
      s.fx = { id: s.v, type: 'hit', seat, c };
      if (t > 7.5) { s.state[seat] = 'bust'; pushLog(s, `{${seat}} se pasa (${fmt(t)})`); s.fx.text = bankTurn ? '¡La banca se pasa!' : '¡Te pasas!'; s.fx.emoji = '💥'; s.fx.bannerDelay = 500; nextTurn(s, seat); }
      else if (t === 7.5) { s.state[seat] = 'stand'; pushLog(s, `{${seat}} se planta`); s.fx.text = '¡Siete y media!'; s.fx.emoji = '🌟'; nextTurn(s, seat); }
      else if (bankTurn) s.timer = { id: `b${s.v}`, ms: 1100, action: { type: 'bank' } };
    } else if (doAct === 'stand') {
      s.state[seat] = 'stand';
      pushLog(s, `{${seat}} se planta con ${s.hands[seat].length} carta${s.hands[seat].length > 1 ? 's' : ''}`);
      s.fx = { id: s.v, type: 'stand', seat };
      nextTurn(s, seat);
    } else fail('Jugada no válida');
    if (s.phase === 'play' && s.bank && s.turn === s.n - 1 && !bankTurn) s.timer = { id: `b${s.v}`, ms: 1100, action: { type: 'bank' } };
    return s;
  },

  bot(s, seat) {
    if (s.phase !== 'play' || seat !== s.turn) return null;
    if (s.bank && seat === s.n - 1) return null; // la banca la mueve el temporizador
    const t = sum(s.hands[seat]);
    // plantarse antes o después según cómo vayan los que ya se plantaron
    const others = s.hands.map((h, k) => (k !== seat && s.state[k] === 'stand' ? sum(h.slice(1)) : 0));
    const need = Math.max(5, Math.min(6.5, Math.max(...others) + 0.5));
    return { type: t < need ? 'hit' : 'stand' };
  },
  botDelay: () => 1200,

  demo() {
    const s = this.setup(2, { options: { target: 3 } });
    s.hands = [[{ s: 'o', r: 4 }], [{ s: 'c', r: 12 }]];
    s.deck.push({ s: 'b', r: 7 }, { s: 'e', r: 2 }, { s: 'o', r: 11 }, { s: 'c', r: 3 });
    s.turn = 0;
    return { state: s, steps: [
      { say: 'Cada uno tiene una carta boca abajo. Ana tiene un 4.', wait: 2400 },
      { say: 'Ana pide carta: un 3. Ya suma 7…', seat: 0, a: { type: 'hit' } },
      { say: '¡Y se planta! Pedir otra sería arriesgado.', seat: 0, a: { type: 'stand' } },
      { say: 'Leo tiene un rey (medio punto). Pide: un caballo, otro medio. Lleva 1.', seat: 1, a: { type: 'hit' } },
      { say: 'Pide otra: un 2. Lleva 3…', seat: 1, a: { type: 'hit' } },
      { say: 'Se arriesga otra vez… ¡un 7! Se pasa: gana Ana.', seat: 1, a: { type: 'hit' }, wait: 3600 },
    ] };
  },

  render(el, s, ctx) {
    const me = ctx.mySeat;
    const myTurn = !s.over && s.phase === 'play' && me === s.turn;
    const name = (k) => (s.bank && k === s.n - 1 ? '🏦 Banca' : esc(ctx.players[k] ?? 'Banca'));
    const seats = [...Array(s.n).keys()].map((k) => {
      const h = s.hands[k];
      const reveal = s.phase !== 'play' || k === me;
      const t = reveal ? sum(h) : sum(h.slice(1));
      const st2 = s.state[k];
      const won = s.result && s.result.winners.includes(k);
      return `<div class="smseat ${k === s.turn && s.phase === 'play' ? 'turn' : ''} ${won ? 'won' : ''} ${st2}" style="--pc:${PLAYER_COLORS[k % 6]}" data-sm="${k}">
        <div class="smname">${s.bank && k === s.n - 1 ? '🏦' : ctx.avatar(k)} ${name(k)} <i>⭐${s.pts[k]}</i></div>
        <div class="smcards">${h.map((c, j) => (j === 0 && !reveal ? cardES(null, { small: true }) : cardES(c, { small: true }))).join('')}</div>
        <div class="smtot">${st2 === 'bust' ? '💥 ¡Se pasa!' : `${reveal ? '' : '? + '}${fmt(t)}`}${st2 === 'stand' ? ' ✋' : ''}</div></div>`;
    }).join('');
    const mine = me != null ? sum(s.hands[me]) : 0;
    let status;
    if (s.over) status = `🏆 ¡Gana ${s.bank && s.winner === s.n - 1 ? 'la banca' : ctx.winnerName(s.winner)}!`;
    else if (s.phase === 'end') status = s.result.winners.length ? `🎉 Mano para ${s.result.winners.map(name).join(' y ')}` : '💥 ¡Todos se pasan!';
    else if (myTurn) status = `👉 ¡Te toca! Llevas <b>${fmt(mine)}</b>`;
    else status = `Turno de <b>${name(s.turn)}</b>`;
    el.innerHTML = `
      <div class="status">${status}</div>
      <div class="smtable">${seats}</div>
      ${myTurn ? `<div class="smbtns"><button class="btn big c1" data-hit>🃏 Pedir carta</button><button class="btn big c3" data-stand>✋ Me planto</button></div>` : ''}
      <p class="hint light center">Partida a ${s.target} puntos · figuras = medio punto</p>
      ${logHTML(s, ctx, 2)}`;
    const on = (q, f) => { const b = el.querySelector(q); if (b) b.onclick = f; };
    on('[data-hit]', () => ctx.send({ type: 'hit' }));
    on('[data-stand]', () => ctx.send({ type: 'stand' }));
  },

  async animate(f, el, ctx) {
    const { fx } = ctx;
    if (f.type === 'hit') {
      ctx.sound('deal');
      const seat = el.querySelector(`[data-sm="${f.seat}"] .smcards`);
      const last = seat && seat.lastElementChild;
      if (last) last.animate([{ transform: 'translateY(-60px) rotateY(180deg)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 450, easing: 'ease-out' });
      if (f.text) { await fx.wait(300); ctx.sound(f.emoji === '💥' ? 'bad' : 'special'); if (f.emoji === '💥' && seat) fx.shake(seat); }
    }
    if (f.type === 'stand') ctx.sound('knock');
    if (f.type === 'result' || f.type === 'win') {
      ctx.sound('flip');
      el.querySelectorAll('.smseat.won').forEach((x) => { const p = fx.center(x); fx.sparkle(p.x, p.y, '#ffd43b', 18, 1.3); });
      if (f.type === 'win') { await fx.wait(800); fx.fireworksShow(el.getBoundingClientRect(), 5); }
    }
  },
};
