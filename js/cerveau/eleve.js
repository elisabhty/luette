/* Ce que Luette sait de ta voix. Tout tient dans un objet JSON gardé sur l'appareil. */
import { IDS } from './causes.js';

export const NOTES = ['do', 'do♯', 'ré', 'mi♭', 'mi', 'fa', 'fa♯', 'sol', 'sol♯', 'la', 'si♭', 'si'];
export const nomNote = (m, octave = true) => { const r = Math.round(m); return NOTES[((r % 12) + 12) % 12] + (octave ? Math.floor(r / 12) - 2 : ''); }; // la3 = 440 Hz, à la française

export const neuf = () => ({
  version: 1, cree: null, accueilli: false,
  voix: null,             // {grave, aigu, confortBas, confortHaut, parle, tenue, hnr, proj}
  carte: {}, sauts: {}, voyelles: {}, causes: {}, remedes: {},
  comp: { justesse: { m: 0, n: 0 }, tenue: { m: 0, n: 0 }, attaque: { m: 0, n: 0 }, souffle: { m: 0, n: 0 }, sauts: { m: 0, n: 0 } },
  enquetes: [], seances: [], formes: [], chansons: [], historique: {},
  reglages: { casque: false, guide: 'luette', voixCoach: true, retour: 'fort' },
});

const JOUR = 86400000;
const EWMA = (o, v, k = 0.25) => { const a = Math.max(k, 1 / ((o.n || 0) + 1)); return (o.e ?? v) + (v - (o.e ?? v)) * a; };

/* Range une prise dans la carte : par note, par saut, par voyelle. */
export function retiens(el, prise, t = Date.now()) {
  let prec = null;
  for (const r of prise.notes) {
    if (r.manque) { prec = null; continue; }
    const m = Math.round(r.but), e = Math.min(200, r.abs);
    const c = (el.carte[m] ||= { n: 0 });
    c.e = EWMA(c, e); c.b = (c.b ?? r.err) + (r.err - (c.b ?? r.err)) * Math.max(0.25, 1 / (c.n + 1)); c.h = (c.h ?? r.hnr) + (r.hnr - (c.h ?? r.hnr)) * 0.3; c.n++; c.t = t;
    if (prec !== null && m !== prec.m) { const d = m - prec.m, k = (d > 0 ? '+' : '') + d; const s = (el.sauts[k] ||= { n: 0 }); s.e = EWMA(s, Math.min(200, Math.abs(r.err) * 0.6 + Math.abs(Math.min(0, r.debut)) * 0.4)); s.n++; s.t = t; }
    const v = r.v || 'a', y = (el.voyelles[v] ||= { n: 0 }); y.e = EWMA(y, e, 0.12); y.n++;
    prec = { m };
    const pt = (k, val) => { const q = el.comp[k]; if (!q) return; const w = Math.max(0.08, 1 / (q.n + 1)); q.m += (val - q.m) * w; q.n++; };
    pt('justesse', 100 * Math.exp(-Math.abs(r.err) / 60));
    pt('attaque', 100 * Math.exp(-Math.abs(Math.min(0, r.debut)) / 90));
    if (r.dur > 0.7) pt('tenue', 100 * Math.exp(-r.tremble / 22));
    if (r.dur > 1) pt('souffle', 100 * Math.exp(-Math.max(0, -r.chute) / 45));
  }
  const S = Object.values(el.sauts).filter((s) => s.n > 1); if (S.length) { el.comp.sauts.m = S.reduce((a, s) => a + 100 * Math.exp(-s.e / 60), 0) / S.length; el.comp.sauts.n = S.reduce((a, s) => a + s.n, 0); }
  const j = new Date(t).toISOString().slice(0, 10), h = (el.historique[j] ||= { e: 0, n: 0 });
  h.e += (prise.ecart - h.e) / (h.n + 1); h.n++;
}

/* Écart attendu sur une note : moyenne des notes voisines, avec un doute quand on l'a peu entendue, et l'oubli qui remonte. */
export function attendu(el, m, t = Date.now()) {
  let s = 1.6 * 38, w = 1.6;
  const v = el.voix; if (v) { const d = Math.max(0, m - v.confortHaut, v.confortBas - m); s += 1.6 * d * 9; }
  for (let k = -4; k <= 4; k++) { const c = el.carte[m + k]; if (!c) continue; const age = (t - (c.t || t)) / JOUR, g = (k ? Math.exp((-k * k) / 4.5) : 2.5) * Math.min(6, c.n) * Math.pow(0.5, age / 21); s += g * c.e; w += g; }
  return { e: s / w, doute: 1.6 / w };
}
export function attenduSaut(el, d) {
  if (!d) return { e: 0, doute: 0 };
  const base = 6 + Math.max(0, Math.abs(d) - 2) * 3.2; let s = 1.5 * base, w = 1.5;
  for (let k = -1; k <= 1; k++) { const q = d + k; const c = el.sauts[(q > 0 ? '+' : '') + q]; if (c && Math.sign(q) === Math.sign(d)) { const g = (k ? 0.4 : 1) * Math.min(6, c.n); s += g * c.e; w += g; } }
  return { e: s / w, doute: 1.5 / w };
}
/* Chances de réussir une phrase (toutes les notes à moins d'un tiers de demi-ton environ). */
export function chances(el, notes, t) {
  let l = 0, W = 0; notes.forEach((n, i) => { const a = attendu(el, n.midi, t).e, d = i ? attenduSaut(el, n.midi - notes[i - 1].midi).e : 0; const vite = Math.max(0, 0.32 - n.dur) * 60; const e = Math.hypot(a, d * 0.8) + vite; l += (1 / (1 + Math.exp((e - 47) / 11))) * n.dur; W += n.dur; });
  return l / W;
}

export function noteCause(el, p, cause) { for (const k of IDS) el.causes[k] = (el.causes[k] || 0) * 0.93 + p[k] * 0.9; if (cause) el.causes[cause] += 0.35; }

/* Quel remède pour cette cause ? Tirage de Thompson : celui qui marche sur toi revient, les autres gardent leur chance. */
export function choisitRemede(el, liste, alea = Math.random) {
  const gam = (k) => { let s = 0; for (let i = 0; i < k; i++) s -= Math.log(1 - alea() * 0.999999); return s; };
  let best = null; for (const r of liste) { const c = el.remedes[r.id] || { ok: 0, ko: 0 }; const a = gam(1 + Math.round(c.ok)), b = gam(1 + Math.round(c.ko)), v = a / (a + b); if (!best || v > best.v) best = { v, r }; }
  return best.r;
}
export const noteRemede = (el, id, ok) => { const c = (el.remedes[id] ||= { ok: 0, ko: 0 }); if (ok) c.ok++; else c.ko++; };

/* La forme du jour, comparée à tes échauffements précédents. */
export function forme(el, { hnr, jitter, aigu }) {
  const h = el.formes.slice(-12); let etat = 'connaissance', raison = '';
  if (h.length >= 3) {
    const st = (k) => { const x = h.map((f) => f[k]).filter((v) => v != null && !Number.isNaN(v)); const m = x.reduce((a, b) => a + b, 0) / x.length; return { m, s: Math.max(k === 'jitter' ? 0.12 : 1.1, Math.sqrt(x.reduce((a, b) => a + (b - m) ** 2, 0) / x.length)) }; };
    const zh = (hnr - st('hnr').m) / st('hnr').s, zj = (jitter - st('jitter').m) / st('jitter').s, za = (aigu - st('aigu').m) / Math.max(1.5, st('aigu').s);
    const score = -zh + zj * 0.7 - za * 0.8;
    etat = score > 4.2 ? 'repos' : score > 2.4 ? 'fatigue' : score < -1.8 ? 'grande' : 'bonne';
    raison = -zh > Math.max(zj * 0.7, -za * 0.8) ? 'souffle' : zj * 0.7 > -za * 0.8 ? 'grain' : 'aigu';
  }
  el.formes.push({ t: Date.now(), hnr, jitter, aigu, etat }); if (el.formes.length > 60) el.formes.shift();
  return { etat, raison };
}

/* Le point le plus rentable à travailler, avec la phrase qui l'explique. */
export function priorite(el, t = Date.now()) {
  const v = el.voix; if (!v) return null; const L = [];
  for (let m = v.confortBas; m <= v.confortHaut; m++) { const a = attendu(el, m, t); L.push({ type: 'note', m, gain: a.e - 25 + a.doute * 8, e: a.e, su: el.carte[m]?.n || 0 }); }
  for (const k in el.sauts) { const s = el.sauts[k]; if (s.n > 1 && Math.abs(+k) >= 3 && Math.abs(+k) <= 9) L.push({ type: 'saut', d: +k, gain: (s.e - 18) * 1.1, e: s.e, su: s.n }); }
  return L.sort((a, b) => b.gain - a.gain)[0];
}

export const niveauGlobal = (el) => { const c = el.comp, k = Object.keys(c).filter((x) => c[x].n); return k.length ? Math.round(k.reduce((s, x) => s + c[x].m, 0) / k.length) : 0; };
export function serie(el, t = Date.now()) { const j = new Set(el.seances.map((s) => new Date(s.t).toDateString())); let n = 0, d = new Date(t); if (!j.has(d.toDateString())) d = new Date(d - JOUR); while (j.has(d.toDateString())) { n++; d = new Date(d - JOUR); } return n; }

/* Le registre le plus proche, d'après le milieu de l'étendue. Une indication, pas un classement. */
const REGISTRES = [['basse', 52], ['baryton', 57], ['ténor', 60.5], ['alto', 65], ['mezzo', 69], ['soprano', 72.5]];
export const registre = (v) => REGISTRES.reduce((a, b) => (Math.abs(b[1] - (v.grave + v.aigu) / 2) < Math.abs(a[1] - (v.grave + v.aigu) / 2) ? b : a))[0];
