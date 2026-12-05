# METRA — Avancement

Branche du cycle 1 : `fix/metra-continuous-c1-20261204`, empilée sur
`feat/metra-missions-home-ux-20261202` (`9c957e5`).

| Commit | Contenu | Vérification |
|---|---|---|
| `86b173c` | Module en collision de casse renommé (`AideReglementaireSheet.js`) ; tests SQLite portables sous Windows | `verify:metra`, tests SQLite |
| `fcdb378` | Workflow : un job `route` décide de la voie ; branches `fix/metra-continuous-*` qualifiées (8 scénarios) | YAML, run #86 |
| `6947b0c` | Noms de fichiers photo/rapport sûrs pour les URI (« # », « % ») ; sauvegarde refuse les chemins ambigus | `tests/photoFileName.test.mjs` |
| `a1d693d` | File FIFO des transactions SQLite (plus de rollback croisé) | `tests/transactionQueue.test.mjs`, duplication CROUS |
| `eabf8bd` | Aperçu exact avant « Synchroniser » (site et local), en lecture seule | `tests/intranetSyncPreview.test.mjs` |
| `9155564` | Clavier signé pour températures négatives ; valeur sélectionnée en saisie libre | `tests/fieldKeyboards.test.mjs` |
| `9c24553` | Création de visite atomique : nettoyage si la préparation échoue | `tests/visitCreationAtomic.test.mjs` |
| `e16eee2` | CI : résumé public des échecs de scénarios natifs (annotations) | test local du script |
| `1e8c300` | Synchroniser : un seul aperçu et une seule synchro par appui ; photos de la visite elle-même | tests `intranetSyncPreview`, `siteHierarchySync` |
| `a2418a4` | Bouton photo : un appui ouvre l'appareil, appui long pour la galerie | `tests/photoOneTap.test.mjs` |
| `5bc9ac4` | Anomalie rapide et photo libre : on reste sur l'onglet, toast « Voir » | `tests/stayOnTab.test.mjs` |
| `09da9b9` | Relevés : touche « Suivant » vers la saisie suivante | `tests/focusChain.test.mjs`, audit 36/36 |
| `cbe51e8` | Tablette : les 5 avis sur la ligne de contrôle | `tests/cinqAvisTablette.test.mjs`, audit 36/36 |
| `8b1abdd` | Après S : puce de commentaire positif en un appui | idem |
| `67dfde7` | Premier envoi : relecture et finalisation en un seul choix | `tests/envoiFinalisation.test.mjs` |
| `8ee3afa` | CI : fixtures de restauration avec le vrai schéma ; écran visible publié | scripts compilés, test local |
| `59c014e` | Reprise de photo : l'envoi en attente part avec le nouveau fichier | `tests/photoRetakeOutbox.test.mjs` (SQLite réel) |
| `0198e32` | Photo libre récupérée après arrêt : reste locale | `tests/photoJournalPrivacy.test.mjs` (SQLite réel, échoue sans correctif) |
| `ae95836` | Historique équipement : comptage des photos par l'index de la visite | plan de requête SEARCH au lieu de SCAN |
| `ffe9b97` | Menu Terminer : « Marquer la visite terminée » | `tests/envoiFinalisation.test.mjs` |
| `ff8037b` | Restauration : la copie en cache de l'archive est supprimée à chaque essai | `tests/restoreCacheCopy.test.mjs` |
| `93aa565` | « + Visite » sur chaque carte de local ; la fiche ne se rouvre plus au retour d'une visite | `tests/nouvelleVisiteLocal.test.mjs` |
| `806254e` | Photo libre libellée avec l'onglet de prise de vue | `tests/stayOnTab.test.mjs` |
| `6bb3958` | Revue de code : double appui photo, reprise de photo déjà tentée, échec d'enregistrement d'avis visible, relecture indisponible, texte de l'aperçu, annotations CI | tests `photoOneTap`, `photoRetakeOutbox`, `cinqAvisTablette`, `envoiFinalisation`, `intranetSyncPreview` |
| `2356b44` | Documents : toute la carte « Créer un rapport » est cliquable ; banc téléphone attend l'accueil avant le balayage | `tests/documentsActionCard.test.mjs`, audit 36/36 |
| `61e4915` | Matériel : une seule liste ou création à la fois par visite (plus de doublon d'équipement) | `tests/equipmentListingQueue.test.mjs` (le témoin sans file duplique) |
| `a50edaf` | Sauvegarde : le message d'export dit exactement ce qui est contrôlé | `tests/backupExportWording.test.mjs` |
| `e50de02` | Restauration sur un autre appareil : plans de site, images et envois photo en attente recalés | `tests/restoreRebaseOwnedFiles.test.mjs` (SQLite réel) |
| `911b629` | Contre-revue : retour d'avis depuis SQLite (dernier appui seulement), photo reprise après tentative d'envoi signalée « photo_retaken », fiche METRA tardive sans écrasement, garde photo libérée au retour de l'appareil | tests `cinqAvisTablette`, `photoRetakeOutbox` (SQLite réel), `nouvelleVisiteLocal`, `photoOneTap` |
| `4f798c4` | Rapport : PDF lu et écrit par blocs de 1 Mo (plus d'OutOfMemoryError sur 450 photos), copie native en flux vers Documents ; rapport premium : `File` de l'API actuelle (la migration CI le cassait) | `tests/reportFileIo.test.mjs` (aucun bloc > 1 Mo, aller-retour octet pour octet) |
| `c6631e8` | Démarrage : une ouverture SQLite ratée ferme sa connexion et l'essai suivant en ouvre une neuve (plus d'« Erreur de démarrage » SharedObject qui masque la vraie cause) | `tests/startupDatabaseRetry.test.mjs` (échoue sur l'ancien code) |
| (ce commit) | Démarrage et restauration : course dans le registre d'objets natifs d'expo-modules-core corrigée (rétroportage expo/expo#50939 au prebuild) | `tests/sharedObjectRegistryFix.test.mjs` |

Vérifié localement à chaque commit : `npm run verify:metra`, audit complet
`metra_full_audit_runner.cjs --generated-play` (36/36). Non vérifié sur
appareil réel ni sur émulateur (voir KI-03).
