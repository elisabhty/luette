/* Le son : micro, analyse en direct, enregistrement, lecture. Une seule instance pour toute l'appli. */
import { Oreille, hzEnMidi } from './dsp/hauteur.js';
import { formants, voyelle, hnr, Spectre } from './dsp/voix.js';

class Son extends EventTarget {
  constructor() { super(); this.ctx = null; this.flux = null; this.enr = null; this.seuil = 0.004; this.virtuel = null; this.lectures = new Set(); this.trames = []; }
  async reveille() {
    if (!this.ctx) {
      const A = window.AudioContext || window.webkitAudioContext; this.ctx = new A({ latencyHint: 'interactive' });
      this.sortie = this.ctx.createGain(); this.sortie.gain.value = 1;
      const lim = this.ctx.createDynamicsCompressor(); lim.threshold.value = -8; lim.ratio.value = 6; lim.attack.value = 0.003; lim.release.value = 0.2;
      this.sortie.connect(lim); lim.connect(this.ctx.destination);
      this.salle = this.ctx.createConvolver(); this.salle.buffer = this._salle(); const g = this.ctx.createGain(); g.gain.value = 0.9; this.salle.connect(g); g.connect(this.sortie);
      this._prepare();
      this.ctx.onstatechange = () => { if (this.ctx.state === 'interrupted') this.dispatchEvent(new Event('coupure')); };
    }
    if (this.ctx.state !== 'running') { try { await this.ctx.resume(); } catch { /* un autre toucher la relancera */ } }
    return this.ctx;
  }
  get sr() { return this.ctx.sampleRate; }
  _prepare() {
    const sr = this.sr; this.or = new Oreille(sr); this.sp = new Spectre(sr); this.N = 8192; this.an = new Float32Array(this.N * 2); this.pos = 0; this.k = 0; this.dern = []; this.F = []; this.voy = 'a';
    this.trameBuf = new Float32Array(this.or.taille);
  }
  /* La réverbération : une petite salle, fabriquée. */
  _salle() {
    const sr = this.sr, d = 1.9, n = Math.round(sr * d), b = this.ctx.createBuffer(2, n, sr);
    for (let c = 0; c < 2; c++) { const x = b.getChannelData(c); let l = 0; for (let i = 0; i < n; i++) { const t = i / sr, e = Math.exp(-t * 3.6) * (t < 0.012 ? 0 : 1); l += ((Math.random() * 2 - 1) - l) * (0.55 - 0.4 * Math.min(1, t)); x[i] = l * e * 0.32; } }
    return b;
  }
  get pret() { return !!(this.flux && this.flux.getAudioTracks().some((t) => t.readyState === 'live')); }
  async micro() {
    await this.reveille();
    if (this.virtuel || this.pret) return true;
    if (!navigator.mediaDevices?.getUserMedia) throw Object.assign(new Error('sans micro'), { name: 'SansMicro' });
    try { if (navigator.audioSession) navigator.audioSession.type = 'play-and-record'; } catch { /* Safari seulement */ }
    this.flux = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false, channelCount: 1 } });
    const src = this.ctx.createMediaStreamSource(this.flux), mu = this.ctx.createGain(); mu.gain.value = 0; mu.connect(this.ctx.destination);
    try { await this.ctx.audioWorklet.addModule(new URL('./worklet.js', import.meta.url)); const w = new AudioWorkletNode(this.ctx, 'capteur'); w.port.onmessage = (e) => { if (!this.virtuel) this.recoit(e.data); }; src.connect(w); w.connect(mu); this.noeud = w; }
    catch { const p = this.ctx.createScriptProcessor(1024, 1, 1); p.onaudioprocess = (e) => { if (!this.virtuel) this.recoit(new Float32Array(e.inputBuffer.getChannelData(0))); }; src.connect(p); p.connect(mu); this.noeud = p; }
    this.src = src; return true;
  }
  coupe() { if (this.flux) { this.flux.getTracks().forEach((t) => t.stop()); this.src?.disconnect(); this.noeud?.disconnect(); this.flux = null; } try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { /* rien */ } }

  /* Chaque bloc du micro (ou d'un élève virtuel) passe ici. */
  recoit(x) {
    if (this.enr) { this.enr.push(x.slice()); this.enrN += x.length; }
    const { an, N } = this;
    if (this.pos + x.length > an.length) { an.copyWithin(0, this.pos - N, this.pos); this.pos = N; }
    an.set(x, this.pos); this.pos += x.length;
    if (this.pos < this.or.taille) return;
    this.trameBuf.set(an.subarray(this.pos - this.or.taille, this.pos));
    const t = this.or.trame(this.trameBuf); let m = NaN, ap = 1;
    if (t.rms > this.seuil && t.cand.length) {
      const p = this.dern[this.dern.length - 1]; let b = null;
      for (const c of t.cand) { const q = hzEnMidi(c.hz); let s = Math.log(c.p + 1e-4); if (p !== undefined && !Number.isNaN(p)) s -= Math.min(4, Math.abs(q - p) * 0.5); if (c.ap > 0.42) s -= 5; if (!b || s > b.s) b = { s, q, ap: c.ap }; }
      if (b && b.ap < 0.42) { m = b.q; ap = b.ap; }
    }
    // un saut d'octave soudain est presque toujours une erreur de lecture : on attend qu'il se confirme
    if (!Number.isNaN(m) && this.stable != null) { const d = Math.abs(m - this.stable); if (Math.abs(d - 12) < 1 || Math.abs(d - 24) < 1 || Math.abs(d - 19) < 0.8) { this.doute = (this.doute || 0) + 1; if (this.doute < 9) m += (m < this.stable ? 1 : -1) * Math.round(d / 12) * 12; else { this.doute = 0; } } else this.doute = 0; }
    if (!Number.isNaN(m)) { if (this.stable == null) { const q = this.candidat; this.candidat = m; if (q == null || Math.abs(q - m) > 1.2) m = NaN; else this.stable = m; } else this.stable = m; } else if (t.rms < this.seuil * 0.7 || t.rms < 1e-4) { this.stable = null; this.candidat = null; }
    this.dern.push(m); if (this.dern.length > 3) this.dern.shift();
    const L = this.dern.filter((v) => !Number.isNaN(v)).sort((a, b) => a - b), mm = Number.isNaN(m) || L.length < 2 ? NaN : L[L.length >> 1];
    if (++this.k % 4 === 0 && !Number.isNaN(mm) && mm < 70) { const F = formants(an, this.pos - Math.round(this.sr * 0.035), Math.round(this.sr * 0.035), this.sr); const v = voyelle(F); if (v && v.d < 0.5) { this.F.push(v.v); if (this.F.length > 5) this.F.shift(); const n = {}; for (const q of this.F) n[q] = (n[q] || 0) + 1; this.voy = Object.keys(n).sort((a, b) => n[b] - n[a])[0]; } }
    let proj = null; if (this.k % 6 === 0 && !Number.isNaN(mm)) { this.sp.calc(an, this.pos - 2048); proj = this.sp.projection(); }
    const tr = { t: this.ctx.currentTime, midi: mm, ap, rms: t.rms, niveau: Math.max(0, Math.min(1, (20 * Math.log10(t.rms + 1e-6) + 52) / 42)), voyelle: this.voy, hnr: Number.isNaN(mm) ? null : hnr(ap), proj };
    this.derniere = tr;
    this.dispatchEvent(new CustomEvent('trame', { detail: tr }));
  }
  ecoute(f) { const g = (e) => f(e.detail); this.addEventListener('trame', g); return () => this.removeEventListener('trame', g); }
  enregistre(avant = 0.35) { const n = Math.min(this.pos, Math.round(avant * this.sr)); this.enr = [this.an.slice(this.pos - n, this.pos)]; this.enrN = n; }
  finEnregistrement() { if (!this.enr) return null; const x = new Float32Array(this.enrN); let o = 0; for (const b of this.enr) { x.set(b.subarray(0, Math.min(b.length, x.length - o)), o); o += b.length; } this.enr = null; return x; }

  /* Lecture d'un tableau ou d'un AudioBuffer. Rend {fini, arrete, t0, dur}. */
  joue(x, { sr, gain = 1, salle = 0, pan = 0, quand = 0, depuis = 0 } = {}) {
    const c = this.ctx; let b = x;
    if (!(x instanceof AudioBuffer)) { b = c.createBuffer(1, Math.max(1, x.length), sr || c.sampleRate); b.getChannelData(0).set(x); }
    const s = c.createBufferSource(), g = c.createGain(); s.buffer = b; g.gain.value = gain; s.connect(g); let q = g;
    if (pan && c.createStereoPanner) { q = c.createStereoPanner(); q.pan.value = pan; g.connect(q); }
    q.connect(this.sortie); if (salle) { const e = c.createGain(); e.gain.value = salle; q.connect(e); e.connect(this.salle); }
    const t0 = Math.max(c.currentTime + 0.02, quand || 0); s.start(t0, depuis);
    const L = { t0, dur: b.duration - depuis, arrete: () => { try { g.gain.setTargetAtTime(0, c.currentTime, 0.02); s.stop(c.currentTime + 0.12); } catch { /* déjà fini */ } this.lectures.delete(L); fin(); } }; let fin; L.fini = new Promise((r) => { fin = r; });
    s.onended = () => { this.lectures.delete(L); fin(); }; this.lectures.add(L); return L;
  }
  tais() { for (const l of [...this.lectures]) l.arrete(); }

  /* Un élève virtuel chante : on entend sa voix et l'analyse la reçoit comme si c'était le micro. */
  simule(pcm, sr) {
    const x = sr === this.sr ? pcm : reech(pcm, sr, this.sr), L = this.joue(x, { gain: 0.9, salle: 0.05 }); let i = 0, ouvert = true;
    const tic = () => { if (!ouvert) return; const cible = Math.floor((this.ctx.currentTime - L.t0) * this.sr); while (i + 512 <= Math.min(cible, x.length)) { this.recoit(x.slice(i, i + 512)); i += 512; } if (i + 512 > x.length) { if (cible < x.length + this.sr * 6) { const n = Math.max(0, Math.min(8, Math.floor((cible - i) / 512))); for (let k = 0; k < n; k++) { this.recoit(new Float32Array(512).map(() => (Math.random() - 0.5) * 0.001)); i += 512; } } else ouvert = false; } setTimeout(tic, 12); };
    tic(); return { arrete: () => { ouvert = false; L.arrete(); }, fini: L.fini };
  }
}
export function reech(x, de, vers) { if (de === vers) return x; const r = de / vers, n = Math.floor(x.length / r), y = new Float32Array(n); for (let i = 0; i < n; i++) { const p = i * r, k = Math.floor(p), f = p - k; y[i] = x[k] * (1 - f) + (x[k + 1] || 0) * f; } return y; }
export const son = new Son();

/* La voix parlée de Luette : des phrases enregistrées, toujours écrites à l'écran aussi. */
const tampon = new Map(); let enCours = null;
export const parole = { actif: true, surParole: null };
export async function dit(cle) {
  if (!parole.actif || !son.ctx || !cle) return;
  try {
    let b = tampon.get(cle); if (!b) { const r = await fetch(new URL(`../audio/voix/${cle}.mp3`, import.meta.url)); if (!r.ok) return; b = await son.ctx.decodeAudioData(await r.arrayBuffer()); tampon.set(cle, b); }
    enCours?.arrete(); const L = son.joue(b, { gain: 1.15, salle: 0.04 }); enCours = L; parole.surParole?.(true); await L.fini; if (enCours === L) { enCours = null; parole.surParole?.(false); }
  } catch { /* la phrase reste lisible à l'écran */ }
}
export const chut = () => { enCours?.arrete(); enCours = null; parole.surParole?.(false); };
