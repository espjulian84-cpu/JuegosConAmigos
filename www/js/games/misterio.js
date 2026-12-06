import { clone, esc, fail } from '../util.js';
import { generateCase, DIFF, START, rng } from './misterio-gen.js';
import { THEMES, ALL_THEMES, MOTIVES, SECRETS, TRAITS } from './misterio-data.js';
import { KINDS } from './misterio-kinds.js';
import { sceneLayers, personSVG } from './misterio-scene.js';

// Crimen en la niebla: aventura de investigación (1 o 2 detectives, cooperando).
// Cada partida es un caso nuevo generado al azar. Hay que registrar los escenarios, interrogar
// a los testigos, cazar contradicciones y acusar antes del amanecer. 12 finales distintos.

// motas de polvo flotando en la luz y tiempo atmosférico según el escenario
const DUST = Array.from({ length: 22 }, (_, i) => `<i style="left:${(i * 37) % 100}%;top:${(i * 53) % 90}%;animation-delay:-${(i * 1.7) % 9}s;animation-duration:${7 + (i % 5) * 2}s"></i>`).join('');
const WEATHER = { mansion: 'rain', opera: 'rain', barco: 'rain', tren: 'snow', balneario: 'snow' };
const KD = (s) => KINDS[s.kind || 'asesinato'];
const TH = (s) => ALL_THEMES[s.theme] || {};
const COST = { go: 10, search: 10, body: 15, ask: 5, observe: 10, show: 10 };
const hhmm = (m) => { const t = ((m % 1440) + 1440) % 1440; return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`; };
const cap = (t) => t[0].toUpperCase() + t.slice(1);
const ao = (p, m, f) => (p.s === 'f' ? f : m);
const placeName = (s, id) => (s.places.find((p) => p.id === id) || { name: '¿?' }).name;
const personAt = (s, i) => s.people[i].alive && s.people[i].at === s.loc;

// frases de cada uno sobre su propia relación con la víctima, según su móvil aparente
const SELF = {
  herencia: ['Sí, me nombra en el testamento. ¿Y qué? Medio país sale en ese testamento.', 'Heredaré algo, supongo. Pero el dinero no lo es todo, inspector.'],
  deudas: ['Le debía algo de dinero, no lo niego. Nada que no pudiera devolver.', 'Tuvimos negocios… y alguna deuda. Asuntos de caballeros.'],
  celos: ['Hubo… sentimientos entre nosotros. Hace tiempo. Ya está olvidado.', 'No me gustaba con quién se veía últimamente, pero eso es asunto mío.'],
  chantaje: ['¿Chantaje? ¡Qué palabra tan fea! Éramos viejos conocidos, nada más.', 'Sabía cosas de todo el mundo. También de mí. ¿Y qué?'],
  venganza: ['Mi familia y la suya… tenemos historia. Mala historia. Pero es pasado.', 'Arruinó a mi padre hace años. No lloraré por su muerte, pero yo no fui.'],
  ambicion: ['Trabajábamos juntos. Me frenaba, sí. Así son los negocios.', 'Íbamos a hablar de mi ascenso mañana. Ahora ya no podrá ser.'],
  secreto: ['Apenas nos conocíamos… aunque me miraba como si me conociera de algo.', '¿Mi pasado? No tengo nada que esconder, inspector.'],
};
const NERVOUS = ['Se le escapa una risa nerviosa. «Eso no prueba nada, inspector».', 'Palidece un instante, pero se recompone. «Muchas personas podrían…»', 'Aprieta los puños. «¿Me está acusando? Tenga cuidado con lo que insinúa».', 'Mira hacia la puerta, como buscando una salida. «No tengo nada más que decir».'];
const SHRUG = ['¿Y eso qué tiene que ver conmigo?', 'No sé nada de eso, se lo aseguro.', 'Lo miro y no me dice nada, inspector.', 'Interesante… pero no es mío.'];

// ---------- finales ----------
const ENDINGS = {
  brillante: { stars: 3, icon: '🏆', title: 'Caso cerrado: ¡brillante!', good: true },
  confesion: { stars: 3, icon: '😱', title: 'Confesión ante las pruebas', good: true },
  infraganti: { stars: 3, icon: '🚨', title: 'Atrapado in fraganti', good: true },
  amarga: { stars: 2, icon: '🕯️', title: 'Victoria amarga', good: true },
  sinmovil: { stars: 2, icon: '⚖️', title: 'Culpable… por los pelos', good: true },
  sinarma: { stars: 2, icon: '🔍', title: 'Falló un detalle clave', good: true },
  absuelto: { stars: 1, icon: '🎩', title: 'Libre por falta de pruebas', good: false },
  secreto: { stars: 0, icon: '📰', title: 'Escándalo en los periódicos', good: false },
  inocente: { stars: 0, icon: '⛓️', title: 'Un inocente entre rejas', good: false },
  huida: { stars: 0, icon: '🌫️', title: 'Huida en la niebla', good: false },
  emboscada: { stars: 0, icon: '🗡️', title: 'Emboscada en la oscuridad', good: false },
  panico: { stars: 0, icon: '💀', title: 'El terror continúa', good: false },
};
function endingText(s, id, acc) {
  const sec = s.sec, K = s.people[sec.killer], V = s.victim, X = KD(s);
  const mv = MOTIVES.find((m) => m.id === sec.motive);
  const crime = placeName(s, s.crime);
  const A = acc != null ? s.people[acc] : null;
  const T = {
    brillante: () => `Reúnes a todos en ${crime}. Pista a pista, desmontas la mentira de ${K.name}: el rastro, la coartada imposible, ${sec.weapon}… ${K.name} se derrumba. ${X.happy(V)}`,
    confesion: () => `Pones las pruebas sobre la mesa, una detrás de otra. ${K.name} intenta sonreír, pero le tiembla la voz. «Sí… fui yo. ${cap(mv.why)}. No podía permitirlo». Una confesión completa antes de que nadie más saliera herido. ${X.happy(V)}`,
    infraganti: () => `${K.name} se abalanza sobre ti en la oscuridad… pero tu compañero de investigación estaba al acecho. Entre los dos ${ao(K, 'lo', 'la')} reducís en el suelo. ¡No hay mejor prueba que pillar ${X.culpritA(K)} con las manos en la masa! ${X.happy(V)}`,
    amarga: () => `Aciertas en todo y ${K.name} acaba entre rejas. Pero llegaste tarde para evitar ${X.loss}… y eso te quitará el sueño muchas noches.`,
    sinmovil: () => `El juez condena a ${K.name}, aunque tu explicación del motivo no convenció a nadie. El verdadero motivo salió después: ${mv.why}.`,
    sinarma: () => `${K.name} es ${ao(K, 'el culpable', 'la culpable')} y el motivo era el correcto… pero te equivocaste de ${X.tool}. Con una investigación tan coja, el juicio será largo y difícil.`,
    absuelto: () => `Señalaste a ${K.name}, pero sin motivo ni ${X.tool}, el abogado defensor destroza tu caso. ${K.name} sale del juzgado sonriendo… y te guiña un ojo. Sabes que fue ${ao(K, 'él', 'ella')}, y ${ao(K, 'él', 'ella')} sabe que lo sabes.`,
    secreto: () => A ? `Acusas a ${A.name}. Al registrar sus cosas aparece su secreto: ${SECRETS.find((x) => x.id === sec.secret[acc]).text}. Escándalo en todos los periódicos… pero no era ${X.culprit(A)}. Mientras tanto, ${K.name} desaparece sin dejar rastro.` : '',
    inocente: () => A ? `${A.name} es ${ao(A, 'detenido', 'detenida')} entre gritos de «¡Soy inocente!». Tenía razón. Meses después, una carta anónima llega a tu despacho: «Gracias por su ayuda, inspector. Firmado: ${K.first[0]}.» Era ${K.name}.` : '',
    huida: () => `Sale el sol y la niebla se levanta. Cuando la policía por fin llega, falta alguien: ${K.name} ha huido durante la noche. Nunca más se supo de ${ao(K, 'él', 'ella')}.${X.escape(V)}`,
    emboscada: () => `Provocaste a ${K.name} a solas y de noche. Un error de principiante. Un golpe en la nuca… y todo se vuelve negro. Despiertas horas después: ${K.name} ha escapado.${X.escape(V)}`,
    panico: () => `Te equivocaste de culpable, y ${X.panic}. El pánico se apodera de todos… y ${K.name} sigue suelto.`,
  };
  return (X.fix || String)(T[id]());
}

// ---------- utilidades de pistas ----------
function addClue(s, c) {
  if (s.found.some((x) => x.id === c.id)) return false;
  s.found.push({ id: c.id, icon: c.icon, kind: c.kind, title: c.title, text: c.text, who: c.who ?? null, trait: c.trait || null, val: c.val || null, weapon: c.weapon || null, motive: c.motive || null, old: !!c.old, place: c.place || s.loc });
  return true;
}
function say(s, who, text) { s.msg = { who, text: (KD(s).fix || String)(text), id: s.v }; }
// contradicciones: cuando alguien dice estar en un sitio donde otro estaba y no le vio
function checkContradictions(s) {
  const sec = s.sec;
  s.people.forEach((X, x) => {
    if (!X.talk.donde || s.found.some((c) => c.id === `contra${x}`)) return;
    const claimP = sec.claim[x];
    if (sec.was[x] === claimP) return;
    const q = s.people.findIndex((Q, j) => j !== x && Q.talk.donde && sec.was[j] === claimP && sec.claim[j] === claimP);
    if (q < 0) return;
    addClue(s, { id: `contra${x}`, icon: '⚠️', kind: 'contradiccion', title: `${X.name} miente`, text: `${X.name} dice que a las 23:00 estaba en ${placeName(s, claimP)}, pero ${s.people[q].name} estaba allí y asegura que no apareció en toda la hora.`, who: x });
    s.flash = { id: s.v, text: `⚠️ ¡Contradicción! ${X.name} miente sobre dónde estaba` };
  });
}
function tick(s, mins) {
  s.time += mins;
  const sec = s.sec;
  // segundo crimen
  if (sec.secondAt && !s.second && s.time >= sec.secondAt) {
    const w = sec.witness;
    const asked = s.people[w].talk.vio;
    if (s.people[w].alive && (s.diff === 3 || !asked)) {
      const W = s.people[w], X2 = KD(s).second;
      W.alive = false;
      s.second = { who: w, place: W.at };
      // nuevo rastro junto al segundo cuerpo
      const extra = Object.keys(TRAITS).find((k) => !sec.traceAttrs.includes(k) && TRAITS[k].trace[sec.traits[sec.killer][k]]);
      const pl = s.places.find((p) => p.id === W.at);
      pl.objs.push({ id: `${W.at}:body2`, e: X2.e || (X2.dead ? '🧍' : '🤕'), label: X2.label(W), x: 58, d: 2, body: true, lying: X2.lying !== false });
      sec.objClue[`${W.at}:body2`] = 'body2';
      sec.clues.body2 = { id: 'body2', icon: X2.icon, kind: extra ? 'rastro' : 'cuerpo', title: X2.title(W), text: (KD(s).fix || String)(`${X2.text(W)} ${extra ? TRAITS[extra].trace[sec.traits[sec.killer][extra]] + '.' : 'No quedó ningún rastro.'}`), trait: extra || null, val: extra ? sec.traits[sec.killer][extra] : null, place: W.at };
      s.fx = { id: s.v, type: 'bad', text: X2.banner(W, placeName(s, W.at)), emoji: X2.icon };
      s.notes.unshift(`${X2.icon} ${hhmm(s.time)} — ${W.name} ${X2.note} en ${placeName(s, W.at)}.`);
    } else s.second = { who: null };
  }
  if (!s.over && s.time >= s.timeEnd) finish(s, 'huida', null);
}
function finish(s, id, acc, extra = {}) {
  s.over = true;
  s.ending = { id, ...ENDINGS[id], text: endingText(s, id, acc), acc, ...extra };
  s.winner = ENDINGS[id].good ? 0 : null;
  if (s.winner == null) s.winner = 0; // juego cooperativo: el "ganador" es el equipo; las estrellas dicen cómo fue
  s.fx = { id: s.v, type: ENDINGS[id].good ? 'win' : 'bad', text: ENDINGS[id].title, emoji: ENDINGS[id].icon };
}

export function makeMystery(cfg) {
  const X = KINDS[cfg.kind || 'asesinato'];
  return {
  id: cfg.id,
  name: cfg.name,
  icon: cfg.icon,
  color: cfg.color,
  cat: 'misterio',
  minPlayers: 1,
  maxPlayers: 2,
  noFrenzy: true,
  blurb: cfg.blurb,
  options: [
    { id: 'diff', label: '🎓 Dificultad', type: 'choice', def: 2, choices: [{ v: 1, label: '🟢 Aprendiz (más tiempo, 4 sospechosos)' }, { v: 2, label: '🟡 Inspector (5 sospechosos)' }, { v: 3, label: `🔴 Maestro (6 sospechosos, ${X.diff3})` }] },
    { id: 'reloj', label: '🕰️ Reloj', type: 'choice', def: 'normal', choices: [{ v: 'calma', label: '🧘 Sin prisa (el reloj no corre en tu contra)' }, { v: 'normal', label: '🙂 Normal (tiempo de sobra)' }, { v: 'reto', label: '⏱️ Contrarreloj (poco tiempo)' }] },
    { id: 'theme', label: '🗺️ Escenario', type: 'choice', def: 'azar', choices: [{ v: 'azar', label: '🎲 Sorpresa' }, ...Object.entries(cfg.themes).map(([k, t]) => ({ v: k, label: `${t.emoji} ${t.name}` }))] },
  ],
  rules: `
    <p>${cfg.rulesIntro}. Tú investigas (o dos detectives cooperando, cada uno desde su móvil). <b>Cada partida es un caso nuevo</b>: escenario, sospechosos, mentiras y pistas cambian.</p>
    <ul class="ruleicons">
      <li><span>🕰️</span><b>El reloj</b> — todo gasta tiempo: moverte, registrar, preguntar… Si se acaba, ${X.culprit({})} escapa. Al empezar eliges: <b>sin prisa</b>, <b>normal</b> (tiempo de sobra) o <b>contrarreloj</b>.</li>
      <li><span>🔎</span><b>Registra</b> — toca los objetos de cada escenario (desliza para ver todo el lugar). Examina ${X.body.title.toLowerCase().replace('examen de', '').replace('lo que quedó allí', 'el lugar de los hechos').trim()} para saber qué pasó.</li>
      <li><span>🗣️</span><b>Interroga</b> — pregunta dónde estaba cada uno a las 23:00, qué vio y qué relación tenía con el caso.</li>
      <li><span>⚠️</span><b>Contradicciones</b> — si alguien dice estar donde otro estaba y no le vio, ¡miente! Pero ojo: no todos los que mienten son culpables, algunos esconden otros secretos.</li>
      <li><span>🧐</span><b>Observa</b> — fíjate en sus rasgos (tabaco, calzado, perfume, pelo, heridas, mano) y compáralos con los rastros.</li>
      <li><span>🗂️</span><b>Enseña pistas</b> — muéstraselas a un sospechoso: los inocentes con secretos confiesan. ${X.culpritA({}).replace(/^a/, 'A')}, mejor no provocarle a solas y de noche…</li>
      <li><span>⚖️</span><b>Acusa</b> — elige culpable, móvil y ${X.tool}. Según lo que aciertes (y cuándo), hay <b>12 finales</b> diferentes.</li>
    </ul>`,

  setup(n, opts = {}) {
    const o = opts.options || {};
    const diff = +o.diff || 2;
    const seed = (opts.seed ?? Math.floor(Math.random() * 2 ** 31)) >>> 0;
    const c = generateCase(seed, diff, o.theme && o.theme !== 'azar' ? o.theme : null, { themes: cfg.themes, kind: cfg.kind });
    const s = {
      n, v: 0, seed, diff, kind: c.kind, theme: c.theme, themeName: c.themeName, year: c.year, intro: c.intro, title: c.title,
      victim: c.victim, crime: c.crime, weapons: c.weapons,
      places: c.places.map((p) => ({ ...p, visited: p.id === c.crime, objs: p.objs.map((x) => ({ ...x, done: false })) })),
      people: c.people.map((p, i) => ({ ...p, at: c.now[i], alive: true, obs: null, talk: {}, cleared: false, nervous: 0, mark: 0 })),
      loc: c.crime, time: START, timeEnd: c.timeEnd, phase: 'intro', found: [], notes: [], msg: null, flash: null, second: null,
      sec: c.sec, log: [],
    };
    // reloj: 'normal' da casi el doble de tiempo; 'calma' quita el límite
    const reloj = o.reloj || 'normal';
    const mult = reloj === 'reto' ? 1 : 1.8;
    s.timeEnd = reloj === 'calma' ? START + 100000 : START + Math.round((c.timeEnd - START) * mult);
    s.calm = reloj === 'calma';
    if (s.sec.secondAt) s.sec.secondAt = START + Math.round((s.sec.secondAt - START) * (reloj === 'reto' ? 1 : 1.8));
    return s;
  },
  turnOf: () => null,
  actors: (s) => (s.over ? [] : [...Array(s.n).keys()]),
  isOver: (s) => !!s.over,

  // los detectives no ven la solución ni dónde están las pistas
  viewFor(s) {
    if (s.over) return s;
    const { sec, ...pub } = s;
    return pub;
  },

  action(st, seat, a) {
    const s = clone(st);
    s.v++; s.fx = null; s.flash = null;
    if (s.over) fail('El caso está cerrado');
    const sec = s.sec;
    if (a.type === 'start') { s.phase = 'play'; say(s, null, `Llegas a ${placeName(s, s.loc)}. ${KD(s).startTxt(s.victim)} Son las ${hhmm(s.time)}${s.calm ? ': tómate el tiempo que necesites.' : ': tienes hasta las ' + hhmm(s.timeEnd) + '.'}`); return s; }
    if (s.phase !== 'play') fail('Primero abre el expediente');
    if (a.type === 'mark') { const p = s.people[a.p]; if (!p) fail('¿Quién?'); p.mark = (p.mark + 1) % 3; return s; }
    if (a.type === 'go') {
      const p = s.places.find((x) => x.id === a.to);
      if (!p || p.id === s.loc) fail('Ya estás aquí');
      s.loc = p.id; p.visited = true;
      const here = s.people.filter((q) => q.alive && q.at === p.id);
      say(s, null, `${p.name}. ${here.length ? `Aquí ${here.length > 1 ? 'están' : 'está'} ${here.map((q) => `${q.name} (${q.role})`).join(' y ')}.` : 'No hay nadie. Silencio y sombras.'}`);
      tick(s, COST.go);
      return s;
    }
    if (a.type === 'search') {
      const pl = s.places.find((x) => x.id === s.loc);
      const o = pl && pl.objs.find((x) => x.id === a.obj);
      if (!o) fail('Ese objeto no está aquí');
      if (o.done) { say(s, null, `Ya registraste: ${o.label}.`); return s; }
      o.done = true;
      const cid = sec.objClue[o.id];
      if (cid) {
        const c = sec.clues[cid];
        addClue(s, { ...c, place: s.loc });
        say(s, null, `${o.e} ${o.label}: ${c.text}`);
        s.fx = { id: s.v, type: 'clue', obj: o.id, icon: c.icon };
        s.notes.unshift(`${c.icon} ${hhmm(s.time)} — ${c.title}`);
      } else {
        const R = rng(s.seed + o.id.length * 31 + s.v);
        say(s, null, `${o.e} ${o.label}: ${['Nada fuera de lo normal.', 'Polvo y telarañas. Nada útil.', 'Lo registras a fondo… nada.', 'Todo parece en su sitio.', 'Un botón suelto sin importancia.', 'Marcas viejas, de hace semanas. No sirven.', 'Un ratón sale corriendo. Nada más.', 'Una moneda antigua. Bonita, pero no es una pista.'][R.int(8)]}`);
      }
      tick(s, o.body ? COST.body : COST.search);
      return s;
    }
    if (a.type === 'ask' || a.type === 'observe' || a.type === 'show') {
      const i = a.p, P = s.people[i];
      if (!P) fail('¿Con quién?');
      if (!P.alive) fail(`${P.name} ya no puede hablar…`);
      if (P.at !== s.loc) fail(`${P.name} no está aquí`);
      if (a.type === 'observe') {
        if (P.obs) { say(s, i, 'Ya le observaste con detalle.'); return s; }
        P.obs = { ...sec.traits[i] };
        say(s, i, `Le observas con disimulo: ${Object.keys(TRAITS).map((k) => TRAITS[k].seen[P.obs[k]].replace('/a', P.s === 'f' ? 'a' : 'o')).join(', ')}.`);
        tick(s, COST.observe);
        return s;
      }
      if (a.type === 'ask') {
        const q = a.q;
        if (P.talk[q]) { say(s, i, P.talk[q]); return s; }
        let ans;
        const K = sec.killer, isK = i === K, isSec = !!sec.secret[i];
        if (q === 'donde') {
          const where = placeName(s, sec.claim[i]);
          if (isK) ans = sec.killerAlone ? `Estaba en ${where}. ${ao(P, 'Solo', 'Sola')}, leyendo. Nadie puede confirmarlo, pero tampoco desmentirlo.` : `Estaba en ${where}, como casi todos. Pregunte, pregunte.`;
          else if (isSec) ans = `Estaba en ${where}… sí, eso. Allí estuve toda la hora. ¿Por qué lo pregunta?`;
          else {
            const mates = s.people.filter((_, j) => j !== i && j !== K && !sec.secret[j] && sec.was[j] === sec.was[i]).map((m) => m.name);
            ans = `A las 23:00 estaba en ${where}${mates.length ? ` con ${mates.join(' y ')}` : `, ${ao(P, 'solo', 'sola')}`}. Nadie más pasó por allí en toda la hora, se lo aseguro.`;
          }
        } else if (q === 'vio') {
          const crime = placeName(s, s.crime);
          if (isK) { const inn = s.people.findIndex((_, j) => j !== i && !sec.secret[j]); const t = sec.secret.findIndex((x) => x) >= 0 ? sec.secret.findIndex((x) => x) : inn; ans = `Ahora que lo dice… me pareció ver a ${s.people[t].name} rondando por ${crime} a esa hora.`; }
          else if (isSec) ans = `No vi nada. Estaba… ${ao(P, 'ocupado', 'ocupada')} con mis cosas. Nada más.`;
          else if (i === sec.witness) {
            const k = Object.keys(TRAITS).find((t) => !sec.traceAttrs.includes(t) && !['no fuma', 'ninguno', 'ninguna'].includes(sec.traits[K][t])) || sec.traceAttrs[0];
            const phrase = TRAITS[k].seen[sec.traits[K][k]].replace('/a', '');
            ans = `Sí… hacia las 23:00 pasé junto a ${crime} y vi salir una figura a toda prisa. No le vi la cara, pero me fijé en que ${phrase}.`;
            addClue(s, { id: 'testigo', icon: '👁️', kind: 'testigo', title: `Lo que vio ${P.name}`, text: `Una figura salió de ${crime} hacia las 23:00: ${phrase}.`, trait: k, val: sec.traits[K][k], who: i });
          } else {
            const sk = sec.secret.findIndex((x, j) => x && j !== i);
            ans = sk >= 0 && (i + s.seed) % 3 !== 0 ? `Vi a ${s.people[sk].name} salir de ${placeName(s, sec.was[sk])} hacia las once, mirando a todos lados. Muy raro.` : `Oí un golpe sordo hacia ${crime}, poco antes de las once. Pensé que era la tormenta.`;
          }
        } else if (q === 'victima') {
          const own = SELF[sec.motiveOf[i]][(i + s.seed) % 2];
          // cotilleo sobre el móvil de otro (alguien siempre apunta al de verdad)
          const others = s.people.map((_, j) => j).filter((j) => j !== i);
          const tgt = isK ? others[(s.seed + i) % others.length] : (i === sec.witness || (i + s.seed) % 2 === 0) && i !== K ? K : others[(s.seed * 7 + i) % others.length];
          const gm = MOTIVES.find((m) => m.id === sec.motiveOf[tgt]);
          ans = `${own} Aunque si busca a alguien con motivos… ${gm.gossip.replace('{X}', s.people[tgt].name)}`;
        } else fail('Pregunta desconocida');
        P.talk[q] = ans;
        say(s, i, ans);
        tick(s, COST.ask);
        checkContradictions(s);
        return s;
      }
      // enseñar una pista
      const c = s.found.find((x) => x.id === a.clue);
      if (!c) fail('No tienes esa pista');
      const K = sec.killer;
      let ans;
      if (sec.secret[i] && !P.cleared && ((c.kind === 'secreto' && c.who === i) || (c.kind === 'contradiccion' && c.who === i))) {
        const sc = SECRETS.find((x) => x.id === sec.secret[i]);
        P.cleared = true;
        ans = `${sc.conf} A las 23:00 estaba en ${placeName(s, sec.was[i])}.`;
        addClue(s, { id: `conf${i}`, icon: '🗝️', kind: 'confesion', title: `Secreto de ${P.name}`, text: `${P.name} confiesa que ${sc.text}. A las 23:00 estaba en ${placeName(s, sec.was[i])}: por eso mintió.`, who: i });
        s.notes.unshift(`🗝️ ${hhmm(s.time)} — ${P.name} confiesa su secreto.`);
      } else if (i === K) {
        const relevant = (c.kind === 'contradiccion' && c.who === K) || ((c.kind === 'rastro' || c.kind === 'testigo') && c.val === sec.traits[K][c.trait]) || (c.kind === 'documento' && c.who === K && !c.old) || c.kind === 'arma';
        if (!relevant) ans = SHRUG[(s.v + i) % SHRUG.length];
        else {
          P.nervous++;
          const haveAll = s.found.some((x) => x.id === 'movil') && s.found.some((x) => x.id === 'arma') && sec.traceAttrs.every((_, j) => s.found.some((x) => x.id === `tr${j}`));
          if (haveAll && c.id === 'movil') { say(s, i, '«…Basta. Basta ya. Sí. Fui yo.»'); tick(s, COST.show); if (!s.over) finish(s, 'confesion', i); return s; }
          const late = (s.time - START) / (s.timeEnd - START) > 0.55;
          if (P.nervous >= 2 && late) {
            say(s, i, '«Se acabó, inspector…» Se apagan las velas de golpe.');
            tick(s, COST.show);
            if (!s.over) finish(s, s.n >= 2 ? 'infraganti' : 'emboscada', i);
            return s;
          }
          ans = NERVOUS[(P.nervous + s.seed) % NERVOUS.length] + (late ? ' Te lanza una mirada helada… Mejor no provocarle más a solas.' : '');
        }
      } else if (c.kind === 'documento' && c.who === i && c.old) ans = 'Eso es agua pasada, inspector. Se arregló hace años, puede comprobarlo.';
      else if ((c.kind === 'rastro' || c.kind === 'testigo') && c.val === sec.traits[i][c.trait]) ans = 'Sí, coincide conmigo… y con más gente en esta casa, no lo olvide.';
      else ans = SHRUG[(s.v + i) % SHRUG.length];
      say(s, i, ans);
      tick(s, COST.show);
      return s;
    }
    if (a.type === 'accuse') {
      const i = a.p;
      if (!s.people[i]) fail('Elige a quién acusas');
      if (!a.motive || !a.weapon) fail(`Elige también el móvil y ${KD(s).tool === 'arma' ? 'el arma' : KD(s).tool === 'método' ? 'el método' : 'la herramienta'}`);
      const K = sec.killer;
      const okM = a.motive === sec.motive, okW = a.weapon === sec.weapon;
      let id;
      if (i === K) id = s.second && s.second.who != null ? (okM && okW ? 'amarga' : okM || okW ? (okM ? 'sinarma' : 'sinmovil') : 'absuelto') : okM && okW ? 'brillante' : okM ? 'sinarma' : okW ? 'sinmovil' : 'absuelto';
      else if (s.second && s.second.who != null) id = 'panico';
      else if (sec.secret[i]) id = 'secreto';
      else id = 'inocente';
      finish(s, id, i, { accM: a.motive, accW: a.weapon });
      return s;
    }
    fail('Acción desconocida');
  },

  // la máquina (también sirve para las pruebas): investiga un poco al azar y acaba acusando
  bot(s, seat) {
    if (s.over) return null;
    if (s.phase === 'intro') return { type: 'start' };
    const r = Math.random();
    const elapsed = (s.time - START) / (s.timeEnd - START);
    if (elapsed > 0.75 || r < 0.02) {
      const sec = s.sec;
      const smart = sec && Math.random() < 0.5;
      return { type: 'accuse', p: smart ? sec.killer : Math.floor(Math.random() * s.people.length), motive: smart ? sec.motive : MOTIVES[Math.floor(Math.random() * MOTIVES.length)].id, weapon: smart ? sec.weapon : s.weapons[Math.floor(Math.random() * s.weapons.length)] };
    }
    const pl = s.places.find((p) => p.id === s.loc);
    const todo = pl.objs.filter((o) => !o.done);
    const here = s.people.map((p, i) => i).filter((i) => personAt(s, i));
    if (here.length && r < 0.4) {
      const i = here[Math.floor(Math.random() * here.length)];
      const qs = ['donde', 'vio', 'victima'].filter((q) => !s.people[i].talk[q]);
      if (qs.length) return { type: 'ask', p: i, q: qs[0] };
      if (!s.people[i].obs) return { type: 'observe', p: i };
      if (s.found.length) return { type: 'show', p: i, clue: s.found[Math.floor(Math.random() * s.found.length)].id };
    }
    if (todo.length && r < 0.75) return { type: 'search', obj: todo[Math.floor(Math.random() * todo.length)].id };
    const others = s.places.filter((p) => p.id !== s.loc);
    return { type: 'go', to: others[Math.floor(Math.random() * others.length)].id };
  },
  botDelay: () => 2500,

  demo() {
    const s = this.setup(1, { seed: 1234, options: { diff: 1, theme: Object.keys(cfg.themes)[0] } });
    const body = `${s.crime}:body`;
    const other = s.places.find((p) => p.id !== s.crime);
    const who = s.people.findIndex((p) => p.at === other.id);
    const steps = [
      { say: 'Cada partida es un caso nuevo. Lees el expediente: víctima, lugar, sospechosos…', wait: 3500 },
      { say: 'Empiezas en el lugar de los hechos.', seat: 0, a: { type: 'start' }, wait: 2500 },
      { say: 'Toca los objetos para registrarlos. Empieza por el lugar de los hechos: te dice cómo se hizo.', seat: 0, a: { type: 'search', obj: body }, wait: 3500 },
      { say: 'Desde el mapa vas a otros lugares. Cada acción gasta tiempo del reloj.', seat: 0, a: { type: 'go', to: other.id }, wait: 3000 },
    ];
    if (who >= 0) steps.push({ say: 'Interroga a los sospechosos: ¿dónde estaba a las 23:00?', seat: 0, a: { type: 'ask', p: who, q: 'donde' }, wait: 4000 });
    steps.push({ say: 'Busca contradicciones, observa rasgos y, cuando lo tengas claro, ⚖️ acusa. ¡Hay 12 finales!', wait: 3500 });
    return { state: s, steps };
  },

  render(el, s, ctx) {
    ctx.sound(s.over ? 'music:final' : `music:${TH(s).music || s.theme}`);
    const ui = ctx.ui;
    const canAct = ctx.mySeat != null && !s.over;
    if (s.over) return renderEnd(el, s, ctx);
    if (s.phase === 'intro') return renderIntro(el, s, ctx, canAct);
    const pl = s.places.find((p) => p.id === s.loc);
    const L = sceneLayers(pl);
    const wx = TH(s).weather || WEATHER[s.theme];
    const pct = Math.min(100, ((s.time - START) / (s.timeEnd - START)) * 100);
    const objs = pl.objs.map((o) => {
      const sc = [0.72, 0.86, 1][o.d], bottom = [40, 25, 8][o.d];
      return `<button class="mobj d${o.d} ${o.done ? 'done' : ''} ${o.body && o.lying !== false ? 'body' : o.body ? 'evid' : ''}" data-obj="${o.id}" style="left:${o.x}%;bottom:${bottom}%;--sc:${sc}"><span class="me">${o.body && o.lying !== false ? '' : o.e}</span>${o.body && o.lying !== false ? `<span class="mbody">${o.e}</span>` : ''}<small>${esc(o.label)}${o.done ? ' ✓' : ''}</small></button>`;
    }).join('');
    const here = s.people.map((p, i) => i).filter((i) => personAt(s, i));
    const ppl = here.map((i, k) => {
      const P = s.people[i];
      const x = here.length === 1 ? 30 : [22, 72][k];
      return `<button class="mperson ${ui.mt === i ? 'on' : ''}" data-person="${i}" style="left:${x}%">${personSVG(P)}<small>${esc(P.name)}</small></button>`;
    }).join('');
    const msg = s.msg ? `<div class="mmsg">${s.msg.who != null ? `<span class="mmface">${s.people[s.msg.who].face}</span>` : '<span class="mmface">🕵️</span>'}<p>${s.msg.who != null ? `<b>${esc(s.people[s.msg.who].name)}:</b> «${esc(s.msg.text)}»` : esc(s.msg.text)}</p></div>` : '';
    // panel de abajo: conversación o mapa
    let panel = '';
    if (ui.mt != null && here.includes(ui.mt)) {
      const i = ui.mt, P = s.people[i];
      const qs = [['donde', '📍 ¿Dónde estaba a las 23:00?'], ['vio', '👁️ ¿Vio u oyó algo raro?'], ['victima', KD(s).relQ]];
      panel = `<div class="mtalk"><div class="mthead"><span class="mtface">${P.face}</span><div><b>${esc(P.name)}</b><small>${esc(P.role)}${P.cleared ? ' · 🗝️ secreto confesado' : ''}</small></div><button class="mx" data-close>✖</button></div>
        <div class="mqs">${qs.map(([q, t]) => `<button class="mq ${P.talk[q] ? 'asked' : ''}" data-ask="${q}" ${canAct ? '' : 'disabled'}>${t}${P.talk[q] ? ' ✓' : ` <i>${COST.ask}′</i>`}</button>`).join('')}
        <button class="mq" data-observe ${canAct ? '' : 'disabled'}>🧐 Observar sus rasgos${P.obs ? ' ✓' : ` <i>${COST.observe}′</i>`}</button>
        <button class="mq show" data-showlist ${canAct && s.found.length ? '' : 'disabled'}>🗂️ Enseñarle una pista <i>${COST.show}′</i></button></div>
        ${ui.showList ? `<div class="mclues pick">${s.found.map((c) => `<button data-show="${c.id}"><span>${c.icon}</span><b>${esc(c.title)}</b></button>`).join('')}</div>` : ''}</div>`;
    } else {
      panel = `<div class="mmap">${s.places.map((p) => {
        const faces = p.visited ? s.people.filter((q) => q.alive && q.at === p.id).map((q) => q.face).join('') : '❔';
        return `<button class="mplace ${p.id === s.loc ? 'here' : ''} ${p.id === s.crime ? 'crime' : ''}" data-go="${p.id}" ${canAct && p.id !== s.loc ? '' : 'disabled'}><b>${p.id === s.crime ? '🩸 ' : ''}${esc(p.name)}</b><span>${faces || '·'}</span></button>`;
      }).join('')}</div><p class="mhint">🚶 Moverse: ${COST.go}′ · 🔎 Registrar: ${COST.search}′ · ↔️ Desliza el escenario para verlo entero</p>`;
    }
    el.innerHTML = `<div class="mgame">
      <div class="mhud"><div class="mclock"><b>🕰️ ${hhmm(s.time)}</b><div class="mbar"><i style="width:${pct}%"></i></div><small>${s.calm ? '🧘 sin prisa' : `🚓 ${hhmm(s.timeEnd)}`}</small></div>
        <button class="mbtn" data-book>📓 <b>${s.found.length}</b></button><button class="mbtn acc" data-accuse ${canAct ? '' : 'disabled'}>⚖️ Acusar</button></div>
      <div class="mloc">${pl.out ? '🌙' : '🕯️'} ${esc(pl.name)}${pl.id === s.crime ? ` · <span class="mred">${s.kind === 'asesinato' || !s.kind ? 'escena del crimen' : 'lugar de los hechos'}</span>` : ''}</div>
      <div class="mframe"><div class="mscene ${pl.out ? 'out' : ''}"><div class="mstage">
        <div class="mlayer mback">${L.back}</div><div class="mlayer mmid">${L.mid}</div>
        ${ppl}${objs}<div class="mdust">${DUST}</div><div class="mfog"></div><div class="mfog f2"></div>${wx && pl.out ? `<div class="mweather ${wx}"></div>` : ''}<div class="mlayer mfront">${L.front}</div></div></div><div class="mgrade th-${s.theme}"></div>${s.theme === 'mansion' ? '<div class="mlightning"></div>' : ''}</div>
      ${msg}${panel}</div>
      ${ui.book ? bookHTML(s, ctx) : ''}${ui.acc ? accuseHTML(s, ctx) : ''}`;
    // paralaje: el fondo se mueve más despacio que el primer plano
    const sc = el.querySelector('.mscene');
    if (sc) {
      const back = sc.querySelector('.mback'), mid = sc.querySelector('.mmid'), front = sc.querySelector('.mfront');
      const par = () => { const x = sc.scrollLeft; back.style.transform = `translateX(${x * 0.45}px)`; mid.style.transform = `translateX(${x * 0.15}px)`; front.style.transform = `translateX(${-x * 0.22}px)`; ui.mscroll = x; };
      sc.addEventListener('scroll', par, { passive: true });
      requestAnimationFrame(() => { if (ui.mlocKey === s.loc && ui.mscroll != null) sc.scrollLeft = ui.mscroll; else { sc.scrollLeft = (sc.scrollWidth - sc.clientWidth) / 2; ui.mlocKey = s.loc; } par(); });
    }
    const on = (sel, f) => el.querySelectorAll(sel).forEach((b) => { b.onclick = (e) => { e.stopPropagation(); f(b); }; });
    on('[data-obj]', (b) => { if (canAct) ctx.send({ type: 'search', obj: b.dataset.obj }); });
    on('[data-person]', (b) => { ui.mt = +b.dataset.person; ui.showList = false; ctx.rerender(); });
    on('[data-close]', () => { ui.mt = null; ui.showList = false; ctx.rerender(); });
    on('[data-ask]', (b) => ctx.send({ type: 'ask', p: ui.mt, q: b.dataset.ask }));
    on('[data-observe]', () => ctx.send({ type: 'observe', p: ui.mt }));
    on('[data-showlist]', () => { ui.showList = !ui.showList; ctx.rerender(); });
    on('[data-show]', (b) => { ui.showList = false; ctx.send({ type: 'show', p: ui.mt, clue: b.dataset.show }); });
    on('[data-go]', (b) => { ui.mt = null; ctx.send({ type: 'go', to: b.dataset.go }); });
    on('[data-book]', () => { ui.book = ui.book ? null : 'pistas'; ctx.rerender(); });
    on('[data-accuse]', () => { ui.acc = { p: null, m: null, w: null }; ctx.rerender(); });
    bindOverlays(el, s, ctx);
    if (s.flash && ui.mflash !== s.flash.id) { ui.mflash = s.flash.id; ctx.toast(s.flash.text); }
  },

  async animate(f, el, ctx) {
    if (f.type === 'clue') {
      const o = el.querySelector(`[data-obj="${f.obj}"]`);
      ctx.sound('special');
      if (o) { const r = o.getBoundingClientRect(); ctx.fx.sparkle(r.left + r.width / 2, r.top + r.height / 2, '#ffd43b', 22); ctx.fx.emojiRain(r.left + r.width / 2, r.top, f.icon, 3, { up: true, speed: 2.4, size: 26 }); }
    }
  },
  };
}

export default makeMystery({
  id: 'misterio', name: 'Crimen en la niebla', icon: '🕵️', color: '#3b2f5c', kind: 'asesinato', themes: THEMES,
  blurb: 'Aventura de investigación: un asesinato distinto en cada partida. Registra los escenarios, interroga a los testigos, caza sus mentiras y acusa antes del amanecer. 12 finales.',
  rulesIntro: 'Se ha cometido un asesinato en la Inglaterra victoriana',
});

// ---------- pantallas ----------
function renderIntro(el, s, ctx, canAct) {
  const T = TH(s), X = KD(s);
  el.innerHTML = `<div class="mgame"><div class="mfile">
    <div class="mstamp">CONFIDENCIAL</div>
    <h2>📁 ${esc(s.title)}</h2>
    <p class="msub">${T.emoji} ${esc(s.themeName)} · ${s.year} · ${DIFF[s.diff].name}</p>
    <p class="mintro">${esc(s.intro)}</p>
    <div class="mvictim"><span>${X.victimIcon}</span><div><b>${X.victimTitle}: ${esc(s.victim.name)}</b><small>${esc(s.victim.role)}. ${X.found(s.victim)} <b>${esc(placeName(s, s.crime))}</b>. Hora aproximada: 23:00.</small></div></div>
    <h3>👥 Sospechosos</h3>
    <div class="msus">${s.people.map((p) => `<div class="msu" style="--c:${p.coat}"><span>${p.face}</span><b>${esc(p.name)}</b><small>${esc(p.role)}</small></div>`).join('')}</div>
    <h3>${X.toolsTitle}</h3>
    <p class="mweap">${s.weapons.map((w) => `<span>${esc(w)}</span>`).join('')}</p>
    <p class="mintro small">🕰️ Son las ${hhmm(s.time)}. ${s.calm ? 'Sin prisa: el reloj solo cuenta cuánto tardas, nadie va a escapar.' : `A las ${hhmm(s.timeEnd)} llegará la policía… y ${X.culprit({})} aprovechará para escapar si no lo has resuelto.`} ${s.n > 1 ? '🤝 Investigáis en equipo: cualquiera de los dos puede actuar.' : ''}</p>
    ${canAct ? '<button class="btn big c2 pulse" data-start>🔎 Empezar la investigación</button>' : ''}
  </div></div>`;
  const b = el.querySelector('[data-start]'); if (b) b.onclick = () => ctx.send({ type: 'start' });
}

function traitChips(obs) {
  if (!obs) return '<i class="mdim">sin observar</i>';
  return Object.keys(TRAITS).map((k) => `<span title="${TRAITS[k].name}">${TRAITS[k].icon}${esc(obs[k])}</span>`).join('');
}
function bookHTML(s, ctx) {
  const tab = ctx.ui.book;
  const tabs = [['pistas', `🔎 Pistas (${s.found.length})`], ['gente', '👥 Sospechosos'], ['dichos', '🗣️ Declaraciones'], ['caso', '📁 Caso']];
  let body = '';
  if (tab === 'pistas') {
    // rastros del asesino: qué sospechosos (observados) encajan
    const traces = s.found.filter((c) => (c.kind === 'rastro' || c.kind === 'testigo') && c.trait);
    body = s.found.length ? s.found.map((c) => {
      let fit = '';
      if (c.trait) { const who = s.people.filter((p) => p.obs && p.obs[c.trait] === c.val); fit = `<div class="mfit">Encaja: ${who.length ? who.map((p) => `${p.face} ${esc(p.name)}`).join(', ') : '<i>nadie observado aún</i>'}</div>`; }
      return `<div class="mclue k-${c.kind}"><span>${c.icon}</span><div><b>${esc(c.title)}</b><p>${esc(c.text)}</p>${fit}</div></div>`;
    }).join('') : '<p class="mdim">Aún no has encontrado nada. Registra los escenarios y habla con todos.</p>';
    if (traces.length > 1) {
      const all = s.people.filter((p) => p.alive || true).filter((p) => p.obs && traces.every((c) => p.obs[c.trait] === c.val));
      body = `<div class="mclue k-sum"><span>🧩</span><div><b>Encajan con TODOS los rastros</b><p>${all.length ? all.map((p) => `${p.face} ${esc(p.name)}`).join(', ') : 'Ningún sospechoso observado encaja con todos. Observa a más gente.'}</p></div></div>` + body;
    }
  } else if (tab === 'gente') {
    body = s.people.map((p, i) => `<div class="mperrow ${p.mark === 1 ? 'sus' : p.mark === 2 ? 'out' : ''} ${p.alive ? '' : 'dead'}"><span class="mpf">${p.face}</span><div><b>${esc(p.name)}</b> <small>${esc(p.role)}${p.alive ? '' : ' · 💀'}${p.cleared ? ' · 🗝️' : ''}${s.found.some((c) => c.id === `contra${i}`) ? ' · ⚠️ mintió' : ''}</small><div class="mtr">${traitChips(p.obs)}</div></div><button class="mmark" data-mark="${i}">${['❔', '🎯', '✖️'][p.mark]}</button></div>`).join('') + '<p class="mdim">Toca ❔ para marcar: 🎯 sospechoso · ✖️ descartado (lo ve también tu compañero).</p>';
  } else if (tab === 'dichos') {
    const labels = { donde: '📍', vio: '👁️', victima: '💬' };
    body = s.people.filter((p) => Object.keys(p.talk).length).map((p) => `<div class="mclue"><span>${p.face}</span><div><b>${esc(p.name)}</b>${Object.entries(p.talk).map(([q, t]) => `<p>${labels[q]} «${esc(t)}»</p>`).join('')}</div></div>`).join('') || '<p class="mdim">Todavía no has interrogado a nadie.</p>';
  } else {
    const gone = new Set(s.found.filter((c) => c.kind === 'descarte').map((c) => c.weapon));
    const real = s.found.find((c) => c.kind === 'arma');
    body = `<div class="mclue"><span>${KD(s).victimIcon}</span><div><b>${esc(s.victim.name)}</b><p>${esc(s.victim.role)}. ${KD(s).when} en ${esc(placeName(s, s.crime))}.</p></div></div>
      <div class="mclue"><span>${KD(s).toolIcon}</span><div><b>${KD(s).toolsTitle.replace(/^\S+ /, '')}</b><p>${s.weapons.map((w) => `<span class="mw ${gone.has(w) ? 'x' : ''} ${real && real.weapon === w ? 'ok' : ''}">${esc(w)}</span>`).join(' ')}</p></div></div>
      <div class="mclue"><span>📜</span><div><b>Diario</b>${s.notes.slice(0, 12).map((n) => `<p>${esc(n)}</p>`).join('') || '<p class="mdim">—</p>'}</div></div>`;
  }
  return `<div class="mover"><div class="mbook"><div class="mbtabs">${tabs.map(([k, t]) => `<button class="${tab === k ? 'on' : ''}" data-btab="${k}">${t}</button>`).join('')}<button class="mx" data-bclose>✖</button></div><div class="mbbody">${body}</div></div></div>`;
}
function accuseHTML(s, ctx) {
  const A = ctx.ui.acc;
  return `<div class="mover"><div class="mbook macc"><div class="mbtabs"><b>⚖️ Acusación final</b><button class="mx" data-aclose>✖</button></div><div class="mbbody">
    <p class="mdim">Cuidado: solo hay una oportunidad. Según lo que aciertes, el final será uno u otro.</p>
    <h4>¿Quién lo hizo?</h4><div class="mpick">${s.people.map((p, i) => `<button class="${A.p === i ? 'on' : ''}" data-ap="${i}"><span>${p.face}</span>${esc(p.name)}</button>`).join('')}</div>
    <h4>¿Por qué?</h4><div class="mpick">${MOTIVES.map((m) => `<button class="${A.m === m.id ? 'on' : ''}" data-am="${m.id}"><span>${m.icon}</span>${esc(m.name)}</button>`).join('')}</div>
    <h4>${KD(s).toolQ}</h4><div class="mpick">${s.weapons.map((w) => `<button class="${A.w === w ? 'on' : ''}" data-aw="${esc(w)}">${esc(w)}</button>`).join('')}</div>
    <button class="btn big c2" data-adone ${A.p != null && A.m && A.w ? '' : 'disabled'}>⚖️ ¡Acuso!</button></div></div></div>`;
}
function bindOverlays(el, s, ctx) {
  const ui = ctx.ui;
  const on = (sel, f) => el.querySelectorAll(sel).forEach((b) => { b.onclick = (e) => { e.stopPropagation(); f(b); }; });
  on('[data-btab]', (b) => { ui.book = b.dataset.btab; ctx.rerender(); });
  on('[data-bclose]', () => { ui.book = null; ctx.rerender(); });
  on('[data-mark]', (b) => ctx.send({ type: 'mark', p: +b.dataset.mark }));
  on('[data-aclose]', () => { ui.acc = null; ctx.rerender(); });
  on('[data-ap]', (b) => { ui.acc.p = +b.dataset.ap; ctx.rerender(); });
  on('[data-am]', (b) => { ui.acc.m = b.dataset.am; ctx.rerender(); });
  on('[data-aw]', (b) => { ui.acc.w = b.dataset.aw; ctx.rerender(); });
  on('[data-adone]', () => { const A = ui.acc; ui.acc = null; ctx.send({ type: 'accuse', p: A.p, motive: A.m, weapon: A.w }); });
}
function renderEnd(el, s, ctx) {
  const E = s.ending, sec = s.sec;
  const K = s.people[sec.killer];
  const mv = MOTIVES.find((m) => m.id === sec.motive);
  const L = sceneLayers(s.places.find((p) => p.id === s.crime));
  const secrets = s.people.map((p, i) => (sec.secret[i] ? `<p>🗝️ ${esc(p.name)} mintió porque ${esc(SECRETS.find((x) => x.id === sec.secret[i]).text)}.</p>` : '')).join('');
  el.innerHTML = `<div class="mgame"><div class="mend ${E.good ? 'good' : 'bad'}">
    <div class="mendart">${L.back}<div class="mendicon">${E.icon}</div></div>
    <div class="mstars">${'★'.repeat(E.stars)}${'☆'.repeat(3 - E.stars)}</div>
    <h2>${esc(E.title)}</h2>
    <p class="mstory">${esc(E.text)}</p>
    <div class="mtruth"><h3>📜 La verdad</h3>
      <p><b>${K.face} ${esc(K.name)}</b> (${esc(K.role)}) ${esc(KD(s).did(s.victim))} en ${esc(placeName(s, s.crime))} con <b>${esc(sec.weapon)}</b>. Móvil: <b>${mv.icon} ${esc(mv.name)}</b> — ${esc((KD(s).fix || String)(mv.why))}.</p>
      <p>Dijo que estaba en ${esc(placeName(s, sec.claim[sec.killer]))}. Mentía.</p>${secrets}
      <p class="mdim">Pistas encontradas: ${s.found.length} · Hora final: ${hhmm(Math.min(s.time, s.timeEnd))}${s.calm ? ' (sin prisa)' : ''}</p></div>
    <p class="mdim">Final ${Object.keys(ENDINGS).indexOf(E.id) + 1} de 12. ¿Los descubrirás todos?</p>
  </div></div>`;
}
