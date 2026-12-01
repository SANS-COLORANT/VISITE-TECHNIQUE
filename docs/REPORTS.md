# METRA — Rapports et exports

## Formats

METRA peut produire selon la trame :
- Excel ;
- PDF ;
- Word.

## Principe d’isolation

Un rapport utilise uniquement les données de la visite sélectionnée et de sa trame.

Aucune remarque ICPE ne doit apparaître dans un rapport VMC ou Pré-allumage, et inversement.

Les équipements affichés doivent être ceux applicables à la trame concernée.

## Pré-allumage

Le rendu PDF/Word cible suit le compte-rendu de référence Energie & Service :
- page de garde ;
- intervenants ;
- plan du site et informations bâtiments ;
- relevés compteurs ;
- régulation et températures ;
- essais chaufferie ;
- essais sous-stations ;
- observations, réserves et conclusion.

Le plan du site est une donnée patrimoniale sélectionnable dans l’application et réutilisable d’une visite à l’autre.

## Contrôles qualité

Avant validation d’un changement de rapport, vérifier :
- présence des images ;
- proportions et résolution ;
- pagination ;
- tableaux non coupés de manière incohérente ;
- longues remarques ;
- caractères accentués ;
- en-têtes et pieds de page ;
- cohérence des cellules vides ;
- séparation stricte des trames ;
- cohérence entre données écran et données exportées.

## PDF mis en forme (toutes trames)

Format proposé à la génération à côté du « PDF classique » (inchangé, toujours sélectionné par défaut) et du Word. Modes un document, un PDF par site et un PDF par local.

- Code : `reportPremium/` — `premiumTemplate.js` (gabarit HTML pur), `premiumPdf.js` (assemblage pdf-lib), `premiumPipeline.js` (enchaînement), `premiumExporter.js` (expo-print, stockage METRA).
- Générique : le gabarit parcourt `sections → groupes → lignes` produits par `chargerDonneesVisiteRapport`. Aucune règle propre à une trame ; une nouvelle trame est prise en charge sans modification.
- Aucune IA, aucun réseau. Aucun texte technique n'est rédigé : seule la casse des titres saisis en capitales est corrigée et les dates ISO isolées sont affichées au format JJ/MM/AAAA.
- Structure : couverture (photo choisie ou image standard METRA), sommaire avec numéros de page réels et liens cliquables, synthèse (identification, bilan des avis, points N.S cités tels quels, réserves par poste, rubriques masquées), rubriques, réserves, photographies, annexe paysage du listing matériel.
- Masquage : une rubrique dont toutes les lignes sont N.V ou S.O sans commentaire informatif (vide, « / », « … : sans objet pour cette installation ») est retirée du corps et listée dans la synthèse. Une seule valeur, mesure ou autre avis suffit à la conserver avec toutes ses lignes. Option `masquerRubriquesNonVisitees: false` pour tout afficher.
- Pagination : chaque titre du sommaire porte un lien marqueur ; après une première impression, `lireMarqueurs` relève la page réelle, puis le corps est réimprimé avec les bons numéros. Si le moteur d'impression ne conserve pas les liens, la génération s'arrête avec un message explicite plutôt que de livrer un sommaire faux.
- Charte E&S : orange #F07E31, gris #595959, colonnes pêche, spirale du logo en en-tête et devant les sous-titres, pictos métiers et pied de page « Nos réf. / Site / Objet » avec pastille « n sur N ». Police PT Sans (celle du logo, licence OFL, fichiers d’origine non modifiés) et PT Sans Narrow pour le listing matériel, dans `assets/report/premium/`.
- Contrôle : `node reportPremium/premiumTemplate.check.mjs`.
- Composants graphiques (`reportPremium/premiumGraphiques.js`, pictogrammes dans `premiumIcones.js`), choisis automatiquement selon la forme des données, pour toutes les trames :
  - carte d'identité en tuiles pictogrammées pour les rubriques d'informations et les rubriques de relevés sans avis ;
  - schéma de principe des réseaux (production → installation → départs, températures en pastilles colorées) à partir des lignes « Réseau n » ou de la table `reseaux` ; version froid en bleu ;
  - compteurs en grands chiffres avec unité, températures en jauges ;
  - bilan des avis (anneau + barres par rubrique) en synthèse, réserves par poste avec pictogrammes, parc matériel par catégorie en tête d'annexe.
  - Le tableau détaillé reste affiché sous le schéma des réseaux : le graphique ne remplace jamais un texte saisi.
  - Schéma des réseaux enrichi : pompes et vannes du listing matériel placées sur le départ du réseau dont elles reprennent le nom (repère P/V, marque, modèle). Aucun rattachement sans mot commun.
  - Résumé des avis sous chaque bandeau de section, chiffres clés en couverture, réserves regroupées par poste et numérotées R1, R2…, en-tête rappelant la section en cours et onglet numéroté sur la tranche.
