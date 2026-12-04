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

Vérifié localement à chaque commit : `npm run verify:metra`, audit complet
`metra_full_audit_runner.cjs --generated-play` (36/36). Non vérifié sur
appareil réel ni sur émulateur (voir KI-03).
