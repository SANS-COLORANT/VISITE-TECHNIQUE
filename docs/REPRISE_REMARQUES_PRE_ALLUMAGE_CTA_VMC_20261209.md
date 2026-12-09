# Reprise des remarques précédentes — Pré-allumage et CTA/VMC

## Besoin et base

Évolution du 9 décembre 2026, construite sur le correctif Intranet
`31f4d0ffd87cdb6e6ced235685c90353bd8a1bb5` (candidat AAB 110), lui-même issu
de la base AAB 109. Les corrections réseaux, matériel et rattachement de visite
de ce commit restent dans la filiation.

Dans les visites Pré-allumage, VMC et CTA/REMAR, le filtre **Précéd.** affichait
les remarques de la dernière visite du même local et de la même trame sans
permettre de les reprendre. Il propose désormais deux actions volontaires :

| Situation | Action et résultat |
| --- | --- |
| Le problème persiste | **Reprendre** crée une remarque courante modifiable, ou ouvre sa reprise déjà présente. |
| Le problème a été traité | **Déjà traitée** demande confirmation, puis crée une **Remarque particulière** à l’état **Terminé**. |
| Une reprise existe déjà | **Ouvrir la reprise** évite un doublon. La confirmation de traitement convertit cette même ligne, en conservant le constat source et le texte courant. |
| Le traitement a déjà été consigné | **Ouvrir la remarque** ouvre la note informative dans **Levées / Remarques générales**. |
| Une identité ou une lignée est incohérente | La ligne concernée indique la raison du blocage ; les autres restent utilisables. |

Exemple de note : « Remarque du 10/01/2026 — CTA Soufflage · Filtre n°1 ·
Filtration traitée. », suivi du constat conservé intégralement. Le technicien
peut préciser le texte et ajouter les photos prises pendant la visite courante.

## Règles de données

- La sélection historique reste limitée à la dernière visite antérieure du même
  site, du même local et de la même définition de trame. Les familles ICPE/SST et
  Réseau de chaleur conservent leur mécanisme de reprise existant.
- La visite, les photos, les contrôles et la conclusion historiques ne sont pas
  modifiés. Une reprise ne copie pas les photos et ne valide aucun contrôle du jour.
- Les équipements, filtres et autres enfants REMAR sont résolus par leurs UUID.
  Les anciens libellés génériques sont enrichis à l’affichage pour distinguer
  deux filtres homonymes sur des CTA différentes, sans renommer la source.
- Une seule copie courante est admise par lignée. Une transaction sérialisée
  assure l’idempotence des doubles appuis et le rollback en cas d’erreur.
- Une note traitée conserve `reference_type='reserve_historique'` et sa racine,
  avec `origine='Reprise historique traitée'`, `poste='Remarque particulière'`,
  `intranet_etat_avancement='Terminé'` et une criticité de zéro. Prix, délais et
  échéance sont neutralisés ; leur état antérieur reste archivé en provenance.
- Le texte source et un éventuel texte courant différent sont conservés sans
  troncature. La provenance de l’action conserve les sources et l’état avant
  conversion, avec une date précise dans `importe_le`.
- Le type, la criticité et le lien historique de la note sont protégés dans la
  fiche. Le texte, la date et les photos de cette visite restent éditables.
- La lignée fermée empêche la réserve ouverte plus ancienne de réapparaître à
  la visite suivante. Une reprise explicite après retrait lève uniquement les
  marqueurs de retrait de cette lignée validée et les archive dans sa provenance.

## Cohérence avec les fonctions existantes

Les autosauvegardes doivent réussir avant reprise, traitement ou fermeture de
la fiche. Un échec conserve la fiche ouverte. Le cache est invalidé après la
persistance ; un changement de visite ou d’onglet ne fait pas ouvrir une fiche
sur le nouvel écran.

Le suivi Patrimoine ne crée pas une nouvelle réserve ouverte pour une note de
traitement. Il lève les suivis antérieurs de la même lignée et du même local avec
un événement traçable, sans changer les constats historiques ni les visites plus
récentes. Une réouverture manuelle ultérieure est respectée, y compris si elle
intervient pendant l’attente du verrou SQLite. Les états `Terminé` et `Annulé`
sont également respectés lors de la première matérialisation d’une remarque
importée, même si Excel ou l’Intranet ont remplacé son champ `origine`.

Une duplication vers un autre site ne peut pas affirmer qu’un traitement y a
été effectué. Elle omet ces notes et donne aux reprises conservées une lignée
autonome dans le local copié.

Excel conserve le poste **Remarque particulière**, y compris en VMC où les
remarques ordinaires utilisent habituellement le libellé de l’équipement. Les
rapports PDF/Word et le payload Intranet conservent la mention explicite de
traitement. Le contrat Intranet existant transporte le texte long intégral dans
ses notes ordonnées, en complément de l’aperçu limité.

## Validation

Les quatre suites suivantes exécutent les fonctions de production et sont
enregistrées dans `run_source_patches.js` :

- `test_previous_remarks_actions.js` : SQLite neuf en version 57 et migration
  46 → 57, identité, doubles appuis, rollback, texte courant, historique intact,
  retrait/reprise, absence de résurrection et réouverture du fichier SQLite.
- `test_previous_remarks_ui.js` : callbacks et JSX réels, confirmation,
  autosauvegarde refusée, double appui, changement de visite/onglet, cache,
  contexte d’équipement et protections de la fiche.
- `test_previous_remarks_exports.js` : vrais XLSX écrits puis relus sur les trois
  trames, contenu PDF standard/Premium et Word, sérialisation Intranet et texte long.
- `test_previous_remarks_patrimoine.js` : suivi des lignées, clients/locaux
  distincts, visites ultérieures, import fermé, accès concurrents et réouverture.

La suite de duplication de site couvre aussi les notes traitées et l’autonomie
des lignées copiées. L’audit transverse utilise :

```bash
node .github/scripts/metra_full_audit_runner.cjs
CI=1 npx expo export --platform android --output-dir /tmp/metra-remarks-bundle
git diff --check
```

L’audit source couvre 36 suites, dont 130 contrats et la syntaxe de 297 fichiers.
Les résultats natifs doivent être consultés sur le run GitHub Actions du commit
publié : un bundle JavaScript réussi ne constitue pas une compilation Android.
Il n’y a aucun changement de schéma SQLite, dépendance ou configuration native.

Avant validation terrain, vérifier sur une tablette une remarque persistante,
une remarque traitée et deux filtres homonymes, puis relire les exports et
rouvrir la visite hors connexion. Les fixtures et tests de contenu ne prouvent
pas le rendu natif ni les données réelles d’une tablette donnée.
