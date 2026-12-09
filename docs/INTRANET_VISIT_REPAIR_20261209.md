# Reprise des visites Intranet — 9 décembre 2026

## Base et périmètre

Branche dédiée `fix/metra-continuous-intranet-20261209`, issue du commit
`4bc4d51c75cb9a796eacbf999db59af1495ab67f` ayant produit l’AAB candidat 109.
Ce correctif traite les réseaux impossibles à associer, le retrait d’un réseau,
une désignation de matériel absente et le rattachement d’une visite à son local.

Les captures et messages signalent ces symptômes ; les tests ci-dessous utilisent
des données synthétiques. Ils ne constituent pas une reproduction sur la base de
la tablette concernée.

## Réseaux ajoutés dans Températures

Les groupes Intranet « Réseau 1, 2, 3… » sont des emplacements du modèle.
Leur numéro ne doit pas être confondu avec le nom libre du circuit saisi dans
METRA. Le sérialiseur utilise les associations d’origine en priorité, puis les
noms explicites, puis les emplacements numérotés libres dans l’ordre METRA.
L’ordre des catégories reçu de l’API ne modifie pas cette correspondance.

Le surplus rejoint la dernière case lorsque la série officielle est complète.
Les noms et valeurs restent identifiés par ligne. Si le groupe distant ne possède
pas une colonne de nom, de courbe, de TNC, d’horaires ou de température ECS,
l’information est conservée en texte libellé dans une case existante de ce groupe.
Cela ne crée aucune colonne structurée supplémentaire sur l’Intranet.

Les trous, doublons, provenances contradictoires et groupes métier non numérotés
sans correspondance sûre restent bloquants. Les règles spécifiques RCU à six
cases et REMAR à cinq cases sont conservées.

Le bouton « Retirer ce réseau » est visible dans la carte. La suppression attend
les écritures en cours et s’arrête si l’une échoue. La confirmation explique le
retrait de cette visite et la désactivation pour les prochaines visites du local.
Les autres visites, leurs provenances et les photos restent conservées.

## Désignation de matériel

La désignation propre à la visite garde la priorité. Si elle est vide, le nom de
l’équipement lié au même local peut être utilisé, y compris si cet équipement
a été retiré du patrimoine depuis cette visite. Aucun rapprochement par nom
ou par un équipement d’un autre local n’est effectué.

Une désignation réellement absente reste à compléter. Le bandeau
« Désignations à compléter » ouvre la fiche concernée ; son numéro correspond
au numéro du diagnostic, avant les filtres et regroupements visuels. Le champ
est placé en tête de fiche. La fermeture attend la sauvegarde et conserve la
fiche éditable si une écriture ou le rechargement échoue.

Le sérialiseur ne fabrique pas de nom, n’efface aucune ligne et ne modifie pas
l’instantané de la visite pour récupérer une désignation.

## Local connu, référence de trame incompatible

L’ancien parcours actualisait le cache puis relisait la préparation incompatible
figée dans la visite. La correction charge la trame officielle demandée par un
GET filtré et crée une référence d’envoi propre à cette visite.

Le client, le site, le local, la famille de trame et l’identifiant officiel doivent
correspondre exactement. Une réponse ambiguë ou ignorant le filtre est refusée.
Le dernier identifiant de visite source, y compris sa valeur vide, est conservé.
Une visite distante plus récente nécessite une comparaison avant cette réparation.

L’ancienne préparation reste historique. Seule sa définition de trame est
actualisée pour l’envoi : ses matériels et notes de référence ainsi que les
saisies locales ne sont pas remplacés par ceux du GET. Le cache partagé n’est
pas remplacé par cette préparation filtrée. Une file d’envoi déjà créée reste
immuable, avec vérification répétée dans la transaction avant écriture.

Le sélecteur manuel prépare également la trame de la visite avant de présenter
les locaux du site. L’ouverture du sélecteur n’effectue aucun rattachement.
Le choix explicite ne peut pas déplacer une installation déjà identifiée vers
un autre local. Les motifs identiques ne sont plus répétés dans les alertes.

## Validation et limites

Suites ajoutées, exécutant les fonctions de production :

- `test_intranet_named_network_slots.js` : noms libres, numérotation, provenance,
  ordre, surplus, groupes partiels, températures ECS et refus des ambiguïtés.
- `test_network_removal_persistence.js` : SQLite migrée et hook d’autosauvegarde,
  échec d’écriture, retrait, démontage, réouverture et conservation de l’historique.
- `test_intranet_material_recovery.js` : identité du même local, matériel retiré,
  priorité de la saisie, ligne 15, réouverture SQLite et conservation du formulaire.
- `test_intranet_binding_refresh.js` : parcours d’envoi et JSON final, choix
  explicite, identité physique, ancienne préparation, réponses GET invalides et
  file d’envoi en attente inchangée.

Ces suites font partie de `npm run verify:metra` et du workflow Intranet.
La validation globale utilise aussi `node .github/scripts/metra_full_audit_runner.cjs`
et `npx expo export --platform android`. Les attentes historiques adaptées
vérifient le nouveau comportement et conservent les refus des cas ambigus.

Aucune migration SQLite, dépendance native ou modification des modèles Excel
n’est introduite. Les tests existants couvrent notamment ICPE, VMC, Pré-allumage,
RCU, REMAR, les photos, les rapports et l’isolation de Missions.

Le bundle JavaScript ne valide pas la compilation native. Le workflow Play
de la branche doit compiler et signer l’AAB, puis réussir ses huit scénarios
natifs avant de publier un artefact qualifié. Aucun de ces contrôles n’est
désactivé par ce correctif. L’AAB candidat 109 de départ avait deux scénarios
en échec (`pilotage` et `report-premium`) ; le résultat du nouveau commit doit
être lu séparément dans GitHub Actions.

La recette sur les visites réelles de la tablette et leur réception par
l’Intranet de production restent nécessaires pour confirmer les cas signalés.
