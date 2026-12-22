/* Luette, dessinée à la volée : elle pend au fond de la gorge, et son corps suit la voix entendue.
   Aigu : elle remonte (comme le voile du palais). Fort : elle s'arrondit. Vibrato : elle se balance. Voyelle : sa bouche la dit. */

const C = { sombre: '#3D0620', corps: '#F4476B', clair: '#FF8FA0', pale: '#FFC9CC', ombre: '#B9103F', oeil: '#FFFDF6', juste: '#FFD447', souffle: '#A9ECFB' };
const lerp = (a, b, t) => a + (b - a) * t;
const BOUCHES = { a: [1, 1], 'é': [1.12, 0.55], i: [1.25, 0.3], o: [0.7, 0.95], ou: [0.42, 0.62], m: [0.7, 0.06] };

export class Luette {
  constructor() {
    this.an = 0; this.va = 0;              // balancement
    this.lon = 1; this.vl = 0;             // allongement
    this.gros = 1; this.bou = 0; this.bl = 1; this.bh = 0.6; // bouche
    this.regard = [0, 0]; this.vise = [0, 0];
    this.humeur = 'calme'; this.cligne = 0; this.prochain = 2; this.t = 0; this.loupe = 0; this.joie = 0; this.leve = 0; this.bras = 0;
    this.voix = null; this.parle = 0; this.reduit = matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  }
  /* voix : {midi, niveau 0..1, juste 0..1, v, bas, haut} ou null */
  ecoute(v) { this.voix = v; }
  pousse(f = 1) { this.va += (Math.random() < 0.5 ? -1 : 1) * 2.2 * f; this.vl += 1.2 * f; }
  avance(dt) {
    dt = Math.min(0.04, dt); this.t += dt; const v = this.voix;
    const son = v ? v.niveau : this.parle ? 0.35 + 0.35 * Math.abs(Math.sin(this.t * 13) * Math.sin(this.t * 7.3)) : 0;
    // ressort vertical : l'aigu la fait remonter
    let L = 1; if (v && v.midi) { const u = Math.max(0, Math.min(1, (v.midi - v.bas) / Math.max(6, v.haut - v.bas))); L = 1.13 - 0.34 * u; }
    if (this.humeur === 'dort') L = 1.12;
    this.vl += ((L - this.lon) * 130 - this.vl * 13) * dt; this.lon += this.vl * dt;
    // pendule
    const vent = this.reduit ? 0 : Math.sin(this.t * 1.1) * 0.35 + Math.sin(this.t * 0.63) * 0.2;
    this.va += (-this.an * 34 - this.va * 2.6 + vent + (v?.vib || 0) * 26) * dt; this.an += this.va * dt; this.an = Math.max(-0.5, Math.min(0.5, this.an));
    this.gros = lerp(this.gros, 1 + son * 0.13, 1 - Math.exp(-dt * 14));
    const b = v && v.niveau > 0.05 ? BOUCHES[v.v || 'a'] : [1, 0.75];
    this.bou = lerp(this.bou, son > 0.04 ? 0.35 + son * 0.75 : 0, 1 - Math.exp(-dt * 20)); this.bl = lerp(this.bl, b[0], 1 - Math.exp(-dt * 12)); this.bh = lerp(this.bh, b[1], 1 - Math.exp(-dt * 12));
    this.regard = this.regard.map((r, i) => lerp(r, this.vise[i], 1 - Math.exp(-dt * 9)));
    this.prochain -= dt; if (this.prochain < 0) { this.cligne = 1; this.prochain = 1.8 + Math.random() * 3.4; } this.cligne = Math.max(0, this.cligne - dt * 7);
    this.loupe = lerp(this.loupe, this.humeur === 'enquete' ? 1 : 0, 1 - Math.exp(-dt * 7));
    this.joie = lerp(this.joie, this.humeur === 'ravie' || (v && v.juste > 0.8) ? 1 : 0, 1 - Math.exp(-dt * 6));
    this.bras = lerp(this.bras, this.sage ? 0 : this.humeur === 'ravie' ? 1 : this.humeur === 'ecoute' ? 0.45 : 0, 1 - Math.exp(-dt * 8));
  }
  /* x, y : point d'accroche ; e : échelle (1 = corps d'environ 128 px de large). */
  dessine(c, x, y, e = 1, tige = 60) {
    const g = this.gros, L = this.lon, S = 64 * e;            // S : demi-largeur du corps
    c.save(); c.translate(x, y); c.rotate(this.an * 0.55);
    const T = tige * e * L, H = S * 1.24 * (2 - g) ** 0.4, R = S * g;
    const ty = T + H * 0.42;                                   // centre du visage
    // corps : une goutte, d'un seul tenant avec la tige
    const w0 = S * 0.62, w1 = S * 0.2;
    const P = new Path2D();
    P.moveTo(-w0 * 1.25, -30 * e);
    P.bezierCurveTo(-w1 * 1.5, 0, -w1, T * 0.35, -w1, T * 0.52);
    P.bezierCurveTo(-w1, T * 0.95 - H * 0.3, -R * 1.02, ty - H * 0.62, -R, ty + H * 0.1);
    P.bezierCurveTo(-R * 0.98, ty + H * 0.62, -R * 0.52, ty + H * 0.86, 0, ty + H * 0.86);
    P.bezierCurveTo(R * 0.52, ty + H * 0.86, R * 0.98, ty + H * 0.62, R, ty + H * 0.1);
    P.bezierCurveTo(R * 1.02, ty - H * 0.62, w1, T * 0.95 - H * 0.3, w1, T * 0.52);
    P.bezierCurveTo(w1, T * 0.35, w1 * 1.5, 0, w0 * 1.25, -30 * e); P.closePath();
    // ombre portée douce sur la gorge
    c.save(); c.globalAlpha = 0.28; c.beginPath(); c.rect(-R * 2, 26 * e, R * 4, ty + H * 2); c.clip(); c.translate(10 * e, 16 * e); c.fillStyle = '#24000F'; c.fill(P); c.restore();
    this._bras(c, e, R, ty, H, -1); this._bras(c, e, R, ty, H, 1);
    const gr = c.createLinearGradient(0, -30 * e, 0, ty + H * 0.86), z = 30 * e / (30 * e + ty + H * 0.86); gr.addColorStop(0, 'rgba(222,42,82,0)'); gr.addColorStop(z * 0.45, 'rgba(222,42,82,.15)'); gr.addColorStop(z * 1.1, '#DE2A52'); gr.addColorStop(0.45, C.corps); gr.addColorStop(1, '#FF6E86');
    c.fillStyle = gr; c.fill(P);
    c.save(); c.clip(P);
    // volume : ombre à droite, lumière en bas à gauche, reflet mouillé
    c.fillStyle = 'rgba(140,8,48,.42)'; c.beginPath(); c.ellipse(R * 0.98, ty + H * 0.08, R * 0.66, H * 1.15, 0.12, 0, 7); c.fill();
    c.fillStyle = gr; c.beginPath(); c.ellipse(R * 0.24, ty - H * 0.02, R * 0.98, H * 1.02, 0.08, 0, 7); c.fill();
    const hl = c.createRadialGradient(-R * 0.3, ty + H * 0.5, 2, -R * 0.2, ty + H * 0.35, R * 1.15); hl.addColorStop(0, 'rgba(255,196,196,.85)'); hl.addColorStop(0.55, 'rgba(255,150,165,.28)'); hl.addColorStop(1, 'rgba(255,150,165,0)');
    c.fillStyle = hl; c.fillRect(-R * 1.2, ty - H, R * 2.4, H * 2);
    if (this.joie > 0.02) { c.globalAlpha = this.joie * 0.35; const j = c.createRadialGradient(0, ty + H * 0.4, 4, 0, ty + H * 0.2, R * 1.2); j.addColorStop(0, C.juste); j.addColorStop(1, 'rgba(255,212,71,0)'); c.fillStyle = j; c.fillRect(-R * 1.2, ty - H, R * 2.4, H * 2); c.globalAlpha = 1; }
    c.strokeStyle = 'rgba(255,238,236,.92)'; c.lineWidth = 7.5 * e; c.lineCap = 'round'; c.beginPath(); c.moveTo(-R * 0.79, ty - H * 0.08); c.bezierCurveTo(-R * 0.76, ty - H * 0.3, -R * 0.62, ty - H * 0.42, -R * 0.5, ty - H * 0.5); c.stroke();
    c.beginPath(); c.arc(-R * 0.8, ty + H * 0.1, 3.6 * e, 0, 7); c.fillStyle = 'rgba(255,238,236,.92)'; c.fill();
    c.restore();
    this._visage(c, e, R, ty, H);
    c.restore();
    return { x: x - Math.sin(this.an * 0.55) * ty, y: y + ty };
  }
  _bras(c, e, R, ty, H, s) {
    const a = this.bras, m = Math.sin(this.t * 9) * 5 * e * (this.humeur === 'ravie' && !this.sage ? 1 : 0);
    const x0 = s * R * 0.9, y0 = ty + H * 0.3, x1 = s * (R * lerp(1.14, 1.42, a)), y1 = y0 + lerp(H * 0.34, -H * 0.62, a) + m * s;
    c.strokeStyle = s < 0 ? '#E0325A' : '#D12A53'; c.lineWidth = 15 * e; c.lineCap = 'round'; c.beginPath(); c.moveTo(x0 - s * 6 * e, y0); c.quadraticCurveTo(x0 + s * R * 0.3, y0 + H * 0.12, x1, y1); c.stroke();
    c.fillStyle = '#FF7D92'; c.beginPath(); c.arc(x1, y1, 9.5 * e, 0, 7); c.fill();
  }
  _visage(c, e, R, ty, H) {
    const [rx, ry] = this.regard, ex = R * 0.4, ey = ty - H * 0.06, dort = this.humeur === 'dort', content = this.joie > 0.6;
    const er = 17.5 * e, ferme = dort ? 1 : Math.sin(Math.min(1, this.cligne) * Math.PI);
    for (const s of [-1, 1]) {
      const cx = s * ex + rx * 4 * e, cy = ey + ry * 3 * e;
      if (dort || content || ferme > 0.75) { c.strokeStyle = C.sombre; c.lineWidth = 5 * e; c.lineCap = 'round'; c.beginPath(); if (content && !dort) c.arc(cx, cy + 6 * e, 12 * e, Math.PI * 1.12, Math.PI * 1.88); else c.arc(cx, cy - 4 * e, 12 * e, Math.PI * 0.14, Math.PI * 0.86); c.stroke(); continue; }
      const gr = this.humeur === 'ecoute' || this.humeur === 'enquete' ? 1.1 : 1;
      c.fillStyle = C.oeil; c.beginPath(); c.ellipse(cx, cy, er * gr, er * 1.16 * gr * (1 - ferme), 0, 0, 7); c.fill();
      c.save(); c.clip(); c.fillStyle = C.sombre; c.beginPath(); c.arc(cx + rx * 6.5 * e - s * 1.6 * e, cy + ry * 7 * e + 1 * e, 10.5 * e * gr, 0, 7); c.fill();
      c.fillStyle = '#fff'; c.beginPath(); c.arc(cx + rx * 6.5 * e - s * 1.6 * e - 3.6 * e, cy + ry * 7 * e - 3.4 * e, 3.7 * e, 0, 7); c.fill(); c.restore();
      if (this.humeur === 'enquete' || this.humeur === 'doute') { c.strokeStyle = '#8E0B38'; c.lineWidth = 4.4 * e; c.lineCap = 'round'; c.beginPath(); const h = s > 0 ? -8 : 1; c.moveTo(cx - 12 * e, cy - er * 1.5 + (s > 0 ? 0 : 4) * e); c.lineTo(cx + 12 * e, cy - er * 1.5 + h * e * 0.6); c.stroke(); }
    }
    // joues
    c.fillStyle = 'rgba(214,20,74,.38)'; for (const s of [-1, 1]) { c.beginPath(); c.ellipse(s * R * 0.7 + rx * 3 * e, ty + H * 0.27, 10.5 * e, 6.5 * e, 0, 0, 7); c.fill(); }
    // bouche
    const my = ty + H * 0.36, b = this.bou; c.save(); c.translate(rx * 4 * e, my);
    if (b > 0.06) {
      const w = 17 * e * this.bl * (0.7 + b * 0.5), h = 20 * e * this.bh * b + 2 * e;
      c.fillStyle = '#4A0322'; c.beginPath(); c.ellipse(0, h * 0.2, w, h, 0, 0, 7); c.fill(); c.save(); c.clip(); c.fillStyle = '#FF8A97'; c.beginPath(); c.ellipse(0, h * 1.02, w * 0.8, h * 0.62, 0, 0, 7); c.fill(); if (this.bh > 0.5 && h > 9 * e) { c.fillStyle = C.oeil; c.beginPath(); c.roundRect(-w * 0.5, -h * 0.92, w, h * 0.36, 3 * e); c.fill(); } c.restore();
    } else { c.strokeStyle = '#4A0322'; c.lineWidth = 4.6 * e; c.lineCap = 'round'; c.beginPath(); if (this.humeur === 'doute') { c.moveTo(-8 * e, 2 * e); c.quadraticCurveTo(0, -5 * e, 9 * e, 1 * e); } else if (dort) c.arc(0, -2 * e, 5 * e, 0.2 * Math.PI, 0.8 * Math.PI); else c.arc(0, -8 * e, (content ? 14 : 11) * e, Math.PI * 0.18, Math.PI * 0.82); c.stroke(); }
    c.restore();
    // la loupe de l'enquête
    if (this.loupe > 0.03) {
      const k = this.loupe, lx = ex + rx * 4 * e, ly = ey + ry * 3 * e, r = 27 * e * (0.6 + 0.4 * k); c.save(); c.globalAlpha = Math.min(1, k * 1.6);
      c.strokeStyle = C.juste; c.lineWidth = 6 * e; c.beginPath(); c.arc(lx, ly, r, 0, 7); c.stroke(); c.lineWidth = 7.5 * e; c.lineCap = 'round'; c.beginPath(); c.moveTo(lx + r * 0.74, ly + r * 0.74); c.lineTo(lx + r * 1.42, ly + r * 1.5); c.stroke();
      c.fillStyle = 'rgba(255,255,255,.16)'; c.beginPath(); c.arc(lx, ly, r - 3 * e, 0, 7); c.fill(); c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 3 * e; c.beginPath(); c.arc(lx, ly, r * 0.74, Math.PI * 1.08, Math.PI * 1.4); c.stroke(); c.restore();
    }
  }
}

/* Le décor : une gorge qui est aussi un théâtre. Des arches en perspective, et le rideau-voile d'où pend Luette. */
export function gorge(c, W, H, { fond = 0.42, son = 0, ouvert = 1, lum = 1 } = {}) {
  const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#8E0F3A'); g.addColorStop(1, '#6E0A30'); c.fillStyle = g; c.fillRect(0, 0, W, H);
  const cx = W / 2, cy = H * fond, tons = ['#7D0C36', '#66082D', '#4F0525', '#38021B', '#26000F'];
  tons.forEach((t, i) => {
    const k = 1 - i * 0.165 + son * 0.035 * (i + 1), w = W * 0.56 * k * ouvert, h = H * 0.5 * k; c.fillStyle = t;
    c.beginPath(); c.moveTo(cx - w, H + 10); c.lineTo(cx - w, cy); c.bezierCurveTo(cx - w, cy - h * 0.62, cx - w * 0.5, cy - h * 0.86, cx, cy - h * 0.86); c.bezierCurveTo(cx + w * 0.5, cy - h * 0.86, cx + w, cy - h * 0.62, cx + w, cy); c.lineTo(cx + w, H + 10); c.closePath(); c.fill();
  });
}
export function rideau(c, W, y0, prof, { ferme = 0, t = 0 } = {}) {
  // deux drapés qui se rejoignent au milieu, là où Luette s'accroche : le voile du palais
  const cx = W / 2, bas = (u) => y0 + prof * (0.36 + 0.64 * Math.pow(Math.abs(u), 1.5)) + ferme * 400 * 0;
  const chemin = (dec, amp) => {
    const p = new Path2D(); p.moveTo(-20, -40); p.lineTo(-20, y0 + prof * 1.7 + dec);
    p.bezierCurveTo(W * 0.02, y0 + prof * 0.75 + dec, W * 0.14, y0 + prof * 0.2 + dec, W * 0.3, y0 + prof * 0.12 + dec);
    p.bezierCurveTo(W * 0.4, y0 + prof * 0.08 + dec, W * 0.455, y0 + prof * 0.2 + dec, cx, y0 + prof * 0.42 + dec);
    p.bezierCurveTo(W * 0.545, y0 + prof * 0.2 + dec, W * 0.6, y0 + prof * 0.08 + dec, W * 0.7, y0 + prof * 0.12 + dec);
    p.bezierCurveTo(W * 0.86, y0 + prof * 0.2 + dec, W * 0.98, y0 + prof * 0.75 + dec, W + 20, y0 + prof * 1.7 + dec); p.lineTo(W + 20, -40); p.closePath(); return p;
  };
  c.save(); c.globalAlpha = 0.35; c.fillStyle = '#1E000C'; c.fill(chemin(prof * 0.13)); c.restore();
  const P = chemin(0), g = c.createLinearGradient(0, 0, 0, y0 + prof * 1.5); g.addColorStop(0, '#B31240'); g.addColorStop(0.5, '#DE2A52'); g.addColorStop(1, '#F0486A'); c.fillStyle = g; c.fill(P);
  c.save(); c.clip(P);
  // plis du velours, en éventail depuis l'accroche
  for (const s of [-1, 1]) for (let i = 0; i < 7; i++) {
    const u = (i + 0.5) / 7, x1 = cx + s * W * (0.05 + 0.5 * u), x0 = cx + s * W * (0.02 + 0.62 * u * u + 0.05 * u), w = W * 0.026 * (0.7 + u);
    c.fillStyle = i % 2 ? 'rgba(120,5,42,.34)' : 'rgba(255,140,155,.2)'; c.beginPath(); c.moveTo(x0 - w, -40); c.quadraticCurveTo(x0 * 0.4 + x1 * 0.6 - w * 0.4, y0 * 0.6, x1 - w * 0.2 + s * W * 0.04 * u, y0 + prof * 1.8); c.lineTo(x1 + w * 0.9 + s * W * 0.04 * u, y0 + prof * 1.8); c.quadraticCurveTo(x0 * 0.4 + x1 * 0.6 + w * 0.8, y0 * 0.6, x0 + w, -40); c.closePath(); c.fill();
  }
  c.restore();
  c.save(); c.strokeStyle = '#FF93A3'; c.lineWidth = 3; c.globalAlpha = 0.75; c.stroke(chemin(-2)); c.restore();
  return { x: cx, y: y0 + prof * 0.4 };
}
