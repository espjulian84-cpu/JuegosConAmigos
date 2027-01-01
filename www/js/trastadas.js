// Trastadas: ventajas que se ganan con jugadas buenas y sirven para fastidiar la pantalla de los demás unos segundos.
// Se guardan fuera de la partida (máximo 3) y se pueden usar en cualquier juego y momento.
export const MAX_BOLSA = 3;

export const TRASTADAS = {
  aceite: { e: '🛢️', n: 'Mancha de aceite', d: 'Le pringas la pantalla de manchas negras', s: 10 },
  espejo: { e: '🪞', n: 'Modo espejo', d: 'Ve todo al revés… pero los botones siguen en su sitio', s: 10 },
  reves: { e: '🙃', n: 'Patas arriba', d: 'Le pones la pantalla boca abajo (los botones no se mueven)', s: 10 },
  niebla: { e: '🌫️', n: 'Niebla espesa', d: 'No ve ni torta', s: 10 },
  terremoto: { e: '🌋', n: 'Terremoto', d: 'Todo tiembla sin parar', s: 10 },
  disco: { e: '🪩', n: 'Discoteca', d: 'Colores locos que cambian sin parar', s: 10 },
  lupa: { e: '🔎', n: 'Lupa loca', d: 'Zoom enorme que se mueve solo', s: 10 },
  bichos: { e: '🐝', n: 'Enjambre', d: 'Una nube de bichos le cruza la pantalla', s: 15 },
  tarta: { e: '🥧', n: 'Tartazo', d: 'Una tarta de nata en toda la cara', s: 10 },
  apagon: { e: '🔦', n: 'Apagón', d: 'Pantalla a oscuras con una linterna pequeñita', s: 10 },
  mareo: { e: '🌀', n: 'Mareo', d: 'La pantalla gira y se balancea', s: 10 },
  burbujas: { e: '🫧', n: 'Burbujas', d: 'Se llena de pompas de jabón', s: 15 },
  escudo: { e: '🛡️', n: 'Escudo rebote', d: 'Secreto: actívalo y la próxima trastada que te tiren en esta partida rebota y le cae al que la tiró', s: 0, def: true },
};
const IDS = Object.keys(TRASTADAS);
export const randomTrastada = () => IDS[Math.floor(Math.random() * IDS.length)];
export const validBolsa = (b) => (Array.isArray(b) ? b.filter((x) => TRASTADAS[x]).slice(0, MAX_BOLSA) : []);

// Juegos cortos en los que la hazaña es ganar la partida
const WIN_GAMES = new Set(['tres', 'cuatro', 'gomoku', 'damas', 'ajedrez', 'reversi', 'mancala', 'ppt', 'muros', 'solitario']);
const BAD = new Set(['😱', '💥', '💀', '❌', '😕', '🤝', '🫙', '🙈', '⏰', '🏳️', '😐', '😭']);
// Reglas por juego: devuelven true si el efecto es una hazaña de quien lo consigue
const RULES = {
  parchis: (f) => f.type === 'capture' || f.kind === 'meta',
  oca: (f) => f.type === 'special' && f.seat != null && !BAD.has(f.emoji),
  flota: (f) => /hund/i.test(f.text || ''),
  memoria: (f) => f.type === 'match' && !!f.text,
  brisca: (f) => f.type === 'play' && !!f.text,
  tute: (f) => f.type === 'sing',
  sabelotodo: (f) => f.type === 'star',
  generala: (f) => f.type === 'score' && !!f.text,
  mancala: (f) => !!f.text && /captura/i.test(f.text),
  ahorcado: (f) => f.type === 'solve',
  sieteymedia: (f) => f.emoji === '🌟',
  chinchon: (f) => f.type === 'close' || (f.type === 'win' && f.emoji === '🀄'),
  culo: (f) => f.type === 'play' && f.emoji === '👑',
  colores: (f) => f.type === 'play' && (f.emoji === '💣' || f.emoji === '😱'),
  bingo: (f) => f.type === 'line' || f.type === 'bingo',
  stop: (f) => f.type === 'right',
  dibuja: (f) => f.type === 'right',
  cinquillo: () => false,
  domino: (f) => f.type === 'play' && /capicúa|domin|cierr/i.test(f.text || ''),
};
const NOGEN = new Set(['win', 'round', 'deal', 'result', 'end', 'next', 'special', 'choice', 'roll', 'move', 'draw', 'pass', 'timeout', 'reveal', 'picked', 'collect']);

/** Devuelve el asiento que gana una trastada con este efecto, o null. actor = asiento que hizo la jugada. */
export function hazana(gid, f, actor) {
  if (!f || f.quiet) return null;
  const who = typeof f.seat === 'number' ? f.seat : typeof actor === 'number' ? actor : null;
  if (who == null) return null;
  // son difíciles de conseguir: ni siquiera todas las hazañas dan premio
  if (WIN_GAMES.has(gid)) return f.type === 'win' && !f.tie && Math.random() < 0.35 ? f.seat ?? actor : null;
  const rule = RULES[gid];
  if (rule) return rule(f) && Math.random() < 0.3 ? (gid === 'brisca' && f.winner != null ? f.winner : who) : null;
  // resto de juegos: un cartel positivo de quien juega, muy de vez en cuando
  if (f.text && f.emoji && !BAD.has(f.emoji) && !NOGEN.has(f.type) && Math.random() < 0.12) return who;
  return null;
}

// ---------- efectos en pantalla ----------
const active = new Map(); // id -> timeout
let layer = null;
const ensureLayer = () => {
  if (!layer || !layer.isConnected) { layer = document.createElement('div'); layer.className = 'trlayer'; document.body.appendChild(layer); }
  return layer;
};
// espejo y patas arriba: la imagen cambia pero los botones siguen donde estaban
function mapPoint(x, y) {
  const b = document.getElementById('board');
  if (!b) return null;
  const r = b.getBoundingClientRect();
  const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
  let X = x, Y = y;
  if (active.has('espejo')) X = 2 * cx - X;
  if (active.has('reves')) { X = 2 * cx - X; Y = 2 * cy - Y; }
  return [X, Y];
}
let forwarding = false;
function onTap(e) {
  if (forwarding || !(active.has('espejo') || active.has('reves'))) return;
  const b = document.getElementById('board');
  if (!b || !b.contains(e.target)) return;
  const p = mapPoint(e.clientX, e.clientY);
  if (!p) return;
  e.preventDefault(); e.stopPropagation();
  const el = document.elementFromPoint(p[0], p[1]);
  if (el && b.contains(el)) { forwarding = true; try { el.click(); } finally { forwarding = false; } }
}
if (typeof window !== 'undefined') window.addEventListener('click', onTap, true);

function decor(id, dur) {
  const L = ensureLayer();
  const box = document.createElement('div');
  box.className = `tr tr-${id}`;
  box.dataset.tr = id;
  const rnd = (a, b) => a + Math.random() * (b - a);
  if (id === 'aceite') box.innerHTML = Array.from({ length: 9 }, () => `<i style="left:${rnd(-5, 80)}%;top:${rnd(5, 80)}%;width:${rnd(90, 190)}px;height:${rnd(80, 170)}px;animation-delay:${rnd(0, 0.8)}s;border-radius:${rnd(35, 60)}% ${rnd(35, 60)}% ${rnd(35, 60)}% ${rnd(35, 60)}%"></i>`).join('');
  if (id === 'bichos') box.innerHTML = Array.from({ length: 22 }, () => `<i style="top:${rnd(5, 90)}%;animation-duration:${rnd(2.5, 6)}s;animation-delay:${rnd(0, 4)}s;font-size:${rnd(26, 48)}px">${['🐝', '🪰', '🦟', '🐞', '🦋'][Math.floor(rnd(0, 5))]}</i>`).join('');
  if (id === 'burbujas') box.innerHTML = Array.from({ length: 26 }, () => `<i style="left:${rnd(0, 95)}%;width:${rnd(40, 120)}px;animation-duration:${rnd(4, 9)}s;animation-delay:${rnd(0, 5)}s"></i>`).join('');
  if (id === 'tarta') box.innerHTML = '<i></i><b>🥧</b>';
  if (id === 'apagon') {
    const move = (e) => { const t = e.touches ? e.touches[0] : e; box.style.setProperty('--x', `${t.clientX}px`); box.style.setProperty('--y', `${t.clientY}px`); };
    window.addEventListener('pointermove', move); window.addEventListener('touchmove', move, { passive: true }); window.addEventListener('pointerdown', move);
    box._off = () => { window.removeEventListener('pointermove', move); window.removeEventListener('touchmove', move); window.removeEventListener('pointerdown', move); };
    box.style.setProperty('--x', '50%'); box.style.setProperty('--y', '50%');
  }
  const bar = document.createElement('div');
  bar.className = 'trbar';
  bar.innerHTML = `<span>${TRASTADAS[id].e}</span><i style="animation-duration:${dur}s"></i>`;
  box.appendChild(bar);
  L.appendChild(box);
  return box;
}

/** Aplica una trastada a esta pantalla durante dur segundos. */
export function applyTrastada(id, dur) {
  const t = TRASTADAS[id];
  if (!t) return;
  dur = dur || t.s;
  if (active.has(id)) { const a = active.get(id); clearTimeout(a.t); a.box && a.box.remove(); a.box && a.box._off && a.box._off(); }
  document.body.classList.add(`tr-on-${id}`);
  const box = decor(id, dur);
  const tt = setTimeout(() => {
    document.body.classList.remove(`tr-on-${id}`);
    box.remove(); box._off && box._off();
    active.delete(id);
  }, dur * 1000);
  active.set(id, { t: tt, box });
}
export function clearTrastadas() {
  for (const [id, a] of active) { clearTimeout(a.t); a.box && a.box.remove(); a.box && a.box._off && a.box._off(); document.body.classList.remove(`tr-on-${id}`); }
  active.clear();
}
