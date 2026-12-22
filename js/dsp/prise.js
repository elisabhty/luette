/* Une prise de l'élève face à ce qu'on lui demandait : on aligne, puis on mesure note par note. */
import { contour } from './hauteur.js';
import { dB, hnr, mediane, moyenne, ecart, pente, vibrato, Spectre } from './voix.js';

/* Aligne les trames sur les notes : programmation dynamique, l'élève est libre de son tempo. */
export function aligne(ct, notes) {
  const { midi, rms, pas, n } = ct;
  let i0 = 0; while (i0 < n && Number.isNaN(midi[i0])) i0++;
  let i1 = n - 1; while (i1 > i0 && Number.isNaN(midi[i1])) i1--;
  if (i1 - i0 < 8) return null;
  const N = notes.length, T = i1 - i0 + 1, t0 = notes[0].t, total = notes[N - 1].t + notes[N - 1].dur - t0;
  // l'élève chante peut-être une ou deux octaves ailleurs, c'est très bien
  const dif = []; for (let i = i0; i <= i1; i++) if (!Number.isNaN(midi[i])) { const u = ((i - i0) * pas) / (T * pas) * total + t0; const q = notes.find((x) => u < x.t + x.dur) || notes[N - 1]; dif.push(midi[i] - q.midi); }
  const octave = Math.round(mediane(dif) / 12) * 12, centre = Math.abs(mediane(dif) - octave) > 4 ? mediane(dif) - octave : 0;
  const etire = Math.max(0.8, Math.min(1.25, (T * pas) / total));
  let rmax = 0; for (let i = i0; i <= i1; i++) rmax = Math.max(rmax, rms[i]);
  const C = new Float64Array(N).fill(Infinity), entree = new Int32Array(N), ret = new Uint8Array(T * N);
  const emet = (f, k) => { const m = midi[i0 + f]; if (Number.isNaN(m)) return 0.35; const d = Math.abs(m - octave - centre * 0.6 - notes[k].midi); return Math.min(4, d) * 0.6; };
  C[0] = emet(0, 0);
  for (let f = 1; f < T; f++) {
    for (let k = Math.min(N - 1, f); k >= 0; k--) {
      let c = C[k], r = 0;
      if (k > 0) {
        const attendu = (notes[k].t - t0) * etire, e = (f * pas - attendu) / (0.22 + 0.06 * attendu);
        const creux = Number.isNaN(midi[i0 + f]) || Number.isNaN(midi[i0 + f - 1]) ? 0 : Math.min(1, rms[i0 + f] / (rmax * 0.6)) * (notes[k].midi === notes[k - 1].midi ? 3 : 0.6);
        // une note a besoin de temps : la quitter trop tôt coûte cher
        const mini = notes[k - 1].dur * etire * 0.5, tenu = (f - entree[k - 1]) * pas, court = tenu < mini ? 5 * (1 - tenu / mini) + 1 : 0;
        const p = C[k - 1] + 0.9 * e * e + creux + court; if (p < c) { c = p; r = 1; }
      }
      C[k] = c + emet(f, k); ret[f * N + k] = r; if (r) entree[k] = f;
    }
  }
  const bord = new Array(N); let k = N - 1, fin = T;
  // si la prise s'arrête en route, les dernières notes ne sont pas chantées
  let best = Infinity; for (let q = 0; q < N; q++) { const reste = (notes[N - 1].t + notes[N - 1].dur - notes[q].t - notes[q].dur) * etire; const c = C[q] + reste * 14; if (c < best) { best = c; k = q; } }
  for (let q = k + 1; q < N; q++) bord[q] = null;
  for (let f = T - 1; f >= 0; f--) { if (f === 0 || ret[f * N + k]) { bord[k] = [i0 + f, i0 + fin]; fin = f; if (f > 0) k--; else break; } }
  while (k > 0) { k--; bord[k] = null; }
  return { bord, octave, i0, i1 };
}

export function analyse(pcm, sr, notes, opts = {}) {
  const ct = opts.contour || contour(pcm, sr, { seuilRms: opts.seuilRms ?? 0.0025 });
  const al = aligne(ct, notes);
  if (!al) return { vide: true, ct };
  const { midi, ap, rms, pas } = ct, sp = new Spectre(sr);
  const res = notes.map((n, k) => {
    const b = al.bord[k];
    if (!b) return { ...n, manque: true };
    let [a, z] = b;
    while (a < z && Number.isNaN(midi[a])) a++;
    while (z > a && Number.isNaN(midi[z - 1])) z--;
    const L = z - a, base = { ...n, a: a * pas, b: z * pas };
    if (L < 6) return { ...base, manque: true };
    const but = n.midi + al.octave, m = Array.from(midi.subarray(a, z), (v) => (Number.isNaN(v) ? NaN : (v - but) * 100));
    const c0 = Math.floor(L * 0.35), c1 = Math.ceil(L * 0.92), coeur = m.slice(c0, c1);
    const err = mediane(coeur);
    const abs = moyenne(m.slice(Math.min(3, L >> 2)).map((v) => Math.min(300, Math.abs(v))));
    const debut = moyenne(m.slice(1, Math.min(L, 9))) - err;
    let pose = 0; while (pose < L && !(Math.abs(m[pose] - err) < 40)) pose++;
    const dern = Math.max(c0, L - Math.round(1.6 / pas)), fin = m.slice(dern, L - 2);
    const derive = fin.length * pas > 0.35 ? pente(fin, pas) : 0, chute = L * pas > 0.6 ? mediane(m.slice(-Math.round(L * 0.2) - 2, -2)) - mediane(m.slice(c0, c0 + Math.round(L * 0.25))) : 0;
    const lv = Array.from(rms.subarray(a, z), dB), niveau = mediane(lv.slice(c0, c1)), pdb = L * pas > 0.6 ? pente(lv.slice(c0, L - 3), pas) : 0;
    const vb = vibrato(midi.subarray(a + Math.floor(L * 0.2), z), pas);
    // tremblement hors vibrato
    const W = Math.round(0.09 / pas), tr = []; for (let i = W; i < L - W; i++) { const s = m.slice(i - W, i + W + 1); tr.push(m[i] - moyenne(s)); }
    let tremble = ecart(tr); if (vb && vb.reg > 0.55) tremble *= Math.sqrt(1 - vb.reg);
    let proj = NaN; { const x = []; for (let q = 1; q <= 4; q++) { const o = Math.round((base.a + ((base.b - base.a) * q) / 5) * sr) - 1024; if (o >= 0) { sp.calc(pcm, o); x.push(sp.projection()); } } proj = mediane(x); }
    return { ...base, but, err, abs, debut, pose: pose * pas, derive, chute, niveau, pdb, tremble, vib: vb && vb.reg > 0.5 && vb.cents > 12 ? vb : null, hnr: mediane(Array.from(ap.subarray(a + c0, a + c1), hnr)), proj, tenu: (L * pas) / n.dur };
  });
  const ok = res.filter((r) => !r.manque);
  if (!ok.length) return { vide: true, ct };
  const errs = ok.map((r) => r.err), global = mediane(errs);
  // compression des intervalles : 1 = parfait, 0,7 = les sauts sont rétrécis
  let sx = 0, sy = 0, sxy = 0, sxx = 0; ok.forEach((r) => { const y = r.midi + r.err / 100; sx += r.midi; sy += y; sxy += r.midi * y; sxx += r.midi * r.midi; });
  const den = ok.length * sxx - sx * sx, ampl = den > 4 ? (ok.length * sxy - sx * sy) / den : 1;
  let dedans = 0, tot = 0; for (const r of ok) { const a = Math.round(r.a / pas), z = Math.round(r.b / pas); for (let i = a; i < z; i++) if (!Number.isNaN(midi[i])) { tot++; if (Math.abs(midi[i] - r.but) < 0.4) dedans++; } }
  const poids = ok.reduce((s, r) => s + r.dur, 0);
  return {
    ct, notes: res, octave: al.octave, global, ampl,
    ecart: ok.reduce((s, r) => s + r.abs * r.dur, 0) / poids, juste: dedans / Math.max(1, tot), chantees: ok.length / res.length,
    niveau: mediane(ok.map((r) => r.niveau)), hnr: mediane(ok.map((r) => r.hnr)), proj: mediane(ok.map((r) => r.proj)),
    debutS: al.i0 * pas, finS: al.i1 * pas,
  };
}
