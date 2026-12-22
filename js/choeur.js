/* Les cadeaux : ta voix juste, et ton chœur. */
import { marques } from './dsp/voix.js';
import { accorde, courbeJuste } from './dsp/justesse.js';
import { tonalite, harmonise } from './cerveau/harmonie.js';
import { chante } from './dsp/chanteuse.js';
import { accords } from './cerveau/harmonie.js';

const cadre = (p) => p.prise.notes.filter((n) => !n.manque).map((n) => ({ ...n, midi: n.midi + p.prise.octave }));
export function juste(p, opts) { if (!p.juste || opts) { const s = (p.segs ||= marques(p.pcm, p.sr, p.prise.ct)); const x = accorde(p.pcm, p.sr, s, courbeJuste(p.prise.ct, cadre(p), opts)); if (opts) return x; p.juste = x; } return p.juste; }
/* Le contour d'une prise corrigée, pour le dessin : la note visée avec la vie de la voix. */
export function contourJuste(p) { const c = p.prise.ct, f = courbeJuste(c, cadre(p)); return { ...c, midi: c.midi.map((m, i) => (Number.isNaN(m) ? NaN : f(i * c.pas))) }; }

/* Voix ajoutées : tierces dans la gamme, doublures, et une basse. Rend des pistes à lancer ensemble. */
export function choeur(p, { ton } = {}) {
  const N = cadre(p), k = ton || tonalite(N), s = (p.segs ||= marques(p.pcm, p.sr, p.prise.ct)), P = [{ x: juste(p), sr: p.sr, gain: 0.85, pan: 0, d: 0 }];
  const voix = (saut, dec, pan, gain, cents) => { const H = harmonise(N, k, saut); const x = accorde(p.pcm, p.sr, s, courbeJuste(p.prise.ct, N.map((n, i) => ({ ...n, midi: H[i].midi })), { garde: 0.55, passe: 0.07, decale: cents / 100 })); P.push({ x, sr: p.sr, gain, pan, d: dec, cents }); };
  voix(2, 0.021, -0.55, 0.5, 5); voix(-2, 0.034, 0.55, 0.52, -6); voix(0, 0.045, 0.3, 0.3, 11); voix(0, 0.052, -0.3, 0.3, -11);
  const A = accords(N.map((n) => ({ t: n.a - N[0].a, dur: n.b - n.a, midi: n.midi })), Math.max(1, (N[N.length - 1].b - N[0].a) / Math.max(2, Math.round((N[N.length - 1].b - N[0].a) / 1.4))), k);
  const basse = A.map((a) => { let m = 36 + a.pcs[0]; const moy = N.reduce((q, n) => q + n.midi, 0) / N.length; while (m < moy - 21) m += 12; return { t: Math.max(0, a.t), dur: a.dur, midi: m, v: 'ou' }; });
  P.push({ x: chante(basse, 32000, { timbre: 0.88, air: 0.09, vib: { hz: 5, cents: 14, retard: 0.3 }, attaque: 0.12, relache: 0.2, volume: 0.4 }), sr: 32000, gain: 0.42, pan: 0, d: N[0].a });
  return P;
}
/* Toutes les pistes dans un seul fichier, avec la salle. */
export async function mixe(pistes, sr, salle, { fin = 1.6, mouille = 0.4 } = {}) {
  const dur = Math.max(...pistes.map((p) => p.d + p.x.length / p.sr)) + fin, C = window.OfflineAudioContext || window.webkitOfflineAudioContext, c = new C(2, Math.ceil(dur * sr), sr);
  const conv = c.createConvolver(); if (salle) { conv.buffer = salle; } conv.connect(c.destination);
  for (const p of pistes) { const b = c.createBuffer(1, p.x.length, p.sr); b.getChannelData(0).set(p.x); const s = c.createBufferSource(); s.buffer = b; const g = c.createGain(); g.gain.value = p.gain * 0.8; s.connect(g); let q = g; if (c.createStereoPanner) { q = c.createStereoPanner(); q.pan.value = p.pan || 0; g.connect(q); } q.connect(c.destination); if (salle) { const e = c.createGain(); e.gain.value = mouille; q.connect(e); e.connect(conv); } s.start(p.d); }
  const b = await c.startRendering(); let m = 0; for (let k = 0; k < 2; k++) for (const v of b.getChannelData(k)) m = Math.max(m, Math.abs(v)); if (m > 0.95) for (let k = 0; k < 2; k++) { const x = b.getChannelData(k); for (let i = 0; i < x.length; i++) x[i] *= 0.95 / m; } return b;
}
