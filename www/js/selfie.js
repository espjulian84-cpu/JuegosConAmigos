// Selfi para la ficha: cámara frontal, cuenta atrás, y la foto se transforma de forma graciosa
// (cabezón, ojos saltones, remolino…, con gafas, corona, nariz de payaso…). Devuelve una foto
// pequeña (JPEG de 112 px) que se usa en lugar del emoticono.

const OUT = 112, WORK = 256;
export const PHOTO_RE = /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/;
export const validPhoto = (p) => typeof p === 'string' && p.length < 16000 && PHOTO_RE.test(p);

// ---------- deformaciones: para cada píxel de destino, de dónde se coge en la foto ----------
const bulge = (cx, cy, R, k) => (x, y, t) => {
  const dx = x - cx, dy = y - cy, r = Math.hypot(dx, dy);
  if (r >= R) return [x, y];
  const f = Math.pow(r / R, 1 + k * t) / (r / R || 1);
  return [cx + dx * f, cy + dy * f];
};
const pinch = (cx, cy, R, k) => (x, y, t) => {
  const dx = x - cx, dy = y - cy, r = Math.hypot(dx, dy);
  if (r >= R) return [x, y];
  const f = Math.pow(r / R, 1 - 0.55 * k * t) / (r / R || 1);
  return [cx + dx * f, cy + dy * f];
};
const swirl = (cx, cy, R, k) => (x, y, t) => {
  const dx = x - cx, dy = y - cy, r = Math.hypot(dx, dy);
  if (r >= R) return [x, y];
  const a = k * t * (1 - r / R) ** 2, c = Math.cos(a), s = Math.sin(a);
  return [cx + dx * c - dy * s, cy + dx * s + dy * c];
};
const chain = (...fs) => (x, y, t) => fs.reduce(([a, b], f) => f(a, b, t), [x, y]);
const W = WORK;
// Efectos suaves: graciosos, pero que se te siga reconociendo
const EFFECTS = [
  { name: 'Cabezón', map: bulge(W * 0.5, W * 0.45, W * 0.48, 0.55) },
  { name: 'Ojos saltones', map: chain(bulge(W * 0.38, W * 0.42, W * 0.13, 0.75), bulge(W * 0.62, W * 0.42, W * 0.13, 0.75)) },
  { name: 'Bocazas', map: bulge(W * 0.5, W * 0.68, W * 0.2, 0.7) },
  { name: 'Cara de pera', map: chain(pinch(W * 0.5, W * 0.3, W * 0.3, 0.45), bulge(W * 0.5, W * 0.72, W * 0.3, 0.45)) },
  { name: 'Mareado', map: swirl(W * 0.5, W * 0.5, W * 0.5, 1.1) },
  { name: 'Narizotas', map: bulge(W * 0.5, W * 0.55, W * 0.16, 0.8) },
  { name: 'Mofletes', map: chain(bulge(W * 0.33, W * 0.6, W * 0.16, 0.6), bulge(W * 0.67, W * 0.6, W * 0.16, 0.6)) },
];
const TINTS = [
  { name: '', f: '' }, { name: '', f: '' }, { name: '', f: '' },
  { name: 'marciano', f: 'hue-rotate(95deg) saturate(1.6)' },
  { name: 'pitufo', f: 'hue-rotate(190deg) saturate(1.5)' },
  { name: 'de cómic', f: 'contrast(1.6) saturate(1.8)' },
];
// adornos: emoji colocado en la cara (x, y, tamaño en fracción del lado; rot en grados)
const DECOS = [
  { name: 'con gafas', e: '🕶️', x: 0.5, y: 0.43, s: 0.5 },
  { name: 'con corona', e: '👑', x: 0.5, y: 0.1, s: 0.38 },
  { name: 'de payaso', draw: (g, S) => { g.fillStyle = '#ff2d2d'; g.beginPath(); g.arc(S * 0.5, S * 0.57, S * 0.075, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.7)'; g.beginPath(); g.arc(S * 0.48, S * 0.55, S * 0.02, 0, 7); g.fill(); } },
  { name: 'con bigote', draw: (g, S) => { g.fillStyle = '#2b1a0e'; g.beginPath(); const y = S * 0.64; g.moveTo(S * 0.5, y - S * 0.02); g.bezierCurveTo(S * 0.42, y - S * 0.07, S * 0.3, y - S * 0.03, S * 0.27, y + S * 0.03); g.bezierCurveTo(S * 0.34, y, S * 0.42, y + S * 0.03, S * 0.5, y + S * 0.01); g.bezierCurveTo(S * 0.58, y + S * 0.03, S * 0.66, y, S * 0.73, y + S * 0.03); g.bezierCurveTo(S * 0.7, y - S * 0.03, S * 0.58, y - S * 0.07, S * 0.5, y - S * 0.02); g.fill(); } },
  { name: 'con orejas de gato', e: '🐱', ears: true },
  { name: 'de fiesta', e: '🥳', x: 0.5, y: 0.06, s: 0.3, hat: true },
  { name: 'con chistera', e: '🎩', x: 0.5, y: 0.08, s: 0.4 },
  { name: 'enamorado', e: '😍', hearts: true },
];
const pick = (a) => a[Math.floor(Math.random() * a.length)];

function drawDeco(g, d, S, t) {
  if (!d || t <= 0) return;
  g.save();
  g.globalAlpha = Math.min(1, t);
  const pop = 0.6 + 0.4 * Math.min(1, t) + (t < 1 ? 0.15 * Math.sin(t * Math.PI) : 0);
  g.textAlign = 'center'; g.textBaseline = 'middle';
  if (d.draw) { g.translate(S / 2, S / 2); g.scale(pop, pop); g.translate(-S / 2, -S / 2); d.draw(g, S); }
  else if (d.ears) {
    g.fillStyle = '#ff9ec7'; g.strokeStyle = '#333'; g.lineWidth = S * 0.02;
    [[0.24, -1], [0.76, 1]].forEach(([x, s]) => { g.beginPath(); g.moveTo(S * (x - 0.1), S * 0.22); g.lineTo(S * (x + 0.02 * s), S * (0.22 - 0.2 * pop)); g.lineTo(S * (x + 0.1), S * 0.2); g.closePath(); g.fill(); g.stroke(); });
  } else if (d.hearts) {
    g.font = `${S * 0.14 * pop}px sans-serif`;
    [[0.38, 0.42], [0.62, 0.42]].forEach(([x, y]) => g.fillText('❤️', S * x, S * y));
  } else {
    g.font = `${S * d.s * pop}px sans-serif`;
    g.fillText(d.e, S * d.x, S * d.y);
  }
  g.restore();
}

// Pinta un fotograma de la transformación (t de 0 a 1) en el lienzo de salida
function frame(src, out, fxc, t) {
  const S = WORK, g = out.getContext('2d');
  const sd = src.getContext('2d').getImageData(0, 0, S, S).data;
  const img = g.createImageData(S, S), d = img.data;
  const m = fxc.eff.map;
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    let [u, v] = m(x + 0.5, y + 0.5, t);
    u = Math.max(0, Math.min(S - 1, u | 0)); v = Math.max(0, Math.min(S - 1, v | 0));
    const i = (y * S + x) * 4, j = (v * S + u) * 4;
    d[i] = sd[j]; d[i + 1] = sd[j + 1]; d[i + 2] = sd[j + 2]; d[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  if (fxc.tint.f && t > 0) {
    g.save(); g.globalAlpha = 0.45 * Math.min(1, t); g.filter = fxc.tint.f; g.drawImage(out, 0, 0); g.restore();
  }
  drawDeco(g, fxc.deco, S, (t - 0.55) / 0.45);
}

const label = (f) => `¡${[f.eff.name, f.tint.name, f.deco ? f.deco.name : ''].filter(Boolean).join(' ')}!`;
const randomFx = (prev) => {
  let f;
  do f = { eff: pick(EFFECTS), tint: pick(TINTS), deco: Math.random() < 0.85 ? pick(DECOS) : null };
  while (prev && f.eff === prev.eff && f.deco === prev.deco);
  return f;
};

function toPhoto(canvas) {
  const o = document.createElement('canvas'); o.width = o.height = OUT;
  o.getContext('2d').drawImage(canvas, 0, 0, OUT, OUT);
  let q = 0.72, url = o.toDataURL('image/jpeg', q);
  while (url.length > 14000 && q > 0.3) { q -= 0.1; url = o.toDataURL('image/jpeg', q); }
  return url;
}

// Abre la cámara. onDone(fotoDataURL) al aceptar; no se llama si se cancela.
export function openSelfie(onDone, { sound = () => {} } = {}) {
  const d = document.createElement('div');
  d.className = 'modal selfie';
  d.innerHTML = `<div class="sheet">
    <h3>📸 ¡Hazte un selfi!</h3>
    <div class="sfbox"><video class="sfvid" playsinline autoplay muted></video><canvas class="sfcan" width="${WORK}" height="${WORK}"></canvas><div class="sfring"></div><div class="sfcount"></div></div>
    <p class="sflabel">Pon la cara dentro del círculo</p>
    <div class="sfbtns"></div>
    <input type="file" accept="image/*" capture="user" class="sffile" hidden>
  </div>`;
  document.body.appendChild(d);
  const vid = d.querySelector('.sfvid'), can = d.querySelector('.sfcan'), lab = d.querySelector('.sflabel'), btns = d.querySelector('.sfbtns'), cnt = d.querySelector('.sfcount'), file = d.querySelector('.sffile');
  const src = document.createElement('canvas'); src.width = src.height = WORK;
  let stream = null, fxc = null, anim = 0;
  const stop = () => { if (stream) stream.getTracks().forEach((t) => t.stop()); stream = null; };
  const close = () => { cancelAnimationFrame(anim); stop(); d.remove(); };
  const setBtns = (html, handlers) => { btns.innerHTML = html; Object.entries(handlers).forEach(([k, f]) => { const b = btns.querySelector(`[data-sf="${k}"]`); if (b) b.onclick = f; }); };

  // copia un cuadrado centrado de la imagen (en espejo, como se ve en la cámara)
  const grab = (el, w, h, mirror) => {
    const g = src.getContext('2d'), s = Math.min(w, h);
    g.save();
    if (mirror) { g.translate(WORK, 0); g.scale(-1, 1); }
    g.drawImage(el, (w - s) / 2, (h - s) / 2, s, s, 0, 0, WORK, WORK);
    g.restore();
  };
  const transform = () => {
    fxc = randomFx(fxc);
    cancelAnimationFrame(anim);
    const t0 = performance.now(), DUR = 1300;
    lab.textContent = '✨ Transformando…';
    sound('launch');
    const stepA = (now) => {
      const t = Math.min(1, (now - t0) / DUR);
      const e = t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2; // suave
      frame(src, can, fxc, e * 1.08 > 1 ? 1 : e * 1.08);
      if (t < 1) anim = requestAnimationFrame(stepA);
      else { lab.textContent = label(fxc); sound('special'); }
    };
    anim = requestAnimationFrame(stepA);
  };
  const showResult = () => {
    vid.style.display = 'none'; can.style.display = 'block';
    can.getContext('2d').drawImage(src, 0, 0);
    setBtns(`<button class="btn big c1" data-sf="ok">✅ ¡Me la quedo!</button>
      <div class="sfrow"><button class="btn c3" data-sf="again">🎲 Otra transformación</button><button class="btn" data-sf="plain">😐 Sin efecto</button></div>
      <div class="sfrow"><button class="btn" data-sf="retake">🔁 Repetir foto</button><button class="btn" data-sf="cancel">Cancelar</button></div>`, {
      ok: () => { const url = toPhoto(can); close(); onDone(url); },
      again: transform,
      plain: () => { cancelAnimationFrame(anim); fxc = null; can.getContext('2d').drawImage(src, 0, 0); lab.textContent = 'Tal cual 🙂'; },
      retake: () => { cancelAnimationFrame(anim); fxc = null; start(); },
      cancel: close,
    });
    setTimeout(transform, 350);
  };
  const shoot = () => {
    let n = 3;
    btns.querySelectorAll('button').forEach((b) => { b.disabled = true; });
    const tick = () => {
      if (!d.isConnected) return;
      if (n > 0) { cnt.textContent = n; cnt.classList.remove('go'); void cnt.offsetWidth; cnt.classList.add('go'); sound('tick'); n--; setTimeout(tick, 700); return; }
      cnt.textContent = '';
      d.querySelector('.sfbox').classList.add('flash'); sound('flip');
      grab(vid, vid.videoWidth, vid.videoHeight, true);
      stop();
      showResult();
    };
    tick();
  };
  const fromFile = () => file.click();
  file.onchange = () => {
    const f = file.files && file.files[0];
    if (!f) return;
    const im = new Image();
    im.onload = () => { grab(im, im.naturalWidth, im.naturalHeight, false); URL.revokeObjectURL(im.src); showResult(); };
    im.src = URL.createObjectURL(f);
  };
  async function start() {
    vid.style.display = 'block'; can.style.display = 'none';
    lab.textContent = 'Pon la cara dentro del círculo';
    setBtns('<button class="btn big c1" data-sf="shoot" disabled>📸 ¡Foto!</button><div class="sfrow"><button class="btn" data-sf="file">🖼️ Usar otra foto</button><button class="btn" data-sf="cancel">Cancelar</button></div>', { shoot, file: fromFile, cancel: close });
    try {
      stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 640 } }, audio: false });
      if (!d.isConnected) return stop();
      vid.srcObject = stream;
      await vid.play().catch(() => {});
      const b = btns.querySelector('[data-sf="shoot"]'); if (b) b.disabled = false;
    } catch (e) {
      lab.innerHTML = '📷 No se puede abrir la cámara aquí (revisa el permiso de cámara).<br>Puedes hacer la foto con el móvil:';
      setBtns('<button class="btn big c1" data-sf="file">📸 Hacer o elegir foto</button><button class="btn" data-sf="cancel">Cancelar</button>', { file: fromFile, cancel: close });
    }
  }
  d.addEventListener('click', (e) => { if (e.target === d) close(); });
  start();
  return close;
}
