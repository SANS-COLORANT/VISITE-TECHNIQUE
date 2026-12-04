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
  PDF / Word ». Cause inconnue ; le run #88 publie l'écran visible.
- report-premium, missions (#86 seulement) : « app process missing » au
  lancement, intermittent (missions passe en #87). Le run #88 publie les
  lignes logcat du processus METRA et du low-memory killer.
- pilotage, interface, missions : OK en #87.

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
