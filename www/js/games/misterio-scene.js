// Escenarios dibujados en 2D con profundidad (capas que se mueven a distinta velocidad).
// Cada lugar se pinta con dos SVG: "fondo" (paredes o cielo, lo lejano) y "medio" (suelo y muebles).
// Los objetos que se registran y los personajes van encima, como botones.
const W = 1600, H = 900;

const PAL = {
  library: { wall: '#3d2b1f', wall2: '#4a3426', floor: '#2b1d14', floor2: '#3a281b', trim: '#8a6a3b', light: '#ffcf7a' },
  ballroom: { wall: '#3a2440', wall2: '#4b2f52', floor: '#d9d2c5', floor2: '#2a2a2a', trim: '#c9a54a', light: '#fff1c1' },
  kitchen: { wall: '#4a4436', wall2: '#5b5443', floor: '#5a3a2a', floor2: '#6b4632', trim: '#8f8f8f', light: '#ffd28a' },
  greenhouse: { wall: '#1c3a2e', wall2: '#24493a', floor: '#3b3226', floor2: '#4a3f30', trim: '#9fb8a6', light: '#d7ffd9' },
  study: { wall: '#2e2a3d', wall2: '#3a354d', floor: '#2b1d14', floor2: '#3a281b', trim: '#9b7b45', light: '#ffd08a' },
  cellar: { wall: '#2c2a28', wall2: '#383430', floor: '#1e1c1a', floor2: '#2a2724', trim: '#555', light: '#ff9d4d' },
  bedroom: { wall: '#3e2a35', wall2: '#4e3543', floor: '#2b1d14', floor2: '#3a281b', trim: '#b48a5a', light: '#ffc98a' },
  dining: { wall: '#3b2a22', wall2: '#4b362b', floor: '#3a1f1f', floor2: '#4a2727', trim: '#b8913f', light: '#ffd79a' },
  sleeper: { wall: '#4a2f1f', wall2: '#5a3a27', floor: '#3a1f1f', floor2: '#4a2727', trim: '#c9a054', light: '#ffd38a' },
  compartment: { wall: '#3f2d1d', wall2: '#513a26', floor: '#2f2140', floor2: '#3b2a50', trim: '#d1a85a', light: '#ffe0a0' },
  cargo: { wall: '#3a3328', wall2: '#463e31', floor: '#2a251d', floor2: '#352e24', trim: '#6e5d43', light: '#ffb35c' },
  lounge: { wall: '#2b3340', wall2: '#36404f', floor: '#3a2430', floor2: '#4a2e3d', trim: '#c4a05a', light: '#ffe2a8' },
  stage: { wall: '#1a0f14', wall2: '#2a1520', floor: '#4a3020', floor2: '#5a3a26', trim: '#b8322f', light: '#fff0b3' },
  dressing: { wall: '#45303a', wall2: '#553b47', floor: '#2b1d14', floor2: '#3a281b', trim: '#e0b45a', light: '#fff2c4' },
  box: { wall: '#4a1420', wall2: '#5c1a28', floor: '#3a0f18', floor2: '#4a1420', trim: '#d4af37', light: '#ffe6a6' },
  pit: { wall: '#241a1a', wall2: '#2e2222', floor: '#3b2a20', floor2: '#4a3528', trim: '#8a6a3b', light: '#ffd38a' },
  fly: { wall: '#1f1d1b', wall2: '#2a2724', floor: '#3b2e22', floor2: '#4a3a2b', trim: '#6b5a44', light: '#ffc46b' },
  foyer: { wall: '#3d3528', wall2: '#4d4333', floor: '#e3dccb', floor2: '#6b1f1f', trim: '#d4af37', light: '#fff0c0' },
  baths: { wall: '#2d3e44', wall2: '#385058', floor: '#c9d6d8', floor2: '#9fb3b6', trim: '#d0c4a0', light: '#e0fbff' },
  engine: { wall: '#2a2522', wall2: '#36302b', floor: '#1d1a18', floor2: '#2a2522', trim: '#8a5a2b', light: '#ff8a3d' },
};

const g = (id, a, b, dir = 'v') => `<linearGradient id="${id}" x1="0" y1="0" x2="${dir === 'h' ? 1 : 0}" y2="${dir === 'v' ? 1 : 0}"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
const rnd = (seed) => { let a = seed >>> 0; return () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296; }; };
const hash = (s) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };

// ---------- interiores ----------
const HORIZON = 560; // línea donde la pared se junta con el suelo
function windowSVG(x, y, w, h, P, out = 'night') {
  return `<g><rect x="${x - 10}" y="${y - 10}" width="${w + 20}" height="${h + 20}" fill="${P.trim}" rx="6"/>
    <rect x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#mnight)"/>
    <circle cx="${x + w * 0.7}" cy="${y + h * 0.3}" r="${w * 0.12}" fill="#f8f1d4" opacity=".9"/>
    <rect x="${x}" y="${y + h * 0.55}" width="${w}" height="${h * 0.45}" fill="#9aa7b8" opacity=".25" class="mfogwin"/>
    <rect x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#mrain)" opacity=".55" class="mrainwin"/>
    <polygon points="${x},${y + h} ${x + w},${y + h} ${x + w + 260},${HORIZON + 300} ${x - 120},${HORIZON + 300}" fill="#bcd0ff" opacity=".07"/>
    <path d="M${x + w / 2} ${y} V${y + h} M${x} ${y + h / 2} H${x + w}" stroke="${P.trim}" stroke-width="8"/>
    <path d="M${x - 30} ${y - 20} q20 ${h / 2} 0 ${h + 40} h40 q-30 -${h / 2} -10 -${h + 40}z M${x + w + 30} ${y - 20} q-20 ${h / 2} 0 ${h + 40} h-40 q30 -${h / 2} 10 -${h + 40}z" fill="#5a1a1a" opacity=".9"/></g>`;
}
function bookshelf(x, w, P, R) {
  let books = '';
  for (let shelf = 0; shelf < 5; shelf++) {
    const y = 150 + shelf * 80;
    let bx = x + 10;
    while (bx < x + w - 20) {
      const bw = 10 + R() * 16, bh = 50 + R() * 22;
      books += `<rect x="${bx}" y="${y + 70 - bh}" width="${bw}" height="${bh}" fill="${['#7a2e2e', '#2e4a7a', '#2e6a46', '#7a6a2e', '#5a2e6a', '#8a5a2e'][Math.floor(R() * 6)]}" opacity=".9"/>`;
      bx += bw + 2;
    }
    books += `<rect x="${x}" y="${y + 70}" width="${w}" height="10" fill="${P.trim}"/>`;
  }
  return `<rect x="${x - 10}" y="130" width="${w + 20}" height="${HORIZON - 120}" fill="#2a1a10"/>${books}`;
}
function portrait(x, y, P) {
  return `<rect x="${x}" y="${y}" width="110" height="140" fill="${P.trim}" rx="4"/><rect x="${x + 12}" y="${y + 12}" width="86" height="116" fill="#2a2a2a"/><circle cx="${x + 55}" cy="${y + 55}" r="22" fill="#6a5a4a"/><path d="M${x + 25} ${y + 128} q30 -50 60 0z" fill="#3a3a5a"/>`;
}
function chandelier(x, P) {
  let arms = '';
  for (let i = -2; i <= 2; i++) arms += `<path d="M${x} 120 q${i * 30} 30 ${i * 55} 10" stroke="${P.trim}" stroke-width="5" fill="none"/><circle cx="${x + i * 55}" cy="122" r="6" fill="#fff6d0" class="mflick"/><circle cx="${x + i * 55}" cy="122" r="26" fill="${P.light}" opacity=".18" class="mflick"/>`;
  return `<line x1="${x}" y1="0" x2="${x}" y2="110" stroke="${P.trim}" stroke-width="4"/>${arms}`;
}
function fireplace(x, P) {
  return `<rect x="${x}" y="${HORIZON - 230}" width="260" height="230" fill="#5a4a3a"/><rect x="${x - 20}" y="${HORIZON - 250}" width="300" height="28" fill="${P.trim}"/><rect x="${x + 50}" y="${HORIZON - 160}" width="160" height="160" fill="#140a05"/>
    <path d="M${x + 80} ${HORIZON} q20 -80 50 -40 q10 -60 40 0 q20 -30 20 40z" fill="#ff7b25" class="mflick"/><path d="M${x + 100} ${HORIZON} q15 -50 30 -20 q10 -30 25 20z" fill="#ffd34d" class="mflick"/>
    <ellipse cx="${x + 130}" cy="${HORIZON - 40}" rx="200" ry="120" fill="#ff8a3d" opacity=".12" class="mflick"/>`;
}
function interiorBack(kind, seed) {
  const P = PAL[kind] || PAL.study, R = rnd(seed);
  let s = `<defs>${g('mwall', P.wall2, P.wall)}${g('mnight', '#0b1026', '#2b3a5a')}
    <pattern id="mpaper" width="60" height="60" patternUnits="userSpaceOnUse"><path d="M30 8 q10 14 0 28 q-10 -14 0 -28z" fill="#fff" opacity=".05"/><circle cx="0" cy="0" r="3" fill="#fff" opacity=".04"/><circle cx="60" cy="60" r="3" fill="#fff" opacity=".04"/></pattern>
    <pattern id="mrain" width="40" height="80" patternUnits="userSpaceOnUse"><path d="M8 0 l-4 24 M28 30 l-4 24 M18 56 l-3 18" stroke="#cfe0ff" stroke-width="1.6" opacity=".7"/></pattern>
    <pattern id="mstone" width="120" height="60" patternUnits="userSpaceOnUse"><rect width="120" height="60" fill="${P.wall}"/><path d="M0 0 H120 M0 30 H120 M30 0 V30 M90 30 V60" stroke="#000" opacity=".35" stroke-width="3"/></pattern></defs>
    <rect width="${W}" height="${HORIZON}" fill="url(#mwall)"/>`;
  s += kind === 'cellar' || kind === 'fly' || kind === 'engine' ? `<rect width="${W}" height="${HORIZON}" fill="url(#mstone)"/>` : `<rect width="${W}" height="${HORIZON}" fill="url(#mpaper)"/>`;
  // zócalo y molduras
  s += `<rect y="${HORIZON - 110}" width="${W}" height="110" fill="#000" opacity=".25"/><rect y="${HORIZON - 116}" width="${W}" height="8" fill="${P.trim}" opacity=".8"/><rect y="40" width="${W}" height="10" fill="${P.trim}" opacity=".5"/>`;
  // vigas del techo y paneles del zócalo
  s += Array.from({ length: 9 }, (_, i) => `<rect x="${i * 200 - 20}" y="0" width="34" height="38" fill="#000" opacity=".35"/>`).join('');
  s += Array.from({ length: 16 }, (_, i) => `<rect x="${i * 100 + 12}" y="${HORIZON - 96}" width="76" height="80" rx="4" fill="none" stroke="${P.trim}" stroke-width="3" opacity=".35"/>`).join('');
  // apliques con velas y su halo
  const sconce = (x) => `<path d="M${x - 14} 300 h28 l-6 20 h-16z" fill="${P.trim}"/><rect x="${x - 4}" y="272" width="8" height="28" fill="#f8f1e0"/><path d="M${x} 256 q7 9 0 16 q-7 -7 0 -16z" fill="#ffcf5a" class="mflick"/><circle cx="${x}" cy="268" r="70" fill="${P.light}" opacity=".16" class="mflick"/><circle cx="${x}" cy="268" r="22" fill="#fff3c0" opacity=".35" class="mflick"/>`;
  if (!['stage', 'box', 'pit', 'greenhouse', 'sleeper', 'compartment', 'lounge'].includes(kind)) s += [R() * 200 + 40, 760 + R() * 80, 1360 + R() * 200].map(sconce).join('');
  // elementos según el tipo
  const win = (x, w = 180, h = 260) => windowSVG(x, 110, w, h, P);
  switch (kind) {
    case 'library': s += bookshelf(60, 420, P, R) + win(640) + bookshelf(1100, 440, P, R) + portrait(880, 140, P); break;
    case 'study': s += bookshelf(80, 300, P, R) + win(700, 220) + portrait(460, 150, P) + fireplace(1150, P); break;
    case 'ballroom': s += [200, 600, 1000, 1400].map((x) => `<rect x="${x - 30}" y="40" width="60" height="${HORIZON - 40}" fill="#e8dcc0" opacity=".85"/><rect x="${x - 40}" y="40" width="80" height="24" fill="${P.trim}"/>`).join('') + win(340, 160, 300) + win(1120, 160, 300) + chandelier(800, P); break;
    case 'kitchen': s += `<rect y="200" width="${W}" height="${HORIZON - 310}" fill="#e8e2d0" opacity=".12"/>` + Array.from({ length: 12 }, (_, i) => `<circle cx="${120 + i * 120}" cy="170" r="22" fill="none" stroke="#b08040" stroke-width="6"/><line x1="${120 + i * 120}" y1="100" x2="${120 + i * 120}" y2="148" stroke="#555" stroke-width="3"/>`).join('') + win(1240, 200, 220) + fireplace(140, P); break;
    case 'greenhouse': s += Array.from({ length: 9 }, (_, i) => `<rect x="${i * 180 + 10}" y="20" width="160" height="${HORIZON - 140}" fill="url(#mnight)" opacity=".85"/>`).join('') + `<circle cx="1200" cy="120" r="40" fill="#f8f1d4" opacity=".8"/>` + Array.from({ length: 14 }, (_, i) => `<path d="M${i * 120} ${HORIZON - 110} q30 -${100 + (i % 3) * 40} 60 0" fill="#2f6a3a" opacity=".8"/>`).join(''); break;
    case 'cellar': s += [300, 800, 1300].map((x) => `<path d="M${x - 200} ${HORIZON} V220 q200 -160 400 0 V${HORIZON}z" fill="#000" opacity=".35"/>`).join('') + Array.from({ length: 6 }, (_, i) => `<circle cx="${180 + i * 250}" cy="${HORIZON - 70}" r="55" fill="#4a2a18" stroke="#2a160a" stroke-width="8"/><circle cx="${180 + i * 250}" cy="${HORIZON - 70}" r="12" fill="#2a160a"/>`).join('') + `<circle cx="800" cy="200" r="16" fill="#ffb35c" class="mflick"/><circle cx="800" cy="200" r="90" fill="#ff9d4d" opacity=".15" class="mflick"/>`; break;
    case 'bedroom': s += win(300, 200, 280) + portrait(700, 150, P) + `<rect x="950" y="${HORIZON - 300}" width="420" height="40" fill="${P.trim}"/><rect x="980" y="${HORIZON - 260}" width="20" height="260" fill="${P.trim}"/><rect x="1330" y="${HORIZON - 260}" width="20" height="260" fill="${P.trim}"/><path d="M960 ${HORIZON - 262} q205 60 410 0" fill="#6a1a2a" opacity=".8"/>`; break;
    case 'dining': s += win(160, 170) + win(560, 170) + win(960, 170) + win(1360, 170) + chandelier(800, P); break;
    case 'sleeper': case 'compartment': s += `<rect y="0" width="${W}" height="${HORIZON}" fill="#000" opacity=".15"/>` + Array.from({ length: 4 }, (_, i) => windowSVG(120 + i * 380, 140, 240, 180, P)).join('') + Array.from({ length: 30 }, () => `<circle cx="${R() * W}" cy="${140 + R() * 180}" r="${1 + R() * 3}" fill="#fff" opacity=".7" class="msnow"/>`).join(''); break;
    case 'cargo': s += Array.from({ length: 8 }, (_, i) => `<rect x="${60 + i * 190}" y="${HORIZON - 180 - (i % 3) * 60}" width="${150}" height="${180 + (i % 3) * 60}" fill="#6a5034" stroke="#3a2a18" stroke-width="6"/><path d="M${60 + i * 190} ${HORIZON - 180 - (i % 3) * 60} l150 ${180 + (i % 3) * 60} M${210 + i * 190} ${HORIZON - 180 - (i % 3) * 60} l-150 ${180 + (i % 3) * 60}" stroke="#3a2a18" stroke-width="5"/>`).join('') + `<circle cx="800" cy="120" r="14" fill="#ffb35c" class="mflick"/><circle cx="800" cy="120" r="80" fill="#ffb35c" opacity=".15" class="mflick"/>`; break;
    case 'lounge': s += windowSVG(100, 90, 600, 320, P) + windowSVG(900, 90, 600, 320, P); break;
    case 'stage': s += `<rect width="${W}" height="${HORIZON}" fill="#0a0508"/><path d="M0 0 H${W} V120 q-${W / 8} 60 -${W / 4} 0 q-${W / 8} 60 -${W / 4} 0 q-${W / 8} 60 -${W / 4} 0 q-${W / 8} 60 -${W / 4} 0z" fill="#8a1a1a"/>` + `<path d="M0 0 h260 q-40 ${HORIZON / 2} 20 ${HORIZON} h-280z M${W} 0 h-260 q40 ${HORIZON / 2} -20 ${HORIZON} h280z" fill="#a0201f"/>` + `<polygon points="800,0 560,${HORIZON} 1040,${HORIZON}" fill="#fff6c0" opacity=".08"/>`; break;
    case 'dressing': s += Array.from({ length: 3 }, (_, i) => `<rect x="${200 + i * 450}" y="140" width="260" height="220" fill="#c9d6e0" opacity=".25" stroke="${P.trim}" stroke-width="10"/>` + Array.from({ length: 6 }, (_, j) => `<circle cx="${200 + i * 450 + j * 52}" cy="132" r="9" fill="#fff6c0" class="mflick"/>`).join('')).join(''); break;
    case 'box': s += `<rect width="${W}" height="${HORIZON}" fill="#0c0608"/>` + Array.from({ length: 5 }, (_, r) => Array.from({ length: 14 }, (_, c) => `<path d="M${c * 120 + (r % 2) * 60} ${120 + r * 80} q30 -30 60 0" fill="none" stroke="#d4af37" stroke-width="3" opacity=".5"/>`).join('')).join('') + `<path d="M0 0 h300 q-60 200 0 ${HORIZON} h-300z M${W} 0 h-300 q60 200 0 ${HORIZON} h300z" fill="#7a1a2a"/>` + chandelier(800, P); break;
    case 'pit': s += `<rect width="${W}" height="${HORIZON}" fill="#120a0a"/><rect y="80" width="${W}" height="260" fill="#8a1a1a" opacity=".5"/><rect y="330" width="${W}" height="16" fill="${P.trim}"/>`; break;
    case 'fly': s += Array.from({ length: 10 }, (_, i) => `<line x1="${100 + i * 150}" y1="0" x2="${100 + i * 150}" y2="${HORIZON - 40 - (i % 3) * 80}" stroke="#8a7a5a" stroke-width="4"/><circle cx="${100 + i * 150}" cy="${60}" r="18" fill="none" stroke="#666" stroke-width="6"/><rect x="${88 + i * 150}" y="${HORIZON - 40 - (i % 3) * 80}" width="24" height="40" fill="#444"/>`).join(''); break;
    case 'foyer': s += `<path d="M500 ${HORIZON} L650 200 H950 L1100 ${HORIZON}z" fill="#6b1f1f" opacity=".7"/>` + Array.from({ length: 8 }, (_, i) => `<rect x="${640 - i * 18}" y="${200 + i * 45}" width="${320 + i * 36}" height="10" fill="${P.trim}" opacity=".6"/>`).join('') + [200, 1400].map((x) => `<rect x="${x - 35}" y="40" width="70" height="${HORIZON - 40}" fill="#e8dcc0" opacity=".8"/>`).join('') + chandelier(800, P); break;
    case 'baths': s += [300, 800, 1300].map((x) => `<path d="M${x - 180} ${HORIZON} V260 q180 -160 360 0 V${HORIZON}z" fill="#000" opacity=".25"/>`).join('') + `<rect y="${HORIZON - 120}" width="${W}" height="120" fill="#5aa0b0" opacity=".4"/>`; break;
    case 'engine': s += Array.from({ length: 6 }, (_, i) => `<rect x="0" y="${80 + i * 70}" width="${W}" height="18" fill="#6a4a2a" opacity=".6"/>`).join('') + `<circle cx="1100" cy="300" r="160" fill="#3a2a20" stroke="#8a5a2b" stroke-width="16"/><circle cx="1100" cy="300" r="60" fill="#ff6a2a" class="mflick"/><circle cx="1100" cy="300" r="220" fill="#ff6a2a" opacity=".12" class="mflick"/>`; break;
    default: s += win(700);
  }
  return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice">${s}</svg>`;
}
function interiorMid(kind) {
  const P = PAL[kind] || PAL.study;
  // suelo en perspectiva: tablas que convergen
  let planks = '';
  for (let i = -12; i <= 12; i++) planks += `<line x1="${W / 2 + i * 40}" y1="${HORIZON}" x2="${W / 2 + i * 200}" y2="${H}" stroke="#000" stroke-width="3" opacity=".25"/>`;
  for (let j = 1; j < 6; j++) { const y = HORIZON + (H - HORIZON) * Math.pow(j / 6, 1.6); planks += `<line x1="0" y1="${y}" x2="${W}" y2="${y}" stroke="#000" stroke-width="2" opacity=".15"/>`; }
  const checker = ['ballroom', 'foyer'].includes(kind);
  const rug = ['library', 'study', 'bedroom', 'lounge', 'dining', 'compartment'].includes(kind) ? `<path d="M520 ${HORIZON + 60} H1080 L1240 ${H - 30} H360z" fill="#6a1a2a" opacity=".75"/><path d="M560 ${HORIZON + 80} H1040 L1180 ${H - 50} H420z" fill="none" stroke="#d4af37" stroke-width="4" opacity=".6"/>` : '';
  const water = kind === 'baths' ? `<ellipse cx="800" cy="${HORIZON + 160}" rx="560" ry="110" fill="#5ab4c8" opacity=".75"/><ellipse cx="800" cy="${HORIZON + 160}" rx="560" ry="110" fill="none" stroke="#e0f4f8" stroke-width="10"/>` + Array.from({ length: 5 }, (_, i) => `<path d="M${500 + i * 150} ${HORIZON + 120} q20 -60 0 -120 q-20 -60 0 -120" stroke="#fff" stroke-width="8" fill="none" opacity=".2" class="msteam"/>`).join('') : '';
  return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice"><defs>${g('mfloor', P.floor2, P.floor)}<pattern id="mcheck" width="160" height="160" patternUnits="userSpaceOnUse"><rect width="160" height="160" fill="${P.floor}"/><rect width="80" height="80" fill="${P.floor2}"/><rect x="80" y="80" width="80" height="80" fill="${P.floor2}"/></pattern>
    <radialGradient id="mlight" cx="50%" cy="35%" r="70%"><stop offset="0" stop-color="${P.light}" stop-opacity=".22"/><stop offset=".6" stop-color="${P.light}" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".55"/></radialGradient></defs>
    <rect y="${HORIZON}" width="${W}" height="${H - HORIZON}" fill="${checker ? 'url(#mcheck)' : 'url(#mfloor)'}"/>${planks}${rug}${water}
    <rect y="${HORIZON}" width="${W}" height="30" fill="#000" opacity=".3"/>
    <rect width="${W}" height="${H}" fill="url(#mlight)"/></svg>`;
}

// ---------- exteriores ----------
const SKY = {
  garden: ['#0b1026', '#3a3f66'], stable: ['#0d1224', '#3b3550'], alley: ['#0a0c14', '#2a2a3a'], deck: ['#0b1426', '#34506a'], bridge: ['#0b1426', '#34506a'],
  forest: ['#0e1630', '#6a7da0'], terrace: ['#0e1630', '#6a7da0'], engine: ['#0b1020', '#4a4a6a'], platform: ['#0e1630', '#6a7da0'],
};
function exteriorBack(kind, seed) {
  const R = rnd(seed), [a, b] = SKY[kind] || SKY.garden;
  let s = `<defs>${g('msky', a, b)}</defs><rect width="${W}" height="${H}" fill="url(#msky)"/>`;
  s += Array.from({ length: 60 }, () => `<circle cx="${R() * W}" cy="${R() * 380}" r="${R() * 2.2 + 0.4}" fill="#fff" opacity="${0.3 + R() * 0.6}"/>`).join('');
  s += `<circle cx="${300 + R() * 1000}" cy="130" r="58" fill="#f8f1d4"/><circle cx="${300 + R() * 1000}" cy="130" r="150" fill="#f8f1d4" opacity=".06"/>`;
  s += Array.from({ length: 4 }, (_, i) => `<g class="mcloud c${i}" opacity="${0.35 + i * 0.1}"><ellipse cx="${200 + i * 380}" cy="${110 + (i % 2) * 70}" rx="190" ry="34" fill="#3a3f55"/><ellipse cx="${260 + i * 380}" cy="${90 + (i % 2) * 70}" rx="110" ry="40" fill="#454a62"/></g>`).join('');
  const snowy = ['forest', 'terrace', 'platform', 'engine'].includes(kind);
  // horizonte lejano
  if (snowy) s += `<path d="M0 520 L180 300 L320 440 L520 220 L760 470 L940 280 L1180 480 L1380 260 L1600 430 V${H} H0z" fill="#3a4a6a"/><path d="M520 220 l-60 70 h120z M940 280 l-50 60 h100z M1380 260 l-60 70 h120z" fill="#e8f0ff"/>`;
  else if (kind === 'deck' || kind === 'bridge') s += `<path d="M0 540 q200 -40 400 -10 t400 -20 t400 10 t400 -20 V${H} H0z" fill="#1d2a3a"/>` + Array.from({ length: 12 }, (_, i) => `<rect x="${i * 140 + R() * 40}" y="${490 - R() * 40}" width="${30 + R() * 40}" height="60" fill="#121c28"/>`).join('');
  else if (kind === 'alley') s += Array.from({ length: 8 }, (_, i) => `<rect x="${i * 210 - 20}" y="${120 + R() * 160}" width="200" height="${H}" fill="#1a1820"/>` + Array.from({ length: 6 }, (_, j) => `<rect x="${i * 210 + 20 + (j % 2) * 90}" y="${200 + R() * 160 + Math.floor(j / 2) * 90}" width="40" height="50" fill="${R() < 0.35 ? '#ffd27a' : '#2a2a3a'}" opacity=".8"/>`).join('')).join('');
  else s += `<path d="M0 560 q120 -120 240 -40 q100 -140 260 -20 q160 -120 300 0 q140 -150 320 -10 q160 -110 480 -30 V${H} H0z" fill="#16241e"/>`;
  return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice">${s}</svg>`;
}
function exteriorMid(kind, seed) {
  const R = rnd(seed + 7);
  const snowy = ['forest', 'terrace', 'platform', 'engine'].includes(kind);
  const ground = snowy ? '#dfe8f5' : kind === 'alley' ? '#2a2830' : kind === 'deck' || kind === 'bridge' ? '#5a3f28' : '#24402e';
  let s = `<rect y="${HORIZON}" width="${W}" height="${H - HORIZON}" fill="${ground}"/>`;
  if (kind === 'garden') s += Array.from({ length: 7 }, (_, i) => `<rect x="${i * 240 - 40}" y="${HORIZON - 150}" width="200" height="160" rx="40" fill="#1f4a2a"/>`).join('') + `<ellipse cx="800" cy="${HORIZON + 120}" rx="160" ry="40" fill="#7a8aa0"/><ellipse cx="800" cy="${HORIZON + 112}" rx="130" ry="28" fill="#3a5a7a"/><rect x="785" y="${HORIZON - 10}" width="30" height="120" fill="#7a8aa0"/>`;
  if (kind === 'stable') s += `<path d="M180 ${HORIZON + 20} V300 L480 160 L780 300 V${HORIZON + 20}z" fill="#5a2a1a"/><rect x="380" y="380" width="200" height="${HORIZON - 360}" fill="#2a120a"/><path d="M380 380 l200 ${HORIZON - 360} M580 380 l-200 ${HORIZON - 360}" stroke="#7a4a2a" stroke-width="8"/>`;
  if (kind === 'alley') s += `<rect y="${HORIZON}" width="${W}" height="${H - HORIZON}" fill="#2e2c34"/>` + Array.from({ length: 20 }, (_, i) => `<rect x="${(i % 10) * 160 + (i > 9 ? 80 : 0)}" y="${HORIZON + 40 + (i > 9 ? 120 : 0)}" width="150" height="50" fill="#3a3842" opacity=".7"/>`).join('');
  if (kind === 'deck' || kind === 'bridge') s += Array.from({ length: 22 }, (_, i) => `<rect x="${i * 75}" y="${HORIZON - 90}" width="8" height="90" fill="#d8cbb0"/>`).join('') + `<rect y="${HORIZON - 96}" width="${W}" height="12" fill="#e8dcc0"/>` + Array.from({ length: 12 }, (_, i) => `<line x1="0" y1="${HORIZON + 30 + i * 30}" x2="${W}" y2="${HORIZON + 30 + i * 30}" stroke="#3a2818" stroke-width="3"/>`).join('');
  if (kind === 'forest' || kind === 'terrace') s += Array.from({ length: 9 }, (_, i) => { const x = i * 190 + R() * 60, h = 200 + R() * 160; return `<path d="M${x} ${HORIZON - h} l-80 ${h * 0.5} h40 l-70 ${h * 0.5} h220 l-70 -${h * 0.5} h40z" fill="#173a2a"/><path d="M${x} ${HORIZON - h} l-40 ${h * 0.25} h80z" fill="#fff" opacity=".85"/>`; }).join('');
  if (kind === 'platform' || kind === 'engine') s += `<rect x="0" y="${HORIZON + 80}" width="${W}" height="16" fill="#555"/><rect x="0" y="${HORIZON + 140}" width="${W}" height="16" fill="#555"/>` + Array.from({ length: 30 }, (_, i) => `<rect x="${i * 56}" y="${HORIZON + 70}" width="20" height="100" fill="#4a3a2a"/>`).join('') + (kind === 'engine' ? `<rect x="250" y="${HORIZON - 260}" width="760" height="260" rx="30" fill="#1d1d24"/><rect x="900" y="${HORIZON - 380}" width="80" height="140" fill="#1d1d24"/><circle cx="380" cy="${HORIZON + 10}" r="80" fill="#2a2a30" stroke="#8a5a2b" stroke-width="10"/><circle cx="640" cy="${HORIZON + 10}" r="80" fill="#2a2a30" stroke="#8a5a2b" stroke-width="10"/><rect x="1010" y="${HORIZON - 200}" width="200" height="200" fill="#2a2a30"/><circle cx="1050" cy="${HORIZON - 140}" r="30" fill="#ff8a3d" class="mflick"/>` : `<rect x="200" y="${HORIZON - 300}" width="1200" height="300" rx="20" fill="#3a1a14"/>` + Array.from({ length: 5 }, (_, i) => `<rect x="${260 + i * 230}" y="${HORIZON - 260}" width="150" height="110" fill="#ffd27a" opacity=".55"/>`).join(''));
  if (snowy) s += Array.from({ length: 50 }, () => `<circle cx="${R() * W}" cy="${R() * H}" r="${1.5 + R() * 3}" fill="#fff" opacity=".8" class="msnow"/>`).join('');
  if (!snowy) s += [[300, 760], [980, 820], [1320, 720]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="120" ry="18" fill="#9ab" opacity=".25"/><ellipse cx="${x}" cy="${y}" rx="60" ry="6" fill="#ffe7a0" opacity=".25" class="mflick"/>`).join('');
  s += Array.from({ length: 40 }, () => { const x = R() * W, y = HORIZON + 20 + R() * (H - HORIZON - 30); return snowy ? `<ellipse cx="${x}" cy="${y}" rx="${10 + R() * 20}" ry="4" fill="#fff" opacity=".6"/>` : `<path d="M${x} ${y} l-6 -18 M${x} ${y} l2 -22 M${x} ${y} l8 -16" stroke="${kind === 'alley' || kind === 'deck' || kind === 'bridge' ? '#555' : '#2f5a3a'}" stroke-width="3" opacity=".7"/>`; }).join('');
  // farolas con luz
  s += [140, 1460].map((x) => `<rect x="${x - 5}" y="${HORIZON - 280}" width="10" height="${300}" fill="#1a1a1a"/><rect x="${x - 22}" y="${HORIZON - 310}" width="44" height="40" rx="6" fill="#ffe7a0" class="mflick"/><circle cx="${x}" cy="${HORIZON - 290}" r="120" fill="#ffd27a" opacity=".13" class="mflick"/>`).join('');
  s += `<rect width="${W}" height="${H}" fill="url(#mvig)"/>`;
  return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice"><defs><radialGradient id="mvig" cx="50%" cy="45%" r="75%"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".6"/></radialGradient></defs>${s}</svg>`;
}

function frontSVG(place) {
  const k = place.k, out = place.out, R = rnd(hash(place.id) + 99);
  const dark = '#080504';
  let s = '';
  if (out) {
    const snowy = ['forest', 'terrace', 'platform', 'engine'].includes(k);
    // ramas colgando y matorrales en los bordes
    s += `<path d="M-20 0 q160 40 260 140 q-40 -10 -80 10 q30 20 20 60 q-60 -50 -120 -40 q10 40 -10 80 q-30 -60 -90 -70z" fill="${dark}"/>`;
    s += `<path d="M${W + 20} 0 q-200 50 -300 120 q50 0 70 30 q-60 0 -90 40 q60 10 70 60 q-80 -30 -140 -10 q50 -80 -10 -120z" fill="${dark}"/>`;
    s += Array.from({ length: 7 }, (_, i) => { const x = i < 3 ? i * 70 : W - (i - 3) * 70; return `<ellipse cx="${x}" cy="${H - 10}" rx="${90 + R() * 60}" ry="${70 + R() * 50}" fill="${dark}"/>`; }).join('');
    if (snowy) s += Array.from({ length: 6 }, (_, i) => `<ellipse cx="${i < 3 ? i * 70 : W - (i - 3) * 70}" cy="${H - 70 - R() * 30}" rx="${60 + R() * 30}" ry="14" fill="#e8f0ff" opacity=".8"/>`).join('');
    if (['deck', 'bridge'].includes(k)) s += `<rect x="0" y="${H - 60}" width="${W}" height="60" fill="${dark}"/><rect x="0" y="${H - 70}" width="${W}" height="12" fill="#3a2a1a"/>`;
  } else {
    // cortinajes, un sillón y una planta en primer plano, desenfocados
    s += `<path d="M-10 0 h120 q-30 ${H / 2} 30 ${H} h-150z" fill="#3a0d12"/><path d="M110 0 q-30 ${H / 2} 30 ${H}" stroke="#000" stroke-width="10" opacity=".4" fill="none"/>`;
    s += `<path d="M${W + 10} 0 h-120 q30 ${H / 2} -30 ${H} h150z" fill="#3a0d12"/>`;
    s += `<path d="M${W - 360} ${H} v-150 q0 -40 40 -40 h160 q40 0 40 40 v150z" fill="${dark}"/><rect x="${W - 380}" y="${H - 120}" width="40" height="120" rx="14" fill="${dark}"/><rect x="${W - 140}" y="${H - 120}" width="40" height="120" rx="14" fill="${dark}"/>`;
    s += `<path d="M260 ${H} l20 -90 h60 l20 90z" fill="${dark}"/>` + Array.from({ length: 7 }, (_, i) => `<path d="M310 ${H - 90} q${(i - 3) * 40} -${80 + R() * 60} ${(i - 3) * 70} -${40 + R() * 40}" stroke="${dark}" stroke-width="16" fill="none" stroke-linecap="round"/>`).join('');
  }
  return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice"><g filter="url(#mblur)">${s}</g><defs><filter id="mblur"><feGaussianBlur stdDeviation="3"/></filter></defs></svg>`;
}

const CACHE = {};
export function sceneLayers(place) {
  const key = place.id + place.k;
  if (CACHE[key]) return CACHE[key];
  const seed = hash(place.id);
  const res = place.out ? { back: exteriorBack(place.k, seed), mid: exteriorMid(place.k, seed) } : { back: interiorBack(place.k, seed), mid: interiorMid(place.k) };
  res.front = frontSVG(place);
  return (CACHE[key] = res);
}

// figura de un personaje: cuerpo con abrigo de su color y cara
export function personSVG(p) {
  const c = p.coat || '#444';
  const skirt = p.s === 'f';
  return `<svg viewBox="0 0 100 220" class="mfig"><ellipse cx="50" cy="214" rx="34" ry="6" fill="#000" opacity=".35"/>
    ${skirt ? `<path d="M30 92 L12 205 H88 L70 92z" fill="${c}"/><path d="M30 92 L12 205 H88 L70 92z" fill="#000" opacity=".15" transform="translate(4 0)"/>` : `<rect x="34" y="150" width="13" height="58" fill="#1a1a1a"/><rect x="53" y="150" width="13" height="58" fill="#1a1a1a"/><path d="M28 92 L24 165 H76 L72 92z" fill="${c}"/>`}
    <path d="M28 92 Q50 78 72 92 L76 130 H24z" fill="${c}"/><path d="M50 86 L44 120 L50 128 L56 120z" fill="#f1e6d0"/>
    <rect x="16" y="94" width="12" height="62" rx="6" fill="${c}"/><rect x="72" y="94" width="12" height="62" rx="6" fill="${c}"/></svg>`;
}
