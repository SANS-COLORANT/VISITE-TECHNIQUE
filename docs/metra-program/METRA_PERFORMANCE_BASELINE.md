# METRA — Mesures de référence

Chaque mesure indique son support : PC (Windows, Node 24), CI (GitHub
ubuntu-latest), émulateur (CI, API 36, pixel_5), appareil réel. Aucune
mesure sur appareil réel n'a encore été faite dans ce programme.

## Référence du 4 décembre 2026 (commit 9c957e5 + correctifs de portabilité)

| Mesure | Valeur | Support | Méthode |
|---|---|---|---|
| AAB signé #85 | 68,1 Mo | CI | taille de l'artefact `METRA-PlayStore-AAB-85` |
| APK QA #85 (universel) | 68,5 Mo | CI | taille de l'artefact `METRA-Android16-QA-85` |
| Bundle Hermes Android | 12,83 Mo | PC | `npx expo export --platform android` |
| Export du bundle | 29 s | PC | même commande, cache Metro froid |
| `npm run verify:metra` | 55 s | PC | contrats source + tests SQLite réels |
| Audit complet `--generated-play` | 75 s, 36/36 | PC | `metra_full_audit_runner.cjs` |
| Planification PDF 45 visites / 450 photos | voir `tests/reportPerformance.test.mjs` | PC | planificateur seul, rendu natif non mesuré |

## À mesurer (nécessite émulateur ou appareil)

- Démarrage à froid et à chaud.
- Ouverture d'une visite locale.
- Rendu PDF classique et premium (0, 10, 100, 450 photos ; 45 rapports).
- Prise de photos successives.

Le scénario `report` / `report-premium` de `qualify-restore` produit déjà un
benchmark Android (ancien AAB 44 contre candidat) : récupérer ses
artefacts `METRA-NEW-AAB-RESTORE-<run>-report*` à chaque build qualifié.
