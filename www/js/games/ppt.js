import { clone, fail, pushLog, esc, PLAYER_COLORS } from '../util.js';
import { chipsHTML, logHTML } from './common.js';

// Piedra, papel o tijera (y la versión con lagarto y Spock). Todos eligen a la vez en secreto;
// cada jugada gana un punto por cada rival al que vence.
const MOVES = {
  clasico: [{ id: 'piedra', e: '✊', n: 'Piedra' }, { id: 'papel', e: '✋', n: 'Papel' }, { id: 'tijera', e: '✌️', n: 'Tijera' }],
  spock: [{ id: 'piedra', e: '✊', n: 'Piedra' }, { id: 'papel', e: '✋', n: 'Papel' }, { id: 'tijera', e: '✌️', n: 'Tijera' }, { id: 'lagarto', e: '🦎', n: 'Lagarto' }, { id: 'spock', e: '🖖', n: 'Spock' }],
};
const BEATS = {
  piedra: { tijera: 'aplasta', lagarto: 'aplasta' }, papel: { piedra: 'envuelve', spock: 'desautoriza' },
  tijera: { papel: 'corta', lagarto: 'decapita' }, lagarto: { papel: 'se come', spock: 'envenena' }, spock: { tijera: 'rompe', piedra: 'vaporiza' },
};
const beats = (a, b) => !!(BEATS[a] && BEATS[a][b]);

export default {
  id: 'ppt',
  name: 'Piedra, papel o tijera',
  icon: '✊',
  color: '#e64980',
  cat: 'fiesta',
  minPlayers: 2,
  maxPlayers: 6,
  teams: null,
  hidden: true,
  blurb: '¡Todos a la vez! Elige en secreto y gana puntos por cada rival al que vences.',
  options: [
    { id: 'mode', label: '🖐️ Versión', type: 'choice', def: 'clasico', choices: [{ v: 'clasico', label: '✊ ✋ ✌️ Clásica' }, { v: 'spock', label: '🦎 🖖 Con lagarto y Spock' }] },
    { id: 'target', label: '🏆 Gana quien llegue a', type: 'choice', def: 5, choices: [{ v: 3, label: '3 puntos' }, { v: 5, label: '5 puntos' }, { v: 10, label: '10 puntos' }] },
  ],
  rules: `<ol>
    <li>En cada ronda <b>todos eligen a la vez</b> y en secreto. Cuando todos han elegido, se descubre.</li>
    <li><b>Piedra</b> aplasta tijera, <b>tijera</b> corta papel y <b>papel</b> envuelve piedra.</li>
    <li>Con <b>lagarto y Spock</b>: el lagarto envenena a Spock y se come el papel; Spock rompe la tijera y vaporiza la piedra; la piedra aplasta al lagarto y la tijera lo decapita; el papel desautoriza a Spock.</li>
    <li>Cada jugada gana <b>1 punto por cada rival al que vence</b>.</li>
    <li>Gana el primero que llegue a los puntos elegidos (si empatan, se sigue jugando).</li></ol>`,

  setup(n, opts = {}) {
    const o = opts.options || {};
    return { n, mode: o.mode === 'spock' ? 'spock' : 'clasico', target: [3, 5, 10].includes(+o.target) ? +o.target : 5, pick: Array(n).fill(null), score: Array(n).fill(0), phase: 'pick', round: 1, last: null, v: 0, log: ['¡Preparados!'] };
  },
  turnOf: () => null,
  actors: (s) => (s.over || s.phase !== 'pick' ? [] : s.pick.map((p, k) => (p ? -1 : k)).filter((k) => k >= 0)),
  isOver: (s) => !!s.over,
  viewFor(s, seat) {
    if (s.phase !== 'pick') return s;
    return { ...s, pick: s.pick.map((p, k) => (k === seat ? p : p ? '?' : null)) };
  },

  action(st, seat, a) {
    const s = clone(st);
    s.v++; s.fx = null;
    if (s.over) fail('La partida ha terminado');
    if (seat === 'sys') {
      if (a.type !== 'next' || s.phase !== 'reveal') fail('Temporizador caducado');
      s.phase = 'pick'; s.pick = Array(s.n).fill(null); s.round++; s.timer = null;
      s.fx = { id: s.v, type: 'round', quiet: true };
      return s;
    }
    if (s.phase !== 'pick') fail('Espera a la siguiente ronda');
    if (a.type !== 'pick' || !MOVES[s.mode].some((m) => m.id === a.m)) fail('Elige una jugada');
    if (s.pick[seat]) fail('Ya has elegido');
    s.pick[seat] = a.m;
    s.fx = { id: s.v, type: 'picked', seat, quiet: true };
    if (s.pick.every(Boolean)) {
      const gain = s.pick.map((m, k) => s.pick.filter((o, j) => j !== k && beats(m, o)).length);
      gain.forEach((g, k) => { s.score[k] += g; });
      s.last = { pick: s.pick.slice(), gain };
      s.phase = 'reveal';
      const best = Math.max(...gain);
      const top = gain.map((g, k) => (g === best && best > 0 ? k : -1)).filter((k) => k >= 0);
      pushLog(s, best ? `${top.map((k) => `{${k}}`).join(' y ')} gana${top.length > 1 ? 'n' : ''} la ronda ${s.round}` : `Ronda ${s.round}: ¡empate!`);
      s.fx = { id: s.v, type: 'reveal', gain, text: best ? (top.length === 1 ? `¡Ronda para {${top[0]}}!` : '¡Varios ganan!') : '¡Empate!', emoji: best ? '🎉' : '🤝', bannerDelay: 1300 };
      const max = Math.max(...s.score);
      const leaders = s.score.map((x, k) => (x === max ? k : -1)).filter((k) => k >= 0);
      if (max >= s.target && leaders.length === 1) {
        s.over = true; s.winner = leaders[0];
        s.fx = { ...s.fx, type: 'win', text: `¡{${s.winner}} gana con ${max} puntos!`, emoji: '🏆', bannerDelay: 1600 };
      } else s.timer = { id: `n${s.v}`, ms: 3400, action: { type: 'next' } };
    }
    return s;
  },

  bot(s, seat) {
    if (s.phase !== 'pick' || s.pick[seat]) return null;
    const ms = MOVES[s.mode];
    // a veces intenta ganar a lo que sacó la ronda anterior el que va primero
    if (s.last && Math.random() < 0.35) {
      const lead = s.score.indexOf(Math.max(...s.score.filter((_, k) => k !== seat)));
      const prev = s.last.pick[lead];
      const counter = ms.filter((m) => beats(m.id, prev));
      if (counter.length) return { type: 'pick', m: counter[Math.floor(Math.random() * counter.length)].id };
    }
    return { type: 'pick', m: ms[Math.floor(Math.random() * ms.length)].id };
  },
  botDelay: () => 900 + Math.random() * 1400,

  demo() {
    const s = this.setup(3, { options: { target: 3 } });
    return { state: s, steps: [
      { say: 'Todos eligen a la vez y en secreto.', wait: 2200 },
      { say: 'Ana elige…', seat: 0, a: { type: 'pick', m: 'piedra' }, wait: 900 },
      { say: 'Leo elige…', seat: 1, a: { type: 'pick', m: 'tijera' }, wait: 900 },
      { say: 'Marta elige… ¡y se descubren! Piedra aplasta tijera: Ana gana a Leo. Marta también sacó tijera.', seat: 2, a: { type: 'pick', m: 'tijera' }, wait: 4200 },
      { say: 'Ana gana 2 puntos (uno por cada rival vencido).', wait: 2600 },
    ] };
  },

  render(el, s, ctx) {
    const me = ctx.mySeat;
    const ms = MOVES[s.mode];
    const icon = (id) => (ms.find((m) => m.id === id) || {}).e || '❔';
    const mine = me != null ? s.pick[me] : null;
    const canPick = s.phase === 'pick' && !s.over && me != null && !mine;
    const hands = [...Array(s.n).keys()].map((k) => {
      const p = s.phase === 'reveal' || s.over ? (s.last ? s.last.pick[k] : s.pick[k]) : null;
      const shown = p ? icon(p) : s.pick[k] ? (k === me ? icon(s.pick[k]) : '✅') : '🤔';
      const g = (s.phase === 'reveal' || s.over) && s.last ? s.last.gain[k] : null;
      return `<div class="ppth ${p ? 'shown' : ''}" style="--pc:${PLAYER_COLORS[k]}" data-ph="${k}"><span class="pptavatar">${ctx.avatar(k)}</span><span class="pptbig">${shown}</span><b>${esc(ctx.players[k])}</b>${g != null ? `<i class="${g ? 'pos' : ''}">+${g}</i>` : ''}</div>`;
    }).join('');
    let status;
    if (s.over) status = `🏆 ¡Gana ${ctx.winnerName(s.winner)}!`;
    else if (s.phase === 'reveal') status = `Ronda ${s.round}: ¡resultado!`;
    else if (canPick) status = '👉 ¡Elige tu jugada!';
    else if (mine) status = 'Esperando a los demás… 🤫';
    else status = 'Eligiendo…';
    el.innerHTML = `
      <div class="players">${chipsHTML(s, ctx, (i) => `⭐${s.score[i]}/${s.target}`, null)}</div>
      <div class="status">${status}</div>
      <div class="ppthands n${s.n}">${hands}</div>
      <div class="pptpick ${s.mode}">${ms.map((m) => `<button class="pptbtn ${mine === m.id ? 'sel' : ''}" data-m="${m.id}" ${canPick ? '' : 'disabled'}><span>${m.e}</span>${m.n}</button>`).join('')}</div>
      ${logHTML(s, ctx, 2)}`;
    el.querySelectorAll('.pptbtn:not(:disabled)').forEach((b) => b.onclick = () => ctx.send({ type: 'pick', m: b.dataset.m }));
  },

  async animate(f, el, ctx) {
    const { fx } = ctx;
    if (f.type === 'reveal' || f.type === 'win') {
      ctx.sound('knock');
      el.querySelectorAll('.ppth .pptbig').forEach((h) => h.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-14px)' }, { transform: 'translateY(0)' }, { transform: 'translateY(-14px)' }, { transform: 'translateY(0)' }, { transform: 'scale(1.4)' }, { transform: 'scale(1)' }], { duration: 900 }));
      await fx.wait(900);
      (f.gain || []).forEach((g, k) => { if (g) { const h = el.querySelector(`[data-ph="${k}"]`); if (h) { const p = fx.center(h); fx.sparkle(p.x, p.y, PLAYER_COLORS[k], 16, 1.2); } } });
      ctx.sound(Math.max(...(f.gain || [0])) ? 'special' : 'bad');
      if (f.type === 'win') { await fx.wait(700); fx.fireworksShow(el.getBoundingClientRect(), 5); }
    }
  },
};
