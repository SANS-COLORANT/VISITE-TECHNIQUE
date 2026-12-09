# Ouverture d’un local sans création implicite de visite

## Problème et cause

Une simple ouverture de local pouvait ajouter une visite dans l’historique de la
tablette, sans confirmation de création ni demande d’import. Le cas concerne un
local Intranet dont la dernière visite est présente dans le cache de préparation
mais pas encore matérialisée dans la table `visites`.

Dans la base de départ de ce correctif, le commit AAB111
`43ba0681dd199f403372df4e23feac81032a9676`, le parcours était :

1. La carte de `SiteLocalsScreen` ouvre `SiteVisitesScreen` avec l’identité du local.
2. Un effet de montage de `SiteVisitesScreen` programme
   `importLatestApiVisitForLocal` après les interactions.
3. L’importeur écrit une visite historique Intranet dans SQLite si elle manque,
   ou peut actualiser une visite historique déjà importée si la référence a changé.
4. La liste est rechargée et affiche cette ligne supplémentaire.

Cette écriture est réelle. La date de la visite distante et la provenance
`sourceType: imported_latest_visit` la distinguent d’une nouvelle visite terrain.
Le service de création d’une visite courante n’est pas appelé par ce clic.

L’ajout de l’effet automatique est visible dans le commit
[`ec47c9931188d779bf5a81ec5efea4e1a427bda7`](https://github.com/SANS-COLORANT/VISITE-TECHNIQUE/commit/ec47c9931188d779bf5a81ec5efea4e1a427bda7).
Le code des deux écrans concernés et de l’importeur est identique dans les
commits AAB109 `4bc4d51`, AAB110 `31f4d0f` et AAB111 `43ba068`.

Un second parcours avait le même effet prématuré : dans l’annuaire,
`openPreparedVisit` importait la dernière visite avant d’ouvrir le choix de mode.
Annuler ce choix n’annulait pas l’import déjà effectué.

## Correction

Deux fichiers de production changent :

- `SiteVisitesScreen.js` : retrait de l’import automatique au montage. L’ouverture,
  le retour et le rafraîchissement de la liste relisent les visites existantes.
- `MetraDirectoryScreen.js` : « Préparer » appelle
  `materializeCachedLocalForSite` pour obtenir l’identité du local, puis ouvre le
  choix de visite. L’identité client/site/local/trame est conservée.

La matérialisation d’un site ou d’une installation peut rester nécessaire pour
la navigation. Elle ne crée aucune ligne dans `visites`.

Les imports annoncés par « Importer le site dans METRA » et par la sélection de
plusieurs sites restent disponibles. La création confirmée dans
`creerVisiteProduction` importe toujours la référence historique avant le
préremplissage. Lors du premier import, cette action explicite peut donc ajouter
une vraie visite historique et une visite courante distinctes ; une seule visite
courante est créée.

Aucune migration, suppression ou modification des visites existantes n’est
introduite par le correctif. Les lignes historiques déjà importées sont
conservées. Les services de préremplissage, de photos, d’export et de synchronisation
ne sont pas modifiés.

## Pourquoi les contrôles précédents ne détectaient pas le défaut

L’ancienne suite `tests/nouvelleVisiteLocal.test.mjs` vérifiait principalement des
fragments de source et le traitement unique de `openNewVisit`. Elle ne montait pas
l’écran de destination, n’exécutait pas son travail différé et n’observait pas les
écritures SQLite. Sa réussite ne prouvait donc pas l’absence d’import au clic sur
un local.

La suite renforcée exécute les gestionnaires JSX et les effets des écrans, avec
les services de navigation/import concernés et une base SQLite migrée. Des
déclencheurs SQLite indépendants enregistrent les insertions, modifications et
suppressions de visites. Les vues Android, une partie du préchauffage de visite
et les services de préremplissage sont simulés dans cette suite : il s’agit d’un
test de parcours et de persistance, pas d’une recette tactile sur tablette physique.

La suite `.github/scripts/test_explicit_local_visit_creation.js` complète cette
couverture avec les vrais services de création, d’import, de préremplissage, de
référence photo et de nettoyage. Elle vérifie les anciennes données, les données
créées explicitement et leur persistance après réouverture de la base.

## Validation

### Reproduction sur le code AAB111

Le harnais peut charger les écrans d’un commit antérieur sans modifier le checkout.
Le commit doit être présent dans le clone utilisé pour cette comparaison.

```bash
METRA_NAVIGATION_SOURCE_REVISION=43ba068 node --test \
  --test-name-pattern='linked Intranet|directory local row' \
  tests/nouvelleVisiteLocal.test.mjs

METRA_NAVIGATION_SOURCE_REVISION=43ba068 node --test \
  --test-name-pattern='already imported historical' \
  tests/nouvelleVisiteLocal.test.mjs
```

Résultat attendu et observé : les deux premiers scénarios échouent sur un vrai
`INSERT INTO visites`, avant confirmation. Le troisième échoue sur de vrais
`UPDATE visites` après actualisation du cache. Les échecs proviennent bien de
l’importeur exécuté, pas d’une recherche textuelle dans les sources.

### Résultats après correction

| Vérification exécutée | Résultat |
| --- | --- |
| Parcours UI/SQLite : locaux METRA, Intranet et distants ; montage, focus et retour ; choix et annulation ; annuaire ; confirmation ; QuickVisit ; témoin positif | 12 / 12 réussis |
| Historique déjà importé puis cache actualisé | Aucun INSERT/UPDATE/DELETE ; visites, remarques, notes et provenances identiques |
| Création explicite avec vrais services de préparation/préremplissage/photo/nettoyage | Réussie ; données précédentes reprises, une visite terrain, import historique distinct |
| Échec de préparation et réouverture SQLite | Anciennes visites et photos conservées ; aucune violation de clé étrangère |
| Audit complet `.github/scripts/metra_full_audit_runner.cjs` | 36 / 36 suites réussies, dont 131 contrats et 297 fichiers contrôlés pour la syntaxe |
| Export Metro/Hermes Android | Réussi |
| Relecture indépendante du correctif et des tests | Aucun défaut bloquant relevé |

Commandes de validation :

```bash
node --test tests/nouvelleVisiteLocal.test.mjs
node .github/scripts/test_explicit_local_visit_creation.js
node .github/scripts/metra_full_audit_runner.cjs
CI=1 npx expo export --platform android --output-dir /tmp/metra-local-open-bundle
git diff --check
```

**Statut QA du correctif source : VALIDÉ.** La matrice native reste distincte.

## Limites de livraison

La réussite d’un export JavaScript n’est pas une compilation Android native et
ne garantit pas l’ensemble des comportements sur tablette. La compilation et la
qualification Android doivent être suivies sur le commit publié de ce correctif.
Le correctif doit être appliqué dans un nouvel AAB ; un appareil utilisant un AAB
antérieur conserve le comportement précédent jusqu’à sa mise à jour.

Au moment de la préparation de ce correctif, l’AAB111 avait une compilation
native réussie et six scénarios de qualification réussis sur huit. Les deux
scénarios de rapport PDF avaient échoué sur un délai de 30 minutes dépassé :
[`48270665163`](https://github.com/SANS-COLORANT/VISITE-TECHNIQUE/actions/runs/48270665163).
Le présent correctif ne change pas les rapports ni leur banc d’essai, et ne
prétend pas résoudre ce blocage séparé.

**Statut de qualification pour diffusion Android : BLOQUÉ tant que la matrice
native du nouveau commit n’a pas réussi.** Le suivi GitHub du nouvel AAB doit
indiquer le résultat réel ; aucun AAB non qualifié ne doit être présenté comme
validé pour la diffusion.
