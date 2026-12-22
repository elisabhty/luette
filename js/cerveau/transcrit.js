/* « Apprends-lui ta chanson » : un fredonnement devient des notes, puis des phrases à travailler. */
import { contour } from '../dsp/hauteur.js';
import { marques, mediane } from '../dsp/voix.js';

export function transcrit(pcm, sr, { seuilRms = 0.0025 } = {}) {
  const ct = contour(pcm, sr, { seuilRms }), { midi, rms, pas, n } = ct;
  // l'élève ne chante pas forcément au diapason : on cherche son accordage
  let x = 0, y = 0; for (let i = 2; i < n - 2; i++) if (!Number.isNaN(midi[i]) && Math.abs(midi[i + 2] - midi[i - 2]) < 0.35) { const a = 2 * Math.PI * midi[i]; x += Math.cos(a) * rms[i]; y += Math.sin(a) * rms[i]; }
  const dec = Math.atan2(y, x) / (2 * Math.PI);
  // segmentation : états = demi-tons, changer coûte
  const v = []; for (let i = 0; i < n; i++) if (!Number.isNaN(midi[i])) v.push(midi[i] - dec);
  if (v.length < 25) return null;
  const lo = Math.floor(Math.min(...v)) - 1, hi = Math.ceil(Math.max(...v)) + 1, S = hi - lo + 2; // dernier = silence
  let C = new Float64Array(S); const R = [];
  for (let i = 0; i < n; i++) {
    let bi = 0; for (let s = 1; s < S; s++) if (C[s] < C[bi]) bi = s;
    const D = new Float64Array(S), r = new Uint8Array(S), cout = i ? 5.5 : 0;
    for (let s = 0; s < S; s++) {
      let c = C[s], b = s; if (C[bi] + cout < c) { c = C[bi] + cout; b = bi; }
      const m = midi[i], e = s === S - 1 ? (Number.isNaN(m) ? 0 : 1.5) : Number.isNaN(m) ? 0.8 : Math.min(3, Math.abs(m - dec - lo - s) ** 1.3 * 1.6);
      D[s] = c + e; r[s] = b;
    }
    C = D; R.push(r);
  }
  let s = 0; for (let k = 1; k < S; k++) if (C[k] < C[s]) s = k; const et = new Array(n);
  for (let i = n - 1; i >= 0; i--) { et[i] = s; s = R[i][s]; }
  let notes = [], rm = 0; for (const q of rms) rm = Math.max(rm, q);
  for (let i = 0; i < n;) { let j = i; while (j < n && et[j] === et[i]) j++; if (et[i] !== S - 1) notes.push({ i, j, m: et[i] + lo }); i = j; }
  // même note répétée : un creux net du volume la coupe
  const coupe = [];
  for (const q of notes) { let a = q.i; for (let i = q.i + 9; i < q.j - 9; i++) { const L = Math.max(...rms.subarray(Math.max(q.i, i - 14), i - 4)), Rr = Math.max(...rms.subarray(i + 4, Math.min(q.j, i + 15))); if (rms[i] < 0.45 * Math.min(L, Rr) && rms[i] <= rms[i - 1] && rms[i] <= rms[i + 1]) { coupe.push({ i: a, j: i, m: q.m }); a = i; i += 9; } } coupe.push({ i: a, j: q.j, m: q.m }); }
  notes = coupe.filter((q) => (q.j - q.i) * pas >= 0.09);
  // une note minuscule entre deux est un passage, pas une note
  notes = notes.filter((q, k) => !((q.j - q.i) * pas < 0.13 && notes[k - 1] && notes[k + 1] && Math.sign(notes[k + 1].m - q.m) === Math.sign(q.m - notes[k - 1].m) && q.i - notes[k - 1].j < 3 && notes[k + 1].i - q.j < 3));
  if (notes.length < 2) return null;
  const t0 = notes[0].i * pas;
  let N = notes.map((q) => ({ t: q.i * pas - t0, dur: (q.j - q.i) * pas, midi: q.m, v: 'a', dec: (mediane(midi.subarray(q.i, q.j)) - dec - q.m) * 100 }));
  N.forEach((q, k) => { const s2 = N[k + 1]; if (s2 && s2.t - q.t - q.dur < 0.14) q.dur = s2.t - q.t; });
  // phrases : on coupe aux respirations, sinon toutes les 10 notes environ
  const P = [[]]; N.forEach((q, k) => { const c = P[P.length - 1], p = N[k - 1]; const trou = p ? q.t - p.t - p.dur : 0; if (c.length && ((trou > 0.28 && c.length >= 3) || (c.length >= 11 && p.dur > 0.5) || c.length >= 16)) P.push([q]); else c.push(q); });
  if (P.length > 1 && P[P.length - 1].length < 3) { const d = P.pop(); P[P.length - 1].push(...d); }
  return { accordage: dec * 100, notes: N, phrases: P.map((p) => p.map((q) => ({ ...q, t: q.t - p[0].t }))), ct };
}
export function chansonDe(tr, titre) { return { id: 'moi-' + Date.now().toString(36), titre, origine: 'Apprise de ta voix', bpm: 60, mesure: 2, perso: true, phrases: tr.phrases.map((p) => p.map(({ t, dur, midi, v }) => ({ t, dur, midi, v }))) }; }
export { marques };
