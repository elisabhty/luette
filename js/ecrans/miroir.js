/* Le miroir : ta voix en direct, sans exercice ni note. */
import { h, ico } from '../ui.js';
import { Luette, arche, ondes } from '../luette.js';
import { son } from '../son.js';
import { nomNote } from '../cerveau/eleve.js';
import { vibrato } from '../dsp/voix.js';
export function ecranMiroir(app) {
  let grand; const cv = h('canvas', { 'aria-hidden': 'true' }), note = h('b', ' '), dec = h('span', 'Chante, n’importe quoi'), q = {}; const boite = (k, t) => h('div', h('dt', t), (q[k] = h('dd', '–')));
  const bouton = h('button.touche.large', { onclick: ouvre }, ico('micro'), 'Ouvrir le miroir'); const bas = h('div.mesures', (grand = h('div.grande', { 'aria-live': 'off' }, note, dec)), h('dl.quatre', boite('voy', 'Voyelle'), boite('vib', 'Vibrato'), boite('air', 'Souffle'), boite('proj', 'Projection')), h('div', { style: { marginTop: '14px' } }, bouton));
  const el = h('div.miroir', cv, bas), L = new Luette(); L.humeur = 'calme'; const H = []; let tr = null, off = null, W, Ht, c; const voix = app.el.voix || { grave: 48, aigu: 74 }; const ro = new ResizeObserver(taille); let centre = (voix.grave + voix.aigu) / 2;
  function taille() { const d = Math.min(2.5, devicePixelRatio || 1); W = el.clientWidth; Ht = el.clientHeight; cv.width = W * d; cv.height = Ht * d; c = cv.getContext('2d'); c.setTransform(d, 0, 0, d, 0, 0); }
  async function ouvre() { try { await son.reveille(); await app.micro(); } catch { app.sansMicro(); return; } if (!el.isConnected) return; bouton.hidden = true; L.humeur = 'ecoute'; off ||= son.ecoute(recu); }
  let dernProj = null, lent = 0;
  let lis = null; // hauteur lissée : le vibrato ne fait pas clignoter la couleur
  function recu(f) {
    tr = f; const v = !Number.isNaN(f.midi); lis = !v ? null : lis == null || Math.abs(f.midi - lis) > 0.9 ? f.midi : lis + (f.midi - lis) * 0.1; H.push({ t: f.t, m: v ? f.midi : NaN, n: f.niveau, ok: lis != null && Math.abs(lis - Math.round(lis)) < 0.25 }); while (H.length && f.t - H[0].t > 6) H.shift(); if (f.proj != null) dernProj = dernProj == null ? f.proj : dernProj * 0.8 + f.proj * 0.2;
    if (++lent % 6) return; if (!v) { dec.textContent = ''; return; } const r = Math.round(f.midi), d = Math.round((f.midi - r) * 100); note.textContent = nomNote(r); dec.textContent = Math.abs(d) < 8 ? 'pile dessus' : `${Math.abs(d) < 22 ? 'un poil' : 'un peu'} trop ${d > 0 ? 'haut' : 'bas'}`; grand.classList.toggle('bon', Math.abs(d) < 20); q.voy.textContent = f.voyelle || '–';
    const m = H.slice(-86).map((x) => x.m); if (m.length > 80 && !m.some(Number.isNaN)) { const pas = (H[H.length - 1].t - H[H.length - 86].t) / 85, vb = vibrato(Float32Array.from(m), pas); q.vib.textContent = vb && vb.reg > 0.4 && vb.cents > 11 ? `${vb.hz.toFixed(1).replace('.', ',')} Hz` : 'droit'; }
    q.air.textContent = f.hnr == null ? '–' : f.hnr > 19 ? 'plein' : f.hnr > 12 ? 'mêlé' : 'voilé'; q.proj.textContent = dernProj == null ? '–' : dernProj > -17 ? 'forte' : dernProj > -27 ? 'moyenne' : 'douce';
  }
  let t0 = performance.now(); const b = (t) => {
    if (!el.isConnected) { off?.(); off = null; ro.disconnect(); if (!document.querySelector('.scene')) son.coupe(); return; } const dt = (t - t0) / 1000; t0 = t; if (!c || document.querySelector('.scene')) return requestAnimationFrame(b);
    const f = tr && tr.niveau > 0.12 ? tr : null; const v = f ? { niveau: f.niveau, midi: Number.isNaN(f.midi) ? null : f.midi, v: f.voyelle, bas: voix.grave, haut: voix.aigu, juste: 0 } : null; L.ecoute(v); L.avance(dt); const y1 = bas.offsetTop - 14, y0 = Math.min(Ht * 0.31, 250), sa = Math.max(14, parseFloat(getComputedStyle(cv).getPropertyValue('--sa')) || 0), ly = sa, e = Math.min(1.05, (y0 - ly - 10) / 178), l = Math.min(W * 0.88, 520); arche(c, W, Ht, { haut: ly, l }); const k = L.centre(W / 2, ly, e, 40); ondes(c, k.x, k.y, k.r, L.onde); if (f && !Number.isNaN(f.midi)) centre += (f.midi - centre) * Math.min(1, dt * 1.6); const u = (y1 - y0) / 15, Y = (m) => (y0 + y1) / 2 - (m - centre) * u; c.save(); c.beginPath(); c.rect(W / 2 - l / 2, y0 - 10, l, y1 - y0 + 16); c.clip(); const gx = W / 2 - l / 2; c.font = '600 13px Figtree'; c.textBaseline = 'middle';
    if (off) for (let m = Math.floor(centre - 9); m <= centre + 9; m++) { const y = Y(m), n = f && Math.round(f.midi) === m; if (y < y0 + 2 || y > y1 - 4) continue; c.fillStyle = n ? 'rgba(87,224,176,.9)' : 'rgba(255,244,228,.08)'; c.fillRect(gx + 52, y - (n ? 1.5 : 0.75), W, n ? 3 : 1.5); if ([0, 2, 4, 5, 7, 9, 11].includes(((m % 12) + 12) % 12)) { c.fillStyle = n ? '#57E0B0' : 'rgba(255,244,228,.55)'; c.fillText(nomNote(m), gx + 16, y); } }
    c.lineCap = 'round'; c.lineJoin = 'round'; const now = H.length ? H[H.length - 1].t : 0, X = (x) => gx + l - 22 - ((now - x) / 6) * (l - 74); for (const passe of [0, 1]) { let p = null; for (const h2 of H) { if (Number.isNaN(h2.m)) { p = null; continue; } const x = X(h2.t), y = Y(h2.m); if (p) { c.strokeStyle = passe ? (h2.ok ? '#57E0B0' : '#FFF4E4') : '#0A2A2F'; c.lineWidth = (passe ? 2.5 : 6) + h2.n * 4; c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(x, y); c.stroke(); } p = { x, y }; } } c.restore();
    c.save(); c.beginPath(); c.rect(0, ly, W, Ht); c.clip(); L.dessine(c, W / 2, ly, e, 40); c.restore(); requestAnimationFrame(b);
  }; setTimeout(() => { taille(); ro.observe(el); requestAnimationFrame(b); if (son.pret) ouvre(); }, 0); el.nettoie = () => {}; return el;
}
