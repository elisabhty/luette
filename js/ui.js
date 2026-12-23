/* Petits outils d'écran. */
import { I } from './icones.js';
/* Espaces insécables à la française, posées partout. */
export const fr = (s) => s.replace(/ ([?!;:»%])/g, '\u00a0$1').replace(/« /g, '«\u00a0').replace(/(\d) (?=[a-zà-ÿ])/gi, '$1\u00a0').replace(/([a-zà-ÿ])-(moi|toi|la|le|les|tu|je|on|ton|tons)\b/gi, '$1\u2060-\u2060$2');
export function h(sel, props, ...enfants) {
  const [tag, ...cl] = sel.split('.'); const e = document.createElement(tag || 'div'); if (cl.length) e.className = cl.join(' ');
  if (props && (props instanceof Node || typeof props !== 'object' || Array.isArray(props))) { enfants.unshift(props); props = null; }
  for (const k in props || {}) { const v = props[k]; if (v == null || v === false) continue; if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'html') e.innerHTML = v; else if (k === 'style') { for (const q in v) if (q.startsWith('--')) e.style.setProperty(q, v[q]); else e.style[q] = v[q]; } else if (k in e && !k.startsWith('aria') && k !== 'role') e[k] = v; else e.setAttribute(k, v === true ? '' : v); }
  const met = (x) => { if (x == null || x === false) return; if (Array.isArray(x)) x.forEach(met); else e.append(typeof x === 'string' ? fr(x) : x); }; enfants.forEach(met); return e;
}
export const ico = (n) => { const s = document.createElement('span'); s.innerHTML = I[n]; return s.firstChild; };
export const attends = (ms) => new Promise((r) => setTimeout(r, ms));
export function toast(t) { document.querySelector('.toast')?.remove(); const e = h('div.toast', { role: 'status' }, t); document.body.append(e); setTimeout(() => e.remove(), 3600); }
export const nf = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 }); export const nf1 = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 1, minimumFractionDigits: 1 });
export const pc = (x) => nf.format(x * 100) + '\u202f%';
export const pluriel = (n, un, des) => `${nf.format(n)} ${n < 2 ? un : des}`;
export const jour = (t) => new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long' }).format(t);
export const Mjs = (s) => s.charAt(0).toUpperCase() + s.slice(1);
export function inter(etat, f, nom) { const b = h('button.inter', { role: 'switch', 'aria-checked': String(!!etat), 'aria-label': nom, onclick: () => { const v = b.getAttribute('aria-checked') !== 'true'; b.setAttribute('aria-checked', String(v)); f(v); } }); return b; }
export function choix(opts, val, f, nom) { const g = h('div.choix', { role: 'group', 'aria-label': nom }); opts.forEach(([v, t]) => g.append(h('button', { type: 'button', 'aria-pressed': String(v === val), onclick: (e) => { [...g.children].forEach((x) => x.setAttribute('aria-pressed', 'false')); e.currentTarget.setAttribute('aria-pressed', 'true'); f(v); } }, t))); return g; }
