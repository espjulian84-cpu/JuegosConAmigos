// Diccionario español grande (≈635.000 palabras, sin tildes, en minúsculas, con "ñ").
// Se descarga de data/palabras.txt la primera vez que hace falta. El archivo va comprimido
// "por prefijos": cada línea empieza con una letra que dice cuántas letras comparte con la anterior
// (A = 0, B = 1, …) seguida del resto de la palabra.
let WORDS = null; // ordenadas (comparación de JavaScript), para buscar por mitades
let loading = null;
const listeners = [];

export function decodeDict(txt) {
  const lines = txt.split('\n');
  const out = [];
  let prev = '';
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i];
    if (!l || l[0] === '#') continue;
    const w = prev.slice(0, l.charCodeAt(0) - 65) + l.slice(1);
    out.push(w); prev = w;
  }
  return out;
}

export function setDict(words) { WORDS = words; listeners.splice(0).forEach((f) => f()); }
export const dictReady = () => !!WORDS;
export const dictWords = () => WORDS || [];
export function onDictReady(f) { if (WORDS) f(); else listeners.push(f); }

export function loadDict() {
  if (WORDS) return Promise.resolve(WORDS);
  if (loading) return loading;
  if (typeof fetch !== 'function' || typeof location === 'undefined') return Promise.resolve(null);
  loading = fetch('data/palabras.txt').then((r) => r.text()).then((t) => { setDict(decodeDict(t)); return WORDS; })
    .catch(() => { loading = null; return null; });
  return loading;
}

// quita tildes (menos la ñ) y deja solo letras
export function plain(w) {
  return String(w || '').toLowerCase().replace(/ñ/g, '\u0001').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\u0001/g, 'ñ').replace(/[^a-zñ]/g, '');
}

// ¿existe la palabra? null si el diccionario aún no está cargado
export function hasWord(w) {
  if (!WORDS) return null;
  const x = plain(w);
  if (!x) return false;
  let lo = 0, hi = WORDS.length - 1;
  while (lo <= hi) {
    const m = (lo + hi) >> 1, v = WORDS[m];
    if (v === x) return true;
    if (v < x) lo = m + 1; else hi = m - 1;
  }
  return false;
}

// en el navegador se empieza a cargar al poco de abrir la app, sin estorbar
if (typeof window !== 'undefined' && typeof document !== 'undefined') setTimeout(() => loadDict(), 2500);
