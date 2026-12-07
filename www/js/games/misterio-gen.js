// Generador de casos de "Crimen en la niebla". Con una semilla crea un caso completo y resoluble:
// víctima, sospechosos con rasgos, coartadas (verdaderas y falsas), secretos que despistan,
// pistas escondidas por los escenarios y la solución.
import { THEMES, SURNAMES, NAMES_M, NAMES_F, ROLES, VICTIMS, COAT, MOTIVES, SECRETS, TRAITS } from './misterio-data.js';
import { KINDS } from './misterio-kinds.js';

export function rng(seed) {
  let a = seed >>> 0;
  const f = () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.int = (n) => Math.floor(f() * n);
  f.pick = (arr) => arr[f.int(arr.length)];
  f.shuffle = (arr) => { const b = arr.slice(); for (let i = b.length - 1; i > 0; i--) { const j = f.int(i + 1); [b[i], b[j]] = [b[j], b[i]]; } return b; };
  return f;
}

export const DIFF = {
  1: { name: 'Aprendiz', sus: 4, places: 6, traces: 2, secrets: 1, time: 420, objs: 5, second: false, killerAlone: 0 },
  2: { name: 'Inspector', sus: 5, places: 6, traces: 3, secrets: 1, time: 330, objs: 6, second: 'slow', killerAlone: 0.3 },
  3: { name: 'Maestro detective', sus: 6, places: 7, traces: 3, secrets: 2, time: 270, objs: 6, second: true, killerAlone: 0.5 },
};
export const START = 30; // 00:30, media hora después del crimen (23:00 = -60)
export const CRIME_AT = -60;

export function generateCase(seed, diff = 2, themeId = null, cfg = {}) {
  const R = rng(seed);
  const D = DIFF[diff] || DIFF[2];
  const TH = cfg.themes || THEMES;
  const kind = cfg.kind || 'asesinato', KD = KINDS[kind];
  const tid = themeId && TH[themeId] ? themeId : R.pick(Object.keys(TH));
  const T = TH[tid];
  // lugares
  const places = R.shuffle(T.places).slice(0, D.places).map((p) => ({ id: p.id, name: p.name, k: p.k, out: !!p.out, objs: [] }));
  const surnames = R.shuffle(SURNAMES);
  const usedNames = new Set();
  const fullName = (s, title) => {
    let first;
    do { first = R.pick(s === 'f' ? NAMES_F : NAMES_M); } while (usedNames.has(first));
    usedNames.add(first);
    const sur = surnames.pop();
    return { first, sur, name: `${title} ${sur}`, long: `${first} ${sur}` };
  };
  // víctima
  const vt = R.pick(T.victims || cfg.victims || VICTIMS);
  const vn = fullName(vt.s, vt.title);
  let victim = { name: vn.name, long: vn.long, role: vt.r, s: vt.s };
  if (kind === 'robo') { const it = R.pick(T.items); victim = { name: it, long: vn.long, role: `propiedad de ${vn.name}, ${vt.r}`, s: 'm', item: true }; }
  // sospechosos
  const roles = R.shuffle(T.roles || cfg.roles || ROLES).slice(0, D.sus);
  const coats = R.shuffle(COAT);
  const people = roles.map((ro, i) => {
    const nm = fullName(ro.s, ro.title);
    return { id: i, name: nm.name, long: nm.long, first: nm.first, role: ro.r, s: ro.s, face: ro.face, coat: coats[i % coats.length] };
  });
  const N = people.length;
  // rasgos: se reparten de forma que cada rasgo tenga variedad
  const traitKeys = Object.keys(TRAITS);
  const traits = people.map(() => ({}));
  for (const k of traitKeys) {
    const vals = TRAITS[k].vals;
    const bag = R.shuffle(Array.from({ length: N }, (_, i) => vals[i % vals.length]));
    people.forEach((_, i) => { traits[i][k] = bag[i]; });
  }
  // asesino y rastros que lo identifican sin dudas (cada rastro por separado señala a 2 o más)
  let killer = 0, traceAttrs = [];
  for (let tries = 0; tries < 400; tries++) {
    killer = R.int(N);
    const usable = traitKeys.filter((k) => TRAITS[k].trace[traits[killer][k]]);
    const pick = R.shuffle(usable).slice(0, D.traces);
    if (pick.length < D.traces) continue;
    const matches = people.filter((_, i) => pick.every((k) => traits[i][k] === traits[killer][k]));
    const eachAmbiguous = pick.every((k) => people.filter((_, i) => traits[i][k] === traits[killer][k]).length >= 2);
    if (matches.length === 1 && (eachAmbiguous || tries > 300)) { traceAttrs = pick; break; }
    // si no hay suerte, retocamos un rasgo de alguien que coincide de más
    if (tries % 20 === 19) {
      const j = R.int(N), k = R.pick(traitKeys); traits[j][k] = R.pick(TRAITS[k].vals);
    }
  }
  if (!traceAttrs.length) { // último recurso: hacemos único al asesino en un rasgo
    const k = 'pelo';
    people.forEach((_, i) => { if (i !== killer && traits[i][k] === traits[killer][k]) traits[i][k] = TRAITS[k].vals.find((v) => v !== traits[killer][k]); });
    traceAttrs = [k];
  }
  // móviles: todos tienen uno aparente; el del asesino es el de verdad
  const motives = R.shuffle(MOTIVES);
  const motiveOf = people.map((_, i) => motives[i % motives.length].id);
  const motive = motiveOf[killer];
  // arma
  const weapons = R.shuffle(T.weapons).slice(0, 6);
  const weapon = weapons[0];
  const wkind = KD.examKind(weapon);
  // escena del crimen y dónde estaba cada uno a las 23:00
  const crime = R.pick(places.filter((p) => !p.out) .concat(places)).id;
  const others = places.filter((p) => p.id !== crime).map((p) => p.id);
  const innocents = people.map((p) => p.id).filter((i) => i !== killer);
  const secretKeepers = R.shuffle(innocents).slice(0, Math.min(D.secrets, innocents.length - 1));
  const was = Array(N).fill(null), claim = Array(N).fill(null), secret = Array(N).fill(null);
  // inocentes sinceros: en grupos de 2 en algún lugar (para que se confirmen unos a otros)
  const honest = innocents.filter((i) => !secretKeepers.includes(i));
  const groupPlaces = R.shuffle(others);
  honest.forEach((i, k) => { was[i] = groupPlaces[Math.floor(k / 2) % groupPlaces.length]; claim[i] = was[i]; });
  const occupied = [...new Set(honest.map((i) => was[i]))];
  // los del secreto: estaban en un sitio a solas y dicen estar en otro con gente
  const secretsPool = R.shuffle(SECRETS);
  const free = others.filter((p) => !occupied.includes(p));
  secretKeepers.forEach((i, k) => {
    was[i] = free.length ? free[k % free.length] : R.pick(others);
    claim[i] = occupied.length ? R.pick(occupied) : R.pick(others.filter((p) => p !== was[i]));
    secret[i] = secretsPool[k].id;
  });
  was[killer] = crime;
  const alone = R() < D.killerAlone;
  claim[killer] = !alone && occupied.length ? R.pick(occupied) : R.pick(others);
  const killerAlone = !occupied.includes(claim[killer]);
  // testigo: un inocente sincero que pasó cerca y vio un rasgo
  const witness = honest.length ? R.pick(honest) : innocents[0];
  // dónde está cada uno ahora (00:30): repartidos, como mucho 2 por lugar
  const now = Array(N).fill(null);
  const slots = R.shuffle(places.flatMap((p) => [p.id, p.id]));
  people.forEach((_, i) => { now[i] = slots[i]; });

  // ---------- pistas y objetos ----------
  const clues = {};
  const objClue = {};
  const placeObjs = {};
  places.forEach((p) => {
    const src = T.places.find((x) => x.id === p.id).objs;
    const objs = R.shuffle(src).slice(0, D.objs);
    const xs = R.shuffle([10, 24, 38, 52, 66, 80, 92]).slice(0, objs.length).sort((a, b) => a - b);
    p.objs = objs.map((label, j) => {
      const sp = label.indexOf(' ');
      return { id: `${p.id}:${j}`, e: label.slice(0, sp), label: label.slice(sp + 1), x: xs[j], d: R.int(3) };
    });
    placeObjs[p.id] = p.objs.map((o) => o.id);
  });
  const crimeP = places.find((p) => p.id === crime);
  // el cadáver (siempre en la escena del crimen, delante)
  crimeP.objs.push({ id: `${crime}:body`, e: KD.body.e, label: KD.body.label(victim), x: 46, d: 2, body: true, lying: KD.body.lying });
  clues.body = { id: 'body', icon: KD.body.icon, kind: 'cuerpo', title: KD.body.title, text: `${KD.examPre} ${KD.exam[wkind]}`, wkind };
  objClue[`${crime}:body`] = 'body'; clues.body.place = crime;
  const freeObj = (pid) => { const l = placeObjs[pid].filter((o) => !objClue[o]); return l.length ? R.pick(l) : null; };
  const putClue = (pid, c) => { const o = freeObj(pid) || freeObj(R.pick(places.map((p) => p.id))); if (o) { objClue[o] = c.id; c.place = o.split(':')[0]; } clues[c.id] = c; };
  // rastros del asesino: el primero en la escena, los demás en la escena o en lugares cercanos.
  // Los que se ven en el suelo (ceniza, huellas, pelos, gotas) quedan escondidos: solo se ven con la lupa.
  const LENS = ['tabaco', 'calzado', 'pelo', 'marca'];
  let mk = 0;
  const putMark = (pid, c, kind, nothing) => {
    const pl = places.find((p) => p.id === pid);
    const id = `${pid}:m${mk++}`;
    pl.objs.push({ id, e: '🔍', label: c ? TRAITS[kind].name : 'Una mancha en el suelo', x: 8 + R.int(84), y: 3 + R.int(20), hid: true, mk: kind, ...(nothing ? { nothing } : {}) });
    if (c) { objClue[id] = c.id; c.place = pid; clues[c.id] = c; }
  };
  traceAttrs.forEach((k, j) => {
    const val = traits[killer][k];
    const pid = j === 0 ? crime : R() < 0.5 ? crime : R.pick(others);
    const c = { id: `tr${j}`, icon: TRAITS[k].icon, kind: 'rastro', title: TRAITS[k].name, text: TRAITS[k].trace[val], trait: k, val };
    if (LENS.includes(k)) putMark(pid, c, k); else putClue(pid, c);
  });
  // manchas sin importancia, para que la lupa no sea un regalo
  const DECOY = [['vino', 'Una mancha de vino. Alguien brindó por aquí… nada más.'], ['gato', 'Huellas de gato. El animal de la casa pasea por todas partes.'], ['cera', 'Gotas de cera de una vela. Normal en una noche así.']];
  places.forEach((p) => { if (R() < 0.75) { const [k, txt] = R.pick(DECOY); putMark(p.id, null, k, txt); } });
  // el arma de verdad, escondida en otro lugar, y armas limpias que descartan
  putClue(R.pick(others), { id: 'arma', icon: KD.toolIcon, kind: 'arma', title: KD.toolTitle, text: KD.toolFound(weapon), weapon });
  R.shuffle(weapons.slice(1)).slice(0, diff === 1 ? 3 : 2).forEach((w, j) => {
    putClue(R.pick(places.map((p) => p.id)), { id: `limpia${j}`, icon: '🔎', kind: 'descarte', title: 'Arma descartada', text: KD.toolClean(w), weapon: w });
  });
  // documento del móvil de verdad
  const docPlace = (places.find((p) => ['study', 'bedroom', 'compartment', 'dressing', 'box'].includes(p.k)) || R.pick(places)).id;
  const mv = MOTIVES.find((m) => m.id === motive);
  // el documento del móvil está bajo llave; la llave, escondida en otro sitio
  const movilC = { id: 'movil', icon: mv.icon, kind: 'documento', title: `Documento: ${mv.name}`, text: mv.doc.replace('{X}', people[killer].name), motive, who: killer };
  const lockable = /caja fuerte|cofre|baúl|escritorio|cajón|cajones|archivador|armario|caja|tocador|maleta|maletero|ficheros|cerradura|aparador/i;
  const dp = places.find((p) => p.id === docPlace);
  const freeHere = dp.objs.filter((o) => !objClue[o.id] && !o.hid && !o.body);
  const lockO = freeHere.find((o) => lockable.test(o.label)) || freeHere[0];
  if (lockO) {
    lockO.lock = true; objClue[lockO.id] = 'movil'; movilC.place = docPlace; clues.movil = movilC;
    const keyPlaces = places.map((p) => p.id).filter((id) => id !== docPlace);
    putClue(R.pick(keyPlaces), { id: 'llave', icon: '🗝️', kind: 'llave', title: 'Una llave pequeña', text: `Una llavecita de latón escondida. Lleva una etiqueta: «${lockO.label} · ${dp.name}».`, opens: lockO.id });
  } else putClue(docPlace, movilC);
  // documento falso: el móvil aparente de un inocente
  const decoy = R.pick(innocents);
  const dm = MOTIVES.find((m) => m.id === motiveOf[decoy]);
  putClue(R.pick(places.map((p) => p.id)), { id: 'movil2', icon: dm.icon, kind: 'documento', title: `Documento: ${dm.name}`, text: `${dm.doc.replace('{X}', people[decoy].name)} Pero la fecha es de hace años… y está todo pagado y resuelto.`, motive: dm.id, who: decoy, old: true });
  // pruebas de los secretos (en el sitio donde de verdad estaban)
  secretKeepers.forEach((i, k) => {
    const sc = SECRETS.find((x) => x.id === secret[i]);
    putClue(was[i], { id: `sec${k}`, icon: '🗝️', kind: 'secreto', title: 'Algo que alguien oculta', text: `${sc.ev} Lleva las iniciales «${people[i].first[0]}. ${people[i].name.split(' ').pop()[0]}.»`, who: i });
  });

  const fx = KD.fix || ((x) => x);
  for (const c of Object.values(clues)) { c.text = fx(c.text); c.title = fx(c.title); }
  return {
    theme: tid, themeName: T.name, year: T.year, intro: T.intro,
    title: kind === 'robo' ? `El robo de ${victim.name}` : kind === 'secuestro' ? `La desaparición de ${victim.long}` : `El caso ${victim.long.split(' ').pop()}`, kind,
    victim, crime, places, people, weapons: R.shuffle(weapons),
    sec: { killer, weapon, wkind, motive, traits, traceAttrs, was, claim, secret, motiveOf, witness, killerAlone, objClue, clues, secondAt: D.second ? START + Math.round(D.time * (D.second === 'slow' ? 0.62 : 0.5)) : null },
    now, timeEnd: START + D.time,
  };
}
