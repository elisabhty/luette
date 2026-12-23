/* Trois anneaux pour lire une prise d'un coup d'œil. */
import { h, nf } from './ui.js';
import { note100, palier, COULEUR } from './mots.js';
export function mesure(prise) {
  const N = prise.notes.filter((n) => !n.manque), moy = (f) => { let s = 0, w = 0; for (const n of N) { const v = f(n); if (v == null) continue; s += v * n.dur; w += n.dur; } return w ? Math.round(s / w) : null; };
  return { justesse: moy((n) => note100(n.err)), arrivees: moy((n) => note100(Math.min(0, n.debut) * 0.8)), tenue: moy((n) => (n.dur < 0.4 ? null : note100(n.tremble * 2.2 + Math.max(0, -n.chute) * 0.8))) };
}
export function anneau(v) {
  const C = 2 * Math.PI * 28, e = h('div.anneau', { style: { '--c': COULEUR[palier(v)] }, html: `<svg viewBox="0 0 64 64" aria-hidden="true"><circle class="f" cx="32" cy="32" r="28"/><circle class="v" cx="32" cy="32" r="28" stroke-dasharray="${C}" stroke-dashoffset="${C}"/></svg>` }); e.append(h('b', nf.format(v)));
  requestAnimationFrame(() => requestAnimationFrame(() => { e.querySelector('.v').style.strokeDashoffset = C * (1 - Math.max(0.02, v / 100)); })); return e;
}
const NOMS = { justesse: 'Justesse', arrivees: 'Arrivées', tenue: 'Tenue' };
export function anneaux(prise) { const m = mesure(prise); return h('ul.bilans', Object.keys(NOMS).filter((k) => m[k] != null).map((k) => h('li', { 'aria-label': `${NOMS[k]} : ${m[k]} sur 100` }, anneau(m[k]), h('span', NOMS[k])))); }
