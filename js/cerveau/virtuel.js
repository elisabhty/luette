/* Élèves virtuels : une voix de synthèse avec un défaut connu. Ils servent aux tests de l'enquête
   et à la démonstration « Regarde-moi écouter » (pour essayer l'appli sans chanter). */
import { chante } from '../dsp/chanteuse.js';

export const ELEVES = {
  souffle: { prenom: 'Nora' }, attaque: { prenom: 'Jules' }, oreille: { prenom: 'Inès' },
  voyelle: { prenom: 'Sacha' }, passage: { prenom: 'Lou' }, poussee: { prenom: 'Marius' },
};
const hasard = (g) => { let s = (g * 48271 + 11) % 2147483647; return () => (s = (s * 48271) % 2147483647) / 2147483647; };

export function eleveVirtuel(cause, { graine = 1, haut = 66, force = 1, bruit = 1, octave = 0 } = {}) {
  const r = hasard(graine), gauss = () => (r() + r() + r() + r() - 2) * 1.0;
  const biais = new Map(); let guide = 1; // l'image des notes, propre à chaque élève
  const image = (m) => { if (!biais.has(m)) biais.set(m, (gauss() > 0 ? 1 : -1) * (0.45 + 0.35 * r())); return biais.get(m); };
  for (let m = 36; m < 90; m++) image(m);
  let essaiN = 0;
  return {
    cause,
    /* phrase : {notes, essai, doux, moi, air} → pcm */
    chante(phrase, sr) {
      essaiN++;
      const notes = phrase.notes, tempo = 1 + gauss() * 0.05 * bruit, dep = 0.35 + r() * 0.3;
      const jeu = notes.map((n) => ({ ...n, midi: n.midi + octave, t: n.t * tempo + dep, dur: n.dur * tempo * 0.98 }));
      let souffleDepuis = 0; const debutSouffle = jeu.map((n, i) => { if (i === 0 || (phrase.air !== undefined && i === phrase.air)) souffleDepuis = n.t; return souffleDepuis; });
      const flou = jeu.map(() => gauss() * 0.11 * bruit), glisseDeb = jeu.map(() => 0.1 + r() * 0.18);
      if (phrase.moi) guide *= 0.18;
      const maxM = Math.max(...notes.map((n) => n.midi));
      const x = chante(jeu, sr, {
        timbre: octave < -6 ? 0.9 : 1.05, air: cause === 'souffle' ? 0.16 : 0.09, jitter: 0.005, graine: graine * 13 + essaiN,
        vib: null, attaque: 0.05,
        courbe: (t, i, m, n) => {
          const nn = notes[i]; let d = flou[i] + 0.05 * Math.sin(9 * t + i) * bruit;
          const lie = i > 0 && jeu[i].t - jeu[i - 1].t - jeu[i - 1].dur < 0.05;
          d -= glisseDeb[i] * Math.exp(-t / 0.045) * (lie ? 0.4 : 1);
          if (cause === 'souffle') { const u = jeu[i].t + t - debutSouffle[i]; d -= force * 0.62 * Math.max(0, u - 1.35) ** 0.9; }
          if (cause === 'attaque' && (i === 0 || nn.midi - notes[i - 1].midi >= 3 || nn.midi === maxM)) d -= force * 1.9 * Math.exp(-t / 0.24);
          if (cause === 'oreille') d += force * guide * image(nn.midi);
          if (cause === 'voyelle' && ['a', 'é', 'o'].includes(nn.v || 'a')) d -= force * 0.75 * Math.min(1, Math.max(0, (nn.midi - haut + 6) / 5));
          if (cause === 'passage') d -= force * (0.85 + 0.22 * Math.sin(27 * t)) * Math.min(1, Math.max(0, (nn.midi - haut + 2) / 2.5));
          if (cause === 'poussee' && !phrase.doux) d += force * 0.7 * Math.min(1, Math.max(0, (nn.midi - haut + 5) / 4));
          return m + d;
        },
        force: (t, i) => {
          const nn = notes[i]; let g = phrase.doux ? 0.45 : 0.8;
          if (cause === 'souffle') { const u = jeu[i].t + t - debutSouffle[i]; g *= Math.max(0.25, 1 - 0.22 * Math.max(0, u - 0.8)); }
          if (cause === 'poussee' && !phrase.doux) g *= 1 + 0.6 * Math.min(1, Math.max(0, (nn.midi - haut + 5) / 4));
          return g;
        },
        volume: phrase.doux ? 0.16 : 0.32,
      });
      const h = hasard(graine + essaiN * 31); for (let i = 0; i < x.length; i++) x[i] += (h() - 0.5) * 0.003;
      return x;
    },
    apprend(k = 0.35) { guide *= k; force *= k; },
  };
}
