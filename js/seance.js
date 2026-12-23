/* La séance : échauffement, phrase sur mesure, enquête, remède, retour, chanson, chœur. Elle s'adapte à chaque prise. */
import { h, ico, pluriel, pc } from './ui.js';
import { Scene } from './scene.js';
import { libre } from './accueil.js';
import { son } from './son.js';
import { contour } from './dsp/hauteur.js';
import { marques, mediane, hnr, jitter } from './dsp/voix.js';
import { compose, exerciceRemede, REMEDES } from './cerveau/compose.js';
import { CAUSES, ESSAIS, Enquete, symptome, tete, ecartNote } from './cerveau/causes.js';
import { retiens, noteCause, noteRemede, choisitRemede, forme, priorite, nomNote } from './cerveau/eleve.js';
import { CHANSONS, phrase } from './cerveau/chansons.js';
import { meilleurTon } from './cerveau/harmonie.js';
import { garde, range } from './coffre.js';
import { decrit, bravo, Ou, note100, POURQUOI_ESSAI } from './mots.js';
import { anneaux } from './bilan.js';
import { juste, contourJuste, choeur } from './choeur.js';
import { eleveVirtuel, ELEVES } from './cerveau/virtuel.js';
import { dit } from './son.js';

/* Rejoue une prise (la vraie ou la juste) en la dessinant. */
export async function rejoue(S, p, quoi) {
  son.tais(); await S.pause(60); const N = p.prise.notes.filter((n) => !n.manque), a = Math.max(0, N[0].a - 0.12), b = N[N.length - 1].b + 0.25, x = quoi === 'juste' ? juste(p) : p.pcm, ct = quoi === 'juste' ? contourJuste(p) : p.prise.ct;
  S.port.relit({ ...p.prise, ct }, { couleur: quoi === 'juste' ? null : null }); const L = son.joue(x.subarray(Math.round(a * p.sr), Math.round(b * p.sr)), { sr: p.sr, gain: 1.25, salle: 0.12 });
  const pas = ct.pas, dec = Math.round(a / pas); S.borne(p.ph); await S.att(S.suit(L, p.ph, { contour: { pas, midi: ct.midi.subarray(dec), rms: ct.rms.subarray(dec) } })); S.port.tete = null;
}
export const deuxVoix = (S, p) => [{ t: 'Ta voix', icone: 'joue', f: () => rejoue(S, p, 'brut').catch(() => {}) }, { t: 'Ta voix, juste', icone: 'joue', f: () => rejoue(S, p, 'juste').catch(() => {}) }];

/* Les pistes : les trois plus probables, une icône et une barre chacune. Elles se reclassent après chaque essai. */
const jeton = (n) => h('span.jeton', ico(n));
function classe(el, p) { const o = tete(p); for (const d of el.children) { const k = d.dataset.k, r = o.indexOf(k); d.style.order = r; d.hidden = r > 2; d.classList.toggle('premiere', r === 0); d.querySelector('i > b').style.width = Math.max(3, p[k] * 100) + '%'; d.querySelector(':scope > b').textContent = pc(p[k]); } }
function pistes(p) { const el = h('ul.pistes', Object.keys(CAUSES).map((k) => h('li.piste', { 'data-k': k }, jeton(k), h('span', CAUSES[k].titre), h('b'), h('i', h('b'))))); classe(el, p); return el; }
const preuves = (E) => h('ul.preuves', E.histoire.slice(1).map((x) => h('li', ico('coche'), ESSAIS[x.essai].effet[x.mot])));
const carteEssai = (e, texte) => h('div.essai', jeton('essai-' + e), h('h3', ESSAIS[e].titre), h('p', texte));

/* L'enquête, montrée à l'écran. Rend {cause, p, E}. */
export async function enquete(S, p0, sy) {
  const el = S.app.el, E = new Enquete(p0.prise, sy, el, p0.ph), r = sy.r; S.humeur('enquete'); S.port.montre(p0.ph, { focus: sy.note }); S.port.relit(p0.prise); S.port.etiquette(sy.note, decrit(sy).bulle);
  let n = 0;
  while (!E.fini) {
    const e = E.prochain(); if (!e) break; const o = tete(E.p); S.humeur('enquete');
    await S.panneau({ titre: n ? `Pas encore sûre` : `Pourquoi ${r.s && r.s !== '-' ? `« ${r.s} »` : `ce ${nomNote(r.but, false)}`} ?`, voix: n ? null : 'enquete', corps: [pistes(E.p), carteEssai(e, POURQUOI_ESSAI(CAUSES[o[0]].nom, CAUSES[o[1]].nom))], actions: [{ t: n ? 'Faire cet essai' : 'Faire un essai', v: 1 }] });
    const ph = E.phrase(e); S.humeur('calme'); S.port.montre(ph, { focus: ph.focus }); await S.panneau({ titre: ESSAIS[e].titre, texte: ESSAIS[e].consigne, voix: 'essai-' + e }); await S.pause(e === 'moi' ? 2600 : 2900);
    const q = await S.prend(ph, { focus: ph.focus, avant: e === 'moi' ? async () => { S.dis('C’est toi, juste'); S.port.montre(p0.ph, { focus: sy.note }); await rejoue(S, p0, 'juste'); await S.pause(200); S.port.montre(ph, { focus: ph.focus }); S.dis(''); } : null });
    retiens(el, q.prise); const h2 = E.repond(e, q.prise, ph); n++; S.port.etiquette(ph.focus, ESSAIS[e].effet[h2.mot]); S.humeur(h2.mot === 'mieux' ? 'ravie' : 'enquete');
    const v = pistes(E.histoire[E.histoire.length - 2].p); S.panneau({ titre: ESSAIS[e].effet[h2.mot], corps: v }); await S.pause(650); // les barres glissent vers leur nouvelle valeur
    classe(v, E.p); await S.pause(1700);
  }
  const c = E.tete, sur = E.certitude; noteCause(el, E.p, sur > 0.6 ? c : null); S.humeur('ravie');
  const seconde = tete(E.p)[1];
  await S.panneau({ titre: sur > 0.6 ? `C’est ${CAUSES[c].nom}` : `Sans doute ${CAUSES[c].nom}`, texte: CAUSES[c].phrase, voix: 'cause-' + c, corps: [preuves(E), h('p.petit', sur > 0.6 ? `Certitude : ${pc(sur)}, après ${pluriel(E.faits.length, 'essai', 'essais')}.` : `J’hésite encore avec ${CAUSES[seconde].nom}. On commence par le plus probable.`)], actions: [{ t: 'Débloquer cette note', v: 1 }] });
  return { cause: c, p: sur, E };
}

const SONS = { vvv: 'v', levres: 'br', gou: 'gou', fredon: 'm' };
export async function soigne(S, p0, sy, cause) {
  const el = S.app.el, R = choisitRemede(el, REMEDES[cause]), x = exerciceRemede(R, p0.ph, sy.note, el); S.humeur('calme'); S.port.montre({ notes: x.notes, son: SONS[R.id] });
  await S.panneau({ titre: R.titre, voix: 'remede', corps: h('ol.gestes', R.geste.map((g) => h('li', h('span', g)))), actions: [{ t: 'Essayer', v: 1 }] });
  const ph0 = { notes: x.notes, doux: x.doux, attente: x.attente, son: SONS[R.id] }; let ph = ph0; if (son.virtuel) son.virtuel.apprend(0.45);
  const tours = 2; for (let i = 0; i < tours; i++) {
    const q = await S.prend(ph, { modele: i === 0 || x.moi, avant: x.moi ? async () => { S.dis('C’est toi, juste'); S.port.montre(p0.ph, { focus: sy.note }); await rejoue(S, p0, 'juste'); S.port.montre(ph); S.dis(''); await S.pause(150); } : null });
    retiens(el, q.prise); const s = symptome(q.prise, { seuil: 45 }); S.humeur(s ? 'calme' : 'ravie'); if (s) S.port.etiquette(s.note, decrit(s).bulle); if (son.virtuel) son.virtuel.apprend(0.6);
    await S.panneau({ titre: i === tours - 1 ? 'Garde cette sensation' : s ? 'Encore une fois' : 'Oui, comme ça', texte: i === tours - 1 ? 'On la remet tout de suite dans la phrase du début.' : s ? R.geste[R.geste.length - 1] : 'La même, un demi-ton plus haut.', actions: [{ t: i === tours - 1 ? 'Reprendre la phrase' : 'Continuer', v: 1 }] });
    if (!s && i < tours - 1 && Math.max(...ph.notes.map((n) => n.midi)) + 1 < el.voix.aigu) ph = { ...ph, notes: ph.notes.map((n) => ({ ...n, midi: n.midi + 1 })) };
  }
  return R;
}

export async function retour(S, p0, sy, cause, R) {
  const el = S.app.el; S.port.montre(p0.ph, { focus: sy.note }); await S.panneau({ titre: 'La phrase du début', texte: 'Comme avant, sans y penser.', voix: 'retour' }); await S.pause(3300); const q = await S.prend(p0.ph, { focus: sy.note }); retiens(el, q.prise);
  const a = sy.ecart, b = ecartNote(q.prise.notes[sy.note]), mieux = b < a * 0.72; noteRemede(el, R.id, mieux); el.enquetes.unshift({ t: Date.now(), cause, note: Math.round(sy.r.but), syllabe: sy.r.s && sy.r.s !== '-' ? sy.r.s : null, avant: Math.round(a), apres: Math.round(b), remede: R.id }); if (el.enquetes.length > 40) el.enquetes.pop(); garde(el);
  S.humeur(mieux ? 'ravie' : 'calme'); if (mieux) S.fete();
  const carte = (t, v, p, cl) => h('button' + (cl || ''), { type: 'button', onclick: () => rejoue(S, p, 'brut').catch(() => {}) }, h('small', ico('joue'), t), h('b', note100(v)), h('small', 'sur 100'));
  await S.panneau({ titre: mieux ? (b < 30 ? 'Débloquée' : 'Nettement mieux') : b < a ? 'Ça commence à bouger' : 'Elle résiste encore', texte: mieux ? `${Ou(sy.r)}, avant et après. Touche pour écouter.` : 'Une séance suffit rarement. Je garde cette note dans mon carnet et on y revient.', voix: mieux ? 'mieux' : 'presque', corps: h('div.avant', carte('Avant', a, p0), carte('Maintenant', b, q, mieux ? '.mieux' : '')), actions: [{ t: 'Continuer', v: 1 }] });
  return { q, mieux, a, b };
}

/* L'échauffement : lèvres qui vibrent sur une vague, et la forme du jour. */
export async function reveil(S) {
  const el = S.app.el, v = el.voix, bas = v.confortBas - 2, haut = Math.min(v.aigu - 1, v.confortHaut + 3); let r = null; S.humeur('calme'); S.port.efface(); S.port.vague = { f: (t) => bas + 2 + (haut - bas - 3) * (0.5 - 0.5 * Math.cos((2 * Math.PI * t) / 5)), dur: 10, bas, haut, pts: [] };
  for (let k = 0; k < 2 && !r; k++) { await S.panneau({ titre: 'On réveille la voix', texte: 'Fais vibrer tes lèvres, « brrr », et suis la vague. Si tes lèvres refusent, fredonne sur « mmm ».', voix: 'reveil', actions: [{ t: 'Commencer', v: 1, icone: 'micro' }] }); S.panneau({}); let vp = null; if (son.virtuel) { const N = []; for (let i = 0; i < 40; i++) N.push({ t: i * 0.25, dur: 0.25, midi: S.port.vague.f(i * 0.25 + 0.12), v: 'ou' }); vp = son.virtuel.chante({ notes: N }, 24000); } r = await libre(S, { dur: 10, bas, haut, f: S.port.vague.f, dis: 'Brrr…', finSilence: 2, min: 4, pcmVirtuel: vp }); if (!r) S.humeur('doute'); }
  if (!r) return null; const c = contour(r.pcm, r.sr, { seuilRms: son.seuil * 0.7 }), m = Array.from(c.midi).filter((x) => !Number.isNaN(x)); if (m.length < 100) return null;
  const F = forme(el, { hnr: mediane(Array.from(c.ap).filter((_, i) => !Number.isNaN(c.midi[i])).map(hnr)), jitter: jitter(marques(r.pcm, r.sr, c)), aigu: Math.round(m.sort((a, b) => a - b)[Math.floor(m.length * 0.98)]) }); garde(el); return F;
}
const FORMES = { connaissance: ['Ta voix est réveillée', 'J’apprends à quoi elle ressemble un jour normal.'], bonne: ['Ta voix est en forme', 'Comme d’habitude. On peut travailler.'], grande: ['Grande forme', 'Plus claire que d’habitude. On en profite.'], fatigue: ['Ta voix est fatiguée', 'Je raccourcis la séance, et on laisse les aigus tranquilles.'], repos: ['Ta voix demande du repos', 'Elle est bien plus voilée que d’habitude. On s’arrête là pour aujourd’hui, bois de l’eau.'] };

export async function seance(app, { demo = null } = {}) {
  let el = app.el; const vrai = el; const S = new Scene(app); const T0 = Date.now(), N = 6; let E0 = null, bilan = { prises: 0, e: [] }; const note = (p) => { bilan.prises++; bilan.e.push(p.prise.ecart); };
  try {
    await son.reveille();
    if (demo) { son.virtuel = eleveVirtuel(demo, { haut: 66, graine: 3 + Math.floor(Math.random() * 40) }); app.el = el = structuredClone(vrai); el.voix = { grave: 53, aigu: 74, confortBas: 56, confortHaut: 68, parle: 57 }; el.reglages.guide = 'luette'; el.carte = {}; el.sauts = {}; el.formes = []; }
    S.ouvre();
    if (demo) await S.panneau({ titre: `Voici ${ELEVES[demo].prenom}`, texte: 'Une voix de synthèse, avec un défaut caché que je ne connais pas. Regarde comment je le trouve.', actions: [{ t: 'Commencer', v: 1 }] });
    // 1. Échauffement
    let F = null; if (!demo) { S.progres(0, N); F = await reveil(S); if (F) { S.humeur(F.etat === 'repos' || F.etat === 'fatigue' ? 'doute' : 'ravie'); const [t, d] = FORMES[F.etat]; const a = await S.panneau({ titre: t, texte: d, voix: F.etat === 'fatigue' || F.etat === 'repos' ? 'fatigue' : null, actions: F.etat === 'repos' ? [{ t: 'M’arrêter là', v: 'stop' }, { t: 'Continuer doucement', v: 1, lien: true }] : [{ t: 'Continuer', v: 1 }] }); if (a === 'stop') throw Object.assign(new Error('repos'), { name: 'Sortie' }); } }
    const doux = F && (F.etat === 'fatigue' || F.etat === 'repos'); const elc = doux ? { ...el, voix: { ...el.voix, confortHaut: el.voix.confortHaut - 4 } } : el; // voix fatiguée : on évite l'aigu
    // 2. Des phrases écrites pour cette voix, jusqu'à ce qu'une note coince
    S.progres(1, N); const recents = []; let p = null, sy = null, but = priorite(el), viser = doux ? 0.86 : 0.78; const essais = demo ? 5 : 3;
    for (let i = 0; i < essais; i++) {
      const m = compose(elc, { viser, but: i === 0 ? but : null, recents, voyelles: demo ? ['a'] : undefined }); recents.push(m.cle, m.motif); if (demo) { const mx = Math.max(...m.notes.map((n) => n.midi)); const d = Math.max(0, (demo === 'passage' || demo === 'voyelle' || demo === 'poussee' ? 67 : 64) - mx); m.notes = m.notes.map((n) => ({ ...n, midi: n.midi + d })); if (demo === 'souffle') m.notes[m.notes.length - 1].dur = 2.1; }
      S.humeur('calme'); S.port.montre({ notes: m.notes }); await S.panneau({ titre: i ? 'Une autre, sur mesure' : 'Une phrase écrite pour toi', texte: demo ? 'Je l’invente à partir de ce que j’entends de cette voix.' : `${m.pourquoi} Je te donne ${pc(m.p)} de chances de la réussir.`, actions: [{ t: 'Écouter', v: 1, icone: 'joue' }] });
      const ph = { notes: m.notes }; const q = await S.prend(ph); note(q); retiens(el, q.prise); garde(vrai); sy = symptome(q.prise); p = q;
      if (sy) { S.port.notes[sy.note].classList.add('focus'); S.port.etiquette(sy.note, decrit(sy).bulle); break; }
      S.humeur('ravie'); const B = bravo(q.prise); await S.panneau({ ...{ titre: B.titre, texte: B.detail }, corps: anneaux(q.prise), voix: i < essais - 1 ? 'propre' : null, duo: true, actions: [...deuxVoix(S, q), { t: i < essais - 1 ? 'Plus difficile' : 'Continuer', v: 1 }] }); viser -= 0.13;
    }
    // 3 à 5. L'enquête, le remède, le retour
    let res = null;
    if (sy) {
      S.humeur('enquete'); const D = decrit(sy, p.prise); await S.panneau({ titre: D.titre, texte: D.detail, corps: anneaux(p.prise), voix: 'coince', duo: true, actions: [...deuxVoix(S, p), { t: 'Chercher pourquoi', v: 1 }] }); S.progres(2, N); const Q = await enquete(S, p, sy); E0 = Q; if (demo) { const jusq = Q.cause === demo; S.humeur(jusq ? 'ravie' : 'doute'); await S.panneau({ titre: jusq ? 'Bien vu' : 'Raté', texte: jusq ? `Le défaut caché de ${ELEVES[demo].prenom} était bien ${CAUSES[demo].nom}.` : `Le défaut caché de ${ELEVES[demo].prenom} était ${CAUSES[demo].nom}. Ça m’arrive.`, actions: [{ t: 'Voir la suite', v: 1 }] }); }
      S.progres(3, N); const R = await soigne(S, p, sy, demo || Q.cause); res = await retour(S, p, sy, demo || Q.cause, R); note(res.q); p = res.mieux ? res.q : p;
    }
    if (demo) { son.virtuel = null; app.el = vrai; await S.panneau({ titre: 'À ton tour ?', texte: 'Avec une vraie voix, c’est encore plus intéressant.', actions: [{ t: vrai.accueilli ? 'Commencer ma séance' : 'Faire connaissance', v: 1 }, { t: 'Plus tard', v: 0, lien: true }] }).then((v) => { app.suite = v ? (vrai.accueilli ? 'seance' : 'accueil') : null; }); S.ferme(); return true; }
    // 6. Dans une vraie chanson
    S.progres(4, N); const Z = choisitPhrase(el, sy); S.humeur('calme'); S.port.montre(Z.ph); await S.panneau({ titre: 'Maintenant, en chanson', texte: `« ${Z.ch.titre} », ${Z.dec} pour ta voix.`, voix: 'chanson', actions: [{ t: 'Écouter', v: 1, icone: 'joue' }] });
    let best = null; for (let i = 0; i < 2; i++) { const q = await S.prend(Z.ph, { modele: i === 0 }); note(q); retiens(el, q.prise); if (!best || q.prise.ecart < best.prise.ecart) best = q; const s = symptome(q.prise, { seuil: 48 }), B = s ? decrit(s) : bravo(q.prise); if (s) S.port.etiquette(s.note, B.bulle); S.humeur(s ? 'calme' : 'ravie'); const a = await S.panneau({ titre: B.titre, corps: anneaux(q.prise), duo: true, actions: [...deuxVoix(S, q), { t: 'Continuer', v: 1 }, i === 0 ? { t: 'Encore une fois', v: 'encore', lien: true } : null] }); if (a !== 'encore') break; }
    // Le cadeau
    S.progres(5, N); await cadeau(S, best, 'Cadeau : ton chœur');
    vrai.seances.push({ t: Date.now(), s: Math.round((Date.now() - T0) / 1000), e: Math.round(mediane(bilan.e)), n: bilan.prises, cause: E0?.cause || null }); await range('derniere', best.pcm, best.sr); garde(vrai);
    S.port.efface(); S.haute(true); S.progres(6, N); S.humeur('ravie'); const L = [];
    if (res) L.push(res.mieux ? `Ton ${nomNote(sy.r.but)} est passé de ${note100(res.a)} à ${note100(res.b)} sur 100.` : `Ton ${nomNote(sy.r.but)} résiste. Je le remets au programme.`); if (E0) L.push(`J’ai appris que ${CAUSES[E0.cause].nom} compte beaucoup chez toi.`); L.push(`${pluriel(bilan.prises, 'prise écoutée', 'prises écoutées')} aujourd’hui.`);
    const nx = priorite(el); if (nx) L.push(nx.type === 'saut' ? 'La prochaine fois : les sauts.' : `La prochaine fois : autour du ${nomNote(nx.m)}.`);
    await S.panneau({ titre: 'C’est fini pour aujourd’hui', voix: 'fin', corps: h('ul.gestes.simples', L.map((t) => h('li', h('span', t)))), actions: [{ t: 'Terminer', v: 1 }] }); S.ferme(); return true;
  } catch (e) { son.virtuel = null; app.el = vrai; S.ferme(); garde(vrai); if (e.name !== 'Sortie') { console.error(e); throw e; } return false; }
}
export async function cadeau(S, p, titre, extra = []) {
  S.humeur('calme', [0, -0.5]); S.panneau({ titre, texte: 'Je copie ta voix, je l’accorde, et je répartis les rôles.' }); await S.pause(80); const P = choeur(p); S.amies = [[3, 'abricot'], [-3, 'rose'], [5, 'or'], [-5, 'menthe']].map(([d, t]) => ({ d, L: new S.L.constructor(t) })); dit('choeur'); await S.pause(3600);
  const joue = async () => { son.tais(); await S.pause(80); const q = son.ctx.currentTime + 0.12; const Ls = P.map((x) => son.joue(x.x, { sr: x.sr, gain: x.gain, pan: x.pan, salle: 0.5, quand: q + x.d })); S.choeurJoue = true; S.humeur('ravie'); S.port.montre(p.ph); const ct = contourJuste(p); S.port.relit({ ...p.prise, ct }); await S.att(S.suit(Ls[0], p.ph, { contour: ct })); S.port.tete = null; S.choeurJoue = false; };
  const suite = S.panneau({ titre, texte: 'Toutes ces voix sont la tienne.', actions: [{ t: 'Réécouter', icone: 'joue', calme: true, f: () => joue().catch(() => {}) }, ...extra, { t: 'Continuer', v: 1 }] }); joue().catch(() => {}); const v = await suite; son.tais(); S.amies = []; S.choeurJoue = false; return v;
}
export function choisitPhrase(el, sy) {
  const mois = new Date().getMonth(), noel = mois === 11; let best = null; const vus = el.vues || (el.vues = {});
  for (const ch of [...CHANSONS, ...el.chansons]) { if (ch.saison === 'noel' && !noel) continue; const ton = meilleurTon(el, ch); ch.phrases.forEach((_, i) => { const ph = phrase(ch, i, { ton }), k = ch.id + i, long = ph.notes.length; let s = Math.random() * 1.2 - (vus[k] || 0) * 1.6 - Math.abs(long - 8) * 0.12 + (ch.saison === 'noel' ? 0.8 : 0) + (ch.perso ? 0.6 : 0); if (sy && ph.notes.some((n) => Math.abs(n.midi - sy.r.but) <= 1 && n.dur > 0.4)) s += 2; if (!best || s > best.s) best = { s, ch, i, ph: { ...ph, langue: ch.langue }, ton, k }; }); }
  vus[best.k] = (vus[best.k] || 0) + 1; const d = best.ton; best.dec = !d ? 'dans son ton d’origine' : `${d > 0 ? 'montée' : 'descendue'} de ${pluriel(Math.abs(d), 'demi-ton', 'demi-tons')}`; return best;
}
