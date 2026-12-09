import { esc, PLAYER_COLORS } from '../util.js';
import { TRACKS, CUPS, HALF_W, geo, nearest, solid, trackCanvas } from './carrera-tracks.js';
import { drawVehicle, drawBox, drawProj, ITEMS, roundRect } from './carrera-draw.js';

// Mini Bólidos: carreras de vehículos en miniatura vistos desde arriba, todos a la vez y en tiempo real.
// Circuitos sobre la hierba, encima de mesas (¡cuidado con caerte!), con saltos, y en el agua con lanchas y motos de agua.
// Por el camino hay cajas sorpresa con objetos para lanzar. Se puede jugar un circuito suelto o una copa de 5 u 8.
// El anfitrión simula la física (step) y reparte "fotos" (snapshot) ~15 veces por segundo;
// cada móvil dibuja suavizando entre fotos y solo envía sus mandos (girar, acelerar, frenar, lanzar).

const BOT_NAMES = ['Turbo 🤖', 'Chispas 🤖', 'Rayo 🤖', 'Bujía 🤖', 'Pistón 🤖'];
const POINTS = [10, 8, 6, 5, 4, 3];
const VEH_NAME = { coche: '🏎️ coche', buggy: '🚙 buggy', lancha: '🚤 lancha', moto: '🛥️ moto de agua' };
const angDiff = (a, b) => { let d = b - a; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; };

// ---------- una carrera nueva sobre un circuito ----------
function startRace(s, track) {
  const G = geo(track), C = G.C, M = G.M;
  s.track = track; s.t = -3.6; s.phase = 'count'; s.order = []; s.proj = []; s.box = G.boxes.map(() => 0);
  const a0 = Math.atan2(C[1][1] - C[0][1], C[1][0] - C[0][0]);
  s.cars.forEach((c, k) => {
    const back = 8 + Math.floor(k / 2) * 5;
    const base = C[(M - back) % M];
    const side = (k % 2 ? 1 : -1) * 24;
    Object.assign(c, { x: base[0] - Math.sin(a0) * side, y: base[1] + Math.cos(a0) * side, a: a0, vx: 0, vy: 0, idx: (M - back) % M, lap: -1, fin: null, drift: 0, off: 0, air: 0, airT: 0, fall: 0, spin: 0, item: 0, shield: 0, boost: 0, botT: 0, safe: (M - back) % M });
  });
}

export default {
  id: 'carrera',
  name: 'Mini Bólidos',
  icon: '🏎️',
  color: '#fa5252',
  minPlayers: 1,
  maxPlayers: 6,
  realtime: true,
  blurb: 'Carreras en miniatura en tiempo real: hierba, mesas con saltos, la bañera… ¡y cajas sorpresa con cohetes, bombas y aceite!',
  options: [
    { id: 'modo', label: '🏆 Modo', type: 'choice', def: 'una', choices: [{ v: 'una', label: 'Un circuito' }, { v: 'copa5', label: 'Copa de 5' }, { v: 'copa8', label: 'Gran copa de 8' }] },
    { id: 'track', label: '🗺️ Circuito (si juegas uno)', type: 'choice', def: 'jardin', choices: Object.entries(TRACKS).map(([v, t]) => ({ v, label: t.name })) },
    { id: 'laps', label: '🔁 Vueltas', type: 'choice', def: 3, choices: [{ v: 2, label: '2' }, { v: 3, label: '3' }, { v: 5, label: '5' }, { v: 8, label: '8' }] },
    { id: 'items', label: '🎁 Objetos', type: 'choice', def: 'si', choices: [{ v: 'si', label: 'Sí' }, { v: 'no', label: 'No, carrera limpia' }] },
    { id: 'bots', label: '🤖 Pilotos de la máquina', type: 'choice', def: 3, choices: [{ v: 0, label: 'Ninguno' }, { v: 1, label: '1' }, { v: 2, label: '2' }, { v: 3, label: '3' }, { v: 5, label: 'Llenar' }] },
  ],
  rules: `
    <ol>
      <li>Cada jugador conduce desde su móvil, <b>todos a la vez</b>. Mandos: <b>◀ ▶</b> girar, <b>⛽</b> acelerar, <b>🛑</b> frenar o marcha atrás y el botón del <b>objeto</b> para lanzarlo. En ordenador: flechas y barra espaciadora.</li>
      <li><b>Circuitos</b>: en la hierba y la playa, si te sales vas más lento. En las <b>mesas</b> (desayuno, escritorio, taller, billar) si te sales <b>te caes</b> y vuelves un poco más atrás. Hay <b>rampas</b>: coge velocidad para saltar el hueco entre mesas. En el <b>agua</b> conduces una lancha o una moto de agua, que derrapan más.</li>
      <li>Cada circuito tiene su vehículo: coche, buggy, lancha o moto de agua.</li>
      <li><b>Cajas sorpresa ?</b>: 🚀 cohete que sigue la carretera, 💣 bomba que lanzas hacia delante, 🛢️ mancha de aceite que dejas detrás, ⚡ turbo y 🛡️ escudo. Si te dan, haces un trompo. Los que van detrás reciben mejores objetos.</li>
      <li>Cuidado con los obstáculos de cada circuito (tazas, patitos, bolas de billar…).</li>
      <li><b>Copa</b>: 5 u 8 circuitos seguidos. Puntos por carrera: 10, 8, 6, 5, 4, 3. Gana quien sume más.</li>
    </ol>`,

  setup(n, opts = {}) {
    const o = opts.options || {};
    const modo = CUPS[o.modo] ? o.modo : 'una';
    const list = modo === 'una' ? [TRACKS[o.track] ? o.track : 'jardin'] : CUPS[modo];
    const botsWanted = o.bots == null ? 3 : o.bots;
    const total = Math.min(6, n + botsWanted);
    const cars = Array.from({ length: total }, (_, k) => ({ bot: k >= n || (opts.local && k > 0), skill: 0.86 + Math.random() * 0.1 }));
    const s = { n: total, humans: n, laps: o.laps || 3, items: o.items !== 'no', cars, v: 0, ev: [], cup: { list, i: 0, pts: Array(total).fill(0), last: null }, names: cars.map((c, k) => (k >= n ? BOT_NAMES[(k - n) % BOT_NAMES.length] : null)) };
    startRace(s, list[0]);
    return s;
  },
  turnOf: () => null,
  isOver: (s) => !!s.over,
  action(s) { return s; }, // todo ocurre en tiempo real (step)

  // ---------- simulación (solo el anfitrión) ----------
  step(s, inputs, dt) {
    s.ev = s.ev || [];
    if (s.phase === 'inter') { // entre carreras de la copa
      s.interT -= dt;
      if (s.interT <= 0) { s.cup.i++; startRace(s, s.cup.list[s.cup.i]); s.ev.push(['track', s.track]); }
      return s;
    }
    const G = geo(s.track), C = G.C, M = G.M, T = G.T;
    const water = T.kind === 'agua';
    s.t += dt;
    if (s.phase === 'count' && s.t >= 0) { s.phase = 'race'; s.ev.push(['go']); }
    const n = s.cars.length;
    s.cars.forEach((c, k) => {
      let inp = inputs[k] || { steer: 0, gas: 0, brake: 0 };
      // los timers
      if (c.shield) c.shield = Math.max(0, c.shield - dt);
      if (c.boost) c.boost = Math.max(0, c.boost - dt);
      // cayéndose de la mesa: al terminar, vuelve a la carretera algo más atrás
      if (c.fall) {
        c.fall -= dt;
        if (c.fall <= 0) {
          c.fall = 0; const i = c.safe, q = C[(i + 1) % M];
          if (c.idx < 60 && i > M - 60) c.lap--; // vuelve a antes de la meta: esa vuelta no cuenta dos veces
          c.x = C[i][0]; c.y = C[i][1]; c.a = Math.atan2(q[1] - C[i][1], q[0] - C[i][0]); c.vx = c.vy = 0; c.idx = i; c.spin = 0; c.air = 0;
        }
        return;
      }
      if (c.bot || c.fin != null) {
        const look = C[(c.idx + 16) % M];
        let want = Math.atan2(look[1] - c.y, look[0] - c.x);
        // esquivar obstáculos y charcos que tiene delante
        for (const o of [...G.obs, ...s.proj.filter((p) => p.k === 2)]) {
          const dx = o.x - c.x, dy = o.y - c.y, d = Math.hypot(dx, dy);
          if (d > 150 || d < 1) continue;
          const ahead = Math.cos(angDiff(c.a, Math.atan2(dy, dx)));
          if (ahead < 0.8) continue;
          want += (angDiff(c.a, Math.atan2(dy, dx)) > 0 ? -1 : 1) * 0.5 * (1 - d / 150);
        }
        const d = angDiff(c.a, want);
        const speed = Math.hypot(c.vx, c.vy);
        inp = { steer: Math.max(-1, Math.min(1, d * 2.4)), gas: c.fin != null ? 0.4 : 1, brake: Math.abs(d) > 0.8 && speed > 200 ? 1 : 0, fire: c.fireN || 0 };
        if (c.item && c.fin == null && s.phase === 'race') { c.botT -= dt; if (c.botT <= 0) { c.fireN = (c.fireN || 0) + 1; inp.fire = c.fireN; } }
      }
      if (s.phase !== 'race') inp = { steer: 0, gas: 0, brake: 0, fire: inp.fire };
      // lanzar el objeto
      if ((inp.fire || 0) !== (c.lastFire || 0)) { c.lastFire = inp.fire || 0; if (c.item && s.phase === 'race' && !c.spin) useItem(s, c, k, G); }
      const speed = Math.hypot(c.vx, c.vy);
      const fwd = c.vx * Math.cos(c.a) + c.vy * Math.sin(c.a);
      // trompo: sin control unos instantes
      if (c.spin) { c.spin = Math.max(0, c.spin - dt); c.a += 11 * dt; c.vx *= 1 - 2.2 * dt; c.vy *= 1 - 2.2 * dt; inp = { steer: 0, gas: 0, brake: 0 }; }
      // en el aire: sigue recto, sin rozamiento
      if (c.air) {
        c.airT += dt;
        if (c.airT >= c.air) { c.air = 0; c.airT = 0; s.ev.push(['land', Math.round(c.x), Math.round(c.y)]); }
      } else c.a += inp.steer * (water ? 2.8 : 3.1) * Math.min(1, speed / 110) * Math.sign(fwd || 1) * dt;
      const near = nearest(C, c.x, c.y, c.idx);
      c.off = near.d > HALF_W ? 1 : 0;
      if (!c.air) {
        const offMax = water ? 210 : T.kind === 'mesa' ? 175 : (T.veh === 'buggy' ? 200 : 150);
        const maxV = (c.boost ? 470 : c.off ? offMax : water ? 320 : 340) * (c.bot ? c.skill : 1);
        let acc = 0;
        if (inp.gas) acc += (c.boost ? 900 : 560) * inp.gas;
        if (c.boost && !inp.gas) acc += 700;
        if (inp.brake) acc -= fwd > 20 ? 900 : 300;
        c.vx += Math.cos(c.a) * acc * dt; c.vy += Math.sin(c.a) * acc * dt;
        const fwd2 = c.vx * Math.cos(c.a) + c.vy * Math.sin(c.a);
        const lat = -c.vx * Math.sin(c.a) + c.vy * Math.cos(c.a);
        const grip = water ? (c.off ? 2.2 : 3.2) : c.off ? 4 : 7;
        const newLat = lat * Math.max(0, 1 - grip * dt);
        const newFwd = fwd2 * (1 - (c.off ? (water ? 0.9 : 1.6) : 0.35) * dt);
        c.vx = Math.cos(c.a) * newFwd - Math.sin(c.a) * newLat;
        c.vy = Math.sin(c.a) * newFwd + Math.cos(c.a) * newLat;
        const sp2 = Math.hypot(c.vx, c.vy);
        if (sp2 > maxV) { c.vx *= maxV / sp2; c.vy *= maxV / sp2; }
        if (newFwd < -120) { const f = -120 / newFwd; c.vx *= f; c.vy *= f; }
        c.drift = Math.abs(lat) > 70 || (inp.brake && fwd2 > 120) ? 1 : 0;
        // rampa: si vas rápido, saltas el hueco
        for (const r of G.ramps) {
          const i = ((near.i - r.from) % M + M) % M;
          if (i <= r.to - r.from && fwd2 > 60 && near.d < HALF_W + 10) {
                        // el salto te endereza hacia el otro lado y te da un empujón mínimo
            const land = C[r.land % M], from = C[((r.from % M) + M) % M];
            c.a = Math.atan2(land[1] - from[1], land[0] - from[0]);
            const sp = Math.max(Math.hypot(c.vx, c.vy), 230);
            c.vx = Math.cos(c.a) * sp; c.vy = Math.sin(c.a) * sp;
            c.air = (r.len + 120) / sp; c.airT = 0;
            s.ev.push(['jump', k]);
            break;
          }
        }
      }
      c.x += c.vx * dt; c.y += c.vy * dt;
      // ¿se ha caído de la mesa?
      if (!c.air) {
        const nn = nearest(C, c.x, c.y, c.idx);
        if (!solid(G, c.x, c.y, nn)) {
          c.fall = 1.3; let i = c.idx; for (let t = 0; t < 80 && G.gap[((i % M) + M) % M]; t++) i--;
          c.safe = ((i - 12) % M + M) % M;
          s.ev.push(['fall', k, Math.round(c.x), Math.round(c.y)]);
          return;
        }
        // obstáculos fijos: rebote
        for (const o of G.obs) {
          const dx = c.x - o.x, dy = c.y - o.y, d = Math.hypot(dx, dy), R = o.r + 13;
          if (d < R && d > 0) {
            const nx = dx / d, ny = dy / d; c.x = o.x + nx * R; c.y = o.y + ny * R;
            const vn = c.vx * nx + c.vy * ny;
            if (vn < 0) { c.vx -= 1.6 * vn * nx; c.vy -= 1.6 * vn * ny; if (vn < -60) s.ev.push(['bump', Math.round(c.x), Math.round(c.y)]); }
          }
        }
        // cajas sorpresa
        if (s.items && !c.item) G.boxes.forEach(([bx, by], b) => {
          if (s.box[b] || c.item || Math.hypot(c.x - bx, c.y - by) > 26) return;
          s.box[b] = 5; c.item = rollItem(s, k); c.botT = 0.8 + Math.random() * 2.5;
          s.ev.push(['item', k, c.item]);
        });
      }
      // valla del mundo
      const W = T.w, H = T.h, m = 34;
      if (c.x < m || c.x > W - m) { c.x = Math.max(m, Math.min(W - m, c.x)); c.vx *= -0.45; if (Math.abs(c.vx) > 40) s.ev.push(['bump', Math.round(c.x), Math.round(c.y)]); }
      if (c.y < m || c.y > H - m) { c.y = Math.max(m, Math.min(H - m, c.y)); c.vy *= -0.45; if (Math.abs(c.vy) > 40) s.ev.push(['bump', Math.round(c.x), Math.round(c.y)]); }
      // vueltas
      const ni = nearest(C, c.x, c.y, c.idx).i;
      if (c.idx > M - 40 && ni < 40) {
        c.lap++;
        if (c.lap >= s.laps && c.fin == null) { c.fin = s.t; s.order.push(k); s.ev.push(['fin', k, s.order.length]); } else if (c.fin == null) s.ev.push(['lap', k, c.lap + 1]);
      } else if (c.idx < 40 && ni > M - 40) c.lap--;
      c.idx = ni;
      if (!G.gap[ni] && nearest(C, c.x, c.y, ni).d < HALF_W) c.safe = ni;
    });
    s.box = s.box.map((b) => Math.max(0, b - dt));
    moveProj(s, G, dt);
    // choques entre vehículos (en el suelo)
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
      const a = s.cars[i], b = s.cars[j];
      if (a.fall || b.fall || !!a.air !== !!b.air) continue;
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
    // fin de la carrera: todas las personas han llegado, o 25 s después del primero
    const humansDone = s.cars.every((c) => c.bot || c.fin != null);
    if (s.order.length && (humansDone || s.t - s.cars[s.order[0]].fin > 25)) {
      const prog = (c) => c.lap * 10000 + c.idx;
      s.cars.map((c, k) => k).filter((k) => s.cars[k].fin == null).sort((a, b) => prog(s.cars[b]) - prog(s.cars[a])).forEach((k) => s.order.push(k));
      s.order.forEach((k, i) => { s.cup.pts[k] += POINTS[i] || 0; });
      s.cup.last = s.order.slice();
      s.ev.push(['done']);
      if (s.cup.i < s.cup.list.length - 1) { s.phase = 'inter'; s.interT = 9; return s; }
      // clasificación final: por puntos (en la copa) o por llegada
      const pos = (k) => s.cup.last.indexOf(k);
      s.final = s.cars.map((c, k) => k).sort((a, b) => s.cup.pts[b] - s.cup.pts[a] || pos(a) - pos(b));
      s.over = true; s.phase = 'done';
      s.winner = s.final.find((k) => k < s.humans) ?? 0;
      s.fx = { id: s.v + 1, type: 'win', seat: s.winner, text: s.cup.list.length > 1 ? '¡Campeón de la copa!' : '¡Bandera a cuadros!', emoji: s.cup.list.length > 1 ? '🏆' : '🏁' };
    }
    return s;
  },

  snapshot(s) {
    const ev = s.ev || []; s.ev = [];
    const prog = (c) => (c.fin != null ? 1e6 - c.fin : c.lap * 10000 + c.idx);
    const rank = s.cars.map((c, k) => k).sort((a, b) => prog(s.cars[b]) - prog(s.cars[a]));
    const snap = {
      t: +(s.t || 0).toFixed(2), ph: s.phase, laps: s.laps, track: s.track, rank,
      c: s.cars.map((c) => [Math.round(c.x), Math.round(c.y), +c.a.toFixed(3), c.lap, c.fin != null ? 1 : 0, c.off, c.drift, Math.round(Math.hypot(c.vx, c.vy)),
        c.air ? Math.round(Math.sin(Math.PI * Math.min(1, c.airT / c.air)) * 100) : 0, c.fall ? Math.round((1 - c.fall / 1.3) * 100) : 0, c.spin ? 1 : 0, c.item || 0, c.shield ? 1 : 0, c.boost ? 1 : 0]),
      o: (s.proj || []).map((p) => [p.k, Math.round(p.x), Math.round(p.y), +(p.a || 0).toFixed(2), p.k === 9 ? +(p.t / 0.6).toFixed(2) : 0]),
      b: (s.box || []).map((b) => (b ? 0 : 1)).join(''),
      cup: { i: s.cup.i, n: s.cup.list.length, pts: s.cup.pts },
      ev,
    };
    if (s.phase === 'inter') { snap.inter = Math.ceil(s.interT); snap.last = s.cup.last; snap.next = s.cup.list[s.cup.i + 1]; }
    return snap;
  },

  bot() { return { type: 'noop' }; },

  // ---------- dibujo ----------
  onSnap(snap) { RT.push(snap); },

  render(el, s, ctx) {
    const nameOf = (k) => (k < s.humans ? ctx.players[k] : s.names[k]);
    if (s.over) {
      RT.stop();
      const cup = s.cup && s.cup.list.length > 1;
      const order = s.final || s.order;
      el.innerHTML = `${cup ? `<div class="race-cuptitle">🏆 Clasificación de la copa · ${s.cup.list.length} circuitos</div>` : ''}<div class="podium">${order.map((k, i) => `
        <div class="prow p${i}" style="--pc:${PLAYER_COLORS[k % 6]}"><span class="ppos">${['🥇', '🥈', '🥉'][i] || i + 1 + 'º'}</span>
        <span class="avatar">${k < s.humans ? ctx.avatar(k) : '🤖'}</span><b>${esc(nameOf(k))}</b>
        <span class="ptime">${cup ? `${s.cup.pts[k]} pts` : s.cars[k].fin != null ? s.cars[k].fin.toFixed(1) + ' s' : 'no terminó'}</span></div>`).join('')}</div>`;
      return;
    }
    el.innerHTML = `
      <div class="race-wrap"><canvas class="race"></canvas>
        <div class="race-hud"><span class="hud-pos">-</span><span class="hud-lap">Vuelta 1/${s.laps}</span><span class="hud-cup"></span></div>
        <div class="race-msg"></div>
        <div class="race-cup" hidden></div>
        <div class="race-rotate"><div class="rotphone">📱</div><b>Gira el móvil</b><p>En horizontal los mandos quedan a los lados y se conduce mucho mejor.</p><button class="btn" data-rotok>Seguir en vertical</button></div>
      </div>
      <div class="pad">
        <div class="padl"><button data-k="left">◀</button><button data-k="right">▶</button></div>
        <div class="padr"><button data-k="fire" class="fire" ${s.items ? '' : 'hidden'}><span class="fire-ico"></span></button><button data-k="brake" class="brake">🛑</button><button data-k="gas" class="gas">⛽</button></div>
      </div>`;
    RT.start(el, s, ctx, nameOf);
  },
};

// ---------- objetos ----------
function rollItem(s, k) {
  // los de atrás reciben mejores cosas
  const prog = (c) => (c.fin != null ? 1e6 : c.lap * 10000 + c.idx);
  const rank = s.cars.map((c, i) => i).sort((a, b) => prog(s.cars[b]) - prog(s.cars[a])).indexOf(k);
  const back = rank / Math.max(1, s.cars.length - 1);
  const w = [0, 2 + back * 4, 3 - back * 1.5, 1 + back * 3, 2, 1.5 + back * 2];
  let r = Math.random() * w.reduce((a, b) => a + b, 0);
  for (let i = 1; i < w.length; i++) { r -= w[i]; if (r <= 0) return i; }
  return 3;
}
function useItem(s, c, k, G) {
  const it = c.item; c.item = 0;
  const ca = Math.cos(c.a), sa = Math.sin(c.a);
  if (it === 3) { c.boost = 1.5; s.ev.push(['boost', k]); }
  else if (it === 4) { c.shield = 7; s.ev.push(['shield', k]); }
  else if (it === 1) { s.proj.push({ k: 1, x: c.x + ca * 30, y: c.y + sa * 30, a: c.a, v: 600, t: 3, own: k, idx: c.idx }); s.ev.push(['fire', k, 1]); }
  else if (it === 2) { s.proj.push({ k: 2, x: c.x - ca * 34, y: c.y - sa * 34, a: c.a, t: 25, own: k }); s.ev.push(['fire', k, 2]); }
  else if (it === 5) { s.proj.push({ k: 5, x: c.x + ca * 30, y: c.y + sa * 30, a: c.a, vx: ca * 420 + c.vx * 0.5, vy: sa * 420 + c.vy * 0.5, t: 1.3, own: k }); s.ev.push(['fire', k, 5]); }
}
function hit(s, k, why) {
  const c = s.cars[k];
  if (c.fall || c.air) return false;
  if (c.shield) { c.shield = 0; s.ev.push(['block', k]); return true; }
  c.spin = 1.1; c.item = c.item && Math.random() < 0.5 ? 0 : c.item;
  s.ev.push(['hit', k, why]);
  return true;
}
function moveProj(s, G, dt) {
  const C = G.C, M = G.M;
  const keep = [];
  for (const p of s.proj) {
    p.t -= dt;
    if (p.k === 1) { // el cohete sigue la carretera
      const nn = nearest(C, p.x, p.y, p.idx); p.idx = nn.i;
      const tg = C[(nn.i + 10) % M];
      p.a += Math.max(-4 * dt, Math.min(4 * dt, angDiff(p.a, Math.atan2(tg[1] - p.y, tg[0] - p.x))));
      p.x += Math.cos(p.a) * p.v * dt; p.y += Math.sin(p.a) * p.v * dt;
      let done = p.t <= 0;
      for (const o of G.obs) if (Math.hypot(o.x - p.x, o.y - p.y) < o.r + 6) done = true;
      s.cars.forEach((c, k) => { if (!done && (k !== p.own || p.t < 2.6) && Math.hypot(c.x - p.x, c.y - p.y) < 26 && hit(s, k, 1)) done = true; });
      if (done) { keep.push({ k: 9, x: p.x, y: p.y, t: 0.6 }); s.ev.push(['boom', Math.round(p.x), Math.round(p.y), 0]); continue; }
    } else if (p.k === 2) { // aceite: el primero que lo pisa hace un trompo
      let used = false;
      s.cars.forEach((c, k) => { if (!used && (k !== p.own || p.t < 24) && Math.hypot(c.x - p.x, c.y - p.y) < 24 && hit(s, k, 2)) used = true; });
      if (used || p.t <= 0) continue;
    } else if (p.k === 5) { // bomba: vuela, rueda y explota
      p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 1 - 1.4 * dt; p.vy *= 1 - 1.4 * dt;
      if (p.t <= 0) {
        s.cars.forEach((c, k) => { if (Math.hypot(c.x - p.x, c.y - p.y) < 95) hit(s, k, 5); });
        keep.push({ k: 9, x: p.x, y: p.y, t: 0.6 }); s.ev.push(['boom', Math.round(p.x), Math.round(p.y), 1]);
        continue;
      }
    } else if (p.k === 9 && p.t <= 0) continue;
    keep.push(p);
  }
  s.proj = keep;
}

// ---------- motor de dibujo en el móvil ----------
const RT = {
  buf: [], loop: null,
  push(snap) {
    this.buf.push({ at: performance.now(), s: snap });
    if (this.buf.length > 6) this.buf.shift();
    if (snap.ev) snap.ev.forEach((e) => this.event(e));
  },
  stop() { cancelAnimationFrame(this.loop); this.loop = null; if (this.ctx) this.ctx.sound('stopEngine'); orient(false); },
  event(e) {
    if (!this.ctx) return;
    const { sound } = this.ctx, me = this.me;
    const [t, k] = e;
    if (t === 'go') { sound('start'); this.msg('¡YA! 🏁', 900); }
    if (t === 'bump') { this.parts && this.parts.push(...burst(e[1], e[2], 'spark', 14)); sound('bump'); }
    if (t === 'lap' && k === me) { sound('special'); this.msg(e[2] === this.laps ? '¡Última vuelta! 🔔' : `Vuelta ${e[2]}`, 1300); }
    if (t === 'fin' && k === me) { sound('win'); this.msg(`¡Llegada! ${e[2]}º 🏁`, 3000); this.ctx.fx.confetti(120); }
    if (t === 'jump') { if (k === me) { sound('whoosh'); this.msg('¡Salto! 🚀', 700); } }
    if (t === 'land') this.parts && this.parts.push(...burst(e[1], e[2], 'dust', 10));
    if (t === 'fall') { if (k === me) { sound('bad'); this.msg('¡Te caíste! 😵', 1200); } }
    if (t === 'item' && k === me) { sound('coin'); this.roll = performance.now(); }
    if (t === 'fire') sound(e[2] === 2 ? 'splash' : 'launch');
    if (t === 'boom') { sound('boom'); this.parts && this.parts.push(...burst(e[1], e[2], 'spark', 30)); if (this.ctx.fx.shake && e[3]) this.ctx.fx.shake(); }
    if (t === 'hit' && k === me) { this.msg(['', '¡Cohetazo! 💥', '¡Aceite! 🌀', '', '', '¡Bomba! 💥'][e[2]] || '¡Ay!', 1100); try { navigator.vibrate && navigator.vibrate(120); } catch {} }
    if (t === 'block' && k === me) { sound('clang'); this.msg('¡Escudo! 🛡️', 900); }
    if (t === 'boost' && k === me) { sound('whoosh'); this.msg('¡Turbo! ⚡', 800); }
    if (t === 'track') { sound('special'); }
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
    this.n = s.n; this.curTrack = null;
    const cv = el.querySelector('canvas.race');
    const g = cv.getContext('2d');
    // en horizontal se conduce mejor: se gira la pantalla (o se pide girar el móvil)
    orient(true);
    const wrap = el.querySelector('.race-wrap');
    if (S_ROT.ok) wrap.classList.add('rot-ok');
    const rb = el.querySelector('[data-rotok]');
    if (rb) rb.onclick = () => { S_ROT.ok = true; wrap.classList.add('rot-ok'); orient(false); };
    // mandos táctiles y teclado
    const input = { steer: 0, gas: 0, brake: 0, fire: 0 };
    const keys = { left: 0, right: 0, gas: 0, brake: 0 };
    let lastSent = '';
    const sync = () => {
      input.steer = keys.right - keys.left; input.gas = keys.gas; input.brake = keys.brake;
      const k = JSON.stringify(input);
      if (k !== lastSent) { lastSent = k; ctx.sendInput({ ...input }); }
    };
    const fire = () => { input.fire++; sync(); };
    el.querySelectorAll('.pad [data-k]').forEach((b) => {
      const k = b.dataset.k;
      const on = (e) => { e.preventDefault(); if (k === 'fire') fire(); else keys[k] = 1; b.classList.add('on'); sync(); try { navigator.vibrate && navigator.vibrate(8); } catch {} };
      const off = (e) => { e.preventDefault(); if (k !== 'fire') keys[k] = 0; b.classList.remove('on'); sync(); };
      b.addEventListener('pointerdown', on); b.addEventListener('pointerup', off); b.addEventListener('pointerleave', off); b.addEventListener('pointercancel', off);
      b.addEventListener('contextmenu', (e) => e.preventDefault());
    });
    const KEYMAP = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'gas', ArrowDown: 'brake', a: 'left', d: 'right', w: 'gas', s: 'brake' };
    const kd = (e) => { if (e.target && e.target.tagName === 'INPUT') return; if (!el.isConnected) return; if (e.key === ' ' || e.key === 'Enter') { if (!e.repeat) fire(); e.preventDefault(); return; } if (KEYMAP[e.key]) { keys[KEYMAP[e.key]] = 1; sync(); e.preventDefault(); } };
    const ku = (e) => { if (KEYMAP[e.key]) { keys[KEYMAP[e.key]] = 0; sync(); } };
    addEventListener('keydown', kd); addEventListener('keyup', ku);
    const resend = setInterval(() => { if (!el.isConnected) { clearInterval(resend); return; } ctx.sendInput({ ...input }); }, 400);
    const fireIco = el.querySelector('.fire-ico'), fireBtn = el.querySelector('.pad .fire'), cupBox = el.querySelector('.race-cup');
    const hp = el.querySelector('.hud-pos'), hl = el.querySelector('.hud-lap'), hc = el.querySelector('.hud-cup');
    let cam = null, lastItem = -1, lastInter = null;
    const frame = () => {
      if (!cv.isConnected) { removeEventListener('keydown', kd); removeEventListener('keyup', ku); clearInterval(resend); ctx.sound('stopEngine'); orient(false); return; }
      this.loop = requestAnimationFrame(frame);
      const W = cv.clientWidth, H = cv.clientHeight, dpr = Math.min(2, devicePixelRatio || 1);
      if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
      const snap = this.interp();
      if (!snap) return;
      const now = performance.now();
      // circuito nuevo (copa): fondo y marcas nuevas
      if (snap.track !== this.curTrack) {
        this.curTrack = snap.track; this.G = geo(snap.track); this.track = trackCanvas(snap.track);
        this.marks = document.createElement('canvas'); this.marks.width = this.G.T.w; this.marks.height = this.G.T.h; this.mg = this.marks.getContext('2d');
        cam = null; this.parts = [];
        const T = this.G.T;
        if (snap.ph === 'count') this.msg(`${T.name}`, 1800);
        if (hc) hc.textContent = snap.cup.n > 1 ? `🏆 ${snap.cup.i + 1}/${snap.cup.n} · ${VEH_NAME[T.veh]}` : VEH_NAME[T.veh];
      }
      const G = this.G, T = G.T, mg = this.mg, water = T.kind === 'agua';
      const cars = snap.c;
      const meCar = cars[this.me] || cars[snap.rank[0]];
      // cámara que sigue a tu vehículo (algo adelantada)
      const zoom = Math.max(0.7, Math.min(1.25, W / 430));
      const lookX = meCar[0] + Math.cos(meCar[2]) * meCar[7] * 0.25, lookY = meCar[1] + Math.sin(meCar[2]) * meCar[7] * 0.25;
      cam = cam ? { x: cam.x + (lookX - cam.x) * 0.12, y: cam.y + (lookY - cam.y) * 0.12 } : { x: lookX, y: lookY };
      const hw = W / 2 / zoom, hh = H / 2 / zoom;
      cam.x = T.w > hw * 2 ? Math.max(hw - 30, Math.min(T.w - hw + 30, cam.x)) : T.w / 2;
      cam.y = T.h > hh * 2 ? Math.max(hh - 30, Math.min(T.h - hh + 30, cam.y)) : T.h / 2;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.fillStyle = water ? '#1971c2' : T.kind === 'mesa' ? '#2b1d10' : '#2b8a3e'; g.fillRect(0, 0, W, H);
      g.save();
      g.translate(W / 2, H / 2); g.scale(zoom, zoom); g.translate(-cam.x, -cam.y);
      g.drawImage(this.track, 0, 0);
      // destellos del agua
      if (water) { g.strokeStyle = 'rgba(255,255,255,.25)'; g.lineWidth = 2; for (let i = 0; i < 26; i++) { const x = ((i * 397 + now * 0.02) % T.w), y = (i * 251) % T.h; g.beginPath(); g.arc(x, y + Math.sin(now / 600 + i) * 6, 12, Math.PI * 1.15, Math.PI * 1.85); g.stroke(); } }
      // marcas de derrape (o espuma en el agua)
      cars.forEach((c) => {
        if (c[8] || c[9]) return;
        if (water) { if (c[7] > 60 && Math.random() < 0.7) this.parts.push({ x: c[0] - Math.cos(c[2]) * 18, y: c[1] - Math.sin(c[2]) * 18, vx: (Math.random() - 0.5) * 30, vy: (Math.random() - 0.5) * 30, life: 40, max: 40, kind: 'foam' }); return; }
        if (!c[6] || c[7] < 60) return;
        mg.fillStyle = c[5] ? 'rgba(90,60,30,.25)' : 'rgba(30,30,30,.28)';
        for (const s2 of [-1, 1]) { const wx = c[0] - Math.cos(c[2]) * 12 + Math.cos(c[2] + Math.PI / 2) * 8 * s2, wy = c[1] - Math.sin(c[2]) * 12 + Math.sin(c[2] + Math.PI / 2) * 8 * s2; mg.beginPath(); mg.arc(wx, wy, 3, 0, 7); mg.fill(); }
        if (Math.random() < 0.4) this.parts.push({ x: c[0] - Math.cos(c[2]) * 16, y: c[1] - Math.sin(c[2]) * 16, vx: (Math.random() - 0.5) * 30, vy: (Math.random() - 0.5) * 30, life: 30, max: 30, kind: c[5] ? 'dirt' : 'smoke' });
      });
      if (!water) g.drawImage(this.marks, 0, 0);
      // cajas sorpresa
      if (snap.b) G.boxes.forEach(([x, y], i) => { if (snap.b[i] === '1') drawBox(g, x, y, now); });
      // aceite en el suelo (debajo de los coches)
      (snap.o || []).forEach((o) => { if (o[0] === 2) drawProj(g, o, now); });
      // partículas
      this.parts = this.parts.filter((p) => {
        p.x += p.vx / 60; p.y += p.vy / 60; p.life--;
        const k = p.life / p.max;
        if (p.kind === 'spark') { g.fillStyle = `rgba(255,${180 + 70 * k | 0},60,${k})`; g.fillRect(p.x, p.y, 3, 3); }
        else { g.fillStyle = p.kind === 'foam' ? `rgba(255,255,255,${k * 0.7})` : p.kind === 'dirt' || p.kind === 'dust' ? `rgba(140,100,60,${k * 0.6})` : `rgba(200,200,200,${k * 0.5})`; g.beginPath(); g.arc(p.x, p.y, 4 + (1 - k) * 8, 0, 7); g.fill(); }
        return p.life > 0;
      });
      // vehículos: primero los que se caen, luego los del suelo y por encima los que saltan
      const order = cars.map((c, k) => k).sort((a, b) => (cars[b][9] - cars[a][9]) || (cars[a][8] - cars[b][8]) || ((a === this.me) - (b === this.me)));
      order.forEach((k) => drawVehicle(g, cars[k], PLAYER_COLORS[k % 6], k === this.me, k + 1, now, T.veh));
      // cohetes, bombas y explosiones
      (snap.o || []).forEach((o) => { if (o[0] !== 2) drawProj(g, o, now); });
      // nombres
      g.font = '700 13px "Baloo 2", system-ui'; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
      cars.forEach((c, k) => { if (c[9] > 50) return; const nm = this.nameOf(k) || ''; const ny = (k === this.me ? 58 : 40) + c[8] * 0.15; g.fillStyle = 'rgba(0,0,0,.55)'; const w = g.measureText(nm).width + 10; g.fillRect(c[0] - w / 2, c[1] - ny, w, 16); g.fillStyle = '#fff'; g.fillText(nm, c[0], c[1] - ny + 12); });
      g.restore();
      drawMinimap(g, snap, W, this.me, G);
      // cuenta atrás
      if (snap.ph === 'count') {
        const n = Math.ceil(-snap.t);
        if (n !== this.lastCount && n >= 1 && n <= 3) { this.lastCount = n; ctx.sound('beep'); }
        g.font = `800 ${Math.min(W, H) * 0.3}px "Baloo 2", system-ui`; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.lineWidth = 10; g.strokeStyle = 'rgba(0,0,0,.5)'; g.fillStyle = ['#ffd43b', '#ff922b', '#fa5252'][n - 1] || '#fff';
        if (n >= 1 && n <= 3) { g.strokeText(n, W / 2, H / 2); g.fillText(n, W / 2, H / 2); }
      }
      // marcador y objeto
      const pos = snap.rank.indexOf(this.me) + 1;
      if (hp && this.me >= 0) { hp.textContent = `${pos}º / ${cars.length}`; hl.textContent = cars[this.me][4] ? '🏁 ¡Llegaste!' : `Vuelta ${Math.min(snap.laps, Math.max(1, cars[this.me][3] + 1))}/${snap.laps}`; }
      if (fireIco && this.me >= 0) {
        const it = cars[this.me][11];
        const rolling = this.roll && now - this.roll < 700;
        const show = rolling ? ITEMS[1 + Math.floor(now / 70) % 5].e : it ? ITEMS[it].e : '🎁';
        if (show !== lastItem) { lastItem = show; fireIco.textContent = show; fireBtn.classList.toggle('has', !!it); }
      }
      // entre carreras: clasificación de la copa
      if (snap.ph === 'inter') {
        if (lastInter !== snap.inter) {
          lastInter = snap.inter;
          const rows = snap.cup.pts.map((p, k) => k).sort((a, b) => snap.cup.pts[b] - snap.cup.pts[a]);
          const nx = TRACKS[snap.next];
          cupBox.hidden = false;
          cupBox.innerHTML = `<b>🏆 Copa · carrera ${snap.cup.i + 1} de ${snap.cup.n}</b>
            <ol>${rows.map((k) => `<li style="--pc:${PLAYER_COLORS[k % 6]}"><span>${esc(this.nameOf(k) || '')}</span><i>${snap.last ? `${snap.last.indexOf(k) + 1}º · ` : ''}+${POINTS[snap.last.indexOf(k)] || 0}</i><b>${snap.cup.pts[k]}</b></li>`).join('')}</ol>
            <p>Siguiente: <b>${nx.name}</b> con ${VEH_NAME[nx.veh]} · en ${snap.inter} s</p>`;
        }
      } else if (!cupBox.hidden) { cupBox.hidden = true; lastInter = null; }
      if (this.me >= 0) ctx.sound('engine:' + (snap.ph === 'inter' ? 0 : cars[this.me][7]));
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
    if (A === B || B.at <= A.at || A.s.track !== B.s.track) return B.s;
    const u = Math.max(0, Math.min(1, (t - A.at) / (B.at - A.at)));
    return { ...B.s, c: B.s.c.map((c, k) => { const o = A.s.c[k] || c; if (Math.hypot(c[0] - o[0], c[1] - o[1]) > 200) return c; const r = c.slice(); r[0] = o[0] + (c[0] - o[0]) * u; r[1] = o[1] + (c[1] - o[1]) * u; r[2] = o[2] + angDiff(o[2], c[2]) * u; r[8] = o[8] + (c[8] - o[8]) * u; r[9] = o[9] + (c[9] - o[9]) * u; return r; }) };
  },
};

// ---------- pantalla en horizontal durante la carrera ----------
const S_ROT = { ok: false, on: false };
function orient(on) {
  if (S_ROT.on === on) return;
  S_ROT.on = on;
  document.body.classList.toggle('in-race', on);
  if (on && S_ROT.ok) return; // eligió jugar en vertical
  try {
    const C = globalThis.Capacitor;
    const P = C && C.isNativePlatform && C.isNativePlatform() && ((C.Plugins && C.Plugins.ScreenOrientation) || (C.registerPlugin && C.registerPlugin('ScreenOrientation')));
    if (P) { (on ? P.lock({ orientation: 'landscape' }) : P.unlock()).catch(() => {}); return; }
    const so = globalThis.screen && screen.orientation;
    if (so) { if (on) so.lock && so.lock('landscape').catch(() => {}); else so.unlock && so.unlock(); }
  } catch { /* sin giro automático: se muestra el aviso */ }
}

function burst(x, y, kind, n) {
  return Array.from({ length: n }, () => ({ x, y, vx: (Math.random() - 0.5) * (kind === 'spark' ? 300 : 120), vy: (Math.random() - 0.5) * (kind === 'spark' ? 300 : 120), life: 20, max: 20, kind }));
}

function drawMinimap(g, snap, W, me, G) {
  const C = G.C, T = G.T;
  const s = 110 / T.w, ox = W - 120, oy = 10;
  g.save();
  g.fillStyle = 'rgba(0,0,0,.35)'; roundRect(g, ox - 6, oy - 4, 122, T.h * s + 10, 10); g.fill();
  g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 4; g.lineJoin = 'round';
  g.beginPath(); C.forEach(([x, y], i) => (i ? g.lineTo(ox + x * s, oy + y * s) : g.moveTo(ox + x * s, oy + y * s))); g.closePath(); g.stroke();
  g.strokeStyle = 'rgba(250,82,82,.9)'; g.lineWidth = 4;
  for (const r of G.ramps) { const a = C[((r.to % G.M) + G.M) % G.M], b = C[r.land % G.M]; g.beginPath(); g.moveTo(ox + a[0] * s, oy + a[1] * s); g.lineTo(ox + b[0] * s, oy + b[1] * s); g.stroke(); }
  snap.c.forEach((c, k) => { g.fillStyle = PLAYER_COLORS[k % 6]; g.beginPath(); g.arc(ox + c[0] * s, oy + c[1] * s, k === me ? 5 : 3.5, 0, 7); g.fill(); if (k === me) { g.strokeStyle = '#fff'; g.lineWidth = 1.5; g.stroke(); } });
  g.restore();
}

// para las pruebas y la vista previa de los vehículos
export { drawVehicle as drawCar };
