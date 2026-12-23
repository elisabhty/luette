/* Luette, dessinée à la volée : elle pend au fond de la gorge, et son corps suit la voix entendue.
   Aigu : elle remonte (comme le voile du palais). Fort : elle s'arrondit. Vibrato : elle se balance. Voyelle : sa bouche la dit.
   Dessin à plat, peu de formes : un corps, une ombre, un reflet, un visage. */

const NUIT = '#0A2A2F', CREME = '#FFF4E4';
export const TEINTES = { corail: ['#FF6F84', '#E9506B', '#FFA3AE'], abricot: ['#FF9A6B', '#E97D4F', '#FFC2A1'], rose: ['#F587B4', '#D96796', '#FFB8D4'], or: ['#F7BE54', '#DB9E33', '#FFDD9A'], menthe: ['#5CCFA9', '#3DAE8A', '#A5EBD2'] };
const lerp = (a, b, t) => a + (b - a) * t;
const BOUCHES = { a: [1, 1], 'é': [1.12, 0.55], i: [1.25, 0.32], o: [0.72, 0.95], ou: [0.46, 0.62], m: [0.7, 0.08] };

export class Luette {
  constructor(teinte = 'corail') {
    this.teinte = TEINTES[teinte]; this.an = 0; this.va = 0; this.lon = 1; this.vl = 0; this.gros = 1; this.bou = 0; this.bl = 1; this.bh = 0.6;
    this.regard = [0, 0]; this.vise = [0, 0]; this.humeur = 'calme'; this.cligne = 0; this.prochain = 2; this.t = 0; this.loupe = 0; this.joie = 0; this.onde = 0;
    this.voix = null; this.parle = 0; this.reduit = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  }
  /* voix : {midi, niveau 0..1, juste 0..1, v, bas, haut} ou null */
  ecoute(v) { this.voix = v; }
  pousse(f = 1) { this.va += (Math.random() < 0.5 ? -1 : 1) * 2.2 * f; this.vl += 1.2 * f; }
  avance(dt) {
    dt = Math.min(0.04, dt); this.t += dt; const v = this.voix;
    const son = v ? v.niveau : this.parle ? 0.35 + 0.35 * Math.abs(Math.sin(this.t * 13) * Math.sin(this.t * 7.3)) : 0;
    let L = 1; if (v && v.midi) { const u = Math.max(0, Math.min(1, (v.midi - v.bas) / Math.max(6, v.haut - v.bas))); L = 1.12 - 0.3 * u; }
    if (this.humeur === 'dort') L = 1.1;
    this.vl += ((L - this.lon) * 130 - this.vl * 13) * dt; this.lon += this.vl * dt;
    const vent = this.reduit ? 0 : Math.sin(this.t * 1.1) * 0.3 + Math.sin(this.t * 0.63) * 0.16;
    this.va += (-this.an * 34 - this.va * 2.6 + vent + (v?.vib || 0) * 26) * dt; this.an += this.va * dt; this.an = Math.max(-0.5, Math.min(0.5, this.an));
    this.gros = lerp(this.gros, 1 + son * 0.1, 1 - Math.exp(-dt * 14)); this.onde = lerp(this.onde, son, 1 - Math.exp(-dt * 8));
    const b = v && v.niveau > 0.05 ? BOUCHES[v.v || 'a'] : [1, 0.75];
    this.bou = lerp(this.bou, son > 0.04 ? 0.35 + son * 0.75 : 0, 1 - Math.exp(-dt * 20)); this.bl = lerp(this.bl, b[0], 1 - Math.exp(-dt * 12)); this.bh = lerp(this.bh, b[1], 1 - Math.exp(-dt * 12));
    this.regard = this.regard.map((r, i) => lerp(r, this.vise[i], 1 - Math.exp(-dt * 9)));
    this.prochain -= dt; if (this.prochain < 0) { this.cligne = 1; this.prochain = 2 + Math.random() * 3.6; } this.cligne = Math.max(0, this.cligne - dt * 7);
    this.loupe = lerp(this.loupe, this.humeur === 'enquete' ? 1 : 0, 1 - Math.exp(-dt * 7));
    this.joie = lerp(this.joie, this.humeur === 'ravie' || (v && v.juste > 0.8) ? 1 : 0, 1 - Math.exp(-dt * 6));
  }
  /* Le centre du corps, pour placer les cercles de voix avant de dessiner. */
  centre(x, y, e, tige = 60) { const S = 62 * e, H = S * 1.2, ty = tige * e * this.lon + H * 0.85; return { x: x - Math.sin(this.an * 0.5) * ty, y: y + ty, r: S * this.gros }; }
  /* x, y : point d'accroche ; e : échelle (1 = corps d'environ 128 px de large) ; tige : longueur du fil. */
  dessine(c, x, y, e = 1, tige = 60) {
    const [corps, ombre, clair] = this.teinte, g = this.gros, S = 62 * e, R = S * g, H = S * 1.2 * (2 - g) ** 0.4, T = tige * e * this.lon + H * 0.35, ty = T + H * 0.5;
    c.save(); c.translate(x, y); c.rotate(this.an * 0.5);
    const w = Math.max(3, 6 * e), P = new Path2D(); // un fil fin, puis une goutte bien ronde
    P.moveTo(-w, -40); P.lineTo(-w, T * 0.42);
    P.bezierCurveTo(-w, T * 0.42 + (ty - H * 0.86 - T * 0.42) * 0.9 + 4 * e, -R * 0.98, ty - H * 0.72, -R, ty + H * 0.06);
    P.bezierCurveTo(-R, ty + H * 0.58, -R * 0.56, ty + H * 0.86, 0, ty + H * 0.86); P.bezierCurveTo(R * 0.56, ty + H * 0.86, R, ty + H * 0.58, R, ty + H * 0.06);
    P.bezierCurveTo(R * 0.98, ty - H * 0.72, w, T * 0.42 + (ty - H * 0.86 - T * 0.42) * 0.9 + 4 * e, w, T * 0.42); P.lineTo(w, -40); P.closePath();
    // l'ombre : la même goutte, décalée, laisse un croissant à droite ; le reflet : une seule touche
    c.fillStyle = ombre; c.fill(P); c.save(); c.clip(P); c.translate(-R * 0.17, -H * 0.12); c.fillStyle = corps; c.fill(P); c.restore();
    c.strokeStyle = clair; c.lineWidth = 7 * e; c.lineCap = 'round'; c.beginPath(); c.ellipse(-R * 0.04, ty + H * 0.02, R * 0.74, H * 0.68, 0, Math.PI * 1.08, Math.PI * 1.27); c.stroke();
    this._visage(c, e, R, ty, H); c.restore();
    return { x: x - Math.sin(this.an * 0.5) * ty, y: y + Math.cos(this.an * 0.5) * ty, r: R };
  }
  _visage(c, e, R, ty, H) {
    const [rx, ry] = this.regard, dort = this.humeur === 'dort', content = this.joie > 0.6, ferme = dort ? 1 : Math.sin(Math.min(1, this.cligne) * Math.PI), dx = rx * 7 * e, dy = ry * 6 * e, ey = ty + H * 0.06 + dy, ex = R * 0.36;
    c.lineCap = 'round'; c.lineJoin = 'round';
    for (const s of [-1, 1]) {
      const cx = s * ex + dx, grand = this.humeur === 'ecoute' ? 1.1 : 1;
      if (dort || content || ferme > 0.7) { c.strokeStyle = NUIT; c.lineWidth = 4.6 * e; c.beginPath(); if (content && !dort) c.arc(cx, ey + 5 * e, 9.5 * e, Math.PI * 1.13, Math.PI * 1.87); else c.arc(cx, ey - 3 * e, 9 * e, Math.PI * 0.16, Math.PI * 0.84); c.stroke(); continue; }
      c.fillStyle = NUIT; c.beginPath(); c.ellipse(cx, ey, 9.8 * e * grand, 12.8 * e * grand * (1 - ferme), 0, 0, 7); c.fill();
      c.fillStyle = CREME; c.beginPath(); c.arc(cx - 3 * e + rx * 1.5 * e, ey - 4.8 * e + ry * 1.5 * e, 3.7 * e * (1 - ferme), 0, 7); c.fill();
      if (this.humeur === 'enquete' || this.humeur === 'doute') { c.strokeStyle = NUIT; c.lineWidth = 3.8 * e; c.beginPath(); const h = s > 0 ? -5 : 2; c.moveTo(cx - 8 * e, ey - 20 * e + (s > 0 ? 0 : 3) * e); c.quadraticCurveTo(cx, ey - 24 * e + h * e * 0.4, cx + 8 * e, ey - 20 * e + h * e * 0.5); c.stroke(); }
    }
    c.fillStyle = this.teinte[2]; c.globalAlpha = 0.55; for (const s of [-1, 1]) { c.beginPath(); c.ellipse(s * R * 0.62 + dx * 0.7, ey + 19 * e, 8.5 * e, 5.4 * e, 0, 0, 7); c.fill(); } c.globalAlpha = 1;
    const b = this.bou; c.save(); c.translate(dx, ey + 21 * e);
    if (b > 0.06) { const w = 12.5 * e * this.bl * (0.75 + b * 0.45), h = 15 * e * this.bh * b + 2 * e; c.fillStyle = NUIT; c.beginPath(); c.ellipse(0, h * 0.35, w, h, 0, 0, 7); c.fill(); c.save(); c.clip(); c.fillStyle = '#FF9DAA'; c.beginPath(); c.ellipse(0, h * 1.2, w * 0.76, h * 0.6, 0, 0, 7); c.fill(); c.restore(); }
    else { c.strokeStyle = NUIT; c.lineWidth = 4 * e; c.beginPath(); if (this.humeur === 'doute') { c.moveTo(-7 * e, 3 * e); c.quadraticCurveTo(0, -3 * e, 8 * e, 2 * e); } else if (dort) c.arc(0, 0, 4 * e, 0.2 * Math.PI, 0.8 * Math.PI); else c.arc(0, -5 * e, (content ? 11 : 8.5) * e, Math.PI * 0.18, Math.PI * 0.82); c.stroke(); }
    c.restore();
    if (this.loupe > 0.03) { const k = this.loupe, lx = ex + dx, r = 20 * e * (0.6 + 0.4 * k); c.globalAlpha = Math.min(1, k * 1.6); c.strokeStyle = CREME; c.lineWidth = 5 * e; c.beginPath(); c.arc(lx, ey, r, 0, 7); c.stroke(); c.lineWidth = 7 * e; c.beginPath(); c.moveTo(lx + r * 0.78, ey + r * 0.78); c.lineTo(lx + r * 1.5, ey + r * 1.5); c.stroke(); c.fillStyle = 'rgba(255,244,228,.14)'; c.beginPath(); c.arc(lx, ey, r, 0, 7); c.fill(); c.globalAlpha = 1; }
  }
}

/* Le décor : une arche (le palais, ou un cadre de scène) et la voix qui fait des cercles autour de Luette. */
export function arche(c, W, H, { x = W / 2, haut = 0, l = W * 0.8, base = H, fond = NUIT, clair = '#10393F', fondu = false } = {}) {
  c.fillStyle = fond; c.fillRect(0, 0, W, H); const r = l / 2; let g = clair; if (fondu) { g = c.createLinearGradient(0, haut + r, 0, base); g.addColorStop(0, clair); g.addColorStop(1, fond); } c.fillStyle = g; c.beginPath(); c.moveTo(x - r, base); c.lineTo(x - r, haut + r); c.arc(x, haut + r, r, Math.PI, 0); c.lineTo(x + r, base); c.closePath(); c.fill();
}
export function ondes(c, x, y, r, son, couleur = '255,244,228') { for (let i = 3; i >= 1; i--) { c.fillStyle = `rgba(${couleur},${(0.02 + 0.045 * son) * (1.15 - i * 0.22)})`; c.beginPath(); c.arc(x, y, r * (1.12 + i * (0.16 + 0.17 * son)), 0, 7); c.fill(); } }
/* Quelques confettis, une seule fois, pour une vraie victoire. */
export class Confettis {
  constructor() { this.p = []; }
  lance(x, y, n = 46) { if (globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return; const C = ['#FFCB52', '#57E0B0', '#FF6F84', '#FFF4E4', '#F587B4']; for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.5, v = 190 + Math.random() * 330; this.p.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: Math.random() * 7, vr: (Math.random() - 0.5) * 12, l: 5 + Math.random() * 7, h: 4 + Math.random() * 4, c: C[i % 5], t: 0 }); } }
  dessine(c, dt) { this.p = this.p.filter((q) => q.t < 2.2); for (const q of this.p) { q.t += dt; q.vy += 620 * dt; q.vx *= 0.985; q.x += q.vx * dt; q.y += q.vy * dt; q.r += q.vr * dt; c.save(); c.globalAlpha = Math.max(0, Math.min(1, (2.2 - q.t) * 1.6)); c.translate(q.x, q.y); c.rotate(q.r); c.fillStyle = q.c; c.beginPath(); c.roundRect(-q.l / 2, -q.h / 2, q.l, q.h, 1.5); c.fill(); c.restore(); } }
}
