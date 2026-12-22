/* Le miroir : ta voix en direct, sans exercice ni note. */
import { h, ico, nf } from '../ui.js';
import { Luette, gorge, rideau } from '../luette.js';
import { son } from '../son.js';
import { nomNote } from '../cerveau/eleve.js';
import { vibrato } from '../dsp/voix.js';
export function ecranMiroir(app) {
  const cv = h('canvas', { 'aria-hidden': 'true' }), note = h('b', ' '), dec = h('span', 'Chante, n’importe quoi'), q = {}; const boite = (k, t) => h('div', h('dt', t), (q[k] = h('dd', '–')));
  const bouton = h('button.touche.large', { onclick: ouvre }, ico('micro'), 'Ouvrir le miroir'); const bas = h('div.mesures', h('div.grande', { 'aria-live': 'off' }, note, dec), h('dl.quatre', { style: { margin: '8px 0 0' } }, boite('voy', 'Voyelle'), boite('vib', 'Vibrato'), boite('air', 'Souffle'), boite('proj', 'Projection')), h('div', { style: { marginTop: '12px' } }, bouton));
  const el = h('div.miroir', cv, bas), L = new Luette(); L.humeur = 'calme'; const H = []; let tr = null, off = null, W, Ht, c; const voix = app.el.voix || { grave: 48, aigu: 74 }; const ro = new ResizeObserver(taille); let centre = (voix.grave + voix.aigu) / 2;
  function taille() { const d = Math.min(2.5, devicePixelRatio || 1); W = el.clientWidth; Ht = el.clientHeight; cv.width = W * d; cv.height = Ht * d; c = cv.getContext('2d'); c.setTransform(d, 0, 0, d, 0, 0); }
  async function ouvre() { try { await son.reveille(); await app.micro(); } catch { app.sansMicro(); return; } if (!el.isConnected) return; bouton.hidden = true; L.humeur = 'ecoute'; off ||= son.ecoute(recu); }
  let dernProj = null, lent = 0;
  function recu(f) {
    tr = f; const v = !Number.isNaN(f.midi); H.push({ t: f.t, m: v ? f.midi : NaN, n: f.niveau }); while (H.length && f.t - H[0].t > 6) H.shift(); if (f.proj != null) dernProj = dernProj == null ? f.proj : dernProj * 0.8 + f.proj * 0.2;
    if (++lent % 6) return; if (!v) { dec.textContent = ''; return; } const r = Math.round(f.midi), d = Math.round((f.midi - r) * 100); note.textContent = nomNote(r); dec.textContent = Math.abs(d) < 8 ? 'pile dessus' : `${nf.format(Math.abs(d))} cents trop ${d > 0 ? 'haut' : 'bas'}`; note.style.color = Math.abs(d) < 20 ? '#FFD447' : ''; q.voy.textContent = f.voyelle || '–';
    const m = H.slice(-86).map((x) => x.m); if (m.length > 80 && !m.some(Number.isNaN)) { const pas = (H[H.length - 1].t - H[H.length - 86].t) / 85, vb = vibrato(Float32Array.from(m), pas); q.vib.textContent = vb && vb.reg > 0.4 && vb.cents > 11 ? `${vb.hz.toFixed(1).replace('.', ',')} Hz` : 'droit'; }
    q.air.textContent = f.hnr == null ? '–' : f.hnr > 19 ? 'plein' : f.hnr > 12 ? 'mêlé' : 'voilé'; q.proj.textContent = dernProj == null ? '–' : dernProj > -17 ? 'forte' : dernProj > -27 ? 'moyenne' : 'douce';
  }
  let t0 = performance.now(); const b = (t) => {
    if (!el.isConnected) { off?.(); off = null; ro.disconnect(); if (!document.querySelector('.scene')) son.coupe(); return; } const dt = (t - t0) / 1000; t0 = t; if (!c || document.querySelector('.scene')) return requestAnimationFrame(b);
    const f = tr && tr.niveau > 0.12 ? tr : null; const v = f ? { niveau: f.niveau, midi: Number.isNaN(f.midi) ? null : f.midi, v: f.voyelle, bas: voix.grave, haut: voix.aigu, juste: 0 } : null; L.ecoute(v); L.avance(dt); gorge(c, W, Ht, { fond: 0.42, son: v ? v.niveau : 0 }); const a = rideau(c, W, 40, Math.min(86, W * 0.17)); const y1 = bas.offsetTop - 12, y0 = Math.min(Ht * 0.36, 290);
    if (f && !Number.isNaN(f.midi)) centre += (f.midi - centre) * Math.min(1, dt * 1.6); const u = (y1 - y0) / 15, Y = (m) => (y0 + y1) / 2 - (m - centre) * u; c.save(); c.beginPath(); c.rect(0, y0 - 10, W, y1 - y0 + 16); c.clip(); c.font = '650 12px Anybody'; c.textBaseline = 'middle';
    for (let m = Math.floor(centre - 9); m <= centre + 9; m++) { const y = Y(m), n = f && Math.round(f.midi) === m; c.fillStyle = n ? 'rgba(255,212,71,.85)' : 'rgba(255,253,246,.13)'; c.fillRect(46, y - (n ? 1.5 : 0.75), W, n ? 3 : 1.5); if ([0, 2, 4, 5, 7, 9, 11].includes(((m % 12) + 12) % 12)) { c.fillStyle = n ? '#FFD447' : 'rgba(255,253,246,.72)'; c.fillText(nomNote(m), 14, y); } }
    c.lineCap = 'round'; c.lineJoin = 'round'; const now = H.length ? H[H.length - 1].t : 0, X = (x) => W - 26 - ((now - x) / 6) * (W - 72); for (const passe of [0, 1]) { let p = null; for (const h2 of H) { if (Number.isNaN(h2.m)) { p = null; continue; } const x = X(h2.t), y = Y(h2.m); if (p) { const ok = Math.abs(h2.m - Math.round(h2.m)) < 0.2; c.strokeStyle = passe ? (ok ? '#FFD447' : '#A9ECFB') : 'rgba(30,0,12,.7)'; c.lineWidth = (passe ? 3 : 7) + h2.n * 6; c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(x, y); c.stroke(); } p = { x, y }; } } c.restore();
    L.dessine(c, a.x, a.y, Math.min(1.1, (y0 - a.y) / 158), 54); requestAnimationFrame(b);
  }; setTimeout(() => { taille(); ro.observe(el); requestAnimationFrame(b); if (son.pret) ouvre(); }, 0); el.nettoie = () => {}; return el;
}
