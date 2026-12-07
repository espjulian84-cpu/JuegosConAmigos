import { clone, esc, fail } from '../util.js';
import { generateCase, DIFF, START, rng } from './misterio-gen.js';
import { THEMES, ALL_THEMES, MOTIVES, SECRETS, TRAITS } from './misterio-data.js';
import { KINDS } from './misterio-kinds.js';
import { sceneLayers, personSVG } from './misterio-scene.js';
import { propSVG, propSize, lookText, markSVG } from './misterio-props.js';

// Crimen en la niebla: aventura de investigación (1 o 2 detectives, cooperando).
// Cada partida es un caso nuevo generado al azar. Hay que registrar los escenarios, interrogar
// a los testigos, cazar contradicciones y acusar antes del amanecer. 14 finales distintos.

// motas de polvo flotando en la luz y tiempo atmosférico según el escenario
const DUST = Array.from({ length: 22 }, (_, i) => `<i style="left:${(i * 37) % 100}%;top:${(i * 53) % 90}%;animation-delay:-${(i * 1.7) % 9}s;animation-duration:${7 + (i % 5) * 2}s"></i>`).join('');
const WEATHER = { mansion: 'rain', opera: 'rain', barco: 'rain', tren: 'snow', balneario: 'snow' };
const KD = (s) => KINDS[s.kind || 'asesinato'];
const TH = (s) => ALL_THEMES[s.theme] || {};
const COST = { go: 10, search: 10, body: 15, ask: 5, observe: 10, show: 10, lens: 5 };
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
  victima: { stars: 0, icon: '⚰️', title: 'La siguiente víctima eras tú', good: false },
  sobornado: { stars: 0, icon: '💰', title: 'Comprado', good: false },
};
function endingText(s, id, acc) {
  const sec = s.sec, K = s.people[sec.killer], V = s.victim, X = KD(s);
  const mv = MOTIVES.find((m) => m.id === sec.motive);
  const crime = placeName(s, s.crime);
  const A = acc != null ? s.people[acc] : null;
  const T = {
    brillante: () => `Reúnes a todos en ${crime}. Pista a pista, desmontas la mentira de ${K.name}: el rastro, la coartada imposible, ${sec.weapon}… ${K.name} se derrumba. ${X.happy(V)}`,
    confesion: () => `Pones las pruebas sobre la mesa, una detrás de otra. ${K.name} intenta sonreír, pero le tiembla la voz. «Sí… fui yo. ${cap(mv.why)}. No podía permitirlo». Una confesión completa antes de que nadie más saliera herido. ${X.happy(V)}`,
    infraganti: () => s.n < 2 ? `Tu trampa funciona: pillas a ${K.name} con las manos en la masa en plena noche. Tus gritos despiertan a todos y entre varios ${ao(K, 'lo', 'la')} reducís. ¡No hay mejor prueba que pillar ${X.culpritA(K)} así! ${X.happy(V)}` : `${K.name} se abalanza sobre ti en la oscuridad… pero tu compañero de investigación estaba al acecho. Entre los dos ${ao(K, 'lo', 'la')} reducís en el suelo. ¡No hay mejor prueba que pillar ${X.culpritA(K)} con las manos en la masa! ${X.happy(V)}`,
    amarga: () => `Aciertas en todo y ${K.name} acaba entre rejas. Pero llegaste tarde para evitar ${X.loss}… y eso te quitará el sueño muchas noches.`,
    sinmovil: () => `El juez condena a ${K.name}, aunque tu explicación del motivo no convenció a nadie. El verdadero motivo salió después: ${mv.why}.`,
    sinarma: () => `${K.name} es ${ao(K, 'el culpable', 'la culpable')} y el motivo era el correcto… pero te equivocaste de ${X.tool}. Con una investigación tan coja, el juicio será largo y difícil.`,
    absuelto: () => `Señalaste a ${K.name}, pero sin motivo ni ${X.tool}, el abogado defensor destroza tu caso. ${K.name} sale del juzgado sonriendo… y te guiña un ojo. Sabes que fue ${ao(K, 'él', 'ella')}, y ${ao(K, 'él', 'ella')} sabe que lo sabes.`,
    secreto: () => A ? `Acusas a ${A.name}. Al registrar sus cosas aparece su secreto: ${SECRETS.find((x) => x.id === sec.secret[acc]).text}. Escándalo en todos los periódicos… pero no era ${X.culprit(A)}. Mientras tanto, ${K.name} desaparece sin dejar rastro.` : '',
    inocente: () => A ? `${A.name} es ${ao(A, 'detenido', 'detenida')} entre gritos de «¡Soy inocente!». Tenía razón. Meses después, una carta anónima llega a tu despacho: «Gracias por su ayuda, inspector. Firmado: ${K.first[0]}.» Era ${K.name}.` : '',
    huida: () => `Sale el sol y la niebla se levanta. Cuando la policía por fin llega, falta alguien: ${K.name} ha huido durante la noche. Nunca más se supo de ${ao(K, 'él', 'ella')}.${X.escape(V)}`,
    emboscada: () => `Provocaste a ${K.name} a solas y de noche. Un error de principiante. Un golpe en la nuca… y todo se vuelve negro. Despiertas horas después: ${K.name} ha escapado.${X.escape(V)}`,
    panico: () => `Te equivocaste de culpable, y ${X.panic}. El pánico se apodera de todos… y ${K.name} sigue suelto.`,
    victima: () => X.victimEnd.text(K, V),
    sobornado: () => `Aceptas el sobre. Esa misma noche das el caso por cerrado «por falta de pruebas». Con el dinero te compras un abrigo nuevo… pero cada vez que te lo pones, te acuerdas de ${V.name}. ${A && acc === sec.killer ? `${K.name} te lo agradecerá siempre.` : `Lo peor: ${A ? A.name : 'quien te pagó'} solo quería tapar un secreto. ${K.name} se fue de rositas.`}`,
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
  maybeEvent(s);
}
function finish(s, id, acc, extra = {}) {
  s.over = true;
  s.event = null;
  s.ending = { id, ...ENDINGS[id], ...(id === 'victima' ? { icon: KD(s).victimEnd.icon, title: KD(s).victimEnd.title } : {}), text: endingText(s, id, acc), acc, ...extra };
  s.winner = ENDINGS[id].good ? 0 : null;
  if (s.winner == null) s.winner = 0; // juego cooperativo: el "ganador" es el equipo; las estrellas dicen cómo fue
  s.fx = { id: s.v, type: ENDINGS[id].good ? 'win' : 'bad', text: s.ending.title, emoji: s.ending.icon };
}

// ---------- situaciones con decisiones (como en los librojuegos) ----------
// Aparecen a ciertas horas; según lo que elijas, ganas una pista, pierdes tiempo… o el caso acaba mal.
const seenTxt = (k, v) => TRAITS[k].seen[v];
function giveTrait(s, R, how) {
  const sec = s.sec, K = sec.killer;
  const known = new Set(s.found.filter((c) => c.trait).map((c) => c.trait));
  const ks = Object.keys(TRAITS).filter((k) => !known.has(k));
  const k = ks.length ? ks[R.int(ks.length)] : Object.keys(TRAITS)[R.int(6)];
  const val = sec.traits[K][k];
  const id = `ev_${k}`;
  addClue(s, { id, icon: TRAITS[k].icon, kind: 'testigo', title: `Un detalle: ${TRAITS[k].name.toLowerCase()}`, text: `${how} Te fijas en un detalle: esa persona ${seenTxt(k, val)}.`, trait: k, val });
  s.notes.unshift(`${TRAITS[k].icon} ${hhmm(s.time)} — ${how}`);
  return `${how} Te fijas en un detalle: esa persona ${seenTxt(k, val)}. (Apuntado en la libreta)`;
}
function queue(s, id, delay) {
  const q = s.sec.evq || (s.sec.evq = []);
  q.push({ id, at: s.time + delay });
  q.sort((a, b) => a.at - b.at);
}
const flag = (s) => s.flags || (s.flags = {});
const risk = (s) => (flag(s).hurt ? 0.15 : 0) + (flag(s).ignored ? 0.1 : 0);
// peligro: si pediste protección, te salva una vez
function danger(s, who) {
  if (flag(s).guard) { s.flags.guard = false; say(s, null, '¡Un golpe en la oscuridad… pero el guardia que pediste aparece justo a tiempo y la sombra huye! Te has librado por los pelos.'); return; }
  finish(s, 'victima', who);
}
const EVENTS = {
  sombra: {
    build: (s) => ({ icon: '👤', text: `Una sombra cruza al fondo de ${placeName(s, s.loc)} y se escabulle por una puerta. Nadie más parece haberla visto.`, opts: [['seguir', '🏃 Seguirla en la oscuridad'], ['gritar', '📣 Dar la voz de alarma'], ['nada', '🤷 Dejarla ir y seguir a lo tuyo']] }),
    resolve(s, o, R) {
      const late = (s.time - START) / (s.timeEnd - START);
      if (o === 'seguir') { tick(s, 15); if (s.n === 1 && s.diff >= 2 && R() < 0.22 + late * 0.3 + risk(s)) return danger(s, null); queue(s, 'registro', 35); return say(s, null, giveTrait(s, R, 'La sigues por pasillos y escaleras hasta que la pierdes de vista.')); }
      if (o === 'gritar') { tick(s, 5); queue(s, 'panico', 30); return R() < 0.5 ? say(s, null, giveTrait(s, R, 'Con el revuelo, alguien alcanza a verla huir.')) : say(s, null, 'Todos salen alarmados… pero la sombra ya no está. Al menos ahora saben que vigilas.'); }
      return say(s, null, 'La sombra se pierde en la noche. Quizá era importante… nunca lo sabrás.');
    },
  },
  nota: {
    build: (s) => ({ icon: '✉️', text: `Alguien desliza una nota bajo la puerta: «Deje de husmear o será ${KD(s).threat}».`, opts: [['guardar', '🎒 Guardarla en la mochila'], ['ensenar', '📢 Enseñársela a todos'], ['romper', '🔥 Romperla: no te asustan']] }),
    resolve(s, o, R) {
      const sec = s.sec, K = sec.killer;
      if (o === 'guardar') {
        const v = sec.traits[K].mano;
        addClue(s, { id: 'ev_nota', icon: '✉️', kind: 'testigo', title: 'Nota amenazante', text: `«Deje de husmear o será ${KD(s).threat}». La letra se inclina ${v === 'zurda' ? 'hacia la izquierda: la escribió una mano zurda' : 'hacia la derecha: la escribió una mano diestra'}.`, trait: 'mano', val: v });
        queue(s, 'nota2', 45);
        return say(s, null, 'La guardas con cuidado. Mirándola de cerca, la caligrafía dice mucho de quien la escribió. (En la mochila)');
      }
      if (o === 'ensenar') {
        tick(s, 10);
        if (sec.secondAt && !s.second) sec.secondAt = Math.max(s.time + 15, sec.secondAt - 30);
        queue(s, 'panico', 25);
        const mv = MOTIVES.find((m) => m.id === sec.motive);
        const g = s.people.findIndex((p, i) => i !== K && p.alive);
        addClue(s, { id: 'ev_rumor', icon: '🗣️', kind: 'rumor', title: 'Un rumor', text: `${s.people[g].name} se acerca en voz baja: «${mv.gossip.replace('{X}', s.people[K].name)}»`, who: K });
        return say(s, g, `${mv.gossip.replace('{X}', s.people[K].name)} …Pero tenga cuidado: si es cierto, ahora sabrá que va a por ello.`);
      }
      flag(s).ignored = true;
      queue(s, 'nota2', 40);
      return say(s, null, 'La rompes en mil pedazos. Valiente… o insensato.');
    },
  },
  apagon: {
    build: () => ({ icon: '🕯️', text: 'De pronto se apagan todas las luces. Oscuridad total. Oyes pasos muy cerca, detrás de ti.', opts: [['cerilla', '🔥 Encender una cerilla'], ['lanzarse', '🤜 Lanzarte hacia los pasos'], ['quieto', '🤫 Quedarte quieto y esperar']] }),
    resolve(s, o, R) {
      if (o === 'cerilla') { tick(s, 5); return say(s, null, giveTrait(s, R, 'La llama tiembla y, por un segundo, ves a alguien alejarse deprisa.')); }
      if (o === 'lanzarse') {
        tick(s, 10);
        if (s.n === 1 && R() < 0.4 + risk(s)) return danger(s, null);
        queue(s, 'herida', 10);
        return say(s, null, giveTrait(s, R, 'Forcejeas en la oscuridad y te quedas con un botón de su ropa.'));
      }
      tick(s, 15);
      return say(s, null, 'Los pasos se alejan. Cuando vuelve la luz, todo parece igual… o casi.');
    },
  },
  cita: {
    build: (s, R) => {
      const sec = s.sec, alive = s.people.map((p, i) => i).filter((i) => s.people[i].alive);
      const honest = alive.filter((i) => i !== sec.killer);
      const who = R() < 0.45 || !honest.length ? sec.killer : honest[R.int(honest.length)];
      sec.evWho = who;
      const pl = s.places.find((p) => p.id !== s.loc && p.out) || s.places.find((p) => p.id !== s.loc);
      sec.evPlace = pl.id;
      return { icon: '🤫', who, text: `${s.people[who].name} te para en un rincón, mirando a todos lados: «Sé algo… pero aquí no. Venga a ${pl.name}. Solo.»`, opts: [['solo', '🚶 Ir sin decírselo a nadie'], ['acomp', '👥 Ir, pero con alguien vigilando'], ['nofiar', '🙅 No fiarte']] };
    },
    resolve(s, o, R) {
      const sec = s.sec, w = sec.evWho, P = s.people[w];
      if (o === 'nofiar') return say(s, null, `${P.name} se encoge de hombros y se aleja. ¿Era una trampa o una oportunidad?`);
      tick(s, o === 'solo' ? 15 : 20);
      if (w === sec.killer) {
        if (o === 'solo' && s.n === 1) return danger(s, w);
        queue(s, 'registro', 30);
        addClue(s, { id: 'ev_cita', icon: '🤫', kind: 'rumor', title: 'Una cita a la que nadie fue', text: `${P.name} te citó en ${placeName(s, sec.evPlace)} y no apareció. Al ver que no ibas solo, se esfumó…`, who: w });
        return say(s, null, `Esperas en ${placeName(s, sec.evPlace)}… pero ${P.name} no aparece. Qué raro. Muy raro. (Apuntado)`);
      }
      return say(s, w, giveTrait(s, R, `${P.name} habla en susurros: a las 23:00 vio a alguien salir corriendo de ${placeName(s, s.crime)}.`));
    },
  },
  pasadizo: {
    build: () => ({ icon: '🧱', text: 'Al apoyarte en la pared, un panel cede con un crujido. Detrás hay un pasadizo estrecho que se pierde en la oscuridad.', opts: [['entrar', '🔦 Entrar a investigar'], ['marcar', '✏️ Apuntarlo y seguir']] }),
    resolve(s, o, R) {
      if (o === 'marcar') { queue(s, 'pasadizo2', 50); return say(s, null, 'Lo apuntas en la libreta. Quizá más tarde…'); }
      tick(s, 15);
      if (s.diff === 3 && s.n === 1 && R() < 0.15 + risk(s)) return danger(s, null);
      const sec = s.sec, c = sec.clues.arma;
      if (c && !s.found.some((x) => x.id === 'arma')) {
        addClue(s, { ...c });
        s.notes.unshift(`${c.icon} ${hhmm(s.time)} — ${c.title} (en el pasadizo)`);
        s.fx = { id: s.v, type: 'clue', icon: c.icon };
        return say(s, null, `Al fondo del pasadizo, entre telarañas… ${c.text}`);
      }
      return say(s, null, giveTrait(s, R, 'En el pasadizo hay huellas recientes: alguien lo usó esta noche.'));
    },
  },
  soborno: {
    build: (s, R) => {
      const sec = s.sec, keepers = s.people.map((p, i) => i).filter((i) => sec.secret[i] && s.people[i].alive && !s.people[i].cleared);
      const who = R() < 0.6 || !keepers.length ? sec.killer : keepers[R.int(keepers.length)];
      sec.evWho = who;
      return { icon: '💰', who, text: `${s.people[who].name} te lleva aparte y te pone un sobre abultado en la mano: «Olvide lo que ha visto esta noche, inspector. Nadie tiene por qué saberlo».`, opts: [['aceptar', '💰 Aceptar el dinero'], ['rechazar', '✋ Rechazarlo y apretarle'], ['fingir', '🎭 Fingir que aceptas']] };
    },
    resolve(s, o, R) {
      const sec = s.sec, w = sec.evWho, P = s.people[w];
      if (o === 'aceptar') return finish(s, 'sobornado', w);
      addClue(s, { id: 'ev_soborno', icon: '💰', kind: 'rumor', title: 'Intento de soborno', text: `${P.name} intentó comprar tu silencio. Tiene algo muy gordo que esconder.`, who: w });
      if (o === 'rechazar') {
        tick(s, 5);
        if (sec.secret[w]) { P.cleared = true; return say(s, w, SECRETS.find((x) => x.id === sec.secret[w]).conf); }
        P.nervous++;
        return say(s, w, '«Se arrepentirá de esto, inspector». Se marcha con el sobre… y con prisa.');
      }
      tick(s, 10);
      queue(s, 'soborno2', 35);
      return say(s, null, giveTrait(s, R, `Coges el sobre y lo examinas con calma cuando ${P.name} se va.`));
    },
  },
  animal: {
    when: (s) => { const pl = s.places.find((p) => p.id === s.loc); return pl.objs.some((o) => !o.done && !o.hid && !o.lock && s.sec.objClue[o.id]); },
    build: (s) => {
      const pl = s.places.find((p) => p.id === s.loc), o = pl.objs.find((x) => !x.done && !x.hid && !x.lock && s.sec.objClue[x.id]);
      s.sec.evObj = o.id;
      const a = pl.out ? 'Un cuervo' : 'El gato de la casa';
      return { icon: pl.out ? '🐦‍⬛' : '🐈‍⬛', text: `${a} se pone nervioso junto a «${o.label}» y no deja de mirarlo.`, opts: [['mirar', '👀 Mirar ahí ahora (rápido)'], ['nada', '🙄 Es solo un animal']] };
    },
    resolve(s, o) {
      if (o === 'nada') return say(s, null, 'El animal se aburre y se marcha. Tú sabrás…');
      return doSearch(s, s.sec.evObj, 4);
    },
  },
  // --- consecuencias: situaciones que solo aparecen según lo que elegiste antes ---
  registro: {
    build: () => ({ icon: '🚪', text: 'Vuelves a tu habitación y la puerta está forzada. Alguien ha revuelto tus cosas: sabe que vas tras su pista.', opts: [['trampa', '🪤 Preparar una trampa para cuando vuelva'], ['revisar', '🔎 Buscar lo que se haya dejado'], ['nada', '😶 Hacer como si no pasara nada']] }),
    resolve(s, o, R) {
      if (o === 'trampa') { tick(s, 15); queue(s, 'trampa', 40); return say(s, null, 'Dejas un hilo atado a una campanilla en la puerta y migas de harina en el suelo. Ahora, a esperar.'); }
      if (o === 'revisar') { tick(s, 10); return say(s, null, giveTrait(s, R, 'Bajo la cama, algo que no es tuyo.')); }
      flag(s).ignored = true;
      return say(s, null, 'Ordenas un poco y sigues. Pero la sensación de que te vigilan no se va.');
    },
  },
  trampa: {
    build: () => ({ icon: '🔔', text: '¡Suena la campanilla de tu trampa! Alguien ha entrado en tu habitación ahora mismo.', opts: [['correr', '🏃 Correr hacia allí'], ['esperar', '⏳ Esperar y examinar luego las huellas de harina']] }),
    resolve(s, o, R) {
      if (o === 'correr') { tick(s, 5); if (R() < (s.n >= 2 ? 0.5 : 0.3)) return finish(s, 'infraganti', s.sec.killer); return say(s, null, giveTrait(s, R, 'Llegas tarde por un segundo: solo ves una figura saltando por la ventana.')); }
      tick(s, 10);
      return say(s, null, giveTrait(s, R, 'Las huellas en la harina hablan solas.'));
    },
  },
  nota2: {
    build: (s) => ({ icon: '🔪', text: `Otra nota, esta vez clavada con un cuchillo en tu puerta: «ÚLTIMA ADVERTENCIA».`, opts: [['proteger', '👮 Pedir que alguien te proteja'], ['comparar', '✒️ Comparar la letra con la de todos'], ['seguir', '😤 Seguir como si nada']] }),
    resolve(s, o, R) {
      if (o === 'proteger') { tick(s, 15); flag(s).guard = true; return say(s, null, 'Un guardia te acompañará de lejos el resto de la noche. Pierdes algo de tiempo, pero ganas una vida extra.'); }
      if (o === 'comparar') { tick(s, 20); return say(s, null, giveTrait(s, R, 'Pides a todos que escriban una frase y comparas las letras.')); }
      flag(s).ignored = true;
      return say(s, null, 'Arrancas el cuchillo y lo guardas. No piensas detenerte. Ni ahora ni nunca.');
    },
  },
  panico: {
    build: () => ({ icon: '😱', text: 'La noticia corre como la pólvora. Los sospechosos se reúnen y empiezan a acusarse unos a otros a gritos.', opts: [['escuchar', '👂 Dejarles hablar y escuchar'], ['orden', '🛑 Poner orden y separarlos']] }),
    resolve(s, o, R) {
      const sec = s.sec;
      if (o === 'orden') { tick(s, 10); if (sec.secondAt && !s.second) sec.secondAt += 30; return say(s, null, 'Los separas en habitaciones distintas. Así nadie podrá actuar a escondidas… por un rato.'); }
      tick(s, 10);
      // a veces dicen la verdad, a veces un rumor falso
      const truth = R() < 0.55;
      const inn = s.people.map((p, i) => i).filter((i) => i !== sec.killer && s.people[i].alive);
      const tgt = truth || !inn.length ? sec.killer : inn[R.int(inn.length)];
      const mv = MOTIVES.find((m) => m.id === (truth ? sec.motive : sec.motiveOf[tgt]));
      addClue(s, { id: 'ev_panico', icon: '😱', kind: 'rumor', title: 'Gritos y acusaciones', text: `En plena discusión alguien grita: «${mv.gossip.replace('{X}', s.people[tgt].name)}» ¿Verdad o rabia del momento?`, who: tgt });
      return say(s, null, `«${mv.gossip.replace('{X}', s.people[tgt].name)}» …El grito se queda flotando en el aire. (Apuntado: ¿será verdad?)`);
    },
  },
  herida: {
    build: () => ({ icon: '🩹', text: 'Con la adrenalina no te diste cuenta: te has hecho una herida fea en el brazo durante el forcejeo.', opts: [['curar', '🩹 Curarte bien'], ['seguir', '💪 Apretar los dientes y seguir']] }),
    resolve(s, o) {
      if (o === 'curar') { tick(s, 15); return say(s, null, 'Un vendaje bien apretado. Duele, pero estás en forma.'); }
      flag(s).hurt = true;
      return say(s, null, 'Sigues adelante. Si vuelves a meterte en líos, estarás más débil…');
    },
  },
  pasadizo2: {
    build: () => ({ icon: '🧱', text: 'Pasas junto al panel secreto que apuntaste… y oyes ruido al otro lado. Alguien está usando el pasadizo ahora mismo.', opts: [['entrar', '🔦 Entrar tras el ruido'], ['tapiar', '🔨 Bloquear la salida']] }),
    resolve(s, o, R) {
      const sec = s.sec;
      if (o === 'tapiar') { tick(s, 10); if (sec.secondAt && !s.second) sec.secondAt += 40; return say(s, null, 'Atrancas el panel con un mueble. Quien lo usaba tendrá que dar un buen rodeo para moverse por la casa.'); }
      tick(s, 15);
      if (s.n === 1 && R() < 0.25 + risk(s)) return danger(s, null);
      return EVENTS.pasadizo.resolve(s, 'entrar', rng(s.seed + s.time));
    },
  },
  soborno2: {
    build: (s) => ({ icon: '💰', who: s.sec.evWho, text: `${s.people[s.sec.evWho].name} vuelve a buscarte, con una sonrisa tensa: «¿Y bien, inspector? ¿Tenemos un trato?»`, opts: [['fingir', '🎭 Seguir fingiendo y sonsacarle'], ['acusar', '📢 Devolverle el sobre delante de todos']] }),
    resolve(s, o, R) {
      const sec = s.sec, w = sec.evWho, P = s.people[w];
      if (!P.alive) return say(s, null, 'Pero ya no hay nadie con quien hablar.');
      if (o === 'fingir') {
        tick(s, 10);
        if (sec.secret[w] && !P.cleared) { P.cleared = true; return say(s, w, SECRETS.find((x) => x.id === sec.secret[w]).conf); }
        const c = sec.clues.arma;
        return say(s, w, c && !s.found.some((x) => x.id === 'arma') ? `Se relaja y se le escapa: «…mientras nadie mire en ${placeName(s, c.place)}, todo irá bien». ¡${placeName(s, c.place)}!` : '«Me alegra que nos entendamos». No suelta nada más.');
      }
      tick(s, 5); P.nervous += 2;
      return say(s, w, '«¡Esto es una calumnia!». Todos le miran. Ya no podrá moverse sin que le vigilen.');
    },
  },
  acecho: {
    build: () => ({ icon: '👣', text: 'Desde hace un rato tienes la sensación de que alguien te sigue. Pasos que se paran cuando tú te paras.', opts: [['enfrentar', '😠 Darte la vuelta y enfrentarte'], ['esconder', '🫥 Esconderte y espiar'], ['volver', '🚪 Volver con los demás']] }),
    resolve(s, o, R) {
      const sec = s.sec;
      if (o === 'enfrentar') {
        tick(s, 5);
        if (s.n >= 2) return R() < 0.5 ? finish(s, 'infraganti', sec.killer) : say(s, null, giveTrait(s, R, 'Entre los dos le cerráis el paso, pero se zafa y escapa.'));
        return R() < 0.4 - risk(s) ? say(s, null, giveTrait(s, R, 'Se da a la fuga antes de que le alcances.')) : danger(s, null);
      }
      if (o === 'esconder') { tick(s, 20); return R() < 0.6 ? say(s, null, giveTrait(s, R, 'Desde tu escondite la ves pasar de largo.')) : say(s, null, 'Esperas mucho rato. Nadie pasa. Has perdido un tiempo precioso.'); }
      tick(s, 10);
      return say(s, null, 'Vuelves donde hay luz y gente. Los pasos no te siguen. Por ahora.');
    },
  },
};
function scheduleEvents(s) {
  const R = rng(s.seed * 7 + 13);
  const base = EVENTS ? ['sombra', 'nota', 'apagon', 'cita', 'pasadizo', 'soborno', 'animal'] : [];
  const n = s.diff + 2;
  const list = R.shuffle(base).slice(0, n);
  if (s.diff === 3) list.push('acecho');
  const span = (s.calm ? 600 : s.timeEnd - START);
  s.sec.evq = list.map((id, i) => ({ id, at: START + Math.round(span * (0.1 + (0.75 * (i + 0.3 + R() * 0.4)) / list.length)) }));
}
function maybeEvent(s) {
  const sec = s.sec;
  if (s.over || s.event || s.phase !== 'play' || !sec.evq) return;
  while (sec.evq.length && s.time >= sec.evq[0].at) {
    const e = sec.evq.shift(), E = EVENTS[e.id];
    if (E.when && !E.when(s)) continue;
    const b = E.build(s, rng(s.seed + s.time * 3 + e.at));
    s.event = { id: e.id, icon: b.icon, text: (KD(s).fix || String)(b.text), opts: b.opts, who: b.who ?? null };
    return;
  }
}
// registrar un objeto (también lo usa el gato que husmea)
function doSearch(s, objId, cost) {
  const sec = s.sec;
  const pl = s.places.find((x) => x.id === s.loc);
  const o = pl && pl.objs.find((x) => x.id === objId);
  if (!o) fail('Ese objeto no está aquí');
  if (o.done) { say(s, null, `Ya registraste: ${o.label}.`); return s; }
  let pre = '';
  if (o.lock) {
    if (!s.found.some((c) => c.id === 'llave')) { o.tried = true; say(s, null, `🔒 ${o.label}: está cerrado con llave. En algún sitio tiene que estar la llave…`); tick(s, 2); return s; }
    o.lock = false; pre = '🗝️ Usas la llave pequeña… ¡clic! Se abre. ';
  }
  o.done = true;
  const cid = sec.objClue[o.id];
  if (cid) {
    const c = sec.clues[cid];
    addClue(s, { ...c, place: s.loc });
    say(s, null, `${pre}${o.hid ? '🔍 ' : ''}${o.label}: ${c.text}`);
    s.fx = { id: s.v, type: 'clue', obj: o.id, icon: c.icon };
    s.notes.unshift(`${c.icon} ${hhmm(s.time)} — ${c.title}`);
  } else if (o.hid) {
    say(s, null, `🔍 ${o.nothing || 'Una mancha sin importancia.'}`);
  } else {
    const R = rng(s.seed + o.id.length * 31 + s.v);
    say(s, null, `${pre}${o.label}: ${['Nada fuera de lo normal.', 'Polvo y telarañas. Nada útil.', 'Lo registras a fondo… nada.', 'Todo parece en su sitio.', 'Un botón suelto sin importancia.', 'Marcas viejas, de hace semanas. No sirven.', 'Un ratón sale corriendo. Nada más.', 'Una moneda antigua. Bonita, pero no es una pista.'][R.int(8)]}`);
  }
  tick(s, cost ?? (o.hid ? COST.lens : o.body ? COST.body : COST.search));
  return s;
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
    { id: 'eventos', label: '📖 Decisiones por el camino', type: 'choice', def: 'si', choices: [{ v: 'si', label: '📖 Sí: sorpresas y decisiones arriesgadas' }, { v: 'no', label: '🧘 No: solo investigar' }] },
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
      <li><span>⚖️</span><b>Acusa</b> — elige culpable, móvil y ${X.tool}. Según lo que aciertes (y cuándo), hay <b>14 finales</b> diferentes.</li>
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
    s.event = null; s.path = []; s.flags = {}; s.gid = cfg.id;
    if (o.eventos !== 'no') scheduleEvents(s);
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
    if (s.event && a.type !== 'choose' && a.type !== 'mark') fail('Primero decide qué haces');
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
    if (a.type === 'choose') {
      if (!s.event) fail('No hay nada que decidir');
      const E = EVENTS[s.event.id];
      if (!s.event.opts.some(([id]) => id === a.opt)) fail('Opción no válida');
      const evId = s.event.id;
      (s.path || (s.path = [])).push({ icon: s.event.icon, text: s.event.text, pick: a.opt, opts: s.event.opts, t: s.time });
      s.event = null;
      s.log.push(`${evId}:${a.opt}`);
      E.resolve(s, a.opt, rng(s.seed + s.time * 7 + a.opt.length));
      if (!s.over) maybeEvent(s);
      return s;
    }
    if (a.type === 'search') return doSearch(s, a.obj);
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
    if (s.event) return { type: 'choose', opt: s.event.opts[Math.floor(Math.random() * s.event.opts.length)][0] };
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
    steps.push({ say: 'Busca contradicciones, observa rasgos y, cuando lo tengas claro, ⚖️ acusa. ¡Hay 14 finales!', wait: 3500 });
    return { state: s, steps };
  },

  render(el, s, ctx) {
    ctx.sound(s.over ? 'music:final' : `music:${TH(s).music || s.theme}`);
    const ui = ctx.ui;
    const canAct = ctx.mySeat != null && !s.over;
    if (s.over) return renderEnd(el, s, ctx);
    if (s.phase === 'intro') return renderIntro(el, s, ctx, canAct);
    return renderScene(el, s, ctx, canAct);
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
  blurb: 'Aventura de investigación: un asesinato distinto en cada partida. Registra los escenarios, interroga a los testigos, caza sus mentiras y acusa antes del amanecer. 14 finales.',
  rulesIntro: 'Se ha cometido un asesinato en la Inglaterra victoriana',
});

// ---------- la escena: aventura gráfica ----------
const DARK = ['cellar', 'tomb', 'temple', 'engine', 'fly', 'pit'];
const ITEM_KINDS = ['arma', 'descarte', 'documento', 'secreto', 'llave'];
const ITEM_IDS = ['ev_nota', 'ev_soborno'];
const isItem = (c) => ITEM_KINDS.includes(c.kind) || ITEM_IDS.includes(c.id);
const DET = [{ name: 'Detective', role: 'detective', s: 'm', coat: '#7a6440' }, { name: 'Detective 2', role: 'detective', s: 'f', coat: '#3a4f6a' }];
function propBox(o, pl) {
  const P = propSVG(o, pl), z = propSize(P.t);
  let bottom, sc, zi;
  if (o.body) { bottom = 6; sc = 1; zi = 5; } else if (z.wall) { bottom = z.wall; sc = 1; zi = 2; } else if (z.back) { bottom = 33; sc = 0.92; zi = 3; } else { bottom = [33, 20, 7][o.d] ?? 20; sc = [0.78, 0.9, 1][o.d] ?? 0.9; zi = 3 + (o.d || 0); }
  return { P, bottom, h: z.h * sc, zi, row: !o.body && (z.wall || z.back || o.d === 0) ? 'back' : 'floor' };
}
// colocación realista: cada mueble ocupa su anchura real y no se monta sobre otro de su fila
function layoutProps(pl, W, H) {
  const res = {};
  const rows = { back: [], floor: [] };
  for (const o of pl.objs) {
    if (o.hid) continue;
    const B = propBox(o, pl);
    const w = ((B.h / 100) * H * (B.P.vb[0] / B.P.vb[1]) / W) * 100;
    rows[B.row].push({ id: o.id, x: o.x, w, k: 1 });
  }
  const GAP = 1.2, MIN = 3, MAX = 97;
  for (const row of Object.values(rows)) {
    if (!row.length) continue;
    row.sort((a, b) => a.x - b.x);
    // si no caben, se encogen un poco todos (como mucho hasta el 70%)
    const total = row.reduce((n, r) => n + r.w, 0) + GAP * (row.length - 1);
    const k = Math.max(0.7, Math.min(1, (MAX - MIN) / total));
    for (const r of row) { r.w *= k; r.k = k; }
    // de izquierda a derecha, sin solaparse
    let edge = MIN;
    for (const r of row) { r.l = Math.max(r.x - r.w / 2, edge); edge = r.l + r.w + GAP; }
    // de derecha a izquierda, sin salirse
    edge = MAX;
    for (let i = row.length - 1; i >= 0; i--) { const r = row[i]; r.l = Math.min(r.l, edge - r.w); edge = r.l - GAP; }
    for (const r of row) res[r.id] = { x: r.l + r.w / 2, k: r.k };
  }
  return res;
}
function renderScene(el, s, ctx, canAct) {
  const ui = ctx.ui;
  const pl = s.places.find((p) => p.id === s.loc);
  const L = sceneLayers(pl);
  const wx = TH(s).weather || WEATHER[s.theme];
  const pct = Math.min(100, ((s.time - START) / (s.timeEnd - START)) * 100);
  const me = ctx.mySeat ?? 0;
  if (ui.detLoc !== s.loc) { ui.detLoc = s.loc; ui.detX = 50; ui.verb = null; ui.look = null; ui.walkMs = 0; }
  if (ui.lastV !== s.v) { ui.lastV = s.v; if (s.msg) ui.look = null; }
  const haveKey = s.found.some((c) => c.id === 'llave');
  ui.lx = ui.lx || {};
  const lx = ui.lx[s.loc] || {};
  const ox = (o) => (lx[o.id] ? lx[o.id].x : o.x);
  // objetos dibujados del decorado
  const props = pl.objs.filter((o) => !o.hid).map((o) => {
    const B = propBox(o, pl), Lx = lx[o.id] || { x: o.x, k: 1 };
    return `<button class="mprop t-${B.P.t} ${o.done ? 'done' : ''} ${ui.verb === o.id ? 'sel' : ''}" data-obj="${o.id}" style="left:${Lx.x}%;bottom:${B.bottom}%;height:${B.h * Lx.k}%;aspect-ratio:${B.P.vb[0]}/${B.P.vb[1]};z-index:${B.zi}" aria-label="${esc(o.label)}">${B.P.svg}${o.lock ? '<i class="mlock">🔒</i>' : ''}${ui.hint ? `<small class="mtag">${esc(o.label)}${o.done ? ' ✓' : ''}</small>` : ''}</button>`;
  }).join('');
  // rastros pequeños: invisibles salvo bajo la lupa
  const traces = pl.objs.filter((o) => o.hid).map((o) => `<button class="mtrace ${o.done ? 'done' : ''}" data-trace="${o.id}" style="left:${o.x}%;bottom:${o.y}%">${markSVG(o.mk)}</button>`).join('');
  const here = s.people.map((p, i) => i).filter((i) => personAt(s, i));
  const ppl = here.map((i, k) => {
    const P = s.people[i];
    const x = here.length === 1 ? 30 : [22, 72][k];
    return `<button class="mperson ${ui.mt === i ? 'on' : ''}" data-person="${i}" style="left:${x}%">${personSVG(P)}<small>${esc(P.name)}</small></button>`;
  }).join('');
  // el detective (y su compañero)
  const dets = Array.from({ length: s.n }, (_, k) => {
    const mine = k === me;
    const x = mine ? ui.detX : Math.min(92, Math.max(8, 100 - ui.detX));
    return `<div class="mdet ${mine ? 'me' : 'pal'} ${mine && ui.detLeft ? 'left' : ''}" ${mine ? 'data-det' : ''} style="left:${x}%;${mine && ui.walkMs ? `transition:left ${ui.walkMs}ms linear` : ''}">${personSVG(DET[k] || DET[0])}<small>${mine ? 'Tú' : esc(ctx.players[k] || 'Compañero')}</small></div>`;
  }).join('');
  const dark = DARK.includes(pl.k);
  const lamp = dark ? `<div class="mlamp" data-lamp style="left:${ui.detX}%;${ui.walkMs ? `transition:left ${ui.walkMs}ms linear` : ''}"><i></i></div>` : '';
  // acciones sobre el objeto elegido
  let verbs = '';
  const vo = ui.verb && pl.objs.find((o) => o.id === ui.verb);
  if (vo) {
    const B = propBox(vo, pl);
    const search = vo.done ? '<button disabled>✓ Ya registrado</button>'
      : vo.lock ? (haveKey ? `<button data-vsearch>🗝️ Usar la llave <i>${COST.search}′</i></button>` : '<button data-vsearch>🔒 Intentar abrir <i>2′</i></button>')
        : `<button data-vsearch>${vo.body ? '🩺 Examinar' : '🔎 Registrar'} <i>${vo.body ? COST.body : COST.search}′</i></button>`;
    verbs = `<div class="mverbs" style="left:${Math.min(88, Math.max(12, ox(vo)))}%;bottom:${Math.min(80, B.bottom + B.h + 2)}%"><b>${esc(vo.label)}</b><div><button data-vlook>👁️ Mirar</button>${search}<button data-vx>✖</button></div></div>`;
  }
  const look = ui.look ? `<div class="mmsg look"><span class="mmface">🕵️</span><p><b>${esc(ui.look.t)}:</b> ${esc(ui.look.text)}</p></div>` : '';
  const msg = look || (s.msg ? `<div class="mmsg">${s.msg.who != null ? `<span class="mmface">${s.people[s.msg.who].face}</span>` : '<span class="mmface">🕵️</span>'}<p>${s.msg.who != null ? `<b>${esc(s.people[s.msg.who].name)}:</b> «${esc(s.msg.text)}»` : esc(s.msg.text)}</p></div>` : '');
  // situación con decisión (librojuego)
  const ev = s.event ? `<div class="mevent"><div class="mevpage"><div class="mevic">${s.event.icon}</div><p>${esc(s.event.text)}</p><div class="mevopts">${s.event.opts.map(([id, l], k) => `<button data-choose="${id}" ${canAct ? '' : 'disabled'}><span>${'ABC'[k]}</span>${esc(l)}</button>`).join('')}</div><small>📖 Elige con cuidado: cada camino lleva a un sitio distinto.</small></div></div>` : '';
  // panel de abajo: conversación o mapa
  let panel = '';
  if (ui.mt != null && here.includes(ui.mt)) {
    const i = ui.mt, P = s.people[i];
    const qs = [['donde', '📍 ¿Dónde estaba a las 23:00?'], ['vio', '👁️ ¿Vio u oyó algo raro?'], ['victima', KD(s).relQ]];
    panel = `<div class="mtalk"><div class="mthead"><span class="mtface">${P.face}</span><div><b>${esc(P.name)}</b><small>${esc(P.role)}${P.cleared ? ' · 🗝️ secreto confesado' : ''}</small></div><button class="mx" data-close>✖</button></div>
      <div class="mqs">${qs.map(([q, tx]) => `<button class="mq ${P.talk[q] ? 'asked' : ''}" data-ask="${q}" ${canAct ? '' : 'disabled'}>${tx}${P.talk[q] ? ' ✓' : ` <i>${COST.ask}′</i>`}</button>`).join('')}
      <button class="mq" data-observe ${canAct ? '' : 'disabled'}>🧐 Observar sus rasgos${P.obs ? ' ✓' : ` <i>${COST.observe}′</i>`}</button>
      <button class="mq show" data-showlist ${canAct && s.found.length ? '' : 'disabled'}>🎒 Enseñarle algo <i>${COST.show}′</i></button></div>
      ${ui.showList ? `<div class="mclues pick">${s.found.map((c) => `<button data-show="${c.id}"><span>${c.icon}</span><b>${esc(c.title)}</b></button>`).join('')}</div>` : ''}</div>`;
  } else {
    panel = `<div class="mmap">${s.places.map((p) => {
      const faces = p.visited ? s.people.filter((q) => q.alive && q.at === p.id).map((q) => q.face).join('') : '❔';
      return `<button class="mplace ${p.id === s.loc ? 'here' : ''} ${p.id === s.crime ? 'crime' : ''}" data-go="${p.id}" ${canAct && p.id !== s.loc ? '' : 'disabled'}><b>${p.id === s.crime ? '🩸 ' : ''}${esc(p.name)}</b><span>${faces || '·'}</span></button>`;
    }).join('')}</div><p class="mhint">👆 Toca las cosas del escenario para acercarte · 🔍 La lupa descubre rastros en el suelo · 🚶 Moverse: ${COST.go}′</p>`;
  }
  const items = s.found.filter(isItem);
  el.innerHTML = `<div class="mgame">
    <div class="mhud"><div class="mclock"><b>🕰️ ${hhmm(s.time)}</b><div class="mbar"><i style="width:${pct}%"></i></div><small>${s.calm ? '🧘 sin prisa' : `🚓 ${hhmm(s.timeEnd)}`}</small></div>
      <button class="mbtn acc" data-accuse ${canAct && !s.event ? '' : 'disabled'}>⚖️ Acusar</button></div>
    <div class="mloc">${pl.out ? '🌙' : '🕯️'} ${esc(pl.name)}${pl.id === s.crime ? ` · <span class="mred">${s.kind === 'asesinato' || !s.kind ? 'escena del crimen' : 'lugar de los hechos'}</span>` : ''}</div>
    <div class="mframe"><div class="mscene ${pl.out ? 'out' : ''} ${ui.lens ? 'lensing' : ''}"><div class="mstage">
      <div class="mlayer mback">${L.back}</div><div class="mlayer mmid">${L.mid}</div>
      ${traces}${props}${ppl}${dets}${lamp}${verbs}<div class="mdust">${DUST}</div><div class="mfog"></div><div class="mfog f2"></div>${wx && pl.out ? `<div class="mweather ${wx}"></div>` : ''}<div class="mlayer mfront">${L.front}</div>${ui.lens ? '<div class="mlens"><i></i></div>' : ''}</div></div><div class="mgrade th-${s.theme}"></div>${s.theme === 'mansion' ? '<div class="mlightning"></div>' : ''}</div>
    <div class="mtools"><button class="mtool ${ui.lens ? 'on' : ''}" data-lens>🔍<b>Lupa</b></button><button class="mtool" data-bag>🎒<b>Mochila</b><i>${items.length}</i></button><button class="mtool" data-book>📓<b>Libreta</b><i>${s.found.length}</i></button><button class="mtool ${ui.hint ? 'on' : ''}" data-hint>👆<b>Señalar</b></button></div>
    ${msg}${panel}</div>
    ${ev}${ui.bag ? bagHTML(s, ctx, items, here) : ''}${ui.book ? bookHTML(s, ctx) : ''}${ui.acc ? accuseHTML(s, ctx) : ''}`;
  const sc = el.querySelector('.mscene'), stage = el.querySelector('.mstage');
  // medimos el escenario real y recolocamos los muebles sin que se pisen
  if (stage.clientWidth && stage.clientHeight) {
    const key = `${stage.clientWidth}x${stage.clientHeight}`;
    if (!ui.lx[s.loc] || ui.lxKey?.[s.loc] !== key) {
      ui.lx[s.loc] = layoutProps(pl, stage.clientWidth, stage.clientHeight);
      ui.lxKey = { ...(ui.lxKey || {}), [s.loc]: key };
      for (const b of stage.querySelectorAll('.mprop')) {
        const L2 = ui.lx[s.loc][b.dataset.obj]; if (!L2) continue;
        const o = pl.objs.find((x) => x.id === b.dataset.obj), B = propBox(o, pl);
        b.style.left = `${L2.x}%`; b.style.height = `${B.h * L2.k}%`;
      }
    }
  }
  // paralaje: el fondo se mueve más despacio que el primer plano
  const back = sc.querySelector('.mback'), mid = sc.querySelector('.mmid'), front = sc.querySelector('.mfront');
  const par = () => { const x = sc.scrollLeft; back.style.transform = `translateX(${x * 0.45}px)`; mid.style.transform = `translateX(${x * 0.15}px)`; front.style.transform = `translateX(${-x * 0.22}px)`; ui.mscroll = x; };
  sc.addEventListener('scroll', par, { passive: true });
  requestAnimationFrame(() => { if (ui.mlocKey === s.loc && ui.mscroll != null) sc.scrollLeft = ui.mscroll; else { sc.scrollLeft = (sc.scrollWidth - sc.clientWidth) / 2; ui.mlocKey = s.loc; } par(); });
  // caminar: el detective va hasta el objeto o la persona y luego actúa
  const walkTo = (x, then) => {
    const tx = Math.min(94, Math.max(6, x));
    const dist = Math.abs(tx - ui.detX);
    const ms = Math.round(Math.min(1500, Math.max(250, dist * 32)));
    ui.detLeft = tx < ui.detX; ui.detX = tx; ui.walkMs = ms;
    const d = el.querySelector('[data-det]'), lp = el.querySelector('[data-lamp]');
    if (d) { d.classList.toggle('left', ui.detLeft); d.classList.add('walking'); d.style.transition = `left ${ms}ms linear`; d.style.left = `${tx}%`; }
    if (lp) { lp.style.transition = `left ${ms}ms linear`; lp.style.left = `${tx}%`; }
    // la cámara sigue al detective
    const target = (stage.clientWidth * tx) / 100 - sc.clientWidth / 2;
    sc.scrollTo({ left: target, behavior: 'smooth' });
    clearTimeout(ui.walkT);
    ui.walkT = setTimeout(() => { ui.walkMs = 0; if (d) d.classList.remove('walking'); then(); }, ms);
  };
  const on = (sel, f) => el.querySelectorAll(sel).forEach((b) => { b.onclick = (e) => { e.stopPropagation(); f(b, e); }; });
  on('[data-obj]', (b) => {
    if (ui.lens) return;
    const o = pl.objs.find((x) => x.id === b.dataset.obj); if (!o) return;
    ui.mt = null; ui.verb = null; ui.look = null;
    walkTo(ox(o) + (ox(o) > 50 ? -7 : 7), () => { ui.verb = o.id; ctx.rerender(); });
  });
  on('[data-vx]', () => { ui.verb = null; ctx.rerender(); });
  on('[data-vlook]', () => { const o = pl.objs.find((x) => x.id === ui.verb); if (!o) return; ui.look = { t: o.label, text: o.lock ? `${lookText(propSVG(o, pl).t, hash32(o.id))} Tiene una cerradura pequeña.` : o.done ? 'Ya lo registraste a fondo.' : lookText(propSVG(o, pl).t, hash32(o.id)) }; ctx.rerender(); });
  on('[data-vsearch]', () => { const id = ui.verb; ui.verb = null; if (canAct) ctx.send({ type: 'search', obj: id }); });
  on('[data-person]', (b) => {
    if (ui.lens) return;
    const i = +b.dataset.person, x = here.length === 1 ? 30 : [22, 72][here.indexOf(i)];
    ui.verb = null; ui.look = null;
    walkTo(x + (x > ui.detX ? -9 : 9), () => { ui.mt = i; ui.showList = false; ctx.rerender(); });
  });
  on('[data-close]', () => { ui.mt = null; ui.showList = false; ctx.rerender(); });
  on('[data-ask]', (b) => ctx.send({ type: 'ask', p: ui.mt, q: b.dataset.ask }));
  on('[data-observe]', () => ctx.send({ type: 'observe', p: ui.mt }));
  on('[data-showlist]', () => { ui.showList = !ui.showList; ctx.rerender(); });
  on('[data-show]', (b) => { ui.showList = false; ui.bag = false; ctx.send({ type: 'show', p: b.dataset.to != null ? +b.dataset.to : ui.mt, clue: b.dataset.show }); });
  on('[data-go]', (b) => { ui.mt = null; ui.verb = null; ctx.send({ type: 'go', to: b.dataset.go }); });
  on('[data-book]', () => { ui.book = ui.book ? null : 'pistas'; ctx.rerender(); });
  on('[data-bag]', () => { ui.bag = !ui.bag; ui.bagSel = null; ctx.rerender(); });
  on('[data-bagsel]', (b) => { ui.bagSel = b.dataset.bagsel; ctx.rerender(); });
  on('[data-bagclose]', () => { ui.bag = false; ctx.rerender(); });
  on('[data-hint]', () => { ui.hint = !ui.hint; ctx.rerender(); });
  on('[data-lens]', () => { ui.lens = !ui.lens; ui.verb = null; ctx.rerender(); });
  on('[data-accuse]', () => { ui.acc = { p: null, m: null, w: null }; ctx.rerender(); });
  on('[data-choose]', (b) => ctx.send({ type: 'choose', opt: b.dataset.choose }));
  // la lupa: se mueve con el dedo, resalta lo que tiene debajo y descubre rastros
  if (ui.lens) {
    const lens = el.querySelector('.mlens');
    const R = 62;
    const marks = [...el.querySelectorAll('.mtrace')], propsEl = [...el.querySelectorAll('.mprop')];
    const place = (cx, cy) => {
      const r = stage.getBoundingClientRect();
      const x = Math.min(r.width - 10, Math.max(10, cx - r.left)), y = Math.min(r.height - 10, Math.max(10, cy - r.top));
      ui.lensPos = [x, y];
      lens.style.left = `${x}px`; lens.style.top = `${y}px`;
      for (const m of marks) { const b = m.getBoundingClientRect(); const d = Math.hypot(b.left + b.width / 2 - cx, b.top + b.height / 2 - cy); m.classList.toggle('seen', d < R); }
      for (const p of propsEl) { const b = p.getBoundingClientRect(); const inside = cx > b.left - 10 && cx < b.right + 10 && cy > b.top - 10 && cy < b.bottom + 10; p.classList.toggle('glint', inside); }
      // si la lupa llega al borde, la escena se desplaza
      const sr = sc.getBoundingClientRect();
      if (cx < sr.left + 36) sc.scrollLeft -= 14; else if (cx > sr.right - 36) sc.scrollLeft += 14;
    };
    const sr = sc.getBoundingClientRect();
    if (ui.lensPos) { const r = stage.getBoundingClientRect(); place(r.left + ui.lensPos[0], r.top + ui.lensPos[1]); } else place(sr.left + sr.width / 2, sr.top + sr.height * 0.75);
    sc.addEventListener('pointermove', (e) => place(e.clientX, e.clientY));
    sc.addEventListener('pointerdown', (e) => place(e.clientX, e.clientY));
    on('[data-trace]', (b) => { if (!b.classList.contains('seen')) return; const id = b.dataset.trace; const o = pl.objs.find((x) => x.id === id); if (o && o.done) { ui.look = { t: '🔍 Lupa', text: 'Ya lo examinaste.' }; return ctx.rerender(); } if (canAct) ctx.send({ type: 'search', obj: id }); });
    on('.mprop', (b) => { const o = pl.objs.find((x) => x.id === b.dataset.obj); if (!o) return; ui.lens = false; ui.mt = null; walkTo(ox(o) + (ox(o) > 50 ? -7 : 7), () => { ui.verb = o.id; ctx.rerender(); }); });
  }
  bindOverlays(el, s, ctx);
  if (s.flash && ui.mflash !== s.flash.id) { ui.mflash = s.flash.id; ctx.toast(s.flash.text); }
}
const hash32 = (str) => { let h = 2166136261; for (const c of str) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
function bagHTML(s, ctx, items, here) {
  const ui = ctx.ui;
  const sel = items.find((c) => c.id === ui.bagSel);
  return `<div class="mover"><div class="mbook mbag"><div class="mbtabs"><b>🎒 Mochila</b><button class="mx" data-bagclose>✖</button></div>
    <div class="mbaggrid">${items.length ? items.map((c) => `<button class="mitem ${ui.bagSel === c.id ? 'on' : ''}" data-bagsel="${c.id}"><span>${c.icon}</span><small>${esc(c.title)}</small></button>`).join('') : '<p class="mdim">Vacía. Lo que encuentres (armas, documentos, llaves…) vendrá aquí.</p>'}</div>
    ${sel ? `<div class="mitemd"><b>${sel.icon} ${esc(sel.title)}</b><p>${esc(sel.text)}</p>${here.length && ctx.mySeat != null && !s.event ? `<div class="mshowto">${here.map((i) => `<button data-show="${sel.id}" data-to="${i}">Enseñar a ${s.people[i].face} ${esc(s.people[i].name)} <i>${COST.show}′</i></button>`).join('')}</div>` : '<p class="mdim">No hay nadie aquí a quien enseñárselo.</p>'}</div>` : ''}
  </div></div>`;
}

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
    ${pathHTML(s)}
    ${endingsHTML(s, E.id)}
  </div></div>`;
}
// el camino que has seguido: cada decisión, lo que elegiste y lo que dejaste atrás
function pathHTML(s) {
  const P = s.path || [];
  if (!P.length) return '<div class="mpath"><h3>🧭 Tu camino</h3><p class="mdim">Esta vez no tomaste ninguna decisión arriesgada. Activa «Decisiones por el camino» para vivir otras versiones de la historia.</p></div>';
  return `<div class="mpath"><h3>🧭 Tu camino</h3><div class="mpsteps">${P.map((d, i) => `<div class="mpstep"><div class="mpnode"><span>${d.icon}</span><small>${hhmm(d.t)}</small></div><div class="mpbody"><p>${esc(d.text.length > 110 ? d.text.slice(0, 108) + '…' : d.text)}</p>${d.opts.map(([id, l]) => `<div class="mpopt ${id === d.pick ? 'on' : ''}">${id === d.pick ? '✅' : '❔'} ${esc(l.replace(/^\S+\s/, ''))}${id === d.pick ? '' : ' <i>¿y si…?</i>'}</div>`).join('')}</div></div>${i < P.length - 1 ? '<div class="mpline"></div>' : ''}`).join('')}<div class="mpstep end"><div class="mpnode"><span>${s.ending.icon}</span></div><div class="mpbody"><b>${esc(s.ending.title)}</b></div></div></div><p class="mdim">Otras decisiones habrían llevado a otra historia. ¡Prueba otro camino!</p></div>`;
}
// colección de finales descubiertos (se guarda en este móvil)
function endingsHTML(s, id) {
  const key = `jca_finales_${s.gid || 'misterio'}`;
  let got = [];
  try { got = JSON.parse(localStorage.getItem(key) || '[]'); if (!got.includes(id)) { got.push(id); localStorage.setItem(key, JSON.stringify(got)); } } catch { got = [id]; }
  const all = Object.keys(ENDINGS);
  return `<div class="mcoll"><h3>🏅 Finales descubiertos: ${got.length} de ${all.length}</h3><div class="mcollg">${all.map((k) => `<span class="${got.includes(k) ? 'on' : ''} ${k === id ? 'now' : ''}" title="${got.includes(k) ? esc(ENDINGS[k].title) : '???'}">${got.includes(k) ? (k === 'victima' ? KD(s).victimEnd.icon : ENDINGS[k].icon) : '❔'}</span>`).join('')}</div></div>`;
}
