/* La hauteur de la voix : YIN calculé par FFT, plusieurs candidats par trame, puis un chemin de Viterbi
   sur toute la prise (à la manière de pYIN) pour éviter les sauts d'octave.
   En direct on prend le meilleur candidat ; après la prise, on relit tout avec Viterbi. */
import { fft } from './fft.js';

export const hzEnMidi = (hz) => 69 + 12 * Math.log2(hz / 440);
export const midiEnHz = (m) => 440 * Math.pow(2, (m - 69) / 12);

export class Oreille {
  constructor(sr, { fmin = 60, fmax = 1250, fenetre } = {}) {
    this.sr = sr;
    this.W = fenetre || Math.round(sr * 0.032);
    this.tmax = Math.ceil(sr / fmin);
    this.tmin = Math.max(2, Math.floor(sr / fmax));
    this.taille = this.W + this.tmax + 2;           // échantillons nécessaires par trame
    let n = 1; while (n < this.taille + this.W) n <<= 1;
    this.N = n;
    this.ar = new Float64Array(n); this.ai = new Float64Array(n);
    this.br = new Float64Array(n); this.bi = new Float64Array(n);
    this.d = new Float64Array(this.tmax + 2);
    this.lisse = new Float64Array(this.taille);
  }
  /* x : tableau, o : début de la trame (this.taille échantillons). Rend {rms, cand:[{hz, ap, p}]} triés par probabilité. */
  trame(x, o = 0) {
    const { W, N, tmax, tmin, ar, ai, br, bi, d, taille } = this;
    let moy = 0;
    for (let i = 0; i < taille; i++) moy += x[o + i] || 0;
    moy /= taille;
    let e = 0;
    ar.fill(0); ai.fill(0); br.fill(0); bi.fill(0);
    for (let i = 0; i < taille; i++) {
      const v = (x[o + i] || 0) - moy;
      ar[i] = v;
      if (i < W) { br[i] = v; e += v * v; }
    }
    const rms = Math.sqrt(e / W);
    if (rms < 1e-5) return { rms, cand: [] };
    // corrélation croisée de la fenêtre avec la trame : deux FFT réelles en une complexe
    for (let i = 0; i < N; i++) ai[i] = br[i];
    fft(ar, ai);
    // X = FFT(trame), Y = FFT(fenêtre) ; produit X * conj(Y)
    for (let k = 0; k < N; k++) {
      const m = (N - k) & (N - 1);
      const xr = (ar[k] + ar[m]) / 2, xi = (ai[k] - ai[m]) / 2;
      const yr = (ai[k] + ai[m]) / 2, yi = (ar[m] - ar[k]) / 2;
      br[k] = xr * yr + xi * yi;
      bi[k] = xi * yr - xr * yi;
    }
    fft(br, bi, true);
    // énergie glissante, fonction de différence, moyenne cumulée
    let et = e, somme = 0;
    d[0] = 1;
    for (let t = 1; t <= tmax + 1; t++) {
      const sort = (x[o + t - 1] || 0) - moy, entre = (x[o + t + W - 1] || 0) - moy;
      et += entre * entre - sort * sort;
      const diff = Math.max(0, e + et - 2 * br[t]);
      somme += diff;
      d[t] = somme > 0 ? (diff * t) / somme : 1;
    }
    // candidats : les creux locaux
    const creux = [];
    for (let t = Math.max(2, tmin); t <= tmax; t++) {
      if (d[t] < 0.6 && d[t] <= d[t - 1] && d[t] < d[t + 1]) {
        const a = d[t - 1], b = d[t], c = d[t + 1], den = a - 2 * b + c;
        const s = den > 0 ? (0.5 * (a - c)) / den : 0;
        creux.push({ tau: t + s, ap: Math.max(0.0005, b - 0.25 * (a - c) * s) });
      }
    }
    if (!creux.length) return { rms, cand: [] };
    // probabilité de chaque creux : premier creux sous un seuil tiré d'une loi bêta (pYIN), 20 seuils
    const P = new Float64Array(creux.length);
    let min = 0; for (let i = 1; i < creux.length; i++) if (creux[i].ap < creux[min].ap) min = i;
    for (let k = 1; k <= 20; k++) {
      const seuil = k * 0.025, u = seuil / 0.5;
      const poids = u * Math.pow(1 - u + 0.025, 6) * 40 / 20 * 1.3;
      let i = creux.findIndex((c) => c.ap < seuil);
      if (i >= 0) P[i] += poids;
    }
    P[min] += Math.max(0, 0.55 - creux[min].ap) * 0.8;                // même irrégulière, une voix reste une voix
    const cand = creux.map((c, i) => ({ hz: this.sr / c.tau, ap: c.ap, p: P[i] })).filter((c) => c.p > 1e-4)
      .sort((a, b) => b.p - a.p).slice(0, 5);
    return { rms, cand };
  }
}

/* Toute une prise : contour à 100 trames par seconde.
   Rend {pas, n, midi: Float32Array (NaN si pas de voix), ap, rms} ; la trame i est centrée sur i*pas secondes. */
export function contour(pcm, sr, { pas = 0.01, seuilRms = 0.0025, fmin = 60, fmax = 1250 } = {}) {
  const o = new Oreille(sr, { fmin, fmax });
  const hop = Math.round(sr * pas), n = Math.max(0, Math.floor(pcm.length / hop));
  const midi = new Float32Array(n).fill(NaN), ap = new Float32Array(n).fill(1), rms = new Float32Array(n);
  const trames = [];
  const buf = new Float32Array(o.taille);
  for (let i = 0; i < n; i++) {
    const c = i * hop - ((o.W + sr / 250) >> 1);          // le centre utile de la trame, pour une voix moyenne
    for (let k = 0; k < o.taille; k++) { const j = c + k; buf[k] = j >= 0 && j < pcm.length ? pcm[j] : 0; }
    const t = o.trame(buf);
    rms[i] = t.rms;
    trames.push(t.rms > seuilRms ? t.cand.map((q) => ({ m: hzEnMidi(q.hz), ap: q.ap, p: q.p })) : []);
  }
  // Viterbi : état = un candidat, ou « pas de voix »
  let prec = [{ c: 0, m: NaN, ap: 1 }];
  const retour = [];
  for (let i = 0; i < n; i++) {
    const ptot = Math.min(0.99, trames[i].reduce((s, q) => s + q.p, 0));
    const etats = trames[i].map((q) => ({ m: q.m, ap: q.ap, e: -Math.log(q.p + 1e-6) }));
    etats.push({ m: NaN, ap: 1, e: -Math.log(1 - ptot + 1e-3) + 1.1 });
    const r = [];
    for (const s of etats) {
      let best = Infinity, bi = 0;
      for (let j = 0; j < prec.length; j++) {
        const q = prec[j];
        let t;
        if (Number.isNaN(s.m) && Number.isNaN(q.m)) t = 0;
        else if (Number.isNaN(s.m) || Number.isNaN(q.m)) t = 2.6;
        else { const dm = Math.abs(s.m - q.m); t = Math.min(7, dm * dm * 0.25 + dm * 0.35); }
        if (q.c + t < best) { best = q.c + t; bi = j; }
      }
      s.c = best + s.e; r.push(bi);
    }
    retour.push(r); trames[i] = etats; prec = etats;
  }
  if (n) {
    let j = 0; for (let k = 1; k < prec.length; k++) if (prec[k].c < prec[j].c) j = k;
    for (let i = n - 1; i >= 0; i--) { const s = trames[i][j]; midi[i] = s.m; ap[i] = s.ap; j = retour[i][j]; }
  }
  // îlots de voix de moins de 40 ms : du bruit
  for (let i = 0; i < n;) {
    if (Number.isNaN(midi[i])) { i++; continue; }
    let k = i; while (k < n && !Number.isNaN(midi[k])) k++;
    if (k - i < 4) for (let q = i; q < k; q++) midi[q] = NaN;
    i = k;
  }
  return { pas, n, midi, ap, rms };
}
