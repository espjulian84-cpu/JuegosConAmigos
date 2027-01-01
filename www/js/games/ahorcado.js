import { clone, fail, pushLog, esc, PLAYER_COLORS } from '../util.js';
import { chipsHTML, logHTML } from './common.js';

// Ahorcado por turnos: se adivinan letras de una palabra secreta; si aciertas sigues, si fallas pasa el turno
// y el muñeco avanza. Se puede resolver la palabra entera.
export const WORDS = {
  '🐾 Animales': ['ELEFANTE', 'JIRAFA', 'COCODRILO', 'MARIPOSA', 'CANGURO', 'PINGUINO', 'TIBURON', 'CARACOL', 'ARDILLA', 'MURCIELAGO', 'HIPOPOTAMO', 'CAMALEON', 'TORTUGA', 'LECHUZA', 'DELFIN', 'GALLINA', 'RINOCERONTE', 'SALTAMONTES', 'PULPO', 'ERIZO', 'FLAMENCO', 'GUSANO', 'LEOPARDO', 'MAPACHE', 'BALLENA', 'CABALLO', 'CONEJO', 'HORMIGA', 'PAVO REAL', 'OSO PANDA'],
  '🍎 Comida': ['MACARRONES', 'CROQUETAS', 'TORTILLA', 'PAELLA', 'ALBONDIGAS', 'CHOCOLATE', 'ESPAGUETIS', 'HAMBURGUESA', 'MANDARINA', 'BERENJENA', 'ZANAHORIA', 'GAZPACHO', 'CALABAZA', 'ALCACHOFA', 'FRESAS', 'MAGDALENA', 'PALOMITAS', 'ENSALADA', 'GALLETAS', 'LENTEJAS', 'SANDIA', 'MELOCOTON', 'CHURROS', 'PIMIENTO', 'ACEITUNAS', 'BOCADILLO', 'HELADO', 'PIZZA', 'QUESO', 'TURRON'],
  '🏠 Casa': ['FRIGORIFICO', 'LAVADORA', 'TELEVISION', 'ESTANTERIA', 'ALMOHADA', 'CORTINAS', 'ESCALERA', 'MICROONDAS', 'ASPIRADORA', 'BOMBILLA', 'CUCHARA', 'TENEDOR', 'SARTEN', 'BAÑERA', 'ARMARIO', 'LAMPARA', 'ALFOMBRA', 'SOFA', 'VENTANA', 'CHIMENEA', 'DESPERTADOR', 'ENCHUFE', 'TOALLA', 'COJIN', 'PERCHA', 'TENDEDERO', 'BUZON', 'TIMBRE', 'PERSIANA', 'ESCOBA'],
  '⚽ Deportes': ['BALONCESTO', 'NATACION', 'CICLISMO', 'ATLETISMO', 'GIMNASIA', 'BALONMANO', 'VOLEIBOL', 'KARATE', 'ESGRIMA', 'PATINAJE', 'ESQUI', 'SURF', 'BOXEO', 'TENIS', 'GOLF', 'PADEL', 'RUGBY', 'ESCALADA', 'REMO', 'JUDO', 'WATERPOLO', 'MARATON', 'PORTERO', 'ARBITRO', 'PENALTI', 'CANASTA', 'RAQUETA', 'MEDALLA', 'ESTADIO', 'OLIMPIADAS'],
  '🌍 Lugares': ['MONTAÑA', 'BIBLIOTECA', 'HOSPITAL', 'AEROPUERTO', 'SUPERMERCADO', 'PLAYA', 'DESIERTO', 'CASTILLO', 'MUSEO', 'COLEGIO', 'CATEDRAL', 'ESTACION', 'FARMACIA', 'PANADERIA', 'PISCINA', 'PARQUE', 'SELVA', 'VOLCAN', 'ISLA', 'CUEVA', 'FARO', 'PUERTO', 'GRANJA', 'CINE', 'TEATRO', 'ZOOLOGICO', 'RESTAURANTE', 'GASOLINERA', 'CAMPING', 'ACUARIO'],
  '🎭 Cosas y oficios': ['BOMBERO', 'ASTRONAUTA', 'PELUQUERO', 'CARPINTERO', 'FONTANERO', 'COCINERO', 'PROFESOR', 'VETERINARIO', 'PIRATA', 'MAGO', 'PAYASO', 'DETECTIVE', 'PARAGUAS', 'BICICLETA', 'GUITARRA', 'PIANO', 'TELESCOPIO', 'MOCHILA', 'PATINETE', 'CAMISETA', 'ZAPATILLAS', 'SOMBRERO', 'GAFAS', 'RELOJ', 'COMETA', 'GLOBO', 'TIJERAS', 'LINTERNA', 'BRUJULA', 'TESORO'],
};
const LETTERS = 'ABCDEFGHIJKLMNÑOPQRSTUVWXYZ'.split('');
const FREQ = 'AEOSRNILDTCUMPBGVYQHFZJÑXKW'.split('');
const MAX_ERR = 7;
const clean = (w) => String(w || '').toUpperCase().replace(/Ñ/g, '\u0001').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\u0001/g, 'Ñ').replace(/[^A-ZÑ ]/g, '').replace(/\s+/g, ' ').trim();
const solved = (s) => [...s.word].every((ch) => ch === ' ' || s.tried.includes(ch));

function newRound(s) {
  const cats = Object.keys(WORDS);
  const cat = cats[Math.floor(Math.random() * cats.length)];
  const list = WORDS[cat].filter((w) => !s.used.includes(w));
  const word = list[Math.floor(Math.random() * list.length)] || WORDS[cat][0];
  s.used.push(word);
  s.cat = cat; s.word = word; s.tried = []; s.err = 0; s.phase = 'play'; s.timer = null; s.roundWinner = null;
  s.turn = s.starter; s.starter = (s.starter + 1) % s.n;
}
function endRound(s, winner) {
  s.phase = 'end'; s.roundWinner = winner;
  if (s.round >= s.rounds) {
    s.over = true;
    const best = Math.max(...s.score);
    s.winner = s.score.indexOf(best);
    s.tie = s.score.filter((x) => x === best).length > 1;
    s.fx = { ...(s.fx || { id: s.v }), type: 'win', text: s.tie ? '¡Empate!' : `¡{${s.winner}} gana con ${best} puntos!`, emoji: '🏆', bannerDelay: 1200 };
  } else s.timer = { id: `r${s.v}`, ms: 4200, action: { type: 'next' } };
}

export default {
  id: 'ahorcado',
  name: 'Ahorcado',
  icon: '🪢',
  color: '#5f3dc4',
  cat: 'fiesta',
  minPlayers: 1,
  maxPlayers: 6,
  teams: null,
  blurb: 'Adivina la palabra letra a letra antes de que se complete el muñeco. ¡Cada acierto suma!',
  options: [
    { id: 'rounds', label: '🔁 Palabras', type: 'choice', def: 3, choices: [{ v: 3, label: '3' }, { v: 5, label: '5' }, { v: 8, label: '8' }] },
  ],
  rules: `<ol>
    <li>Sale una palabra secreta y su <b>categoría</b> (animales, comida…).</li>
    <li>En tu turno dices una letra. Si está, ganas <b>1 punto por cada vez que aparece</b> y <b>vuelves a jugar</b>.</li>
    <li>Si no está, el muñeco avanza y pasa el turno. Con <b>7 fallos</b> el muñeco se completa y nadie gana la palabra.</li>
    <li>Cuando creas que la sabes, pulsa <b>Resolver</b>: si aciertas ganas <b>5 puntos</b> más 1 por cada letra que faltaba. Si fallas, cuenta como fallo.</li>
    <li>Quien descubre la última letra gana 3 puntos extra. Al final, <b>gana quien más puntos tenga</b>.</li></ol>`,

  setup(n, opts = {}) {
    const o = opts.options || {};
    const s = { n, score: Array(n).fill(0), rounds: [3, 5, 8].includes(+o.rounds) ? +o.rounds : 3, round: 1, starter: 0, used: [], v: 0, log: ['¡A adivinar!'] };
    newRound(s);
    return s;
  },
  turnOf: (s) => (s.over || s.phase !== 'play' ? null : s.turn),
  isOver: (s) => !!s.over,
  viewFor(s) {
    if (s.phase !== 'play' || s.over) return s;
    return { ...s, word: [...s.word].map((ch) => (ch === ' ' || s.tried.includes(ch) ? ch : '_')).join('') };
  },

  action(st, seat, a) {
    const s = clone(st);
    s.v++; s.fx = null;
    if (s.over) fail('La partida ha terminado');
    if (seat === 'sys') {
      if (a.type !== 'next' || s.phase !== 'end') fail('Temporizador caducado');
      s.round++; newRound(s);
      s.fx = { id: s.v, type: 'round', text: `Palabra ${s.round} de ${s.rounds}`, emoji: '🔤' };
      return s;
    }
    if (s.phase !== 'play' || seat !== s.turn) fail('No es tu turno');
    if (a.type === 'letter') {
      const L = String(a.l || '').toUpperCase();
      if (!LETTERS.includes(L)) fail('Letra no válida');
      if (s.tried.includes(L)) fail('Esa letra ya se ha dicho');
      s.tried.push(L);
      const hits = [...s.word].filter((ch) => ch === L).length;
      if (hits) {
        s.score[seat] += hits;
        s.fx = { id: s.v, type: 'hit', seat, l: L, hits };
        pushLog(s, `{${seat}} acierta la ${L}${hits > 1 ? ` (${hits} veces)` : ''}`);
        if (solved(s)) { s.score[seat] += 3; pushLog(s, `{${seat}} completa la palabra: ${s.word}`); s.fx = { ...s.fx, text: `¡${s.word}!`, emoji: '🎉', bannerDelay: 400 }; endRound(s, seat); }
      } else {
        s.err++;
        s.fx = { id: s.v, type: 'miss', seat, l: L };
        pushLog(s, `{${seat}} dice la ${L}… ¡no está!`);
        if (s.err >= MAX_ERR) { s.fx = { ...s.fx, text: `¡Ahorcado! Era ${s.word}`, emoji: '💀', bannerDelay: 500 }; endRound(s, null); }
        else s.turn = (seat + 1) % s.n;
      }
      return s;
    }
    if (a.type === 'solve') {
      const guess = clean(a.w);
      if (!guess) fail('Escribe la palabra');
      if (guess.replace(/\s+/g, ' ') === s.word) {
        const left = new Set([...s.word].filter((ch) => ch !== ' ' && !s.tried.includes(ch))).size;
        s.score[seat] += 5 + left;
        s.tried.push(...new Set(s.word.replace(/ /g, '')));
        pushLog(s, `{${seat}} resuelve: ¡${s.word}! (+${5 + left})`);
        s.fx = { id: s.v, type: 'solve', seat, text: `¡{${seat}} lo resuelve! ${s.word}`, emoji: '🧠', bannerDelay: 300 };
        endRound(s, seat);
      } else {
        s.err++;
        pushLog(s, `{${seat}} prueba «${guess}»… ¡no es!`);
        s.fx = { id: s.v, type: 'miss', seat, text: '¡No es esa!', emoji: '❌' };
        if (s.err >= MAX_ERR) { s.fx.text = `¡Ahorcado! Era ${s.word}`; s.fx.emoji = '💀'; endRound(s, null); }
        else s.turn = (seat + 1) % s.n;
      }
      return s;
    }
    fail('Jugada no válida');
  },

  bot(s, seat) {
    if (s.phase !== 'play') return null;
    const pat = [...s.word].map((ch) => (ch === ' ' || s.tried.includes(ch) ? ch : '_'));
    const cands = WORDS[s.cat].filter((w) => w.length === pat.length && [...w].every((ch, i) => (pat[i] === '_' ? ch !== ' ' && !s.tried.includes(ch) : ch === pat[i])));
    const known = pat.filter((ch) => ch !== '_' && ch !== ' ').length / pat.filter((ch) => ch !== ' ').length;
    if (cands.length === 1 && known >= 0.4 && Math.random() < 0.8) return { type: 'solve', w: cands[0] };
    // letra más frecuente entre las palabras candidatas (o por frecuencia general)
    const cnt = {};
    cands.forEach((w) => new Set(w).forEach((ch) => { if (ch !== ' ' && !s.tried.includes(ch)) cnt[ch] = (cnt[ch] || 0) + 1; }));
    const byC = Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a]);
    if (byC.length && Math.random() < 0.75) return { type: 'letter', l: byC[0] };
    return { type: 'letter', l: FREQ.find((l) => !s.tried.includes(l)) };
  },
  botDelay: () => 1400,

  demo() {
    const s = this.setup(2, { options: { rounds: 3 } });
    s.cat = '🐾 Animales'; s.word = 'TORTUGA'; s.tried = []; s.err = 0;
    const L = (seat, l, say, wait) => ({ seat, a: { type: 'letter', l }, say, wait });
    return { state: s, steps: [
      { say: 'Palabra secreta de la categoría Animales: 7 letras.', wait: 2400 },
      L(0, 'A', 'Ana dice la A… ¡está! +1 punto y sigue.'),
      L(0, 'T', 'La T sale dos veces: +2 puntos.'),
      L(0, 'E', 'La E no está: el muñeco avanza y le toca a Leo.'),
      L(1, 'O', 'Leo acierta la O.'),
      { say: 'Leo ya lo ve claro y pulsa Resolver…', seat: 1, a: { type: 'solve', w: 'tortuga' }, wait: 3400 },
    ] };
  },

  render(el, s, ctx) {
    const me = ctx.mySeat;
    const myTurn = s.phase === 'play' && !s.over && me === s.turn;
    const word = [...s.word].map((ch) => (ch === ' ' ? '<span class="ahsp"></span>' : `<span class="ahl ${ch === '_' ? '' : 'on'}">${ch === '_' ? '' : ch}</span>`)).join('');
    const keys = LETTERS.map((l) => {
      const used = s.tried.includes(l);
      const inW = used && s.word.includes(l);
      return `<button class="ahk ${used ? (inW ? 'hit' : 'miss') : ''}" data-l="${l}" ${myTurn && !used ? '' : 'disabled'}>${l}</button>`;
    }).join('');
    const parts = ['<line x1="20" y1="140" x2="100" y2="140"/>', '<line x1="40" y1="140" x2="40" y2="14"/><line x1="40" y1="14" x2="96" y2="14"/><line x1="96" y1="14" x2="96" y2="32"/>',
      '<circle cx="96" cy="44" r="12"/>', '<line x1="96" y1="56" x2="96" y2="94"/>', '<line x1="96" y1="66" x2="80" y2="82"/>', '<line x1="96" y1="66" x2="112" y2="82"/>', '<line x1="96" y1="94" x2="82" y2="118"/><line x1="96" y1="94" x2="110" y2="118"/>'];
    const gallows = `<svg class="ahsvg" viewBox="0 0 130 150">${parts.slice(0, s.err).join('')}${s.err >= MAX_ERR ? '<text x="96" y="48" font-size="10" text-anchor="middle" stroke="none" fill="#c92a2a">✖ ✖</text>' : ''}</svg>`;
    let status;
    if (s.over) status = s.tie ? '🤝 ¡Empate!' : `🏆 ¡Gana ${ctx.winnerName(s.winner)}!`;
    else if (s.phase === 'end') status = s.roundWinner != null ? `🎉 ¡<b>${esc(ctx.players[s.roundWinner])}</b> se lleva la palabra!` : '💀 ¡Ahorcado! Nadie la ha sacado';
    else status = myTurn ? '👉 ¡Te toca! Elige una letra' : `Turno de <b>${esc(ctx.players[s.turn])}</b>`;
    el.innerHTML = `
      <div class="players">${chipsHTML(s, ctx, (i) => `⭐${s.score[i]}`, s.phase === 'play' && !s.over ? s.turn : null)}</div>
      <div class="status">${status}</div>
      <div class="ahtop"><div class="ahcat">${esc(s.cat)}<small>Palabra ${s.round}/${s.rounds} · fallos ${s.err}/${MAX_ERR}</small></div>${gallows}</div>
      <div class="ahword">${word}</div>
      <div class="ahkeys">${keys}</div>
      ${myTurn ? `<div class="ahsolve">${ctx.ui.ahSolve ? '<input id="ahw" maxlength="20" placeholder="Escribe la palabra" autocomplete="off"><button class="btn c2" data-dosolve>✅ Probar</button><button class="btn" data-nosolve>✖</button>' : '<button class="btn c3" data-solve>🧠 ¡Resolver!</button>'}</div>` : ''}
      ${logHTML(s, ctx, 2)}`;
    el.querySelectorAll('.ahk:not(:disabled)').forEach((b) => b.onclick = () => ctx.send({ type: 'letter', l: b.dataset.l }));
    const on = (q, f) => { const b = el.querySelector(q); if (b) b.onclick = f; };
    on('[data-solve]', () => { ctx.ui.ahSolve = true; ctx.rerender(); setTimeout(() => { const i = el.querySelector('#ahw'); i && i.focus(); }, 50); });
    on('[data-nosolve]', () => { ctx.ui.ahSolve = false; ctx.rerender(); });
    on('[data-dosolve]', () => { const w = el.querySelector('#ahw').value; ctx.ui.ahSolve = false; ctx.send({ type: 'solve', w }); });
    const inp = el.querySelector('#ahw'); if (inp) inp.onkeydown = (e) => { if (e.key === 'Enter') { ctx.ui.ahSolve = false; ctx.send({ type: 'solve', w: inp.value }); } };
  },

  async animate(f, el, ctx) {
    const { fx } = ctx;
    if (f.type === 'hit') {
      ctx.sound('coin');
      el.querySelectorAll('.ahl.on').forEach((x) => { if (x.textContent === f.l) { x.animate([{ transform: 'rotateX(90deg)' }, { transform: 'none' }], { duration: 400 }); const p = fx.center(x); fx.sparkle(p.x, p.y, '#ffd43b', 8); } });
    }
    if (f.type === 'miss') { ctx.sound('bad'); const g = el.querySelector('.ahsvg'); if (g) fx.shake(g); }
    if (f.type === 'solve') ctx.sound('special');
    if (f.type === 'win') { await fx.wait(800); fx.fireworksShow(el.getBoundingClientRect(), 5); }
  },
};
