# METRA — Programme d'amélioration continue

Point d'entrée de toute session qui reprend le programme. Lire dans l'ordre :

1. `METRA_NEXT_ACTIONS.md` — quoi faire tout de suite.
2. `METRA_PROGRESS.md` — ce qui a été fait, commit par commit.
3. `METRA_BACKLOG.md` — tâches priorisées avec statut.
4. `METRA_KNOWN_ISSUES.md` — défauts connus, non corrigés.
5. `METRA_RELEASE_HISTORY.md` — builds AAB et leur état réel.

Les autres fichiers (`METRA_ARCHITECTURE.md`, `METRA_PERFORMANCE_*.md`,
`METRA_UX_AUDIT.md`, `METRA_REGRESSION_MATRIX.md`) sont des références.
Ils ne remplacent pas `AGENTS.md` ni `docs/*.md`, qui restent la source
des règles métier.

## Référence de départ (4 décembre 2026)

- Tête de production réelle : `feat/metra-missions-home-ux-20261202`
  (commit `9c957e5`). La branche par défaut GitHub
  (`feat/phase-2-persistent-equipment`) et `native-android` sont très en
  retard (1701 commits). Les PR #151 à #162 forment une pile non fusionnée.
- Dernier AAB compilé : run #85, commit `9c957e5`, artefact
  `METRA-PlayStore-AAB-85` (68,1 Mo). Compilé et signé, mais **non qualifié
  sur émulateur** : le job `qualify-restore` est ignoré pour cette branche.
- Dernier échec : run #84, commit `8f7e521`, étape « Upgrade Expo to API36 »
  (résolution des dépendances au moment du build). Corrigé par #85.
- Code GitHub = code de l'AAB #85 (aucun écart).

## Méthode de travail

- Branches `fix/metra-continuous-cN-AAAAMMJJ`, empilées sur la tête de
  production. Ces branches déclenchent la voie qualifiée du workflow
  `metra-playstore-secure.yml` : dépendances exactes, audit source, AAB
  signé, 8 scénarios émulateur sur l'AAB, artefact qualifié.
- PR vers la tête de production (la PR vers `native-android` est impossible
  tant que la pile n'est pas fusionnée ; décision humaine requise).
- Jamais de publication Play, jamais de test destructif sur l'Intranet de
  production.

## Environnement local (Windows)

- `git config core.autocrlf false` obligatoire : plusieurs contrats lisent le
  source et échouent sur des fins de ligne CRLF.
- `npm ci` avec `npm_config_legacy_peer_deps=true` (comme la CI).
- `npm run verify:metra` (≈ 55 s) puis la liste de tests de l'étape
  « Check JS syntax, SQLite model, REMAR and local reports » du workflow.
- Pas de WSL, pas d'émulateur lancé localement : la qualification native se
  fait en CI.

## Axes

A UX/UI · B Performances · C Données · D Intranet · E Documents ·
F Qualité · G Android/AAB · H Sécurité · I Intelligence métier.
