/* La portée : une barre par note, le mot dessous, et la voix en trait fin. */
import { h } from './ui.js';
import { note100, palier } from './mots.js';
const CREME = '#FFF4E4', NUIT = '#0A2A2F', JUSTE = '#57E0B0', PRESQUE = '#FFCB52', EP = 16;
export class Portee {
  constructor() { this.cv = h('canvas', { 'aria-hidden': 'true' }); this.el = h('div.portee', this.cv); this.notes = []; this.traces = []; this.tete = null; this.zoom = 1; new ResizeObserver(() => { this.taille(); if (this.ph) { this.pose(); this.replace(); } }).observe(this.el); }
  taille() { const r = this.el.getBoundingClientRect(), d = Math.min(3, devicePixelRatio || 1); this.W = r.width; this.H = r.height; this.cv.width = Math.round(r.width * d); this.cv.height = Math.round(r.height * d); this.c = this.cv.getContext('2d'); this.c.setTransform(d, 0, 0, d, 0, 0); }
  montre(ph, { focus = null, cache = false } = {}) {
    this.ph = ph; this.vague = null; this.focus = focus; this.traces = []; this.tete = null; this.bulle?.remove(); this.bulle = null; if (!this.W) this.taille();
    const N = ph.notes; this.total = Math.max(...N.map((n) => n.t + n.dur)); const E = [[0, 0]]; let u = 0; N.forEach((n) => { const der = E[E.length - 1][0]; if (n.t > der + 0.01) { u += (n.t - der) ** 0.62; E.push([n.t, u]); } u += n.dur ** 0.62; E.push([n.t + n.dur, u]); }); this.ech = E.map(([a, b]) => [a, b / u]);
    const m = N.map((n) => n.midi); this.bas = Math.min(...m); this.haut = Math.max(...m);
    this.el.querySelectorAll('.note, .mot').forEach((e) => e.remove());
    this.notes = N.map((n, i) => { const e = h('div.note', h('i')); if (i === focus) e.classList.add('focus'); if (cache) e.classList.add('tue'); this.el.append(e); return e; });
    this.mots = N.map((n) => { const t = n.s ? (n.s !== '-' ? n.s : null) : ph.son || n.v || 'a'; if (!t) return null; const e = h('div.mot', { lang: ph.langue || null }, t); this.el.append(e); return e; });
    this.pose();
  }
  efface() { this.ph = null; this.el.querySelectorAll('.note, .mot').forEach((e) => e.remove()); this.notes = []; this.mots = []; this.traces = []; this.tete = null; this.bulle?.remove(); this.bulle = null; this.vague = null; }
  /* Le temps est un peu comprimé : les notes brèves gagnent de la place, les longues en rendent. */
  x(t) { const E = this.ech; if (!E) return 2; t = Math.max(0, Math.min(this.total, t)); let i = 1; while (i < E.length - 1 && t > E[i][0]) i++; const [a, u] = E[i - 1], [b, v] = E[i]; return 2 + (u + (v - u) * (b > a ? (t - a) / (b - a) : 0)) * (this.W - 4); }
  y(m) { const et = this.haut - this.bas, u = Math.max(5, Math.min(20, (this.H - 104) / (et + 1.5))); const c = (this.haut + this.bas) / 2; this.u = u; return this.H * 0.5 - 8 - (m - c) * u; }
  pose() {
    this.ph.notes.forEach((n, i) => {
      const x = this.x(n.t), w = Math.max(7, this.x(n.t + n.dur) - x - 4), y = this.y(n.midi); Object.assign(this.notes[i].style, { left: x + 'px', width: w + 'px', height: EP + 'px', top: y - EP / 2 + 'px' });
      const mot = this.mots[i]; if (!mot) return; mot.style.left = x + w / 2 + 'px'; mot.style.top = y + EP / 2 + 6 + 'px'; mot.style.fontSize = '16px'; const l = mot.offsetWidth, d = Math.min(x + w / 2, this.W - x - w / 2) * 2 + 8; // les mots longs rapetissent un peu, jamais sous 12 px
      if (l > Math.min(w + 5, d)) mot.style.fontSize = Math.max(12, (16 * Math.min(w + 5, d)) / l) + 'px';
    });
  }
  /* rappel de l'étiquette quand la portée change de taille */
  replace() { if (this.bulle && this.etq) this.etiquette(...this.etq); }
  remplit(i, p, niveau = '') { const e = this.notes[i]; if (!e) return; e.classList.toggle('moyen', niveau === 'moyen'); e.classList.toggle('loin', niveau === 'loin'); e.firstChild.style.transform = `scaleX(${Math.max(0, Math.min(1, p))})`; }
  videRemplis() { this.notes.forEach((_, i) => this.remplit(i, 0)); }
  /* Étiquette sous ou sur une note. */
  etiquette(i, texte) { this.bulle?.remove(); this.etq = [i, texte]; const n = this.ph.notes[i], b = h('div.bulle', texte); this.el.append(b); this.bulle = b; const w = b.offsetWidth / 2 + 2, H = 32, cx = Math.max(w, Math.min(this.W - w, (this.x(n.t) + this.x(n.t + n.dur)) / 2)), y = this.y(n.midi); // la place où elle couvre le moins de notes
    let best = null; for (const [d, plus] of [[-54, 0], [-78, 3], [36, 2], [58, 4], [-104, 6]]) { const top = y + d; if (top < 0 || top + H > this.H) continue; let c = plus, cache = 0; for (const [iq, q] of this.ph.notes.entries()) { const qx = this.x(q.t), qw = this.x(q.t + q.dur), qy = this.y(q.midi); const r = Math.max(0, Math.min(cx + w, qw) - Math.max(cx - w, qx)), v = Math.max(0, Math.min(top + H, qy + 30) - Math.max(top, qy - 14)); c += r * v * 0.05; if (iq !== i && v > 14) cache = Math.max(cache, r); } if (!best || c < best.c) best = { c, top, cache }; }
    b.hidden = !!best && best.cache > 26; // portée trop basse pour elle : le panneau dit déjà la même chose
    b.style.left = cx + 'px'; b.style.top = (best ? best.top : Math.max(0, y - 54)) + 'px';
  }
  /* Après la prise : le contour chanté, recalé sur les notes demandées. */
  relit(prise, { couleur = null } = {}) {
    const { midi, pas } = prise.ct, t = []; this.videRemplis();
    prise.notes.forEach((r, i) => {
      if (r.manque) return; const n = this.ph.notes[i]; let som = 0, tot = 0; const a = Math.round(r.a / pas), b = Math.round(r.b / pas);
      for (let k = a; k < b; k++) { const m = midi[k]; if (Number.isNaN(m)) { t.push(null); continue; } const y = m - prise.octave, j = Math.abs(y - n.midi) < 0.4; tot++; som += Math.min(200, Math.abs(y - n.midi) * 100); t.push({ x: n.t + ((k - a) / (b - a)) * n.dur, m: Math.max(this.bas - 5, Math.min(this.haut + 5, y)), ok: j }); }
      if (tot) this.remplit(i, 1, palier(note100(som / tot)));
    });
    this.traces = [{ p: t, couleur }]; return t;
  }
  dessine() {
    const c = this.c; if (!c) return; c.clearRect(0, 0, this.W, this.H); if (this.vague) return this._vague(c); if (!this.ph) return;
    let bout = null; for (const T of this.traces) bout = this._trace(c, T.p) || bout;
    if (this.tete != null) { const x = this.x(Math.min(this.tete, this.total)); c.fillStyle = 'rgba(255,244,228,.38)'; const h0 = Math.max(0, this.y(this.haut) - 44), h1 = Math.min(this.H, this.y(this.bas) + 48); c.beginPath(); c.roundRect(x - 1, h0, 2, h1 - h0, 1); c.fill(); if (bout && this.vivant) this._point(c, x, bout.y); }
  }
  _point(c, x, y) { c.fillStyle = 'rgba(255,244,228,.22)'; c.beginPath(); c.arc(x, y, 14, 0, 7); c.fill(); c.fillStyle = CREME; c.beginPath(); c.arc(x, y, 7, 0, 7); c.fill(); }
  _trace(c, p) {
    c.lineCap = 'round'; c.lineJoin = 'round'; let bout = null;
    for (const passe of [0, 1]) { c.strokeStyle = passe ? CREME : NUIT; c.lineWidth = passe ? 3.2 : 6; c.beginPath(); let prec = null; for (const q of p) { if (!q) { prec = null; continue; } const x = this.x(q.x), y = this.y(q.m); if (prec && x - prec.x < 40) c.lineTo(x, y); else c.moveTo(x, y); prec = { x, y }; bout = prec; } c.stroke(); }
    return bout;
  }
  /* Sirène et échauffement : une vague à suivre. vague = {f(t) → 0..1, dur, bas, haut, pts} */
  _vague(c) {
    const v = this.vague, X = (t) => 14 + (t / v.dur) * (this.W - 28), Y = (m) => this.H * 0.88 - ((m - v.bas) / (v.haut - v.bas)) * this.H * 0.76; c.lineCap = 'round'; c.lineJoin = 'round';
    if (!v.f) { // voix parlée ou note tenue : des barres de volume, comme un mémo vocal
      const n = Math.floor((this.W - 28) / 8), B = new Float32Array(n), y = this.H * 0.55; for (const q of v.pts) if (q) { const k = Math.min(n - 1, Math.floor((q.t / v.dur) * n)); B[k] = Math.max(B[k], q.n || 0); } for (let k = 0; k < n; k++) { const h = 5 + B[k] * Math.min(120, this.H * 0.5); c.fillStyle = B[k] ? JUSTE : '#235861'; c.beginPath(); c.roundRect(16 + k * 8, y - h / 2, 5, h, 2.5); c.fill(); } return; }
    if (v.f) { c.strokeStyle = '#235861'; c.lineWidth = 28; c.beginPath(); for (let i = 0; i <= 80; i++) { const t = (i / 80) * v.dur; const m = v.f(t); i ? c.lineTo(X(t), Y(m)) : c.moveTo(X(t), Y(m)); } c.stroke(); }
    c.lineWidth = 6; let p = null; for (const q of v.pts) { if (!q) { p = null; continue; } if (p) { c.strokeStyle = q.ok ? JUSTE : PRESQUE; c.beginPath(); c.moveTo(X(p.t), Y(p.m)); c.lineTo(X(q.t), Y(q.m)); c.stroke(); } p = q; }
    if (p) this._point(c, X(p.t), Y(p.m));
  }
}
