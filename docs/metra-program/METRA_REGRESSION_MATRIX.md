# METRA — Matrice de non-régression

| Domaine | Couverture automatique | Où |
|---|---|---|
| Syntaxe JS, contrats source | oui | `npm run verify:metra` |
| Écrans (rendu, navigation) | oui, 36 écrans | `metra_full_audit_runner.cjs --generated-play` |
| SQLite : migrations, duplication, identité site/local | oui | `.github/scripts/test_*.js` |
| Intranet : préparation, envoi, audit, noms | oui (serveur simulé) | `test_intranet_*.js` |
| Photos : noms, workflow | oui | `tests/photoFileName.test.mjs`, `test_photo_workflow.js` |
| Transactions SQLite concurrentes | oui | `tests/transactionQueue.test.mjs` |
| Création de visite atomique | oui | `tests/visitCreationAtomic.test.mjs` |
| Aperçu Synchroniser | oui | `tests/intranetSyncPreview.test.mjs` |
| Claviers numériques | oui (contrat source) | `tests/fieldKeyboards.test.mjs` |
| Restauration AAB → AAB | émulateur | `qualify-restore (roundtrip)` — en échec (KI-03) |
| Rapports, rapports premium | émulateur | `report`, `report-premium` — en échec (KI-03) |
| Missions, pilotage, interface | émulateur | `missions`, `interface` en échec ; `pilotage` OK |
| Appareil photo natif, partage Office | non | appareil réel requis |
| Mesures de temps sur tablette | non | appareil réel requis |
