// Piques entre amigos: marcador guardado en el móvil, rachas, campeones por juego, trofeos y castigos.
import { esc } from './util.js';

const KEY = 'jca.piques';
const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || null; } catch { return null; } };
let DB = load() || { people: {}, champ: {}, log: [] };
let NOSAVE = false;
export function setNoSave(v) { NOSAVE = v; }
const save = () => { if (NOSAVE) return; try { localStorage.setItem(KEY, JSON.stringify(DB)); } catch {} };
export const getDB = () => DB;
export function resetDB() { DB = { people: {}, champ: {}, log: [] }; save(); }

export const TROPHIES = {
  primera: { e: '🥇', n: 'Primera victoria', d: 'Ganar tu primera partida' },
  racha3: { e: '🔥', n: 'En racha', d: 'Ganar 3 partidas seguidas' },
  racha5: { e: '☄️', n: 'Imparable', d: 'Ganar 5 partidas seguidas' },
  racha10: { e: '🌋', n: 'Nadie te para', d: 'Ganar 10 partidas seguidas' },
  destronar: { e: '⚔️', n: 'Destronador', d: 'Ganar al campeón de ese juego' },
  gigante: { e: '🪓', n: 'Matagigantes', d: 'Ganar al que va primero en el marcador' },
  coleccion: { e: '🧩', n: 'Coleccionista', d: 'Ganar en 5 juegos distintos' },
  todoterreno: { e: '🌍', n: 'Todoterreno', d: 'Ganar en 12 juegos distintos' },
  especialista: { e: '🎯', n: 'Especialista', d: 'Ganar 5 veces el mismo juego' },
  veterano: { e: '🎖️', n: 'Veterano', d: 'Jugar 25 partidas' },
  leyenda: { e: '🏛️', n: 'Leyenda del salón', d: 'Jugar 100 partidas' },
  gafe: { e: '🐈‍⬛', n: 'Gafe oficial', d: 'Perder 5 partidas seguidas' },
  fenix: { e: '🐦‍🔥', n: 'Ave fénix', d: 'Ganar justo después de perder 3 seguidas' },
  robots: { e: '🤖', n: 'Cazarrobots', d: 'Ganar a la máquina' },
  buho: { e: '🦉', n: 'Búho nocturno', d: 'Ganar entre las 0 y las 6 de la mañana' },
  multitud: { e: '🎉', n: 'Rey de la fiesta', d: 'Ganar una partida de 5 o más jugadores' },
};

export const TITLES = [[0, '🐣 Novato de bar'], [3, '🎲 Aficionado'], [10, '🃏 Jugador de casino'], [25, '🦊 Zorro viejo'], [50, '🧠 Maestro del tablero'], [100, '👑 Leyenda del salón']];
export const titleOf = (w) => TITLES.filter(([k]) => w >= k).pop()[1];

export const CASTIGOS = [
  'Imitar a una gallina durante 10 segundos 🐔', 'Hablar como un robot hasta la próxima partida 🤖', 'Decir tres cosas buenas de quien ha ganado 🥹',
  'Cantar el estribillo de una canción que elijan los demás 🎤', 'Hacer 10 sentadillas 🏋️', 'Contar un chiste malo (y que nadie se ría) 😐',
  'Poner la voz de un presentador de telediario en tu próxima frase 📺', 'Bailar 15 segundos sin música 💃', 'Hablar en verso hasta tu próximo turno 📜',
  'Ser el camarero: traer bebida o picoteo a todos 🍿', 'Poner la foto que elijan los demás de fondo de pantalla 5 minutos 📱', 'Hacer tu mejor imitación de alguien del grupo 🎭',
  'Decir «soy el peor jugador del mundo» con voz dramática 🎬', 'Aplaudir cada jugada del ganador en la próxima partida 👏', 'Contar tu momento más vergonzoso 🙈',
  'Hacer de estatua durante 20 segundos 🗿', 'Llamar «majestad» al ganador hasta la próxima partida 👑', 'Hacer un brindis en honor del ganador 🥂',
  'Inventar una canción de 4 versos sobre tu derrota 🎶', 'Andar como un pingüino hasta la cocina y volver 🐧', 'Poner cara de pez durante 10 segundos 🐟',
  'Dejar que el ganador te ponga un mote durante el resto de la noche 🏷️', 'Hacer 5 flexiones (o intentarlo) 💪', 'Decir el abecedario al revés lo más rápido que puedas 🔤',
  'Narrar la próxima jugada de otro como un partido de fútbol ⚽', 'Reírte como un villano malvado 🦹', 'Hacer una reverencia a cada jugador 🙇',
  'Poner el móvil boca abajo y no mirarlo hasta tu próximo turno 📵', 'Confesar a qué juego eres más malo 🤫', 'Elegir tú el próximo juego… pero lo vetan los demás 😈',
];

const hash = (str) => { let h = 2166136261; for (const ch of String(str)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };

function person(p) {
  const x = DB.people[p.key] || (DB.people[p.key] = { name: p.name, avatar: p.avatar, bot: !!p.bot, w: 0, l: 0, t: 0, streak: 0, best: 0, lstreak: 0, games: {}, wins: {}, troph: {} });
  x.name = p.name; x.avatar = p.avatar; x.bot = !!p.bot;
  return x;
}
const leaderKey = () => { let best = null; for (const [k, p] of Object.entries(DB.people)) if (!p.bot && p.w >= 3 && (!best || p.w > DB.people[best].w)) best = k; return best; };

/**
 * Registra una partida terminada. players: [{key,name,avatar,bot}] por asiento; winners: índices de asiento ganadores.
 * Devuelve un resumen para enseñar al final.
 */
export function recordResult({ gid, gname, players, winners, tie, castigo, seed }) {
  const keys = players.map((p) => p.key);
  const wset = new Set(tie ? [] : winners);
  const prevChamp = DB.champ[gid];
  const prevLeader = leaderKey();
  const lossBefore = {};
  players.forEach((p) => { lossBefore[p.key] = (DB.people[p.key] || {}).lstreak || 0; });
  const got = [];
  const give = (i, id) => { const x = DB.people[keys[i]]; if (x.troph[id]) return; x.troph[id] = Date.now(); if (!x.bot) got.push({ i, id }); };
  players.forEach((p, i) => {
    const x = person(p);
    x.games[gid] = (x.games[gid] || 0) + 1;
    if (tie) { x.t++; return; }
    if (wset.has(i)) { x.w++; x.streak++; x.best = Math.max(x.best, x.streak); x.lstreak = 0; x.wins[gid] = (x.wins[gid] || 0) + 1; }
    else { x.l++; x.streak = 0; x.lstreak++; }
  });
  const hour = new Date().getHours();
  players.forEach((p, i) => {
    const x = DB.people[p.key];
    const played = x.w + x.l + x.t;
    if (played >= 25) give(i, 'veterano');
    if (played >= 100) give(i, 'leyenda');
    if (x.lstreak >= 5) give(i, 'gafe');
    if (!wset.has(i)) return;
    if (x.w === 1) give(i, 'primera');
    if (x.streak >= 3) give(i, 'racha3');
    if (x.streak >= 5) give(i, 'racha5');
    if (x.streak >= 10) give(i, 'racha10');
    if (prevChamp && prevChamp !== p.key && keys.includes(prevChamp) && !wset.has(keys.indexOf(prevChamp))) give(i, 'destronar');
    if (prevLeader && prevLeader !== p.key && keys.includes(prevLeader) && !wset.has(keys.indexOf(prevLeader))) give(i, 'gigante');
    const distinct = Object.keys(x.wins).length;
    if (distinct >= 5) give(i, 'coleccion');
    if (distinct >= 12) give(i, 'todoterreno');
    if (x.wins[gid] >= 5) give(i, 'especialista');
    if (lossBefore[p.key] >= 3) give(i, 'fenix');
    if (players.some((q, j) => q.bot && !wset.has(j))) give(i, 'robots');
    if (hour < 6) give(i, 'buho');
    if (players.length >= 5) give(i, 'multitud');
  });
  let champ = null;
  if (!tie && winners.length) {
    const wk = keys[winners[0]];
    if (prevChamp !== wk) champ = { i: winners[0], prev: prevChamp ? (DB.people[prevChamp] || {}).name : null };
    DB.champ[gid] = wk;
  }
  DB.log.unshift({ gid, gname, ts: Date.now(), p: keys, w: tie ? [] : winners.map((i) => keys[i]) });
  DB.log = DB.log.slice(0, 40);
  save();
  // castigo para uno de los que han perdido (el mismo en todos los móviles)
  let pun = null;
  if (castigo && !tie) {
    const losers = players.map((p, i) => (!wset.has(i) && !p.bot ? i : -1)).filter((i) => i >= 0);
    if (losers.length) { const h = hash(seed); pun = { i: losers[h % losers.length], text: CASTIGOS[(h >>> 8) % CASTIGOS.length] }; }
  }
  const streaks = players.map((p, i) => ({ i, n: DB.people[p.key].streak })).filter((x) => wset.has(x.i) && x.n >= 2);
  return { players: players.map((p) => ({ ...p, st: { ...DB.people[p.key] } })), winners: [...wset], tie, got, champ, pun, streaks };
}

/** Marcador de los que están en esta partida, del que más gana al que menos. */
function boardRows(keys) {
  return keys.map((k) => ({ k, ...(DB.people[k] || { name: '?', avatar: '❔', w: 0, l: 0, t: 0, streak: 0, troph: {} }) })).sort((a, b) => b.w - a.w || a.l - b.l);
}

export function resultHTML(sum, gid) {
  if (!sum) return '';
  const name = (i) => `${esc(sum.players[i].avatar || '')} <b>${esc(sum.players[i].name)}</b>`;
  const bits = [];
  sum.streaks.forEach((x) => bits.push(`<div class="pqbit fire">🔥 ${name(x.i)} lleva <b>${x.n} victorias seguidas</b>${x.n >= 5 ? ' ¡IMPARABLE!' : ''}</div>`));
  if (sum.champ) bits.push(`<div class="pqbit crown">👑 ${name(sum.champ.i)} es ${sum.champ.prev ? `el nuevo campeón (le quita la corona a ${esc(sum.champ.prev)})` : 'el primer campeón de este juego'}</div>`);
  sum.got.forEach((g) => { const t = TROPHIES[g.id]; bits.push(`<div class="pqbit troph">${t.e} ${name(g.i)} consigue el trofeo <b>${t.n}</b> <small>${t.d}</small></div>`); });
  const rows = boardRows([...new Set(sum.players.map((p) => p.key))]).filter((r) => !r.bot || sum.players.length <= 2);
  const champKey = DB.champ[gid];
  const table = rows.length > 1 ? `<div class="pqmini">${rows.map((r, k) => `<span class="${k === 0 && r.w > 0 ? 'lead' : ''}">${esc(r.avatar)} ${esc(r.name)}${r.k === champKey ? '👑' : ''} <b>${r.w}</b></span>`).join('<i>–</i>')}</div>` : '';
  const pun = sum.pun ? `<div class="pqpun"><div class="pqpunt">😈 Castigo para ${name(sum.pun.i)}</div><div class="pqpuntxt">${esc(sum.pun.text)}</div></div>` : '';
  return `<div class="pqres">${table}${bits.join('')}${pun}</div>`;
}

export function rankingHTML(gameById = () => null) {
  const ppl = Object.entries(DB.people).map(([k, p]) => ({ k, ...p })).sort((a, b) => b.w - a.w || a.l - b.l);
  if (!ppl.length) return `<h2 class="sect">🏆 Marcador entre amigos</h2><div class="card center"><div class="bigemoji">🏆</div><p>Aún no hay partidas. ¡Juega una y aquí verás quién manda, las rachas, los campeones y los trofeos!</p></div>`;
  const champs = Object.entries(DB.champ).map(([gid, k]) => ({ gid, p: DB.people[k] })).filter((x) => x.p);
  const rows = ppl.map((p, i) => {
    const n = p.w + p.l + p.t;
    const tr = Object.keys(p.troph).filter((id) => TROPHIES[id]);
    const crowns = champs.filter((c) => c.p === DB.people[p.k]).length;
    return `<div class="pqrow ${i === 0 ? 'first' : ''}"><span class="pqpos">${['🥇', '🥈', '🥉'][i] || i + 1}</span><span class="pqav">${esc(p.avatar)}</span>
      <div class="grow"><b>${esc(p.name)}</b>${crowns ? ` <span class="pqcrown">👑×${crowns}</span>` : ''}${p.streak >= 2 ? ` <span class="pqfire">🔥${p.streak}</span>` : ''}<small>${p.bot ? '🤖 máquina' : titleOf(p.w)} · ${n} partidas · ${n ? Math.round((p.w / n) * 100) : 0}% · mejor racha ${p.best}</small>
      ${tr.length ? `<div class="pqtr">${tr.map((id) => `<span title="${esc(TROPHIES[id].n)}">${TROPHIES[id].e}</span>`).join('')}</div>` : ''}</div>
      <span class="pqw">${p.w}<small>victorias</small></span></div>`;
  }).join('');
  return `<h2 class="sect">🏆 Marcador entre amigos</h2>
    <p class="hint light">Se guarda en este móvil: cada partida terminada suma. ¿Quién manda en tu pandilla?</p>
    <div class="pqlist">${rows}</div>
    ${champs.length ? `<h2 class="sect">👑 Campeones de cada juego</h2><div class="pqchamps">${champs.map((c) => { const g = gameById(c.gid); return g ? `<div class="pqchamp" style="--gc:${g.color}"><span>${g.icon}</span><b>${esc(g.name)}</b><em>👑 ${esc(c.p.avatar)} ${esc(c.p.name)}</em></div>` : ''; }).join('')}</div>` : ''}
    <h2 class="sect">🏅 Trofeos</h2>
    <div class="pqtrophies">${Object.entries(TROPHIES).map(([id, t]) => { const who = ppl.filter((p) => p.troph[id] && !p.bot); return `<div class="pqt ${who.length ? 'on' : ''}"><span>${who.length ? t.e : '🔒'}</span><div><b>${t.n}</b><small>${t.d}</small>${who.length ? `<em>${who.map((p) => esc(p.name)).join(', ')}</em>` : ''}</div></div>`; }).join('')}</div>
    <button class="btn ghost" data-a="pqreset">🗑️ Borrar el marcador</button>`;
}
export function champsList() { return Object.entries(DB.champ).map(([gid, k]) => ({ gid, p: DB.people[k] })).filter((x) => x.p); }
export function champOf(gid) { const k = DB.champ[gid]; return k ? DB.people[k] : null; }
export function streakOf(key) { const p = DB.people[key]; return p ? p.streak : 0; }
