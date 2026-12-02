# Réglages > Explications

Onglet de Réglages qui présente plus de 1200 fiches animées, rangées en 75 rubriques :
combustion, gaz, fioul, conduits, bois, chaufferie collective, réglage des chaudières,
hydraulique, hydraulique avancée, émetteurs, chauffage par air, pompes, vannes, régulation,
automatismes, domotique, capteurs, ECS, eau chaude collective, qualité d’eau, eau potable,
plomberie, assainissement, électricité, installation électrique, électrotechnique,
électronique, éclairage, moteurs, chauffage électrique, recharge des véhicules, froid,
froid commercial, PAC, PAC avancée, pannes froid et PAC, climatisation résidentielle,
climatisation tertiaire, ventilation, ventilation tertiaire, aéraulique, qualité de l’air,
acoustique, cuisine professionnelle, géothermie, solaire thermique, photovoltaïque,
pose et suivi du solaire, cogénération et stockage, réseaux de chaleur, vapeur, piscine,
fluides, physique, thermodynamique, matériaux et corrosion, bâtiment, enveloppe et isolation,
bioclimatique, mesures, calculs et unités, lecture de schémas, visite technique,
mise en service, entretien, exploitation, dépannage, outillage, chantier, sécurité, incendie,
énergie, environnement, rentabilité et coûts, conseils d’usage.

Chaque fiche se lit en deux niveaux (« Technicien » détaillé, « Client » simple et
rassurant), avec un lecteur pas à pas (lecture, pause, précédent, suivant) et un mode
« Montrer au client ». Une recherche instantanée (accents ignorés, abréviations du métier
comprises : V3V, PAC, ECS, tri, mono, COP…) couvre tout le catalogue.

## Fichiers

- `explications/moteur.js` : moteur pur (testable sous Node). Liste des symboles et des
  liens, propriétés autorisées, normalisation des fiches compactes, état cumulatif
  (`etatLibre`), durées par niveau, placement des étiquettes, courbes, index et
  recherche, contrôle de cohérence (`validerRubriques`), empreinte de scène.
- `explications/catalogue.js` : liste des rubriques (`SOURCES`), rubriques normalisées
  et index de recherche calculés une seule fois.
- `explications/rubriques/*.js` : le contenu, une rubrique par fichier.
- `ExplicationsPrimitives.js` : dessin de chaque symbole et de chaque lien
  (`react-native-svg`).
- `ExplicationsSceneLibre.js` : scène animée (requestAnimationFrame, environ 30 images/s)
  et vignettes statiques.
- `explications.js`, `explicationsGeometrie.js`, `ExplicationsScene.js` : les huit fiches
  « réseau » d'origine (boues, désembouage, pot à boues, rinçage, etc.), rangées dans
  leurs rubriques par le catalogue.
- `ExplicationsPanel.js` : accueil par rubriques, recherche, liste, lecteur plein écran.
  Chargé seulement à l'ouverture de l'onglet.
- Tests : `node --test tests/explications.test.mjs tests/explicationsCatalogue.test.mjs`.

Aucune dépendance native n'est ajoutée. Le contenu est du texte compact : quelques
centaines de kilo-octets pour tout le catalogue.

## Ajouter une rubrique

1. Créer `explications/rubriques/<id>.js` :

   ```js
   export default {
     id: 'monId', titre: 'Titre', icone: 'tools', resume: 'Une ligne.',
     fiches: [ /* fiches */ ],
   };
   ```

   `icone` est un nom accepté par `CvcIcon` (`MetraCvcIcons.js`).
2. L'importer dans `explications/catalogue.js` et l'ajouter à `SOURCES`.
3. Lancer les tests.

## Écrire une fiche

```js
{
  id: 'v2v-principe', t: 'La vanne deux voies', m: 'mots clés pour la recherche',
  el: {
    e: ['tu', [80, 230, 365, 230], { c: 'ch', v: 1 }],   // lien : type, points, propriétés
    v: ['v2', 400, 230, { n: 1 }],                       // symbole : type, x, y, propriétés
  },
  e: [
    ['Titre de l’étape', 'Texte Technicien.', 'Texte Client (230 caractères au plus).',
      { v: { n: 0.3 }, $r: [['v', 'Repère court']] }],
    // trois étapes au moins
  ],
}
```

- Repère 800 × 460. Les symboles sont placés par leur centre.
- Une étape ne donne que ce qui change ; l'état est cumulatif. Les repères (`$r`, 40
  caractères au plus, cible = identifiant ou `[x, y]`) ne sont pas hérités.
- Liens : `tu` tuyau, `fl` fluide frigorigène, `fi` fil électrique, `ga` gaine d'air,
  `fu` fumées, `tr` trait. Couleurs et symboles possibles : `COULEURS_LIENS` et
  `TYPES_SYMBOLES` dans `moteur.js`.
- Le test refuse un type, une couleur ou une propriété inconnus, un point hors cadre, un
  repère sur un élément absent, deux textes identiques, un texte client trop long et
  deux fiches qui partagent le même décor (empreinte de scène).

## Usage

- Niveau « Technicien » : causes, valeurs usuelles, méthode.
- Niveau « Client » : texte court et rassurant.
- « Montrer au client » ouvre le mode présentation : niveau Client imposé, texte agrandi.
