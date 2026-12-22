import { h, ico, toast, pluriel } from './ui.js';
import { charge, garde, reprend } from './coffre.js';
import { Luette, gorge, rideau } from './luette.js';
import { son, parole } from './son.js';
import { accueil } from './accueil.js';
import { seance } from './seance.js';
import { CAUSES } from './cerveau/causes.js';
import { priorite, nomNote, serie } from './cerveau/eleve.js';
import { SAUTS } from './cerveau/compose.js';
import { ecranChansons } from './ecrans/chansons.js';
import { ecranMiroir } from './ecrans/miroir.js';
import { ecranVoix } from './ecrans/voix.js';

const ONGLETS = [['chanter', 'Chanter'], ['chansons', 'Chansons'], ['miroir', 'Miroir'], ['voix', 'Ma voix']];
const app = {
  el: charge(), ech: null, suite: null, page: 'chanter', racine: document.getElementById('app'), dents: null, anime: true,
  async micro() { await son.reveille(); if (!son.pret && !son.virtuel) { await son.micro(); if (this.el.bruit) son.seuil = Math.max(0.0032, Math.min(0.02, this.el.bruit * 2.6)); } return true; },
  sansMicro() { toast('Le micro est fermé. Autorise-le dans les réglages du navigateur.'); },
  va(p) { this.page = p; history.replaceState(null, '', p === 'chanter' ? './' : '#' + p); this.rends(); window.scrollTo(0, 0); },
  rends() { const E = { chanter: ecranChanter, chansons: ecranChansons, miroir: ecranMiroir, voix: ecranVoix }; this.racine.replaceChildren(E[this.page](this)); [...this.dents.children].forEach((b) => b.toggleAttribute('aria-current', false) || (b.dataset.p === this.page && b.setAttribute('aria-current', 'page'))); document.title = this.page === 'chanter' ? 'Luette' : `${ONGLETS.find((o) => o[0] === this.page)[1]} | Luette`; },
  fond(v) { this.anime = v; this.racine.inert = !v; this.dents.inert = !v; },
  async lance(f) { try { await son.reveille(); await f(); } catch (e) { if (e?.name === 'NotAllowedError' || e?.name === 'SansMicro' || e?.name === 'NotFoundError') this.sansMicro(); else if (e?.name !== 'Sortie') { console.error(e); toast('Quelque chose a coincé. Tes progrès sont gardés.'); } } finally { son.virtuel = null; if (this.page !== 'miroir') son.coupe(); this.rends(); await this.enchaine(); } },
  async enchaine() { const s = this.suite; this.suite = null; if (s === 'seance') return this.seance(); if (s === 'demo') return this.demo(); if (s === 'accueil') return this.presente(); },
  presente() { return this.lance(() => accueil(this)); },
  seance() { return this.lance(() => seance(this)); },
  demo() { const k = Object.keys(CAUSES), d = new URLSearchParams(location.search).get('defaut'); return this.lance(() => seance(this, { demo: k.includes(d) ? d : k[Math.floor(Math.random() * k.length)] })); },
};

function ecranChanter(a) {
  const el = a.el, cv = h('canvas', { 'aria-hidden': 'true' }), loge = h('div.loge', cv), L = new Luette(); let W, H, c; const fait = el.seances.length && new Date(el.seances[el.seances.length - 1].t).toDateString() === new Date().toDateString();
  const nuit = new Date().getHours() >= 23 || new Date().getHours() < 6; L.humeur = nuit && el.accueilli ? 'dort' : fait ? 'ravie' : 'calme'; loge.addEventListener('pointerdown', (e) => { L.humeur = 'ravie'; L.pousse(1.6); L.vise = [(e.clientX / W - 0.5) * 2, 0]; setTimeout(() => { L.humeur = 'calme'; L.vise = [0, 0]; }, 1400); });
  const taille = () => { const d = Math.min(2.5, devicePixelRatio || 1); W = loge.clientWidth; H = loge.clientHeight; cv.width = W * d; cv.height = H * d; c = cv.getContext('2d'); c.setTransform(d, 0, 0, d, 0, 0); }; const ro = new ResizeObserver(taille); let t0 = performance.now();
  const b = (t) => { if (!cv.isConnected) { ro.disconnect(); return; } const dt = (t - t0) / 1000; t0 = t; if (a.anime && c && window.scrollY < H) { L.avance(dt); gorge(c, W, H, { fond: 0.5 }); const p = rideau(c, W, Math.max(34, H * 0.1), Math.min(96, W * 0.19)); L.dessine(c, p.x, p.y, Math.min(1.45, (H - p.y - 52) / 158), 54); } requestAnimationFrame(b); }; setTimeout(() => { taille(); ro.observe(loge); requestAnimationFrame(b); }, 0);
  const T = titre(el, fait), n = serie(el);
  return h('div.page', { style: { background: 'var(--voile)' } }, loge, h('div.lit', h('div.bloc', h('h1', T.titre), h('p', T.texte), h('button.touche.large', { onclick: () => (el.accueilli ? a.seance() : a.presente()) }, el.accueilli ? (fait ? 'Refaire une séance' : 'Commencer la séance') : 'Faire connaissance'), !el.accueilli ? h('div', { style: { textAlign: 'center', marginTop: '8px' } }, h('button.lien', { onclick: () => a.demo() }, 'Voir une démonstration')) : null)),
    h('div.suite', h('div.bloc', el.accueilli ? [h('h2', 'Au programme'), programme(el), n > 1 ? h('p.sous', { style: { marginTop: '14px' } }, `${pluriel(n, 'jour', 'jours')} de suite. Ta voix aime la régularité, pas les marathons.`) : null] : [h('h2', 'Ce qu’elle fait pour toi'), h('ul.atouts', ATOUTS.map(([t, p]) => h('li.cas', h('h3', t), h('p.sous', { style: { marginTop: '4px' } }, p))))])));
}
const ATOUTS = [['Elle cherche la cause', 'Une note trop basse peut venir du souffle, de la voyelle, de l’arrivée… Elle fait des essais avec toi jusqu’à savoir.'], ['Elle te fait entendre ta voix, juste', 'Ta prise, corrigée, avec ton timbre. C’est le modèle qu’on imite le mieux.'], ['Elle écrit pour toi', 'Chaque phrase est composée pour ta voix du jour, ni trop facile, ni décourageante.'], ['Elle garde le secret', 'Tout se passe sur ton téléphone. Aucun son n’est envoyé.']];
function titre(el, fait) {
  if (!el.accueilli) return { titre: 'Pourquoi cette note coince ?', texte: 'Trop basse, d’accord. Mais à cause de quoi ? Luette cherche avec toi, et t’aide à la débloquer.' };
  const q = el.enquetes[0], p = priorite(el); const mieux = q && q.apres < q.avant * 0.9; if (fait) return { titre: mieux ? `Ton ${nomNote(q.note)} a bougé` : 'Bien travaillé', texte: `${mieux ? `De ${q.avant} à ${q.apres} cents d’écart. ` : ''}Laisse reposer, ta voix apprend aussi en dormant.` };
  if (q && q.apres > 40) return { titre: `Ton ${nomNote(q.note)} me trotte dans la tête`, texte: `La dernière fois, c’était ${CAUSES[q.cause].nom}. On vérifie si ça tient toujours ?` };
  if (p?.type === 'saut') return { titre: `On s’occupe de ta ${SAUTS[Math.abs(p.d)]} ?`, texte: `Quand tu sautes vers le ${p.d > 0 ? 'haut' : 'bas'}, tu tombes un peu à côté. J’ai une idée.`.replace('ta octave', 'ton octave') };
  if (p) return { titre: p.su > 1 && p.e > 35 ? `Ton ${nomNote(p.m)} m’intrigue` : 'On explore un peu ?', texte: p.su > 1 && p.e > 35 ? `Il s’écarte de ${Math.round(p.e)} cents en moyenne. Je voudrais savoir pourquoi.` : `Je connais mal ta voix autour du ${nomNote(p.m)}.` };
  return { titre: 'On chante ?', texte: 'J’ai préparé une séance pour ta voix.' };
}
function programme(el) {
  const p = priorite(el), L = [['Réveiller la voix', '1 min'], [p ? (p.type === 'saut' ? `Une phrase avec ton saut de ${SAUTS[Math.abs(p.d)]}` : `Une phrase écrite autour du ${nomNote(p.m)}`) : 'Une phrase écrite pour toi', '1 min'], ['Trouver ce qui coince, et le débloquer', '4 min'], ['L’emmener dans une chanson', '1 min'], ['Ton chœur, avec ta seule voix', '1 min']];
  return h('ol.programme', L.map(([t, d]) => h('li', h('span', t), h('span.duree', d))));
}

app.dents = h('nav.dents', { 'aria-label': 'Navigation' }, ONGLETS.map(([k, t]) => h('button', { 'data-p': k, onclick: () => app.va(k) }, ico(k === 'chanter' ? 'chanter' : k), h('span', t)))); document.body.append(app.dents);
parole.actif = app.el.reglages.voixCoach; const p0 = location.hash.slice(1); if (ONGLETS.some((o) => o[0] === p0)) app.page = p0; app.rends();
reprend('echantillon').then((e) => { if (e) { app.ech = { pcm: e.pcm, sr: e.sr, t: e.t2, midi: e.midi }; } });
son.addEventListener('coupure', () => son.tais()); document.addEventListener('visibilitychange', () => { if (!document.hidden && son.ctx) son.ctx.resume().catch(() => {}); }); window.addEventListener('pagehide', () => garde(app.el)); window.luette = app;
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('./sw.js').catch(() => {});
