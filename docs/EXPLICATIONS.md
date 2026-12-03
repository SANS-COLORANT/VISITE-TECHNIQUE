# Réglages > Explications

Onglet de Réglages qui présente plus de 1200 fiches animées, rangées en 76 rubriques :
pièces en 3D (vues éclatées), combustion, gaz, fioul, conduits, bois, chaufferie collective, réglage des chaudières,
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
- `explications/moteur3d.js` : petit moteur 3D pur (primitives, éclairage, perspective,
  tri des faces, cadrage, étiquettes des vues éclatées).
- `explications/pieces3d.js` : les modèles de pièces (`PIECES_3D`).
- `ExplicationsPiece3D.js` : symbole `p3d` qui dessine une pièce en polygones SVG.
- `explications/liens3d.js` : quelles fiches animées renvoient à quelle pièce en 3D.
- Tests : `node --test tests/explications.test.mjs tests/explicationsCatalogue.test.mjs tests/explications3d.test.mjs`.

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

### Rubriques reprises en profondeur

Les rubriques les plus utiles sur le terrain ont été reprises : chaufferie collective,
réglage des chaudières, PAC, PAC avancée, eau chaude sanitaire (base et collective),
ventilation (logement et tertiaire), hydraulique (base et avancée). Chaque fiche y a au
moins cinq étapes, une scène d'au moins six éléments et un repère à chaque étape ; les
doublons ont été retirés au profit d'une seule fiche plus complète. Le test « rubriques
reprises denses » (`RUBRIQUES_DENSES`) protège ce niveau : ajouter une rubrique à cette
liste quand elle est reprise à son tour.

## Pièces en 3D

Le symbole `p3d` affiche une pièce réelle en 3D (circulateur, V3V, pot à boues, échangeur
à plaques, vase d'expansion, robinet thermostatique, soupape, moteur asynchrone,
compresseur scroll, brûleur, disconnecteur, vanne quart de tour, purgeur, mitigeur
thermostatique, clapet). La pièce pivote doucement ; le glisser du doigt la fait tourner.

Rendu : chaque matière (`MATIERES` : fonte, acier, inox, laiton, cuivre, caoutchouc…) a sa
brillance, sa part métallique et sa rugosité ; les métaux reflètent un décor ciel et sol
teinté par leur couleur (`ombrer`). Une ombre douce est posée au sol. La vue éclatée
avance en 3,6 s (`DUREE_ECLATEMENT`, `ExplicationsSceneLibre.js`) : les parties mobiles
sortent l'une après l'autre dans l'ordre du modèle (`avancementParties`) et le nom de
chacune apparaît quand elle a fini de sortir.

Lien avec les fiches animées : une fiche listée dans `explications/liens3d.js` affiche
« Voir la pièce en 3D » ; la pièce affiche « Voir l'explication animée », et un bouton
ramène à la fiche d'origine. Le test vérifie que chaque identifiant existe et que les
quinze modèles ont au moins une fiche qui y renvoie.

```js
el: { p: ['p3d', 400, 232, { k: 'circulateur', n: 0, on: 1 }] },
e: [
  ['Assemblé', '…', '…', {}],
  ['En coupe', '…', '…', { p: { cp: 1, c: 'ch' } }],        // enveloppe transparente + flux
  ['Éclaté', '…', '…', { p: { cp: 0, n: 1 } }],              // n glisse de 0 à 1
  ['La roue', '…', '…', { p: { f: 'roue' } }],               // partie mise en avant
]
```

Propriétés : `k` modèle, `n` éclatement (0 à 1), `on` rotation, `c` fluide affiché, `cp`
coupe, `f` partie mise en avant (identifiant de partie du modèle), `yaw` orientation de
départ en degrés.

Ajouter un modèle : dans `pieces3d.js`, décrire chaque partie avec les primitives
(`cyl`, `tube`, `boite`, `sphere`, `balayage`, `helice`, `pales`), une matière
(`MATIERES`), un décalage d'éclatement et, si besoin, `env: true` (enveloppe rendue
transparente en coupe), `tourne` ou `orbite`. Le test `explications3d` vérifie le rendu,
le cadrage et l'absence de chevauchement des étiquettes.

## Usage

- Niveau « Technicien » : causes, valeurs usuelles, méthode.
- Niveau « Client » : texte court et rassurant.
- « Montrer au client » ouvre le mode présentation : niveau Client imposé, texte agrandi.
