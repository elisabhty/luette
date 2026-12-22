/* Petits outils d'écran. */
/* Espaces insécables à la française, posées partout. */
export const fr = (s) => s.replace(/ ([?!;:»%])/g, '\u00a0$1').replace(/« /g, '«\u00a0').replace(/(\d) (?=[a-zà-ÿ])/gi, '$1\u00a0').replace(/([a-zà-ÿ])-(moi|toi|la|le|les|tu|je|on|ton|tons)\b/gi, '$1\u2060-\u2060$2');
export function h(sel, props, ...enfants) {
  const [tag, ...cl] = sel.split('.'); const e = document.createElement(tag || 'div'); if (cl.length) e.className = cl.join(' ');
  if (props && (props instanceof Node || typeof props !== 'object' || Array.isArray(props))) { enfants.unshift(props); props = null; }
  for (const k in props || {}) { const v = props[k]; if (v == null || v === false) continue; if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'html') e.innerHTML = v; else if (k === 'style') { for (const q in v) if (q.startsWith('--')) e.style.setProperty(q, v[q]); else e.style[q] = v[q]; } else if (k in e && !k.startsWith('aria') && k !== 'role') e[k] = v; else e.setAttribute(k, v === true ? '' : v); }
  const met = (x) => { if (x == null || x === false) return; if (Array.isArray(x)) x.forEach(met); else e.append(typeof x === 'string' ? fr(x) : x); }; enfants.forEach(met); return e;
}
const sv = (d, plein) => `<svg viewBox="0 0 24 24" fill="${plein ? 'currentColor' : 'none'}" stroke="${plein ? 'none' : 'currentColor'}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
export const I = {
  chanter: sv('<path d="M7 2h10c-2.2 1-3.4 2.6-3.4 5 0 2 4.9 3.6 4.900 8.400A6.500 6.500 0 0 1 12 22a6.500 6.500 0 0 1-6.500-6.600C5.500 10.600 10.400 9 10.400 7 10.400 4.600 9.200 3 7 2z"/>', true),
  chansons: sv('<path d="M9 18V5.500L20 3v12.500"/><circle cx="6" cy="18" r="3" fill="currentColor"/><circle cx="17" cy="15.500" r="3" fill="currentColor"/>'),
  miroir: sv('<path d="M2 12c2 0 2-5 4-5s2 11 4.500 11S13 4 15.500 4s2 9 3.500 9 1.500-2 3-2"/>'),
  voix: sv('<path d="M4 20V9M9.300 20V4M14.600 20v-9M20 20V7" stroke-width="4"/>'),
  joue: sv('<path d="M7 4.500v15a1 1 0 0 0 1.500.900l12-7.500a1 1 0 0 0 0-1.800l-12-7.500A1 1 0 0 0 7 4.500z"/>', true),
  stop: sv('<rect x="6" y="6" width="12" height="12" rx="3"/>', true),
  ferme: sv('<path d="M5 5l14 14M19 5L5 19" stroke-width="3"/>'),
  retour: sv('<path d="M15 4l-8 8 8 8" stroke-width="3"/>'),
  reglages: sv('<path d="M4 7h9M18 7h2M4 17h2M11 17h9"/><circle cx="15.500" cy="7" r="2.500"/><circle cx="8.500" cy="17" r="2.500"/>'),
  micro: sv('<rect x="9" y="2.500" width="6" height="11.500" rx="3" fill="currentColor"/><path d="M5 11.500a7 7 0 0 0 14 0M12 18.500V22"/>'),
  partage: sv('<path d="M12 15V3M7.500 7.500L12 3l4.500 4.500M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/>'),
  plus: sv('<path d="M12 5v14M5 12h14" stroke-width="3"/>'), moins: sv('<path d="M5 12h14" stroke-width="3"/>'),
};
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
