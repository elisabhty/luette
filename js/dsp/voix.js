/* Ce que la voix raconte en plus de la hauteur : souffle (rapport harmoniques/bruit), projection, voyelle, vibrato,
   régularité d'un cycle à l'autre. Les mesures sont vérifiées contre Praat dans tests/. */
import { fft } from './fft.js';
import { midiEnHz } from './hauteur.js';

export const dB = (r) => 20 * Math.log10(Math.max(1e-7, r));
export const mediane = (a) => { const b = Array.from(a).filter((x) => !Number.isNaN(x)).sort((x, y) => x - y); const n = b.length; return n ? (n % 2 ? b[n >> 1] : (b[n / 2 - 1] + b[n / 2]) / 2) : NaN; };
export const moyenne = (a) => { let s = 0, n = 0; for (const x of a) if (!Number.isNaN(x)) { s += x; n++; } return n ? s / n : NaN; };
export const ecart = (a) => { const m = moyenne(a); let s = 0, n = 0; for (const x of a) if (!Number.isNaN(x)) { s += (x - m) ** 2; n++; } return n > 1 ? Math.sqrt(s / (n - 1)) : 0; };
export function pente(ys, pas) { // régression linéaire, par seconde
  let n = 0, sx = 0, sy = 0, sxx = 0, sxy = 0;
  for (let i = 0; i < ys.length; i++) { const y = ys[i]; if (Number.isNaN(y)) continue; const x = i * pas; n++; sx += x; sy += y; sxx += x * x; sxy += x * y; }
  const den = n * sxx - sx * sx;
  return n > 2 && den > 0 ? (n * sxy - sx * sy) / den : 0;
}

/* Rapport harmoniques/bruit en dB à partir de l'apériodicité de YIN. */
export const hnr = (ap) => 10 * Math.log10((1 - Math.min(0.999, ap)) / Math.max(0.0005, ap));

/* Spectre d'une trame (2048 points à sr) : projection (énergie 2,2–3,8 kHz contre 0–2 kHz) et brillance. */
export class Spectre {
  constructor(sr, n = 2048) {
    this.sr = sr; this.n = n;
    this.w = new Float64Array(n); for (let i = 0; i < n; i++) this.w[i] = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / n);
    this.re = new Float64Array(n); this.im = new Float64Array(n); this.mag = new Float32Array(n / 2);
  }
  calc(x, o = 0) {
    const { n, re, im, w, mag } = this;
    for (let i = 0; i < n; i++) { re[i] = (x[o + i] || 0) * w[i]; im[i] = 0; }
    fft(re, im);
    for (let k = 0; k < n / 2; k++) mag[k] = Math.hypot(re[k], im[k]) / (n / 4);
    return mag;
  }
  bande(a, b) { const k0 = Math.max(1, Math.round((a * this.n) / this.sr)), k1 = Math.round((b * this.n) / this.sr); let m = 0; for (let k = k0; k <= k1; k++) m = Math.max(m, this.mag[k]); return m; }
  projection() { return dB(this.bande(2200, 3800) + 1e-7) - dB(this.bande(60, 2000) + 1e-7); }
}

/* Formants par prédiction linéaire (Burg) à environ 11 kHz. Fiable surtout sous 350 Hz de fondamentale. */
export function formants(x, o, len, sr) {
  const q = Math.max(1, Math.round(sr / 11025)), fs = sr / q, n = Math.floor(len / q);
  const y = new Float64Array(n);
  for (let i = 0; i < n; i++) { let s = 0; for (let k = 0; k < q; k++) s += x[o + i * q + k] || 0; y[i] = s / q; }
  for (let i = n - 1; i > 0; i--) y[i] -= 0.97 * y[i - 1];
  y[0] *= 0.03;
  for (let i = 0; i < n; i++) y[i] *= 0.54 - 0.46 * Math.cos((2 * Math.PI * i) / (n - 1));
  const P = 10, a = new Float64Array(P + 1), f = Float64Array.from(y), b = Float64Array.from(y);
  a[0] = 1;
  for (let m = 1; m <= P; m++) {
    let num = 0, den = 0;
    for (let i = m; i < n; i++) { num += f[i] * b[i - 1]; den += f[i] * f[i] + b[i - 1] * b[i - 1]; }
    const k = den > 0 ? (-2 * num) / den : 0;
    const c = Float64Array.from(a);
    for (let i = 1; i <= m; i++) a[i] = c[i] + k * c[m - i];
    for (let i = n - 1; i >= m; i--) { const fi = f[i]; f[i] = fi + k * b[i - 1]; b[i] = b[i - 1] + k * fi; }
  }
  // sommets de l'enveloppe 1/|A|
  const N = 256, env = new Float64Array(N);
  for (let k = 0; k < N; k++) {
    const w = (Math.PI * k) / N; let r = 0, im = 0;
    for (let i = 0; i <= P; i++) { r += a[i] * Math.cos(w * i); im -= a[i] * Math.sin(w * i); }
    env[k] = 1 / Math.hypot(r, im);
  }
  const s = [];
  for (let k = 2; k < N - 1; k++) if (env[k] > env[k - 1] && env[k] >= env[k + 1]) {
    const f0 = (k * fs) / 2 / N; if (f0 > 180 && f0 < 4200) s.push(f0);
  }
  return s.slice(0, 3);
}
/* La voyelle la plus proche (repères moyens pour une voix adulte), avec une ouverture de bouche pour la mascotte. */
export const VOYELLES = { a: [760, 1350], 'é': [400, 2100], i: [290, 2350], o: [430, 850], ou: [310, 780] };
export function voyelle(F) {
  if (F.length < 2) return null;
  let v = null, best = 1e9;
  for (const k in VOYELLES) { const [a, b] = VOYELLES[k]; const d = (Math.log(F[0] / a) * 1.4) ** 2 + Math.log(F[1] / b) ** 2; if (d < best) { best = d; v = k; } }
  return { v, d: best };
}

/* Vibrato : on enlève la ligne lente du contour (en demi-tons), puis on cherche l'oscillation entre 3,5 et 8,5 Hz. */
export function vibrato(m, pas) {
  const n = m.length; if (n * pas < 0.45) return null;
  const L = Math.round(0.14 / pas), r = new Float64Array(n);
  let min = Infinity;
  for (let i = 0; i < n; i++) { let s = 0, c = 0; for (let k = -L; k <= L; k++) if (i + k >= 0 && i + k < n && !Number.isNaN(m[i + k])) { s += m[i + k]; c++; } r[i] = Number.isNaN(m[i]) ? 0 : m[i] - s / c; min = Math.min(min, c); }
  let e = 0; for (const v of r) e += v * v; e /= n;
  if (e < 1e-6) return null;
  let best = 0, bf = 0;
  for (let f = 3.5; f <= 8.5; f += 0.1) {
    let a = 0, b = 0;
    for (let i = 0; i < n; i++) { const w = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (n - 1)), ph = 2 * Math.PI * f * i * pas; a += r[i] * w * Math.cos(ph); b += r[i] * w * Math.sin(ph); }
    const p = Math.hypot(a, b) / (n / 4); if (p > best) { best = p; bf = f; }
  }
  // gain de la ligne lente soustraite à cette fréquence, pour rendre la vraie amplitude
  const xw = Math.PI * bf * (2 * L + 1) * pas, g = 1 - Math.sin(xw) / ((2 * L + 1) * Math.sin(Math.PI * bf * pas));
  const amp = (best / Math.max(0.3, g)) * 100;            // cents, de la ligne au sommet
  const reg = Math.min(1, (best * best) / 2 / e);          // part de l'oscillation expliquée par une seule fréquence
  return { hz: bf, cents: amp, reg };
}

/* Marques de période : un repère par cycle, posé sur le sommet le plus proche de la période attendue. */
export function marques(pcm, sr, ct) {
  const { midi, pas, n } = ct, out = [];
  // signal adouci pour trouver des sommets stables
  const y = new Float32Array(pcm.length); let s = 0; const k = Math.exp((-2 * Math.PI * 900) / sr);
  for (let i = 0; i < pcm.length; i++) { s = pcm[i] * (1 - k) + s * k; y[i] = s; }
  for (let i = 0; i < n;) {
    if (Number.isNaN(midi[i])) { i++; continue; }
    let j = i; while (j < n && !Number.isNaN(midi[j])) j++;
    const a = Math.round(i * pas * sr), b = Math.min(pcm.length - 1, Math.round(j * pas * sr));
    const T = (t) => { const q = Math.min(j - 1, Math.max(i, Math.round(t / sr / pas))); return sr / midiEnHz(midi[q]); };
    // signe : on suit les sommets du côté le plus marqué
    let mx = 0, mn = 0; for (let t = a; t < b; t++) { if (y[t] > mx) mx = y[t]; if (y[t] < mn) mn = y[t]; }
    const sg = mx >= -mn ? 1 : -1;
    let c = a, m = -1e9; for (let t = a; t < Math.min(b, a + T(a) * 1.2); t++) if (sg * y[t] > m) { m = sg * y[t]; c = t; }
    // ensuite, de cycle en cycle par corrélation : le repère suivant est là où l'onde se répète le mieux
    const seg = [c]; let x = c;
    while (true) {
      const P = T(x), h = Math.round(P / 2), lo = Math.floor(P * 0.84), hi = Math.ceil(P * 1.16), o = Math.round(x);
      if (x + P >= b || o + hi + h >= pcm.length) break;
      let e0 = 1e-9; for (let k = -h; k < h; k++) { const v = y[o + k] || 0; e0 += v * v; }
      const r = new Float64Array(hi - lo + 1); let bi = 0, bv = -1e9;
      for (let L = lo; L <= hi; L++) {
        let q = 0, e1 = 1e-9; for (let k = -h; k < h; k++) { const v = y[o + L + k]; q += (y[o + k] || 0) * v; e1 += v * v; }
        const v = q / Math.sqrt(e0 * e1) - 0.15 * Math.abs(L - P) / P; r[L - lo] = v; if (v > bv) { bv = v; bi = L - lo; }
      }
      let d = lo + bi;
      if (bi > 0 && bi < r.length - 1) { const A = r[bi - 1], B = r[bi], C = r[bi + 1], den = A - 2 * B + C; if (den < 0) d += (0.5 * (A - C)) / den; }
      x += d; seg.push(x);
    }
    out.push({ a, b, sg, t: seg });
    i = j;
  }
  return out;
}
/* Irrégularité d'un cycle à l'autre (jitter local, en %). */
export function jitter(segs) {
  let s = 0, n = 0, tot = 0;
  for (const g of segs) for (let i = 2; i < g.t.length; i++) { const A = g.t[i] - g.t[i - 1], B = g.t[i - 1] - g.t[i - 2]; if (A / B < 1.25 && B / A < 1.25) { s += Math.abs(A - B); n++; tot += A; } }
  return n > 8 ? (s / n / (tot / n)) * 100 : NaN;
}
