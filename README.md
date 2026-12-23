# Luette

Cours de chant pour téléphone. Quand une note coince, Luette cherche **pourquoi**, avec l'élève, puis l'aide à la débloquer.

En ligne : https://elisabhty.github.io/luette/

## Ce qu'elle fait

- **L'enquête** : six causes possibles (souffle, arrivée, image de la note, voyelle, passage, force), une probabilité pour chacune. Elle choisit l'essai qui les départage le mieux (gain d'information attendu), écoute, recalcule (Bayes), s'arrête quand elle sait.
- **Ta voix, juste** : la prise de l'élève, corrigée, avec son timbre (TD-PSOLA). Après la première écoute, c'est aussi sa propre voix qui montre les notes.
- **Des phrases sur mesure** : chaque phrase est choisie parmi environ 260 candidates, pour viser trois chances sur quatre de réussite sur ce qui coince.
- **Les chansons** : transposées pour la voix, travaillées phrase par phrase, puis montées avec piano et chœur. On peut aussi fredonner la sienne.
- **Le miroir** : hauteur, vibrato, voyelle, souffle et projection en direct.
- **La forme du jour** : comparée aux échauffements précédents, la séance s'adapte ou s'arrête.

Tout tourne sur l'appareil : ni serveur, ni compte, ni statistiques.

## Organisation

| Dossier | Rôle |
| --- | --- |
| `js/dsp/` | l'oreille : hauteur, timbre, vibrato, correction, voix de synthèse |
| `js/cerveau/` | les causes et l'enquête, le profil, le compositeur, les chansons, l'harmonie |
| `js/scene.js`, `js/portee.js`, `js/luette.js` | la scène, la phrase à chanter, la mascotte |
| `js/accueil.js`, `js/seance.js`, `js/ecrans/` | les parcours et les pages |
| `js/bilan.js`, `js/pochettes.js`, `js/icones.js` | les notes sur 100, les pochettes des chansons, les icônes |
| `audio/voix/` | la voix parlée de Luette (ElevenLabs, voix « Amelie ») |

## Travailler dessus

```
npm run local     # http://localhost:8080
npm test          # l'oreille, l'enquête, le compositeur, les chansons
npm run version   # avant chaque mise en ligne : refait sw.js
```

`?defaut=souffle` (ou `attaque`, `oreille`, `voyelle`, `passage`, `poussee`) choisit le défaut caché de la démonstration.

## Ce qui est vérifié, et ce qui ne l'est pas

- La hauteur mesurée s'écarte de 1 cent environ de celle de Praat sur de vraies voix chantées.
- L'enquête est testée sur des élèves virtuels dont le défaut est connu. Leurs défauts suivent les mêmes hypothèses que l'enquête : ce n'est pas une preuve sur de vrais élèves.
- Les tables de `js/cerveau/causes.js` viennent de la pédagogie du chant. Un professeur de chant devrait les relire.

Polices : Gabarito et Figtree (SIL OFL, `fonts/OFL.txt`). Icônes : Phosphor (MIT). Chansons : domaine public.
