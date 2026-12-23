/* Dire simplement ce qu'on a mesuré. */
import { nomNote } from './cerveau/eleve.js';
export const ampleur = (c) => { const a = Math.abs(c); return a < 22 ? 'un poil' : a < 42 ? 'un peu' : a < 68 ? 'nettement' : a < 88 ? 'presque un demi-ton' : a < 125 ? 'un demi-ton' : 'plus d’un demi-ton'; };
/* Un écart en cents, traduit en note sur 100 : 20 cents valent encore 91, un demi-ton entier tombe à 23. */
export const note100 = (c) => Math.round(100 / (1 + (Math.abs(c) / 58) ** 2.2));
export const palier = (n) => (n >= 78 ? 'bon' : n >= 52 ? 'moyen' : 'loin');
export const COULEUR = { bon: 'var(--juste)', moyen: 'var(--presque)', loin: 'var(--loin)' };
export const cents = (c) => `${Math.round(Math.abs(c))} cents`;
export const ou = (r) => (r.s && r.s !== '-' && r.s !== 'la' && r.s !== 'ou' ? `« ${r.s} », sur le ${nomNote(r.but ?? r.midi, false)}` : `le ${nomNote(r.but ?? r.midi)}`);
export const Ou = (r) => (r.s && r.s !== '-' && r.s !== 'la' && r.s !== 'ou' ? `« ${r.s} »` : `Ton ${nomNote(r.but ?? r.midi)}`);
export function decrit(sy, prise) {
  const r = sy.r, N = Ou(r), A = prise ? prise.notes.filter((n, i) => i !== sy.note && !n.manque) : [], reste = A.length ? A.reduce((s, n) => s + Math.abs(n.err), 0) / A.length : null;
  const contexte = reste == null ? 'Cherchons ce qui se passe là.' : reste < Math.abs(r.err) * 0.55 ? 'Le reste de la phrase tient bien mieux. Cherchons ce qui se passe là.' : `Toute la phrase penche un peu${r.err < 0 ? ' vers le bas' : ' vers le haut'}, et c’est là que ça s’entend le plus.`;
  switch (sy.type) {
    case 'chute': return { titre: `${N} démarre bien, puis descend`, detail: 'La note est bonne au départ, puis elle glisse vers le bas.', bulle: 'descend' };
    case 'arrivee': return { titre: `${N} arrive par en dessous`, detail: 'Tu le prends trop bas, puis tu le rejoins.', bulle: 'par en dessous' };
    case 'bas': return { titre: `${N} est ${ampleur(r.err)} trop bas`, detail: contexte, bulle: 'trop bas' };
    case 'haut': return { titre: `${N} est ${ampleur(r.err)} trop haut`, detail: contexte, bulle: 'trop haut' };
    case 'tremble': return { titre: `${N} tremble`, detail: 'La hauteur est bonne en moyenne, mais elle ne tient pas en place.', bulle: 'tremble' };
    default: return { titre: `${N} reste flou`, detail: 'Il passe autour de la note sans s’y poser.', bulle: 'flou' };
  }
}
export function bravo(prise) {
  const e = prise.ecart; const v = prise.notes.find((r) => !r.manque && r.vib);
  const t = e < 18 ? 'Très juste' : e < 27 ? 'C’est juste' : 'C’est en place'; let d = e < 18 ? 'Tes notes tombent pile là où il faut.' : 'Tes notes restent près de la cible, du début à la fin.';
  if (v) d += ` Et ton vibrato bat ${Math.round(v.vib.hz)} fois par seconde.`;
  if (prise.octave) d += prise.octave < 0 ? ' Tu chantes une octave plus bas que moi, c’est très bien.' : ' Tu chantes une octave plus haut que moi, c’est très bien.';
  return { titre: t, detail: d };
}
export const POURQUOI_ESSAI = (a, b) => `C’est l’essai qui départage le mieux ${a} et ${b}.`;
