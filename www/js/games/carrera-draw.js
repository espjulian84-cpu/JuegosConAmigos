// Dibujo de Mini Bólidos: vehículos (coche, buggy, lancha, moto de agua), objetos y cajas sorpresa.
import { shade } from './carrera-tracks.js';

function roundRect(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
export { roundRect };

// coche de competición (el morro mira a +x; ocupa unos 50×26)
function drawCoche(g, color, num) {
  const dark = shade(color, -0.55), mid = shade(color, -0.25), light = shade(color, 0.45);
  // ruedas anchas (asoman por fuera)
  const wheel = (x, y, w, h) => { g.fillStyle = '#111'; roundRect(g, x, y, w, h, 1.6); g.fill(); g.fillStyle = '#3a3a3a'; for (let i = 1; i < w; i += 2) g.fillRect(x + i, y + 0.6, 0.8, h - 1.2); g.fillStyle = '#9aa'; g.fillRect(x + w / 2 - 1, y + h / 2 - 0.6, 2, 1.2); };
  wheel(9, -13, 9, 4.5); wheel(9, 8.5, 9, 4.5); wheel(-15, -14, 10, 5.5); wheel(-15, 8.5, 10, 5.5);
  // alerón delantero
  g.fillStyle = dark; roundRect(g, 19, -11, 4, 22, 1.5); g.fill();
  g.fillStyle = '#111'; g.fillRect(21.5, -11, 1.5, 22);
  // carrocería en cuña
  g.beginPath();
  g.moveTo(25, 0);
  g.bezierCurveTo(24, -4, 20, -6, 14, -7);
  g.bezierCurveTo(9, -8, 6, -10.5, 1, -10.5);
  g.lineTo(-12, -10.5);
  g.bezierCurveTo(-17, -10.5, -20, -9, -20, -6);
  g.lineTo(-20, 6);
  g.bezierCurveTo(-20, 9, -17, 10.5, -12, 10.5);
  g.lineTo(1, 10.5);
  g.bezierCurveTo(6, 10.5, 9, 8, 14, 7);
  g.bezierCurveTo(20, 6, 24, 4, 25, 0);
  g.closePath();
  const body = g.createLinearGradient(0, -11, 0, 11);
  body.addColorStop(0, light); body.addColorStop(0.35, color); body.addColorStop(0.7, mid); body.addColorStop(1, dark);
  g.fillStyle = body; g.fill();
  g.lineWidth = 0.8; g.strokeStyle = 'rgba(0,0,0,.6)'; g.stroke();
  g.save(); g.clip();
  // franjas de carreras dobles
  g.fillStyle = 'rgba(255,255,255,.92)'; g.fillRect(-21, -3.4, 47, 2); g.fillRect(-21, 1.4, 47, 2);
  g.fillStyle = 'rgba(20,20,20,.85)'; g.fillRect(-21, -1.4, 47, 0.5); g.fillRect(-21, 0.9, 47, 0.5);
  // tomas de aire laterales
  g.fillStyle = 'rgba(0,0,0,.65)';
  for (const sy of [-1, 1]) { g.beginPath(); g.moveTo(-2, sy * 10.5); g.lineTo(-10, sy * 10.5); g.lineTo(-8, sy * 7.5); g.lineTo(-3, sy * 8); g.closePath(); g.fill(); }
  // brillo
  const gl = g.createLinearGradient(0, -11, 0, 0); gl.addColorStop(0, 'rgba(255,255,255,.55)'); gl.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gl; g.fillRect(-20, -11, 45, 5);
  g.restore();
  // cabina de cristal tintado
  g.beginPath(); g.moveTo(10, 0); g.bezierCurveTo(9, -5, 4, -6.5, -2, -6.5); g.lineTo(-6, -6); g.bezierCurveTo(-9, -5, -9, 5, -6, 6); g.lineTo(-2, 6.5); g.bezierCurveTo(4, 6.5, 9, 5, 10, 0); g.closePath();
  const glass = g.createLinearGradient(-8, -6, 10, 6); glass.addColorStop(0, '#0b1420'); glass.addColorStop(0.55, '#1d3550'); glass.addColorStop(1, '#0b1420');
  g.fillStyle = glass; g.fill(); g.strokeStyle = '#000'; g.lineWidth = 0.7; g.stroke();
  g.fillStyle = 'rgba(170,220,255,.55)'; g.beginPath(); g.moveTo(8, -1.5); g.quadraticCurveTo(6, -5, 1, -5.4); g.lineTo(2.5, -3.6); g.quadraticCurveTo(6, -3, 8, -1.5); g.fill();
  // piloto con casco
  g.fillStyle = '#f1f3f5'; g.beginPath(); g.arc(-2, 0, 3.1, 0, 7); g.fill();
  g.fillStyle = color; g.fillRect(-4.6, -0.8, 5.2, 1.6);
  g.fillStyle = '#111'; g.beginPath(); g.arc(-0.3, 0, 1.6, -1.2, 1.2); g.fill();
  // dorsal en el morro
  g.fillStyle = '#fff'; g.beginPath(); g.arc(16, 0, 3.4, 0, 7); g.fill(); g.strokeStyle = '#111'; g.lineWidth = 0.6; g.stroke();
  g.save(); g.translate(16, 0); g.rotate(-Math.PI / 2); g.fillStyle = '#111'; g.font = '800 5px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(num, 0, 0.3); g.restore();
  // faros afilados
  g.fillStyle = '#fffbe0';
  for (const sy of [-1, 1]) { g.beginPath(); g.moveTo(21, sy * 3.6); g.lineTo(17.5, sy * 6.2); g.lineTo(16.5, sy * 5.4); g.lineTo(20, sy * 3); g.closePath(); g.fill(); }
  // alerón trasero con soportes
  g.fillStyle = '#111'; g.fillRect(-21, -4, 3, 1.4); g.fillRect(-21, 2.6, 3, 1.4);
  const wing = g.createLinearGradient(-26, 0, -21, 0); wing.addColorStop(0, dark); wing.addColorStop(1, mid);
  g.fillStyle = wing; roundRect(g, -25.5, -12.5, 4.5, 25, 1.2); g.fill();
  g.fillStyle = '#111'; g.fillRect(-26, -13, 5.5, 2); g.fillRect(-26, 11, 5.5, 2);
  g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(-24.5, -10.5, 1, 21);
  // pilotos traseros y escapes
  g.fillStyle = '#ff2b2b'; g.fillRect(-20.4, -8, 1.2, 4); g.fillRect(-20.4, 4, 1.2, 4);
  g.fillStyle = '#555'; g.beginPath(); g.arc(-20.2, -1.6, 1.1, 0, 7); g.arc(-20.2, 1.6, 1.1, 0, 7); g.fill();
}

// buggy de playa: ruedas enormes, jaula antivuelco y morro corto
function drawBuggy(g, color, num) {
  const dark = shade(color, -0.55), light = shade(color, 0.45);
  const tyre = (x, y) => { g.fillStyle = '#151515'; roundRect(g, x, y, 13, 7.5, 3); g.fill(); g.fillStyle = '#3d3d3d'; for (let i = 1.5; i < 13; i += 2.5) g.fillRect(x + i, y, 1.2, 7.5); };
  tyre(8, -15.5); tyre(8, 8); tyre(-18, -16.5); tyre(-18, 9);
  // chasis
  const body = g.createLinearGradient(0, -10, 0, 10); body.addColorStop(0, light); body.addColorStop(0.5, color); body.addColorStop(1, dark);
  g.fillStyle = body; g.beginPath(); g.moveTo(22, -5); g.lineTo(22, 5); g.lineTo(12, 9); g.lineTo(-16, 9); g.lineTo(-19, 5); g.lineTo(-19, -5); g.lineTo(-16, -9); g.lineTo(12, -9); g.closePath(); g.fill();
  g.strokeStyle = 'rgba(0,0,0,.6)'; g.lineWidth = 0.8; g.stroke();
  // capó con dorsal
  g.fillStyle = '#fff'; g.beginPath(); g.arc(15, 0, 3.6, 0, 7); g.fill();
  g.save(); g.translate(15, 0); g.rotate(-Math.PI / 2); g.fillStyle = '#111'; g.font = '800 5px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(num, 0, 0.3); g.restore();
  // jaula antivuelco
  g.strokeStyle = '#212529'; g.lineWidth = 2;
  g.strokeRect(-12, -8, 18, 16); g.beginPath(); g.moveTo(-12, -8); g.lineTo(6, 8); g.moveTo(-12, 8); g.lineTo(6, -8); g.stroke();
  // piloto
  g.fillStyle = '#f1f3f5'; g.beginPath(); g.arc(-3, 0, 3.6, 0, 7); g.fill(); g.fillStyle = color; g.fillRect(-6.4, -0.9, 6, 1.8);
  g.fillStyle = '#111'; g.beginPath(); g.arc(-0.6, 0, 1.8, -1.2, 1.2); g.fill();
  // faros redondos y rueda de repuesto
  g.fillStyle = '#fffbe0'; g.beginPath(); g.arc(21, -6.5, 2, 0, 7); g.arc(21, 6.5, 2, 0, 7); g.fill();
  g.fillStyle = '#151515'; g.beginPath(); g.arc(-21, 0, 4.5, 0, 7); g.fill(); g.fillStyle = '#868e96'; g.beginPath(); g.arc(-21, 0, 1.8, 0, 7); g.fill();
}

// lancha: casco en punta, parabrisas y motor fuera borda
function drawLancha(g, color, num) {
  const dark = shade(color, -0.5), light = shade(color, 0.5);
  g.fillStyle = '#212529'; roundRect(g, -25, -4, 6, 8, 2); g.fill(); // motor
  const hull = g.createLinearGradient(0, -11, 0, 11); hull.addColorStop(0, light); hull.addColorStop(0.5, '#fff'); hull.addColorStop(1, shade(color, -0.2));
  g.fillStyle = hull; g.beginPath(); g.moveTo(26, 0); g.bezierCurveTo(20, -9, 8, -11, -4, -11); g.lineTo(-20, -10); g.lineTo(-20, 10); g.lineTo(-4, 11); g.bezierCurveTo(8, 11, 20, 9, 26, 0); g.closePath(); g.fill();
  g.strokeStyle = dark; g.lineWidth = 1.4; g.stroke();
  // franja de color y cubierta
  g.save(); g.clip(); g.fillStyle = color; g.fillRect(-21, -11, 47, 4); g.fillRect(-21, 7, 47, 4); g.restore();
  g.fillStyle = '#e9ecef'; g.beginPath(); g.moveTo(20, 0); g.bezierCurveTo(14, -6, 6, -7, -2, -7); g.lineTo(-17, -7); g.lineTo(-17, 7); g.lineTo(-2, 7); g.bezierCurveTo(6, 7, 14, 6, 20, 0); g.fill();
  // parabrisas
  g.fillStyle = 'rgba(120,190,255,.75)'; g.beginPath(); g.moveTo(6, -7); g.quadraticCurveTo(10, 0, 6, 7); g.lineTo(3, 7); g.quadraticCurveTo(7, 0, 3, -7); g.fill();
  // piloto y asiento
  g.fillStyle = dark; roundRect(g, -12, -5, 9, 10, 2); g.fill();
  g.fillStyle = '#f1f3f5'; g.beginPath(); g.arc(-4, 0, 3.4, 0, 7); g.fill(); g.fillStyle = color; g.fillRect(-7, -0.9, 6, 1.8);
  // dorsal en la proa
  g.fillStyle = color; g.beginPath(); g.arc(14, 0, 3.4, 0, 7); g.fill();
  g.save(); g.translate(14, 0); g.rotate(-Math.PI / 2); g.fillStyle = '#fff'; g.font = '800 5px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(num, 0, 0.3); g.restore();
}

// moto de agua: estrecha, con manillar y piloto de pie
function drawMoto(g, color, num) {
  const dark = shade(color, -0.5), light = shade(color, 0.4);
  const hull = g.createLinearGradient(0, -8, 0, 8); hull.addColorStop(0, light); hull.addColorStop(0.5, color); hull.addColorStop(1, dark);
  g.fillStyle = hull; g.beginPath(); g.moveTo(24, 0); g.bezierCurveTo(18, -7, 6, -8.5, -6, -8.5); g.lineTo(-19, -7); g.lineTo(-19, 7); g.lineTo(-6, 8.5); g.bezierCurveTo(6, 8.5, 18, 7, 24, 0); g.fill();
  g.strokeStyle = 'rgba(0,0,0,.55)'; g.lineWidth = 1; g.stroke();
  g.fillStyle = '#fff'; g.fillRect(-18, -2, 40, 1.6); g.fillRect(-18, 0.6, 40, 1.6);
  // asiento
  g.fillStyle = '#212529'; roundRect(g, -14, -4, 14, 8, 3); g.fill();
  // manillar
  g.strokeStyle = '#343a40'; g.lineWidth = 2.2; g.beginPath(); g.moveTo(6, -8); g.lineTo(4, 0); g.lineTo(6, 8); g.stroke();
  // piloto con chaleco salvavidas
  g.fillStyle = '#fd7e14'; roundRect(g, -6, -5.5, 8, 11, 3); g.fill();
  g.fillStyle = '#f1f3f5'; g.beginPath(); g.arc(-1, 0, 3.2, 0, 7); g.fill(); g.fillStyle = color; g.fillRect(-3.8, -0.8, 5.6, 1.6);
  g.fillStyle = '#fff'; g.beginPath(); g.arc(15, 0, 3.2, 0, 7); g.fill();
  g.save(); g.translate(15, 0); g.rotate(-Math.PI / 2); g.fillStyle = '#111'; g.font = '800 4.6px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(num, 0, 0.3); g.restore();
}

const SPRITES = {};
export function sprite(veh, color, num) {
  const key = veh + color + num;
  if (SPRITES[key]) return SPRITES[key];
  const S = 4, cv = document.createElement('canvas');
  cv.width = 56 * S; cv.height = 36 * S;
  const g = cv.getContext('2d');
  g.scale(S, S); g.translate(26, 18);
  ({ coche: drawCoche, buggy: drawBuggy, lancha: drawLancha, moto: drawMoto }[veh] || drawCoche)(g, color, num);
  SPRITES[key] = cv;
  return cv;
}

// c: [x, y, a, vuelta, fin, fuera, derrape, velocidad, altura(0-100), caída(0-100), trompo, objeto, escudo, turbo]
export function drawVehicle(g, c, color, mine, num, t, veh) {
  const [x, y, a] = c, v = c[7] || 0, z = (c[8] || 0) / 100, fall = (c[9] || 0) / 100, shield = c[12], boost = c[13];
  const water = veh === 'lancha' || veh === 'moto';
  g.save();
  g.translate(x, y);
  const sc = (1 + z * 0.45) * (1 - fall * 0.85);
  // sombra en el suelo (se separa al saltar)
  if (fall < 0.05) { g.save(); g.rotate(a); g.translate(-z * 16, z * 22); g.fillStyle = `rgba(0,0,0,${0.38 - z * 0.2})`; roundRect(g, -23, -10, 48, 24, 8); g.fill(); g.restore(); }
  g.rotate(a + fall * 9);
  g.scale(sc, sc);
  if (fall) g.globalAlpha = 1 - fall * 0.6;
  // estela de agua o neón debajo
  if (water) {
    if (v > 30) { g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.moveTo(-18, -9); g.quadraticCurveTo(-32 - v * 0.08, 0, -18, 9); g.fill(); }
    if (!z) { g.translate(0, Math.sin(t / 220 + num) * 0.8); }
  } else {
    const neon = g.createRadialGradient(0, 0, 4, 0, 0, 30); neon.addColorStop(0, color); neon.addColorStop(1, 'rgba(0,0,0,0)');
    g.globalAlpha *= mine ? 0.55 + 0.15 * Math.sin(t / 180) : 0.4; g.fillStyle = neon; g.beginPath(); g.ellipse(0, 0, 32, 20, 0, 0, 7); g.fill();
    g.globalAlpha = fall ? 1 - fall * 0.6 : 1;
  }
  // faros
  if (v > 20 && !water) {
    const beam = g.createLinearGradient(22, 0, 70, 0); beam.addColorStop(0, 'rgba(255,250,210,.35)'); beam.addColorStop(1, 'rgba(255,250,210,0)');
    g.fillStyle = beam; for (const sy of [-1, 1]) { g.beginPath(); g.moveTo(20, sy * 4.5); g.lineTo(68, sy * 15); g.lineTo(68, sy * -2); g.closePath(); g.fill(); }
  }
  // llamas del escape (más con turbo)
  if (!water && (v > 190 || boost)) {
    const k = boost ? 1.6 : Math.min(1, (v - 190) / 140), len = 10 + k * 18 + Math.random() * 8;
    for (const sy of [-9, 9]) { const tr = g.createLinearGradient(-22, 0, -22 - 40 * k, 0); tr.addColorStop(0, 'rgba(255,255,255,.5)'); tr.addColorStop(1, 'rgba(255,255,255,0)'); g.strokeStyle = tr; g.lineWidth = 2.5; g.lineCap = 'round'; g.beginPath(); g.moveTo(-22, sy); g.lineTo(-22 - 40 * k, sy); g.stroke(); }
    for (const sy of [-1.6, 1.6]) {
      const fl = g.createLinearGradient(-21, 0, -21 - len, 0);
      fl.addColorStop(0, '#fff'); fl.addColorStop(0.25, boost ? '#d0bfff' : '#7cc4ff'); fl.addColorStop(0.6, boost ? '#9c36b5' : '#ff8c1a'); fl.addColorStop(1, 'rgba(255,60,0,0)');
      g.fillStyle = fl; g.beginPath(); g.moveTo(-20, sy - 1.3); g.quadraticCurveTo(-21 - len * 0.6, sy - 2.5, -21 - len, sy); g.quadraticCurveTo(-21 - len * 0.6, sy + 2.5, -20, sy + 1.3); g.closePath(); g.fill();
    }
  }
  if (water && boost) { g.fillStyle = 'rgba(200,240,255,.8)'; g.beginPath(); g.moveTo(-18, -6); g.lineTo(-50, -14); g.lineTo(-44, 0); g.lineTo(-50, 14); g.lineTo(-18, 6); g.fill(); }
  g.drawImage(sprite(veh, color, num), -26, -18, 56, 36);
  if (shield) { g.strokeStyle = `rgba(116,192,252,${0.6 + 0.3 * Math.sin(t / 90)})`; g.lineWidth = 3; g.fillStyle = 'rgba(116,192,252,.18)'; g.beginPath(); g.arc(0, 0, 30, 0, 7); g.fill(); g.stroke(); }
  g.restore();
  if (c[10]) { g.font = '20px system-ui'; g.textAlign = 'center'; g.fillText('💫', x + Math.cos(t / 80) * 14, y - 22 + Math.sin(t / 80) * 5); }
  if (mine && !fall) {
    const p = 1 + 0.12 * Math.sin(t / 160);
    g.save(); g.translate(x, y - 34 - z * 14); g.scale(p, p);
    g.fillStyle = '#fff'; g.strokeStyle = 'rgba(0,0,0,.6)'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(-7, -6); g.lineTo(7, -6); g.lineTo(0, 4); g.closePath(); g.stroke(); g.fill();
    g.restore();
  }
}

// objetos: 1 cohete, 2 mancha de aceite, 3 turbo, 4 escudo, 5 bomba
export const ITEMS = [null, { e: '🚀', n: 'Cohete' }, { e: '🛢️', n: 'Aceite' }, { e: '⚡', n: 'Turbo' }, { e: '🛡️', n: 'Escudo' }, { e: '💣', n: 'Bomba' }];

export function drawBox(g, x, y, t) {
  const b = 1 + Math.sin(t / 200 + x) * 0.08;
  g.save(); g.translate(x, y); g.rotate(Math.sin(t / 500 + y) * 0.3); g.scale(b, b);
  g.fillStyle = 'rgba(0,0,0,.3)'; roundRect(g, -11, -9, 26, 26, 6); g.fill();
  const gr = g.createLinearGradient(-13, -13, 13, 13);
  const h = (t / 8 + x) % 360;
  gr.addColorStop(0, `hsl(${h},90%,65%)`); gr.addColorStop(1, `hsl(${(h + 120) % 360},90%,55%)`);
  g.fillStyle = gr; roundRect(g, -13, -13, 26, 26, 6); g.fill();
  g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 2; g.stroke();
  g.fillStyle = '#fff'; g.font = '900 18px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('?', 0, 1);
  g.restore();
}

// proyectiles: [tipo, x, y, a, tiempo]
export function drawProj(g, o, t) {
  const [k, x, y, a] = o;
  g.save(); g.translate(x, y);
  if (k === 1) { // cohete con estela
    g.rotate(a);
    for (let i = 1; i < 6; i++) { g.fillStyle = `rgba(255,${120 + i * 20},40,${0.5 - i * 0.08})`; g.beginPath(); g.arc(-10 - i * 6, Math.sin(t / 40 + i) * 2, 6 - i * 0.6, 0, 7); g.fill(); }
    g.rotate(Math.PI / 4); g.font = '26px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('🚀', 0, 0);
  } else if (k === 2) { // charco de aceite
    g.fillStyle = 'rgba(20,20,30,.85)'; g.beginPath(); g.ellipse(0, 0, 24, 17, a, 0, 7); g.fill();
    g.fillStyle = 'rgba(160,120,255,.35)'; g.beginPath(); g.ellipse(-5, -4, 9, 5, a, 0, 7); g.fill();
  } else if (k === 5) { // bomba que parpadea
    const s = 1 + 0.15 * Math.sin(t / 50);
    g.scale(s, s); g.font = '26px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('💣', 0, 0);
  } else if (k === 9) { // explosión
    const r = o[4] || 0;
    const gr = g.createRadialGradient(0, 0, 4, 0, 0, 90); gr.addColorStop(0, `rgba(255,255,200,${r})`); gr.addColorStop(0.4, `rgba(255,140,0,${r * 0.8})`); gr.addColorStop(1, 'rgba(255,40,0,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 90 * (1.3 - r * 0.5), 0, 7); g.fill();
  }
  g.restore();
}
