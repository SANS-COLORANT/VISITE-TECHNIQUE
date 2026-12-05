# METRA — Repères d'architecture pour le programme

Résumé factuel pour reprendre vite. Les règles détaillées sont dans
`docs/ANDROID_ARCHITECTURE.md`, `docs/DATA_MODEL.md`,
`docs/METRA_ARCHITECTURE_REGLES_VERROUILLEES.md`, `docs/MISSIONS.md`.

## Pile

- Expo SDK 54 (`expo ~54.0.38`), React 19.1, React Native 0.81.5, Hermes,
  ancienne architecture (`newArchEnabled: false`).
- Android uniquement, package `com.visitetechnique.tablet`, targetSdk 36.
- Pas de `metro.config.js` ni de `babel.config.js` : configuration Expo par
  défaut (`inlineRequires: false`). Les écrans sont chargés à la demande par
  `require()` dans `App.js` (table de routes), ce qui limite le coût de
  démarrage.
- SQLite via `expo-sqlite` ; migrations dans `database/migrations/`
  (001 à 057 au 4 décembre 2026).
- Modules natifs maison : `native/metra-dpop` (DPoP, transport Intranet),
  `native/metra-mission-tools` ; plugins Expo dans `plugins/`.
- Rapports : pipeline classique (`reportBuilder.js`, `expo-print`) et
  pipeline premium (`reportPremium/`), Word (`*docx*`), Excel (SheetJS
  0.20.3 depuis le CDN officiel, contrôlé par `assert_sheetjs_secure.cjs`).
- Taille : 716 fichiers JS, ≈ 122 500 lignes. Plus gros modules :
  `remarTrame.js` (4 826), `intranetVisitPayload.js` (1 817).

## Qualité

- `npm run verify:metra` (= `.github/scripts/run_source_patches.js`) exécute
  la vérification syntaxique et des dizaines de contrats ; il tourne aussi en
  `postinstall` et refuse toute mutation du source.
- `.github/scripts/metra_full_audit_runner.cjs` : 36 contrôles regroupés.
- Tests `tests/*.test.mjs` (node:test) et scripts `.github/scripts/test_*`.
  Les tests SQLite réels passent par `photo_sqlite_harness.py` (Python).
- Qualification native : `qualify-restore` dans
  `.github/workflows/metra-playstore-secure.yml` (émulateur API 36,
  scénarios dans `.github/scripts/android_*.py`).

## Pièges connus

- Fins de ligne : travailler avec `core.autocrlf=false`.
- Ne jamais créer deux fichiers qui ne diffèrent que par la casse (corrigé
  pour `AideReglementaire.js` → `AideReglementaireSheet.js`).
- `app.config.js` réécrit `googleMapsRuntime.generated.js` et
  `playSecurityRuntime.generated.js` à chaque évaluation de la config : ne
  pas committer ces deux fichiers après un essai local.

## Correctif natif rétroporté

`plugins/withMetraSharedObjectRegistryFix.js` modifie au prebuild
`expo-modules-core/android/.../SharedObjectRegistry.kt` (SDK 54) pour
verrouiller les lectures de la table des objets partagés (expo/expo#50939).
À retirer lors du passage à un SDK qui contient ce correctif : le plugin
laisse alors le fichier inchangé.
