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
  gallery: { wall: '#3a3633', wall2: '#4a4541', floor: '#d8d2c4', floor2: '#8f877a', trim: '#c9a54a', light: '#fff4d6' },
  vault: { wall: '#2e3236', wall2: '#3c4146', floor: '#26292c', floor2: '#33373b', trim: '#9aa3ab', light: '#e6f0ff' },
  tent: { wall: '#7a1d22', wall2: '#9a2a2e', floor: '#8a6a3a', floor2: '#a07c46', trim: '#e8c45a', light: '#fff0b8' },
  tomb: { wall: '#6b5434', wall2: '#806640', floor: '#5a4528', floor2: '#6b5230', trim: '#d4a94a', light: '#ffb85c' },
  temple: { wall: '#3c4a38', wall2: '#4a5a44', floor: '#3a3a2c', floor2: '#47473a', trim: '#7a8a5a', light: '#ffc46b' },
  cabin: { wall: '#5a3a22', wall2: '#6b4528', floor: '#3a2616', floor2: '#4a301c', trim: '#a07040', light: '#ffb45a' },
  classroom: { wall: '#4a5040', wall2: '#5a6250', floor: '#4a3220', floor2: '#5a3e28', trim: '#8a6a3b', light: '#ffe2a0' },
  chapel: { wall: '#3a3440', wall2: '#4a4252', floor: '#5a5048', floor2: '#6a6058', trim: '#c9a54a', light: '#ffd890' },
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
    case 'gallery': s += [120, 480, 860, 1240].map((x, i) => `<rect x="${x}" y="150" width="${i % 2 ? 220 : 260}" height="${i % 2 ? 280 : 200}" fill="${P.trim}" rx="4"/><rect x="${x + 14}" y="164" width="${(i % 2 ? 220 : 260) - 28}" height="${(i % 2 ? 280 : 200) - 28}" fill="${['#3a4a6a', '#6a4a2a', '#2a5a4a', '#5a2a3a'][i]}"/><circle cx="${x + 80}" cy="${220 + i * 6}" r="${30 + R() * 20}" fill="#e8d8a0" opacity=".5"/><path d="M${x + 14} ${(i % 2 ? 420 : 340)} q60 -70 120 -20 t110 -10 v${i % 2 ? 2 : 10} h-230z" fill="#000" opacity=".3"/><path d="M${x + 60} 0 L${x - 30} ${HORIZON} H${x + 300} L${x + 200} 0z" fill="#fff6d0" opacity=".06"/><rect x="${x + 70}" y="130" width="120" height="8" fill="#222"/>`).join(''); break;
    case 'vault': s += `<circle cx="800" cy="300" r="230" fill="#596068"/><circle cx="800" cy="300" r="200" fill="#6e7680"/><circle cx="800" cy="300" r="70" fill="#4a5058"/>` + Array.from({ length: 8 }, (_, i) => `<line x1="800" y1="300" x2="${800 + Math.cos(i * Math.PI / 4) * 170}" y2="${300 + Math.sin(i * Math.PI / 4) * 170}" stroke="#3a3f45" stroke-width="14"/>`).join('') + Array.from({ length: 24 }, (_, i) => `<circle cx="${800 + Math.cos(i * Math.PI / 12) * 215}" cy="${300 + Math.sin(i * Math.PI / 12) * 215}" r="7" fill="#9aa3ab"/>`).join('') + [80, 1180].map((x) => Array.from({ length: 5 }, (_, r) => Array.from({ length: 4 }, (_, c) => `<rect x="${x + c * 85}" y="${110 + r * 80}" width="78" height="72" fill="#8a9098" stroke="#4a5058" stroke-width="4"/><circle cx="${x + c * 85 + 39}" cy="${146 + r * 80}" r="6" fill="#3a3f45"/>`).join('')).join('')).join(''); break;
    case 'tent': s += Array.from({ length: 16 }, (_, i) => `<path d="M800 -40 L${i * 110 - 40} ${HORIZON} h55z" fill="#f4ead8" opacity=".9"/>`).join('') + `<rect x="780" y="0" width="40" height="${HORIZON}" fill="#5a3a1a"/>` + Array.from({ length: 30 }, (_, i) => `<circle cx="${i * 55 + 20}" cy="${80 + Math.sin(i / 2) * 20}" r="7" fill="${['#ffd34d', '#ff6b6b', '#6bd4ff'][i % 3]}" class="mflick"/>`).join('') + `<path d="M0 ${HORIZON - 120} q800 -60 1600 0 V${HORIZON} H0z" fill="#3a1a10" opacity=".8"/>` + Array.from({ length: 9 }, (_, i) => `<rect x="${i * 180 + 20}" y="${HORIZON - 110 + (i % 2) * 20}" width="140" height="18" fill="#6a4a2a"/>`).join(''); break;
    case 'tomb': s += Array.from({ length: 5 }, (_, r) => Array.from({ length: 22 }, (_, c) => { const x = c * 72 + 20, y = 90 + r * 80, k = Math.floor(R() * 5); return k === 0 ? `<circle cx="${x + 18}" cy="${y + 20}" r="12" fill="none" stroke="#3a2a14" stroke-width="4" opacity=".7"/>` : k === 1 ? `<path d="M${x} ${y + 36} q18 -40 36 0" stroke="#3a2a14" stroke-width="4" fill="none" opacity=".7"/>` : k === 2 ? `<path d="M${x + 6} ${y} v40 M${x + 6} ${y + 10} h24" stroke="#3a2a14" stroke-width="4" opacity=".7"/>` : k === 3 ? `<path d="M${x} ${y + 30} l18 -28 l18 28z" fill="#3a2a14" opacity=".55"/>` : `<ellipse cx="${x + 18}" cy="${y + 22}" rx="18" ry="9" fill="none" stroke="#3a2a14" stroke-width="4" opacity=".7"/><circle cx="${x + 18}" cy="${y + 22}" r="5" fill="#3a2a14" opacity=".7"/>`; }).join('')).join('') + `<rect y="70" width="${W}" height="12" fill="#2a6a8a" opacity=".7"/><rect y="500" width="${W}" height="12" fill="#2a6a8a" opacity=".7"/><path d="M640 ${HORIZON} V230 q160 -120 320 0 V${HORIZON}z" fill="#120a04"/>` + [200, 1400].map((x) => `<rect x="${x - 8}" y="230" width="16" height="70" fill="#4a3018"/><path d="M${x} 190 q16 22 0 44 q-16 -22 0 -44z" fill="#ff9d2a" class="mflick"/><circle cx="${x}" cy="220" r="110" fill="#ff9d2a" opacity=".15" class="mflick"/>`).join(''); break;
    case 'temple': s += Array.from({ length: 6 }, (_, r) => Array.from({ length: 9 }, (_, c) => `<rect x="${c * 190 - (r % 2) * 95}" y="${r * 92}" width="186" height="88" fill="#000" opacity="${0.08 + R() * 0.14}"/>`).join('')).join('') + `<path d="M620 ${HORIZON} V260 h360 V${HORIZON}z" fill="#0c0e08"/><rect x="590" y="220" width="420" height="50" fill="#5a6a48"/><circle cx="800" cy="150" r="70" fill="#5a6a48"/><circle cx="775" cy="140" r="12" fill="#1a1a10"/><circle cx="825" cy="140" r="12" fill="#1a1a10"/><rect x="770" y="175" width="60" height="14" fill="#1a1a10"/>` + Array.from({ length: 14 }, (_, i) => `<path d="M${i * 120 + R() * 60} 0 q${(R() - 0.5) * 80} ${150 + R() * 100} ${(R() - 0.5) * 40} ${250 + R() * 200}" stroke="#2a5a2a" stroke-width="${6 + R() * 6}" fill="none"/>`).join('') + [240, 1360].map((x) => `<rect x="${x - 8}" y="240" width="16" height="70" fill="#3a2a14"/><path d="M${x} 200 q16 22 0 44 q-16 -22 0 -44z" fill="#ffa62a" class="mflick"/><circle cx="${x}" cy="230" r="110" fill="#ffa62a" opacity=".15" class="mflick"/>`).join(''); break;
    case 'cabin': s += Array.from({ length: 12 }, (_, i) => `<rect x="0" y="${i * 46}" width="${W}" height="42" rx="20" fill="#000" opacity="${0.12 + (i % 2) * 0.08}"/>`).join('') + windowSVG(260, 150, 200, 180, P) + fireplace(1100, P) + `<rect x="600" y="120" width="300" height="200" fill="#d8c8a0" opacity=".8"/><path d="M620 140 h260 v160 h-260z" fill="none" stroke="#6a4a2a" stroke-width="4"/><path d="M640 280 q60 -90 120 -40 t100 -60" stroke="#3a5a8a" stroke-width="5" fill="none"/>`; break;
    case 'classroom': s += `<rect x="420" y="140" width="760" height="300" fill="#1f3a2a" stroke="#6a4a2a" stroke-width="18"/><text x="470" y="220" fill="#e8e8d8" font-size="44" font-family="serif" opacity=".8">Rosa, rosae, rosam…</text><text x="470" y="300" fill="#e8e8d8" font-size="40" font-family="serif" opacity=".6">7 × 8 = 56</text><rect x="440" y="440" width="720" height="14" fill="#6a4a2a"/>` + win(140, 180, 240) + win(1290, 180, 240) + `<circle cx="800" cy="90" r="34" fill="#f8f1e0" stroke="${P.trim}" stroke-width="6"/><path d="M800 90 V68 M800 90 L816 98" stroke="#222" stroke-width="4"/>`; break;
    case 'chapel': s += [260, 800, 1340].map((x, i) => `<path d="M${x - 90} ${i === 1 ? 470 : 430} V${i === 1 ? 170 : 210} q90 -110 180 0 V${i === 1 ? 470 : 430}z" fill="${P.trim}"/><path d="M${x - 76} ${i === 1 ? 460 : 420} V${i === 1 ? 175 : 215} q76 -92 152 0 V${i === 1 ? 460 : 420}z" fill="#2a3a6a"/>` + Array.from({ length: 6 }, (_, j) => `<rect x="${x - 70 + (j % 3) * 48}" y="${(i === 1 ? 190 : 230) + Math.floor(j / 3) * 120}" width="44" height="110" fill="${['#b8322f', '#2a6a8a', '#d4a94a', '#3a8a4a', '#7a3a8a', '#d4a94a'][j]}" opacity=".75"/>`).join('') + `<path d="M${x - 40} ${HORIZON} L${x - 76} ${i === 1 ? 460 : 420} H${x + 76} L${x + 40} ${HORIZON}z" fill="#ffe8a0" opacity=".06"/>`).join('') + `<path d="M790 100 h20 v30 h24 v18 h-24 v50 h-20 v-50 h-24 v-18 h24z" fill="${P.trim}"/>`; break;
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
  const checker = ['ballroom', 'foyer', 'gallery', 'chapel'].includes(kind);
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
  harbor: ['#0a1428', '#2e4a6a'], lighthouse: ['#070b18', '#28344e'], desert: ['#120c2a', '#7a4a5a'], jungle: ['#06140e', '#1e3a2a'],
  ice: ['#04101e', '#1a4a5a'], fair: ['#120a26', '#3a2a5a'], rooftop: ['#0a0c18', '#3a3a5a'], graveyard: ['#0a0e14', '#2a3440'],
};
const SNOWY = ['forest', 'terrace', 'platform', 'engine', 'ice'];
function exteriorBack(kind, seed) {
  const R = rnd(seed), [a, b] = SKY[kind] || SKY.garden;
  let s = `<defs>${g('msky', a, b)}</defs><rect width="${W}" height="${H}" fill="url(#msky)"/>`;
  s += Array.from({ length: 60 }, () => `<circle cx="${R() * W}" cy="${R() * 380}" r="${R() * 2.2 + 0.4}" fill="#fff" opacity="${0.3 + R() * 0.6}"/>`).join('');
  s += `<circle cx="${300 + R() * 1000}" cy="130" r="58" fill="#f8f1d4"/><circle cx="${300 + R() * 1000}" cy="130" r="150" fill="#f8f1d4" opacity=".06"/>`;
  s += Array.from({ length: 4 }, (_, i) => `<g class="mcloud c${i}" opacity="${0.35 + i * 0.1}"><ellipse cx="${200 + i * 380}" cy="${110 + (i % 2) * 70}" rx="190" ry="34" fill="#3a3f55"/><ellipse cx="${260 + i * 380}" cy="${90 + (i % 2) * 70}" rx="110" ry="40" fill="#454a62"/></g>`).join('');
  const snowy = SNOWY.includes(kind);
  // horizonte lejano
  if (snowy) s += `<path d="M0 520 L180 300 L320 440 L520 220 L760 470 L940 280 L1180 480 L1380 260 L1600 430 V${H} H0z" fill="#3a4a6a"/><path d="M520 220 l-60 70 h120z M940 280 l-50 60 h100z M1380 260 l-60 70 h120z" fill="#e8f0ff"/>`;
  else if (kind === 'deck' || kind === 'bridge') s += `<path d="M0 540 q200 -40 400 -10 t400 -20 t400 10 t400 -20 V${H} H0z" fill="#1d2a3a"/>` + Array.from({ length: 12 }, (_, i) => `<rect x="${i * 140 + R() * 40}" y="${490 - R() * 40}" width="${30 + R() * 40}" height="60" fill="#121c28"/>`).join('');
  else if (kind === 'alley') s += Array.from({ length: 8 }, (_, i) => `<rect x="${i * 210 - 20}" y="${120 + R() * 160}" width="200" height="${H}" fill="#1a1820"/>` + Array.from({ length: 6 }, (_, j) => `<rect x="${i * 210 + 20 + (j % 2) * 90}" y="${200 + R() * 160 + Math.floor(j / 2) * 90}" width="40" height="50" fill="${R() < 0.35 ? '#ffd27a' : '#2a2a3a'}" opacity=".8"/>`).join('')).join('');
  else if (kind === 'harbor' || kind === 'lighthouse') s += `<rect y="${kind === 'harbor' ? 470 : 520}" width="${W}" height="${H}" fill="#0e2036"/>` + Array.from({ length: 14 }, (_, i) => `<path d="M${R() * W} ${(kind === 'harbor' ? 490 : 540) + R() * 60} q30 -8 60 0" stroke="#5a7a9a" stroke-width="3" fill="none" opacity=".5" class="mwave"/>`).join('') + `<path d="M0 ${kind === 'harbor' ? 520 : 560} H${W}" stroke="#f8f1d4" stroke-width="3" opacity=".25"/>` + (kind === 'lighthouse' ? `<path d="M900 560 L960 160 H1080 L1140 560z" fill="#e8e0d0"/><path d="M915 460 H1125 M930 360 H1110 M945 260 H1095" stroke="#b8322f" stroke-width="40"/><rect x="950" y="100" width="140" height="70" fill="#fff3b0" class="mflick"/><path d="M1020 90 l-60 -40 h120z" fill="#2a2a2a"/><path d="M1020 135 L-200 30 V260z" fill="#fff6c0" opacity=".14" class="mbeam"/><path d="M0 600 q300 -160 700 -80 q300 60 500 0 q200 -50 400 20 V${H} H0z" fill="#1a1c20"/>` : Array.from({ length: 4 }, (_, i) => `<g opacity=".85"><path d="M${120 + i * 380} 500 h220 l-30 40 h-160z" fill="#2a1a10"/><line x1="${230 + i * 380}" y1="500" x2="${230 + i * 380}" y2="${300 + (i % 2) * 40}" stroke="#2a1a10" stroke-width="8"/><path d="M${236 + i * 380} ${310 + (i % 2) * 40} l90 150 h-90z" fill="#d8cbb0" opacity=".6"/></g>`).join(''));
  else if (kind === 'desert') s += `<path d="M0 540 q300 -90 600 -20 t600 -30 t400 10 V${H} H0z" fill="#6a4a2a"/><path d="M200 520 L420 260 L640 520z" fill="#8a6a3a"/><path d="M420 260 L640 520 H520z" fill="#5a3a1a"/><path d="M820 520 L960 360 L1100 520z" fill="#8a6a3a"/><path d="M960 360 L1100 520 H1020z" fill="#5a3a1a"/>` + [1300, 1380, 1460].map((x, i) => `<path d="M${x} 540 q${-10 + i * 10} -100 0 -160" stroke="#2a2a1a" stroke-width="10" fill="none"/><path d="M${x} 380 q-50 -10 -80 20 M${x} 380 q50 -10 80 20 M${x} 380 q-30 -40 -60 -40 M${x} 380 q30 -40 60 -40" stroke="#1a3a1a" stroke-width="14" fill="none" stroke-linecap="round"/>`).join('');
  else if (kind === 'jungle') s += Array.from({ length: 14 }, (_, i) => { const x = i * 120 + R() * 60, h = 300 + R() * 200; return `<rect x="${x}" y="${H - h - 200}" width="${16 + R() * 14}" height="${h + 200}" fill="#10241a"/><ellipse cx="${x + 10}" cy="${H - h - 200}" rx="${120 + R() * 60}" ry="${60 + R() * 30}" fill="${['#143a22', '#1a4a2a', '#0e2e1a'][i % 3]}"/>`; }).join('') + Array.from({ length: 10 }, (_, i) => `<path d="M${i * 170 + R() * 40} 0 q${(R() - 0.5) * 60} 200 ${(R() - 0.5) * 30} ${300 + R() * 160}" stroke="#1e4a22" stroke-width="7" fill="none"/>`).join('') + Array.from({ length: 30 }, () => `<circle cx="${R() * W}" cy="${200 + R() * 400}" r="3" fill="#d8ff8a" opacity=".8" class="mflick"/>`).join('');
  else if (kind === 'ice') s += Array.from({ length: 3 }, (_, i) => `<path d="M0 ${120 + i * 60} q400 ${-60 + i * 30} 800 0 t800 -20" stroke="${['#4affb0', '#4ad8ff', '#a06aff'][i]}" stroke-width="${50 - i * 10}" fill="none" opacity=".18" class="maurora"/>`).join('') + `<path d="M0 520 L200 380 L360 480 L600 300 L820 470 L1040 350 L1260 480 L1460 330 L1600 420 V${H} H0z" fill="#9ab8d0"/><path d="M600 300 l-90 90 h180z M1040 350 l-70 70 h140z M1460 330 l-80 80 h160z" fill="#f0f8ff"/>`;
  else if (kind === 'fair') s += `<g class="mspin" style="transform-origin:1100px 300px"><circle cx="1100" cy="300" r="230" fill="none" stroke="#c9c0e0" stroke-width="8"/>` + Array.from({ length: 12 }, (_, i) => `<line x1="1100" y1="300" x2="${1100 + Math.cos(i * Math.PI / 6) * 230}" y2="${300 + Math.sin(i * Math.PI / 6) * 230}" stroke="#c9c0e0" stroke-width="4"/><circle cx="${1100 + Math.cos(i * Math.PI / 6) * 230}" cy="${300 + Math.sin(i * Math.PI / 6) * 230}" r="9" fill="${['#ffd34d', '#ff6b9b', '#6bd4ff'][i % 3]}" class="mflick"/>`).join('') + `</g><path d="M1100 300 L1010 ${HORIZON} M1100 300 L1190 ${HORIZON}" stroke="#a098c0" stroke-width="12"/>` + Array.from({ length: 4 }, (_, i) => `<path d="M${80 + i * 210} ${HORIZON} V380 l90 -70 l90 70 V${HORIZON}z" fill="${['#8a2a3a', '#2a5a8a', '#8a6a2a', '#3a7a4a'][i]}"/><path d="M${80 + i * 210} 380 h180" stroke="#fff" stroke-width="10" stroke-dasharray="20 20"/>`).join('') + `<path d="M0 200 q400 80 800 0 t800 0" stroke="#333" stroke-width="2" fill="none"/>` + Array.from({ length: 26 }, (_, i) => `<circle cx="${i * 62}" cy="${200 + Math.sin((i / 26) * Math.PI * 2) * -40 + 30}" r="6" fill="${['#ffd34d', '#ff6b9b', '#6bd4ff', '#9bff6b'][i % 4]}" class="mflick"/>`).join('');
  else if (kind === 'rooftop') s += Array.from({ length: 10 }, (_, i) => `<rect x="${i * 170 - 20}" y="${260 + R() * 180}" width="160" height="${H}" fill="#14141e"/>` + Array.from({ length: 4 }, (_, j) => `<rect x="${i * 170 + 10 + (j % 2) * 70}" y="${300 + R() * 200}" width="30" height="40" fill="${R() < 0.4 ? '#ffd27a' : '#22222e'}"/>`).join('') + `<rect x="${i * 170 + 40}" y="${200 + R() * 160}" width="24" height="80" fill="#1a1a24"/>`).join('');
  else if (kind === 'graveyard') s += `<path d="M0 560 q300 -120 700 -60 t900 -20 V${H} H0z" fill="#141c18"/><path d="M1150 520 V330 l40 -60 l40 60 V520z M1110 520 h160 v-120 h-160z" fill="#0e1210"/>` + Array.from({ length: 6 }, (_, i) => `<path d="M${120 + i * 160} 460 q-40 -80 0 -160 M${120 + i * 160} 380 q30 -40 70 -40" stroke="#0e1210" stroke-width="10" fill="none"/>`).join('');
  else s += `<path d="M0 560 q120 -120 240 -40 q100 -140 260 -20 q160 -120 300 0 q140 -150 320 -10 q160 -110 480 -30 V${H} H0z" fill="#16241e"/>`;
  return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice">${s}</svg>`;
}
function exteriorMid(kind, seed) {
  const R = rnd(seed + 7);
  const snowy = SNOWY.includes(kind);
  const ground = snowy ? '#dfe8f5' : kind === 'alley' || kind === 'rooftop' ? '#2a2830' : ['deck', 'bridge', 'harbor'].includes(kind) ? '#5a3f28' : kind === 'desert' ? '#b08a52' : kind === 'lighthouse' ? '#2a2a24' : kind === 'jungle' ? '#1a2e18' : kind === 'fair' ? '#4a3a2a' : kind === 'graveyard' ? '#1e2a20' : '#24402e';
  let s = `<rect y="${HORIZON}" width="${W}" height="${H - HORIZON}" fill="${ground}"/>`;
  if (kind === 'garden') s += Array.from({ length: 7 }, (_, i) => `<rect x="${i * 240 - 40}" y="${HORIZON - 150}" width="200" height="160" rx="40" fill="#1f4a2a"/>`).join('') + `<ellipse cx="800" cy="${HORIZON + 120}" rx="160" ry="40" fill="#7a8aa0"/><ellipse cx="800" cy="${HORIZON + 112}" rx="130" ry="28" fill="#3a5a7a"/><rect x="785" y="${HORIZON - 10}" width="30" height="120" fill="#7a8aa0"/>`;
  if (kind === 'stable') s += `<path d="M180 ${HORIZON + 20} V300 L480 160 L780 300 V${HORIZON + 20}z" fill="#5a2a1a"/><rect x="380" y="380" width="200" height="${HORIZON - 360}" fill="#2a120a"/><path d="M380 380 l200 ${HORIZON - 360} M580 380 l-200 ${HORIZON - 360}" stroke="#7a4a2a" stroke-width="8"/>`;
  if (kind === 'alley') s += `<rect y="${HORIZON}" width="${W}" height="${H - HORIZON}" fill="#2e2c34"/>` + Array.from({ length: 20 }, (_, i) => `<rect x="${(i % 10) * 160 + (i > 9 ? 80 : 0)}" y="${HORIZON + 40 + (i > 9 ? 120 : 0)}" width="150" height="50" fill="#3a3842" opacity=".7"/>`).join('');
  if (kind === 'deck' || kind === 'bridge') s += Array.from({ length: 22 }, (_, i) => `<rect x="${i * 75}" y="${HORIZON - 90}" width="8" height="90" fill="#d8cbb0"/>`).join('') + `<rect y="${HORIZON - 96}" width="${W}" height="12" fill="#e8dcc0"/>` + Array.from({ length: 12 }, (_, i) => `<line x1="0" y1="${HORIZON + 30 + i * 30}" x2="${W}" y2="${HORIZON + 30 + i * 30}" stroke="#3a2818" stroke-width="3"/>`).join('');
  if (kind === 'forest' || kind === 'terrace') s += Array.from({ length: 9 }, (_, i) => { const x = i * 190 + R() * 60, h = 200 + R() * 160; return `<path d="M${x} ${HORIZON - h} l-80 ${h * 0.5} h40 l-70 ${h * 0.5} h220 l-70 -${h * 0.5} h40z" fill="#173a2a"/><path d="M${x} ${HORIZON - h} l-40 ${h * 0.25} h80z" fill="#fff" opacity=".85"/>`; }).join('');
  if (kind === 'platform' || kind === 'engine') s += `<rect x="0" y="${HORIZON + 80}" width="${W}" height="16" fill="#555"/><rect x="0" y="${HORIZON + 140}" width="${W}" height="16" fill="#555"/>` + Array.from({ length: 30 }, (_, i) => `<rect x="${i * 56}" y="${HORIZON + 70}" width="20" height="100" fill="#4a3a2a"/>`).join('') + (kind === 'engine' ? `<rect x="250" y="${HORIZON - 260}" width="760" height="260" rx="30" fill="#1d1d24"/><rect x="900" y="${HORIZON - 380}" width="80" height="140" fill="#1d1d24"/><circle cx="380" cy="${HORIZON + 10}" r="80" fill="#2a2a30" stroke="#8a5a2b" stroke-width="10"/><circle cx="640" cy="${HORIZON + 10}" r="80" fill="#2a2a30" stroke="#8a5a2b" stroke-width="10"/><rect x="1010" y="${HORIZON - 200}" width="200" height="200" fill="#2a2a30"/><circle cx="1050" cy="${HORIZON - 140}" r="30" fill="#ff8a3d" class="mflick"/>` : `<rect x="200" y="${HORIZON - 300}" width="1200" height="300" rx="20" fill="#3a1a14"/>` + Array.from({ length: 5 }, (_, i) => `<rect x="${260 + i * 230}" y="${HORIZON - 260}" width="150" height="110" fill="#ffd27a" opacity=".55"/>`).join(''));
  if (kind === 'harbor') s += Array.from({ length: 12 }, (_, i) => `<line x1="0" y1="${HORIZON + 30 + i * 30}" x2="${W}" y2="${HORIZON + 30 + i * 30}" stroke="#3a2818" stroke-width="3"/>`).join('') + [200, 600, 1000, 1400].map((x) => `<rect x="${x - 14}" y="${HORIZON - 60}" width="28" height="80" fill="#3a2818"/><ellipse cx="${x}" cy="${HORIZON - 60}" rx="16" ry="6" fill="#5a3f28"/>`).join('') + `<path d="M300 ${HORIZON - 40} q120 -30 240 0" stroke="#d8cbb0" stroke-width="5" fill="none"/>`;
  if (kind === 'lighthouse') s += Array.from({ length: 10 }, () => { const x = R() * W, y = HORIZON + R() * 280; return `<path d="M${x} ${y} l${40 + R() * 60} -${20 + R() * 40} l${40 + R() * 60} ${20 + R() * 40}z" fill="#3a3a32"/>`; }).join('');
  if (kind === 'desert') s += Array.from({ length: 6 }, (_, i) => `<path d="M${i * 300 - 100} ${HORIZON + 60 + (i % 2) * 120} q150 -50 300 0" stroke="#8a6a3a" stroke-width="6" fill="none" opacity=".6"/>`).join('') + `<path d="M180 ${HORIZON + 20} l120 -170 l120 170z" fill="#e8dcc0"/><path d="M300 ${HORIZON - 150} l120 170 h-60z" fill="#c8b898"/><circle cx="1250" cy="${HORIZON + 70}" r="40" fill="#ff7b25" opacity=".25" class="mflick"/>`;
  if (kind === 'jungle') s += Array.from({ length: 16 }, () => { const x = R() * W, y = HORIZON + R() * 200; return `<path d="M${x} ${y} q-60 -80 -120 -60 M${x} ${y} q60 -90 130 -70 M${x} ${y} q0 -100 -10 -130" stroke="#1e5a22" stroke-width="16" fill="none" stroke-linecap="round"/>`; }).join('');
  if (kind === 'ice') s += Array.from({ length: 8 }, (_, i) => `<path d="M${i * 200 + R() * 80} ${HORIZON + 60 + R() * 200} l${30 + R() * 40} ${8} l${-20} ${10}" stroke="#7aa8c8" stroke-width="3" fill="none"/>`).join('');
  if (kind === 'fair') s += Array.from({ length: 30 }, () => `<rect x="${R() * W}" y="${HORIZON + R() * 300}" width="10" height="5" fill="${['#ffd34d', '#ff6b9b', '#6bd4ff'][Math.floor(R() * 3)]}" opacity=".7" transform="rotate(${R() * 90})"/>`).join('');
  if (kind === 'rooftop') s += `<rect y="${HORIZON}" width="${W}" height="${H - HORIZON}" fill="#3a2a26"/>` + Array.from({ length: 14 }, (_, i) => `<line x1="0" y1="${HORIZON + i * 26}" x2="${W}" y2="${HORIZON + i * 26}" stroke="#2a1c18" stroke-width="5"/>`).join('') + [300, 1250].map((x) => `<rect x="${x}" y="${HORIZON - 200}" width="110" height="240" fill="#5a2e22"/><rect x="${x - 10}" y="${HORIZON - 210}" width="130" height="20" fill="#3a1c14"/>`).join('');
  if (kind === 'graveyard') s += Array.from({ length: 9 }, () => { const x = R() * W, y = HORIZON + 20 + R() * 200, sc = 0.7 + (y - HORIZON) / 300; return R() < 0.5 ? `<path d="M${x} ${y} v${-70 * sc} q${30 * sc} ${-30 * sc} ${60 * sc} 0 v${70 * sc}z" fill="#6a7068"/>` : `<path d="M${x + 25 * sc} ${y} v${-90 * sc} M${x} ${y - 65 * sc} h${50 * sc}" stroke="#6a7068" stroke-width="${12 * sc}"/>`; }).join('');
  if (snowy) s += Array.from({ length: 50 }, () => `<circle cx="${R() * W}" cy="${R() * H}" r="${1.5 + R() * 3}" fill="#fff" opacity=".8" class="msnow"/>`).join('');
  if (!snowy && !['desert', 'jungle'].includes(kind)) s += [[300, 760], [980, 820], [1320, 720]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="120" ry="18" fill="#9ab" opacity=".25"/><ellipse cx="${x}" cy="${y}" rx="60" ry="6" fill="#ffe7a0" opacity=".25" class="mflick"/>`).join('');
  s += Array.from({ length: 40 }, () => { const x = R() * W, y = HORIZON + 20 + R() * (H - HORIZON - 30); return snowy ? `<ellipse cx="${x}" cy="${y}" rx="${10 + R() * 20}" ry="4" fill="#fff" opacity=".6"/>` : `<path d="M${x} ${y} l-6 -18 M${x} ${y} l2 -22 M${x} ${y} l8 -16" stroke="${kind === 'alley' || kind === 'deck' || kind === 'bridge' ? '#555' : '#2f5a3a'}" stroke-width="3" opacity=".7"/>`; }).join('');
  // farolas con luz
  if (!['desert', 'jungle', 'ice', 'lighthouse'].includes(kind)) s += [140, 1460].map((x) => `<rect x="${x - 5}" y="${HORIZON - 280}" width="10" height="${300}" fill="#1a1a1a"/><rect x="${x - 22}" y="${HORIZON - 310}" width="44" height="40" rx="6" fill="#ffe7a0" class="mflick"/><circle cx="${x}" cy="${HORIZON - 290}" r="120" fill="#ffd27a" opacity=".13" class="mflick"/>`).join('');
  s += `<rect width="${W}" height="${H}" fill="url(#mvig)"/>`;
  return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice"><defs><radialGradient id="mvig" cx="50%" cy="45%" r="75%"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".6"/></radialGradient></defs>${s}</svg>`;
}

function frontSVG(place) {
  const k = place.k, out = place.out, R = rnd(hash(place.id) + 99);
  const dark = '#080504';
  let s = '';
  if (out) {
    const snowy = SNOWY.includes(k);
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

// figura de un personaje, dibujada entera (cabeza, cara, sombrero y ropa en el mismo estilo).
// El pelo y las señas (venda, arañazo, pipa) solo se ven después de observarle: hasta entonces el sombrero lo tapa.
const SKIN = ['#f1c9a5', '#e0ac85', '#c98e64', '#a86f48', '#f5d5bc', '#8a5534'];
const HAIR = { rubio: '#e8c25a', moreno: '#3a2416', pelirrojo: '#c2522a', canoso: '#d8d4cc' };
const shade = (hex, f) => { const n = parseInt(hex.slice(1), 16); const c = (v) => Math.max(0, Math.min(255, Math.round(v * f))); return `#${((c(n >> 16) << 16) | (c((n >> 8) & 255) << 8) | c(n & 255)).toString(16).padStart(6, '0')}`; };
function hatKind(p) {
  const r = p.role || '';
  if (/vigilante|guardia|revisor|capit|comandante|piloto|policía|agente|farero|conserje|botones/.test(r)) return 'cap';
  if (/cocin/.test(r)) return 'chef';
  if (/enfermer|monja|doncella/.test(r)) return 'nurse';
  if (p.s !== 'f' && /mago|director de pista|lord|conde\b|barón|magnate|ilusionista|mayordomo|banquero/.test(r)) return 'top';
  if (/explor|arqueól|guía|geólog|capataz|cazador|botánic|mecenas de la exp/.test(r)) return 'helmet';
  if (/payaso/.test(r)) return 'clown';
  return p.s === 'f' ? 'bonnet' : 'bowler';
}
export function personSVG(p) {
  const c = p.coat || '#444', dk = shade(c, 0.6), lt = shade(c, 1.35);
  const h = hash(p.name || 'x');
  const skin = SKIN[h % SKIN.length], skinD = shade(skin, 0.8);
  const f = p.s === 'f';
  const o = p.obs || null;
  const hair = o && HAIR[o.pelo];
  const hat = hatKind(p);
  let s = '<ellipse cx="50" cy="214" rx="34" ry="6" fill="#000" opacity=".35"/>';
  // piernas o falda
  s += f
    ? `<path d="M31 104 L14 206 H86 L69 104z" fill="${c}"/><path d="M50 106 L48 206 H86 L69 104z" fill="#000" opacity=".14"/><path d="M14 206 H86" stroke="${dk}" stroke-width="5"/><ellipse cx="38" cy="208" rx="8" ry="4" fill="#1a1a1a"/><ellipse cx="62" cy="208" rx="8" ry="4" fill="#1a1a1a"/>`
    : `<rect x="35" y="150" width="13" height="56" fill="#22222a"/><rect x="52" y="150" width="13" height="56" fill="#1a1a22"/><ellipse cx="40" cy="207" rx="10" ry="5" fill="#111"/><ellipse cx="60" cy="207" rx="10" ry="5" fill="#111"/><path d="M29 104 L25 168 H75 L71 104z" fill="${c}"/><path d="M50 120 V168" stroke="${dk}" stroke-width="2"/>`;
  // torso con solapas y botones
  s += `<path d="M29 104 Q50 90 71 104 L74 140 H26z" fill="${c}"/><path d="M50 98 L42 132 L50 140 L58 132z" fill="${f ? lt : '#f1e6d0'}"/>`;
  if (!f) s += '<path d="M50 99 l-5 6 h10z" fill="#7a1a1a"/>';
  s += `<path d="M40 100 L50 128 L44 132z M60 100 L50 128 L56 132z" fill="${dk}" opacity=".7"/><circle cx="50" cy="146" r="2" fill="${dk}"/><circle cx="50" cy="156" r="2" fill="${dk}"/>`;
  // brazos y manos (con venda o arañazo si ya se ha observado)
  s += `<path d="M29 106 q-12 6 -13 26 l-1 26" stroke="${c}" stroke-width="12" fill="none" stroke-linecap="round"/><path d="M71 106 q12 6 13 26 l1 26" stroke="${c}" stroke-width="12" fill="none" stroke-linecap="round"/>`;
  s += `<circle cx="15" cy="162" r="6" fill="${skin}"/><circle cx="85" cy="162" r="6" fill="${skin}"/>`;
  if (o && o.marca === 'venda') s += '<rect x="78" y="152" width="14" height="6" rx="2" fill="#fff" stroke="#c33" stroke-width=".8"/>';
  if (o && o.marca === 'arañazo') s += '<path d="M81 159 l8 5 M80 163 l7 4" stroke="#c22" stroke-width="1.5"/>';
  // cuello y cabeza
  s += `<rect x="45" y="80" width="10" height="16" fill="${skinD}"/>`;
  if (hair && f) s += `<path d="M29 60 q-4 30 6 40 h30 q10 -10 6 -40z" fill="${hair}"/>`;
  s += `<ellipse cx="50" cy="62" rx="18" ry="21" fill="${skin}"/><ellipse cx="32" cy="64" rx="3.5" ry="5" fill="${skinD}"/><ellipse cx="68" cy="64" rx="3.5" ry="5" fill="${skinD}"/>`;
  if (hair) s += f ? `<path d="M32 58 q2 -18 18 -18 q16 0 18 18 q-8 -8 -18 -6 q-10 -2 -18 6z" fill="${hair}"/>` : `<path d="M32 60 q0 -16 18 -17 q18 1 18 17 l-3 -5 q-15 -6 -30 0z" fill="${hair}"/><rect x="31" y="58" width="4" height="10" fill="${hair}"/><rect x="65" y="58" width="4" height="10" fill="${hair}"/>`;
  // cara: cejas, ojos, nariz, boca
  s += `<path d="M39 56 q4 -3 8 0 M53 56 q4 -3 8 0" stroke="#3a2a20" stroke-width="1.6" fill="none"/><ellipse cx="43" cy="61" rx="2.2" ry="2.6" fill="#1a1a1a"/><ellipse cx="57" cy="61" rx="2.2" ry="2.6" fill="#1a1a1a"/><circle cx="43.8" cy="60.2" r=".8" fill="#fff"/><circle cx="57.8" cy="60.2" r=".8" fill="#fff"/>`;
  s += `<path d="M50 63 q-2 5 1 6" stroke="${skinD}" stroke-width="1.6" fill="none"/>`;
  s += f ? '<path d="M45 73 q5 3 10 0" stroke="#a33" stroke-width="2.2" fill="none" stroke-linecap="round"/><circle cx="40" cy="68" r="3" fill="#e88" opacity=".35"/><circle cx="60" cy="68" r="3" fill="#e88" opacity=".35"/>' : '<path d="M45 74 q5 2 10 0" stroke="#6a3a2a" stroke-width="2" fill="none" stroke-linecap="round"/>';
  if (!f && h % 3 === 0) s += `<path d="M42 70 q8 -4 16 0 q-8 3 -16 0z" fill="${hair || '#3a2a20'}"/>`; // bigote
  if (h % 4 === 1) s += '<circle cx="43" cy="61" r="5" fill="none" stroke="#c9a54a" stroke-width="1.3"/><circle cx="57" cy="61" r="5" fill="none" stroke="#c9a54a" stroke-width="1.3"/><path d="M48 61 h4" stroke="#c9a54a" stroke-width="1.3"/>'; // gafas
  if (o && o.tabaco === 'pipa') s += '<path d="M54 73 h10 v-5 h5 v8 q-2 3 -6 0 h-9z" fill="#5a3a1a"/>';
  if (o && (o.tabaco === 'cigarrillos' || o.tabaco === 'puros')) s += `<rect x="54" y="72" width="${o.tabaco === 'puros' ? 13 : 11}" height="${o.tabaco === 'puros' ? 3.5 : 2}" fill="${o.tabaco === 'puros' ? '#6a4a2a' : '#eee'}"/><circle cx="${o.tabaco === 'puros' ? 68 : 66}" cy="73" r="1.5" fill="#f63"/>`;
  // sombrero
  const hc = shade(c, 0.45);
  if (hat === 'bowler') s += `<ellipse cx="50" cy="47" rx="26" ry="5" fill="${hc}"/><path d="M33 47 q0 -20 17 -20 q17 0 17 20z" fill="${hc}"/><path d="M33 44 h34" stroke="#000" stroke-width="3" opacity=".4"/>`;
  if (hat === 'top') s += `<ellipse cx="50" cy="46" rx="26" ry="5" fill="#141414"/><rect x="35" y="14" width="30" height="32" fill="#1a1a1a"/><rect x="35" y="38" width="30" height="5" fill="#7a1a1a"/>`;
  if (hat === 'bonnet') s += `<path d="M28 64 q-4 -30 22 -32 q26 2 22 32 q-6 -18 -22 -20 q-16 2 -22 20z" fill="${lt}"/><path d="M30 60 q20 -14 40 0" stroke="${dk}" stroke-width="3" fill="none"/><path d="M33 70 q-2 12 6 18 M67 70 q2 12 -6 18" stroke="${dk}" stroke-width="2.5" fill="none"/><circle cx="68" cy="44" r="5" fill="#e07a9a"/>`;
  if (hat === 'cap') s += `<path d="M32 48 q0 -16 18 -16 q18 0 18 16z" fill="#1f2a4a"/><path d="M30 48 h40 l-4 4 h-32z" fill="#111"/><circle cx="50" cy="40" r="3" fill="#d4af37"/>`;
  if (hat === 'chef') s += '<rect x="35" y="36" width="30" height="12" fill="#fafafa"/><circle cx="38" cy="30" r="9" fill="#fff"/><circle cx="50" cy="26" r="10" fill="#fff"/><circle cx="62" cy="30" r="9" fill="#fff"/>';
  if (hat === 'nurse') s += '<path d="M33 46 l4 -12 h26 l4 12z" fill="#fafafa"/><path d="M47 37 h6 M50 34 v6" stroke="#c22" stroke-width="2"/>';
  if (hat === 'helmet') s += `<ellipse cx="50" cy="48" rx="28" ry="6" fill="#d8c8a0"/><path d="M32 48 q0 -22 18 -22 q18 0 18 22z" fill="#e8dcb8"/><path d="M33 44 h34" stroke="#8a6a3a" stroke-width="3"/>`;
  if (hat === 'clown') s += '<path d="M38 44 L50 12 L62 44z" fill="#e04a4a"/><circle cx="50" cy="12" r="4" fill="#ffd34d"/><circle cx="50" cy="67" r="4" fill="#e22"/>';
  return `<svg viewBox="0 8 100 212" class="mfig">${s}</svg>`;
}
