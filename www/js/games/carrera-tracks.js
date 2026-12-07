// Circuitos de Mini Bólidos: trazado, superficie (tierra, mesa o agua), saltos, obstáculos y cajas de objetos.
export const HALF_W = 62; // medio ancho de la carretera
export const EDGE = 70; // tablero que queda a cada lado de la carretera en los circuitos sobre mesas

// kind: 'tierra' (te sales y vas lento), 'mesa' (si te sales, te caes al suelo), 'agua' (barcas)
// jumps: tramos [desde, hasta] (fracción de la vuelta) sin suelo: hay que saltarlos con la rampa
// obs: [fracción, lado (-1..1), tipo]   boxes: fracciones con una fila de cajas sorpresa
export const TRACKS = {
  jardin: {
    name: '🌼 Jardín', veh: 'coche', kind: 'tierra', w: 2200, h: 1500,
    pts: [[300, 260], [900, 180], [1500, 260], [1950, 300], [2020, 700], [1650, 820], [1420, 1050], [1950, 1180], [1900, 1370], [1300, 1360], [900, 1150], [600, 1330], [230, 1180], [380, 850], [200, 560]],
    obs: [[0.12, 0.5, '🪨'], [0.3, -0.45, '🍄'], [0.47, 0.45, '🪨'], [0.66, -0.5, '🍄'], [0.82, 0.4, '🪵']],
    boxes: [0.2, 0.55, 0.88],
  },
  desayuno: {
    name: '🥐 Mesa del desayuno', veh: 'coche', kind: 'mesa', w: 2200, h: 1500,
    pts: [[300, 300], [1000, 220], [1700, 260], [1950, 480], [1760, 720], [1250, 690], [980, 930], [1400, 1060], [1980, 1080], [1900, 1370], [800, 1360], [300, 1250], [220, 850]],
    jumps: [[0.145, 0.175], [0.7, 0.73]],
    obs: [[0.08, -0.45, '☕'], [0.27, 0.45, '🥣'], [0.42, -0.4, '🍊'], [0.53, 0.45, '🧈'], [0.75, -0.45, '🍓'], [0.9, 0.4, '🥛']],
    boxes: [0.22, 0.48, 0.8],
  },
  banera: {
    name: '🛁 La bañera', veh: 'lancha', kind: 'agua', w: 2100, h: 1400,
    pts: [[280, 300], [1000, 220], [1800, 300], [1860, 640], [1450, 720], [1050, 560], [650, 720], [1000, 960], [1750, 950], [1820, 1180], [1000, 1220], [260, 1150], [200, 700]],
    obs: [[0.1, 0.45, '🦆'], [0.3, -0.45, '🧽'], [0.45, 0.4, '🦆'], [0.62, -0.45, '🧴'], [0.85, 0.45, '🦆']],
    boxes: [0.2, 0.52, 0.76],
  },
  escritorio: {
    name: '✏️ Escritorio', veh: 'buggy', kind: 'mesa', w: 2200, h: 1500,
    pts: [[260, 260], [1100, 200], [1900, 280], [1960, 700], [1500, 640], [1350, 950], [1900, 1060], [1800, 1320], [1100, 1260], [700, 1350], [250, 1200], [520, 880], [250, 600]],
    jumps: [[0.13, 0.16]],
    obs: [[0.1, 0.45, '📎'], [0.22, -0.45, '🧽'], [0.45, 0.45, '📏'], [0.58, -0.45, '🖍️'], [0.72, 0.4, '📎'], [0.88, -0.45, '🍎']],
    boxes: [0.16, 0.5, 0.8],
  },
  playa: {
    name: '🏖️ Playa', veh: 'buggy', kind: 'tierra', w: 2200, h: 1500,
    pts: [[300, 250], [1100, 200], [1900, 260], [2000, 650], [1500, 700], [1550, 1000], [2000, 1130], [1950, 1350], [1300, 1340], [900, 1000], [600, 1300], [220, 1100], [400, 700], [220, 450]],
    obs: [[0.08, 0.45, '🏰'], [0.28, -0.45, '🦀'], [0.44, 0.45, '🪨'], [0.6, -0.4, '🏰'], [0.78, 0.45, '🦀'], [0.92, -0.45, '🪣']],
    boxes: [0.18, 0.5, 0.84],
  },
  estanque: {
    name: '🦆 Estanque', veh: 'moto', kind: 'agua', w: 2100, h: 1450,
    pts: [[300, 300], [900, 220], [1400, 380], [1800, 300], [1840, 760], [1450, 700], [1250, 980], [1780, 1060], [1700, 1270], [1100, 1290], [620, 1100], [250, 1220], [220, 750], [560, 600]],
    obs: [[0.07, 0.45, '🪷'], [0.24, -0.45, '🪵'], [0.4, 0.45, '🦆'], [0.56, -0.45, '🪷'], [0.72, 0.45, '🪵'], [0.88, -0.4, '🦆']],
    boxes: [0.15, 0.47, 0.8],
  },
  taller: {
    name: '🔧 Taller', veh: 'coche', kind: 'mesa', w: 2200, h: 1500,
    pts: [[250, 300], [800, 200], [1300, 330], [1900, 220], [1980, 650], [1600, 800], [1950, 1100], [1700, 1330], [1150, 1150], [700, 1330], [250, 1250], [300, 990], [780, 740], [240, 470]],
    jumps: [[0.205, 0.235], [0.555, 0.585]],
    obs: [[0.1, -0.45, '🔩'], [0.3, 0.45, '🪛'], [0.44, -0.45, '🧰'], [0.66, 0.45, '🔩'], [0.8, -0.45, '🪛'], [0.93, 0.4, '🔋']],
    boxes: [0.15, 0.5, 0.75],
  },
  billar: {
    name: '🎱 Mesa de billar', veh: 'coche', kind: 'mesa', w: 2000, h: 1300, rect: [120, 110, 1880, 1190],
    pts: [[330, 290], [1000, 380], [1670, 290], [1720, 650], [1670, 1010], [1000, 920], [330, 1010], [280, 650]],
    holes: [[150, 140], [1000, 125], [1850, 140], [150, 1160], [1000, 1175], [1850, 1160]],
    obs: [[0.06, 0.4, '🎱'], [0.18, -0.4, '🎱'], [0.32, 0.4, '🎱'], [0.44, -0.4, '🎱'], [0.57, 0.4, '🎱'], [0.7, -0.4, '🎱'], [0.83, 0.4, '🎱'], [0.95, -0.4, '🎱']],
    boxes: [0.12, 0.38, 0.63, 0.88],
  },
};
export const CUPS = { copa5: ['jardin', 'desayuno', 'banera', 'escritorio', 'playa'], copa8: ['jardin', 'desayuno', 'banera', 'escritorio', 'playa', 'estanque', 'taller', 'billar'] };

// ---------- geometría (una vez por circuito) ----------
const GEO = {};
export function geo(id) {
  if (GEO[id]) return GEO[id];
  const T = TRACKS[id];
  const P = T.pts, C = [];
  for (let i = 0; i < P.length; i++) {
    const p0 = P[(i - 1 + P.length) % P.length], p1 = P[i], p2 = P[(i + 1) % P.length], p3 = P[(i + 2) % P.length];
    const len = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]);
    const steps = Math.max(8, Math.round(len / 8));
    for (let k = 0; k < steps; k++) {
      const u = k / steps, u2 = u * u, u3 = u2 * u;
      const f = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * u + (2 * a - 5 * b + 4 * c - d) * u2 + (-a + 3 * b - 3 * c + d) * u3);
      C.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]);
    }
  }
  const M = C.length;
  const nrm = C.map((p, i) => { const q = C[(i + 1) % M], o = C[(i - 1 + M) % M]; const a = Math.atan2(q[1] - o[1], q[0] - o[0]); return [-Math.sin(a), Math.cos(a), a]; });
  const at = (f, side = 0) => { const i = Math.round(f * M) % M; return [C[i][0] + nrm[i][0] * side * HALF_W, C[i][1] + nrm[i][1] * side * HALF_W, i]; };
  const gap = new Uint8Array(M);
  const ramps = [];
  for (const [a, b] of T.jumps || []) {
    const i0 = Math.round(a * M), i1 = Math.round(b * M);
    for (let i = i0; i <= i1; i++) gap[i % M] = 1;
    ramps.push({ from: i0 - 9, to: i0 - 1, land: i1 + 1, len: Math.hypot(C[i1 % M][0] - C[i0 % M][0], C[i1 % M][1] - C[i0 % M][1]) });
  }
  const obs = (T.obs || []).map(([f, sd, e]) => { const [x, y] = at(f, sd); return { x, y, r: e === '🎱' ? 22 : 24, e }; });
  const boxes = [];
  for (const f of T.boxes || []) for (const sd of [-0.55, 0, 0.55]) { const [x, y] = at(f, sd); boxes.push([x, y]); }
  GEO[id] = { T, C, M, nrm, gap, ramps, obs, boxes, holes: T.holes || [] };
  return GEO[id];
}

export function nearest(C, x, y, hint) {
  const M = C.length;
  let best = hint, bd = Infinity;
  const range = hint == null ? M : 40;
  const start = hint == null ? 0 : hint - range;
  for (let k = start; k <= (hint == null ? M - 1 : hint + range); k++) {
    const i = ((k % M) + M) % M;
    const d = (C[i][0] - x) ** 2 + (C[i][1] - y) ** 2;
    if (d < bd) { bd = d; best = i; }
  }
  return { i: best, d: Math.sqrt(bd) };
}

// ¿hay suelo debajo? (mesa: dentro del tablero y fuera de los huecos de salto)
export function solid(G, x, y, near) {
  const T = G.T;
  if (T.kind !== 'mesa') return true;
  for (const [hx, hy] of G.holes) if (Math.hypot(x - hx, y - hy) < 46) return false;
  if (T.rect) { const [x0, y0, x1, y1] = T.rect; return x > x0 && x < x1 && y > y0 && y < y1; }
  if (G.gap[near.i] && near.d < HALF_W + EDGE + 30) return false;
  return near.d < HALF_W + EDGE;
}

// ---------- dibujo del circuito (una vez) ----------
let CACHE = { id: null, cv: null };
export function trackCanvas(id) {
  if (CACHE.id === id) return CACHE.cv;
  const G = geo(id), T = G.T, C = G.C, M = G.M;
  const cv = document.createElement('canvas');
  cv.width = T.w; cv.height = T.h;
  const g = cv.getContext('2d');
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  g.lineJoin = 'round'; g.textAlign = 'center'; g.textBaseline = 'middle';
  // tramos de carretera con suelo (se cortan en los saltos)
  const runs = [];
  { let start = 0; while (start < M && !G.gap[start]) start++; if (start === M) runs.push([...C, C[0]]); else {
    let cur = [];
    for (let k = 1; k <= M; k++) { const i = (start + k) % M; if (G.gap[i]) { if (cur.length > 1) runs.push(cur); cur = []; } else cur.push(C[i]); }
    if (cur.length > 1) runs.push(cur);
  } }
  const stroke = (w, col, dash, cap = 'round') => { g.lineCap = cap; for (const r of runs) { g.beginPath(); r.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); if (dash) g.setLineDash(dash); g.strokeStyle = col; g.lineWidth = w; g.stroke(); g.setLineDash([]); } };
  const emoji = (e, x, y, size, rot = 0, shadow = 0.25) => { g.save(); g.translate(x, y); g.rotate(rot); g.font = `${size}px system-ui, 'Noto Color Emoji'`; g.globalAlpha = shadow; g.fillStyle = '#000'; g.fillText(e, size * 0.1, size * 0.14); g.globalAlpha = 1; g.fillText(e, 0, 0); g.restore(); };
  const STY = {
    jardin: { bg: ['#69db7c', '#40c057'], road: '#c9a66b', edge: '#8d6e63', curb: ['#fff', '#e03131'], deco: ['🌼', '🌷', '🍄', '🐞', '🐌', '🌻', '🌳', '🦋', '🐝'] },
    playa: { bg: ['#ffe8a1', '#fcc419'], road: '#d9b26b', edge: '#a07a40', curb: ['#fff', '#f76707'], deco: ['🐚', '🦀', '⛱️', '🌴', '⭐', '🪣', '🐢', '🍉', '🦞'] },
    desayuno: { floor: ['#6b4a2b', '#3d2a17'], table: '#f8f0e3', check: '#e8590c', road: '#5c5f66', edge: '#343a40', curb: ['#fff', '#1c7ed6'], deco: ['🍞', '🥐', '🍳', '🧇', '🍯', '🥄'] },
    escritorio: { floor: ['#4a4f5a', '#25282e'], table: '#b07b47', grain: '#8a5a30', road: '#495057', edge: '#212529', curb: ['#fff', '#fab005'], deco: ['📚', '🗒️', '✂️', '🖊️', '💡', '📐'] },
    taller: { floor: ['#5a5a5a', '#2b2b2b'], table: '#8d939a', grain: '#6c737a', road: '#3a3d42', edge: '#1a1b1e', curb: ['#ffd43b', '#111'], deco: ['🔧', '🔨', '⚙️', '🪚', '🧲', '🪜'] },
    billar: { floor: ['#5a3a22', '#2e1d10'], table: '#2b8a3e', road: '#237032', edge: '#1b5e20', curb: ['#fff', '#fff'], deco: ['🎱'] },
    banera: { water: ['#a5d8ff', '#4dabf7'], lane: 'rgba(255,255,255,.18)', rim: '#f8f9fa', deco: ['🫧', '🧼', '🫧', '🛁'] },
    estanque: { water: ['#74c0fc', '#1971c2'], lane: 'rgba(255,255,255,.14)', rim: '#5c940d', deco: ['🪷', '🐸', '🌿', '🐟', '🪷', '🦢'] },
  }[id];
  if (T.kind === 'tierra') {
    const bg = g.createRadialGradient(T.w / 2, T.h / 2, 100, T.w / 2, T.h / 2, T.w * 0.7);
    bg.addColorStop(0, STY.bg[0]); bg.addColorStop(1, STY.bg[1]); g.fillStyle = bg; g.fillRect(0, 0, T.w, T.h);
    for (let k = 0; k < 4000; k++) { g.fillStyle = id === 'playa' ? 'rgba(160,110,20,.15)' : 'rgba(20,90,30,.18)'; g.fillRect(rnd() * T.w, rnd() * T.h, 2, id === 'playa' ? 2 : 6); }
    if (id === 'playa') { g.fillStyle = '#4dabf7'; g.beginPath(); g.moveTo(T.w, 0); g.lineTo(T.w - 70, 0); for (let y = 0; y <= T.h; y += 40) g.lineTo(T.w - 80 + Math.sin(y / 60) * 14, y); g.lineTo(T.w, T.h); g.fill(); g.fillStyle = 'rgba(255,255,255,.7)'; for (let y = 0; y <= T.h; y += 40) g.fillRect(T.w - 86 + Math.sin(y / 60) * 14, y, 6, 22); }
    stroke(HALF_W * 2 + 30, 'rgba(0,0,0,.25)'); stroke(HALF_W * 2 + 18, STY.curb[0]); stroke(HALF_W * 2 + 18, STY.curb[1], [22, 22]);
    stroke(HALF_W * 2 + 4, STY.edge); stroke(HALF_W * 2, STY.road); stroke(4, 'rgba(255,255,255,.55)', [26, 30]);
    for (let k = 0, n = 0; k < 600 && n < 70; k++) { const x = 40 + rnd() * (T.w - 80), y = 40 + rnd() * (T.h - 80); if (nearest(C, x, y).d < HALF_W + 50) continue; emoji(STY.deco[n % STY.deco.length], x, y, 34 + rnd() * 50, (rnd() - 0.5) * 0.8); n++; }
    g.lineWidth = 26; g.strokeStyle = '#8d5524'; g.strokeRect(13, 13, T.w - 26, T.h - 26);
    g.setLineDash([18, 14]); g.lineWidth = 8; g.strokeStyle = '#c08552'; g.strokeRect(13, 13, T.w - 26, T.h - 26); g.setLineDash([]);
  } else if (T.kind === 'agua') {
    const bg = g.createLinearGradient(0, 0, T.w, T.h); bg.addColorStop(0, STY.water[0]); bg.addColorStop(1, STY.water[1]); g.fillStyle = bg; g.fillRect(0, 0, T.w, T.h);
    g.strokeStyle = 'rgba(255,255,255,.22)'; g.lineWidth = 3;
    for (let k = 0; k < 260; k++) { const x = rnd() * T.w, y = rnd() * T.h; g.beginPath(); g.arc(x, y, 14 + rnd() * 20, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); }
    if (id === 'banera') { // borde de la bañera y espuma
      g.lineWidth = 60; g.strokeStyle = STY.rim; g.beginPath(); g.roundRect ? g.roundRect(30, 30, T.w - 60, T.h - 60, 220) : g.rect(30, 30, T.w - 60, T.h - 60); g.stroke();
      g.lineWidth = 6; g.strokeStyle = '#ced4da'; g.beginPath(); g.roundRect ? g.roundRect(60, 60, T.w - 120, T.h - 120, 190) : g.rect(60, 60, T.w - 120, T.h - 120); g.stroke();
      for (let k = 0; k < 90; k++) { const a = rnd() * 6.28; g.fillStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.arc(T.w / 2 + Math.cos(a) * (T.w / 2 - 90), T.h / 2 + Math.sin(a) * (T.h / 2 - 90), 10 + rnd() * 18, 0, 7); g.fill(); }
      emoji('🚰', T.w - 120, 110, 80);
    } else { // orilla con hierba
      g.lineWidth = 80; g.strokeStyle = STY.rim; g.strokeRect(0, 0, T.w, T.h);
      g.lineWidth = 14; g.strokeStyle = '#8c6d3f'; g.strokeRect(46, 46, T.w - 92, T.h - 92);
      for (let k = 0; k < 40; k++) { const s = k % 4; const t = rnd(); const x = s < 2 ? t * T.w : (s === 2 ? 20 : T.w - 20), y = s < 2 ? (s ? T.h - 20 : 20) : t * T.h; emoji(['🌾', '🌿', '🌱'][k % 3], x, y, 44); }
    }
    stroke(HALF_W * 2 + 10, 'rgba(0,40,80,.12)'); stroke(HALF_W * 2, STY.lane);
    // boyas a los dos lados del canal
    for (let i = 0; i < M; i += 9) for (const sd of [-1, 1]) {
      const x = C[i][0] + G.nrm[i][0] * sd * (HALF_W + 8), y = C[i][1] + G.nrm[i][1] * sd * (HALF_W + 8);
      g.fillStyle = 'rgba(0,0,0,.2)'; g.beginPath(); g.arc(x + 3, y + 4, 7, 0, 7); g.fill();
      g.fillStyle = (i / 9) % 2 ? '#fa5252' : '#fff'; g.beginPath(); g.arc(x, y, 7, 0, 7); g.fill();
    }
    for (let k = 0, n = 0; k < 600 && n < 40; k++) { const x = 100 + rnd() * (T.w - 200), y = 100 + rnd() * (T.h - 200); if (nearest(C, x, y).d < HALF_W + 60) continue; emoji(STY.deco[n % STY.deco.length], x, y, 30 + rnd() * 30, (rnd() - 0.5)); n++; }
  } else { // mesa: suelo al fondo y tablero elevado
    const fl = g.createRadialGradient(T.w / 2, T.h / 2, 100, T.w / 2, T.h / 2, T.w * 0.7); fl.addColorStop(0, STY.floor[0]); fl.addColorStop(1, STY.floor[1]); g.fillStyle = fl; g.fillRect(0, 0, T.w, T.h);
    // baldosas o tablones del suelo, lejos
    g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 3;
    for (let y = 0; y < T.h; y += 90) { g.beginPath(); g.moveTo(0, y); g.lineTo(T.w, y); g.stroke(); for (let x = (y / 90) % 2 ? 0 : 140; x < T.w; x += 280) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 90); g.stroke(); } }
    for (let k = 0; k < 18; k++) { g.globalAlpha = 0.45; emoji(STY.deco[k % STY.deco.length], rnd() * T.w, rnd() * T.h, 40 + rnd() * 40, rnd() * 6, 0.1); g.globalAlpha = 1; }
    g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(0, 0, T.w, T.h);
    if (T.rect) {
      const [x0, y0, x1, y1] = T.rect;
      g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(x0 + 26, y0 + 34, x1 - x0, y1 - y0);
      g.fillStyle = '#6b3d1f'; g.fillRect(x0 - 40, y0 - 40, x1 - x0 + 80, y1 - y0 + 80);
      g.fillStyle = '#8b5a2b'; g.fillRect(x0 - 28, y0 - 28, x1 - x0 + 56, y1 - y0 + 56);
      const felt = g.createRadialGradient(T.w / 2, T.h / 2, 50, T.w / 2, T.h / 2, T.w * 0.6); felt.addColorStop(0, '#37b24d'); felt.addColorStop(1, '#1e7a32');
      g.fillStyle = felt; g.fillRect(x0, y0, x1 - x0, y1 - y0);
      for (let k = 0; k < 3000; k++) { g.fillStyle = 'rgba(0,0,0,.06)'; g.fillRect(x0 + rnd() * (x1 - x0), y0 + rnd() * (y1 - y0), 2, 2); }
      for (const [hx, hy] of G.holes) { g.fillStyle = '#000'; g.beginPath(); g.arc(hx, hy, 44, 0, 7); g.fill(); g.strokeStyle = '#c9a227'; g.lineWidth = 5; g.stroke(); }
      [[0.25, 0], [0.5, 0], [0.75, 0]].forEach(([f]) => { for (const yy of [y0 - 20, y1 + 20]) { g.fillStyle = '#f1e3b5'; g.beginPath(); g.arc(x0 + (x1 - x0) * f, yy, 6, 0, 7); g.fill(); } });
      stroke(HALF_W * 2 + 6, 'rgba(255,255,255,.35)'); stroke(HALF_W * 2, STY.road); stroke(3, 'rgba(255,255,255,.4)', [20, 26]);
    } else {
      // sombra del tablero sobre el suelo y el propio tablero
      g.save(); g.translate(26, 36); stroke((HALF_W + EDGE) * 2, 'rgba(0,0,0,.5)', null, 'butt'); g.restore();
      stroke((HALF_W + EDGE) * 2 + 10, shade(STY.table, -0.35), null, 'butt');
      stroke((HALF_W + EDGE) * 2, STY.table, null, 'butt');
      // textura del tablero
      g.save(); g.globalCompositeOperation = 'source-atop';
      if (id === 'desayuno') { g.fillStyle = STY.check; g.globalAlpha = 0.28; for (let y = 0; y < T.h; y += 60) for (let x = (y / 60) % 2 ? 0 : 60; x < T.w; x += 120) g.fillRect(x, y, 60, 60); }
      else { g.strokeStyle = STY.grain; g.globalAlpha = 0.35; g.lineWidth = 3; for (let y = 0; y < T.h; y += 22) { g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= T.w; x += 60) g.lineTo(x, y + Math.sin(x / 120 + y) * 6); g.stroke(); } }
      if (id === 'taller') { g.globalAlpha = 0.5; g.fillStyle = '#495057'; for (let k = 0; k < 400; k++) { g.beginPath(); g.arc(rnd() * T.w, rnd() * T.h, 4, 0, 7); g.fill(); } }
      g.restore();
      stroke(HALF_W * 2 + 18, STY.curb[0], null, 'butt'); stroke(HALF_W * 2 + 18, STY.curb[1], [22, 22], 'butt');
      stroke(HALF_W * 2 + 4, STY.edge, null, 'butt'); stroke(HALF_W * 2, STY.road, null, 'butt'); stroke(4, 'rgba(255,255,255,.55)', [26, 30], 'butt');
      // cosas sobre el tablero, al borde
      for (let i = 30; i < M; i += 70) { if (G.gap[i] || G.gap[(i + 20) % M]) continue; const sd = (i / 70) % 2 ? 1 : -1; emoji(STY.deco[(i / 70 | 0) % STY.deco.length], C[i][0] + G.nrm[i][0] * sd * (HALF_W + EDGE * 0.55), C[i][1] + G.nrm[i][1] * sd * (HALF_W + EDGE * 0.55), 40, rnd() * 6); }
    }
    // rampas de salto
    for (const r of G.ramps) {
      const i0 = ((r.from % M) + M) % M, i1 = ((r.to % M) + M) % M;
      const [ax, ay] = C[i0], [bx, by] = C[i1], a = Math.atan2(by - ay, bx - ax), L = Math.hypot(bx - ax, by - ay);
      g.save(); g.translate(ax, ay); g.rotate(a);
      const rg = g.createLinearGradient(0, 0, L, 0); rg.addColorStop(0, '#495057'); rg.addColorStop(1, '#ced4da');
      g.fillStyle = rg; g.fillRect(0, -HALF_W, L, HALF_W * 2);
      for (let y = -HALF_W; y < HALF_W; y += 20) { g.fillStyle = '#fab005'; g.beginPath(); g.moveTo(L * 0.25, y + 4); g.lineTo(L * 0.6, y + 10); g.lineTo(L * 0.25, y + 16); g.fill(); }
      g.fillStyle = '#111'; for (let y = -HALF_W; y < HALF_W; y += 16) g.fillRect(L - 6, y, 6, 8);
      g.restore();
    }
  }
  // línea de meta
  const [x0, y0] = C[0], [x1, y1] = C[1];
  g.save(); g.translate(x0, y0); g.rotate(Math.atan2(y1 - y0, x1 - x0));
  for (let i = -HALF_W; i < HALF_W; i += 12) for (let j = 0; j < 3; j++) { g.fillStyle = ((i / 12 + j) | 0) % 2 ? '#fff' : '#111'; g.fillRect(-6 + j * 6 - 9, i, 6, 12); }
  g.restore();
  // obstáculos fijos
  for (const o of G.obs) {
    if (o.e === '🎱') { drawBall(g, o.x, o.y, o.r, (o.x * 7 + o.y) | 0); continue; }
    g.fillStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.ellipse(o.x + 5, o.y + 8, o.r, o.r * 0.7, 0, 0, 7); g.fill();
    emoji(o.e, o.x, o.y, o.r * 2.1, 0, 0);
  }
  CACHE = { id, cv };
  return cv;
}
function drawBall(g, x, y, r, n) {
  const cols = ['#fab005', '#1c7ed6', '#e03131', '#7048e8', '#f76707', '#2b8a3e', '#862e2e', '#111'];
  const c = cols[n % cols.length];
  g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.arc(x + 5, y + 7, r, 0, 7); g.fill();
  const gr = g.createRadialGradient(x - r * 0.35, y - r * 0.35, 2, x, y, r); gr.addColorStop(0, '#fff'); gr.addColorStop(0.25, c); gr.addColorStop(1, shade(c, -0.5));
  g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, r * 0.45, 0, 7); g.fill();
  g.fillStyle = '#111'; g.font = `800 ${r * 0.6}px system-ui`; g.fillText(String((n % 15) + 1), x, y + 1);
}
export function shade(hex, k) {
  const n = parseInt(hex.slice(1), 16);
  const f = (v) => Math.max(0, Math.min(255, Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k)));
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
}
