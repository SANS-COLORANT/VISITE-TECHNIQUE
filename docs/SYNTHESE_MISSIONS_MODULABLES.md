# Synthèse — Onglet Missions modulable (fiche, briques, modèles, trames)

> Document de passation pour un agent (Claude Code) ou un développeur qui n'a pas accès à la conversation d'origine.
> Rédigé le 2 décembre 2026. Dépôt : `SANS-COLORANT/VISITE-TECHNIQUE`.

## 1. Où est le code

| Élément | Valeur |
|---|---|
| Branche du travail Mission | `feat/metra-mission-modulable-20261126` |
| Base | `feat/metra-activation-qr-20261124` @ `4899c2c` (= commit de l'AAB #62) |
| PR | #160 → `feat/metra-activation-qr-20261124` (ouverte, non fusionnée) |
| Lignée plus récente qui contient déjà tout ce travail | `feat/metra-mission-rapport-mis-en-forme-20261201` (`45fb894`, PR #161 côté rapport) puis `fix/metra-premium-android-20261201` (`9b774af`, PR #162) |

Commits de la branche Mission, du plus ancien au plus récent :

| Commit | Contenu |
|---|---|
| (1er commit de la PR) | Fiche Mission modulable, reprise en un geste, accueil Missions |
| `c6dd93b` | Missions à la carte : briques par Mission, modèles de Mission (migration 052) |
| `e84aabd` | Trames maison, listes de référence, modèles Word à balises, partage par fichier, correctif Excel complet (migration 053) |
| `f8e7fca` | Branche ajoutée au workflow Play ; suppression du champ GPS (localisation bloquée en Play) |
| `f7d4cb1` | (ajouté ensuite par le dépôt) CI : relance des échecs Maven transitoires, qualification native « missions » |
| `06b879c` | (ajouté ensuite) Dock vert partagé en bas, suppression de l'entrée/sortie par glissement |
| `e2edef4` | (ajouté ensuite) Test de position du dock Missions |

Règles du dépôt respectées (AGENTS.md) : Missions indépendant de l'Intranet (contrôlé par contrat), visites et fiches reprenables sans perte (règle 10), migrations additives uniquement, aucune modification silencieuse en CI (règle 13), bundle JS ≠ build Android (règle 12).

## 2. Ce qui a été construit

### 2.1 Fiche Mission modulable (`MissionScreen.js`)
- La fiche est une pile de **blocs** déclarés une seule fois dans `missionSheetRegistry.js` :
  en-tête et action principale (verrouillés en tête), À traiter, Visites, **Trames** (visible si des trames sont rattachées), Progression (« Parcours recommandé · {playbook.label} »), Réserves, Avancement multi-sites, Outils épinglés, Mesures récentes, Documents attendus, Indicateurs, Livrables.
- **Reprise en un geste** : la visite brouillon / en cours la plus récente (`listerReprisesMissions`), sur la fiche et sur l'accueil Missions.
- **Mode Personnaliser** (bouton de l'en-tête ou appui long sur un titre de bloc) : monter / descendre, compact / détaillé, masquer, « Déplacer vers… » (pas de glisser-déposer obligatoire, WCAG 2.5.7), dispositions prêtes Terrain / Bureau / Minimal, réglage d'usine, mode gants (cibles 56 dp). « Terminer » enregistre pour **cette Mission** ou **toutes les Missions du type**, « Annuler » 6 s.
- **Héritage** des dispositions : Mission → type → famille → usine (`resolveSheetLayout`). Tolérant aux données abîmées ; un bloc ajouté plus tard prend sa place par défaut.
- **Outils** : 27 outils (les 26 historiques + « Trames & formulaires »), filtrés par les capacités du type. 4 à 6 épinglés par défaut d'après le parcours recommandé, 8 max. Suggestion d'épinglage après 3 ouvertures en 7 jours (Épingler / Plus tard / Ne plus proposer), jamais imposée.
- Ergonomie : texte ≥ 12 dp, cibles ≥ 48 dp, pictogrammes `CvcIcon` (aucun emoji ni glyphe), un seul bouton dégradé par écran, deux colonnes ≥ 600 dp, cache pour un retour instantané depuis un outil, tirer pour rafraîchir, clôture de point avec « Annuler ».
- Dispositions, usages et mode gants stockés dans la base de préférences d'interface (`uiPrefs.js` via `missionSheetStore.js`) : **pas** dans la base métier, jamais exportés.

### 2.2 Missions à la carte (migration 052)
- `missions.modules_json` : diff minimal `{ v, added, removed }` par rapport aux outils du type (`missionModules.js`). Ajouter un outil d'un autre type ou retirer ceux qui ne servent pas (« Tous les outils » › « Ajouter ou retirer des briques »). Une brique retirée sort de la fiche, des outils et des épingles ; ses données restent en base.
- `mission_models` : « Enregistrer comme modèle » (type, briques, disposition, trames rattachées via `forms_json`) ; à la création, « Partir d'un de mes modèles ».

### 2.3 Trames maison, listes, modèles Word, partage (migration 053)
- **Constructeur** (`MissionFormBuilderScreen.js`, moteur pur `missionFormEngine.js`) : texte, texte long, nombre (unité, seuils, décimales), date, oui/non, choix unique / multiple (saisis ou liste de référence), avis Conforme / À surveiller / Non conforme / Sans objet, photos (`capturerPhotoMission`), calcul (`{clé}`, + − × ÷, min, max, abs, round, sqrt ; analyseur maison, aucun eval), titre de section. Obligatoire, aide, condition « afficher si » sur un champ placé au-dessus. Une fiche par Mission, site, local, équipement ou fiches libres. Versions de trame. **Pas de champ GPS** : la localisation est bloquée dans la version Play (`app.json` › `blockedPermissions`).
- **Saisie** (`MissionFormFillScreen.js`) : enregistrement automatique (500 ms + à la sortie), conditions et calculs en direct, seuils / obligatoires signalés sans bloquer. « Terminer » crée une réserve (`mission_points`, `source_type='form_entry'`) pour chaque avis non conforme qui le demande, une seule fois.
- **Bibliothèque** (`MissionFormsScreen.js`) : trames rattachées, fiches, bibliothèque, 4 exemples CVC (`missionFormStarters.js` : contrôle chaufferie P2, inventaire CEE, relevé avant CCTP, visite de chantier). Accessible depuis la fiche (outil + bloc Trames) et depuis l'accueil Missions.
- **Listes de référence** (`MissionRefListsScreen.js`, `missionRefListImport.js`) : saisie ou colonne d'un Excel.
- **Modèles Word à balises** (`docxTemplateEngine.js`, `missionTemplateContext.js`, `missionReportTemplateExporter.js`, `MissionReportTemplatesScreen.js`) : `{{mission.nom}}`, boucles `{{#reserves}}…{{/reserves}}` (ligne de tableau répétée), `{{^liste}}` si vide, `{{#trame_<nom>}}{{<clé>}}{{/trame_<nom>}}` ; balises coupées par Word recollées ; corps, en-têtes, pieds de page. Zip / unzip via `react-native-zip-archive` (même appel que le rapport Word existant).
- **Partage par fichier** (`missionPackCore.js`, `missionPackDb.js`) : `.metra.json` contenant trames, listes, modèles de Mission et modèles Word, **jamais** de données de Mission. Import sans écrasement (doublons ignorés, homonymes « (importé) », liens recâblés).
- **Exports** : Excel complet feuilles 68 à 71 (`mission_forms`, `mission_form_links`, `mission_form_entries`, `mission_ref_lists`), schéma Excel **v43 inchangé** ; Excel client : un onglet par trame remplie.
- **Correctif** : les feuilles 66-67 (campagnes de mesures) étaient déclarées sans requête d'export → l'Excel complet et le ZIP échouaient pour toutes les Missions. Requêtes ajoutées + test de non-régression.

### 2.4 Accueil Missions (`MissionsHomeScreen.js`)
Carte « Reprendre la visite », pastille d'âge de la dernière sauvegarde (si un dossier de sauvegarde est configuré), entrée « Trames & modèles », libellés de type lisibles, pictogrammes à la place des glyphes, texte ≥ 12 dp. (Le glissement vers Visites techniques a ensuite été retiré par `06b879c`.)

## 3. Base de données

| Migration | Contenu (additif) |
|---|---|
| 052 `mission_modules_models` | `missions.modules_json`, table `mission_models` |
| 053 `mission_forms` | `mission_forms`, `mission_form_links`, `mission_form_entries`, `mission_ref_lists`, `mission_report_templates`, `mission_models.forms_json` |

`DATABASE_SCHEMA_VERSION = 53`. Les tests qui exigeaient exactement v51 (`test_crous_field_feedback.js`, `test_remar_dynamic.js`) vérifient maintenant `>= 51`.

## 4. Fichiers

Nouveaux : `missionSheetRegistry.js`, `missionSheetLayout.js`, `missionSheetPrefs.js`, `missionSheetStore.js`, `missionSheetQueries.js`, `missionSheetDb.js`, `missionSheetUi.js`, `MissionSheetBlocks.js`, `MissionSheetSheets.js`, `missionModules.js`, `missionModelsQueries.js`, `missionModelsDb.js`, `missionFormEngine.js`, `missionFormsQueries.js`, `missionFormsDb.js`, `missionFormStarters.js`, `docxTemplateEngine.js`, `missionTemplateContext.js`, `missionReportTemplateExporter.js`, `missionPackCore.js`, `missionPackDb.js`, `missionRefListImport.js`, `MissionFormsScreen.js`, `MissionFormBuilderScreen.js`, `MissionFormFillScreen.js`, `MissionRefListsScreen.js`, `MissionReportTemplatesScreen.js`, `database/migrations/052_*.js`, `053_*.js`.

Modifiés : `MissionScreen.js` (réécrit), `MissionsHomeScreen.js`, `MissionCreateScreen.js`, `MetraCvcIcons.js` (icônes star, star-filled, eye-off, lock, layout, play, upload, calculator, expand, collapse, flag, route, chart, list, tick), `missionRecipes.js` (`forms: true`), `missionExcelSchema.js`, `missionExcelExport.js`, `missionClientExcelExport.js`, `App.js` (5 routes : MissionForms, MissionFormBuilder, MissionFormFill, MissionRefLists, MissionReportTemplates), `database/constants.js`, `database/migrations/index.js`, `docs/MISSIONS.md`, `.github/scripts/run_source_patches.js`, `.github/scripts/check_missions_lab_contract.js`, `.github/workflows/metra-playstore-secure.yml`.

Logique métier pure (testable sous Node, sans React Native) : `missionSheet{Registry,Layout,Prefs,Queries}.js`, `missionModules.js`, `missionModelsQueries.js`, `missionForm{Engine,sQueries}.js`, `docxTemplateEngine.js`, `missionTemplateContext.js`, `missionPackCore.js`, `missionRefListImport.js`. Les modules `*Db.js` / `*Store.js` ne font que brancher `getDb()` / `uiPrefs`.

## 5. Tests et vérifications

Ajoutés à `CONTRACT_CHECKS` (exécutés par `npm run verify:metra`) :
- `tests/missionSheetLayout.test.mjs` — 15 tests (37 types réels, héritage, édition, presets, suggestions)
- `tests/missionSheetDb.test.mjs` — 5 (requêtes sur base migrée via `node:sqlite`, préférences)
- `tests/missionModules.test.mjs` — 6 (briques, modèles, migration 052)
- `tests/missionForms.test.mjs` — 15 (moteur, conditions, calculs, Word, SQLite, réserves, listes Excel, partage)
- `tests/missionExcelRoundtrip.test.mjs` — 1 (chaque feuille de l'Excel complet s'exporte et figure dans l'ordre d'import)

Vérifié localement le 26/11 : verify complet OK, tests listés dans le workflow Play OK, `verify_play_security.py` OK, `audit_metra_all_screens.cjs` PASS, résolution statique des imports OK, **bundle Android Hermes `npx expo export --platform android` OK**. Rendu des écrans contrôlé dans Chrome via react-native-web (téléphone 390 dp, tablette 1024 dp).

**Jamais testé sur appareil** : génération .docx (zip natif), prise de photo dans une fiche, sélecteurs de fichiers (Excel, .docx, .metra.json), partage Android.

## 6. Builds GitHub (workflow `metra-playstore-secure.yml`)

Le numéro d'AAB = numéro de run du workflow « METRA Android 16 - Play Store secure build ».

| Run | Branche / commit | Résultat |
|---|---|---|
| #62 | activation-qr `4899c2c` | AAB non qualifié produit ; qualifications natives recovery, report, roundtrip en échec |
| #63 | mission-modulable `f8e7fca` | Échec du build natif : Maven Central a répondu **429 Too Many Requests** (`gson-2.9.1.pom`), problème réseau, pas de code. D'où l'ajout de `gradle_retry.sh` dans `f7d4cb1` |
| #64, #65 | mission-modulable | échec |
| #66 | mission-modulable `e2edef4` | **AAB produit** (`METRA-PlayStore-AAB-UNQUALIFIED-66`) ; qualifications missions, pilotage, interface OK ; report, roundtrip, bulk, recovery en échec |
| #67 | rapport-mis-en-forme `45fb894` | AAB produit, qualifications partiellement en échec |
| #70 | premium-android `9b774af` | AAB produit ; plusieurs qualifications en échec (dont missions et report-premium) |

Les qualifications « report / roundtrip / recovery » échouaient déjà sur l'AAB #62, avant le travail Mission. Aucun run n'a atteint `qualified-play-artifact` ; les AAB disponibles sont les « UNQUALIFIED ». À analyser en priorité : l'échec de la qualification `missions` sur #70 alors qu'elle passait sur #66 et #67.

## 7. Reste à faire

1. Diagnostiquer les qualifications natives en échec (journaux `METRA-NEW-AAB-RESTORE-<run>-<scénario>`), en commençant par `missions` sur #70.
2. Essais sur tablette : photo dans une fiche, génération Word depuis un modèle, import Excel de liste, partage / import `.metra.json`, réserves créées par « Terminer ».
3. Fusionner la PR #160 (ou la lignée #161 / #162 qui la contient), puis rebaser vers `native-android` (règle 11).
4. Évolutions proposées, non commencées : scan code-barres / QR et signature dans une fiche, tableaux répétables dans une trame, intégration des trames dans l'écran de visite, espace d'équipe en ligne (serveur, comptes : décision à prendre).
