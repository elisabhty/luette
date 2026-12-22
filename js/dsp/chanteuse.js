/* Une voix chantée de synthèse : source glottique + formants. C'est la voix de Luette, et celle des élèves virtuels
   des tests. Entrée : une courbe de hauteur continue ; sortie : Float32Array mono. */
import { midiEnHz } from './hauteur.js';

const FORMANTS = { // [fréquence, largeur, gain dB]
  a:   [[760, 90, 0], [1280, 110, -5], [2750, 160, -18], [3350, 200, -22], [4200, 260, -34]],
  'é': [[400, 70, 0], [1980, 110, -12], [2700, 160, -18], [3400, 200, -23], [4200, 260, -34]],
  i:   [[290, 60, 0], [2250, 110, -15], [2950, 160, -17], [3500, 200, -23], [4200, 260, -36]],
  o:   [[430, 75, 0], [820, 90, -9], [2700, 160, -26], [3300, 200, -28], [4200, 260, -40]],
  ou:  [[320, 65, 0], [780, 90, -14], [2600, 160, -32], [3300, 200, -36], [4200, 260, -46]],
  m:   [[260, 60, 0], [1100, 160, -22], [2300, 220, -32], [3300, 260, -40], [4200, 300, -48]],
};

/* notes : [{t, dur, midi, v:'a', gain}] ; opts : vibrato {hz, cents, retard}, timbre (1 = femme, 0.85 = homme, 1.25 = Luette),
   air (0..1), jitter, attaque (s), glisse (s), courbe(t, i, midi) pour déformer la hauteur, force(t, i) pour le volume. */
export function chante(notes, sr, opts = {}) {
  const { vib = { hz: 5.6, cents: 32, retard: 0.28 }, timbre = 1.08, air = 0.05, jitter = 0.002, attaque = 0.05, glisse = 0.06, relache = 0.09, courbe, force, volume = 0.5, fin = 0.25, graine = 7 } = opts;
  const dur = notes.reduce((m, n) => Math.max(m, n.t + n.dur), 0) + fin, N = Math.ceil(dur * sr);
  const out = new Float32Array(N), src = new Float32Array(N);
  let s = graine * 7919 + 1; const alea = () => { s = (s * 16807) % 2147483647; return s / 2147483647 - 0.5; };
  // contrôle à 1 kHz : hauteur, amplitude, voyelle
  const C = 1000, nc = Math.ceil(dur * C) + 1, f0 = new Float32Array(nc), am = new Float32Array(nc), vo = new Array(nc).fill(null);
  notes.forEach((n, i) => {
    const p = notes[i - 1], lie = p && n.t - (p.t + p.dur) < 0.03, q = notes[i + 1], lieQ = q && q.t - (n.t + n.dur) < 0.03;
    const a = Math.round(n.t * C), b = Math.min(nc, Math.round((n.t + n.dur) * C));
    for (let k = a; k < b; k++) {
      const t = k / C - n.t, r = n.dur - t;
      let m = n.midi;
      if (lie && t < glisse) { const u = t / glisse; m = p.midi + (n.midi - p.midi) * (0.5 - 0.5 * Math.cos(Math.PI * (0.5 + u / 2))) * 1; }
      if (lieQ && r < glisse / 2) { const u = 1 - r / (glisse / 2); m = n.midi + (q.midi - n.midi) * 0.5 * (1 - Math.cos((Math.PI * u) / 2)); }
      else if (lie && t < glisse) { const u = t / glisse; const mi = (p.midi + n.midi) / 2; m = mi + (n.midi - mi) * Math.sin((Math.PI * u) / 2); }
      if (vib && n.dur > 0.4) { const e = Math.min(1, Math.max(0, (t - vib.retard) / 0.3)); m += (vib.cents / 100) * e * Math.sin(2 * Math.PI * vib.hz * (t - vib.retard)); }
      if (courbe) m = courbe(t, i, m, n);
      f0[k] = m;
      let g = n.gain ?? 1;
      if (!lie) g *= Math.min(1, t / attaque); else if (t < 0.03) g *= 0.8 + 0.2 * (t / 0.03);
      if (!lieQ) g *= Math.min(1, r / relache);
      if (force) g *= force(t, i, n);
      am[k] = g; vo[k] = n.v || 'a';
    }
  });
  // source : impulsion de Rosenberg dérivée, bruit de souffle, irrégularité
  let ph = 0, per = 1, y1 = 0;
  for (let i = 0; i < N; i++) {
    const k = Math.min(nc - 1, (i / sr) * C | 0), g = am[k];
    if (g <= 0) { ph = 0; continue; }
    const hz = midiEnHz(f0[k]) * per;
    ph += hz / sr;
    if (ph >= 1) { ph -= 1; per = 1 + alea() * jitter * 2; }
    const oq = 0.62, rq = 0.42; // ouverture, montée
    let u = 0;
    if (ph < rq) u = 0.5 * (1 - Math.cos((Math.PI * ph) / rq)); else if (ph < oq) u = Math.cos((Math.PI / 2) * ((ph - rq) / (oq - rq)));
    const d = (u - y1) * (sr / hz) * 0.045; y1 = u;
    src[i] = (d + alea() * air * (0.35 + u)) * g;
  }
  // filtres de formants en parallèle, coefficients recalculés toutes les 32 trames avec glissement d'une voyelle à l'autre
  const nf = 5, st = Array.from({ length: nf }, () => [0, 0]), cur = FORMANTS.a.map((f) => f.slice());
  let co = [];
  for (let i = 0; i < N; i++) {
    if (i % 32 === 0) {
      const k = Math.min(nc - 1, (i / sr) * C | 0), cible = FORMANTS[vo[k]] || cur, hz = f0[k] ? midiEnHz(f0[k]) : 0;
      co = cur.map((c, j) => {
        for (let q = 0; q < 3; q++) c[q] += (cible[j][q] - c[q]) * 0.02;
        let f = c[0] * timbre; if (j === 0 && hz > f) f = hz * 1.02;       // le premier formant suit la note dans l'aigu
        const r = Math.exp((-Math.PI * c[1] * 1.15) / sr), w = (2 * Math.PI * Math.min(f, sr * 0.45)) / sr;
        return [2 * r * Math.cos(w), -r * r, (1 - r) * Math.sqrt(1 - 2 * r * Math.cos(2 * w) + r * r) * Math.pow(10, c[2] / 20) * (j % 2 ? -1 : 1)];
      });
    }
    let y = 0;
    for (let j = 0; j < nf; j++) { const z = st[j], v = co[j][2] * src[i] + co[j][0] * z[0] + co[j][1] * z[1]; z[1] = z[0]; z[0] = v; y += v; }
    out[i] = y;
  }
  let mx = 0; for (const v of out) mx = Math.max(mx, Math.abs(v));
  if (mx > 0) { const k = volume / mx; for (let i = 0; i < N; i++) out[i] *= k; }
  return out;
}

/* Piano simple : partiels légèrement inharmoniques, le marteau, une décroissance par partiel. */
export function piano(notes, sr, { volume = 0.5, fin = 0.8 } = {}) {
  const dur = notes.reduce((m, n) => Math.max(m, n.t + n.dur), 0) + fin, out = new Float32Array(Math.ceil(dur * sr));
  for (const n of notes) {
    const f = midiEnHz(n.midi), o = Math.round(n.t * sr), L = Math.min(out.length - o, Math.round((n.dur + 0.5) * sr)), g = n.gain ?? 1;
    for (let h = 1; h <= 10; h++) {
      const fh = f * h * Math.sqrt(1 + 0.0004 * h * h); if (fh > sr * 0.42) break;
      const a = (g * Math.pow(h, -1.25) * (h % 7 === 0 ? 0.25 : 1)) * (1 - 0.4 * Math.max(0, (n.midi - 72) / 36)), tau = (2.6 / (1 + 0.5 * h)) * Math.pow(2, (60 - n.midi) / 24), w = (2 * Math.PI * fh) / sr;
      const c = Math.cos(w) * 2; let y1 = Math.sin(-w + h), y2 = Math.sin(-2 * w + h), dec = Math.exp(-1 / (tau * sr)), e = 1;
      for (let i = 0; i < L; i++) {
        const y = c * y1 - y2; y2 = y1; y1 = y; e *= dec;
        const r = i / sr, env = Math.min(1, r / 0.003) * (r > n.dur ? Math.max(0, 1 - (r - n.dur) / 0.22) : 1);
        out[o + i] += y * a * e * env;
      }
    }
  }
  let mx = 0; for (const v of out) mx = Math.max(mx, Math.abs(v)); if (mx > 0) for (let i = 0; i < out.length; i++) out[i] *= volume / mx;
  return out;
}
