/* La scène plein écran : Luette, la portée, et le panneau du bas. Tout ce qui se chante passe par ici. */
import { h, ico, attends } from './ui.js';
import { Luette, Confettis, arche, ondes } from './luette.js';
import { Portee } from './portee.js';
import { son, dit, chut, parole } from './son.js';
import { chante, piano } from './dsp/chanteuse.js';
import { chanteAvec } from './dsp/justesse.js';
import { analyse } from './dsp/prise.js';
import { tonalite, accords } from './cerveau/harmonie.js';

export class Sortie extends Error { constructor() { super('sortie'); this.name = 'Sortie'; } }

export class Scene {
  constructor(app) {
    this.app = app; this.cv = h('canvas', { 'aria-hidden': 'true' }); this.port = new Portee(); this.L = new Luette(); this.amies = [];
    this.conf = new Confettis(); this.av = h('div.avance', { role: 'progressbar', 'aria-label': 'Avancée de la séance', hidden: true }, h('i')); this.langueI = h('div'); this.langue = h('div.langue', { 'aria-live': 'polite' }, this.langueI); this.cue = h('div.cue', { 'aria-live': 'assertive' });
    this.port.el.append(this.cue); this.vide = h('div.vide');
    this.el = h('div.scene', { role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Séance de chant' }, this.cv, h('div.barre', h('button.rond', { 'aria-label': 'Quitter', onclick: () => this.quitte() }, ico('ferme')), this.av, h('div', { style: { width: '32px' } })), this.vide, this.port.el, this.langue);
    this.son = 0; this.fin = new Promise((_, r) => { this.rejette = r; }); this.fin.catch(() => {});
  }
  ouvre() {
    this.app.scene = this; document.body.append(this.el); document.body.style.overflow = 'hidden'; this.app.fond?.(false); this.taille(); this.ro = new ResizeObserver(() => this.taille()); this.ro.observe(this.el);
    let t0 = performance.now(); const b = (t) => { if (!this.el.isConnected) return; const dt = (t - t0) / 1000; t0 = t; this.image(dt); requestAnimationFrame(b); }; requestAnimationFrame(b);
    parole.surParole = (v) => { this.L.parle = v ? 1 : 0; }; try { navigator.wakeLock?.request('screen').then((w) => { this.veille = w; }).catch(() => {}); } catch { /* rien */ }
    this._t = son.ecoute((f) => { this.trame = f; }); this.cache = () => { if (document.hidden) son.tais(); }; document.addEventListener('visibilitychange', this.cache); this.el.querySelector('.rond').focus({ preventScroll: true }); return this;
  }
  quitte() { this.rejette(new Sortie()); }
  ferme() { chut(); son.tais(); this._sim?.arrete(); son.finEnregistrement(); this._t?.(); this.ro?.disconnect(); document.removeEventListener('visibilitychange', this.cache); this.veille?.release?.().catch(() => {}); this.el.remove(); document.body.style.overflow = ''; parole.surParole = null; this.app.fond?.(true); }
  /* Toute attente s'interrompt si on quitte. */
  att(p) { return Promise.race([p, this.fin]); }
  pause(ms) { return this.att(attends(ms)); }
  taille() { const d = Math.min(2.5, devicePixelRatio || 1); this.W = this.el.clientWidth; this.H = this.el.clientHeight; this.cv.width = this.W * d; this.cv.height = this.H * d; this.c = this.cv.getContext('2d'); this.c.setTransform(d, 0, 0, d, 0, 0); this.vh = this.vide.getBoundingClientRect(); }
  image(dt) {
    const c = this.c; if (!c) return; const f = this.guide || (this.libre ? this.trame : null);
    let v = null; if (f && f.niveau > 0.12) { const b = this.bornes || { bas: 50, haut: 74 }; v = { niveau: f.niveau, midi: Number.isNaN(f.midi) ? null : f.midi, v: f.voyelle, bas: b.bas, haut: b.haut, juste: f.juste || 0, vib: f.vib || 0 }; }
    this.son += ((v ? v.niveau : 0) - this.son) * Math.min(1, dt * 10); this.L.ecoute(v); this.L.avance(dt);
    const y = this.vh.top + 6, dispo = this.vh.height - 6, e0 = Math.min(1.55, this.W / 250, Math.max(0.5, dispo / 178)) * (this.amies.length ? 0.74 : 1); this.e = this.e ? this.e + (e0 - this.e) * Math.min(1, dt * 5) : e0;
    const X = this.W / 2, l = Math.min(this.W * 0.88, 520); arche(c, this.W, this.H, { haut: y, l, fondu: true, base: Math.min(this.H, y + this.vh.height * 2.1) }); const k = this.L.centre(X, y, this.e, 40); ondes(c, k.x, k.y, k.r, this.L.onde);
    c.save(); c.beginPath(); c.rect(0, y, this.W, this.H); c.clip();
    this.amies.forEach((x, i) => { const g = i % 2 ? 1 : -1, r = 1 + (i >> 1); x.L.ecoute(this.choeurJoue && v ? { ...v, midi: (v.midi || 60) + x.d } : null); x.L.avance(dt); x.L.dessine(c, X + g * l * (r === 1 ? 0.255 : 0.415), y, this.e * (r === 1 ? 0.54 : 0.42), r === 1 ? 150 : 110); });
    this.L.dessine(c, X, y, this.e, 40); c.restore(); this.conf.dessine(c, dt); this.port.dessine();
  }
  fete() { this.conf.lance(this.W / 2, this.vh.top + this.vh.height * 0.6); }
  humeur(m, vise) { this.L.humeur = m; this.L.vise = vise || (m === 'ecoute' ? [0, 0.15] : m === 'enquete' ? [0.2, 0.9] : [0, 0]); }
  progres(i, n) { this.av.hidden = false; this.av.firstChild.style.width = `${Math.max(4, (i / n) * 100)}%`; this.av.setAttribute('aria-valuemax', n); this.av.setAttribute('aria-valuenow', i); }
  haute(v) { this.el.classList.toggle('haute', v); this.langue.classList.toggle('nue', v); requestAnimationFrame(() => this.taille()); }
  /* Le panneau. actions : [{t, v, rouge, lien, icone, f}] ; f = action sur place, sinon la promesse rend v. */
  panneau({ titre, texte, corps, actions = [], voix, duo }) {
    chut(); this.langue.hidden = !(titre || texte || corps || actions.length);
    return this.att(new Promise((ok) => {
      const T = titre ? h('h1', { tabIndex: -1 }, titre) : null, bs = actions.filter(Boolean).map((a) => h(`button.${a.lien ? 'lien' : 'touche.large' + (a.calme ? '.calme' : '')}`, { type: 'button', onclick: (e) => (a.f ? a.f(e.currentTarget) : (chut(), ok(a.v))) }, a.icone ? ico(a.icone) : null, a.t));
      const A = bs.length ? h('div.actions', duo ? [h('div.duo', bs.slice(0, 2)), ...bs.slice(2)] : bs) : null;
      this.langueI.replaceChildren(...[T, texte ? h('p', texte) : null, ...[corps].flat(), A].filter(Boolean)); this.langue.scrollTop = 0; requestAnimationFrame(() => this.taille()); if (voix) dit(voix); if (!bs.length) ok();
    }));
  }
  dis(t) { this.cue.textContent = t || ''; }

  /* Le modèle sonore : la voix de Luette, la tienne, ou un piano. */
  modele(ph, { quand = 0, gain = 0.9 } = {}) {
    const g = this.app.el.reglages.guide, ech = this.app.ech; let x, sr;
    if (g === 'moi' && ech) { x = chanteAvec(ech, ph.notes); sr = ech.sr; } else if (g === 'piano') { sr = son.sr; x = piano(ph.notes, sr, { fin: 0.3 }); } else { sr = 32000; const m = ph.notes.reduce((s, n) => s + n.midi, 0) / ph.notes.length; x = chante(ph.notes, sr, { timbre: m < 55 ? 0.98 : 1.16, air: 0.07 }); }
    return son.joue(x, { sr, gain, salle: 0.22, quand });
  }
  /* Suit une lecture : la tête avance et Luette mime. */
  suit(L, ph, { contour } = {}) {
    const n = ph.notes; const b = () => { const t = son.ctx.currentTime - L.t0; if (!son.lectures.has(L)) { this.guide = null; this.port.tete = null; return; } this.port.tete = Math.max(0, t); let f = null; if (contour) { const i = Math.round(t / contour.pas); f = { midi: contour.midi[i], niveau: Math.min(1, (contour.rms[i] || 0) * 6), voyelle: 'a' }; } else { const q = n.find((x) => t >= x.t && t < x.t + x.dur); if (q) f = { midi: q.midi, niveau: 0.62, voyelle: q.v || 'a', juste: 0.5 }; } this.guide = f && f.niveau ? f : { niveau: 0, midi: NaN }; requestAnimationFrame(b); }; b(); return L.fini;
  }
  borne(ph) { const v = this.app.el.voix; this.bornes = { bas: v?.grave ?? 50, haut: v?.aigu ?? 74 }; }
  async montreModele(ph) { this.borne(ph); this.humeur('calme'); this.dis('Écoute'); const L = this.modele(ph); await this.att(this.suit(L, ph)); this.dis(''); }

  /* Écoute une prise : le curseur attend que tu commences. Rend {pcm, sr} ou null si rien n'est venu. */
  async capte(ph, { max } = {}) {
    if (!son.virtuel) await this.att(this.app.micro()); this.borne(ph); this.humeur('ecoute'); this.port.videRemplis(); const total = this.port.total, N = ph.notes;
    let pts = [], debut = null, voise = 0, silence = 0, oct = null, dif = [], joues = N.map(() => [0, 0]); this.port.traces = [{ p: pts }]; this.port.tete = 0; this.port.vivant = true; this.dis(ph.doux ? 'À toi, à mi-voix' : 'À toi'); this.libre = true;
    const acc = this.app.el.reglages.casque && !son.virtuel; let nappe = null; son.enregistre(); const sim = son.virtuel ? (this._sim = son.simule(son.virtuel.chante(ph, 24000), 24000)) : null;
    let stop, dernier = son.ctx.currentTime; const fini = new Promise((r) => { stop = r; }); const t00 = son.ctx.currentTime;
    const off = son.ecoute((f) => {
      const v = !Number.isNaN(f.midi), dt = f.t - dernier; dernier = f.t;
      if (debut === null) { voise = v ? voise + 1 : Math.max(0, voise - 1); if (voise >= 5) { debut = f.t - 0.07; this.dis(''); if (acc) nappe = this.accompagne(ph, son.ctx.currentTime + 0.02); } else if (f.t - t00 > 9) stop(null); return; }
      const t = f.t - debut + N[0].t; this.port.tete = t; silence = v ? 0 : silence + dt; const i = Math.max(0, N.findIndex((n) => t < n.t + n.dur)), n = N[i];
      if (v) { if (dif.length < 24) { dif.push(f.midi - n.midi); const s = dif.slice().sort((a, b) => a - b); oct = Math.round(s[s.length >> 1] / 12) * 12; } let m = f.midi - (oct || 0); const k = Math.round((m - n.midi) / 12) * 12; if (k && Math.abs(m - k - n.midi) < 2.5) m -= k; const ok = Math.abs(m - n.midi) < 0.4; f.juste = ok ? 1 : 0; pts.push({ x: Math.min(t, total), m: Math.max(this.port.bas - 5, Math.min(this.port.haut + 5, m)), ok }); if (t < n.t + n.dur) { joues[i][0] += ok ? dt : 0; this.port.remplit(i, joues[i][0] / (n.dur * 0.86)); } } else pts.push(null);
      const der = N[N.length - 1]; if (t > total * 1.35 + 0.6 || (t > der.t + 0.15 && silence > 0.7) || (t > total * 0.45 && silence > 1.6) || (max && t > max)) stop(true);
    });
    const r = await this.att(fini).finally(() => { off(); this.libre = false; }); const pcm = son.finEnregistrement(); sim?.arrete(); nappe?.forEach((x) => x.arrete()); this.port.tete = null; this.port.vivant = false; this.dis(''); if (r === null) return null; return { pcm, sr: son.sr };
  }
  accompagne(ph, quand) { const k = ph.ton || tonalite(ph.notes), pas = ph.mesureS || Math.max(0.9, ph.notes[ph.notes.length - 1].t / 3); return this.accordsSon(accords(ph.notes, pas, k, ph.levee || 0), { quand, gain: 0.34 }); }
  accordsSon(A, { quand, gain }) { const n = []; for (const a of A) { const b = 48 + a.pcs[0]; n.push({ t: Math.max(0, a.t), dur: a.dur * 0.98, midi: b - 12, gain: 0.9 }); a.pcs.forEach((p) => { let m = 48 + p; while (m < b) m += 12; n.push({ t: Math.max(0, a.t) + 0.012, dur: a.dur * 0.95, midi: m + (m < 55 ? 12 : 0), gain: 0.5 }); }); } return [son.joue(piano(n, 32000, { fin: 0.6 }), { sr: 32000, gain, salle: 0.25, quand })]; }

  /* Une prise complète : modèle, écoute, analyse. */
  async prend(ph, { modele = true, focus = null, avant } = {}) {
    this.port.montre(ph, { focus }); this.panneau({}); await this.pause(260); if (avant) await avant(); else if (modele) { await this.montreModele(ph); await this.pause(220); }
    if (ph.attente) { for (let i = ph.attente; i > 0; i--) { this.dis(`Entends-la… ${i}`); await this.pause(1000); } }
    for (;;) {
      const p = await this.capte(ph); let a = null;
      if (p) { this.humeur('calme', [0.3, -0.6]); await this.pause(40); a = analyse(p.pcm, p.sr, ph.notes, { seuilRms: Math.max(0.0022, son.seuil * 0.8) }); if (!a.vide && a.chantees >= 0.5) { this.port.relit(a); return { ...p, prise: a, ph }; } }
      this.humeur('doute'); this.port.montre(ph, { focus });
      const c = await this.panneau({ titre: p ? 'Je n’ai pas reconnu la phrase' : 'Je n’ai rien entendu', texte: p ? 'Je l’ai perdue en route. On la reprend tranquillement.' : 'Rapproche-toi du micro, à une main de ta bouche.', voix: p ? null : 'pasentendu', actions: [{ t: 'Réessayer', v: 'encore', icone: 'micro' }, { t: 'Réécouter le modèle', v: 'modele', lien: true }] });
      this.panneau({}); if (c === 'modele') await this.montreModele(ph); if (son.virtuel) son.virtuel.graine = Math.random();
    }
  }
}
