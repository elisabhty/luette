/* « Ta voix, juste » : on redonne à une prise la hauteur qu'elle visait, sans toucher au timbre (TD-PSOLA).
   Et « ta voix guide » : à partir d'un « a » tenu, on fait chanter n'importe quelle mélodie à la voix de l'élève. */
import { midiEnHz } from './hauteur.js';

function grain(out, src, centre, demi, pos, g) {
  // une période double, fenêtrée, posée à une position fractionnaire
  const p0 = Math.floor(pos), fr = pos - p0, H = Math.ceil(demi);
  for (let k = -H; k <= H; k++) {
    const u = (k - fr) / demi; if (u <= -1 || u >= 1) continue;
    const x = centre + k - fr, i = Math.floor(x), f = x - i;
    if (i < 1 || i + 2 >= src.length) continue;
    const j = p0 + k; if (j < 0 || j >= out.length) continue;
    // interpolation cubique : pas de voile dans l'aigu
    const a = src[i - 1], b = src[i], c = src[i + 1], d = src[i + 2];
    const v = b + 0.5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a)));
    out[j] += v * (0.5 + 0.5 * Math.cos(Math.PI * u)) * g;
  }
}

/* segs : marques() ; cible(t) : hauteur voulue en midi à l'instant t (secondes). */
export function accorde(pcm, sr, segs, cible) {
  const out = new Float32Array(pcm.length), voix = new Float32Array(pcm.length);
  for (const g of segs) {
    const t = g.t; if (t.length < 4) continue;
    let j = 0, ts = t[0]; const fin = t[t.length - 1];
    while (ts <= fin) {
      while (j < t.length - 2 && Math.abs(t[j + 1] - ts) < Math.abs(t[j] - ts)) j++;
      const P = j < t.length - 1 ? t[j + 1] - t[j] : t[j] - t[j - 1];
      const m = cible(ts / sr), T = Number.isNaN(m) ? P : sr / midiEnHz(m);
      const demi = Math.min(P, T * 1.6);
      grain(out, pcm, t[j], P, ts, Math.min(1.25, T / P) * (demi / P > 0.99 ? 1 : 1));
      ts += T;
    }
    const a = Math.round(t[0]), b = Math.round(fin), f = Math.round(sr * 0.008);
    for (let i = a; i < b; i++) voix[i] = Math.min(1, (i - a) / f, (b - i) / f);
  }
  for (let i = 0; i < out.length; i++) out[i] = out[i] * voix[i] + pcm[i] * (1 - voix[i]);
  return out;
}

/* Courbe idéale d'une prise alignée : la note visée, des passages souples, et le grain naturel de la voix (vibrato compris). */
export function courbeJuste(ct, notes, { garde = 0.75, passe = 0.05, decale = 0 } = {}) {
  const { midi, pas, n } = ct, L = Math.round(0.09 / pas), vie = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    let s = 0, c = 0; for (let k = -L; k <= L; k++) { const v = midi[i + k]; if (i + k >= 0 && i + k < n && !Number.isNaN(v) && Math.abs(v - midi[i]) < 1.2) { s += v; c++; } }
    vie[i] = c ? Math.max(-0.7, Math.min(0.7, midi[i] - s / c)) * garde : 0;
  }
  const bord = notes.map((x) => ({ a: x.a, b: x.b, m: x.midi + decale }));
  return (t) => {
    if (!bord.length) return NaN;
    let i = 0; while (i < bord.length - 1 && t >= bord[i + 1].a) i++;
    let m = bord[i].m; const suiv = bord[i + 1], prec = bord[i - 1];
    if (suiv && t > suiv.a - passe) { const u = (t - suiv.a + passe) / (2 * passe); m += (suiv.m - m) * (0.5 - 0.5 * Math.cos(Math.PI * u)); }
    else if (prec && t < bord[i].a + passe) { const u = (t - bord[i].a + passe) / (2 * passe); m = prec.m + (m - prec.m) * (0.5 - 0.5 * Math.cos(Math.PI * u)); }
    const k = Math.min(n - 1, Math.round(t / pas));
    return m + vie[k];
  };
}

/* La meilleure demi-seconde d'un « a » tenu : hauteur et volume réguliers. */
export function echantillon(pcm, sr, ct, segs, duree = 0.7) {
  let best = null;
  const D = Math.round(duree / ct.pas);
  for (const g of segs) {
    const i0 = Math.ceil(g.a / sr / ct.pas) + 12, i1 = Math.floor(g.b / sr / ct.pas) - 12;
    for (let i = i0; i + D <= i1; i += 5) {
      let s = 0, q = 0, r = 0, rq = 0, ap = 0;
      for (let k = i; k < i + D; k++) { s += ct.midi[k]; q += ct.midi[k] ** 2; r += ct.rms[k]; rq += ct.rms[k] ** 2; ap += ct.ap[k]; }
      const sm = Math.sqrt(Math.max(0, q / D - (s / D) ** 2)), sr2 = Math.sqrt(Math.max(0, rq / D - (r / D) ** 2)) / (r / D), c = sm * 2 + sr2 * 1.5 + (ap / D) * 3 - Math.min(0.3, r / D);
      if (!best || c < best.c) best = { c, i, midi: s / D };
    }
  }
  if (!best) return null;
  const a = Math.max(0, Math.round((best.i * ct.pas - 0.03) * sr)), b = Math.min(pcm.length, Math.round(((best.i + D) * ct.pas + 0.03) * sr));
  const t = segs.flatMap((g) => g.t).filter((x) => x > a + 0.025 * sr && x < b - 0.025 * sr).map((x) => x - a);
  if (t.length < 12) return null;
  const x = pcm.slice(a, b); let mx = 0; for (const v of x) mx = Math.max(mx, Math.abs(v)); if (mx > 0) for (let i = 0; i < x.length; i++) x[i] *= 0.7 / mx;
  return { pcm: x, sr, t, midi: best.midi };
}

/* Fait chanter une mélodie à cet échantillon. notes : [{t, dur, midi, gain}] */
export function chanteAvec(ech, notes, { glisse = 0.07, vib = { hz: 5.4, cents: 22, retard: 0.35 }, attaque = 0.045, relache = 0.09, fin = 0.25, volume = 0.5 } = {}) {
  const sr = ech.sr, dur = notes.reduce((m, n) => Math.max(m, n.t + n.dur), 0) + fin, out = new Float32Array(Math.ceil(dur * sr)), N = ech.t.length;
  const f0 = (t) => {
    let i = notes.findIndex((n) => t < n.t + n.dur); if (i < 0) i = notes.length - 1;
    const n = notes[i], p = notes[i - 1]; let m = n.midi;
    if (p && n.t - p.t - p.dur < 0.03 && t < n.t + glisse) { const u = Math.max(0, (t - n.t) / glisse); m = p.midi + (m - p.midi) * (0.5 - 0.5 * Math.cos(Math.PI * u)); }
    if (n.dur > 0.5) m += (vib.cents / 100) * Math.min(1, Math.max(0, (t - n.t - vib.retard) / 0.3)) * Math.sin(2 * Math.PI * vib.hz * (t - n.t));
    return m;
  };
  let j = 2, sens = 1, ts = notes[0].t * sr;
  const fini = (dur - fin) * sr; let horloge = 0;
  while (ts < fini) {
    const T = sr / midiEnHz(f0(ts / sr));
    const P = ech.t[j + 1] - ech.t[j];
    grain(out, ech.pcm, ech.t[j], P, ts, Math.min(1.25, T / P));
    ts += T; horloge += T;
    // on avance dans l'échantillon à la vitesse réelle, en aller-retour
    while (horloge >= P * 0.999) { horloge -= P; j += sens; if (j >= N - 3 || j <= 1) sens = -sens; }
  }
  for (let i = 0; i < out.length; i++) {
    const t = i / sr; let g = 0;
    for (let k = 0; k < notes.length; k++) {
      const n = notes[k]; if (t < n.t || t >= n.t + n.dur) continue;
      const p = notes[k - 1], q = notes[k + 1], u = t - n.t, r = n.dur - u;
      const lie = p && n.t - p.t - p.dur < 0.03, lieQ = q && q.t - n.t - n.dur < 0.03;
      g = (n.gain ?? 1) * (lie ? 0.72 + 0.28 * Math.min(1, u / 0.05) : Math.min(1, u / attaque)) * (lieQ ? 0.72 + 0.28 * Math.min(1, r / 0.05) : Math.min(1, r / relache));
      break;
    }
    out[i] *= g;
  }
  let mx = 0; for (const v of out) mx = Math.max(mx, Math.abs(v)); if (mx > 0) for (let i = 0; i < out.length; i++) out[i] *= volume / mx;
  return out;
}
