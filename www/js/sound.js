// Efectos de sonido sintetizados (sin archivos de audio).
let ctx = null;
let muted = false;
try { muted = localStorage.getItem('muted') === '1'; } catch {}
export const isMuted = () => muted;
export function toggleMute() { muted = !muted; try { localStorage.setItem('muted', muted ? '1' : '0'); } catch {} return muted; }

function ac() {
  if (!ctx) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return null; ctx = new C(); }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}
function tone(freq, start, dur, type = 'sine', vol = 0.18, slideTo) {
  const a = ac(); if (!a) return;
  const t = a.currentTime + start;
  const o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(a.destination);
  o.start(t); o.stop(t + dur + 0.05);
}
function noise(start, dur, vol = 0.15, freq = 1800, type = 'bandpass', sweepTo) {
  const a = ac(); if (!a) return;
  const len = Math.floor(a.sampleRate * dur);
  const b = a.createBuffer(1, len, a.sampleRate);
  const d = b.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = a.createBufferSource(), g = a.createGain(), f = a.createBiquadFilter();
  f.type = type; f.frequency.setValueAtTime(freq, a.currentTime + start);
  if (sweepTo) f.frequency.exponentialRampToValueAtTime(sweepTo, a.currentTime + start + dur);
  src.buffer = b; g.gain.value = vol;
  src.connect(f).connect(g).connect(a.destination);
  src.start(a.currentTime + start);
}

const SOUNDS = {
  dice: () => { for (let i = 0; i < 5; i++) noise(i * 0.07, 0.05, 0.25); },
  move: () => tone(520, 0, 0.12, 'triangle', 0.2, 780),
  place: () => { tone(300, 0, 0.08, 'square', 0.08); tone(200, 0.05, 0.1, 'triangle', 0.15); },
  capture: () => { tone(880, 0, 0.12, 'square', 0.12, 440); tone(440, 0.12, 0.25, 'sawtooth', 0.1, 110); },
  special: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.08, 0.18, 'triangle', 0.16)),
  bad: () => [392, 330, 262].forEach((f, i) => tone(f, i * 0.14, 0.22, 'sine', 0.18)),
  turn: () => { tone(880, 0, 0.12, 'sine', 0.15); tone(1320, 0.1, 0.18, 'sine', 0.12); },
  win: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, i * 0.12, i === 5 ? 0.6 : 0.2, 'triangle', 0.2)),
  click: () => tone(700, 0, 0.05, 'sine', 0.08),
  boom: () => { noise(0, 0.9, 0.6, 900, 'lowpass', 60); tone(90, 0, 0.6, 'sine', 0.35, 30); },
  splash: () => { noise(0, 0.5, 0.35, 2500, 'bandpass', 600); noise(0.08, 0.35, 0.2, 4000, 'highpass'); },
  chomp: () => [0, 0.22, 0.44].forEach((t) => { noise(t, 0.08, 0.35, 700, 'lowpass'); tone(180, t, 0.08, 'square', 0.1, 90); }),
  whoosh: () => noise(0, 0.5, 0.3, 300, 'bandpass', 3000),
  honk: () => { tone(420, 0, 0.18, 'sawtooth', 0.12, 360); tone(400, 0.22, 0.25, 'sawtooth', 0.12, 330); },
  bubbles: () => { for (let i = 0; i < 8; i++) tone(300 + Math.random() * 500, i * 0.09, 0.07, 'sine', 0.1, 900); },
  clang: () => { tone(1200, 0, 0.6, 'square', 0.08, 1100); tone(1800, 0, 0.4, 'triangle', 0.08); noise(0, 0.1, 0.3, 3000); },
  firework: () => { noise(0, 0.6, 0.2, 400, 'bandpass', 4000); setTimeout(() => noise(0, 0.5, 0.45, 1200, 'lowpass', 200), 600); },
  zzz: () => [0, 0.4, 0.8].forEach((t) => tone(200, t, 0.3, 'sine', 0.08, 150)),
  flip: () => noise(0, 0.08, 0.25, 3000, 'highpass'),
  launch: () => { noise(0, 0.7, 0.25, 200, 'bandpass', 2500); tone(300, 0, 0.6, 'sawtooth', 0.05, 900); },
  engine: () => tone(110, 0, 0.3, 'sawtooth', 0.05, 160),
  start: () => { tone(880, 0, 0.5, 'square', 0.12); tone(1320, 0, 0.5, 'triangle', 0.1); },
  beep: () => tone(440, 0, 0.25, 'square', 0.1),
  bump: () => { noise(0, 0.15, 0.3, 500, 'lowpass'); tone(120, 0, 0.12, 'square', 0.08, 60); },
  coin: () => { tone(1320, 0, 0.08, 'square', 0.1); tone(1760, 0.08, 0.3, 'square', 0.1); },
  cash: () => { [0, 0.06, 0.12].forEach((t) => noise(t, 0.05, 0.2, 5000, 'highpass')); tone(1568, 0.15, 0.35, 'triangle', 0.15); tone(2093, 0.22, 0.4, 'triangle', 0.12); },
  deal: () => { noise(0, 0.06, 0.2, 2500, 'highpass'); noise(0.07, 0.06, 0.18, 2500, 'highpass'); },
  ding: () => { tone(1047, 0, 0.5, 'sine', 0.2); tone(1568, 0.1, 0.6, 'sine', 0.14); },
  buzz: () => tone(140, 0, 0.45, 'sawtooth', 0.15, 110),
  tick: () => tone(1500, 0, 0.03, 'square', 0.05),
  knock: () => { tone(160, 0, 0.07, 'triangle', 0.25); tone(160, 0.14, 0.07, 'triangle', 0.25); },
  invite: () => [660, 880, 990].forEach((f, i) => tone(f, i * 0.1, 0.2, 'sine', 0.16)),
};
// motor continuo: el tono sube con la velocidad del coche
let eng = null;
function engine(speed) {
  const a = ac(); if (!a) return;
  if (!eng) {
    const o = a.createOscillator(), o2 = a.createOscillator(), g = a.createGain(), f = a.createBiquadFilter();
    o.type = 'sawtooth'; o2.type = 'square'; f.type = 'lowpass'; f.frequency.value = 700; g.gain.value = 0.0001;
    o.connect(f); o2.connect(f); f.connect(g).connect(a.destination); o.start(); o2.start();
    eng = { o, o2, g };
  }
  const t = a.currentTime;
  eng.o.frequency.setTargetAtTime(45 + speed * 0.42, t, 0.08);
  eng.o2.frequency.setTargetAtTime(22 + speed * 0.21, t, 0.08);
  eng.g.gain.setTargetAtTime(0.035 + Math.min(0.05, speed / 7000), t, 0.1);
}
function stopEngine() { if (eng) { try { eng.o.stop(); eng.o2.stop(); } catch {} eng = null; } }

// ---------- música de fondo de suspense (para los juegos de misterio) ----------
// Se compone sola: bajo grave, arpegio de caja de música y viento. Cambia un poco según el escenario.
const PROG = [[57, 60, 64], [53, 57, 60], [50, 53, 57], [52, 56, 59], [57, 60, 64], [55, 59, 62], [53, 57, 60], [52, 56, 59]]; // Lam Fa Rem Mi Lam Sol Fa Mi
const MUSIC_STYLE = {
  mansion: { bpm: 66, lead: 'triangle', wind: 0.018, tick: true },
  tren: { bpm: 84, lead: 'square', wind: 0.012, chug: true },
  opera: { bpm: 60, lead: 'sawtooth', wind: 0.008 },
  barco: { bpm: 58, lead: 'sine', wind: 0.022 },
  balneario: { bpm: 62, lead: 'triangle', wind: 0.03 },
  final: { bpm: 54, lead: 'sine', wind: 0.012 },
  golpe: { bpm: 96, lead: 'square', wind: 0.006, tick: true },
  circo: { bpm: 104, lead: 'triangle', wind: 0.01, tick: true },
  desierto: { bpm: 64, lead: 'sawtooth', wind: 0.035 },
  selva: { bpm: 72, lead: 'triangle', wind: 0.02, chug: true },
};
let mus = null;
const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
function noiseBuf(a) {
  const b = a.createBuffer(1, a.sampleRate * 2, a.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return b;
}
function musicNote(a, out, freq, t, dur, type, vol, filt) {
  const o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + Math.min(0.04, dur / 4));
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  if (filt) { const f = a.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = filt; o.connect(f); f.connect(g); } else o.connect(g);
  g.connect(out); o.start(t); o.stop(t + dur + 0.05);
}
function startMusic(style) {
  const a = ac(); if (!a) return;
  const st = MUSIC_STYLE[style] || MUSIC_STYLE.mansion;
  const out = a.createGain(); out.gain.value = 0.0001; out.connect(a.destination);
  out.gain.exponentialRampToValueAtTime(0.9, a.currentTime + 2.5);
  // viento: ruido filtrado que sube y baja
  const n = a.createBufferSource(); n.buffer = noiseBuf(a); n.loop = true;
  const nf = a.createBiquadFilter(); nf.type = 'bandpass'; nf.frequency.value = 500; nf.Q.value = 0.7;
  const ng = a.createGain(); ng.gain.value = st.wind;
  const lfo = a.createOscillator(), lg = a.createGain(); lfo.frequency.value = 0.07; lg.gain.value = 300; lfo.connect(lg); lg.connect(nf.frequency); lfo.start();
  n.connect(nf); nf.connect(ng); ng.connect(out); n.start();
  const m = { style, out, n, lfo, step: 0, next: a.currentTime + 0.3, timer: null, st };
  const beat = 60 / st.bpm / 2; // corcheas
  m.timer = setInterval(() => {
    if (!ctx) return;
    while (m.next < ctx.currentTime + 0.5) {
      const t = m.next, i = m.step;
      const bar = Math.floor(i / 8) % PROG.length, chord = PROG[bar], pos = i % 8;
      if (!muted) {
        if (pos === 0) { musicNote(ctx, out, mtof(chord[0] - 24), t, beat * 8, 'sine', 0.16); musicNote(ctx, out, mtof(chord[0] - 12), t, beat * 8, 'triangle', 0.05, 400); }
        // arpegio de caja de música, con silencios para que respire
        const arp = [0, 1, 2, 1, 0, 2, 1, 2][pos];
        if ((i * 7 + bar) % 5 !== 0) musicNote(ctx, out, mtof(chord[arp] + 12 + (pos === 5 && bar % 2 ? 12 : 0)), t, beat * 1.8, st.lead, st.lead === 'sine' || st.lead === 'triangle' ? 0.045 : 0.018, 2200);
        // melodía lenta cada dos compases
        if (pos === 4 && bar % 2 === 1) musicNote(ctx, out, mtof(chord[(bar >> 1) % 3] + 24), t, beat * 4, 'sine', 0.03);
        if (st.tick && pos % 2 === 0) musicNote(ctx, out, pos % 4 ? 1900 : 1500, t, 0.03, 'square', 0.006, 3000);
        if (st.chug) musicNote(ctx, out, 70 + (pos % 2) * 20, t, 0.09, 'sawtooth', 0.02, 260);
      }
      m.step++; m.next += beat;
    }
  }, 120);
  mus = m;
}
function stopMusic() {
  if (!mus) return;
  const m = mus; mus = null;
  clearInterval(m.timer);
  try { const t = ctx.currentTime; m.out.gain.cancelScheduledValues(t); m.out.gain.setValueAtTime(m.out.gain.value, t); m.out.gain.exponentialRampToValueAtTime(0.0001, t + 1.2); } catch {}
  setTimeout(() => { try { m.n.stop(); m.lfo.stop(); m.out.disconnect(); } catch {} }, 1400);
}
// sound.play('music:mansion') la enciende (si ya suena ese estilo, no hace nada); 'music:off' la apaga
function music(style) {
  if (style === 'off' || !style) { stopMusic(); return; }
  if (mus && mus.style === style) return;
  stopMusic(); startMusic(style);
}

export function play(name) {
  if (name === 'stopEngine') { stopEngine(); return; }
  if (name.startsWith('music:')) { try { music(name.slice(6)); } catch {} return; }
  if (muted) { stopEngine(); return; }
  if (name.startsWith('engine:')) { engine(+name.slice(7) || 0); return; }
  try { SOUNDS[name] && SOUNDS[name](); } catch {}
}
