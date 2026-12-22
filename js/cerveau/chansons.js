/* Chansons du domaine public. Notation : « syllabe:hauteur:durée » (durée en temps), une ligne par phrase chantée. */
const H = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
const hauteur = (s) => { const m = /^([a-g])([#b]?)(\d)$/.exec(s); return 12 * (+m[3] + 1) + H[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0); };
const VOY = [[/eau|au|ô|o(?![iuù])/i, 'o'], [/ou|où/i, 'ou'], [/[éèêë]|ai|ei|er$|ez$|e[lrst]/i, 'é'], [/i|y|u/i, 'i'], [/a|â|à|oi|en|an/i, 'a']];
const voy = (s) => { const x = s.toLowerCase(); if (/oi|an|en|am|a(?![iu])/.test(x)) return 'a'; for (const [r, v] of VOY) if (r.test(x)) return v; return 'é'; };
const chant = (id, titre, origine, bpm, temps, levees, lignes, plus = {}) => ({
  id, titre, origine, bpm, mesure: temps, levees: lignes.map((_, i) => levees[i % levees.length]), ...plus,
  phrases: lignes.map((l) => { let t = 0; const notes = l.trim().split(/\s+/).map((x) => { const [s, h, d] = x.split(':'); const n = { t, dur: +d, midi: hauteur(h), s: s.replace(/_/g, ' '), v: s === '-' ? null : voy(s) }; t += +d; return n; }); notes.forEach((n, i) => { if (!n.v) n.v = notes[i - 1].v; }); return notes; }),
});
export const CHANSONS = [
  chant('jacques', 'Frère Jacques', 'Traditionnel', 96, 4, [0], [
    'Frè:c4:1 re:d4:1 Jac:e4:1 ques:c4:1 Frè:c4:1 re:d4:1 Jac:e4:1 ques:c4:1',
    'Dor:e4:1 mez:f4:1 vous:g4:2 Dor:e4:1 mez:f4:1 vous:g4:2',
    'Son:g4:.5 nez:a4:.5 les:g4:.5 ma:f4:.5 ti:e4:1 nes:c4:1 Son:g4:.5 nez:a4:.5 les:g4:.5 ma:f4:.5 ti:e4:1 nes:c4:1',
    'Ding:c4:1 dang:g3:1 dong:c4:2 Ding:c4:1 dang:g3:1 dong:c4:2']),
  chant('lune', 'Au clair de la lune', 'Traditionnel, XVIIIᵉ siècle', 92, 4, [0], [
    'Au:c4:1 clair:c4:1 de:c4:1 la:d4:1 lu:e4:2 ne:d4:2', 'Mon:c4:1 a:e4:1 mi:d4:1 Pier:d4:1 rot:c4:3',
    'Prê:c4:1 te:c4:1 moi:c4:1 ta:d4:1 plu:e4:2 me:d4:2', 'Pour:c4:1 é:e4:1 crire:d4:1 un:d4:1 mot:c4:3',
    'Ma:d4:1 chan:d4:1 delle:d4:1 est:d4:1 mor:a3:2 te:a3:2', 'Je:d4:1 n’ai:c4:1 plus:b3:1 de:a3:1 feu:g3:3',
    'Ou:c4:1 vre:c4:1 moi:c4:1 ta:d4:1 por:e4:2 te:d4:2', 'Pour:c4:1 l’a:e4:1 mour:d4:1 de:d4:1 Dieu:c4:3']),
  chant('maman', 'Ah ! vous dirai-je, maman', 'Air de 1761', 100, 4, [0], [
    'Ah:c4:1 vous:c4:1 di:g4:1 rai:g4:1 je:a4:1 ma:a4:1 man:g4:2', 'Ce:f4:1 qui:f4:1 cau:e4:1 se:e4:1 mon:d4:1 tour:d4:1 ment:c4:2',
    'Pa:g4:1 pa:g4:1 veut:f4:1 que:f4:1 je:e4:1 rai:e4:1 sonne:d4:2', 'Com:g4:1 me:g4:1 u:f4:1 ne:f4:1 gran:e4:1 de:e4:1 per:d4:1 sonne:d4:1',
    'Moi:c4:1 je:c4:1 dis:g4:1 que:g4:1 les:a4:1 bon:a4:1 bons:g4:2', 'Va:f4:1 lent:f4:1 mieux:e4:1 que:e4:1 la:d4:1 rai:d4:1 son:c4:2']),
  chant('sapin', 'Mon beau sapin', 'Mélodie de 1824', 84, 3, [1, .5, .5, .5, 1, .5], [
    'Mon:c4:1 beau:f4:.75 sa:f4:.25 pin:f4:1 roi:g4:1 des:a4:.75 fo:a4:.25 rêts:a4:1.5', 'Que:a4:.5 j’ai:g4:.5 me:a4:.5 ta:bb4:1 ver:e4:1 du:g4:1 re:f4:1.5',
    'Quand:c5:.5 par:c5:.5 l’hi:a4:.5 ver:d5:1.5 bois:c5:.5 et:c5:.5 gué:bb4:.5 rets:bb4:1.5', 'Sont:bb4:.5 dé:bb4:.5 pouil:g4:.5 lés:c5:1.5 de:bb4:.5 leurs:bb4:.5 at:a4:.5 traits:a4:1.5',
    'Mon:c4:1 beau:f4:.75 sa:f4:.25 pin:f4:1 roi:g4:1 des:a4:.75 fo:a4:.25 rêts:a4:1.5', 'Tu:a4:.5 gar:g4:.5 des:a4:.5 ta:bb4:1 pa:e4:1 ru:g4:1 re:f4:1.5'], { saison: 'noel' }),
  chant('anges', 'Les anges dans nos campagnes', 'Noël traditionnel', 104, 4, [0], [
    'Les:a4:1 an:a4:1 ges:a4:1 dans:c5:1 nos:c5:1.5 cam:bb4:.5 pagnes:a4:2', 'Ont:a4:1 en:g4:1 ton:a4:1 né:c5:1 l’hym:a4:1.5 ne_des:g4:.5 cieux:f4:2',
    'Glo:c5:1.5 -:d5:.5 -:c5:.5 -:bb4:.5 -:a4:.5 -:bb4:1.5 -:c5:.5 -:bb4:.5 -:a4:.5 -:g4:.5 -:a4:1.5 -:bb4:.5 -:a4:.5 -:g4:.5 -:f4:.5 ri:g4:1.5 a:c4:.5 -:c4:1.5',
    'In:f4:1 ex:g4:1 cel:a4:1 sis:bb4:1 De:a4:2 o:g4:2', 'In:f4:1 ex:g4:1 cel:a4:1 sis:bb4:1 De:a4:2 -:g4:2 o:f4:3'], { saison: 'noel' }),
  chant('silent', 'Silent Night', 'Franz Gruber, 1818', 76, 3, [0], [
    'Si:g4:1.5 -:a4:.5 lent:g4:1 night:e4:2.5', 'Ho:g4:1.5 -:a4:.5 ly:g4:1 night:e4:2.5', 'All:d5:2 is:d5:1 calm:b4:2.5', 'All:c5:2 is:c5:1 bright:g4:2.5',
    'Round:a4:2 yon:a4:1 vir:c5:1.5 gin:b4:.5 mo:a4:1 ther:g4:1.5 and:a4:.5 child:g4:1 -:e4:2', 'Ho:a4:2 ly:a4:1 in:c5:1.5 fant:b4:.5 so:a4:1 ten:g4:1.5 der:a4:.5 and:g4:1 mild:e4:2',
    'Sleep:d5:2 in:d5:1 hea:f5:1.5 ven:d5:.5 ly:b4:1 peace:c5:3 -:e5:2', 'Sleep:c5:1.5 -:g4:.5 in:e4:1 hea:g4:1.5 ven:f4:.5 ly:d4:1 peace:c4:3'], { saison: 'noel', langue: 'en' }),
  chant('joie', 'Ode à la joie', 'Beethoven, 1824', 108, 4, [0], [
    'la:e4:1 la:e4:1 la:f4:1 la:g4:1 la:g4:1 la:f4:1 la:e4:1 la:d4:1', 'la:c4:1 la:c4:1 la:d4:1 la:e4:1 la:e4:1.5 la:d4:.5 la:d4:2',
    'la:e4:1 la:e4:1 la:f4:1 la:g4:1 la:g4:1 la:f4:1 la:e4:1 la:d4:1', 'la:c4:1 la:c4:1 la:d4:1 la:e4:1 la:d4:1.5 la:c4:.5 la:c4:2']),
  chant('grace', 'Amazing Grace', 'Air de 1835', 80, 3, [1], [
    'A:g3:1 ma:c4:2 zing:e4:.5 -:c4:.5 grace:e4:2 how:d4:1 sweet:c4:2 the:a3:1 sound:g3:2', 'That:g3:1 saved:c4:2 a:e4:.5 -:c4:.5 wretch:e4:2 like:d4:1 me:g4:3',
    'I:e4:1 once:g4:1.5 was:e4:.5 -:g4:.5 -:e4:.5 lost:c4:2 but:g3:1 now:a3:1.5 am:c4:.5 -:c4:.5 -:a3:.5 found:g3:2', 'Was:g3:1 blind:c4:2 but:e4:.5 -:c4:.5 now:e4:2 I:d4:1 see:c4:3'], { langue: 'en' }),
  chant('green', 'Greensleeves', 'Angleterre, XVIᵉ siècle', 112, 6, [1, 0], [
    'A:a4:1 las:c5:2 my:d5:1 love:e5:1.5 you:f5:.5 do:e5:1 me:d5:2 wrong:b4:1', 'To:g4:1.5 cast:a4:.5 me:b4:1 off:c5:2 dis:a4:1 cour:a4:1.5 teous:g#4:.5 -:a4:1 ly:b4:2 -:g#4:1 -:e4:2',
    'And:a4:1 I:c5:2 have:d5:1 loved:e5:1.5 you:f5:.5 so:e5:1 long:d5:2 oh:b4:1', 'De:g4:1.5 light:a4:.5 ing:b4:1 in:c5:1.5 your:b4:.5 com:a4:1 pa:g#4:1.5 -:f#4:.5 ny:g#4:1 -:a4:3'], { langue: 'en' }),
];
/* Une phrase de chanson en secondes, transposée. */
export function phrase(ch, i, { ton = 0, tempo = 1 } = {}) {
  const b = 60 / (ch.bpm * tempo); return { levee: (ch.levees?.[i] || 0) * b, notes: ch.phrases[i].map((n) => ({ ...n, t: n.t * b, dur: n.dur * b, midi: n.midi + ton })), beat: b };
}
export const ambitus = (ch) => { const m = ch.phrases.flat().map((n) => n.midi); return [Math.min(...m), Math.max(...m)]; };
