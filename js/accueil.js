/* La première écoute : une minute et demie pour faire connaissance avec une voix. */
import { h, pluriel } from './ui.js';
import { Scene } from './scene.js';
import { son } from './son.js';
import { contour } from './dsp/hauteur.js';
import { marques, mediane, hnr, jitter, ecart, vibrato } from './dsp/voix.js';
import { echantillon } from './dsp/justesse.js';
import { retiens, nomNote, priorite, registre } from './cerveau/eleve.js';
import { SAUTS } from './cerveau/compose.js';
import { garde, range } from './coffre.js';
import { symptome } from './cerveau/causes.js';
import { decrit } from './mots.js';

/* Enregistre librement pendant qu'une vague se dessine. */
export async function libre(S, { dur, f, bas, haut, dis = '', finSilence = 0.9, min = 1.2, attente = 9, chrono = false, pcmVirtuel } = {}) {
  const P = S.port; P.efface(); P.vague = { f, dur, bas, haut, pts: [] }; S.bornes = { bas, haut }; S.humeur('ecoute'); S.dis(dis); S.libre = true; if (!son.virtuel) await S.att(S.app.micro()); son.enregistre(0.1);
  const sim = son.virtuel && pcmVirtuel ? son.simule(pcmVirtuel, 24000) : null; S._sim = sim; let debut = null, sil = 0, der = son.ctx.currentTime, voise = 0, stop; const t0 = der, fin = new Promise((r) => { stop = r; });
  const off = son.ecoute((q) => { const v = !Number.isNaN(q.midi), dt = q.t - der; der = q.t; if (debut === null) { voise = v ? voise + 1 : 0; if (voise >= 4) { debut = q.t; S.dis(''); } else if (q.t - t0 > attente) stop(false); return; } const t = q.t - debut; sil = v ? 0 : sil + dt; if (!f && t <= dur) { P.vague.pts.push({ t, n: q.niveau }); if (chrono) S.dis(`${Math.max(1, Math.round(t))} s`); } else if (v && t <= dur) P.vague.pts.push({ t, m: Math.max(bas - 3, Math.min(haut + 3, q.midi)), ok: f ? Math.abs(f(t) - q.midi) < 2 : true }); else if (!v) P.vague.pts.push(null); if (t > dur + 0.2 || (sil > finSilence && t > min)) stop(true); });
  const ok = await S.att(fin).finally(() => { off(); S.libre = false; }); sim?.arrete(); const pcm = son.finEnregistrement(); S.dis(''); return ok ? { pcm, sr: son.sr } : null;
}
const quantile = (a, q) => { const b = a.slice().sort((x, y) => x - y); return b[Math.max(0, Math.min(b.length - 1, Math.round(q * (b.length - 1))))]; };

export async function accueil(app) {
  const S = new Scene(app).ouvre(), N = 5; const el = app.el; S.haute(true);
  try {
    S.humeur('calme');
    await S.panneau({ titre: 'Je suis Luette', texte: 'J’habite au fond de ta gorge. Chante, et je te dis pourquoi une note coince. Pas seulement qu’elle est fausse.', actions: [{ t: 'Faire connaissance', v: 1 }, { t: 'Voir une démonstration', v: 'demo', lien: true }] }).then((v) => { if (v === 'demo') throw Object.assign(new Error('demo'), { demo: true }); });
    await son.reveille();
    for (;;) {
      const c = await S.panneau({ titre: 'J’ai besoin de ton micro', texte: 'Ta voix est analysée sur ce téléphone. Rien n’est envoyé, ni gardé ailleurs.', voix: 'accueil', actions: [{ t: 'Ouvrir le micro', v: 1, icone: 'micro' }] });
      try { if (c) await S.att(app.micro()); break; } catch (e) { if (e.name === 'Sortie') throw e; S.humeur('doute'); await S.panneau({ titre: 'Le micro est fermé', texte: 'Ouvre les réglages du site dans ton navigateur, autorise le micro, puis reviens ici.', actions: [{ t: 'J’ai autorisé le micro', v: 1 }, { t: 'Voir une démonstration', v: 'demo', lien: true }] }).then((v) => { if (v === 'demo') throw Object.assign(new Error('demo'), { demo: true }); }); }
    }
    // 1. le silence de la pièce
    S.progres(0, N); S.humeur('ecoute'); await S.panneau({ titre: 'Deux secondes de silence', texte: 'J’écoute la pièce autour de toi.', voix: 'silence' }); await S.pause(3700); const br = []; const off = son.ecoute((f) => br.push(f.rms)); await S.pause(2000); off();
    const bruit = mediane(br) || 0.001; son.seuil = Math.max(0.0032, Math.min(0.02, bruit * 2.6)); el.bruit = bruit; const bruyant = bruit > 0.012;
    // 2. la voix parlée
    S.progres(1, N); S.haute(false); let parle = null;
    for (let k = 0; k < 3 && !parle; k++) { await S.panneau({ titre: 'Raconte-moi ton petit-déjeuner', texte: bruyant ? 'La pièce est un peu bruyante : rapproche-toi. Parle avec ta voix de tous les jours.' : 'Avec ta voix de tous les jours, pendant six secondes.', voix: 'parle', actions: [{ t: 'C’est parti', v: 1, icone: 'micro' }] }); S.panneau({}); const r = await libre(S, { dur: 6, bas: 38, haut: 72, dis: 'Je t’écoute', finSilence: 2.4, min: 3 }); if (r) { const c = contour(r.pcm, r.sr, { fmax: 500, seuilRms: son.seuil * 0.8 }), v = Array.from(c.midi).filter((m) => !Number.isNaN(m)); if (v.length > 60) parle = mediane(v); } if (!parle) S.humeur('doute'); }
    parle ||= 55;
    // 3. la sirène : toute l'étendue
    S.progres(2, N); let grave, aigu;
    for (let k = 0; k < 3; k++) {
      await S.panneau({ titre: 'Fais la sirène', texte: 'Sur « ou ». Pars du plus grave, monte au plus aigu, et redescends. C’est normal que ça craque.', voix: 'sirene', actions: [{ t: 'Commencer', v: 1, icone: 'micro' }] }); S.panneau({}); const lo = parle - 6, hi = parle + 24;
      const r = await libre(S, { dur: 9, bas: lo - 3, haut: hi + 3, f: (t) => lo + 2 + (hi - lo - 6) * Math.sin((Math.PI * Math.min(t, 9)) / 9) ** 1.2, dis: 'Hou…', finSilence: 1.3, min: 3 });
      if (r) { const c = contour(r.pcm, r.sr, { seuilRms: son.seuil * 0.7 }), v = Array.from(c.midi).filter((m, i) => !Number.isNaN(m) && c.ap[i] < 0.35); if (v.length > 120) { grave = Math.round(quantile(v, 0.02)); aigu = Math.round(quantile(v, 0.985)); } }
      if (aigu - grave >= 9) break; S.humeur('doute');
    }
    if (!(aigu - grave >= 9)) { grave = Math.round(parle - 4); aigu = Math.round(parle + 13); }
    const cb = Math.round(Math.max(grave + 2, Math.min(parle - 2, aigu - 14))), ch = Math.round(Math.max(cb + 8, Math.min(aigu - 4, cb + 14)));
    el.voix = { grave, aigu, confortBas: cb, confortHaut: ch, parle: Math.round(parle * 10) / 10 };
    // 4. un « a » tenu : le souffle, le timbre, et l'échantillon qui fera chanter sa propre voix
    S.progres(3, N); let ten = null; const but = Math.round((cb + ch) / 2);
    for (let k = 0; k < 2 && !ten; k++) {
      await S.panneau({ titre: 'Tiens un « a »', texte: 'Sur une note facile, d’une seule respiration, aussi longtemps que tu peux.', voix: 'tiens', actions: [{ t: 'Commencer', v: 1, icone: 'micro' }] }); S.panneau({});
      const r = await libre(S, { dur: 20, bas: but - 9, haut: but + 9, chrono: true, dis: 'Aaa…', finSilence: 0.5, min: 1.2 });
      if (r) { const c = contour(r.pcm, r.sr, { seuilRms: son.seuil * 0.8 }), g = marques(r.pcm, r.sr, c), v = []; c.midi.forEach((m, i) => { if (!Number.isNaN(m)) v.push(i); }); if (v.length > 90) { const e = echantillon(r.pcm, r.sr, c, g), m = Array.from(c.midi).slice(v[12], v[v.length - 12]); ten = { s: v.length * c.pas, hnr: mediane(v.map((i) => hnr(c.ap[i]))), jitter: jitter(g), stable: ecart(m.filter((x) => !Number.isNaN(x))) * 100, vib: vibrato(Float32Array.from(m), c.pas) }; if (e) { app.ech = e; await range('echantillon', e.pcm, e.sr, { t2: e.t, midi: e.midi }); el.reglages.guide = 'moi'; } } }
    }
    Object.assign(el.voix, { tenue: ten?.s, hnr: ten?.hnr }); if (ten) el.formes.push({ t: Date.now(), hnr: ten.hnr, jitter: ten.jitter, aigu, etat: 'connaissance' });
    // 5. l'écho : trois notes à renvoyer
    S.progres(4, N); await S.panneau({ titre: 'Je chante, tu renvoies', texte: app.ech ? 'Trois notes. Et la voix que tu vas entendre, c’est la tienne.' : 'Trois notes, sur « a ».', voix: 'echo', actions: [{ t: 'Écouter', v: 1, icone: 'joue' }] });
    for (const m of [[0, 2, 4], [0, 4, 2], [4, 0, 5]]) { const ph = { notes: m.map((d, i) => ({ t: i * 0.62, dur: i === 2 ? 1.2 : 0.62, midi: cb + 2 + d, v: 'a' })) }; const p = await S.prend(ph); retiens(el, p.prise); if (!el.jour1) { el.jour1 = { t: Date.now(), notes: ph.notes, ecart: p.prise.ecart }; await range('jour1', p.pcm, p.sr); } const sy = symptome(p.prise); if (sy) S.port.etiquette(sy.note, decrit(sy).bulle); S.humeur(sy ? 'calme' : 'ravie'); await S.pause(1500); }
    el.accueilli = true; el.cree = Date.now(); garde(el);
    S.port.efface(); S.haute(true); S.humeur('ravie'); S.progres(5, N);
    await S.panneau({ titre: 'Voilà ta voix', voix: 'portrait', corps: portrait(el, ten), actions: [{ t: 'Commencer ma première séance', v: 'seance' }, { t: 'Voir l’appli d’abord', v: 'voir', lien: true }] }).then((v) => { app.suite = v; });
    S.ferme(); return true;
  } catch (e) { S.ferme(); if (e.demo) { app.suite = 'demo'; return true; } if (e.name === 'Sortie') return false; throw e; }
}
export function portrait(el, ten) {
  const v = el.voix, L = []; const p = priorite(el);
  L.push(`Elle va du ${nomNote(v.grave)} au ${nomNote(v.aigu)}. Registre le plus proche : ${registre(v)}.`);
  if (ten?.s) L.push(ten.s >= 15 ? `Tu tiens ${Math.round(ten.s)} secondes d’un seul souffle : une vraie réserve.` : ten.s >= 8 ? `Tu tiens ${Math.round(ten.s)} secondes d’un seul souffle.` : `Tu tiens ${Math.round(ten.s)} secondes d’un souffle. On va l’allonger.`);
  if (ten?.vib && ten.vib.reg > 0.5 && ten.vib.cents > 14) L.push('Tu as déjà un vibrato, sans y penser.'); else if (ten && ten.stable < 16) L.push('Ta note tenue ne bouge presque pas : c’est rare au début.');
  if (p) L.push(p.type === 'saut' ? `Ma première piste : ton saut de ${SAUTS[Math.abs(p.d)]}.` : p.su > 1 && p.e > 40 ? `Ma première piste : ton ${nomNote(p.m)}.` : `Je veux t’entendre autour du ${nomNote(p.m)}.`);
  return h('ul.gestes.simples', L.map((t) => h('li', h('span', t))));
}
