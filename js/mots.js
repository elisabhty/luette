/* Dire simplement ce qu'on a mesuré. */
import { nomNote } from './cerveau/eleve.js';
export const ampleur = (c) => { const a = Math.abs(c); return a < 22 ? 'un poil' : a < 42 ? 'un peu' : a < 68 ? 'nettement' : a < 88 ? 'presque un demi-ton' : a < 125 ? 'un demi-ton' : 'plus d’un demi-ton'; };
export const cents = (c) => `${Math.round(Math.abs(c))} cents`;
export const ou = (r) => (r.s && r.s !== '-' && r.s !== 'la' && r.s !== 'ou' ? `« ${r.s} », sur le ${nomNote(r.but ?? r.midi, false)}` : `le ${nomNote(r.but ?? r.midi)}`);
export const Ou = (r) => (r.s && r.s !== '-' && r.s !== 'la' && r.s !== 'ou' ? `« ${r.s} »` : `Ton ${nomNote(r.but ?? r.midi)}`);
export function decrit(sy) {
  const r = sy.r, N = Ou(r);
  switch (sy.type) {
    case 'chute': return { titre: `${N} démarre bien, puis descend`, detail: `Il perd ${cents(r.chute)} entre le début et la fin.`, bulle: 'descend' };
    case 'arrivee': return { titre: `${N} arrive par en dessous`, detail: `Tu le prends ${cents(r.debut)} trop bas, puis tu le rejoins.`, bulle: 'pris par en dessous' };
    case 'bas': return { titre: `${N} est ${ampleur(r.err)} trop bas`, detail: `L’écart est de ${cents(r.err)}. Cent cents font un demi-ton.`, bulle: `${cents(r.err)} trop bas` };
    case 'haut': return { titre: `${N} est ${ampleur(r.err)} trop haut`, detail: `L’écart est de ${cents(r.err)}. Cent cents font un demi-ton.`, bulle: `${cents(r.err)} trop haut` };
    case 'tremble': return { titre: `${N} tremble`, detail: 'La hauteur est bonne en moyenne, mais elle ne tient pas en place.', bulle: 'tremble' };
    default: return { titre: `${N} reste flou`, detail: `Il s’écarte de ${cents(r.abs)} en moyenne.`, bulle: `${cents(r.abs)} d’écart` };
  }
}
export function bravo(prise) {
  const e = prise.ecart; const v = prise.notes.find((r) => !r.manque && r.vib);
  const t = e < 18 ? 'Très juste' : e < 27 ? 'C’est juste' : 'C’est en place'; let d = `Tes notes restent à ${Math.round(e)} cents de la cible en moyenne.`;
  if (v) d += ` Et ton vibrato bat ${Math.round(v.vib.hz)} fois par seconde.`;
  if (prise.octave) d += prise.octave < 0 ? ' Tu chantes une octave plus bas que moi, c’est très bien.' : ' Tu chantes une octave plus haut que moi, c’est très bien.';
  return { titre: t, detail: d };
}
export const POURQUOI_ESSAI = (a, b) => `C’est l’essai qui départage le mieux ${a} et ${b}.`;
