import { esc, PLAYER_COLORS } from '../util.js';

// Mini Bólidos: carreras de cochecitos vistos desde arriba, todos a la vez y en tiempo real.
// El anfitrión simula la física (step) y reparte "fotos" (snapshot) ~15 veces por segundo;
// cada móvil dibuja suavizando entre fotos y solo envía sus mandos (girar, acelerar, frenar).

const WORLD = { w: 1400, h: 1000 };
const HALF_W = 62; // medio ancho de la carretera
const BOT_NAMES = ['Turbo 🤖', 'Chispas 🤖', 'Rayo 🤖', 'Bujía 🤖', 'Pistón 🤖'];

const TRACKS = {
  jardin: { name: '🌼 Jardín', pts: [[200, 250], [600, 150], [1000, 200], [1250, 400], [1150, 700], [850, 650], [650, 800], [350, 880], [150, 650]] },
  cocina: { name: '🍳 Cocina', pts: [[220, 200], [700, 170], [1180, 220], [1230, 500], [920, 540], [860, 720], [1200, 860], [700, 900], [260, 860], [170, 520]] },
  playa: { name: '🏖️ Playa', pts: [[300, 190], [1100, 190], [1260, 500], [1100, 810], [700, 680], [300, 810], [140, 500]] },
};

// línea central suavizada (Catmull-Rom) cada ~8 px
const CENTER = {};
for (const [id, t] of Object.entries(TRACKS)) {
  const P = t.pts, out = [];
  for (let i = 0; i < P.length; i++) {
    const p0 = P[(i - 1 + P.length) % P.length], p1 = P[i], p2 = P[(i + 1) % P.length], p3 = P[(i + 2) % P.length];
    const len = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]);
    const steps = Math.max(8, Math.round(len / 8));
    for (let k = 0; k < steps; k++) {
      const u = k / steps, u2 = u * u, u3 = u2 * u;
      const f = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * u + (2 * a - 5 * b + 4 * c - d) * u2 + (-a + 3 * b - 3 * c + d) * u3);
      out.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]);
    }
  }
  CENTER[id] = out;
}

const angDiff = (a, b) => { let d = b - a; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; };

function nearest(C, x, y, hint) {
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

export default {
  id: 'carrera',
  name: 'Mini Bólidos',
  icon: '🏎️',
  color: '#fa5252',
  minPlayers: 1,
  maxPlayers: 6,
  realtime: true,
  blurb: 'Carreras de cochecitos en tiempo real: cada uno conduce el suyo desde su móvil. ¡Todos a la vez!',
  options: [
    { id: 'track', label: '🗺️ Circuito', type: 'choice', def: 'jardin', choices: Object.entries(TRACKS).map(([v, t]) => ({ v, label: t.name })) },
    { id: 'laps', label: '🔁 Vueltas', type: 'choice', def: 4, choices: [{ v: 2, label: '2' }, { v: 4, label: '4' }, { v: 6, label: '6' }, { v: 10, label: '10' }] },
    { id: 'bots', label: '🤖 Coches de la máquina', type: 'choice', def: 2, choices: [{ v: 0, label: 'Ninguno' }, { v: 1, label: '1' }, { v: 2, label: '2' }, { v: 3, label: '3' }, { v: 5, label: 'Llenar' }] },
  ],
  rules: `
    <ol>
      <li>Cada jugador conduce su coche desde su móvil, <b>todos a la vez</b>.</li>
      <li>Mandos: <b>◀ ▶</b> para girar (abajo a la izquierda), <b>⛽</b> para acelerar y <b>🛑</b> para frenar o ir marcha atrás (abajo a la derecha). En ordenador, con las flechas del teclado.</li>
      <li>Si te sales de la carretera vas mucho más lento. ¡Cuidado con los empujones de los demás coches!</li>
      <li>Gana quien complete antes todas las vueltas. Puedes rellenar la carrera con coches de la máquina 🤖.</li>
    </ol>`,

  setup(n, opts = {}) {
    const o = opts.options || {};
    const track = TRACKS[o.track] ? o.track : 'jardin';
    const C = CENTER[track];
    const botsWanted = o.bots == null ? 2 : o.bots;
    const total = Math.min(6, n + botsWanted);
    const a0 = Math.atan2(C[1][1] - C[0][1], C[1][0] - C[0][0]);
    const cars = [];
    for (let k = 0; k < total; k++) {
      // parrilla de salida: filas de 2 detrás de la línea
      const back = 8 + Math.floor(k / 2) * 5;
      const base = C[(C.length - back) % C.length];
      const side = (k % 2 ? 1 : -1) * 24;
      const nx = -Math.sin(a0), ny = Math.cos(a0);
      cars.push({ x: base[0] + nx * side, y: base[1] + ny * side, a: a0, vx: 0, vy: 0, idx: (C.length - back) % C.length, lap: -1, fin: null, bot: k >= n || (opts.local && k > 0), skill: 0.86 + Math.random() * 0.1, drift: 0, off: 0 });
    }
    return { n: total, humans: n, track, laps: o.laps || 4, t: -3.6, cars, order: [], v: 0, phase: 'count', names: cars.map((c, k) => (k >= n ? BOT_NAMES[(k - n) % BOT_NAMES.length] : null)) };
  },
  turnOf: () => null,
  isOver: (s) => !!s.over,
  action(s) { return s; }, // todo ocurre en tiempo real (step)

  // ---------- simulación (solo el anfitrión) ----------
  step(s, inputs, dt) {
    const C = CENTER[s.track];
    const M = C.length;
    s.t += dt;
    s.ev = s.ev || [];
    if (s.phase === 'count' && s.t >= 0) { s.phase = 'race'; s.ev.push(['go']); }
    s.cars.forEach((c, k) => {
      let inp = inputs[k] || { steer: 0, gas: 0, brake: 0 };
      if (c.bot || c.fin != null) {
        const target = C[(c.idx + 16) % M];
        const want = Math.atan2(target[1] - c.y, target[0] - c.x);
        const d = angDiff(c.a, want);
        const speed = Math.hypot(c.vx, c.vy);
        inp = { steer: Math.max(-1, Math.min(1, d * 2.2)), gas: c.fin != null ? 0.4 : 1, brake: Math.abs(d) > 0.8 && speed > 200 ? 1 : 0 };
      }
      if (s.phase !== 'race') inp = { steer: 0, gas: 0, brake: 0 };
      const speed = Math.hypot(c.vx, c.vy);
      const fwd = c.vx * Math.cos(c.a) + c.vy * Math.sin(c.a);
      // giro (depende de la velocidad)
      c.a += inp.steer * 3.1 * Math.min(1, speed / 110) * Math.sign(fwd || 1) * dt;
      // motor y freno
      const near = nearest(C, c.x, c.y, c.idx);
      c.off = near.d > HALF_W ? 1 : 0;
      const maxV = (c.off ? 150 : 340) * (c.bot ? c.skill : 1);
      let acc = 0;
      if (inp.gas) acc += 560 * inp.gas;
      if (inp.brake) acc -= fwd > 20 ? 900 : 300;
      c.vx += Math.cos(c.a) * acc * dt;
      c.vy += Math.sin(c.a) * acc * dt;
      // agarre: la velocidad lateral se va perdiendo (derrape)
      const fwd2 = c.vx * Math.cos(c.a) + c.vy * Math.sin(c.a);
      const lat = -c.vx * Math.sin(c.a) + c.vy * Math.cos(c.a);
      const grip = c.off ? 4 : 7;
      const newLat = lat * Math.max(0, 1 - grip * dt);
      const newFwd = fwd2 * (1 - (c.off ? 1.6 : 0.35) * dt);
      c.vx = Math.cos(c.a) * newFwd - Math.sin(c.a) * newLat;
      c.vy = Math.sin(c.a) * newFwd + Math.cos(c.a) * newLat;
      const sp2 = Math.hypot(c.vx, c.vy);
      if (sp2 > maxV) { c.vx *= maxV / sp2; c.vy *= maxV / sp2; }
      if (newFwd < -120) { const f = -120 / newFwd; c.vx *= f; c.vy *= f; }
      c.drift = Math.abs(lat) > 70 || (inp.brake && fwd2 > 120) ? 1 : 0;
      c.x += c.vx * dt; c.y += c.vy * dt;
      // valla: rebote
      if (c.x < 34 || c.x > WORLD.w - 34) { c.x = Math.max(34, Math.min(WORLD.w - 34, c.x)); c.vx *= -0.45; if (Math.abs(c.vx) > 40) s.ev.push(['bump', Math.round(c.x), Math.round(c.y)]); }
      if (c.y < 34 || c.y > WORLD.h - 34) { c.y = Math.max(34, Math.min(WORLD.h - 34, c.y)); c.vy *= -0.45; if (Math.abs(c.vy) > 40) s.ev.push(['bump', Math.round(c.x), Math.round(c.y)]); }
      // vueltas
      const ni = nearest(C, c.x, c.y, c.idx).i;
      if (c.idx > M - 40 && ni < 40) {
        c.lap++;
        if (c.lap >= s.laps && c.fin == null) {
          c.fin = s.t; s.order.push(k);
          s.ev.push(['fin', k, s.order.length]);
        } else if (c.fin == null) s.ev.push(['lap', k, c.lap + 1]);
      } else if (c.idx < 40 && ni > M - 40) c.lap--;
      c.idx = ni;
    });
    // choques entre coches
    for (let i = 0; i < s.cars.length; i++) for (let j = i + 1; j < s.cars.length; j++) {
      const a = s.cars[i], b = s.cars[j];
      const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
      if (d > 0 && d < 28) {
        const nx = dx / d, ny = dy / d, push = (28 - d) / 2;
        a.x -= nx * push; a.y -= ny * push; b.x += nx * push; b.y += ny * push;
        const rel = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
        if (rel < 0) {
          a.vx += nx * rel * 0.8; a.vy += ny * rel * 0.8; b.vx -= nx * rel * 0.8; b.vy -= ny * rel * 0.8;
          if (rel < -60) s.ev.push(['bump', Math.round((a.x + b.x) / 2), Math.round((a.y + b.y) / 2)]);
        }
      }
    }
    // fin: todas las personas han llegado, o 25 s después del primero
    const humansDone = s.cars.every((c, k) => c.bot || c.fin != null);
    if (s.order.length && (humansDone || s.t - s.cars[s.order[0]].fin > 25)) {
      s.cars.forEach((c, k) => { if (c.fin == null) s.order.push(k); });
      s.over = true; s.phase = 'done';
      s.winner = s.order.find((k) => k < s.humans) ?? 0;
      s.fx = { id: s.v + 1, type: 'win', seat: s.winner, text: '¡Bandera a cuadros!', emoji: '🏁' };
    }
    return s;
  },

  snapshot(s) {
    const ev = s.ev || []; s.ev = [];
    const prog = (c) => (c.fin != null ? 1e6 - c.fin : c.lap * 10000 + c.idx);
    const rank = s.cars.map((c, k) => k).sort((a, b) => prog(s.cars[b]) - prog(s.cars[a]));
    return {
      t: +s.t.toFixed(2), ph: s.phase, laps: s.laps, track: s.track, rank,
      c: s.cars.map((c) => [Math.round(c.x), Math.round(c.y), +c.a.toFixed(3), c.lap, c.fin != null ? 1 : 0, c.off, c.drift, Math.round(Math.hypot(c.vx, c.vy))]),
      ev,
    };
  },

  bot() { return { type: 'noop' }; },

  // ---------- dibujo ----------
  onSnap(snap) { RT.push(snap); },

  render(el, s, ctx) {
    const nameOf = (k) => (k < s.humans ? ctx.players[k] : s.names[k]);
    if (s.over) {
      RT.stop();
      el.innerHTML = `<div class="podium">${s.order.map((k, i) => `
        <div class="prow p${i}" style="--pc:${PLAYER_COLORS[k % 6]}"><span class="ppos">${['🥇', '🥈', '🥉'][i] || i + 1 + 'º'}</span>
        <span class="avatar">${k < s.humans ? ctx.avatar(k) : '🤖'}</span><b>${esc(nameOf(k))}</b>
        <span class="ptime">${s.cars[k].fin != null ? s.cars[k].fin.toFixed(1) + ' s' : 'no terminó'}</span></div>`).join('')}</div>`;
      return;
    }
    el.innerHTML = `
      <div class="race-wrap"><canvas class="race"></canvas>
        <div class="race-hud"><span class="hud-pos">-</span><span class="hud-lap">Vuelta 1/${s.laps}</span></div>
        <div class="race-msg"></div>
      </div>
      <div class="pad">
        <div class="padl"><button data-k="left">◀</button><button data-k="right">▶</button></div>
        <div class="padr"><button data-k="brake" class="brake">🛑</button><button data-k="gas" class="gas">⛽</button></div>
      </div>`;
    RT.start(el, s, ctx, nameOf);
  },
};

// ---------- motor de dibujo en el móvil ----------
const RT = {
  buf: [], loop: null,
  push(snap) {
    this.buf.push({ at: performance.now(), s: snap });
    if (this.buf.length > 6) this.buf.shift();
    if (snap.ev) snap.ev.forEach((e) => this.event(e));
  },
  stop() { cancelAnimationFrame(this.loop); this.loop = null; if (this.ctx) this.ctx.sound('stopEngine'); },
  event(e) {
    if (!this.ctx) return;
    const { sound } = this.ctx;
    if (e[0] === 'go') { sound('start'); this.msg('¡YA! 🏁', 900); }
    if (e[0] === 'bump') { this.parts.push(...sparks(e[1], e[2])); sound('bump'); }
    if (e[0] === 'lap' && e[1] === this.me) { sound('special'); this.msg(e[2] === this.laps ? '¡Última vuelta! 🔔' : `Vuelta ${e[2]}`, 1300); }
    if (e[0] === 'fin' && e[1] === this.me) { sound('win'); this.msg(`¡Llegada! ${e[2]}º 🏁`, 3000); this.ctx.fx.confetti(120); }
  },
  msg(t, ms) {
    const m = this.el && this.el.querySelector('.race-msg');
    if (!m) return;
    m.textContent = t; m.classList.remove('show'); void m.offsetWidth; m.classList.add('show');
    clearTimeout(this.msgT); this.msgT = setTimeout(() => m.classList.remove('show'), ms);
  },
  start(el, s, ctx, nameOf) {
    this.stop();
    this.el = el; this.ctx = ctx; this.me = ctx.mySeat ?? -1; this.laps = s.laps; this.nameOf = nameOf; this.parts = [];
    this.n = s.n;
    const cv = el.querySelector('canvas.race');
    const g = cv.getContext('2d');
    this.track = makeTrackCanvas(s.track);
    this.marks = document.createElement('canvas');
    this.marks.width = WORLD.w; this.marks.height = WORLD.h;
    const mg = this.marks.getContext('2d');
    // mandos táctiles y teclado
    const input = { steer: 0, gas: 0, brake: 0 };
    const keys = { left: 0, right: 0, gas: 0, brake: 0 };
    let lastSent = '';
    const sync = () => {
      input.steer = keys.right - keys.left; input.gas = keys.gas; input.brake = keys.brake;
      const k = JSON.stringify(input);
      if (k !== lastSent) { lastSent = k; ctx.sendInput({ ...input }); }
    };
    el.querySelectorAll('.pad [data-k]').forEach((b) => {
      const k = b.dataset.k;
      const on = (e) => { e.preventDefault(); keys[k] = 1; b.classList.add('on'); sync(); try { navigator.vibrate && navigator.vibrate(8); } catch {} };
      const off = (e) => { e.preventDefault(); keys[k] = 0; b.classList.remove('on'); sync(); };
      b.addEventListener('pointerdown', on); b.addEventListener('pointerup', off); b.addEventListener('pointerleave', off); b.addEventListener('pointercancel', off);
      b.addEventListener('contextmenu', (e) => e.preventDefault());
    });
    const KEYMAP = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'gas', ArrowDown: 'brake', a: 'left', d: 'right', w: 'gas', s: 'brake' };
    const kd = (e) => { if (e.target && e.target.tagName === 'INPUT') return; if (KEYMAP[e.key] && el.isConnected) { keys[KEYMAP[e.key]] = 1; sync(); e.preventDefault(); } };
    const ku = (e) => { if (KEYMAP[e.key]) { keys[KEYMAP[e.key]] = 0; sync(); } };
    addEventListener('keydown', kd); addEventListener('keyup', ku);
    const resend = setInterval(() => { if (!el.isConnected) { clearInterval(resend); return; } ctx.sendInput({ ...input }); }, 400);

    let cam = null;
    const frame = () => {
      if (!cv.isConnected) { removeEventListener('keydown', kd); removeEventListener('keyup', ku); clearInterval(resend); ctx.sound('stopEngine'); return; }
      this.loop = requestAnimationFrame(frame);
      const W = cv.clientWidth, H = cv.clientHeight, dpr = Math.min(2, devicePixelRatio || 1);
      if (cv.width !== W * dpr) { cv.width = W * dpr; cv.height = H * dpr; }
      const snap = this.interp();
      if (!snap) return;
      const cars = snap.c;
      const meCar = cars[this.me] || cars[snap.rank[0]];
      // cámara que sigue a tu coche (algo adelantada)
      const zoom = Math.max(0.55, Math.min(1.25, W / 560));
      const lookX = meCar[0] + Math.cos(meCar[2]) * meCar[7] * 0.25, lookY = meCar[1] + Math.sin(meCar[2]) * meCar[7] * 0.25;
      cam = cam ? { x: cam.x + (lookX - cam.x) * 0.12, y: cam.y + (lookY - cam.y) * 0.12 } : { x: lookX, y: lookY };
      const hw = W / 2 / zoom, hh = H / 2 / zoom;
      cam.x = WORLD.w > hw * 2 ? Math.max(hw - 30, Math.min(WORLD.w - hw + 30, cam.x)) : WORLD.w / 2;
      cam.y = WORLD.h > hh * 2 ? Math.max(hh - 30, Math.min(WORLD.h - hh + 30, cam.y)) : WORLD.h / 2;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.fillStyle = '#2b8a3e'; g.fillRect(0, 0, W, H);
      g.save();
      g.translate(W / 2, H / 2); g.scale(zoom, zoom); g.translate(-cam.x, -cam.y);
      g.drawImage(this.track, 0, 0);
      // marcas de derrape
      cars.forEach((c) => {
        if (!c[6] || c[7] < 60) return;
        mg.fillStyle = c[5] ? 'rgba(90,60,30,.25)' : 'rgba(30,30,30,.28)';
        for (const s2 of [-1, 1]) {
          const wx = c[0] - Math.cos(c[2]) * 12 + Math.cos(c[2] + Math.PI / 2) * 8 * s2, wy = c[1] - Math.sin(c[2]) * 12 + Math.sin(c[2] + Math.PI / 2) * 8 * s2;
          mg.beginPath(); mg.arc(wx, wy, 3, 0, 7); mg.fill();
        }
        if (Math.random() < 0.4) this.parts.push({ x: c[0] - Math.cos(c[2]) * 16, y: c[1] - Math.sin(c[2]) * 16, vx: (Math.random() - 0.5) * 30, vy: (Math.random() - 0.5) * 30, life: 30, max: 30, kind: c[5] ? 'dirt' : 'smoke' });
      });
      cars.forEach((c) => { if (c[5] && c[7] > 50 && Math.random() < 0.5) this.parts.push({ x: c[0] - Math.cos(c[2]) * 14, y: c[1] - Math.sin(c[2]) * 14, vx: -Math.cos(c[2]) * 40 + (Math.random() - 0.5) * 40, vy: -Math.sin(c[2]) * 40 + (Math.random() - 0.5) * 40, life: 26, max: 26, kind: 'dirt' }); });
      g.drawImage(this.marks, 0, 0);
      // partículas
      this.parts = this.parts.filter((p) => {
        p.x += p.vx / 60; p.y += p.vy / 60; p.life--;
        const k = p.life / p.max;
        if (p.kind === 'spark') { g.fillStyle = `rgba(255,${180 + 70 * k | 0},60,${k})`; g.fillRect(p.x, p.y, 3, 3); }
        else { g.fillStyle = p.kind === 'dirt' ? `rgba(140,100,60,${k * 0.6})` : `rgba(200,200,200,${k * 0.5})`; g.beginPath(); g.arc(p.x, p.y, 4 + (1 - k) * 8, 0, 7); g.fill(); }
        return p.life > 0;
      });
      // coches (primero los de detrás)
      cars.map((c, k) => k).sort((a, b) => (a === this.me) - (b === this.me)).forEach((k) => drawCar(g, cars[k], PLAYER_COLORS[k % 6], k === this.me, k + 1, performance.now()));
      // nombres
      g.font = '700 13px "Baloo 2", system-ui'; g.textAlign = 'center';
      cars.forEach((c, k) => { const nm = this.nameOf(k) || ''; g.fillStyle = 'rgba(0,0,0,.55)'; const w = g.measureText(nm).width + 10; const ny = k === this.me ? 58 : 40; g.fillRect(c[0] - w / 2, c[1] - ny, w, 16); g.fillStyle = '#fff'; g.fillText(nm, c[0], c[1] - ny + 12); });
      g.restore();
      // minimapa
      drawMinimap(g, snap, W, this.me);
      // cuenta atrás
      if (snap.ph === 'count') {
        const n = Math.ceil(-snap.t);
        if (n !== this.lastCount && n >= 1 && n <= 3) { this.lastCount = n; ctx.sound('beep'); }
        g.font = `800 ${Math.min(W, H) * 0.3}px "Baloo 2", system-ui`; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.lineWidth = 10; g.strokeStyle = 'rgba(0,0,0,.5)'; g.fillStyle = ['#ffd43b', '#ff922b', '#fa5252'][n - 1] || '#fff';
        if (n >= 1 && n <= 3) { g.strokeText(n, W / 2, H / 2); g.fillText(n, W / 2, H / 2); }
      }
      // marcador
      const pos = snap.rank.indexOf(this.me) + 1;
      const hp = el.querySelector('.hud-pos'), hl = el.querySelector('.hud-lap');
      if (hp && this.me >= 0) { hp.textContent = `${pos}º / ${cars.length}`; hl.textContent = cars[this.me][4] ? '🏁 ¡Llegaste!' : `Vuelta ${Math.min(snap.laps, Math.max(1, cars[this.me][3] + 1))}/${snap.laps}`; }
      if (this.me >= 0) ctx.sound('engine:' + cars[this.me][7]);
    };
    this.loop = requestAnimationFrame(frame);
  },
  // posición suavizada entre las dos últimas fotos (con 100 ms de retraso)
  interp() {
    const b = this.buf;
    if (!b.length) return null;
    const t = performance.now() - 100;
    let i = b.length - 1;
    while (i > 0 && b[i - 1].at > t) i--;
    const A = b[Math.max(0, i - 1)], B = b[i];
    if (A === B || B.at <= A.at) return B.s;
    const u = Math.max(0, Math.min(1, (t - A.at) / (B.at - A.at)));
    return { ...B.s, c: B.s.c.map((c, k) => { const o = A.s.c[k] || c; return [o[0] + (c[0] - o[0]) * u, o[1] + (c[1] - o[1]) * u, o[2] + angDiff(o[2], c[2]) * u, c[3], c[4], c[5], c[6], c[7]]; }) };
  },
};

function sparks(x, y) {
  return Array.from({ length: 14 }, () => ({ x, y, vx: (Math.random() - 0.5) * 300, vy: (Math.random() - 0.5) * 300, life: 20, max: 20, kind: 'spark' }));
}

// el bólido: carrocería de competición dibujada una vez por color (sprite) + efectos en vivo
const SPRITES = {};
function carSprite(color, num) {
  const key = color + num;
  if (SPRITES[key]) return SPRITES[key];
  const S = 4, cv = document.createElement('canvas');
  cv.width = 56 * S; cv.height = 36 * S;
  const g = cv.getContext('2d');
  g.scale(S, S); g.translate(26, 18); // el morro mira a +x
  const dark = shadeHex(color, -0.55), mid = shadeHex(color, -0.25), light = shadeHex(color, 0.45);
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
  SPRITES[key] = cv;
  return cv;
}
export function drawCar(g, c, color, mine, num, t) {
  const [x, y, a] = c, v = c[7] || 0;
  g.save();
  g.translate(x, y); g.rotate(a);
  // luz de neón bajo el coche
  const neon = g.createRadialGradient(0, 0, 4, 0, 0, 30);
  neon.addColorStop(0, color); neon.addColorStop(1, 'rgba(0,0,0,0)');
  g.globalAlpha = mine ? 0.55 + 0.15 * Math.sin(t / 180) : 0.4; g.fillStyle = neon; g.beginPath(); g.ellipse(0, 0, 32, 20, 0, 0, 7); g.fill();
  g.globalAlpha = 1;
  // sombra
  g.fillStyle = 'rgba(0,0,0,.38)'; roundRect(g, -23, -10, 48, 24, 8); g.fill();
  // haces de los faros
  if (v > 20) {
    const beam = g.createLinearGradient(22, 0, 70, 0); beam.addColorStop(0, 'rgba(255,250,210,.35)'); beam.addColorStop(1, 'rgba(255,250,210,0)');
    g.fillStyle = beam; for (const sy of [-1, 1]) { g.beginPath(); g.moveTo(20, sy * 4.5); g.lineTo(68, sy * 15); g.lineTo(68, sy * -2); g.closePath(); g.fill(); }
  }
  // llamas del escape a toda velocidad
  if (v > 190) {
    const k = Math.min(1, (v - 190) / 140), len = 10 + k * 18 + Math.random() * 8;
    // estelas de velocidad
    g.strokeStyle = color; g.lineCap = 'round';
    for (const sy of [-9, 9]) { const tr = g.createLinearGradient(-22, 0, -22 - 40 * k, 0); tr.addColorStop(0, 'rgba(255,255,255,.5)'); tr.addColorStop(1, 'rgba(255,255,255,0)'); g.strokeStyle = tr; g.lineWidth = 2.5; g.beginPath(); g.moveTo(-22, sy); g.lineTo(-22 - 40 * k, sy); g.stroke(); }
    for (const sy of [-1.6, 1.6]) {
      const fl = g.createLinearGradient(-21, 0, -21 - len, 0);
      fl.addColorStop(0, '#fff'); fl.addColorStop(0.25, '#7cc4ff'); fl.addColorStop(0.6, '#ff8c1a'); fl.addColorStop(1, 'rgba(255,60,0,0)');
      g.fillStyle = fl; g.beginPath(); g.moveTo(-20, sy - 1.3); g.quadraticCurveTo(-21 - len * 0.6, sy - 2.5, -21 - len, sy); g.quadraticCurveTo(-21 - len * 0.6, sy + 2.5, -20, sy + 1.3); g.closePath(); g.fill();
    }
  }
  g.drawImage(carSprite(color, num), -26, -18, 56, 36);
  g.restore();
  // marca del tuyo: flecha que late
  if (mine) {
    const p = 1 + 0.12 * Math.sin(t / 160);
    g.save(); g.translate(x, y - 34); g.scale(p, p);
    g.fillStyle = '#fff'; g.strokeStyle = 'rgba(0,0,0,.6)'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(-7, -6); g.lineTo(7, -6); g.lineTo(0, 4); g.closePath(); g.stroke(); g.fill();
    g.restore();
  }
}
function roundRect(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function shadeHex(hex, k) {
  const n = parseInt(hex.slice(1), 16);
  const f = (v) => Math.max(0, Math.min(255, Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k)));
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
}

function drawMinimap(g, snap, W, me) {
  const C = CENTER[snap.track];
  const s = 110 / WORLD.w, ox = W - 120, oy = 10;
  g.save();
  g.fillStyle = 'rgba(0,0,0,.35)'; roundRect(g, ox - 6, oy - 4, 122, WORLD.h * s + 10, 10); g.fill();
  g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 4; g.lineJoin = 'round';
  g.beginPath(); C.forEach(([x, y], i) => (i ? g.lineTo(ox + x * s, oy + y * s) : g.moveTo(ox + x * s, oy + y * s))); g.closePath(); g.stroke();
  snap.c.forEach((c, k) => { g.fillStyle = PLAYER_COLORS[k % 6]; g.beginPath(); g.arc(ox + c[0] * s, oy + c[1] * s, k === me ? 5 : 3.5, 0, 7); g.fill(); if (k === me) { g.strokeStyle = '#fff'; g.lineWidth = 1.5; g.stroke(); } });
  g.restore();
}

// ---------- circuito dibujado una vez (fondo, carretera, bordillos, decorados) ----------
const TRACK_CACHE = {};
function makeTrackCanvas(id) {
  if (TRACK_CACHE[id]) return TRACK_CACHE[id];
  const cv = document.createElement('canvas');
  cv.width = WORLD.w; cv.height = WORLD.h;
  const g = cv.getContext('2d');
  const C = CENTER[id];
  const T = {
    jardin: { bg: ['#69db7c', '#40c057'], road: '#c9a66b', edge: '#8d6e63', curb: ['#fff', '#e03131'], deco: ['🌼', '🌷', '🍄', '🐞', '🐌', '🌻', '🪨', '🐝', '🌳', '🦋'] },
    cocina: { bg: ['#d9a066', '#b07b47'], road: '#5c5f66', edge: '#343a40', curb: ['#fff', '#1c7ed6'], deco: ['☕', '🥐', '🍳', '🍓', '🥄', '🍪', '🧀', '🍌', '🥛', '🍞'] },
    playa: { bg: ['#ffe8a1', '#fcc419'], road: '#d9b26b', edge: '#a07a40', curb: ['#fff', '#f76707'], deco: ['🐚', '🦀', '⛱️', '🏖️', '🌴', '⭐', '🪣', '🐢', '🍉', '🦞'] },
  }[id];
  // fondo con textura
  const bg = g.createRadialGradient(WORLD.w / 2, WORLD.h / 2, 100, WORLD.w / 2, WORLD.h / 2, 900);
  bg.addColorStop(0, T.bg[0]); bg.addColorStop(1, T.bg[1]);
  g.fillStyle = bg; g.fillRect(0, 0, WORLD.w, WORLD.h);
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  if (id === 'cocina') { g.strokeStyle = 'rgba(80,40,10,.18)'; g.lineWidth = 3; for (let y = 0; y < WORLD.h; y += 26) { g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= WORLD.w; x += 50) g.lineTo(x, y + Math.sin(x / 90 + y) * 5); g.stroke(); } }
  else for (let k = 0; k < 2500; k++) { g.fillStyle = id === 'playa' ? 'rgba(160,110,20,.15)' : 'rgba(20,90,30,.18)'; g.fillRect(rnd() * WORLD.w, rnd() * WORLD.h, 2, id === 'playa' ? 2 : 6); }
  if (id === 'playa') { g.fillStyle = '#4dabf7'; g.beginPath(); g.moveTo(0, WORLD.h); g.lineTo(0, 930); for (let x = 0; x <= WORLD.w; x += 40) g.lineTo(x, 940 + Math.sin(x / 60) * 12); g.lineTo(WORLD.w, WORLD.h); g.fill(); }
  const path = () => { g.beginPath(); C.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); };
  g.lineJoin = 'round'; g.lineCap = 'round';
  // sombra, bordillo a rayas, borde y asfalto
  path(); g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = HALF_W * 2 + 30; g.stroke();
  path(); g.strokeStyle = T.curb[0]; g.lineWidth = HALF_W * 2 + 18; g.stroke();
  path(); g.setLineDash([22, 22]); g.strokeStyle = T.curb[1]; g.lineWidth = HALF_W * 2 + 18; g.stroke(); g.setLineDash([]);
  path(); g.strokeStyle = T.edge; g.lineWidth = HALF_W * 2 + 4; g.stroke();
  path(); g.strokeStyle = T.road; g.lineWidth = HALF_W * 2; g.stroke();
  // línea central discontinua
  path(); g.setLineDash([26, 30]); g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 4; g.stroke(); g.setLineDash([]);
  // línea de meta a cuadros
  const [x0, y0] = C[0], [x1, y1] = C[1];
  const a = Math.atan2(y1 - y0, x1 - x0);
  g.save(); g.translate(x0, y0); g.rotate(a);
  for (let i = -HALF_W; i < HALF_W; i += 12) for (let j = 0; j < 3; j++) { g.fillStyle = ((i / 12 + j) | 0) % 2 ? '#fff' : '#111'; g.fillRect(-6 + j * 6 - 9, i, 6, 12); }
  g.restore();
  // decorados fuera de la carretera
  g.textAlign = 'center'; g.textBaseline = 'middle';
  for (let k = 0, placed = 0; k < 400 && placed < 46; k++) {
    const x = 40 + rnd() * (WORLD.w - 80), y = 40 + rnd() * (WORLD.h - 80);
    if (nearest(C, x, y).d < HALF_W + 50) continue;
    const size = 34 + rnd() * 50;
    g.font = `${size}px system-ui, 'Noto Color Emoji'`;
    g.save(); g.translate(x, y); g.rotate((rnd() - 0.5) * 0.8);
    g.fillStyle = '#000';
    g.globalAlpha = 0.22; g.fillText(T.deco[placed % T.deco.length], 6, 9);
    g.globalAlpha = 1; g.fillText(T.deco[placed % T.deco.length], 0, 0); g.restore();
    placed++;
  }
  // valla de madera alrededor
  g.lineWidth = 26; g.strokeStyle = '#8d5524'; g.strokeRect(13, 13, WORLD.w - 26, WORLD.h - 26);
  g.setLineDash([18, 14]); g.lineWidth = 8; g.strokeStyle = '#c08552'; g.strokeRect(13, 13, WORLD.w - 26, WORLD.h - 26); g.setLineDash([]);
  TRACK_CACHE[id] = cv;
  return cv;
}
