/* La portée : la phrase à chanter posée comme un clavier, et la voix qui passe dessus. */
import { h } from './ui.js';
const OR = '#FFD447', NACRE = '#FFFDF6', EAU = '#A9ECFB', CORAIL = '#FF8A97';
export class Portee {
  constructor() { this.cv = h('canvas', { 'aria-hidden': 'true' }); this.el = h('div.portee', this.cv); this.notes = []; this.traces = []; this.tete = null; this.zoom = 1; new ResizeObserver(() => { this.taille(); if (this.ph) { this.pose(); this.replace(); } }).observe(this.el); }
  taille() { const r = this.el.getBoundingClientRect(), d = Math.min(3, devicePixelRatio || 1); this.W = r.width; this.H = r.height; this.cv.width = Math.round(r.width * d); this.cv.height = Math.round(r.height * d); this.c = this.cv.getContext('2d'); this.c.setTransform(d, 0, 0, d, 0, 0); }
  montre(ph, { focus = null, cache = false } = {}) {
    this.ph = ph; this.vague = null; this.focus = focus; this.traces = []; this.tete = null; this.bulle?.remove(); this.bulle = null; if (!this.W) this.taille();
    const N = ph.notes; this.total = Math.max(...N.map((n) => n.t + n.dur)); const E = [[0, 0]]; let u = 0; N.forEach((n) => { const der = E[E.length - 1][0]; if (n.t > der + 0.01) { u += (n.t - der) ** 0.62; E.push([n.t, u]); } u += n.dur ** 0.62; E.push([n.t + n.dur, u]); }); this.ech = E.map(([a, b]) => [a, b / u]);
    const m = N.map((n) => n.midi); this.bas = Math.min(...m); this.haut = Math.max(...m);
    this.el.querySelectorAll('.note, .mot').forEach((e) => e.remove());
    this.notes = N.map((n, i) => { const e = h('div.note', h('i')); if (i === focus) e.classList.add('focus'); if (cache) e.classList.add('tue'); this.el.append(e); return e; });
    this.mots = N.map((n) => { const t = n.s ? (n.s !== '-' ? n.s : null) : ph.son || n.v || 'a'; if (!t) return null; const e = h('div.mot', h('span', { lang: ph.langue || null }, t)); this.el.append(e); return e; }); // les mots passent au-dessus du trait de voix
    this.pose();
  }
  efface() { this.ph = null; this.el.querySelectorAll('.note, .mot').forEach((e) => e.remove()); this.notes = []; this.mots = []; this.traces = []; this.tete = null; this.bulle?.remove(); this.bulle = null; this.vague = null; }
  /* Le temps est un peu comprimé : les notes brèves gagnent de la place, les longues en rendent. */
  x(t) { const E = this.ech; if (!E) return 2; t = Math.max(0, Math.min(this.total, t)); let i = 1; while (i < E.length - 1 && t > E[i][0]) i++; const [a, u] = E[i - 1], [b, v] = E[i]; return 2 + (u + (v - u) * (b > a ? (t - a) / (b - a) : 0)) * (this.W - 4); }
  y(m) { const et = this.haut - this.bas, u = Math.max(5, Math.min(24, (this.H - 96) / (et + 2))); const c = (this.haut + this.bas) / 2; this.u = u; return this.H * 0.5 - (m - c) * u; }
  pose() {
    this.y(0);
    this.ph.notes.forEach((n, i) => {
      const e = this.notes[i], x = this.x(n.t), w = Math.max(5, this.x(n.t + n.dur) - x - 2.5), H = Math.max(30, Math.min(46, this.u * 2.3)), y = this.y(n.midi);
      const place = { left: x + 'px', width: w + 'px', height: H + 'px', top: y - H / 2 + 'px' }; Object.assign(e.style, place); const mot = this.mots[i];
      if (mot) { Object.assign(mot.style, place); const s = mot.firstChild; // la largeur des lettres suit la durée de la note
        const f = Math.min(18, H * 0.42); s.style.fontSize = f + 'px'; s.style.fontStretch = '100%'; const l = s.getBoundingClientRect().width / (this.zoom || 1) || f * 0.6 * s.textContent.length; let st = Math.max(50, Math.min(150, (100 * (w - 8)) / l)); s.style.fontStretch = st + '%'; const l2 = s.getBoundingClientRect().width || l; if (l2 > w - 2) s.style.fontSize = Math.max(9.5, (f * (w - 3)) / l2) + 'px'; }
    });
  }
  /* rappel de l'étiquette quand la portée change de taille */
  replace() { if (this.bulle && this.etq) this.etiquette(...this.etq); }
  remplit(i, p) { const e = this.notes[i]; if (e) e.firstChild.style.transform = `scaleX(${Math.max(0, Math.min(1, p))})`; }
  videRemplis() { this.notes.forEach((_, i) => this.remplit(i, 0)); }
  /* Étiquette sous ou sur une note. */
  etiquette(i, texte) { this.bulle?.remove(); this.etq = [i, texte]; const n = this.ph.notes[i], b = h('div.bulle', texte); this.el.append(b); this.bulle = b; const w = b.offsetWidth / 2 + 2, H = 32, cx = Math.max(w, Math.min(this.W - w, (this.x(n.t) + this.x(n.t + n.dur)) / 2)), y = this.y(n.midi); // la place où elle couvre le moins de notes
    let best = null; for (const [d, plus] of [[-62, 0], [-84, 3], [28, 1], [50, 4], [-110, 6]]) { const top = y + d; if (top < 0 || top + H > this.H) continue; let c = plus; for (const q of this.ph.notes) { const qx = this.x(q.t), qw = this.x(q.t + q.dur), qy = this.y(q.midi); const r = Math.max(0, Math.min(cx + w, qw) - Math.max(cx - w, qx)), v = Math.max(0, Math.min(top + H, qy + 22) - Math.max(top, qy - 22)); c += r * v * 0.05; } if (!best || c < best.c) best = { c, top }; }
    b.style.left = cx + 'px'; b.style.top = (best ? best.top : Math.max(0, y - 62)) + 'px';
  }
  /* Après la prise : le contour chanté, recalé sur les notes demandées. */
  relit(prise, { couleur = null } = {}) {
    const { midi, pas } = prise.ct, t = []; this.videRemplis();
    prise.notes.forEach((r, i) => {
      if (r.manque) return; const n = this.ph.notes[i]; let ok = 0, tot = 0; const a = Math.round(r.a / pas), b = Math.round(r.b / pas);
      for (let k = a; k < b; k++) { const m = midi[k]; if (Number.isNaN(m)) { t.push(null); continue; } const y = m - prise.octave, j = Math.abs(y - n.midi) < 0.4; tot++; if (j) ok++; t.push({ x: n.t + ((k - a) / (b - a)) * n.dur, m: Math.max(this.bas - 5, Math.min(this.haut + 5, y)), ok: j }); }
      this.remplit(i, tot ? ok / tot : 0);
    });
    this.traces = [{ p: t, couleur }]; return t;
  }
  dessine() {
    const c = this.c; if (!c) return; c.clearRect(0, 0, this.W, this.H); if (this.vague) return this._vague(c); if (!this.ph) return;
    if (this.tete != null) { const x = this.x(Math.min(this.tete, this.total)); const g = c.createLinearGradient(0, 0, 0, this.H); g.addColorStop(0, 'rgba(255,253,246,0)'); g.addColorStop(0.5, 'rgba(255,253,246,.75)'); g.addColorStop(1, 'rgba(255,253,246,0)'); c.fillStyle = g; c.fillRect(x - 1.5, 0, 3, this.H); }
    for (const T of this.traces) this._trace(c, T.p, T.couleur, T.e || 4.5);
  }
  _trace(c, p, couleur, ep) {
    c.lineCap = 'round'; c.lineJoin = 'round';
    for (const passe of [0, 1]) { let prec = null; for (let i = 0; i < p.length; i++) { const q = p[i]; if (!q) { prec = null; continue; } const x = this.x(q.x), y = this.y(q.m); if (prec && x - prec.x < 40) { c.strokeStyle = passe ? couleur || (q.ok ? NACRE : EAU) : '#3D0620'; c.lineWidth = passe ? ep : ep + 4; c.beginPath(); c.moveTo(prec.x, prec.y); c.lineTo(x, y); c.stroke(); } prec = { x, y }; } }
  }
  /* Sirène et échauffement : une vague à suivre. vague = {f(t) → 0..1, dur, bas, haut, pts} */
  _vague(c) {
    const v = this.vague, X = (t) => (t / v.dur) * this.W, Y = (m) => this.H * 0.88 - ((m - v.bas) / (v.haut - v.bas)) * this.H * 0.76;
    if (v.f) { c.strokeStyle = 'rgba(255,253,246,.24)'; c.lineWidth = 30; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); for (let i = 0; i <= 80; i++) { const t = (i / 80) * v.dur; const m = v.f(t); i ? c.lineTo(X(t), Y(m)) : c.moveTo(X(t), Y(m)); } c.stroke(); }
    c.lineWidth = 7; c.lineCap = 'round'; let p = null; for (const q of v.pts) { if (!q) { p = null; continue; } if (p) { c.strokeStyle = q.ok ? OR : EAU; c.beginPath(); c.moveTo(X(p.t), Y(p.m)); c.lineTo(X(q.t), Y(q.m)); c.stroke(); } p = q; }
    if (p) { c.fillStyle = '#FFFDF6'; c.beginPath(); c.arc(X(p.t), Y(p.m), 7, 0, 7); c.fill(); }
  }
}
export { OR, EAU, CORAIL };
