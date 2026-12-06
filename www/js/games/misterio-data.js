// Datos de "Crimen en la niebla": escenarios, lugares, personajes, armas, móviles y rasgos.
// Todo se combina al azar en cada partida, así que cada caso es distinto.

import { THEMES_ROBO, THEMES_SECUESTRO, THEMES_EXPED } from './misterio-data2.js';
export { THEMES_ROBO, THEMES_SECUESTRO, THEMES_EXPED };

// ---------- escenarios ----------
// Cada lugar: k = tipo de escena (dibujo), out = exterior, objs = objetos que se pueden registrar
export const THEMES = {
  mansion: {
    name: 'Mansión de los páramos', emoji: '🏰', year: 1889,
    intro: 'Una tormenta ha dejado aislada la vieja mansión. Durante la cena de aniversario, alguien no volvió a la mesa.',
    host: ['el anfitrión', 'la anfitriona'],
    places: [
      { id: 'biblioteca', name: 'Biblioteca', k: 'library', objs: ['📚 Estantería', '🗄️ Escritorio', '🕯️ Candelabro', '🌐 Globo terráqueo', '🛋️ Sillón de lectura', '🖼️ Retrato', '🪟 Ventanal'] },
      { id: 'salon', name: 'Salón de baile', k: 'ballroom', objs: ['🎹 Piano', '🪞 Espejo', '🍾 Mesa de bebidas', '🪴 Palmera', '🕰️ Reloj de pie', '🎻 Atril'] },
      { id: 'cocina', name: 'Cocina', k: 'kitchen', objs: ['🔪 Tabla de cuchillos', '🍲 Fogón', '🧺 Despensa', '🪣 Fregadero', '🥖 Mesa de trabajo', '🗑️ Cubo de basura'] },
      { id: 'invernadero', name: 'Invernadero', k: 'greenhouse', objs: ['🌵 Cactus', '🪴 Macetas', '🌹 Rosales', '🧪 Estante de abonos', '🚿 Regadera', '🪑 Banco de hierro'] },
      { id: 'despacho', name: 'Despacho', k: 'study', objs: ['🗄️ Escritorio', '🔒 Caja fuerte', '📜 Archivador', '🕯️ Lámpara', '🖋️ Tintero', '🗺️ Mapa'] },
      { id: 'bodega', name: 'Bodega', k: 'cellar', objs: ['🍷 Botellero', '🛢️ Barriles', '🕸️ Rincón oscuro', '🪜 Escalera', '📦 Cajas', '🕯️ Farol'] },
      { id: 'jardin', name: 'Jardín de los setos', k: 'garden', out: true, objs: ['🌳 Laberinto de setos', '⛲ Fuente', '🗿 Estatua', '🪨 Rocalla', '🚪 Cobertizo', '🌷 Parterre'] },
      { id: 'establos', name: 'Establos', k: 'stable', out: true, objs: ['🐴 Cuadra', '🌾 Pajar', '🧰 Arreos', '🪣 Abrevadero', '🛞 Carruaje', '🏮 Farol'] },
      { id: 'dormitorio', name: 'Dormitorio principal', k: 'bedroom', objs: ['🛏️ Cama', '👗 Armario', '💄 Tocador', '🧳 Baúl', '🕯️ Mesilla', '🪟 Balcón'] },
    ],
    weapons: ['candelabro de plata', 'abrecartas', 'cordón de cortina', 'veneno de ratas', 'atizador', 'pistola de duelo', 'cuchillo de trinchar', 'tijeras de podar'],
  },
  tren: {
    name: 'Expreso nocturno', emoji: '🚂', year: 1903,
    intro: 'El expreso cruza las montañas nevadas en plena noche. Entre dos estaciones, un pasajero ha aparecido muerto.',
    host: ['el revisor', 'la jefa de tren'],
    places: [
      { id: 'restaurante', name: 'Vagón restaurante', k: 'dining', objs: ['🍽️ Mesa del fondo', '🍷 Carrito de vinos', '🪟 Ventanilla', '🧥 Perchero', '🥂 Barra', '🗞️ Revistero'] },
      { id: 'cochecama', name: 'Coche cama', k: 'sleeper', objs: ['🛏️ Litera', '🧳 Maletero', '🪞 Lavabo', '🚪 Compartimento 7', '👞 Zapatos en el pasillo', '🪟 Cortinilla'] },
      { id: 'equipajes', name: 'Vagón de equipajes', k: 'cargo', objs: ['📦 Cajas', '🧳 Baúles', '🐕 Jaula', '📮 Sacas de correo', '🪢 Cuerdas', '🕯️ Farol'] },
      { id: 'mirador', name: 'Salón mirador', k: 'lounge', objs: ['🛋️ Sofá', '♟️ Mesa de ajedrez', '🪴 Planta', '📚 Estante', '🥃 Licorera', '🪟 Gran ventanal'] },
      { id: 'locomotora', name: 'Locomotora', k: 'engine', out: true, objs: ['🔥 Caldera', '⚙️ Palancas', '🪨 Carbonera', '🧰 Herramientas', '🪣 Cubo de agua', '🧤 Guantes'] },
      { id: 'cola', name: 'Plataforma de cola', k: 'platform', out: true, objs: ['🏮 Farol de cola', '🪜 Escalerilla', '❄️ Nieve acumulada', '🧰 Caja de freno', '🚪 Puerta del vagón', '🪢 Barandilla'] },
      { id: 'primera', name: 'Compartimento de primera', k: 'compartment', objs: ['💺 Butacas', '🧳 Portamaletas', '📰 Mesita', '🪞 Espejo', '🧺 Cesta de picnic', '🪟 Ventanilla'] },
    ],
    weapons: ['cordón de seda', 'navaja de afeitar', 'veneno en el té', 'llave inglesa', 'bastón con empuñadura', 'pistola de bolsillo', 'pisapapeles de bronce', 'aguja de sombrero'],
  },
  opera: {
    name: 'Teatro de la Ópera', emoji: '🎭', year: 1895,
    intro: 'Noche de estreno. Cuando cayó el telón del segundo acto, una figura importante no se levantó de su sitio.',
    host: ['el empresario', 'la directora'],
    places: [
      { id: 'escenario', name: 'Escenario', k: 'stage', objs: ['🎭 Decorado', '🪜 Escalera de tramoya', '🕯️ Candilejas', '🪑 Trono de atrezo', '🎪 Telón', '🥁 Instrumentos'] },
      { id: 'camerinos', name: 'Camerinos', k: 'dressing', objs: ['💄 Tocador', '👗 Percha de vestuario', '💐 Ramos de flores', '🪞 Espejo con bombillas', '🧴 Maquillaje', '🧳 Baúl de giras'] },
      { id: 'palco', name: 'Palco real', k: 'box', objs: ['🔭 Prismáticos', '🪑 Butacas de terciopelo', '🥂 Champán', '📜 Programa', '🎀 Cortinaje', '🧥 Capa'] },
      { id: 'foso', name: 'Foso de orquesta', k: 'pit', objs: ['🎻 Atril del violín', '🎺 Estuche', '📄 Partituras', '🪑 Taburete', '🎼 Atril del director', '🥁 Timbal'] },
      { id: 'tramoya', name: 'Tramoya', k: 'fly', objs: ['🪢 Cuerdas', '⚙️ Poleas', '🛠️ Banco de trabajo', '🧱 Contrapesos', '🔦 Foco', '🪵 Tablones'] },
      { id: 'callejon', name: 'Callejón de artistas', k: 'alley', out: true, objs: ['🗑️ Cubos', '🚪 Puerta trasera', '🏮 Farola', '📦 Cajas', '🐈 Gato', '🪟 Ventana enrejada'] },
      { id: 'vestibulo', name: 'Gran vestíbulo', k: 'foyer', objs: ['🗿 Estatua', '🪴 Macetero', '🎟️ Taquilla', '🧥 Guardarropa', '🕰️ Reloj', '🪞 Espejo dorado'] },
    ],
    weapons: ['contrapeso de hierro', 'daga de atrezo afilada', 'veneno en el camerino', 'cuerda de tramoya', 'pistola de fogueo cargada', 'batuta de ébano', 'abanico con varillas de acero', 'botella de champán'],
  },
  barco: {
    name: 'Vapor del río', emoji: '🚢', year: 1898,
    intro: 'El vapor remonta el río envuelto en niebla. Tras el baile del capitán, apareció un cadáver a bordo.',
    host: ['el capitán', 'la capitana'],
    places: [
      { id: 'cubierta', name: 'Cubierta de paseo', k: 'deck', out: true, objs: ['🛟 Salvavidas', '🪢 Amarras', '🪑 Tumbonas', '🏮 Farol', '🪣 Cubo', '🚣 Bote'] },
      { id: 'comedor', name: 'Comedor', k: 'dining', objs: ['🍽️ Mesa del capitán', '🍷 Aparador', '🎹 Pianola', '🪟 Ojo de buey', '🧥 Perchero', '🕯️ Candelabro'] },
      { id: 'maquinas', name: 'Sala de máquinas', k: 'engine', objs: ['⚙️ Engranajes', '🔥 Caldera', '🧰 Herramientas', '🛢️ Bidones', '🪜 Escalerilla', '🧤 Trapos'] },
      { id: 'camarotes', name: 'Pasillo de camarotes', k: 'sleeper', objs: ['🚪 Camarote 3', '🚪 Camarote 5', '🧳 Equipaje', '👞 Zapatos', '🪞 Espejo', '🧺 Ropa sucia'] },
      { id: 'bodegab', name: 'Bodega de carga', k: 'cargo', objs: ['📦 Cajas', '🛢️ Barriles', '🐀 Rincón húmedo', '🪢 Redes', '🧳 Baúles', '🕯️ Farol'] },
      { id: 'puente', name: 'Puente de mando', k: 'bridge', out: true, objs: ['☸️ Timón', '🧭 Brújula', '🗺️ Cartas náuticas', '🔭 Catalejo', '📒 Cuaderno de bitácora', '🔔 Campana'] },
      { id: 'salonb', name: 'Salón de juego', k: 'lounge', objs: ['🃏 Mesa de naipes', '🎲 Ruleta', '🥃 Barra', '🛋️ Sofá', '💰 Caja', '🪟 Ventana'] },
    ],
    weapons: ['gancho de amarre', 'pistola del capitán', 'veneno en la copa', 'remo', 'cuchillo de pesca', 'llave de la caldera', 'cadena del ancla', 'bastón de paseo'],
  },
  balneario: {
    name: 'Balneario de los Alpes', emoji: '🏔️', year: 1911,
    intro: 'Una avalancha ha cortado el único camino al balneario. Por la mañana, un huésped no bajó a desayunar… nunca lo hará.',
    host: ['el director', 'la directora'],
    places: [
      { id: 'recepcion', name: 'Recepción', k: 'foyer', objs: ['🛎️ Mostrador', '🔑 Casillero de llaves', '📒 Libro de registro', '🧳 Equipajes', '🪴 Palmera', '🕰️ Reloj'] },
      { id: 'termas', name: 'Termas', k: 'baths', objs: ['♨️ Piscina caliente', '🧖 Vestuario', '🧴 Aceites', '🪨 Sauna', '🧺 Toallas', '🚿 Duchas'] },
      { id: 'comedorb', name: 'Comedor', k: 'dining', objs: ['🍽️ Mesa del fondo', '🍷 Aparador', '🥐 Bufé', '🪟 Ventanal', '🕯️ Candelabro', '🧥 Perchero'] },
      { id: 'habitaciones', name: 'Ala de habitaciones', k: 'bedroom', objs: ['🛏️ Cama', '🧳 Baúl', '💄 Tocador', '👗 Armario', '🪟 Balcón', '🕯️ Mesilla'] },
      { id: 'bosque', name: 'Bosque nevado', k: 'forest', out: true, objs: ['🌲 Abetos', '🪵 Leñera', '❄️ Ventisquero', '🛷 Trineo', '🦌 Huellas de ciervo', '🏚️ Cabaña'] },
      { id: 'mirador2', name: 'Mirador', k: 'terrace', out: true, objs: ['🔭 Telescopio', '🪑 Banco', '🧣 Barandilla', '🏮 Farol', '🪨 Piedra', '🌨️ Nieve'] },
      { id: 'enfermeria', name: 'Consulta del doctor', k: 'study', objs: ['💊 Botiquín', '🩺 Camilla', '🗄️ Escritorio', '🧪 Frascos', '📜 Historiales', '🔒 Vitrina'] },
    ],
    weapons: ['jeringuilla', 'piolet', 'veneno del botiquín', 'bastón de esquí', 'cuerda de escalada', 'pistola de caza', 'tenazas de la chimenea', 'almohada'],
  },
};

// ---------- personajes ----------
export const SURNAMES = ['Ashcombe', 'Blackwood', 'Whitmore', 'Carrington', 'Fairfax', 'Pemberton', 'Thornton', 'Langley', 'Rutherford', 'Kingsley', 'Harrow', 'Sinclair', 'Montague', 'Wexley', 'Davenport', 'Hollis', 'Graves', 'Mallory', 'Quincey', 'Vane', 'Ravenscroft', 'Holloway', 'Prescott', 'Lockwood', 'Marlowe', 'Bellamy', 'Crane', 'Dunmore'];
export const NAMES_M = ['Arthur', 'Edmund', 'Henry', 'Walter', 'Percival', 'Albert', 'Charles', 'Frederick', 'Rupert', 'Lionel', 'Cedric', 'Victor', 'Oswald', 'Hugo', 'Ambrose', 'Silas'];
export const NAMES_F = ['Eleanor', 'Beatrice', 'Clara', 'Margaret', 'Violet', 'Agatha', 'Florence', 'Harriet', 'Lydia', 'Rosalind', 'Cecily', 'Imogen', 'Winifred', 'Adelaide', 'Mabel', 'Ophelia'];
// rol, sexo, retrato (cara), color de ropa
export const ROLES = [
  { r: 'el mayordomo', s: 'm', face: '🤵', title: 'Sr.' },
  { r: 'la doncella', s: 'f', face: '👩‍🦰', title: 'Srta.' },
  { r: 'el médico de la familia', s: 'm', face: '👨‍⚕️', title: 'Dr.' },
  { r: 'la viuda rica', s: 'f', face: '👵', title: 'Sra.' },
  { r: 'el sobrino heredero', s: 'm', face: '🧑', title: 'Sr.' },
  { r: 'la cantante', s: 'f', face: '👩‍🎤', title: 'Srta.' },
  { r: 'el coronel retirado', s: 'm', face: '👴', title: 'Coronel' },
  { r: 'la institutriz', s: 'f', face: '👩‍🏫', title: 'Srta.' },
  { r: 'el banquero', s: 'm', face: '🧔', title: 'Sr.' },
  { r: 'la condesa', s: 'f', face: '👸', title: 'Condesa' },
  { r: 'el jardinero', s: 'm', face: '👨‍🌾', title: 'Sr.' },
  { r: 'la cocinera', s: 'f', face: '👩‍🍳', title: 'Sra.' },
  { r: 'el abogado', s: 'm', face: '👨‍💼', title: 'Sr.' },
  { r: 'la fotógrafa', s: 'f', face: '👩‍🎨', title: 'Srta.' },
  { r: 'el poeta arruinado', s: 'm', face: '👨‍🎨', title: 'Sr.' },
  { r: 'la periodista', s: 'f', face: '👩‍💼', title: 'Srta.' },
  { r: 'el científico', s: 'm', face: '👨‍🔬', title: 'Profesor' },
  { r: 'la socia del negocio', s: 'f', face: '👩‍⚖️', title: 'Sra.' },
  { r: 'el capitán de barco', s: 'm', face: '👨‍✈️', title: 'Capitán' },
  { r: 'la heredera', s: 'f', face: '👱‍♀️', title: 'Srta.' },
];
export const VICTIMS = [
  { r: 'el magnate del ferrocarril', s: 'm', title: 'Lord' },
  { r: 'la millonaria excéntrica', s: 'f', title: 'Lady' },
  { r: 'el famoso explorador', s: 'm', title: 'Sir' },
  { r: 'la prestamista', s: 'f', title: 'Sra.' },
  { r: 'el juez jubilado', s: 'm', title: 'Juez' },
  { r: 'la estrella de la ópera', s: 'f', title: 'Madame' },
  { r: 'el coleccionista de arte', s: 'm', title: 'Sir' },
];
export const COAT = ['#3b2f5c', '#5c2f2f', '#2f4f3b', '#2f3f5c', '#5c4a2f', '#4a2f5c', '#2f5c58', '#5c2f4a', '#444', '#6b4f2a'];

// ---------- móviles ----------
export const MOTIVES = [
  { id: 'herencia', name: 'Herencia', icon: '💰', why: 'iba a heredar una fortuna con su muerte', doc: 'Un testamento recién firmado que deja casi todo a {X}.', gossip: '{X} no paraba de preguntar por el testamento.' },
  { id: 'deudas', name: 'Deudas', icon: '📉', why: 'le debía una suma enorme que no podía pagar', doc: 'Un pagaré por 5.000 libras firmado por {X}, con vencimiento mañana.', gossip: 'Oí que {X} está arruinado y debía mucho dinero a la víctima.' },
  { id: 'celos', name: 'Celos', icon: '💔', why: 'descubrió una traición amorosa', doc: 'Cartas de amor de la víctima a otra persona, con anotaciones furiosas de {X} en los márgenes.', gossip: '{X} y la víctima tuvieron una pelea de enamorados terrible.' },
  { id: 'chantaje', name: 'Chantaje', icon: '✉️', why: 'la víctima le estaba chantajeando', doc: 'Una carta de chantaje: «Sé lo que hizo {X} en Calcuta. Pague o hablaré».', gossip: 'La víctima sabía algo de {X}… y le hacía pagar por callar.' },
  { id: 'venganza', name: 'Venganza', icon: '🗡️', why: 'quería vengar una vieja ofensa familiar', doc: 'Un recorte de periódico de hace 20 años: la víctima arruinó a la familia de {X}.', gossip: '{X} siempre culpó a la víctima de la ruina de su familia.' },
  { id: 'ambicion', name: 'Ambición', icon: '👑', why: 'la víctima bloqueaba su ascenso en el negocio', doc: 'Una carta del consejo: la víctima vetaba el nombramiento de {X} como socio.', gossip: '{X} quería el puesto de la víctima a toda costa.' },
  { id: 'secreto', name: 'Silenciar un secreto', icon: '🤫', why: 'la víctima iba a revelar su identidad falsa', doc: 'Una fotografía antigua: {X} con otro nombre, buscado por estafa.', gossip: 'Juraría que {X} no es quien dice ser.' },
];

// secretos inocentes (mienten sobre dónde estaban, pero no son los asesinos)
export const SECRETS = [
  { id: 'amor', text: 'se estaba viendo a escondidas con su amante', conf: '¡Está bien! Estaba con mi amante. Nadie debía saberlo… pero yo no le maté.', ev: 'Una carta de amor sin firmar, con una cita para «las once, donde siempre».' },
  { id: 'robo', text: 'estaba robando objetos de valor', conf: 'Sí… cogí unas joyas. Tengo deudas de juego. Pero juro que no he matado a nadie.', ev: 'Un collar de perlas escondido entre trapos.' },
  { id: 'opio', text: 'estaba fumando opio a escondidas', conf: 'Me avergüenza… fui a fumar opio. Estaba demasiado aturdido para hacer daño a nadie.', ev: 'Una pipa de opio todavía tibia y un frasquito de láudano.' },
  { id: 'espia', text: 'estaba copiando documentos para un periódico', conf: 'Copiaba documentos para un periódico. Es feo, lo sé, pero no es un crimen de sangre.', ev: 'Hojas de calco con copias de cartas privadas.' },
  { id: 'fuga', text: 'estaba preparando su fuga', conf: 'Pensaba huir esta noche. Tenía la maleta lista… pero no por esto.', ev: 'Una maleta hecha y un billete de barco a América.' },
  { id: 'apuesta', text: 'estaba en una partida de cartas clandestina', conf: 'Jugaba a las cartas con apuestas prohibidas. Perdí mucho, pero ahí estuve toda la noche.', ev: 'Naipes marcados y un pagaré de juego con la hora: 23:05.' },
];

// ---------- rasgos (para identificar al asesino por sus huellas) ----------
export const TRAITS = {
  tabaco: { name: 'Tabaco', icon: '🚬', vals: ['pipa', 'puros', 'cigarrillos', 'no fuma'],
    trace: { 'pipa': 'Ceniza de pipa, aún caliente', 'puros': 'Una colilla de puro habano', 'cigarrillos': 'Una colilla de cigarrillo turco' },
    seen: { 'pipa': 'fuma en pipa', 'puros': 'fuma puros', 'cigarrillos': 'fuma cigarrillos', 'no fuma': 'no fuma' } },
  mano: { name: 'Mano', icon: '✋', vals: ['zurda', 'diestra'],
    trace: { 'zurda': 'El golpe vino desde la izquierda: el asesino es zurdo', 'diestra': 'El golpe vino desde la derecha: el asesino es diestro' },
    seen: { 'zurda': 'es zurdo/a', 'diestra': 'es diestro/a' } },
  calzado: { name: 'Calzado', icon: '👞', vals: ['botas', 'charol', 'botines', 'zapatillas'],
    trace: { 'botas': 'Huellas de botas de montar en el barro', 'charol': 'Marcas de zapatos de charol en la alfombra', 'botines': 'Huellas pequeñas de botines con tacón', 'zapatillas': 'Huellas de zapatillas de fieltro' },
    seen: { 'botas': 'lleva botas de montar', 'charol': 'lleva zapatos de charol', 'botines': 'lleva botines de tacón', 'zapatillas': 'lleva zapatillas de fieltro' } },
  perfume: { name: 'Olor', icon: '🌸', vals: ['jazmín', 'lavanda', 'cuero', 'ninguno'],
    trace: { 'jazmín': 'Un intenso olor a jazmín en el aire', 'lavanda': 'Un rastro de agua de lavanda', 'cuero': 'Olor a cuero y colonia de barbero' },
    seen: { 'jazmín': 'huele a jazmín', 'lavanda': 'huele a lavanda', 'cuero': 'huele a cuero y colonia', 'ninguno': 'no lleva perfume' } },
  pelo: { name: 'Pelo', icon: '💇', vals: ['rubio', 'moreno', 'pelirrojo', 'canoso'],
    trace: { 'rubio': 'Un cabello rubio en la ropa de la víctima', 'moreno': 'Un cabello moreno en la ropa de la víctima', 'pelirrojo': 'Un cabello pelirrojo en la ropa de la víctima', 'canoso': 'Un cabello canoso en la ropa de la víctima' },
    seen: { 'rubio': 'tiene el pelo rubio', 'moreno': 'tiene el pelo moreno', 'pelirrojo': 'es pelirrojo/a', 'canoso': 'tiene canas' } },
  marca: { name: 'Herida', icon: '🩹', vals: ['arañazo', 'venda', 'ninguna'],
    trace: { 'arañazo': 'Restos de piel bajo las uñas de la víctima: el asesino tendrá un arañazo', 'venda': 'Gotas de sangre que no son de la víctima: el asesino se hirió' },
    seen: { 'arañazo': 'tiene un arañazo reciente en la mano', 'venda': 'lleva una venda en la muñeca', 'ninguna': 'no tiene heridas' } },
};

// causa de la muerte según el arma
export const WEAPON_KIND = (w) => /veneno|jeringuilla/.test(w) ? 'veneno' : /cord|cuerda|almohada|cadena/.test(w) ? 'asfixia' : /pistola/.test(w) ? 'disparo' : /navaja|cuchillo|daga|abrecartas|tijeras|aguja|piolet|gancho/.test(w) ? 'corte' : 'golpe';
export const CAUSE_TEXT = {
  veneno: 'Labios azulados y olor a almendras amargas: murió envenenado.',
  asfixia: 'Marcas en el cuello y ojos enrojecidos: murió asfixiado.',
  disparo: 'Una pequeña herida de bala en el pecho: le dispararon de cerca.',
  corte: 'Una herida profunda y limpia: arma blanca, con filo o punta.',
  golpe: 'Un fuerte golpe en la cabeza con algo pesado y contundente.',
};

// textos de ambiente al registrar sin encontrar nada
export const NOTHING = ['Nada fuera de lo normal.', 'Polvo y telarañas. Nada útil.', 'Lo registras a fondo… nada.', 'Todo parece en su sitio.', 'Solo encuentras un botón suelto sin importancia.', 'Hay marcas viejas, de hace semanas. No sirven.', 'Un ratón sale corriendo. Nada más.', 'Encuentras una moneda antigua. Bonita, pero no es una pista.'];

// todos los escenarios de todos los juegos de misterio (para buscar por id)
export const ALL_THEMES = { ...THEMES, ...THEMES_ROBO, ...THEMES_SECUESTRO, ...THEMES_EXPED };
