/* Le compositeur : il écrit des centaines de petites phrases, imagine comment TU les chanterais, et garde celle
   qui t'apprend le plus sans te décourager (environ trois chances sur quatre de réussir). */
import { attendu, attenduSaut, chances, nomNote } from './eleve.js';

const MAJ = [0, 2, 4, 5, 7, 9, 11], MIN = [0, 2, 3, 5, 7, 8, 10], PENTA = [0, 2, 4, 7, 9];
const deg = (g, i) => { const n = g.length, o = Math.floor(i / n); return g[((i % n) + n) % n] + 12 * o; };
const MOTIFS = [
  [0, 1, 2, 1, 0], [0, 2, 4, 2, 0], [4, 3, 2, 1, 0], [0, 1, 2, 3, 4, 3, 2, 1, 0], [0, 4, 0], [0, 2, 0], [0, 3, 0], [0, 0, 0, 0], [0, 2, 1, 3, 2, 4, 0],
  [0, 4, 2, 0], [4, 2, 0], [0, 2, 4, 7, 4, 2, 0], [0, 7, 4, 2, 0], [0, 1, 0, 2, 0], [2, 1, 0], [0, 4, 3, 2, 1, 0], [0, -1, 0, 4], [0, 5, 4, 0],
];
export const SAUTS = { 1: 'demi-ton', 2: 'ton', 3: 'tierce mineure', 4: 'tierce majeure', 5: 'quarte', 6: 'triton', 7: 'quinte', 8: 'sixte mineure', 9: 'sixte majeure', 10: 'septième', 11: 'septième majeure', 12: 'octave' };

const monte = (degres, gamme, ton, pas, tenue, v) => { let t = 0; return degres.map((d, i) => { const dur = i === degres.length - 1 ? tenue : pas; const n = { t, dur, midi: ton + deg(gamme, d), v }; t += dur; return n; }); };

export function compose(el, { alea = Math.random, but = null, viser = 0.76, voyelles = ['a', 'ou', 'é', 'o'], essais = 260, t = Date.now(), recents = [] } = {}) {
  const v = el.voix, L = [];
  const bas = v.confortBas - 1, haut = Math.min(v.aigu - 2, v.confortHaut + 1);
  let plafond = 5; for (const d of [7, 9, 12]) { const ok = [5, 4, 7, 9].filter((x) => x < d && x >= plafond - 1).some((x) => (el.sauts['+' + x]?.n || 0) >= 3 && el.sauts['+' + x].e < 34); if (ok) plafond = d; else break; }
  if (but?.type === 'saut') plafond = Math.max(plafond, Math.abs(but.d));
  for (let k = 0; k < essais; k++) {
    const gamme = alea() < 0.66 ? MAJ : alea() < 0.6 ? MIN : PENTA;
    let d;
    if (alea() < 0.72) d = MOTIFS[Math.floor(alea() * MOTIFS.length)];
    else { d = [0]; const n = 3 + Math.floor(alea() * 4); for (let i = 1; i < n; i++) d.push(Math.max(-2, Math.min(7, d[i - 1] + Math.round((alea() - 0.5) * 6)))); d.push(alea() < 0.6 ? 0 : 2); }
    const pas = [0.36, 0.44, 0.52, 0.62][Math.floor(alea() * 4)], tenue = [1.1, 1.5, 2.1][Math.floor(alea() * 3)];
    const ton = Math.round(bas + alea() * (haut - bas)), voy = voyelles[Math.floor(alea() * voyelles.length)];
    const notes = monte(d, gamme, ton, pas, tenue, voy), mi = Math.min(...notes.map((n) => n.midi)), ma = Math.max(...notes.map((n) => n.midi));
    if (mi < bas || ma > haut) continue;
    // un grand saut s'ouvre quand le plus petit est acquis
    if (notes.some((n, i) => i && Math.abs(n.midi - notes[i - 1].midi) > plafond)) continue;
    // ce que cette phrase travaille
    let gain = 0, tete = { g: 0 };
    notes.forEach((n, i) => {
      const a = attendu(el, n.midi, t), w = Math.min(1.4, n.dur) / 1.1, g = w * (Math.max(0, a.e - 26) + a.doute * 16);
      gain += g; if (g > tete.g) tete = { g, type: el.carte[n.midi]?.n >= 2 ? 'note' : 'neuve', m: n.midi, e: a.e };
      if (i) { const s = n.midi - notes[i - 1].midi; if (Math.abs(s) >= 3) { const q = attenduSaut(el, s), h = Math.max(0, q.e - 12) * 1.15 + q.doute * 5; gain += h; if (h > tete.g) tete = { g: h, type: 'saut', d: s, m: n.midi, e: q.e }; } }
    });
    gain /= Math.sqrt(notes.length);
    const p = chances(el, notes, t);
    let u = gain * p * (1 - p) * 4 - Math.abs(p - viser) * 150;
    if (but?.type === 'note') u += notes.some((n) => n.midi === but.m && n.dur >= 0.5) ? 24 : -14;
    if (but?.type === 'saut') u += notes.some((n, i) => i && n.midi - notes[i - 1].midi === but.d) ? 26 : -14;
    const cle = d.join() + voy; if (recents.includes(cle)) u -= 30; if (recents.includes(d.join())) u -= 14;
    L.push({ u, p, notes, tete, d, ton, voy, cle });
  }
  if (!L.length) { const ton = Math.round((bas + haut) / 2) - 3, notes = monte([0, 1, 2, 1, 0], MAJ, ton, 0.5, 1.4, 'a'); return { notes, p: 0.7, ton, voy: 'a', pourquoi: 'Une phrase au milieu de ta voix.', cle: 'defaut' }; }
  L.sort((a, b) => b.u - a.u);
  const c = L[0];
  return { notes: c.notes, p: c.p, ton: c.ton, voy: c.voy, cle: c.cle, motif: c.d.join(), vus: L.length, pourquoi: pourquoi(c, el), tete: c.tete };
}
function pourquoi(c, el) {
  const t = c.tete;
  if (t.type === 'saut') return `Pour ton saut ${/^o/.test(SAUTS[Math.min(12, Math.abs(t.d))]) ? 'd’' : 'de '}${SAUTS[Math.min(12, Math.abs(t.d))]} vers le ${t.d > 0 ? 'haut' : 'bas'}.`;
  if (t.type === 'neuve') return `Je connais mal ta voix autour du ${nomNote(t.m)}. J’écoute.`;
  return t.e > 45 ? `Pour ton ${nomNote(t.m)}, encore instable.` : `Pour garder ton ${nomNote(t.m)} bien en place.`;
}

/* Un exercice à partir d'un remède : on repasse exactement là où ça coinçait. */
export const REMEDES = {
  souffle: [
    { id: 'vvv', titre: 'Le « vvv » qui dure', geste: ['Pose une main sur tes côtes.', 'Chante la phrase sur « vvv », lèvres presque fermées.', 'Garde les côtes ouvertes jusqu’au bout.'], v: 'ou', fabrique: 'lent' },
    { id: 'reserve', titre: 'Garde de l’air', geste: ['Inspire par le nez, épaules basses.', 'Chante comme si tu gardais la moitié de l’air.', 'La dernière note est la mieux nourrie.'], v: 'a', fabrique: 'montee' },
  ],
  attaque: [
    { id: 'avant', titre: 'Entends-la avant', geste: ['Lèvres fermées, entends la note dans ta tête.', 'Compte deux secondes sans bruit.', 'Ouvre la bouche : la note est déjà là.'], v: 'a', fabrique: 'pique', attente: 2 },
    { id: 'dessus', titre: 'Pose-la par le dessus', geste: ['Imagine la note sous tes pieds, pas au plafond.', 'Descends dessus, comme on pose un verre.'], v: 'ou', fabrique: 'dessus' },
  ],
  oreille: [
    { id: 'miroir', titre: 'Ta voix te montre', geste: ['Écoute ta propre voix, juste.', 'Chante aussitôt, sans réfléchir.'], v: 'a', fabrique: 'meme', moi: true },
    { id: 'fredon', titre: 'Bouche fermée', geste: ['Bouche-toi une oreille avec un doigt.', 'Fredonne sur « mmm » et sens où ça vibre.', 'Puis ouvre sans bouger la note.'], v: 'm', fabrique: 'lent' },
  ],
  voyelle: [
    { id: 'ouversa', titre: 'Du « ou » vers le « a »', geste: ['Chante la note sur « ou ».', 'Garde la gorge du « ou » et ouvre juste les lèvres.'], v: 'ou', fabrique: 'ouvre' },
    { id: 'baille', titre: 'Un début de bâillement', geste: ['Commence un bâillement, bouche fermée.', 'Garde cette place au fond.', 'Chante dedans, la mâchoire lourde.'], v: 'o', fabrique: 'meme' },
  ],
  passage: [
    { id: 'gou', titre: 'Petite voix d’en haut', geste: ['Prends une voix légère, presque enfantine.', 'Pars du haut et descends sur « gou ».', 'Ne remonte pas en force.'], v: 'ou', fabrique: 'descente' },
    { id: 'levres', titre: 'Les lèvres qui vibrent', geste: ['Fais vibrer tes lèvres, « brrr ».', 'Monte et redescends sans jamais appuyer.'], v: 'ou', fabrique: 'lent' },
  ],
  poussee: [
    { id: 'mivoix', titre: 'À mi-voix', geste: ['Chante pour quelqu’un qui dort à côté.', 'Garde la même place, avec moins d’air.'], v: 'ou', fabrique: 'meme', doux: true },
    { id: 'soupir', titre: 'Le soupir', geste: ['Soupire du haut vers le bas, sur « a ».', 'La note arrive dans le soupir, sans pousser.'], v: 'a', fabrique: 'descente' },
  ],
};
export function exerciceRemede(r, cible, i, el) {
  const n = cible.notes[i], m = n.midi, v = r.v; let N;
  const bas = el?.voix?.grave ?? 40; const S = (L) => { let t = 0; return L.map(([d, dur, vo]) => { const q = { t, dur, midi: Math.max(bas, m + d), v: vo || v }; t += dur; return q; }); };
  switch (r.fabrique) {
    case 'lent': N = S([[-5, .7], [-2, .7], [0, 2.4]]); break;
    case 'montee': N = S([[-5, .5], [-3, .5], [-1, .5], [0, 3]]); break;
    case 'pique': N = [0, 1, 2].map((k) => ({ t: k * 0.8, dur: 0.42, midi: m, v })).concat([{ t: 2.4, dur: 1.5, midi: m, v }]); break;
    case 'dessus': N = S([[3, .5], [2, .4], [0, 1.6]]); break;
    case 'ouvre': N = S([[0, 1.3, 'ou'], [0, 1.6, 'a']]); break;
    case 'descente': N = S([[4, .5], [2, .5], [0, .5], [-3, .5], [0, 1.6]]); break;
    default: { const a = Math.max(0, i - 2); const p = cible.notes.slice(a, i + 1); const t0 = p[0].t; N = p.map((q) => ({ ...q, t: (q.t - t0) * 1.25, dur: q.dur * 1.25, v: r.v === 'a' ? q.v : r.v, s: undefined })); }
  }
  const h = el?.voix ? el.voix.aigu - 1 : 90; const sur = Math.max(...N.map((x) => x.midi)) - h; if (sur > 0) N = N.map((x) => ({ ...x, midi: x.midi - sur }));
  return { notes: N, doux: r.doux, moi: r.moi, attente: r.attente };
}
