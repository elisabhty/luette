/* Le répertoire, une chanson travaillée phrase par phrase, et la chanson apprise en fredonnant. */
import { h, ico, pluriel, toast } from '../ui.js';
import { Scene } from '../scene.js';
import { son } from '../son.js';
import { CHANSONS, phrase } from '../cerveau/chansons.js';
import { meilleurTon, tonalite, accords } from '../cerveau/harmonie.js';
import { chances, retiens, nomNote } from '../cerveau/eleve.js';
import { symptome } from '../cerveau/causes.js';
import { transcrit, chansonDe } from '../cerveau/transcrit.js';
import { garde, wav, partage } from '../coffre.js';
import { decrit, bravo } from '../mots.js';
import { deuxVoix, enquete, soigne, retour } from '../seance.js';
import { choeur, juste, mixe } from '../choeur.js';
import { piano } from '../dsp/chanteuse.js';
import { libre } from '../accueil.js';

const facilite = (el, ch) => { const ton = meilleurTon(el, ch); const p = ch.phrases.map((_, i) => chances(el, phrase(ch, i, { ton }).notes)); return p.reduce((a, b) => a + b, 0) / p.length; };
const dents = (p) => { const n = p > 0.92 ? 1 : p > 0.85 ? 2 : p > 0.74 ? 3 : p > 0.58 ? 4 : 5; return h('span.touches', { role: 'img', 'aria-label': `Difficulté ${n} sur 5 pour ta voix` }, [1, 2, 3, 4, 5].map((k) => h('i' + (k <= n ? '.p' : '')))); };

export function ecranChansons(app) {
  const el = app.el, noel = new Date().getMonth() === 11;
  const ligne = (ch) => h('li', h('button.chanson', { onclick: () => app.lance(() => chante1(app, ch)) }, h('span', h('b', { lang: ch.langue || null }, ch.titre), h('small', `${ch.origine}, ${pluriel(ch.phrases.length, 'phrase', 'phrases')}`)), el.voix ? dents(facilite(el, ch)) : ico('joue')));
  const groupe = (t, L) => (L.length ? h('section.section', h('h2', t), h('ul.liste', L.map(ligne))) : null);
  return h('div.page', h('div.bloc.tete', h('h1', 'Chansons'), h('p.sous', { style: { marginTop: '8px' } }, el.voix ? 'Chacune est transposée pour ta voix. Les touches rouges disent ce qu’elle te demandera.' : 'Fais d’abord connaissance avec Luette : elle les transposera pour ta voix.')),
    h('div.bloc', h('section.encart', h('h2', 'Apprends-moi la tienne'), h('p', 'Fredonne un air, même faux. Je l’écris, je le mets à ta hauteur, et on le travaille.'), h('button.touche.large', { onclick: () => app.lance(() => apprends(app)) }, ico('micro'), 'Fredonner')),
      groupe('Les tiennes', el.chansons), noel ? groupe('Pour Noël', CHANSONS.filter((c) => c.saison === 'noel')) : null, groupe('Toute l’année', CHANSONS.filter((c) => c.saison !== 'noel')), !noel ? groupe('Pour Noël', CHANSONS.filter((c) => c.saison === 'noel')) : null));
}

export async function chante1(app, ch) {
  const el = app.el, S = new Scene(app).ouvre(); let ton = meilleurTon(el, ch), tempo = 1; const prises = [];
  try {
    await son.reveille(); const tout = ch.phrases.flat(), T = () => { const k = tonalite(tout); return { ...k, r: (((k.r + ton) % 12) + 12) % 12 }; }; const ph = (i) => ({ ...phrase(ch, i, { ton, tempo }), langue: ch.langue, ton: T(), mesureS: ((ch.mesure === 6 ? 3 : ch.mesure === 4 ? 2 : ch.mesure) * 60) / (ch.bpm * tempo) });
    const n = ch.phrases.length; S.progres(0, n); S.port.montre(ph(0));
    for (;;) {
      const [a, b] = [Math.min(...tout.map((x) => x.midi)) + ton, Math.max(...tout.map((x) => x.midi)) + ton]; const num = h('b', { style: { minWidth: '7.2em', textAlign: 'center' } }, `${nomNote(a)} à ${nomNote(b)}`);
      const bouge = (d) => { ton += d; S.port.montre(ph(0)); num.textContent = `${nomNote(a + (ton - t0))} à ${nomNote(b + (ton - t0))}`; }; const t0 = ton; const rang = h('div', { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '14px' } }, h('button.touche.petite', { 'aria-label': 'Un demi-ton plus bas', onclick: () => bouge(-1) }, ico('moins')), num, h('button.touche.petite', { 'aria-label': 'Un demi-ton plus haut', onclick: () => bouge(1) }, ico('plus')));
      const v = await S.panneau({ titre: ch.titre, texte: 'La hauteur est choisie pour ta voix. Tu peux la changer.', corps: rang, actions: [{ t: 'Chanter', v: 1, icone: 'micro' }, { t: 'Écouter d’abord', v: 'ecoute', lien: true }, ch.perso ? { t: 'Supprimer cette chanson', v: 'suppr', lien: true } : null] });
      if (v === 'suppr') { const i = el.chansons.indexOf(ch); el.chansons.splice(i, 1); garde(el); S.ferme(); app.rends(); toast('Chanson supprimée'); return true; }
      if (v === 1) break; S.panneau({}); for (let i = 0; i < n; i++) { S.port.montre(ph(i)); await S.montreModele(ph(i)); }
      S.port.montre(ph(0));
    }
    for (let i = 0; i < n; i++) {
      S.progres(i, n); let modele = true;
      for (;;) {
        const p = await S.prend(ph(i), { modele }); retiens(el, p.prise); garde(el); const sy = symptome(p.prise, { seuil: 46 }), B = sy ? decrit(sy) : bravo(p.prise); if (!prises[i] || p.prise.ecart < prises[i].prise.ecart) prises[i] = p; if (sy) S.port.etiquette(sy.note, B.bulle); S.humeur(sy ? 'calme' : 'ravie');
        const v = await S.panneau({ titre: B.titre, texte: B.detail, duo: true, actions: [...deuxVoix(S, p), { t: i < n - 1 ? 'Phrase suivante' : 'Écouter ma version', v: 'suite' }, sy ? { t: 'Chercher pourquoi ça coince', v: 'cherche', lien: true } : null, { t: 'La refaire', v: 'encore', lien: true }] });
        if (v === 'cherche') { const Q = await enquete(S, p, sy), R = await soigne(S, p, sy, Q.cause), r = await retour(S, p, sy, Q.cause, R); if (r.b < sy.ecart) prises[i] = r.q; modele = false; S.port.montre(ph(i)); break; }
        if (v === 'suite') break; modele = false;
      }
    }
    // la version complète : ses meilleures prises, accordées, un piano, et le chœur sur la fin
    S.progres(n, n); S.humeur('calme', [0, -0.5]); S.panneau({ titre: 'Je monte ta version', texte: 'Tes meilleures prises, un piano qui suit ton rythme, et ton chœur sur la dernière phrase.' }); await S.pause(120);
    const pistes = [], reperes = []; let t = 0.4;
    prises.forEach((p, i) => {
      const N = p.prise.notes.filter((x) => !x.manque), a = N[0].a, z = N[N.length - 1].b, cible = ph(i), debut = t - a, P = i === prises.length - 1 ? choeur(p, { ton: cible.ton }) : [{ x: juste(p), sr: p.sr, gain: 0.95, pan: 0, d: 0 }];
      P.forEach((q) => pistes.push({ ...q, d: Math.max(0, debut + q.d) })); reperes.push({ t: Math.max(0, debut), p, cible });
      const e = (z - a) / (cible.notes[cible.notes.length - 1].t + cible.notes[cible.notes.length - 1].dur), A = accords(cible.notes, cible.mesureS, cible.ton, cible.levee || 0), L = [];
      for (const c of A) { const b = 36 + c.pcs[0]; L.push({ t: Math.max(0, c.t * e), dur: c.dur * e, midi: b, gain: 0.9 }); c.pcs.forEach((q, j) => { let m = 48 + q; if (m < 52) m += 12; L.push({ t: Math.max(0, c.t * e) + 0.02 * j, dur: c.dur * e, midi: m, gain: 0.45 }); }); }
      pistes.push({ x: piano(L, 32000, { fin: 0.8 }), sr: 32000, gain: 0.42, pan: 0, d: t }); t += Math.ceil(((z - a) + 0.15) * 4) / 4;
    });
    const mix = await S.att(mixe(pistes, 44100, son.salle.buffer, { mouille: 0.3 })); S.amies = [3, -3, 5, -5].map((d) => ({ d, L: new S.L.constructor() }));
    const joue = async () => { son.tais(); await S.pause(60); const L = son.joue(mix, { gain: 1 }); S.humeur('ravie'); for (const r of reperes) { const d = L.t0 + r.t - son.ctx.currentTime; if (d > 0) await S.pause(d * 1000); if (!son.lectures.has(L)) return; S.choeurJoue = r === reperes[reperes.length - 1]; S.port.montre(r.cible); S.port.relit(r.p.prise); S.suit({ ...L, t0: L.t0 + r.t, fini: L.fini }, r.cible, { contour: r.p.prise.ct }); } await S.att(L.fini); S.choeurJoue = false; };
    const suite = S.panneau({ titre: `« ${ch.titre} », par toi`, texte: 'Ta voix, accordée. Toutes les voix du chœur sont la tienne.', actions: [{ t: 'Réécouter', icone: 'joue', f: () => joue().catch(() => {}) }, { t: 'Garder ou envoyer', icone: 'partage', f: async () => { const m = new Float32Array(mix.length), a = mix.getChannelData(0), b = mix.getChannelData(1); for (let i = 0; i < m.length; i++) m[i] = (a[i] + b[i]) / 2; await partage(wav(m, mix.sampleRate), `${ch.titre.replace(/[^\p{L}\d]+/gu, '-').toLowerCase()}-luette.wav`, ch.titre); } }, { t: 'Terminer', v: 1, lien: true }] }); joue().catch(() => {}); await suite; el.vues ||= {}; garde(el); S.ferme(); return true;
  } catch (e) { S.ferme(); garde(el); if (e.name !== 'Sortie') throw e; return false; }
}

export async function apprends(app) {
  const el = app.el, S = new Scene(app).ouvre(); S.haute(true);
  try {
    await son.reveille(); let tr = null;
    for (;;) {
      await S.panneau({ titre: 'Fredonne-la-moi', texte: 'Sur « la » ou « ta », jusqu’à trente secondes. Respire entre les phrases : je m’en sers pour les découper.', actions: [{ t: 'Commencer', v: 1, icone: 'micro' }] }); S.panneau({}); S.haute(false); const c = el.voix ? (el.voix.confortBas + el.voix.confortHaut) / 2 : 60; const r = await libre(S, { dur: 30, bas: c - 14, haut: c + 14, dis: 'Je t’écoute', finSilence: 2.6, min: 2 });
      if (r) { S.humeur('calme', [0.3, -0.6]); await S.pause(50); tr = transcrit(r.pcm, r.sr, { seuilRms: son.seuil * 0.8 }); if (tr && tr.notes.length >= 4) break; } S.humeur('doute'); S.port.efface(); S.haute(true); await S.panneau({ titre: 'Je n’ai pas attrapé d’air', texte: 'Il me faut au moins quatre notes bien séparées. Essaie sur « ta ta ta ».', actions: [{ t: 'Recommencer', v: 1 }] });
    }
    S.humeur('ravie'); const ch = chansonDe(tr, ''); let i = 0; const vue = () => { S.port.montre({ notes: ch.phrases[i] }); S.port.notes.forEach((e, k) => { e.style.cursor = 'pointer'; e.onclick = () => { sel = k; S.port.notes.forEach((x, q) => x.classList.toggle('focus', q === k)); son.joue(piano([{ t: 0, dur: 0.4, midi: ch.phrases[i][k].midi }], 32000), { sr: 32000, gain: 0.7 }); }; }); }; let sel = null; vue();
    const k = tonalite(ch.phrases.flat()), nom = h('input.champ', { type: 'text', placeholder: 'Le nom de ta chanson', maxLength: 40, 'aria-label': 'Le nom de ta chanson', enterKeyHint: 'done' });
    const bouge = (d) => { if (sel == null) return toast('Touche d’abord une note'); ch.phrases[i][sel].midi += d; const s = sel; vue(); S.port.notes[s].onclick(); };
    const outils = h('div', { style: { display: 'flex', gap: '8px', marginTop: '12px', flexWrap: 'wrap' } }, ch.phrases.length > 1 ? h('button.touche.petite', { onclick: () => { i = (i + 1) % ch.phrases.length; sel = null; vue(); } }, 'Autre phrase') : null, h('button.touche.petite', { 'aria-label': 'Monter la note', onclick: () => bouge(1) }, ico('plus')), h('button.touche.petite', { 'aria-label': 'Descendre la note', onclick: () => bouge(-1) }, ico('moins')), h('button.touche.petite', { onclick: () => { son.tais(); S.montreModele({ notes: ch.phrases[i] }).catch(() => {}); } }, ico('joue'), 'Écouter'));
    const dec = Math.round(Math.abs(tr.accordage)); const suite = S.panneau({ titre: `${pluriel(tr.notes.length, 'note', 'notes')}, ${pluriel(ch.phrases.length, 'phrase', 'phrases')}`, texte: `C’est du ${nomNote(k.r + 60, false)} ${k.mode}.${dec > 12 ? ` Tu chantais ${dec} cents ${tr.accordage > 0 ? 'au-dessus' : 'en dessous'} du diapason, j’ai recalé.` : ''} Touche une note pour la corriger.`, corps: [outils, nom], actions: [{ t: 'Garder cette chanson', v: 1 }] }); await suite;
    ch.titre = nom.value.trim() || `Ma chanson ${el.chansons.length + 1}`; el.chansons.unshift(ch); garde(el); S.ferme(); app.va('chansons'); toast('Elle est dans tes chansons'); return true;
  } catch (e) { S.ferme(); if (e.name !== 'Sortie') throw e; return false; }
}
