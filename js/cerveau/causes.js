/* L'enquête. Une note fausse a plusieurs causes possibles. Luette garde une probabilité pour chacune, choisit l'essai
   qui les départage le mieux (gain d'information attendu), écoute, recalcule (règle de Bayes), et s'arrête quand elle sait.
   Les tables viennent de la pédagogie du chant ; tests/enquete.test.mjs les vérifie avec des élèves virtuels
   dont on connaît le défaut. */

export const CAUSES = {
  souffle: { nom: 'le souffle', titre: 'Le souffle', phrase: 'L’air s’épuise avant la fin, et la note descend avec lui.' },
  attaque: { nom: 'l’arrivée sur la note', titre: 'L’arrivée', phrase: 'Tu attrapes la note par en dessous, puis tu la rejoins.' },
  oreille: { nom: 'l’image de la note', titre: 'L’image de la note', phrase: 'Ta voix sait faire, mais la note n’est pas encore nette dans ta tête.' },
  voyelle: { nom: 'la voyelle', titre: 'La voyelle', phrase: 'La bouche s’ouvre trop large, et la note s’affaisse.' },
  passage: { nom: 'le passage vers l’aigu', titre: 'Le passage', phrase: 'Tu montes avec la voix du bas, et elle porte trop lourd.' },
  poussee: { nom: 'la force', titre: 'La force', phrase: 'Tu pousses, et la note grimpe trop haut.' },
};
export const IDS = Object.keys(CAUSES);

/* Chaque essai change une seule chose à la même phrase. P = chances de [mieux, pareil, pire] selon la vraie cause. */
export const ESSAIS = {
  tenir: { titre: 'Tiens la note', consigne: 'Juste la note qui coince. Tiens-la quatre secondes.', effet: { mieux: 'Tenue, elle se pose', pareil: 'Tenue, pareil', pire: 'Tenue, elle descend' },
    P: { souffle: [.04, .22, .74], attaque: [.72, .24, .04], oreille: [.16, .7, .14], voyelle: [.1, .74, .16], passage: [.1, .66, .24], poussee: [.12, .68, .2] } },
  respire: { titre: 'Respire juste avant', consigne: 'Même phrase. Reprends de l’air juste avant la note.', effet: { mieux: 'Avec de l’air, elle tient', pareil: 'L’air ne change rien', pire: 'Moins bien avec l’air' },
    P: { souffle: [.78, .18, .04], attaque: [.2, .68, .12], oreille: [.12, .74, .14], voyelle: [.12, .74, .14], passage: [.16, .7, .14], poussee: [.14, .72, .14] } },
  ou: { titre: 'Sur « ou »', consigne: 'Même phrase, mais tout sur « ou ».', effet: { mieux: 'Sur « ou », elle est juste', pareil: 'Sur « ou », pareil', pire: 'Sur « ou », moins bien' },
    P: { souffle: [.14, .72, .14], attaque: [.16, .7, .14], oreille: [.12, .74, .14], voyelle: [.82, .15, .03], passage: [.3, .58, .12], poussee: [.18, .68, .14] } },
  bas: { titre: 'Plus bas', consigne: 'La même, quatre demi-tons plus bas.', effet: { mieux: 'Plus bas, c’est juste', pareil: 'Plus bas, pareil', pire: 'Plus bas, moins bien' },
    P: { souffle: [.2, .68, .12], attaque: [.18, .68, .14], oreille: [.2, .64, .16], voyelle: [.5, .42, .08], passage: [.88, .1, .02], poussee: [.42, .5, .08] } },
  doux: { titre: 'À mi-voix', consigne: 'La même, deux fois moins fort.', effet: { mieux: 'Doucement, elle se cale', pareil: 'Doucement, pareil', pire: 'Doucement, moins bien' },
    P: { souffle: [.2, .56, .24], attaque: [.12, .7, .18], oreille: [.12, .72, .16], voyelle: [.18, .68, .14], passage: [.42, .44, .14], poussee: [.84, .13, .03] } },
  moi: { titre: 'Avec ta propre voix', consigne: 'Écoute-toi la chanter juste. Puis refais-la.', effet: { mieux: 'Après ce modèle, c’est juste', pareil: 'Ce modèle ne change rien', pire: 'Moins bien après' },
    P: { souffle: [.12, .74, .14], attaque: [.3, .6, .1], oreille: [.8, .17, .03], voyelle: [.14, .72, .14], passage: [.12, .74, .14], poussee: [.16, .7, .14] } },
};

const sig = (x) => 1 / (1 + Math.exp(-x));
const norme = (p) => { const s = IDS.reduce((a, k) => a + p[k], 0); const q = {}; for (const k of IDS) q[k] = p[k] / s; return q; };
export const entropie = (p) => -IDS.reduce((s, k) => s + (p[k] > 0 ? p[k] * Math.log2(p[k]) : 0), 0);
export const tete = (p) => IDS.slice().sort((a, b) => p[b] - p[a]);

/* L'écart d'une note, tout compris : arrivée, tenue, fin (en centièmes de demi-ton). */
export const ecartNote = (r) => (r.manque ? 180 : r.abs);

/* Ce qui coince le plus dans une prise : la note, et comment. Rend null si la prise est propre. */
export function symptome(prise, { seuil = 38 } = {}) {
  let best = null;
  prise.notes.forEach((r, i) => {
    if (r.dur < 0.22) return;
    const e = ecartNote(r) * (0.75 + 0.25 * Math.min(1.5, r.dur)) * (r.manque ? 0.5 : 1);
    if (!best || e > best.e) best = { i, e, r };
  });
  if (!best || best.r.manque || best.r.abs < seuil) return null;
  const r = best.r; let type = 'flou';
  if (r.chute < -28 && r.chute < -Math.abs(r.err) * 0.5) type = 'chute';
  else if (r.debut < -45 && (Math.abs(r.err) < 35 || r.debut < -Math.abs(r.err))) type = 'arrivee';
  else if (r.err <= -22) type = 'bas';
  else if (r.err >= 22) type = 'haut';
  else if (r.tremble > 16) type = 'tremble';
  else if (r.debut < -30) type = 'arrivee';
  return { note: best.i, type, ecart: r.abs, r };
}

/* Première idée, à partir de la prise seule et de l'histoire de l'élève. */
export function premiereIdee(prise, sy, eleve) {
  const r = sy.r, L = {}; for (const k of IDS) L[k] = Math.log((eleve?.causes?.[k] ?? 1) + 0.6);
  const add = (k, v) => { L[k] += v; };
  // une note qui s'affaisse, avec le volume
  const ch = Math.max(0, -r.chute - 10) / 30; add('souffle', Math.min(2.6, ch * 1.5)); if (r.chute > -8 && r.dur > 0.8) add('souffle', -1.2);
  add('souffle', Math.max(-0.6, Math.min(1.1, -r.pdb / 9)));
  // arrivée par en dessous
  const sc = Math.max(0, -r.debut - 18) / 40; add('attaque', Math.min(2.8, sc * 1.5)); if (r.debut > -12) add('attaque', -1.4);
  if (Math.abs(r.err) > 40) add('attaque', -0.9);
  // écart stable, dès le début : l'image, la voyelle ou le passage
  if (Math.abs(r.err) > 25 && r.chute > -20) { add('oreille', 0.7); if (r.err < 0) { add('voyelle', 0.4); add('passage', 0.4); } }
  const autres = prise.notes.filter((x, i) => i !== sy.note && !x.manque);
  const gen = autres.length ? autres.reduce((s, x) => s + Math.abs(x.err), 0) / autres.length : 0;
  add('oreille', Math.min(1.2, gen / 35 - 0.35));
  if (Math.sign(r.err) !== 0 && autres.some((x) => Math.sign(x.err) === -Math.sign(r.err) && Math.abs(x.err) > 25)) add('oreille', 0.6);
  // note haute pour cette voix
  const v = eleve?.voix, haut = v?.confortHaut ?? 69, h = (r.but - haut) / 3; add('passage', Math.max(-1.3, Math.min(1.5, h * 1.1 + 0.4))); add('voyelle', Math.max(-0.5, Math.min(0.6, h * 0.4)));
  if (r.tremble > 14) add('passage', 0.5);
  add('voyelle', ['a', 'é', 'o'].includes(r.v || 'a') ? 0.25 : -1.6);
  // trop haut et fort
  if (r.err > 20) { add('poussee', 1.3); add('voyelle', -1.5); add('passage', -0.8); add('souffle', -1.4); } else if (r.err < -15) add('poussee', -1.6);
  if (autres.length) { const m = autres.reduce((s, x) => s + x.niveau, 0) / autres.length; add('poussee', Math.max(-0.5, Math.min(1.1, (r.niveau - m - 2) / 4))); }
  const mx = Math.max(...IDS.map((k) => L[k])), p = {}; for (const k of IDS) p[k] = Math.exp(L[k] - mx) + 0.012;
  return norme(p);
}

/* Résultat d'un essai : chances que ce soit mieux, pareil ou pire, sans trancher trop net. */
export function lecture(avant, apres) {
  const g = Math.log((avant + 10) / (apres + 10));
  const m = sig((g - 0.4) / 0.09), p = sig((-g - 0.3) / 0.09);
  return { g, o: [m, Math.max(0, 1 - m - p), p], mot: m > 0.5 ? 'mieux' : p > 0.5 ? 'pire' : 'pareil' };
}
export function recalcule(p, essai, o) {
  const q = {}; for (const k of IDS) { const T = ESSAIS[essai].P[k]; q[k] = p[k] * (o[0] * T[0] + o[1] * T[1] + o[2] * T[2]); }
  return norme(q);
}
/* Gain d'information attendu de chaque essai encore possible. */
export function gains(p, faits = [], { sansAigu = false } = {}) {
  const H = entropie(p);
  return Object.keys(ESSAIS).filter((e) => !faits.includes(e)).map((e) => {
    let h = 0;
    for (let i = 0; i < 3; i++) { const po = IDS.reduce((s, k) => s + p[k] * ESSAIS[e].P[k][i], 0); if (po > 0) h += po * entropie(recalcule(p, e, [0, 1, 2].map((j) => +(j === i)))); }
    return { e, g: H - h };
  }).sort((a, b) => b.g - a.g);
}

export class Enquete {
  constructor(prise, sy, eleve, cible) {
    this.cible = cible; this.sy = sy; this.avant = sy.ecart; this.p = premiereIdee(prise, sy, eleve);
    this.histoire = [{ p: { ...this.p } }]; this.faits = [];
    this.exclus = [];
    if ((cible.notes[sy.note].v || 'a') === 'ou') this.exclus.push('ou');
    if (sy.note === 0) this.exclus.push('respire');
    const bas = eleve?.voix?.grave; if (bas && Math.min(...cible.notes.map((n) => n.midi)) - 4 < bas + 1) this.exclus.push('bas');
  }
  get tete() { return tete(this.p)[0]; }
  get certitude() { return this.p[this.tete]; }
  get fini() { return this.faits.length >= 3 || (this.faits.length >= 1 && this.certitude > 0.74) || this.faits.length + this.exclus.length >= Object.keys(ESSAIS).length; }
  prochain() { return gains(this.p, [...this.faits, ...this.exclus])[0]?.e || null; }
  /* La phrase modifiée par l'essai. */
  phrase(essai) { return modifie(this.cible, this.sy.note, essai); }
  repond(essai, priseEssai, phrase) {
    const i = phrase.focus, r = priseEssai.vide ? { manque: true } : priseEssai.notes[i];
    const apres = ecartNote(r);
    // tenir : ce qui compte, c'est ce que devient la note dans la durée
    let l = lecture(this.avant, apres);
    if (essai === 'tenir' && !r.manque) { const ch = -Math.min(0, r.chute); if (ch > 30 && ch > Math.abs(r.err) * 0.4) l = lecture(this.avant, this.avant + ch * 2); }
    this.p = recalcule(this.p, essai, l.o); this.faits.push(essai);
    const h = { essai, mot: l.mot, avant: this.avant, apres, p: { ...this.p } }; this.histoire.push(h);
    return h;
  }
}

export function modifie(cible, note, essai) {
  let notes = cible.notes.map((n) => ({ ...n })), focus = note, plus = {};
  if (essai === 'tenir') { const n = notes[note]; notes = [{ ...n, t: 0, dur: 4 }]; focus = 0; }
  if (essai === 'ou') notes = notes.map((n) => ({ ...n, v: 'ou', s: n.s ? 'ou' : n.s }));
  if (essai === 'bas') notes = notes.map((n) => ({ ...n, midi: n.midi - 4 }));
  if (essai === 'doux') plus.doux = true;
  if (essai === 'moi') plus.moi = true;
  if (essai === 'respire') { const g = 0.7; notes = notes.map((n, i) => (i >= note ? { ...n, t: n.t + g } : n)); if (note > 0) notes[note - 1].dur = Math.max(0.18, notes[note - 1].dur * 0.8); plus.air = note; }
  return { ...cible, notes, focus, essai, ...plus };
}
