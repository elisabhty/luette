/* Trouver le bon ton pour une voix, la tonalité d'une mélodie, et des accords qui l'accompagnent. */
import { attendu } from './eleve.js';
import { ambitus } from './chansons.js';

export function meilleurTon(el, ch) {
  const [a, b] = ambitus(ch), v = el.voix; let best = null;
  const milieu = v ? (v.confortBas + v.confortHaut) / 2 : 62, base = Math.round(milieu - (a + b) / 2);
  for (let s = base - 7; s <= base + 7; s++) {
    let c = 0, w = 0;
    for (const n of ch.phrases.flat()) { const m = n.midi + s, e = v ? attendu(el, m).e : 38; const hors = v ? Math.max(0, m - (v.aigu - 2)) * 60 + Math.max(0, v.grave + 1 - m) * 60 + Math.max(0, m - v.confortHaut) * 5 : 0; c += (e + hors) * n.dur; w += n.dur; }
    c = c / w + Math.abs(s - base) * 0.4; if (!best || c < best.c) best = { c, s };
  }
  return best.s;
}
const PM = [6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88], Pm = [6.33, 2.68, 3.52, 5.38, 2.6, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17];
export function tonalite(notes) {
  const h = new Array(12).fill(0); notes.forEach((n, i) => { h[((Math.round(n.midi) % 12) + 12) % 12] += n.dur * (i === notes.length - 1 ? 2 : 1); });
  const cor = (p, r) => { let s = 0, mh = h.reduce((a, b) => a + b) / 12, mp = p.reduce((a, b) => a + b) / 12, a = 0, b = 0; for (let i = 0; i < 12; i++) { const x = h[(i + r) % 12] - mh, y = p[i] - mp; s += x * y; a += x * x; b += y * y; } return s / Math.sqrt(a * b || 1); };
  let best = { c: -2 }; for (let r = 0; r < 12; r++) for (const [mode, p] of [['majeur', PM], ['mineur', Pm]]) { const c = cor(p, r); if (c > best.c) best = { c, r, mode }; }
  return best;
}
/* Accords : un par mesure (ou demi-mesure), chemin de Viterbi sur les accords du ton. */
export function accords(notes, pas, k, levee = 0) {
  if (levee) notes = notes.map((n) => ({ ...n, t: n.t - levee }));
  const fin = Math.max(...notes.map((n) => n.t + n.dur)), N = Math.max(1, Math.ceil(fin / pas - 0.05));
  const maj = k.mode === 'majeur', D = maj ? [[0, 4, 7, 'I'], [5, 9, 0, 'IV'], [7, 11, 2, 'V'], [9, 0, 4, 'vi'], [2, 5, 9, 'ii']] : [[0, 3, 7, 'i'], [5, 8, 0, 'iv'], [7, 11, 2, 'V'], [8, 0, 3, 'VI'], [3, 7, 10, 'III'], [10, 2, 5, 'VII']];
  const T = (a, b) => (a === b ? 0.25 : { 'V>I': 0, 'V>i': 0, 'IV>V': .1, 'iv>V': .1, 'I>IV': .1, 'I>V': .1, 'i>iv': .1, 'i>V': .1, 'IV>I': .15, 'ii>V': 0, 'vi>ii': .1, 'I>vi': .2, 'VII>III': .1, 'III>VI': .15 }[a + '>' + b] ?? 0.5);
  let prec = null; const ret = [];
  for (let i = 0; i < N; i++) {
    const w = new Array(12).fill(0); let tot = 0;
    for (const n of notes) { const d = Math.min(n.t + n.dur, (i + 1) * pas) - Math.max(n.t, i * pas); if (d > 0) { const p = (((Math.round(n.midi) - k.r) % 12) + 12) % 12, g = d * (n.t >= i * pas - 0.02 && n.t < i * pas + 0.05 ? 1.7 : 1); w[p] += g; tot += g; } }
    const c = D.map((a, j) => { const dans = w[a[0]] + w[a[1]] + w[a[2]] * 0.95; return (tot ? (1 - dans / tot) * 1.6 : 0.2) + j * 0.05 + (i === 0 && j ? 0.35 : 0) + (i === N - 1 && j ? 0.6 : 0); });
    const cum = c.map((e, j) => { if (!prec) return { c: e, b: 0 }; let b = 0, m = 1e9; prec.forEach((q, l) => { const z = q.c + T(D[l][3], D[j][3]); if (z < m) { m = z; b = l; } }); return { c: m + e, b }; });
    ret.push(cum); prec = cum;
  }
  let j = 0; prec.forEach((q, l) => { if (q.c < prec[j].c) j = l; }); const out = new Array(N);
  for (let i = N - 1; i >= 0; i--) { out[i] = { t: i * pas + levee, dur: pas, nom: D[j][3], pcs: D[j].slice(0, 3).map((x) => (x + k.r) % 12) }; j = ret[i][j].b; }
  return out;
}
/* Voix du chœur : tierce dans la gamme (ou note d'accord), dessous ou dessus. */
export function harmonise(notes, k, saut) {
  const g = (k.mode === 'majeur' ? [0, 2, 4, 5, 7, 9, 11] : [0, 2, 3, 5, 7, 8, 10]).map((x) => (x + k.r) % 12);
  return notes.map((n) => { const m = Math.round(n.midi); let i = g.indexOf(((m % 12) + 12) % 12), dec = 0; if (i < 0) { i = g.indexOf((((m - 1) % 12) + 12) % 12); dec = 0; if (i < 0) i = 0; } let q = m, c = 0; const s = Math.sign(saut); while (c < Math.abs(saut)) { q += s; if (g.includes(((q % 12) + 12) % 12)) c++; } return { ...n, midi: q + dec }; });
}
