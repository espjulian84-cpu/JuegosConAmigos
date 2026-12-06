// Escenarios de los otros casos: robos (El gran golpe), secuestros (Desaparecidos) y expediciones (Muerte en la expedición).
// Mismo formato que misterio-data.js. k = tipo de dibujo; out = exterior.

// ---------- personajes por tipo de caso ----------
const R = (r, s, face, title) => ({ r, s, face, title });
const ROLES_ROBO = [
  R('el vigilante nocturno', 'm', '💂', 'Sr.'), R('la conservadora', 'f', '👩‍🔬', 'Dra.'), R('el restaurador', 'm', '👨‍🎨', 'Sr.'), R('la agente de seguros', 'f', '👩‍💼', 'Srta.'),
  R('el cerrajero', 'm', '👨‍🔧', 'Sr.'), R('la joyera', 'f', '👩‍🦳', 'Sra.'), R('el coleccionista rival', 'm', '🧐', 'Sir'), R('la secretaria', 'f', '👩‍💻', 'Srta.'),
  R('el electricista', 'm', '👷', 'Sr.'), R('la fotógrafa de prensa', 'f', '👩‍🦱', 'Srta.'), R('el mayordomo', 'm', '🤵', 'Sr.'), R('la condesa arruinada', 'f', '👸', 'Condesa'),
  R('el ladrón retirado', 'm', '🧔', 'Sr.'), R('la limpiadora', 'f', '👵', 'Sra.'),
];
const ROLES_CIRCO = [
  R('el payaso triste', 'm', '🤡', 'Sr.'), R('la forzuda', 'f', '👩‍🦰', 'Srta.'), R('el domador', 'm', '🧔‍♂️', 'Sr.'), R('la adivina', 'f', '🧕', 'Madame'),
  R('el mago', 'm', '🧔', 'Gran'), R('la contorsionista', 'f', '👩‍🦰', 'Srta.'), R('el lanzador de cuchillos', 'm', '👨‍🦱', 'Sr.'), R('la taquillera', 'f', '👩', 'Sra.'),
  R('el mozo de cuadras', 'm', '👨‍🌾', 'Sr.'), R('la directora de pista', 'f', '👩‍💼', 'Sra.'), R('el tragafuegos', 'm', '👨‍🦲', 'Sr.'), R('la trapecista', 'f', '👱‍♀️', 'Srta.'),
];
const ROLES_PUEBLO = [
  R('el pescador', 'm', '👨‍🦳', 'Sr.'), R('la tabernera', 'f', '👩‍🍳', 'Sra.'), R('el farero', 'm', '🧔', 'Sr.'), R('la maestra', 'f', '👩‍🏫', 'Srta.'),
  R('el alcalde', 'm', '👴', 'Sr.'), R('la viuda del capitán', 'f', '👵', 'Sra.'), R('el cura', 'm', '👨‍🦳', 'Padre'), R('la remendadora de redes', 'f', '👵', 'Sra.'),
  R('el contrabandista', 'm', '🥷', 'Sr.'), R('la pintora forastera', 'f', '👩‍🎨', 'Srta.'), R('el médico del pueblo', 'm', '👨‍⚕️', 'Dr.'), R('la dueña de la conservera', 'f', '👩‍💼', 'Sra.'),
];
const ROLES_INTERNADO = [
  R('la directora', 'f', '👩‍🏫', 'Sra.'), R('el profesor de latín', 'm', '👨‍🏫', 'Profesor'), R('la cocinera', 'f', '👩‍🍳', 'Sra.'), R('el jardinero', 'm', '👨‍🌾', 'Sr.'),
  R('la enfermera', 'f', '👩‍⚕️', 'Srta.'), R('el conserje', 'm', '👨‍🔧', 'Sr.'), R('la profesora de música', 'f', '👩‍🎤', 'Srta.'), R('el capellán', 'm', '👨‍🦳', 'Padre'),
  R('la inspectora', 'f', '👩‍💼', 'Sra.'), R('el profesor de gimnasia', 'm', '🧑', 'Sr.'), R('la bibliotecaria', 'f', '👩‍🦱', 'Srta.'), R('el antiguo alumno', 'm', '🧑‍🎓', 'Sr.'),
];
const ROLES_FERIA = [
  R('el feriante', 'm', '🧔', 'Sr.'), R('la vendedora de algodón de azúcar', 'f', '👩‍🍳', 'Sra.'), R('el hombre del tiro al blanco', 'm', '👨‍🦱', 'Sr.'), R('la pitonisa', 'f', '🧕', 'Madame'),
  R('el organillero', 'm', '👴', 'Sr.'), R('la fotógrafa ambulante', 'f', '👩‍🦱', 'Srta.'), R('el mecánico de la noria', 'm', '👨‍🔧', 'Sr.'), R('la dueña de los ponis', 'f', '👨‍🌾', 'Sra.'),
  R('el ilusionista', 'm', '🧔', 'Sr.'), R('la equilibrista', 'f', '👩‍🦰', 'Srta.'), R('el guardia municipal', 'm', '👮', 'Agente'), R('la cantante de cabaret', 'f', '💃', 'Srta.'),
];
const ROLES_EXPED = [
  R('la arqueóloga', 'f', '👩‍🔬', 'Dra.'), R('el fotógrafo', 'm', '👨‍🦱', 'Sr.'), R('el guía local', 'm', '👳', 'Sr.'), R('la dibujante', 'f', '👩‍🎨', 'Srta.'),
  R('el médico de la expedición', 'm', '👨‍⚕️', 'Dr.'), R('la mecenas', 'f', '👸', 'Lady'), R('el capataz', 'm', '👷', 'Sr.'), R('la periodista', 'f', '👩‍💼', 'Srta.'),
  R('el profesor rival', 'm', '🧐', 'Profesor'), R('la sobrina heredera', 'f', '👱‍♀️', 'Srta.'), R('el cocinero', 'm', '👨‍🍳', 'Sr.'), R('la geóloga', 'f', '👩‍🔬', 'Dra.'),
  R('el piloto', 'm', '👨‍✈️', 'Capitán'), R('la radiotelegrafista', 'f', '👩‍🦰', 'Srta.'),
];
const V = (r, s, title) => ({ r, s, title });

// ---------- 💎 robos ----------
const TOOLS = ['cortavidrios con punta de diamante', 'palanca de hierro', 'juego de ganzúas', 'llave copiada en cera', 'somnífero en el café del vigilante', 'destornillador de relojero', 'alambre de piano', 'soplete de joyero'];
export const THEMES_ROBO = {
  museo: {
    name: 'Museo de Antigüedades', emoji: '🏛️', year: 1912, music: 'golpe', weather: 'rain',
    intro: 'La noche de la gran inauguración, con la sala llena de invitados, saltó la alarma… y la pieza estrella ya no estaba en su vitrina.',
    roles: ROLES_ROBO,
    victims: [V('el mecenas del museo', 'm', 'Lord'), V('la directora del museo', 'f', 'Dra.'), V('el explorador que la donó', 'm', 'Sir')],
    items: ['el Diamante Azul del Rajá', 'la corona de la emperatriz', 'el escarabajo de oro de Tebas', 'el cáliz de los templarios'],
    places: [
      { id: 'salaegipcia', name: 'Sala egipcia', k: 'gallery', objs: ['⚱️ Vitrina de vasijas', '🗿 Estatua de Anubis', '📜 Papiro enmarcado', '🪨 Sarcófago', '🧱 Pedestal', '🪔 Lámpara de aceite'] },
      { id: 'pinacoteca', name: 'Galería de pintura', k: 'gallery', objs: ['🖼️ Gran retrato', '🪑 Banco de terciopelo', '🎨 Caballete', '🪞 Marco dorado', '🚪 Puerta de servicio', '🗂️ Catálogo'] },
      { id: 'joyas', name: 'Sala del tesoro', k: 'vault', objs: ['💎 Vitrina central', '🔔 Timbre de alarma', '🪟 Claraboya', '🧯 Extintor', '🔒 Cerradura reforzada', '🧤 Guantera del vigilante'] },
      { id: 'direccion', name: 'Despacho del director', k: 'study', objs: ['🗄️ Escritorio', '🔒 Caja fuerte', '📒 Libro de visitas', '☎️ Teléfono', '🖋️ Tintero', '🧥 Perchero'] },
      { id: 'restauracion', name: 'Taller de restauración', k: 'cargo', objs: ['🧪 Botes de disolvente', '🔦 Lupa de aumento', '🧰 Caja de herramientas', '🪵 Bancada', '🧽 Trapos', '📦 Cajas de embalaje'] },
      { id: 'calderas', name: 'Sótano de calderas', k: 'engine', objs: ['🔥 Caldera', '🛢️ Bidones', '🪜 Escalerilla', '🕸️ Rincón oscuro', '🔧 Llaves de paso', '🚪 Trampilla'] },
      { id: 'azotea', name: 'Azotea', k: 'rooftop', out: true, objs: ['🏭 Chimenea', '🪟 Claraboya rota', '🧱 Murete', '🪢 Cuerda colgando', '📡 Pararrayos', '🪣 Cubo'] },
      { id: 'patio', name: 'Patio de esculturas', k: 'garden', out: true, objs: ['🗿 Estatua griega', '⛲ Fuente', '🌳 Ciprés', '🚪 Portón', '🪨 Columna rota', '🌷 Parterre'] },
      { id: 'biblioteca', name: 'Biblioteca del museo', k: 'library', objs: ['📚 Estantería', '🗺️ Mapas antiguos', '🕯️ Candelabro', '🪜 Escalera móvil', '📖 Atril', '🛋️ Sillón'] },
    ],
    weapons: TOOLS,
  },
  banco: {
    name: 'Banco de Ultramar', emoji: '🏦', year: 1925, music: 'golpe', weather: 'rain',
    intro: 'Un fin de semana largo, con el banco cerrado a cal y canto. El lunes a primera hora, la cámara acorazada amaneció abierta.',
    roles: ROLES_ROBO,
    victims: [V('el director del banco', 'm', 'Sr.'), V('la duquesa, su mejor clienta', 'f', 'Duquesa'), V('el magnate naviero', 'm', 'Sir')],
    items: ['los bonos del Tesoro', 'el collar de perlas de la duquesa', 'los lingotes de la reserva', 'la tiara de esmeraldas'],
    places: [
      { id: 'vestibulo', name: 'Vestíbulo', k: 'foyer', objs: ['🪟 Ventanilla de caja', '🕰️ Reloj de pared', '🪴 Palmera', '🛎️ Mostrador', '📰 Revistero', '🪑 Sillas de espera'] },
      { id: 'camara', name: 'Cámara acorazada', k: 'vault', objs: ['🚪 Puerta blindada', '💰 Sacas de dinero', '🔢 Rueda de combinación', '🧱 Estanterías', '🔦 Linterna', '📋 Registro'] },
      { id: 'cajas', name: 'Sala de cajas de seguridad', k: 'vault', objs: ['🗃️ Caja 113', '🗃️ Caja 207', '🔑 Llavero', '🪑 Mesa de clientes', '🧾 Recibos', '🗑️ Papelera'] },
      { id: 'despachob', name: 'Despacho del director', k: 'study', objs: ['🗄️ Escritorio', '🔒 Caja fuerte pequeña', '🥃 Licorera', '☎️ Teléfono', '📜 Archivador', '🖼️ Cuadro del fundador'] },
      { id: 'archivo', name: 'Archivo', k: 'library', objs: ['📚 Legajos', '🗄️ Ficheros', '🪜 Escalera', '🕯️ Lámpara', '📦 Cajas viejas', '🖋️ Mesa del archivero'] },
      { id: 'juntas', name: 'Sala de juntas', k: 'dining', objs: ['🪑 Mesa larga', '🍷 Aparador', '🗺️ Mapa del mundo', '🕰️ Reloj', '🧥 Perchero', '🪟 Ventanal'] },
      { id: 'callejon', name: 'Callejón trasero', k: 'alley', out: true, objs: ['🗑️ Cubos de basura', '🚪 Puerta de servicio', '📦 Cajas apiladas', '🚲 Bicicleta', '🕳️ Alcantarilla', '🏮 Farol'] },
      { id: 'alcantarilla', name: 'Túnel bajo el banco', k: 'cellar', objs: ['🕳️ Agujero en la pared', '🪨 Escombros', '🕯️ Vela gastada', '🪜 Escalera de mano', '🐀 Rincón húmedo', '🧰 Bolsa abandonada'] },
      { id: 'tejado', name: 'Tejado', k: 'rooftop', out: true, objs: ['🏭 Chimenea', '🪟 Lucernario', '🧱 Cornisa', '🪢 Cuerda', '📡 Antena', '🐦 Palomar'] },
    ],
    weapons: ['soplete de acetileno', 'palanca de hierro', 'juego de ganzúas', 'llave copiada en cera', 'somnífero en el té del guarda', 'estetoscopio de cajas fuertes', 'cortavidrios de diamante', 'taladro de mano'],
  },
  casino: {
    name: 'Casino de la Riviera', emoji: '🎰', year: 1931, music: 'golpe',
    intro: 'Noche de gala junto al mar. Entre fichas, champán y orquesta, alguien se ha llevado lo más valioso del casino sin que nadie lo viera.',
    roles: [...ROLES_ROBO.slice(0, 8), R('el crupier', 'm', '🤵', 'Monsieur'), R('la cantante del casino', 'f', '💃', 'Mademoiselle'), R('el jugador arruinado', 'm', '🧑‍🦱', 'Sr.'), R('la baronesa', 'f', '👸', 'Baronesa')],
    victims: [V('el dueño del casino', 'm', 'Monsieur'), V('la marajaní', 'f', 'Alteza'), V('el campeón de bacarrá', 'm', 'Conde')],
    items: ['la recaudación de la noche', 'el rubí del marajá', 'las fichas de oro de la mesa privada', 'el broche de diamantes'],
    places: [
      { id: 'ruleta', name: 'Sala de la ruleta', k: 'ballroom', objs: ['🎡 Ruleta', '🪙 Montón de fichas', '🍾 Cubitera', '🪴 Palmera', '🎻 Tarima de la orquesta', '🪞 Espejo'] },
      { id: 'cartas', name: 'Salón de cartas', k: 'lounge', objs: ['🃏 Mesa de póquer', '🚬 Cenicero', '🥃 Carrito de licores', '🛋️ Sofá', '🪟 Cortinón', '🕰️ Reloj'] },
      { id: 'barcasino', name: 'Bar del casino', k: 'dining', objs: ['🍸 Barra', '🧊 Cubitera', '🍒 Coctelera', '🪑 Taburetes', '🧥 Guardarropa', '📞 Cabina telefónica'] },
      { id: 'tesoreria', name: 'Tesorería', k: 'vault', objs: ['🔒 Caja fuerte', '💵 Fajos de billetes', '🧾 Libro de cuentas', '🔢 Combinación', '🗃️ Cajones', '🔔 Alarma'] },
      { id: 'despachoc', name: 'Despacho del dueño', k: 'study', objs: ['🗄️ Escritorio', '🖼️ Cuadro', '🥃 Licorera', '📜 Contratos', '🪟 Ventana al mar', '☎️ Teléfono'] },
      { id: 'cocinac', name: 'Cocinas', k: 'kitchen', objs: ['🍲 Fogones', '🧺 Despensa', '🔪 Tabla de cuchillos', '🍾 Cajas de champán', '🗑️ Basura', '🚪 Montacargas'] },
      { id: 'terrazam', name: 'Terraza al mar', k: 'harbor', out: true, objs: ['⛵ Lancha amarrada', '🪑 Tumbonas', '🌴 Palmeras', '🏮 Farolillos', '🪨 Rompeolas', '🛟 Salvavidas'] },
      { id: 'jardinc', name: 'Jardín de palmeras', k: 'garden', out: true, objs: ['🌴 Palmera', '⛲ Fuente', '🗿 Estatua', '🌺 Buganvilla', '🪑 Banco', '🚪 Caseta'] },
      { id: 'garaje', name: 'Garaje', k: 'cargo', objs: ['🚗 Automóvil', '🛢️ Bidón de gasolina', '🧰 Herramientas', '🛞 Rueda', '📦 Cajas', '🧥 Mono de mecánico'] },
    ],
    weapons: ['llave copiada en cera', 'juego de ganzúas', 'palanca de hierro', 'cortavidrios de diamante', 'somnífero en el café del cajero', 'alambre de acero', 'estetoscopio de cajas fuertes', 'destornillador'],
  },
  palacete: {
    name: 'Palacete del coleccionista', emoji: '🖼️', year: 1897, music: 'mansion', weather: 'rain',
    intro: 'El excéntrico coleccionista enseñaba su colección a unos pocos invitados. Tras un apagón de un minuto, una vitrina quedó vacía.',
    roles: ROLES_ROBO,
    victims: [V('el coleccionista', 'm', 'Barón'), V('la coleccionista', 'f', 'Baronesa'), V('el anticuario', 'm', 'Sr.')],
    items: ['el huevo enjoyado del zar', 'la miniatura de Rembrandt', 'el reloj de oro del almirante', 'el sello más raro del mundo'],
    places: [
      { id: 'galeria', name: 'Galería de cuadros', k: 'gallery', objs: ['🖼️ Retrato de familia', '🪞 Espejo veneciano', '🗿 Busto', '🪑 Diván', '🕯️ Candelabro', '🚪 Puerta secreta'] },
      { id: 'vitrinas', name: 'Sala de las vitrinas', k: 'vault', objs: ['💎 Vitrina vacía', '🏺 Jarrón chino', '⚔️ Armadura', '🔔 Campanilla', '🧤 Guantes blancos', '🗝️ Llavero'] },
      { id: 'bibliop', name: 'Biblioteca', k: 'library', objs: ['📚 Estantería', '🌐 Globo terráqueo', '🛋️ Sillón', '🗄️ Escritorio', '🕯️ Lámpara', '📖 Atril'] },
      { id: 'invernaderop', name: 'Invernadero', k: 'greenhouse', objs: ['🌵 Cactus', '🪴 Orquídeas', '🚿 Regadera', '🪑 Banco de hierro', '🧪 Abonos', '🐦 Jaula'] },
      { id: 'dormp', name: 'Dormitorio del coleccionista', k: 'bedroom', objs: ['🛏️ Cama', '👗 Armario', '🧳 Baúl', '💄 Tocador', '🕯️ Mesilla', '🪟 Balcón'] },
      { id: 'comedorp', name: 'Comedor', k: 'dining', objs: ['🍽️ Mesa', '🍷 Aparador', '🕯️ Candelabros', '🪑 Sillas', '🧺 Cesta', '🖼️ Bodegón'] },
      { id: 'bodegap', name: 'Bodega', k: 'cellar', objs: ['🍷 Botellero', '🛢️ Barriles', '📦 Cajas', '🕸️ Rincón', '🪜 Escalera', '🔌 Cuadro de los fusibles'] },
      { id: 'jardinp', name: 'Jardín', k: 'garden', out: true, objs: ['🌳 Seto', '⛲ Fuente', '🗿 Estatua', '🚪 Cobertizo', '🌷 Parterre', '🪜 Escalera apoyada'] },
      { id: 'cochera', name: 'Cochera', k: 'stable', out: true, objs: ['🛞 Carruaje', '🐴 Cuadra', '🌾 Paja', '🧰 Arreos', '🏮 Farol', '🪣 Cubo'] },
    ],
    weapons: TOOLS,
  },
};

// ---------- 🎪 secuestros ----------
export const THEMES_SECUESTRO = {
  circo: {
    name: 'Circo Ballardini', emoji: '🎪', year: 1908, music: 'circo',
    intro: 'Terminaba la función de la noche entre aplausos. Cuando se apagaron los focos, faltaba alguien en el saludo final.',
    roles: ROLES_CIRCO,
    victims: [V('la pequeña equilibrista', 'f', 'Srta.'), V('el hijo del director', 'm', 'Sr.'), V('la trapecista estrella', 'f', 'Srta.'), V('el domador de leones', 'm', 'Sr.')],
    places: [
      { id: 'pista', name: 'Pista central', k: 'tent', objs: ['🎪 Mástil central', '🪑 Gradas', '🥁 Tambor', '🛞 Monociclo', '🎈 Globos', '🔦 Foco'] },
      { id: 'camerinosc', name: 'Carromato de artistas', k: 'dressing', objs: ['🪞 Espejo con bombillas', '🎭 Máscaras', '👗 Vestuario', '💄 Maquillaje', '🧳 Baúl', '🛏️ Catre'] },
      { id: 'trapecio', name: 'Lo alto del trapecio', k: 'fly', objs: ['🪢 Cuerdas', '🕸️ Red', '🪜 Escalerilla', '🧴 Resina', '🎯 Plataforma', '🔦 Foco alto'] },
      { id: 'fieras', name: 'Jaulas de las fieras', k: 'stable', out: true, objs: ['🦁 Jaula del león', '🐘 Elefante', '🌾 Paja', '🪣 Cubo de carne', '🔑 Gancho de llaves', '🧰 Látigo y taburete'] },
      { id: 'carromatos', name: 'Campamento de carromatos', k: 'fair', out: true, objs: ['🛻 Carromato azul', '🔥 Hoguera', '🧺 Ropa tendida', '🪵 Leña', '🐕 Caseta del perro', '🏮 Farolillo'] },
      { id: 'taquilla', name: 'Taquilla', k: 'foyer', objs: ['🎟️ Rollo de entradas', '💰 Caja', '📯 Megáfono', '🪧 Cartel', '🕰️ Reloj', '🪑 Taburete'] },
      { id: 'atrezo', name: 'Almacén de atrezo', k: 'cargo', objs: ['🎩 Chisteras', '📦 Cajas de magia', '🗡️ Espadas de pega', '🧸 Disfraces', '🛢️ Barriles', '🪤 Caja de doble fondo'] },
      { id: 'carpaadivina', name: 'Carpa de la adivina', k: 'tent', objs: ['🔮 Bola de cristal', '🃏 Cartas del tarot', '🕯️ Velas', '🧿 Amuletos', '🪑 Mesa redonda', '🧣 Cortinas'] },
    ],
    weapons: ['pañuelo con cloroformo', 'nota falsa con una cita', 'somnífero en el chocolate', 'saco y cuerda', 'carromato cubierto', 'disfraz de payaso', 'red de trapecista', 'caramelos con láudano'],
  },
  pueblo: {
    name: 'Puerto Bruma', emoji: '⚓', year: 1894, music: 'barco', weather: 'rain',
    intro: 'En el pueblo pesquero se celebraba la fiesta del patrón. Con la galerna, una barca volvió sin nadie y alguien no regresó a casa.',
    roles: ROLES_PUEBLO,
    victims: [V('la hija del alcalde', 'f', 'Srta.'), V('el niño del farero', 'm', 'Pequeño'), V('el heredero de la conservera', 'm', 'Sr.'), V('la cantante de la fiesta', 'f', 'Srta.')],
    places: [
      { id: 'muelle', name: 'Muelle', k: 'harbor', out: true, objs: ['⛵ Barca amarrada', '🪢 Cabos', '🦀 Nasas', '🛢️ Barril de salazón', '🪝 Bichero', '🏮 Farol'] },
      { id: 'tabernap', name: 'Taberna El Ancla', k: 'dining', objs: ['🍺 Barra', '🪑 Mesa del rincón', '🎻 Violín', '🗺️ Carta náutica', '🧥 Perchero', '🪟 Ventanuco'] },
      { id: 'lonja', name: 'Lonja', k: 'cargo', objs: ['🐟 Cajas de pescado', '⚖️ Báscula', '🧊 Hielo', '🧺 Cestas', '🪣 Cubos', '📒 Libro de ventas'] },
      { id: 'faro', name: 'Faro', k: 'lighthouse', out: true, objs: ['🗼 Puerta del faro', '🪨 Rocas', '🛟 Salvavidas', '🧰 Caja de aceite', '🪜 Escalera', '🔭 Catalejo'] },
      { id: 'iglesia', name: 'Iglesia de los marineros', k: 'chapel', objs: ['🕯️ Velas votivas', '⛵ Maqueta de barco', '🪑 Bancos', '🔔 Campana', '📖 Libro de bautismos', '🚪 Sacristía'] },
      { id: 'casaalcalde', name: 'Casa del alcalde', k: 'study', objs: ['🗄️ Escritorio', '🖼️ Retrato', '📜 Bando', '🔒 Cajón cerrado', '☎️ Teléfono', '🕰️ Reloj'] },
      { id: 'redes', name: 'Almacén de redes', k: 'cellar', objs: ['🕸️ Redes', '🪢 Cuerdas', '🛶 Bote viejo', '🛢️ Alquitrán', '🪵 Remos', '🕯️ Farol'] },
      { id: 'acantilado', name: 'Acantilado', k: 'lighthouse', out: true, objs: ['🪨 Saliente', '🌿 Matorral', '🕳️ Cueva', '🪢 Cuerda atada', '🐦 Nidos', '⛵ Vista al mar'] },
      { id: 'playa', name: 'Cala escondida', k: 'harbor', out: true, objs: ['🛶 Barca varada', '🐚 Conchas', '🪵 Restos de naufragio', '🔥 Hoguera apagada', '👣 Huellas en la arena', '🪨 Rocas'] },
    ],
    weapons: ['pañuelo con éter', 'nota falsa con una cita', 'somnífero en el té', 'saco y red de pesca', 'barca de remos', 'disfraz de pescador', 'manta y cuerda', 'carro del pescado'],
  },
  internado: {
    name: 'Internado de Santa Brígida', emoji: '🏫', year: 1921, music: 'balneario', weather: 'snow',
    intro: 'Una noche de nevada, en pleno internado aislado por la nieve. Al pasar lista por la mañana, una cama estaba vacía y la ventana, abierta.',
    roles: ROLES_INTERNADO,
    victims: [V('la alumna más brillante', 'f', 'Srta.'), V('el hijo del embajador', 'm', 'Joven'), V('la nieta de la fundadora', 'f', 'Srta.'), V('el príncipe heredero de incógnito', 'm', 'Alteza')],
    places: [
      { id: 'aula', name: 'Aula de ciencias', k: 'classroom', objs: ['🧮 Pizarra', '🪑 Pupitres', '🦴 Esqueleto', '🧪 Probetas', '🌐 Globo', '📚 Armario de libros'] },
      { id: 'dormitorioi', name: 'Dormitorio común', k: 'bedroom', objs: ['🛏️ Cama vacía', '🧸 Osito', '🧳 Baúles', '🪟 Ventana abierta', '🕯️ Mesilla', '👞 Zapatos'] },
      { id: 'bibliotecai', name: 'Biblioteca', k: 'library', objs: ['📚 Estantería', '📖 Libro prohibido', '🕯️ Lámpara', '🪜 Escalera', '🗄️ Mesa de lectura', '🛋️ Sillón'] },
      { id: 'comedori', name: 'Comedor', k: 'dining', objs: ['🍽️ Mesa larga', '🥣 Cuencos', '🍞 Panera', '🪑 Bancos', '🧺 Carrito', '🔔 Campana'] },
      { id: 'capilla', name: 'Capilla', k: 'chapel', objs: ['🕯️ Cirios', '🪑 Reclinatorios', '📖 Misal', '🔔 Campana', '🚪 Confesionario', '🎶 Órgano'] },
      { id: 'enfermeria', name: 'Enfermería', k: 'bedroom', objs: ['🛏️ Camilla', '💊 Botiquín', '🧴 Frascos', '🌡️ Termómetro', '📋 Registro de visitas', '🪟 Biombo'] },
      { id: 'cocinai', name: 'Cocina', k: 'kitchen', objs: ['🍲 Fogón', '🥛 Lechera', '🧺 Despensa', '🔪 Cuchillos', '🪣 Fregadero', '🚪 Puerta trasera'] },
      { id: 'patioi', name: 'Patio nevado', k: 'forest', out: true, objs: ['⛄ Muñeco de nieve', '🌲 Abeto', '👣 Huellas', '🪑 Banco', '🚪 Verja', '🛷 Trineo'] },
      { id: 'cochera', name: 'Cobertizo del jardinero', k: 'stable', out: true, objs: ['🧰 Herramientas', '🛞 Carretilla', '🌾 Sacos', '🪵 Leña', '🏮 Farol', '🪜 Escalera'] },
    ],
    weapons: ['pañuelo con cloroformo', 'nota falsa de la directora', 'somnífero en la leche caliente', 'saco y cuerda', 'trineo de caballos', 'disfraz de monja', 'manta gruesa', 'caramelos con láudano'],
  },
  feria: {
    name: 'Feria de las Luces', emoji: '🎡', year: 1926, music: 'circo',
    intro: 'La última noche de feria, con la noria iluminada y la banda tocando. En un descuido entre la multitud, alguien desapareció sin dejar rastro.',
    roles: ROLES_FERIA,
    victims: [V('la niña de los ponis', 'f', 'Pequeña'), V('el hijo del concejal', 'm', 'Joven'), V('la reina de las fiestas', 'f', 'Srta.'), V('el niño prodigio del violín', 'm', 'Pequeño')],
    places: [
      { id: 'noria', name: 'La noria', k: 'fair', out: true, objs: ['🎡 Cabina 7', '⚙️ Motor', '🎟️ Taquilla', '🪢 Cadena', '🏮 Bombillas', '🪑 Banco'] },
      { id: 'tirob', name: 'Tiro al blanco', k: 'fair', out: true, objs: ['🎯 Dianas', '🧸 Peluches', '🔫 Escopetas de corcho', '🪙 Caja', '📦 Premios', '🪧 Letrero'] },
      { id: 'espejos', name: 'Casa de los espejos', k: 'gallery', objs: ['🪞 Espejo deformante', '🪞 Espejo roto', '🚪 Salida falsa', '🕯️ Bombilla', '🧱 Panel suelto', '🎭 Máscara'] },
      { id: 'tunel', name: 'Túnel del terror', k: 'cellar', objs: ['💀 Esqueleto', '🦇 Murciélagos', '🛶 Barquita', '🕸️ Telarañas', '⚙️ Maquinaria', '🚪 Puerta de servicio'] },
      { id: 'pitonisa', name: 'Carpa de la pitonisa', k: 'tent', objs: ['🔮 Bola de cristal', '🃏 Tarot', '🕯️ Velas', '🧣 Cortinas', '🪑 Mesa', '🧿 Amuletos'] },
      { id: 'dulces', name: 'Caseta de dulces', k: 'kitchen', objs: ['🍭 Algodón de azúcar', '🍎 Manzanas de caramelo', '🍬 Tarros', '🔥 Hornillo', '🧺 Cestas', '🪣 Cubo'] },
      { id: 'ponis', name: 'Cuadras de los ponis', k: 'stable', out: true, objs: ['🐴 Poni', '🌾 Paja', '🧰 Arreos', '🪣 Abrevadero', '🛞 Carreta', '🏮 Farol'] },
      { id: 'carromatof', name: 'Carromatos de los feriantes', k: 'cargo', objs: ['🧳 Baúl', '📦 Cajas', '🛏️ Catre', '🧥 Abrigos', '🗺️ Mapa de ruta', '🧰 Herramientas'] },
    ],
    weapons: ['pañuelo con cloroformo', 'nota falsa con un premio', 'caramelos con somnífero', 'saco y cuerda', 'carreta de los ponis', 'disfraz de oso', 'manta de feriante', 'algodón de azúcar con láudano'],
  },
};

// ---------- 🏺 expediciones ----------
export const THEMES_EXPED = {
  egipto: {
    name: 'Excavación en el Valle', emoji: '🏺', year: 1922, music: 'desierto',
    intro: 'La expedición acababa de abrir una tumba intacta. Esa misma noche, entre rumores de maldición, el jefe del campamento no salió de la oscuridad.',
    roles: ROLES_EXPED,
    victims: [V('el arqueólogo jefe', 'm', 'Profesor'), V('la mecenas de la expedición', 'f', 'Lady'), V('el egiptólogo famoso', 'm', 'Sir')],
    places: [
      { id: 'campamento', name: 'Campamento', k: 'desert', out: true, objs: ['⛺ Tiendas', '🔥 Hoguera', '🐪 Camellos', '💧 Barriles de agua', '🪑 Sillas plegables', '🧭 Mesa de mapas'] },
      { id: 'tiendajefe', name: 'Tienda del jefe', k: 'tent', objs: ['📓 Diario de excavación', '🗺️ Planos', '🧳 Baúl', '🕯️ Quinqué', '🛏️ Catre', '🔭 Teodolito'] },
      { id: 'tumba', name: 'Tumba recién abierta', k: 'tomb', objs: ['⚱️ Vasos canopos', '🗿 Estatua guardiana', '🧱 Muro de jeroglíficos', '🔦 Linterna', '🪜 Escalera de madera', '💰 Ajuar'] },
      { id: 'sarcofago', name: 'Cámara del sarcófago', k: 'tomb', objs: ['⚰️ Sarcófago', '🐍 Relieve de la cobra', '🏺 Ánforas', '🕯️ Antorcha', '🧱 Piedra suelta', '🪙 Monedas'] },
      { id: 'dunas', name: 'Las dunas', k: 'desert', out: true, objs: ['🐪 Huellas de camello', '🪨 Roca', '🦂 Nido de escorpiones', '🏜️ Duna alta', '🦴 Huesos', '🧣 Pañuelo enterrado'] },
      { id: 'oasis', name: 'Oasis', k: 'desert', out: true, objs: ['🌴 Palmeras', '💧 Pozo', '🪣 Cubo', '🪑 Toldo', '🐐 Cabras', '🧺 Cesto de dátiles'] },
      { id: 'hallazgos', name: 'Almacén de hallazgos', k: 'cargo', objs: ['📦 Cajas numeradas', '🏺 Jarras', '🧪 Productos', '🖌️ Pinceles', '📷 Cámara', '📋 Inventario'] },
      { id: 'barcon', name: 'Barco en el río', k: 'deck', out: true, objs: ['⛵ Vela', '🪢 Amarras', '🛟 Salvavidas', '🪑 Cubierta', '🧳 Equipaje', '🍸 Mesa de cócteles'] },
    ],
    weapons: ['daga ceremonial', 'veneno de escorpión', 'pico de excavar', 'cuerda de la polea', 'revólver del guía', 'estatuilla de basalto', 'bisturí de restaurador', 'jeringuilla de morfina'],
  },
  selva: {
    name: 'Templo de la selva', emoji: '🌿', year: 1911, music: 'selva', weather: 'rain',
    intro: 'Tras semanas abriéndose paso con el machete, la expedición llegó al templo perdido. La primera noche, bajo la lluvia, uno de ellos no volvió al campamento.',
    roles: ROLES_EXPED,
    victims: [V('el explorador que dirigía la expedición', 'm', 'Coronel'), V('la botánica famosa', 'f', 'Dra.'), V('el cazador de tesoros', 'm', 'Sr.')],
    places: [
      { id: 'campsel', name: 'Campamento', k: 'jungle', out: true, objs: ['⛺ Tiendas', '🔥 Fogata', '🦜 Loro', '🧺 Provisiones', '🪓 Hacha', '🪢 Hamacas'] },
      { id: 'templo', name: 'Templo de piedra', k: 'temple', objs: ['🗿 Cabeza de piedra', '🐍 Serpiente tallada', '🕯️ Antorcha', '🧱 Altar', '🪜 Escalinata', '🌿 Raíces'] },
      { id: 'idolo', name: 'Cámara del ídolo', k: 'temple', objs: ['🗿 Pedestal del ídolo', '🕳️ Trampa', '💀 Calaveras', '🪙 Ofrendas', '🧱 Muro movedizo', '🔦 Linterna'] },
      { id: 'puente', name: 'Puente colgante', k: 'bridge', out: true, objs: ['🪢 Cuerdas', '🪵 Tablones', '🌊 Río abajo', '🧗 Gancho', '🎒 Mochila', '🪨 Pilar'] },
      { id: 'cabana', name: 'Cabaña del botánico', k: 'cabin', objs: ['🌺 Herbario', '🧪 Frascos', '🗺️ Mapa', '🪑 Mesa', '🦋 Mariposas clavadas', '🛏️ Hamaca'] },
      { id: 'cascada', name: 'Cascada', k: 'jungle', out: true, objs: ['💧 Poza', '🪨 Rocas', '🐸 Ranas de colores', '🌿 Helechos', '🕳️ Cueva tras el agua', '🛶 Canoa'] },
      { id: 'rio', name: 'Embarcadero del río', k: 'harbor', out: true, objs: ['🛶 Canoas', '🪢 Amarras', '🐊 Orilla', '📦 Cajas', '🪝 Bichero', '🏮 Farol'] },
      { id: 'almacensel', name: 'Almacén de víveres', k: 'cargo', objs: ['📦 Cajas', '🥫 Latas', '🧴 Quinina', '🧰 Herramientas', '🪔 Queroseno', '🎒 Mochilas'] },
    ],
    weapons: ['dardo envenenado', 'machete', 'lanza ritual', 'rifle de caza', 'cuerda de liana', 'ídolo de piedra', 'veneno de rana', 'cuchillo de monte'],
  },
  artico: {
    name: 'Base polar Aurora', emoji: '❄️', year: 1914, music: 'barco', weather: 'snow',
    intro: 'Una ventisca ha dejado la base polar aislada del mundo. Bajo la aurora boreal, en mitad de la noche, sonó un grito que nadie quiere recordar.',
    roles: ROLES_EXPED,
    victims: [V('el jefe de la base', 'm', 'Comandante'), V('la científica del glaciar', 'f', 'Dra.'), V('el famoso aviador', 'm', 'Capitán')],
    places: [
      { id: 'barracon', name: 'Barracón', k: 'cabin', objs: ['🛏️ Literas', '🔥 Estufa', '🧦 Ropa secándose', '🃏 Mesa de cartas', '🧳 Petates', '🕯️ Quinqué'] },
      { id: 'radio', name: 'Sala de radio', k: 'study', objs: ['📻 Radiotelégrafo', '📋 Cuaderno de mensajes', '🗺️ Mapa polar', '🔋 Baterías', '☕ Taza fría', '🪑 Silla'] },
      { id: 'comedora', name: 'Comedor', k: 'dining', objs: ['🍲 Olla de sopa', '🥫 Latas', '🪑 Bancos', '🔪 Cuchillos', '🧺 Pan duro', '🍶 Botella de ron'] },
      { id: 'viveres', name: 'Almacén de víveres', k: 'cargo', objs: ['📦 Cajas', '🛢️ Queroseno', '🧰 Herramientas', '🧊 Carne congelada', '🪢 Cuerdas', '🔦 Linternas'] },
      { id: 'perrera', name: 'Perrera de los trineos', k: 'ice', out: true, objs: ['🐕 Perros', '🛷 Trineo', '🦴 Huesos', '🪢 Arneses', '🪣 Cubo', '❄️ Montón de nieve'] },
      { id: 'glaciar', name: 'Glaciar', k: 'ice', out: true, objs: ['🧊 Grieta', '🚩 Bandera', '⛏️ Testigos de hielo', '👣 Huellas', '🪨 Roca negra', '🔭 Mira'] },
      { id: 'barcohielo', name: 'Barco atrapado en el hielo', k: 'ice', out: true, objs: ['⛵ Casco', '🪜 Escalerilla', '🪢 Cabos helados', '🛟 Bote', '🧭 Bitácora', '📦 Bodega'] },
      { id: 'observatorio', name: 'Observatorio', k: 'cabin', objs: ['🔭 Telescopio', '🌡️ Termómetros', '📓 Registros', '🕯️ Lámpara', '🗺️ Cartas celestes', '🪟 Cúpula'] },
    ],
    weapons: ['piolet', 'arpón', 'rifle de caza', 'cuerda de escalada', 'veneno en la sopa', 'barra de hierro', 'cuchillo de hueso', 'pala de nieve'],
  },
  faro: {
    name: 'Faro de la isla Negra', emoji: '🗼', year: 1899, music: 'barco', weather: 'rain',
    intro: 'Un grupo de científicos estudia las aves de una isla perdida. Una tormenta hunde el barco de vuelta y, esa noche, la luz del faro se apaga.',
    roles: ROLES_EXPED,
    victims: [V('el ornitólogo que organizó el viaje', 'm', 'Profesor'), V('la dueña de la isla', 'f', 'Lady'), V('el viejo farero', 'm', 'Sr.')],
    places: [
      { id: 'linterna', name: 'Sala de la linterna', k: 'lighthouse', out: true, objs: ['💡 Gran lente', '🛢️ Aceite', '🪜 Escalera de caracol', '🔭 Catalejo', '📓 Diario del farero', '🧰 Herramientas'] },
      { id: 'casafarero', name: 'Casa del farero', k: 'cabin', objs: ['🔥 Chimenea', '🪑 Mecedora', '🍲 Olla', '🛏️ Cama', '🖼️ Foto de un barco', '🧶 Cesta de costura'] },
      { id: 'muellef', name: 'Muelle de la isla', k: 'harbor', out: true, objs: ['🛶 Bote', '🪢 Amarras', '📦 Cajas del barco', '🦀 Nasas', '🪝 Bichero', '🏮 Farol'] },
      { id: 'acantiladof', name: 'Acantilado de las aves', k: 'lighthouse', out: true, objs: ['🐦 Nidos', '🪨 Saliente', '🪢 Cuerda', '📓 Libreta de campo', '🔭 Prismáticos', '🌿 Matorral'] },
      { id: 'cueva', name: 'Cueva de los contrabandistas', k: 'cellar', objs: ['🛢️ Barriles', '🕯️ Velas', '🪙 Cofre', '🕳️ Pasadizo', '🍾 Botellas', '🪵 Restos'] },
      { id: 'cementerio', name: 'Cementerio de náufragos', k: 'graveyard', out: true, objs: ['🪦 Lápida sin nombre', '⚓ Ancla', '🌿 Hierbas', '🕯️ Farolillo', '🪨 Cruz de piedra', '🚪 Verja'] },
      { id: 'naufragio', name: 'Playa del naufragio', k: 'harbor', out: true, objs: ['🛶 Barco destrozado', '🧳 Maleta mojada', '🪵 Tablones', '🐚 Conchas', '👣 Huellas', '🪢 Redes'] },
      { id: 'aceite', name: 'Almacén de aceite', k: 'cargo', objs: ['🛢️ Bidones', '🪣 Cubos', '🧰 Herramientas', '📦 Repuestos', '🕯️ Mechas', '🪜 Escalera'] },
    ],
    weapons: ['bichero', 'veneno para gaviotas', 'remo', 'cuerda del faro', 'revólver de bengalas', 'lente de repuesto', 'cuchillo de pescador', 'jeringuilla de cloral'],
  },
};
