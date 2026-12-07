// Objetos del escenario dibujados en SVG (muebles, adornos, cosas del exterior) para que formen parte del decorado.
// Cada objeto se reconoce por su nombre y se dibuja con un "arquetipo": estantería, escritorio, baúl, cuadro…
// También: el cuerpo de la víctima, las señales de lucha y los rastros pequeños que solo se ven con la lupa.

const rnd = (seed) => { let a = seed >>> 0; return () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296; }; };
const hash = (s) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
const WOODS = [['#6b4423', '#4a2e17', '#8a5a30'], ['#5a3a22', '#3a2412', '#7a5232'], ['#7a4a2a', '#4f2f18', '#9a6a3a'], ['#4a3020', '#2e1d12', '#6a4630']];
const FABRIC = ['#6a1a2a', '#1f3a5a', '#2f5a3a', '#5a3a6a', '#7a5a1a', '#3a3a3a'];
const shade = (hex, f) => { const n = parseInt(hex.slice(1), 16); const c = (v) => Math.max(0, Math.min(255, Math.round(v * f))); return `#${((c(n >> 16) << 16) | (c((n >> 8) & 255) << 8) | c(n & 255)).toString(16).padStart(6, '0')}`; };

// arquetipos: [regex, tipo]. El orden importa (lo más concreto primero).
const MATCH = [
  [/vitrina forzada|vitrina vac/, 'vitrinerota'], [/lugar de la desaparición/, 'lucha'], [/^rastro de /, 'panuelo'],
  [/cad[aá]ver|cuerpo de|inconsciente/, 'cuerpo'],
  [/escaler|escalinata|escalerilla/, 'escalera'], [/tienda|toldo|cabaña/, 'tienda'], [/jaula/, 'jaula'], [/telón|decorado/, 'telon'], [/timón/, 'timon'],
  [/salvavidas/, 'salvavidas'], [/ancla/, 'ancla'], [/bandera/, 'bandera'], [/huellas/, 'huellas'],
  [/cuadra|poni|elefante|camello|perros|cabras|gato|loro|murciélago|ranas|nidos|palomar|orilla|osito|peluche|mástil|monociclo|bicicleta|cabina|grieta|trampa|piscina|sauna|ventisquero|río abajo|vista al mar|pilar|tambor|timbal|instrumentos|calaveras|muro movedizo|panel suelto|ducha|lavabo|extintor|antena|pararrayos|murete|cornisa|montacargas|alcantarilla|ofrendas|serpiente tallada|gancho|plataforma|testigos de hielo|carbonera|leñera|gran lente|engranajes|poleas|contrapesos|palancas|tablones|remos|restos|rincón|telarañas|despensa|carrito/, 'suelo'],
  [/caja fuerte|puerta blindada|rueda de combinación|combinación|cerradura reforzada/, 'caja'],
  [/vitrina|expositor|canopos|ánforas|jarr[oó]n|vasijas|jarras/, 'vitrina'],
  [/estanter|librer|legajos|botellero|archivador|ficheros|armario de libros|herbario|cajas de seguridad|caja 1|caja 2|estantes/, 'estante'],
  [/reloj/, 'reloj'],
  [/espejo/, 'espejo'],
  [/retrato|cuadro|marco|bodegón|foto|mapa|carta náutica|cartas celestes|pizarra|cartel|papiro|relieve|muro de jerogl|planos|letrero|bando/, 'cuadro'],
  [/ventan|claraboya|lucernario|cortin|balcón|cúpula|biombo|vidriera/, 'ventana'],
  [/puerta|portón|trampilla|verja|sacrist|confesionario|salida falsa|cobertizo|caseta|pasadizo|cueva|agujero/, 'puerta'],
  [/piano|órgano|organillo/, 'piano'],
  [/chimenea|estufa|fog[oó]n|caldera|hornillo|hoguera|fogata|horno/, 'fuego'],
  [/cama|litera|catre|camilla|hamaca/, 'cama'],
  [/armario|guardarropa|vestuario|perchero|abrigos|ropa tendida|ropa/, 'armario'],
  [/sof[aá]|div[aá]n|sillón|mecedora/, 'sillon'],
  [/silla|taburete|banco|bancos|reclinatorio|gradas|tumbona|trono/, 'silla'],
  [/escritorio|mesa|barra|mostrador|bancada|tocador|aparador|ventanilla|atril|caballete|tarima/, 'mesa'],
  [/baúl|maleta|cofre|petate|maletero|equipaje|mochila|bolsa|ajuar|tesoro/, 'baul'],
  [/caja|cajas|cajón|cajones|paquete|premios|repuestos|provisiones|latas/, 'cajas'],
  [/barril|bidón|bidones|tonel|cubo|abrevadero|fregadero|cubitera|olla|barreño|aceite|queroseno|alquitrán|salazón/, 'barril'],
  [/estatua|busto|anubis|cabeza de piedra|pedestal|guardiana|columna|sarcófago|ídolo|esqueleto|muñeco de nieve|maqueta|armadura|altar/, 'estatua'],
  [/fuente|pozo|poza|cascada/, 'fuente'],
  [/carruaje|carreta|carromato|carretilla|automóvil|coche|trineo|carro/, 'carro'],
  [/barca|bote|canoa|lancha|vela|casco|barco/, 'barca'],
  [/lápida|cruz/, 'lapida'],
  [/roca|rocas|rocalla|saliente|escombros|duna|piedra suelta|rompeolas/, 'roca'],
  [/árbol|ciprés|abeto|palmera|seto|laberinto|bosque/, 'arbol'],
  [/planta|maceta|rosal|cactus|orquídea|helecho|parterre|buganvilla|matorral|hierbas|raíces|jardinera/, 'planta'],
  [/candelabro|vela|cirio|farol|lámpara|quinqué|antorcha|linterna|farolillo|bombilla|foco|mecha|aplique|lamparita/, 'lampara'],
  [/globo|telescopio|catalejo|teodolito|radiotel|prismáticos|mira|termómetro|báscula|ruleta|rueda|motor|maquinaria|llaves de paso|cuadro de los fusibles/, 'aparato'],
  [/cuerda|cabos|redes|red\b|amarras|arreos|arneses|cadena|liana|cuerdas/, 'cuerdas'],
  [/paja|pajar|sacos|leña|montón|nieve|huesos|basura|trapos|cubos de basura|nasas/, 'monton'],
];
export function propType(label) {
  const l = label.toLowerCase();
  for (const [re, t] of MATCH) if (re.test(l)) return t;
  return 'peana';
}
// tamaño (alto en % de la escena), si va pegado a la pared y a qué altura
const SIZE = {
  estante: { h: 54, back: true }, armario: { h: 50, back: true }, reloj: { h: 50, back: true }, puerta: { h: 52, back: true }, cortina: { h: 50, back: true }, piano: { h: 32, back: true }, fuego: { h: 36, back: true },
  ventana: { h: 34, wall: 42 }, cuadro: { h: 22, wall: 50 }, espejo: { h: 28, wall: 44 },
  mesa: { h: 28 }, cama: { h: 26 }, sillon: { h: 26 }, silla: { h: 24 }, baul: { h: 16 }, cajas: { h: 22 }, barril: { h: 22 }, caja: { h: 30 }, vitrina: { h: 36 }, vitrinerota: { h: 36 },
  estatua: { h: 44 }, fuente: { h: 28 }, carro: { h: 34 }, barca: { h: 20 }, lapida: { h: 20 }, roca: { h: 16 }, arbol: { h: 72, back: true }, planta: { h: 26 }, lampara: { h: 34 },
  escalera: { h: 50, back: true }, tienda: { h: 40 }, jaula: { h: 34 }, telon: { h: 64, back: true }, timon: { h: 34 }, salvavidas: { h: 18, wall: 40 }, ancla: { h: 28 }, bandera: { h: 40 }, huellas: { h: 7 }, suelo: { h: 14 },
  aparato: { h: 30 }, cuerdas: { h: 12 }, monton: { h: 16 }, peana: { h: 22 }, cuerpo: { h: 13 }, lucha: { h: 22 }, panuelo: { h: 7 },
};
export const propSize = (t) => SIZE[t] || SIZE.peana;

// lo que dice el detective al mirar (gratis, sin gastar tiempo)
const LOOK = {
  estante: ['Llena hasta arriba. Si alguien escondió algo aquí, habrá que mirar libro por libro.', 'Hay huecos en el polvo: alguien ha movido cosas hace poco… o no.'],
  armario: ['Puertas cerradas. Dentro cabe de todo… incluso una persona.', 'Huele a naftalina y a secretos.'],
  reloj: ['El tictac llena el silencio. ¿Habrá algo dentro de la caja del péndulo?', 'Marca la hora con precisión. Un buen testigo, si supiera hablar.'],
  puerta: ['Una puerta. ¿Quién habrá pasado por aquí esta noche?', 'Cerrada, pero no con llave. Detrás puede haber algo.'],
  piano: ['Teclas amarillentas. Bajo la tapa cabe más de lo que parece.'], fuego: ['Las brasas aún están calientes. Alguien pudo quemar algo aquí.'],
  cortina: ['Cortinas gruesas, de las que tapan a una persona entera.', 'Detrás de unas cortinas así cabe alguien escondido.'],
  ventana: ['Da a la noche. ¿Se puede entrar o salir por aquí?', 'El cristal está empañado. Alguien estuvo mirando hacia fuera.'],
  cuadro: ['Un cuadro algo torcido… ¿lo habrán movido?', 'Detrás de un cuadro se esconden muchas cosas.'], espejo: ['Te devuelve tu propia mirada cansada. El marco es grueso.'],
  mesa: ['Tiene cajones. Los cajones siempre guardan algo.', 'Papeles, manchas, migas… un buen sitio para buscar.'], cama: ['Deshecha a medias. Alguien se levantó con prisa.'],
  sillon: ['El cojín está hundido. Entre los cojines se pierden muchas cosas.'], silla: ['Una silla corriente. ¿Algo debajo?'],
  baul: ['Pesado, con herrajes. Puede guardar cualquier cosa.'], cajas: ['Cajas y más cajas. Habrá que abrirlas.'], barril: ['Huele fuerte. ¿Hay algo flotando o escondido detrás?'],
  caja: ['Acero y una cerradura seria. Aquí se guardan las cosas que importan.'], vitrina: ['Cristal limpio y piezas valiosas.'], vitrinerota: ['El cristal está roto. Mira bien cómo lo abrieron.'],
  estatua: ['Fría y silenciosa. La base parece hueca.'], fuente: ['El agua está turbia. Algo podría estar en el fondo.'], carro: ['Ruedas con barro fresco.'],
  barca: ['Amarrada de cualquier manera. Alguien la usó hace poco.'], lapida: ['Un nombre borrado por el tiempo.'], roca: ['Una roca grande. Detrás hay un hueco.'],
  arbol: ['Ramas y sombras. Buen escondite.'], planta: ['La tierra está removida…'], lampara: ['La luz tiembla. Hay cera fresca en el suelo.'],
  aparato: ['Un aparato curioso. Merece la pena mirarlo de cerca.'], cuerdas: ['Cuerdas enredadas. ¿Falta algún trozo?'], monton: ['Un montón revuelto. Habrá que remover.'],
  peana: ['Merece la pena mirarlo de cerca.'], suelo: ['Merece la pena mirarlo de cerca.', 'Aquí podría haber algo escondido.'], escalera: ['¿Adónde lleva? Alguien pudo subir… o bajar.'], tienda: ['La lona se mueve con el viento. Dentro puede haber de todo.'],
  jaula: ['Barrotes gruesos. ¿Está bien cerrada?'], telon: ['Detrás del telón cabe un ejército.'], timon: ['El timón está atado. Alguien manejó el barco esta noche.'], salvavidas: ['¿Falta alguno?'], ancla: ['Oxidada y pesadísima.'], bandera: ['Alguien la clavó hace poco.'], huellas: ['Huellas. ¿De quién serán?'], cuerpo: ['Mejor examinarlo con calma: el cuerpo cuenta cómo pasó todo.'], lucha: ['Sillas volcadas y cosas por el suelo: aquí pasó algo.'], panuelo: ['Algo tirado en el suelo…'],
};
export const lookText = (t, seed) => { const l = LOOK[t] || LOOK.peana; return l[seed % l.length]; };

// ---------- dibujos ----------
const V = (w, h, s) => ({ vb: [w, h], svg: s });
function draw(t, o, R, place) {
  const [wd, wdD, wdL] = WOODS[Math.floor(R() * WOODS.length)];
  const fab = FABRIC[Math.floor(R() * FABRIC.length)];
  const metal = '#7d838a', metalD = '#4a4f55';
  switch (t) {
    case 'estante': {
      const bottles = /botell/.test(o.label), files = /legajo|fichero|archiv|caja/.test(o.label), herb = /herbario/.test(o.label);
      let s = `<rect x="4" y="4" width="112" height="196" fill="${wdD}"/><rect x="10" y="10" width="100" height="186" fill="${shade(wdD, 0.6)}"/>`;
      for (let r = 0; r < 5; r++) {
        const y = 12 + r * 37;
        let x = 12;
        while (x < 104) {
          if (bottles) { s += `<rect x="${x}" y="${y + 12}" width="8" height="22" rx="3" fill="${['#2a4a2a', '#4a1a1a', '#3a3020'][Math.floor(R() * 3)]}"/><rect x="${x + 2.5}" y="${y + 6}" width="3" height="8" fill="#222"/>`; x += 11; continue; }
          if (files) { const w = 14 + R() * 6; s += `<rect x="${x}" y="${y + 8}" width="${w}" height="26" fill="${['#c8b88a', '#9a8a6a', '#b8a070'][Math.floor(R() * 3)]}"/><rect x="${x + 3}" y="${y + 14}" width="${w - 6}" height="4" fill="#fff" opacity=".5"/>`; x += w + 2; continue; }
          if (herb) { s += `<rect x="${x}" y="${y + 6}" width="18" height="28" fill="#e8dcc0"/><path d="M${x + 9} ${y + 30} q-6 -10 0 -20 q6 10 0 20" fill="#3a6a3a"/>`; x += 21; continue; }
          const w = 5 + R() * 8, h = 22 + R() * 10;
          if (R() < 0.12) { s += `<rect x="${x}" y="${y + 34 - 8}" width="22" height="8" fill="${['#7a2e2e', '#2e4a7a', '#2e6a46'][Math.floor(R() * 3)]}"/>`; x += 24; continue; }
          s += `<rect x="${x}" y="${y + 34 - h}" width="${w}" height="${h}" fill="${['#7a2e2e', '#2e4a7a', '#2e6a46', '#7a6a2e', '#5a2e6a', '#8a5a2e', '#3a3a3a'][Math.floor(R() * 7)]}"/><rect x="${x}" y="${y + 38 - h}" width="${w}" height="2" fill="#d4af37" opacity=".6"/>`;
          x += w + 1;
        }
        s += `<rect x="8" y="${y + 34}" width="104" height="5" fill="${wd}"/>`;
      }
      return V(120, 200, s + `<rect x="0" y="0" width="120" height="8" fill="${wdL}"/><rect x="0" y="196" width="120" height="4" fill="${wdD}"/>`);
    }
    case 'armario': {
      const coat = /perchero|abrigos|ropa/.test(o.label);
      if (coat) return V(80, 200, `<rect x="37" y="20" width="6" height="176" fill="${wdD}"/><ellipse cx="40" cy="196" rx="26" ry="5" fill="${wdD}"/><path d="M20 28 h40" stroke="${wd}" stroke-width="5"/><path d="M22 30 q-14 40 -6 90 h28 q4 -50 -6 -90z" fill="${fab}"/><path d="M58 30 q12 30 6 70 h-20 q0 -40 6 -70z" fill="${shade(fab, 1.4)}"/><ellipse cx="54" cy="22" rx="14" ry="5" fill="#2a2a2a"/><rect x="46" y="10" width="16" height="12" fill="#2a2a2a"/>`);
      return V(120, 200, `<rect x="6" y="10" width="108" height="186" rx="4" fill="${wd}"/><rect x="0" y="4" width="120" height="12" fill="${wdL}"/><rect x="14" y="24" width="44" height="160" fill="${wdD}" opacity=".5"/><rect x="62" y="24" width="44" height="160" fill="${wdD}" opacity=".5"/><rect x="20" y="32" width="32" height="64" fill="${wdL}" opacity=".25"/><rect x="68" y="32" width="32" height="64" fill="${wdL}" opacity=".25"/><circle cx="54" cy="110" r="3" fill="#d4af37"/><circle cx="66" cy="110" r="3" fill="#d4af37"/><rect x="10" y="190" width="10" height="10" fill="${wdD}"/><rect x="100" y="190" width="10" height="10" fill="${wdD}"/>`);
    }
    case 'reloj': return V(60, 200, `<rect x="12" y="40" width="36" height="150" fill="${wd}"/><rect x="6" y="186" width="48" height="14" fill="${wdD}"/><path d="M8 44 q22 -44 44 0z" fill="${wdD}"/><circle cx="30" cy="40" r="17" fill="#f3ead2" stroke="#d4af37" stroke-width="3"/><path d="M30 40 V28 M30 40 L38 44" stroke="#222" stroke-width="2"/><rect x="18" y="70" width="24" height="100" fill="${shade(wdD, 0.6)}"/><line x1="30" y1="72" x2="30" y2="140" stroke="#d4af37" stroke-width="2" class="mpend"/><circle cx="30" cy="142" r="8" fill="#d4af37" class="mpend"/>`);
    case 'puerta': {
      const outdoor = place.out, cave = /cueva|agujero|pasadizo/.test(o.label);
      if (cave) return V(140, 160, `<path d="M0 160 q10 -150 70 -156 q60 6 70 156z" fill="#4a4238"/><path d="M24 160 q6 -110 46 -116 q40 6 46 116z" fill="#0a0806"/><path d="M40 160 q4 -60 30 -70 q26 10 30 70z" fill="#000" opacity=".7"/>`);
      if (/verja/.test(o.label)) return V(140, 160, `${Array.from({ length: 9 }, (_, i) => `<rect x="${8 + i * 15}" y="20" width="5" height="140" fill="#1a1a1a"/><path d="M${10.5 + i * 15} 10 l-5 12 h10z" fill="#1a1a1a"/>`).join('')}<rect x="0" y="40" width="140" height="6" fill="#1a1a1a"/><rect x="0" y="130" width="140" height="6" fill="#1a1a1a"/>`);
      if (/cobertizo|caseta/.test(o.label)) return V(140, 160, `<path d="M10 60 L70 10 L130 60z" fill="${wdD}"/><rect x="18" y="56" width="104" height="104" fill="${wd}"/>${Array.from({ length: 7 }, (_, i) => `<line x1="${18 + i * 15}" y1="56" x2="${18 + i * 15}" y2="160" stroke="${wdD}" stroke-width="2"/>`).join('')}<rect x="54" y="90" width="34" height="70" fill="${shade(wdD, 0.5)}"/>`);
      if (/trampilla/.test(o.label)) return V(140, 40, `<path d="M10 40 L30 6 H110 L130 40z" fill="${wd}"/><path d="M20 34 L36 10 H104 L120 34z" fill="none" stroke="${wdD}" stroke-width="3"/><circle cx="70" cy="22" r="5" fill="none" stroke="#888" stroke-width="3"/>`);
      return V(90, 200, `<rect x="0" y="0" width="90" height="200" fill="${outdoor ? '#3a3a3a' : wdL}"/><rect x="8" y="8" width="74" height="192" fill="${wd}"/><rect x="16" y="18" width="26" height="70" fill="${wdD}" opacity=".5"/><rect x="48" y="18" width="26" height="70" fill="${wdD}" opacity=".5"/><rect x="16" y="104" width="26" height="80" fill="${wdD}" opacity=".5"/><rect x="48" y="104" width="26" height="80" fill="${wdD}" opacity=".5"/><circle cx="70" cy="100" r="4" fill="#d4af37"/><rect x="8" y="196" width="74" height="4" fill="#ffd27a" opacity=".35"/>`);
    }
    case 'piano': return V(200, 130, `<rect x="10" y="10" width="180" height="70" rx="6" fill="#141414"/><rect x="10" y="10" width="180" height="10" fill="#2a2a2a"/><rect x="20" y="80" width="160" height="16" fill="#f3ead2"/>${Array.from({ length: 20 }, (_, i) => `<line x1="${20 + i * 8}" y1="80" x2="${20 + i * 8}" y2="96" stroke="#999" stroke-width="1"/>${i % 7 !== 2 && i % 7 !== 6 ? `<rect x="${25 + i * 8}" y="80" width="5" height="10" fill="#111"/>` : ''}`).join('')}<rect x="10" y="96" width="180" height="10" fill="#141414"/><rect x="20" y="106" width="10" height="24" fill="#141414"/><rect x="170" y="106" width="10" height="24" fill="#141414"/><rect x="80" y="22" width="40" height="30" fill="#f3ead2" opacity=".8"/><path d="M86 30 h28 M86 36 h28 M86 42 h20" stroke="#333" stroke-width="1.5"/>`);
    case 'fuego': {
      if (place.out || /hoguera|fogata/.test(o.label)) return V(120, 90, `<ellipse cx="60" cy="80" rx="54" ry="10" fill="#3a2a1a"/>${Array.from({ length: 8 }, (_, i) => `<ellipse cx="${18 + i * 12}" cy="${76 + (i % 2) * 4}" rx="9" ry="7" fill="#5a5048"/>`).join('')}<path d="M30 78 l60 -12 M34 66 l56 14" stroke="#4a2e17" stroke-width="8"/><path d="M40 72 q0 -40 20 -60 q6 30 20 20 q6 20 0 40z" fill="#ff7b25" class="mflick"/><path d="M50 72 q0 -24 12 -38 q6 20 12 30 q0 6 -4 8z" fill="#ffd34d" class="mflick"/><circle cx="60" cy="50" r="48" fill="#ff8a3d" opacity=".15" class="mflick"/>`);
      if (/caldera|estufa/.test(o.label)) return V(110, 150, `<rect x="15" y="20" width="80" height="120" rx="20" fill="${metalD}"/><rect x="25" y="30" width="60" height="100" rx="14" fill="${metal}" opacity=".5"/><rect x="35" y="80" width="40" height="30" fill="#1a0a05"/><path d="M40 110 q8 -20 15 -8 q6 -14 14 8z" fill="#ff7b25" class="mflick"/><rect x="48" y="0" width="14" height="22" fill="${metalD}"/><circle cx="55" cy="55" r="9" fill="#ddd" stroke="#333" stroke-width="2"/><path d="M55 55 l5 -4" stroke="#c00" stroke-width="2"/><rect x="10" y="140" width="90" height="10" fill="#222"/>`);
      return V(160, 140, `<rect x="0" y="0" width="160" height="16" fill="${wdL}"/><rect x="8" y="16" width="144" height="124" fill="#5a4a3a"/><rect x="32" y="46" width="96" height="94" fill="#140a05"/><path d="M50 140 q10 -50 30 -24 q6 -40 26 0 q10 -20 12 24z" fill="#ff7b25" class="mflick"/><path d="M64 140 q8 -30 18 -12 q6 -20 14 12z" fill="#ffd34d" class="mflick"/><rect x="40" y="130" width="80" height="10" fill="#3a2a1a"/><circle cx="80" cy="110" r="70" fill="#ff8a3d" opacity=".12" class="mflick"/>`);
    }
    case 'cortina': { const c = ['#6b1f2a', '#2a3f5a', '#4a5a2a', '#5a3a6a'][Math.floor(R() * 4)];
      const fold = (x0, dir) => Array.from({ length: 5 }, (_, i) => `<path d="M${x0 + dir * i * 9} 12 q${dir * 6} 90 ${dir * (2 + i * 3)} 186" stroke="#000" stroke-opacity=".22" stroke-width="3" fill="none"/>`).join('');
      return V(120, 200, `<rect x="0" y="2" width="120" height="8" rx="4" fill="#8a6a2a"/><circle cx="4" cy="6" r="6" fill="#c9a24a"/><circle cx="116" cy="6" r="6" fill="#c9a24a"/><path d="M4 10 H52 q-4 60 -22 96 q12 50 6 94 H4z" fill="${c}"/><path d="M116 10 H68 q4 60 22 96 q-12 50 -6 94 H116z" fill="${c}"/>${fold(10, 1)}${fold(110, -1)}<path d="M22 104 q10 4 18 -2" stroke="#c9a24a" stroke-width="4" fill="none"/><path d="M98 104 q-10 4 -18 -2" stroke="#c9a24a" stroke-width="4" fill="none"/><path d="M4 10 H116 v14 q-14 10 -28 0 q-14 10 -28 0 q-14 10 -28 0 q-14 10 -28 0 q-4 3 -8 2z" fill="${c}"/><path d="M4 24 q14 10 28 0 q14 10 28 0 q14 10 28 0 q14 10 28 0" stroke="#000" stroke-opacity=".3" fill="none" stroke-width="2"/>`);
    }
    case 'ventana': return V(140, 160, `<rect x="0" y="0" width="140" height="160" rx="4" fill="${wdL}"/><rect x="10" y="10" width="120" height="140" fill="#101830"/><circle cx="96" cy="44" r="14" fill="#f8f1d4" opacity=".85"/><rect x="10" y="90" width="120" height="60" fill="#9aa7b8" opacity=".18"/><path d="M70 10 V150 M10 80 H130" stroke="${wdL}" stroke-width="6"/><path d="M-6 0 q18 80 0 160 h22 q-10 -80 0 -160z M146 0 q-18 80 0 160 h-22 q10 -80 0 -160z" fill="${fab}"/>`);
    case 'cuadro': {
      const map = /mapa|carta|planos/.test(o.label), board = /pizarra/.test(o.label), papyrus = /papiro|jerogl|relieve/.test(o.label), poster = /cartel|letrero|bando/.test(o.label);
      if (board) return V(160, 100, `<rect width="160" height="100" fill="${wdD}"/><rect x="6" y="6" width="148" height="88" fill="#1f3a2a"/><path d="M16 30 h60 M16 50 h90 M16 70 h40" stroke="#e8e8d8" stroke-width="3" opacity=".7"/>`);
      if (map) return V(150, 100, `<rect width="150" height="100" fill="#d8c8a0"/><path d="M10 60 q30 -40 60 -20 t60 -10 l10 40 q-40 20 -70 10 t-60 0z" fill="#b8a070"/><path d="M30 30 l20 10 l10 30 l30 -10" stroke="#a33" stroke-width="2" stroke-dasharray="4 3" fill="none"/><text x="96" y="80" font-size="14" fill="#a33">✕</text>`);
      if (papyrus) return V(100, 130, `<rect width="100" height="130" fill="#d8c08a"/>${Array.from({ length: 6 }, (_, r) => Array.from({ length: 4 }, (_, c) => `<circle cx="${18 + c * 22}" cy="${16 + r * 20}" r="${3 + R() * 4}" fill="none" stroke="#5a3a1a" stroke-width="2"/>`).join('')).join('')}`);
      if (poster) return V(90, 120, `<rect width="90" height="120" fill="#e8d8b0"/><rect x="8" y="10" width="74" height="20" fill="#a33"/><path d="M14 44 h62 M14 56 h62 M14 68 h40" stroke="#333" stroke-width="3"/><circle cx="45" cy="96" r="14" fill="#d4af37"/>`);
      const col = ['#3a4a6a', '#6a4a2a', '#2a5a4a', '#5a2a3a'][Math.floor(R() * 4)];
      return V(110, 130, `<rect width="110" height="130" fill="#c9a54a"/><rect x="10" y="10" width="90" height="110" fill="${col}"/><circle cx="55" cy="54" r="20" fill="#d8b890"/><path d="M25 120 q30 -50 60 0z" fill="${shade(col, 0.6)}"/><rect x="10" y="10" width="90" height="110" fill="#fff" opacity=".05"/>`);
    }
    case 'espejo': return V(100, 150, `<ellipse cx="50" cy="75" rx="48" ry="73" fill="#c9a54a"/><ellipse cx="50" cy="75" rx="38" ry="62" fill="#9fb3c8"/><path d="M28 40 q10 -20 26 -24" stroke="#fff" stroke-width="5" opacity=".5" fill="none"/><ellipse cx="50" cy="75" rx="38" ry="62" fill="#000" opacity=".2"/>`);
    case 'mesa': {
      const tocador = /tocador/.test(o.label), barra = /barra|mostrador|ventanilla/.test(o.label);
      if (barra) return V(220, 110, `<rect x="0" y="16" width="220" height="94" fill="${wd}"/><rect x="0" y="6" width="220" height="14" fill="${wdL}"/>${Array.from({ length: 5 }, (_, i) => `<rect x="${12 + i * 42}" y="32" width="34" height="66" fill="${wdD}" opacity=".5"/>`).join('')}<rect x="30" y="-14" width="8" height="20" rx="2" fill="#2a4a2a"/><rect x="160" y="-10" width="12" height="16" rx="2" fill="#ddd" opacity=".7"/>`);
      let s = `<rect x="0" y="34" width="180" height="12" fill="${wdL}"/><rect x="10" y="46" width="160" height="40" fill="${wd}"/><rect x="18" y="52" width="40" height="28" fill="${wdD}" opacity=".5"/><rect x="122" y="52" width="40" height="28" fill="${wdD}" opacity=".5"/><circle cx="38" cy="66" r="3" fill="#d4af37"/><circle cx="142" cy="66" r="3" fill="#d4af37"/><rect x="12" y="86" width="10" height="34" fill="${wdD}"/><rect x="158" y="86" width="10" height="34" fill="${wdD}"/>`;
      if (tocador) s += `<ellipse cx="90" cy="0" rx="34" ry="34" fill="#c9a54a"/><ellipse cx="90" cy="0" rx="26" ry="28" fill="#9fb3c8"/><rect x="40" y="22" width="8" height="12" rx="3" fill="#e07a9a"/><rect x="130" y="24" width="10" height="10" rx="5" fill="#ddd"/>`;
      else s += `<rect x="30" y="24" width="40" height="10" fill="#efe6d0" transform="rotate(-6 50 30)"/><rect x="34" y="20" width="36" height="10" fill="#f6efdc" transform="rotate(4 50 25)"/><rect x="120" y="14" width="10" height="20" fill="#f8f1e0"/><path d="M125 4 q5 6 0 10 q-5 -4 0 -10z" fill="#ffcf5a" class="mflick"/><circle cx="125" cy="12" r="14" fill="#ffd27a" opacity=".2" class="mflick"/>`;
      return V(180, 120, s);
    }
    case 'cama': return V(200, 110, `<rect x="0" y="10" width="14" height="100" fill="${wdD}"/><rect x="186" y="40" width="14" height="70" fill="${wdD}"/><rect x="8" y="50" width="184" height="36" fill="#efe6d0"/><path d="M40 46 q40 -12 152 4 v36 h-152z" fill="${fab}"/><path d="M40 60 q60 10 152 -2" stroke="#000" opacity=".15" stroke-width="4" fill="none"/><ellipse cx="34" cy="50" rx="22" ry="12" fill="#fff"/><rect x="8" y="86" width="184" height="10" fill="${wd}"/>`);
    case 'sillon': return V(150, 110, `<rect x="10" y="10" width="130" height="60" rx="20" fill="${fab}"/><rect x="0" y="50" width="32" height="50" rx="12" fill="${shade(fab, 0.8)}"/><rect x="118" y="50" width="32" height="50" rx="12" fill="${shade(fab, 0.8)}"/><rect x="26" y="60" width="98" height="30" rx="8" fill="${shade(fab, 1.2)}"/><rect x="12" y="98" width="10" height="12" fill="${wdD}"/><rect x="128" y="98" width="10" height="12" fill="${wdD}"/>`);
    case 'silla': {
      if (/banco|gradas|reclinatorio/.test(o.label)) return V(180, 80, `<rect x="0" y="34" width="180" height="12" fill="${wd}"/><rect x="0" y="10" width="180" height="8" fill="${wd}"/><rect x="10" y="10" width="8" height="70" fill="${wdD}"/><rect x="162" y="10" width="8" height="70" fill="${wdD}"/><rect x="0" y="22" width="180" height="6" fill="${wdD}"/>`);
      if (/trono/.test(o.label)) return V(90, 140, `<path d="M10 10 q35 -20 70 0 v70 h-70z" fill="#c9a54a"/><rect x="20" y="20" width="50" height="60" fill="#8a1a2a"/><rect x="4" y="80" width="82" height="20" fill="#c9a54a"/><rect x="8" y="100" width="10" height="40" fill="#8a6a2a"/><rect x="72" y="100" width="10" height="40" fill="#8a6a2a"/>`);
      return V(80, 130, `<rect x="10" y="0" width="60" height="64" rx="6" fill="${wd}"/><rect x="18" y="8" width="44" height="48" fill="${fab}"/><rect x="4" y="64" width="72" height="14" fill="${wdL}"/><rect x="8" y="78" width="8" height="52" fill="${wdD}"/><rect x="64" y="78" width="8" height="52" fill="${wdD}"/>`);
    }
    case 'baul': return V(140, 90, `<rect x="4" y="30" width="132" height="58" rx="4" fill="${wd}"/><path d="M4 32 q66 -40 132 0z" fill="${wdL}"/><rect x="4" y="28" width="132" height="6" fill="${metalD}"/><rect x="20" y="10" width="8" height="78" fill="${metalD}"/><rect x="112" y="10" width="8" height="78" fill="${metalD}"/><rect x="60" y="40" width="20" height="18" rx="3" fill="#d4af37"/><circle cx="70" cy="49" r="3" fill="#222"/>`);
    case 'cajas': return V(150, 120, `<rect x="0" y="50" width="76" height="70" fill="#a07c46"/><path d="M0 50 l76 70 M76 50 l-76 70" stroke="#6a4a2a" stroke-width="5"/><rect x="0" y="50" width="76" height="70" fill="none" stroke="#6a4a2a" stroke-width="6"/><rect x="70" y="70" width="80" height="50" fill="#b08a52"/><rect x="70" y="70" width="80" height="50" fill="none" stroke="#7a5a2a" stroke-width="6"/><rect x="20" y="4" width="60" height="46" fill="#9a7440"/><rect x="20" y="4" width="60" height="46" fill="none" stroke="#6a4a2a" stroke-width="5"/><text x="96" y="102" font-size="16" fill="#4a2e17" font-family="serif">FRÁGIL</text>`);
    case 'barril': {
      if (/cubo|abrevadero|fregadero|cubitera|olla|barreño/.test(o.label)) return V(110, 80, `<path d="M8 10 h94 l-10 66 h-74z" fill="${metal}"/><ellipse cx="55" cy="10" rx="47" ry="8" fill="#3a5a7a"/><ellipse cx="55" cy="10" rx="47" ry="8" fill="none" stroke="${metalD}" stroke-width="4"/><path d="M14 40 h82" stroke="${metalD}" stroke-width="3"/>`);
      return V(90, 120, `<path d="M10 10 q-8 50 0 100 h70 q8 -50 0 -100z" fill="${wd}"/>${[14, 34, 60, 86, 106].map((y) => `<path d="M${y < 40 || y > 80 ? 8 : 4} ${y} h${y < 40 || y > 80 ? 74 : 82}" stroke="${metalD}" stroke-width="5"/>`).join('')}<ellipse cx="45" cy="10" rx="35" ry="7" fill="${wdD}"/>${[24, 40, 56, 72].map((x) => `<line x1="${x}" y1="12" x2="${x}" y2="108" stroke="${wdD}" stroke-width="2" opacity=".6"/>`).join('')}`);
    }
    case 'caja': return V(120, 130, `<rect x="4" y="4" width="112" height="118" rx="6" fill="${metalD}"/><rect x="12" y="12" width="96" height="102" rx="4" fill="${metal}"/><circle cx="60" cy="60" r="26" fill="#5a6068"/><circle cx="60" cy="60" r="18" fill="#9aa3ab"/>${Array.from({ length: 12 }, (_, i) => `<line x1="${60 + Math.cos(i * Math.PI / 6) * 20}" y1="${60 + Math.sin(i * Math.PI / 6) * 20}" x2="${60 + Math.cos(i * Math.PI / 6) * 24}" y2="${60 + Math.sin(i * Math.PI / 6) * 24}" stroke="#222" stroke-width="2"/>`).join('')}<rect x="92" y="50" width="8" height="24" rx="3" fill="#d4af37"/><rect x="10" y="122" width="16" height="8" fill="#222"/><rect x="94" y="122" width="16" height="8" fill="#222"/>`);
    case 'vitrina': case 'vitrinerota': {
      const broken = t === 'vitrinerota';
      const gem = broken ? '' : `<path d="M50 50 l12 -12 l12 12 l-12 16z" fill="${['#5ad', '#d55', '#5c8', '#db5'][Math.floor(R() * 4)]}"/><path d="M50 50 h24" stroke="#fff" stroke-width="1" opacity=".7"/>`;
      return V(124, 150, `<rect x="16" y="90" width="92" height="60" fill="${wd}"/><rect x="10" y="84" width="104" height="10" fill="${wdL}"/><rect x="18" y="8" width="88" height="76" fill="#bcd6e8" opacity=".25"/><rect x="18" y="8" width="88" height="76" fill="none" stroke="#c9a54a" stroke-width="4"/><rect x="40" y="66" width="44" height="18" fill="#7a1a2a"/>${gem}${broken ? '<path d="M40 30 l14 10 l-6 14 l16 -4 l8 12 M70 20 l-10 18" stroke="#fff" stroke-width="2" fill="none"/><circle cx="62" cy="40" r="16" fill="none" stroke="#fff" stroke-width="2" stroke-dasharray="4 3"/><path d="M20 150 l6 -4 l4 4 M90 148 l6 -6 l4 6" stroke="#cde" stroke-width="2"/>' : '<path d="M26 14 l20 60" stroke="#fff" stroke-width="3" opacity=".35"/>'}`);
    }
    case 'estatua': {
      if (/sarcófago/.test(o.label)) return V(200, 90, `<path d="M10 40 q0 -30 30 -30 h130 q20 0 20 30 v40 h-180z" fill="#c9a54a"/><ellipse cx="44" cy="40" rx="22" ry="26" fill="#d8b860"/><path d="M34 36 h20 M36 48 h16" stroke="#2a6a8a" stroke-width="3"/><path d="M70 20 h110 M70 40 h110 M70 60 h110" stroke="#2a6a8a" stroke-width="5" opacity=".6"/><rect x="0" y="78" width="200" height="12" fill="#6b5434"/>`);
      if (/esqueleto/.test(o.label)) return V(70, 170, `<circle cx="35" cy="20" r="14" fill="#eee"/><circle cx="30" cy="18" r="3" fill="#222"/><circle cx="40" cy="18" r="3" fill="#222"/><rect x="33" y="34" width="4" height="70" fill="#eee"/>${[44, 54, 64, 74].map((y) => `<path d="M20 ${y} q15 -6 30 0" stroke="#eee" stroke-width="4" fill="none"/>`).join('')}<path d="M35 104 l-10 60 M35 104 l10 60 M35 40 l-18 40 M35 40 l18 40" stroke="#eee" stroke-width="4"/><rect x="25" y="160" width="20" height="10" fill="#555"/>`);
      if (/muñeco de nieve/.test(o.label)) return V(90, 140, `<circle cx="45" cy="104" r="34" fill="#f4f8ff"/><circle cx="45" cy="52" r="24" fill="#f4f8ff"/><circle cx="38" cy="46" r="3" fill="#222"/><circle cx="52" cy="46" r="3" fill="#222"/><path d="M45 52 l14 4 l-14 2z" fill="#e8742a"/><rect x="28" y="16" width="34" height="14" fill="#222"/><rect x="34" y="0" width="22" height="18" fill="#222"/>`);
      if (/maqueta/.test(o.label)) return V(140, 90, `<rect x="10" y="70" width="120" height="20" fill="${wd}"/><path d="M20 60 h100 l-14 14 h-72z" fill="#5a3a1a"/><line x1="70" y1="60" x2="70" y2="6" stroke="#5a3a1a" stroke-width="3"/><path d="M72 8 l34 40 h-34z" fill="#eee"/><path d="M68 14 l-26 34 h26z" fill="#ddd"/>`);
      if (/armadura/.test(o.label)) return V(80, 190, `<ellipse cx="40" cy="22" rx="18" ry="22" fill="${metal}"/><rect x="30" y="18" width="20" height="5" fill="#222"/><path d="M14 48 h52 l-6 60 h-40z" fill="${metal}"/><path d="M26 54 h28 l-4 40 h-20z" fill="#9aa3ab"/><rect x="20" y="108" width="14" height="70" fill="${metalD}"/><rect x="46" y="108" width="14" height="70" fill="${metalD}"/><rect x="66" y="20" width="4" height="170" fill="#888"/><path d="M68 10 l-6 14 h12z" fill="#aaa"/><rect x="10" y="180" width="60" height="10" fill="#3a3a3a"/>`);
      if (/altar|pedestal/.test(o.label)) return V(120, 90, `<rect x="10" y="20" width="100" height="70" fill="#7a7368"/><rect x="0" y="10" width="120" height="14" fill="#8a8378"/><path d="M20 40 h80 M20 60 h80" stroke="#5a5348" stroke-width="3"/>`);
      const stone = /anubis|egip|guardiana/.test(o.label) ? '#2a2a2a' : /cabeza de piedra|ídolo/.test(o.label) ? '#5a6a48' : '#c8c0b0';
      if (/cabeza de piedra|ídolo/.test(o.label)) return V(110, 130, `<path d="M15 120 v-80 q40 -50 80 0 v80z" fill="${stone}"/><rect x="28" y="50" width="20" height="12" fill="#1a1a10"/><rect x="62" y="50" width="20" height="12" fill="#1a1a10"/><path d="M50 72 v18 h10 v-18" fill="${shade(stone, 0.7)}"/><rect x="36" y="98" width="38" height="8" fill="#1a1a10"/><rect x="5" y="118" width="100" height="12" fill="#4a4a3a"/>`);
      return V(80, 190, `<rect x="10" y="150" width="60" height="40" fill="${shade(stone, 0.7)}"/><rect x="4" y="146" width="72" height="8" fill="${shade(stone, 0.85)}"/>${/anubis/.test(o.label) ? `<path d="M32 30 l-6 -26 l10 16 z M48 30 l6 -26 l-10 16z" fill="${stone}"/><path d="M28 32 q12 -8 24 0 l10 18 h-18 l-4 8 h-12z" fill="${stone}"/>` : `<circle cx="40" cy="34" r="16" fill="${stone}"/>`}<path d="M24 56 q16 -10 32 0 l6 90 h-44z" fill="${stone}"/><path d="M24 60 l-12 50 M56 60 l12 40" stroke="${stone}" stroke-width="9" stroke-linecap="round"/><path d="M30 80 q10 30 2 66" stroke="#000" opacity=".15" stroke-width="4" fill="none"/>`);
    }
    case 'fuente': {
      if (/pozo/.test(o.label)) return V(120, 130, `<rect x="10" y="70" width="100" height="60" fill="#7a7368"/>${Array.from({ length: 4 }, (_, r) => Array.from({ length: 4 }, (_, c) => `<rect x="${12 + c * 25 + (r % 2) * 12}" y="${72 + r * 14}" width="22" height="12" fill="#8a8378"/>`).join('')).join('')}<ellipse cx="60" cy="70" rx="50" ry="10" fill="#1a1a1a"/><rect x="12" y="10" width="6" height="62" fill="${wdD}"/><rect x="102" y="10" width="6" height="62" fill="${wdD}"/><path d="M4 14 L60 0 L116 14z" fill="${wd}"/><line x1="60" y1="14" x2="60" y2="50" stroke="#555" stroke-width="2"/><rect x="52" y="48" width="16" height="14" fill="${wdD}"/>`);
      return V(180, 120, `<ellipse cx="90" cy="100" rx="86" ry="18" fill="#8a8a90"/><ellipse cx="90" cy="96" rx="74" ry="12" fill="#3a5a7a"/><rect x="80" y="30" width="20" height="66" fill="#8a8a90"/><ellipse cx="90" cy="32" rx="34" ry="8" fill="#8a8a90"/><path d="M90 20 q-24 10 -30 40 M90 20 q24 10 30 40" stroke="#bcd6ff" stroke-width="3" fill="none" opacity=".7"/><circle cx="90" cy="16" r="6" fill="#8a8a90"/>`);
    }
    case 'carro': {
      if (/trineo/.test(o.label)) return V(180, 80, `<path d="M10 70 h150 q20 0 16 -16" stroke="#555" stroke-width="5" fill="none"/><rect x="20" y="30" width="130" height="24" fill="${wd}"/><rect x="30" y="54" width="6" height="16" fill="${wdD}"/><rect x="130" y="54" width="6" height="16" fill="${wdD}"/><rect x="40" y="14" width="40" height="18" fill="${fab}"/>`);
      const auto = /automóvil|coche/.test(o.label);
      if (auto) return V(220, 110, `<path d="M10 70 q0 -20 30 -24 l30 -30 h70 l30 30 q40 4 40 24 v14 h-200z" fill="#1f2a4a"/><path d="M76 22 h28 v24 h-50z M110 22 h26 l22 24 h-48z" fill="#bcd6e8" opacity=".6"/><circle cx="56" cy="88" r="20" fill="#111"/><circle cx="56" cy="88" r="9" fill="#888"/><circle cx="170" cy="88" r="20" fill="#111"/><circle cx="170" cy="88" r="9" fill="#888"/><circle cx="206" cy="62" r="6" fill="#ffe7a0"/>`);
      return V(200, 150, `<path d="M20 20 q80 -30 160 0 v80 h-160z" fill="${/carromato/.test(o.label) ? '#2a5a8a' : '#e8dcc0'}"/><path d="M20 20 q80 -30 160 0" stroke="${wdD}" stroke-width="5" fill="none"/><rect x="10" y="96" width="180" height="14" fill="${wd}"/><circle cx="50" cy="120" r="28" fill="none" stroke="${wdD}" stroke-width="7"/><circle cx="150" cy="120" r="28" fill="none" stroke="${wdD}" stroke-width="7"/>${[0, 45, 90, 135].map((a) => `<line x1="${50 + Math.cos(a * Math.PI / 180) * 26}" y1="${120 + Math.sin(a * Math.PI / 180) * 26}" x2="${50 - Math.cos(a * Math.PI / 180) * 26}" y2="${120 - Math.sin(a * Math.PI / 180) * 26}" stroke="${wdD}" stroke-width="3"/><line x1="${150 + Math.cos(a * Math.PI / 180) * 26}" y1="${120 + Math.sin(a * Math.PI / 180) * 26}" x2="${150 - Math.cos(a * Math.PI / 180) * 26}" y2="${120 - Math.sin(a * Math.PI / 180) * 26}" stroke="${wdD}" stroke-width="3"/>`).join('')}<path d="M190 100 l20 -10" stroke="${wdD}" stroke-width="5"/>`);
    }
    case 'barca': return V(200, 80, `<path d="M0 30 h200 q-20 46 -60 46 h-80 q-40 0 -60 -46z" fill="${wd}"/><path d="M6 40 h188" stroke="${wdL}" stroke-width="4"/><path d="M10 52 q90 10 180 0" stroke="${wdD}" stroke-width="3" fill="none"/><path d="M70 30 l-30 -26 M130 30 l40 -20" stroke="${wdD}" stroke-width="5"/><ellipse cx="100" cy="78" rx="110" ry="5" fill="#3a5a7a" opacity=".4"/>`);
    case 'lapida': {
      if (/cruz/.test(o.label)) return V(80, 130, `<rect x="30" y="0" width="20" height="120" fill="#7a7a72"/><rect x="6" y="28" width="68" height="18" fill="#7a7a72"/><rect x="16" y="116" width="48" height="14" fill="#4a4a42"/><path d="M34 60 h12" stroke="#5a5a52" stroke-width="2"/>`);
      return V(90, 110, `<path d="M8 110 v-70 q37 -50 74 0 v70z" fill="#7a7a72"/><path d="M26 54 h38 M30 66 h30 M34 78 h22" stroke="#4a4a42" stroke-width="3"/><path d="M8 110 v-70 q37 -50 74 0" fill="none" stroke="#5a5a52" stroke-width="3"/><path d="M60 30 q8 10 16 4 q-6 14 -16 10" fill="#2f5a3a"/>`);
    }
    case 'roca': return V(160, 90, `<path d="M6 90 q-6 -40 30 -60 q30 -34 70 -20 q40 6 48 40 q8 30 0 40z" fill="#5a5348"/><path d="M40 40 q30 -20 60 -10" stroke="#7a7368" stroke-width="6" fill="none"/><path d="M110 60 q20 -6 40 8" stroke="#3a3428" stroke-width="5" fill="none"/>`);
    case 'arbol': {
      if (/palmera/.test(o.label)) return V(140, 260, `<path d="M70 260 q-10 -120 4 -200" stroke="#5a4028" stroke-width="16" fill="none"/>${[-70, -30, 10, 50, 90, 130].map((a, i) => `<path d="M74 60 q${Math.cos(a * Math.PI / 180) * 50} ${-20 + i * 6} ${Math.cos(a * Math.PI / 180) * 80} ${30 + (i % 2) * 20}" stroke="#1f5a2a" stroke-width="14" fill="none" stroke-linecap="round"/>`).join('')}`);
      if (/seto|laberinto/.test(o.label)) return V(220, 140, `<rect x="0" y="10" width="220" height="130" rx="40" fill="#1f4a2a"/>${Array.from({ length: 30 }, () => `<circle cx="${R() * 220}" cy="${10 + R() * 120}" r="${6 + R() * 10}" fill="${['#2a5a34', '#183a22'][Math.floor(R() * 2)]}"/>`).join('')}`);
      const snow = /abeto/.test(o.label);
      if (snow || /ciprés/.test(o.label)) return V(120, 260, `<rect x="54" y="220" width="12" height="40" fill="#3a2a1a"/><path d="M60 0 l-50 120 h24 l-34 100 h120 l-34 -100 h24z" fill="#173a2a"/>${snow ? '<path d="M60 0 l-20 50 h40z" fill="#fff" opacity=".85"/>' : ''}`);
      return V(200, 260, `<path d="M90 260 q-6 -80 4 -130 M100 160 q20 -30 50 -40 M92 170 q-30 -20 -56 -20" stroke="#3a2a1a" stroke-width="14" fill="none"/><circle cx="100" cy="90" r="70" fill="#173a2a"/><circle cx="50" cy="120" r="44" fill="#1f4a2a"/><circle cx="150" cy="116" r="46" fill="#1a4026"/>`);
    }
    case 'planta': {
      if (/cactus/.test(o.label)) return V(80, 120, `<path d="M16 90 h48 l-6 30 h-36z" fill="#a0522d"/><rect x="32" y="20" width="16" height="72" rx="8" fill="#3a7a3a"/><path d="M32 60 h-10 q-6 0 -6 -10 v-14" stroke="#3a7a3a" stroke-width="10" fill="none" stroke-linecap="round"/><path d="M48 50 h10 q6 0 6 -10 v-10" stroke="#3a7a3a" stroke-width="10" fill="none" stroke-linecap="round"/>`);
      const flowers = /rosal|orquídea|parterre|buganvilla/.test(o.label);
      return V(110, 130, `<path d="M28 96 h54 l-8 34 h-38z" fill="${place.out ? '#5a5348' : '#a0522d'}"/><rect x="24" y="92" width="62" height="8" fill="${place.out ? '#6a6358' : '#b8643a'}"/>${Array.from({ length: 9 }, (_, i) => `<path d="M55 96 q${(i - 4) * 12} -${50 + R() * 40} ${(i - 4) * 20} -${30 + R() * 30}" stroke="${['#2a6a2a', '#1f5a22', '#3a7a3a'][i % 3]}" stroke-width="${7 + R() * 4}" fill="none" stroke-linecap="round"/>`).join('')}${flowers ? Array.from({ length: 6 }, () => `<circle cx="${20 + R() * 70}" cy="${20 + R() * 50}" r="6" fill="${['#d8384a', '#e88ab0', '#fff', '#c040a0'][Math.floor(R() * 4)]}"/>`).join('') : ''}`);
    }
    case 'lampara': {
      const candle = /candelabro|vela|cirio/.test(o.label), torch = /antorcha/.test(o.label);
      if (torch) return V(40, 160, `<rect x="16" y="40" width="8" height="120" fill="#4a3018"/><path d="M20 4 q14 20 0 40 q-14 -20 0 -40z" fill="#ff9d2a" class="mflick"/><circle cx="20" cy="30" r="40" fill="#ff9d2a" opacity=".15" class="mflick"/>`);
      if (candle) return V(110, 160, `<path d="M55 150 v-60 M20 90 q35 30 70 0 M55 90 v-10" stroke="#c9a54a" stroke-width="6" fill="none"/><ellipse cx="55" cy="154" rx="26" ry="6" fill="#c9a54a"/>${[20, 55, 90].map((x) => `<rect x="${x - 5}" y="${x === 55 ? 50 : 62}" width="10" height="${x === 55 ? 30 : 28}" fill="#f8f1e0"/><path d="M${x} ${x === 55 ? 36 : 48} q6 8 0 14 q-6 -6 0 -14z" fill="#ffcf5a" class="mflick"/><circle cx="${x}" cy="${x === 55 ? 44 : 56}" r="22" fill="#ffd27a" opacity=".2" class="mflick"/>`).join('')}`);
      return V(70, 170, `<rect x="32" y="40" width="6" height="124" fill="#2a2a2a"/><ellipse cx="35" cy="166" rx="22" ry="5" fill="#2a2a2a"/><path d="M14 46 L24 10 H46 L56 46z" fill="#e8d0a0" opacity=".9"/><circle cx="35" cy="36" r="10" fill="#fff3c0" class="mflick"/><circle cx="35" cy="36" r="44" fill="#ffd27a" opacity=".18" class="mflick"/>`);
    }
    case 'aparato': {
      if (/globo/.test(o.label)) return V(80, 130, `<circle cx="40" cy="44" r="34" fill="#3a6a9a"/><path d="M20 30 q10 -10 24 -4 q6 12 -6 18 q-12 6 -18 -14z M48 56 q10 -4 16 6 q-6 10 -16 4z" fill="#c8b070"/><path d="M6 44 a34 34 0 0 0 68 0" stroke="#c9a54a" stroke-width="4" fill="none"/><rect x="36" y="78" width="8" height="40" fill="${wdD}"/><ellipse cx="40" cy="122" rx="24" ry="6" fill="${wd}"/>`);
      if (/telescopio|catalejo|teodolito|mira/.test(o.label)) return V(110, 160, `<rect x="20" y="40" width="80" height="16" rx="6" fill="#c9a54a" transform="rotate(-30 60 48)"/><path d="M60 60 l-30 96 M60 60 l30 96 M60 60 v96" stroke="${wdD}" stroke-width="5"/>`);
      if (/radiotel/.test(o.label)) return V(120, 100, `<rect x="0" y="40" width="120" height="60" fill="${wd}"/><rect x="10" y="10" width="100" height="40" fill="#3a3a3a"/><circle cx="34" cy="30" r="10" fill="#ddd"/><circle cx="86" cy="30" r="10" fill="#ddd"/><rect x="50" y="20" width="20" height="16" fill="#9f9" opacity=".6" class="mflick"/><path d="M60 10 v-10" stroke="#555" stroke-width="3"/>`);
      if (/ruleta|rueda/.test(o.label)) return V(130, 80, `<ellipse cx="65" cy="50" rx="62" ry="26" fill="${wdD}"/><ellipse cx="65" cy="44" rx="52" ry="20" fill="#1a5a2a"/>${Array.from({ length: 16 }, (_, i) => `<line x1="65" y1="44" x2="${65 + Math.cos(i * Math.PI / 8) * 50}" y2="${44 + Math.sin(i * Math.PI / 8) * 19}" stroke="${i % 2 ? '#c22' : '#111'}" stroke-width="5"/>`).join('')}<circle cx="65" cy="44" r="8" fill="#c9a54a"/>`);
      return V(120, 110, `<rect x="10" y="30" width="100" height="70" rx="6" fill="${metalD}"/>${Array.from({ length: 3 }, (_, i) => `<circle cx="${32 + i * 28}" cy="56" r="10" fill="#ddd" stroke="#222" stroke-width="2"/><path d="M${32 + i * 28} 56 l${4 - i * 3} -6" stroke="#c00" stroke-width="2"/>`).join('')}<path d="M20 30 v-20 h30 M100 30 v-26" stroke="${metal}" stroke-width="6" fill="none"/><rect x="20" y="78" width="80" height="12" fill="#3a3f45"/>`);
    }
    case 'cuerdas': return V(120, 50, `<ellipse cx="60" cy="34" rx="54" ry="14" fill="none" stroke="#b8945a" stroke-width="7"/><ellipse cx="60" cy="30" rx="40" ry="10" fill="none" stroke="#a88448" stroke-width="7"/><ellipse cx="60" cy="27" rx="24" ry="6" fill="none" stroke="#c8a46a" stroke-width="6"/><path d="M110 34 q10 10 6 16" stroke="#b8945a" stroke-width="6" fill="none"/>`);
    case 'monton': {
      const color = /paja|pajar|sacos/.test(o.label) ? '#d4b060' : /leña/.test(o.label) ? '#6b4423' : /nieve/.test(o.label) ? '#eef4ff' : /huesos/.test(o.label) ? '#e8e0d0' : '#6a6258';
      if (/leña/.test(o.label)) return V(140, 70, `${Array.from({ length: 9 }, (_, i) => `<rect x="${10 + (i % 4) * 30 + (Math.floor(i / 4) % 2) * 15}" y="${46 - Math.floor(i / 4) * 18}" width="30" height="18" rx="9" fill="${color}"/><circle cx="${12 + (i % 4) * 30 + (Math.floor(i / 4) % 2) * 15}" cy="${55 - Math.floor(i / 4) * 18}" r="8" fill="#a07040"/>`).join('')}`);
      if (/sacos/.test(o.label)) return V(140, 80, `<path d="M10 80 q-6 -40 20 -46 q20 -4 30 6 q6 30 0 40z" fill="${color}"/><path d="M60 80 q-4 -50 26 -56 q26 0 34 16 q6 30 0 40z" fill="${shade(color, 0.9)}"/><path d="M40 20 q20 -20 40 0 q10 20 -6 34 h-30 q-14 -14 -4 -34z" fill="${shade(color, 1.05)}"/>`);
      if (/basura|cubos de basura/.test(o.label)) return V(90, 100, `<path d="M10 20 h70 l-8 80 h-54z" fill="${metal}"/><rect x="4" y="12" width="82" height="10" rx="4" fill="${metalD}"/><path d="M24 30 v60 M45 30 v60 M66 30 v60" stroke="${metalD}" stroke-width="3"/><path d="M30 12 q10 -12 26 -4" stroke="#6a5a3a" stroke-width="5" fill="none"/>`);
      return V(140, 70, `<path d="M0 70 q20 -60 70 -66 q50 6 70 66z" fill="${color}"/>${Array.from({ length: 14 }, () => `<path d="M${20 + R() * 100} ${30 + R() * 30} l${-8 + R() * 16} ${-10}" stroke="${shade(color, 0.7)}" stroke-width="3"/>`).join('')}`);
    }
    case 'cuerpo': {
      const robo = !o.lying;
      return V(220, 60, `<ellipse cx="110" cy="44" rx="${o.dead === false ? 60 : 104}" ry="14" fill="${o.dead === false ? '#000' : '#7a0000'}" opacity="${o.dead === false ? 0.35 : 0.75}"/><g transform="translate(30 50) rotate(-90)"><rect x="0" y="0" width="22" height="150" fill="none"/></g><path d="M40 26 h110 q14 0 14 12 q0 12 -14 12 h-110z" fill="#2a2a34"/><rect x="146" y="28" width="56" height="10" rx="4" fill="#1a1a22"/><rect x="146" y="40" width="54" height="10" rx="4" fill="#22222a"/><circle cx="28" cy="38" r="15" fill="#e0c0a0"/><path d="M16 34 q12 -16 26 -4" fill="#3a2a20"/><path d="M60 26 q10 -16 30 -14 M60 50 q14 10 30 6" stroke="#2a2a34" stroke-width="9" fill="none" stroke-linecap="round"/><circle cx="92" cy="12" r="5" fill="#e0c0a0"/><circle cx="92" cy="57" r="5" fill="#e0c0a0"/>${robo ? '' : ''}`);
    }
    case 'lucha': return V(170, 100, `<g transform="rotate(70 60 60)"><rect x="30" y="20" width="50" height="54" rx="5" fill="${wd}"/><rect x="26" y="70" width="58" height="10" fill="${wdL}"/><rect x="30" y="80" width="7" height="34" fill="${wdD}"/><rect x="73" y="80" width="7" height="34" fill="${wdD}"/></g><path d="M100 90 q20 -10 40 4 q10 6 26 0" stroke="${fab}" stroke-width="10" fill="none" stroke-linecap="round"/><rect x="118" y="70" width="22" height="16" rx="3" fill="#efe6d0" transform="rotate(-20 128 78)"/><circle cx="150" cy="60" r="7" fill="none" stroke="#8a6a3a" stroke-width="3"/>`);
    case 'panuelo': return V(80, 30, `<path d="M4 24 q16 -20 36 -10 q20 10 36 -6 q-4 16 -20 20 q-30 6 -52 -4z" fill="#c43a5a"/><path d="M14 22 q20 -8 50 -6" stroke="#fff" stroke-width="2" stroke-dasharray="3 3" opacity=".7" fill="none"/>`);
    case 'escalera': return V(70, 200, `<rect x="8" y="0" width="8" height="200" fill="${wd}"/><rect x="54" y="0" width="8" height="200" fill="${wd}"/>${Array.from({ length: 9 }, (_, i) => `<rect x="12" y="${14 + i * 22}" width="46" height="6" fill="${wdL}"/>`).join('')}`);
    case 'tienda': return V(180, 130, `<path d="M90 6 L4 126 H176z" fill="#d8c8a0"/><path d="M90 6 L176 126 H120z" fill="#b8a880"/><path d="M90 40 L66 126 H114z" fill="#2a1e10"/><line x1="90" y1="0" x2="90" y2="12" stroke="${wdD}" stroke-width="4"/><path d="M4 126 l-4 4 M176 126 l4 4" stroke="#555" stroke-width="2"/>`);
    case 'jaula': return V(140, 140, `<rect x="10" y="20" width="120" height="110" fill="#000" opacity=".25"/>${Array.from({ length: 10 }, (_, i) => `<rect x="${12 + i * 12.6}" y="20" width="4" height="110" fill="#333"/>`).join('')}<rect x="6" y="14" width="128" height="10" fill="#444"/><rect x="6" y="126" width="128" height="12" fill="#444"/><text x="70" y="104" font-size="52" text-anchor="middle" opacity=".9">${o.e}</text>`);
    case 'telon': return V(200, 220, `<rect x="0" y="0" width="200" height="22" fill="#8a1a1a"/>${Array.from({ length: 8 }, (_, i) => `<path d="M${i * 25} 20 q12 100 0 200 h25 q-12 -100 0 -200z" fill="${i % 2 ? '#7a1418' : '#9a2028'}"/>`).join('')}<path d="M0 20 q100 30 200 0" stroke="#d4af37" stroke-width="6" fill="none"/>`);
    case 'timon': return V(120, 140, `<rect x="54" y="60" width="12" height="80" fill="${wdD}"/><circle cx="60" cy="56" r="44" fill="none" stroke="${wd}" stroke-width="9"/><circle cx="60" cy="56" r="12" fill="${wdL}"/>${Array.from({ length: 8 }, (_, i) => `<line x1="60" y1="56" x2="${60 + Math.cos(i * Math.PI / 4) * 54}" y2="${56 + Math.sin(i * Math.PI / 4) * 54}" stroke="${wd}" stroke-width="6" stroke-linecap="round"/>`).join('')}`);
    case 'salvavidas': return V(90, 90, `<circle cx="45" cy="45" r="36" fill="none" stroke="#f3f3f3" stroke-width="18"/>${[0, 90, 180, 270].map((a) => `<path d="M${45 + Math.cos((a - 20) * Math.PI / 180) * 36} ${45 + Math.sin((a - 20) * Math.PI / 180) * 36} A36 36 0 0 1 ${45 + Math.cos((a + 20) * Math.PI / 180) * 36} ${45 + Math.sin((a + 20) * Math.PI / 180) * 36}" stroke="#d33" stroke-width="18" fill="none"/>`).join('')}`);
    case 'ancla': return V(100, 120, `<circle cx="50" cy="14" r="10" fill="none" stroke="#4a4f55" stroke-width="6"/><rect x="46" y="22" width="8" height="84" fill="#4a4f55"/><rect x="26" y="34" width="48" height="8" fill="#4a4f55"/><path d="M8 80 q42 50 84 0" stroke="#4a4f55" stroke-width="8" fill="none"/><path d="M8 80 l-6 -12 l14 4z M92 80 l6 -12 l-14 4z" fill="#4a4f55"/>`);
    case 'bandera': return V(80, 160, `<rect x="10" y="0" width="5" height="160" fill="#888"/><path d="M15 6 h60 l-12 18 l12 18 h-60z" fill="#c22"/>`);
    case 'huellas': return V(160, 40, `${[0, 1, 2, 3, 4].map((i) => `<g transform="translate(${10 + i * 30} ${i % 2 ? 4 : 20})"><ellipse cx="8" cy="6" rx="8" ry="5" fill="#2a1e12" opacity=".6"/><ellipse cx="20" cy="6" rx="4" ry="4" fill="#2a1e12" opacity=".6"/></g>`).join('')}`);
    case 'suelo': return V(100, 100, `<ellipse cx="50" cy="94" rx="40" ry="6" fill="#000" opacity=".35"/><text x="50" y="86" font-size="84" text-anchor="middle">${o.e}</text>`);
    default: { // peana: el objeto sobre una mesita, como algo que destaca
      return V(100, 150, `<ellipse cx="50" cy="146" rx="30" ry="4" fill="#000" opacity=".3"/><rect x="44" y="70" width="12" height="74" fill="${wdD}"/><ellipse cx="50" cy="70" rx="38" ry="9" fill="${wdL}"/><ellipse cx="50" cy="68" rx="38" ry="9" fill="${wd}"/><text x="50" y="62" font-size="54" text-anchor="middle">${o.e}</text>`);
    }
  }
}
const CACHE = {};
const WINDOWY = ['lounge', 'sleeper', 'compartment', 'greenhouse', 'classroom', 'chapel', 'dressing'];
export function propSVG(o, place) {
  let t = o.body ? (o.lying === false ? (/rastro de/i.test(o.label) ? 'panuelo' : /desaparición/.test(o.label) ? 'lucha' : 'vitrinerota') : 'cuerpo') : propType(o.label);
  if (t === 'ventana' && place && WINDOWY.includes(place.k)) t = 'cortina'; // ya hay ventanas pintadas: aquí, unas cortinas
  const key = `${o.id}|${t}|${o.label}`;
  if (!CACHE[key]) {
    const R = rnd(hash(o.id + o.label));
    const d = draw(t, o, R, place);
    CACHE[key] = { t, vb: d.vb, svg: `<svg viewBox="0 0 ${d.vb[0]} ${d.vb[1]}" preserveAspectRatio="xMidYMax meet">${d.svg}</svg>` };
  }
  return CACHE[key];
}

// ---------- rastros pequeños que solo se ven con la lupa ----------
export function markSVG(kind) {
  switch (kind) {
    case 'tabaco': return '<svg viewBox="0 0 60 30"><ellipse cx="30" cy="20" rx="20" ry="7" fill="#777"/><ellipse cx="26" cy="18" rx="9" ry="4" fill="#999"/><rect x="34" y="14" width="20" height="5" rx="2" fill="#eee" transform="rotate(-10 44 16)"/><rect x="50" y="11" width="5" height="5" fill="#c84" transform="rotate(-10 52 13)"/></svg>';
    case 'calzado': return '<svg viewBox="0 0 90 40">' + [0, 1, 2].map((i) => `<g transform="translate(${8 + i * 28} ${i % 2 ? 2 : 16}) rotate(${-8 + i * 4})"><ellipse cx="10" cy="8" rx="9" ry="6" fill="#3a2a1a" opacity=".75"/><ellipse cx="22" cy="8" rx="5" ry="4.5" fill="#3a2a1a" opacity=".75"/></g>`).join('') + '</svg>';
    case 'pelo': return '<svg viewBox="0 0 60 30"><path d="M6 22 q14 -18 26 -4 t24 -10" stroke="#a87a3a" stroke-width="2" fill="none"/><path d="M10 26 q16 -12 30 0" stroke="#a87a3a" stroke-width="1.5" fill="none"/></svg>';
    case 'marca': return '<svg viewBox="0 0 60 30"><circle cx="14" cy="16" r="5" fill="#8a0000"/><circle cx="28" cy="10" r="3" fill="#8a0000"/><circle cx="36" cy="20" r="4" fill="#8a0000"/><circle cx="48" cy="14" r="2.5" fill="#8a0000"/></svg>';
    case 'vino': return '<svg viewBox="0 0 60 30"><path d="M8 18 q10 -14 26 -8 q18 4 18 12 q-10 8 -26 6 q-20 0 -18 -10z" fill="#6a1a3a" opacity=".8"/></svg>';
    case 'gato': return '<svg viewBox="0 0 70 30">' + [0, 1, 2, 3].map((i) => `<g transform="translate(${6 + i * 16} ${i % 2 ? 4 : 14})"><circle cx="5" cy="6" r="4" fill="#4a3a2a" opacity=".7"/><circle cx="0" cy="0" r="1.6" fill="#4a3a2a" opacity=".7"/><circle cx="5" cy="-1.5" r="1.6" fill="#4a3a2a" opacity=".7"/><circle cx="10" cy="0" r="1.6" fill="#4a3a2a" opacity=".7"/></g>`).join('') + '</svg>';
    case 'cera': return '<svg viewBox="0 0 60 30"><ellipse cx="22" cy="18" rx="10" ry="5" fill="#f3ead2"/><ellipse cx="40" cy="14" rx="6" ry="3" fill="#f3ead2"/><ellipse cx="34" cy="22" rx="4" ry="2" fill="#f3ead2"/></svg>';
    default: return '<svg viewBox="0 0 60 30"><circle cx="30" cy="15" r="6" fill="#666"/></svg>';
  }
}
