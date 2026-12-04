# METRA — Défauts connus

Défauts identifiés mais non corrigés, ou corrigés seulement pour l'avenir.
Chaque entrée dit ce qui est sûr, ce qui ne l'est pas, et qui doit décider.

## Décisions métier attendues (ne pas trancher sans le métier)

### KI-01 — Portée de « Synchroniser » (site et local)
« Synchroniser » envoie aussi les visites « à compléter » (souvent des
duplications) en les finalisant à l'envoi, et renvoie comme nouvelle version
une visite déjà acquittée puis modifiée. Ce comportement existait avant le
programme. Depuis `eabf8bd`, la confirmation annonce exactement ces
catégories, avec les noms, avant tout envoi. Reste à confirmer par le métier
si ces deux catégories doivent bien partir avec « Synchroniser ».

### KI-02 — Liste de matériels vide acceptée à l'envoi Intranet
Une visite dont la liste de matériels est vide n'est plus bloquée à l'envoi
(constat d'audit Intranet n° 1). Choix voulu ou régression : à confirmer.

## Qualification native

### KI-03 — Scénarios émulateur en échec depuis le run #62
Les journaux et artefacts exigent un compte GitHub connecté. Depuis
`e16eee2`, chaque échec publie un résumé en annotations publiques
(`GET /repos/SANS-COLORANT/VISITE-TECHNIQUE/check-runs/<job_id>/annotations`).

Diagnostic du run #87 :
- roundtrip, bulk, recovery : **banc d'essai**. Les fixtures de sauvegarde
  historique copient la base de l'APK installé (schéma 57) mais déclaraient
  `schemaVersion: 51` en dur ; l'application refuse à raison (« Version
  SQLite différente du manifeste »). Corrigé `8ee3afa`. Dans roundtrip,
  mise à jour AAB en place, sauvegarde AES et restauration exacte passent.
- report : écran « Nouveau rapport » non détecté après « Créer un rapport
  PDF / Word ».

Diagnostic du run #88 (écran visible publié) :
- roundtrip, bulk, recovery, pilotage, missions : OK. Le correctif des
  fixtures est confirmé.
- report et report-premium : l'écran reste « Documents & exports ». La
  carte affichait le titre « Créer un rapport PDF / Word » en texte simple,
  au-dessus d'un bouton portant les mêmes mots ; le banc touchait le titre,
  qui ne faisait rien (un technicien aussi). **Défaut applicatif**, corrigé
  `2356b44` : toute la carte est le bouton. « app process missing » n'est
  pas réapparu en #88.
- interface : premier balayage Accueil → Clients sans effet. Le geste n'est
  actif qu'après le chargement du thème visuel, et `launch()` rend la main
  dès que le dock est dessiné. Hypothèse **banc d'essai** (interface passait
  en #87 avec le même code) ; le scénario attend désormais l'accueil
  (`2356b44`). À confirmer au run #92.

Run #91 (`6bb3958`, sans le correctif de la carte) : 6/8, seuls report et
report-premium échouent (attendu).

Run #100 (`c8e9c77`, tous les correctifs) : pilotage, missions, bulk OK.
- report et report-premium : l'écran de configuration est atteint (correctif
  de la carte confirmé) ; l'export PDF de 450 photos dépasse 30 minutes sur
  l'émulateur. Aucune référence antérieure : ce scénario n'a jamais atteint
  l'export sur cette branche. Le banc publie désormais l'écran visible
  toutes les 5 minutes et au dépassement (`EXPORT-WAIT`, `EXPORT-TIMEOUT`).
- interface, roundtrip : « app process missing » au lancement, alors que le
  journal montre « Start proc » pour METRA et aucune erreur fatale.
  Intermittent depuis #86 (missions, puis report-premium). Hypothèse : `pidof`
  vide pendant qu'adb répond mal sur un émulateur chargé. Le banc vérifie
  aussi la table des processus et publie `STARTUP-DIAG`.
- recovery : la case « Importer une ancienne sauvegarde ZIP non chiffrée »
  était sous la ligne de flottaison ; le banc la cherche désormais en
  faisant défiler l'écran (passait en #88 et #91).

Tant que tous les scénarios ne passent pas, **aucun AAB n'est qualifié**.

## Données

### KI-04 — Photos déjà écrasées par un nom contenant « # »
Avant `6947b0c`, un nom de local ou d'équipement contenant « # » tronquait
le chemin de la photo : plusieurs photos d'une visite pouvaient s'écraser.
Le correctif empêche toute nouvelle perte. Les photos déjà écrasées ne sont
pas récupérables (le fichier n'existe plus).

### KI-07 — Photos libres récupérées après un arrêt brutal, avant `0198e32`
La récupération du journal photo réinsérait une photo libre avec
`inclure_export=1` (publiable). Corrigé pour l'avenir. Une photo libre déjà
récupérée ainsi ne peut pas être distinguée d'une photo libre incluse
volontairement : aucune correction rétroactive automatique (elle pourrait
retirer un choix explicite). Le technicien peut la repasser en « locale »
dans l'onglet Photos si elle n'est pas encore envoyée.

### KI-05 — Fichiers de sauvegarde contenant « # » ou « % »
`cheminMediaRelatif` refuse désormais les URI ambiguës au lieu de les
mal décoder. Une ancienne archive qui contient un tel chemin restaure la
visite mais signale le média comme absent, sans le deviner.

## Environnement

### KI-06 — Avertissements CI
`actions/*@v4` ciblent Node 20 (forcé en Node 24) et `setup-java@v4` est
obsolète. Sans effet aujourd'hui ; à migrer avant le retrait de Node 20.
