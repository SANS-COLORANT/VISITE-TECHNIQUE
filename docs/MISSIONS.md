# METRA — Module Missions

## Vision (à lire en premier)

Une seule appli terrain capable de faire toutes les Missions CVC (audit, diagnostic, prise en charge P2, inventaire CEE, relevé avant CCTP, suivi de chantier, OPR, campagnes de mesures, expertise), aussi souple qu'un outil de formulaires généraliste mais avec le métier CVC en plus. Premium, rapide, simple sur le terrain.

### Principes

- Simple d'abord : de bons réglages par défaut. Personnaliser reste un choix, jamais une corvée.
- Modulable à trois niveaux : cette Mission, le modèle (toutes les Missions du même type), ou partout.
- Rien n'est bloquant ni perdu : on quitte et on reprend une visite ou une fiche à tout moment ; un champ obligatoire vide est signalé sans bloquer.
- Ergonomie terrain : grands boutons (mode gants), texte lisible, aucun glisser-déposer obligatoire, « Annuler » après chaque action importante.
- Aucun réglage ne change sans prévenir ; l'appli évolue par petites touches, sans casser les habitudes ; un bloc vide se replie à sa place.
- Hors ligne, indépendant de l'Intranet, conforme à la charte visuelle « Verre chaud ».
- Tout est relié : une réserve, une mesure, un équipement n'existent qu'une fois ; plan, listes, vues graphiques, rapport, Excel et Word n'en sont que des vues. On modifie l'élément là où on le voit, toutes les vues suivent, l'historique est gardé et « Annuler » reste possible.
- Tout se touche : ce qu'on voit se touche, ce qu'on touche se modifie (données, forme et règles). Toucher = feuille modifiable sur place ; toucher un texte = le modifier ; appui long = options ; appui long sur un fond vide = ajouter ici ; pincer et glisser dans les vues, toujours avec une alternative par boutons ; « Annuler » puis historique par élément. Garde-fous : valeur calculée corrigée = marquée « saisie manuelle », visite passée garde sa trace, modèle partagé modifié sur copie, rapport envoyé verrouillable.
- Aucune limite : les types de Mission ne sont que des points de départ. Niveaux (local → tranchée, lot, logement…), objets (regard, soudure, sonde…), phases, statuts, vues et sorties se créent ou se renomment par l'utilisateur ; une Mission inédite devient un modèle.

### Ce qu'on doit pouvoir faire

1. Reprendre en un geste la visite en cours, depuis la fiche ou l'accueil.
2. Une fiche Mission en blocs réorganisable : monter/descendre, masquer, compact ou détaillé, dispositions Terrain / Bureau / Minimal.
3. Composer sa Mission : outil d'un autre type, retrait de ceux qui ne servent pas, favoris épinglés.
4. Ses modèles de Mission : enregistrer une Mission comme modèle, repartir de ce modèle.
5. Ses trames de zéro : tous types de champs, conditions, calculs, seuils, avis créant des réserves, photos ; une fiche par Mission, site, local ou équipement.
6. Ses listes de référence (marques, états…), importables depuis Excel.
7. Ses livrables : Word maison rempli automatiquement, Excel client lisible, Excel complet réimportable, dossier ZIP.
8. Partager trames et modèles par fichier, sans jamais partager de données de Mission.

État : points 1 à 8 livrés (PR #160), sans champ GPS (localisation bloquée en version Play). Avant la prod : tests natifs de l'AAB, puis essais tablette (photo dans une fiche, Word, imports, partage). Plus tard : scan code-barres/QR et signature dans une fiche, tableaux répétables, trames dans l'écran de visite, espace d'équipe en ligne (serveur et décision de direction).

### Veille applis terrain

Déjà repris : formulaires et modèles Word à balises ; conditions, réserve automatique sur avis non conforme et versions de trame ; champs calculés hors ligne ; âge de la dernière sauvegarde sur l'accueil Missions.

À reprendre, par intérêt :
1. QR codes sur les équipements : un scan ouvre la fiche, l'historique et une nouvelle mesure déjà rattachée.
2. Import des fichiers d'appareils de mesure (analyseurs de combustion, manomètres) avec appareil et heure conservés ; la saisie à la main reste possible. Besoin d'un vrai fichier exporté.
3. Diagnostic guidé : chaque valeur comparée à une plage cible, colorée selon la gravité, mesure suivante conseillée, comparatif avant/après. Besoin des plages métier.
4. Points épinglés sur le plan à la couleur du statut ; levée de réserve en deux temps (déclarée par l'entreprise, validée avec photo « après »).
5. Tournée commentée à la voix, découpée en constats et réserves par mots-clés, sans réseau.
6. Images thermiques importées et rattachées au local ou à l'équipement.
7. Cotes posées sur une photo (gaines, trémies, locaux techniques).
8. Envois en arrière-plan avec progression visible ; deux exports par Mission (rapport complet bureau, bon simple client).


## Séparation fonctionnelle absolue

METRA contient deux univers qui ne doivent pas être confondus :

- **Visites techniques** : suivi récurrent du patrimoine, année après année, connecté au référentiel et aux échanges Intranet.
- **Missions** : intervention ponctuelle avec un objectif et une fin, même lorsqu'elle dure plusieurs mois ou années.

Le module **Missions est totalement indépendant de l'Intranet** :

- aucune lecture de clients/sites/patrimoine Intranet ;
- aucune réutilisation automatique de données Intranet ;
- aucune colonne `api_*` / `remote_*` dans le schéma Missions ;
- aucune remontée ou synchronisation Missions vers l'Intranet.

Les clients, sites, localisations, équipements, visites, points et documents Missions sont des objets locaux Missions distincts.

## Activation LAB et navigation

Missions est **désactivé par défaut**.

1. **LAB METRA n'est jamais affiché sur l'écran d'accueil.** Son accès se fait uniquement depuis **Paramètres**.
2. Dans Paramètres, l'utilisateur ouvre LAB METRA puis maintient **LAB METRA pendant 2 secondes** pour révéler le réglage Missions.
3. Ce geste ne doit jamais activer Missions : il révèle uniquement son interrupteur.
4. L'utilisateur doit ensuite activer explicitement l'interrupteur **Missions**.
5. Lorsque Missions est désactivé, toutes ses entrées d'interface sont masquées, sans supprimer les données déjà enregistrées.
6. Lorsque Missions est actif, son tableau de bord devient une page du dock et du glissé natif, dans l'ordre **Accueil · Clients · Missions · Réglages** (toucher l'onglet ou glisser depuis Clients ou Réglages). Pendant le geste, le fond, la bulle du dock et le bouton + passent progressivement de l'orange au vert, sur le thread natif (`missionMixRange`). Lorsque Missions est désactivé, la page n'existe pas dans le glissé. Il n'y a pas de bouton Missions permanent sur l'accueil.
7. L'espace Missions possède son propre tableau de bord, sa propre palette verte et sa propre hiérarchie d'information. Il ne doit pas reproduire l'accueil Client/Patrimoine des Visites techniques.
8. Depuis le tableau de bord Missions, glisser vers la gauche ou la droite ramène à Réglages ou à Clients, avec le fondu inverse vert → orange. Les écrans de détail Missions restent en vert fixe.

## Saisie terrain non bloquante

Une visite Mission peut volontairement rester incomplète.

- Les recettes proposent des contrôles/champs, elles ne les imposent pas tous.
- Un champ vide est autorisé.
- L'utilisateur peut quitter une visite et la reprendre plus tard.
- Une visite peut être terminée avec des rubriques non renseignées.
- La progression éventuelle est informative, jamais une condition de sortie.
- Les valeurs `non concerné` et `non vérifiable` ne doivent pas être confondues avec une absence de saisie.

## Points libres

La recette n'est jamais une limite. À tout moment l'utilisateur peut ajouter un Point non prévu.

Types de base :

- réserve ;
- action ;
- demande ;
- contrôle ;
- décision ;
- information.

Cycle générique d'un Point :

- ouvert ;
- en cours ;
- en attente ;
- à contrôler ;
- clôturé ;
- sans suite.

Les qualifications contractuelles telles que `P2`, `P3`, `Hors marché` ou autres restent des qualifications de Point/prestation et ne deviennent pas des types de Mission.

## Règle de séparation avec Visites techniques

Les recettes Missions ne doivent **jamais** recopier automatiquement les points de contrôle de METRA Visites techniques.
Une Mission qui se déroule dans une chaufferie, une sous-station ou sur un équipement déjà connu reste une Mission :
son interface dépend de son objectif (audit, passation, étude, OPR, mesure, expertise...), pas de la trame récurrente du module Visites techniques.

Les composants techniques génériques peuvent être partagés (photo, document, équipement, mesure, export), mais :
- aucun point récurrent n'est injecté ;
- aucun historique Intranet n'est lu ;
- aucune synchronisation Missions ↔ Intranet n'est créée.

Les recettes VMC/CTA spécifiques de Missions restent volontairement différées à ce stade.

## Familles et recettes initiales

Familles documentées :

1. Étude / Audit ;
2. Travaux / Chantier ;
3. Suivi ponctuel ;
4. Campagne / Multi-sites ;
5. Contrôle / Conformité.

Les recettes servent uniquement à proposer les éléments utiles au terrain. Elles doivent rester modifiables et extensibles.

Les types actuellement préparés couvrent notamment : audit énergétique, diagnostic technique, diagnostic ECS, climatisation/PAC, GTB/GTC, diagnostic ciblé, étude de rénovation, AMO/MOE/DET, commissioning, OPR/réception, levée de réserves, passation, contrôle ponctuel d'exploitation, expertise/sinistre, inventaire patrimonial, campagnes de mesures et campagnes multi-sites.

Chaque recette propose trois niveaux adaptatifs :
- **Rapide** : constat essentiel et saisie minimale terrain ;
- **Standard** : mesures, comparaisons et éléments usuels ;
- **Expert** : investigation, hypothèses, calculs, essais et analyse approfondie.

Ces niveaux sont définis par mission/sous-mission et non par un nombre fixe de champs.

## Données persistantes

Le noyau Missions repose sur des identifiants locaux stables et une écriture SQLite immédiate :

- Client Mission ;
- Site Mission ;
- lien Mission/Site ;
- Localisation hiérarchique ;
- Mission ;
- Phase ;
- Visite Mission ;
- Point et historique ;
- Acteur ;
- Équipement ;
- Mesure ;
- Photo ;
- Document ;
- Note ;
- valeurs de trame extensibles.

Un objet saisi ne doit pas dépendre de l'état React d'un écran pour survivre à une fermeture de l'application.

## Performance tablette

- Ne jamais charger une Mission complète par défaut.
- Les listes utilisent uniquement les données nécessaires à l'écran courant.
- Les historiques, documents et médias lourds sont chargés à la demande.
- Les photos doivent pouvoir utiliser miniature / aperçu / original séparément.
- Les écrans d'accueil utilisent des compteurs/résumés SQLite plutôt que le contenu complet.
- Une Mission avec plusieurs centaines de Points doit rester fluide.

## Architecture métier V2

Le schéma v41 ajoute des objets transversaux, indépendants des Visites techniques :
- Volet / axe de Mission ;
- Sujet ;
- Constat factuel ;
- Hypothèse ;
- Décision ;
- Action (responsable, échéance, coût, imputation, progression) ;
- Référence (théorique, contractuelle, documentaire, constructeur, consigne...) ;
- Série de mesures et détails de mesure ;
- Protocole, étape, exécution et résultat d'essai ;
- Document attendu ;
- Validation / VISA ;
- Scénario et actions de scénario ;
- Géométrie Point / Ligne / Polygone (plan ou SIG) ;
- Relation entre équipements pour les synoptiques techniques ;
- Calcul avec formule, entrées et hypothèses ;
- Annotation photo non destructive ;
- Signature ;
- Cycle de vie d'un équipement pendant un projet ;
- Provenance d'une donnée ;
- Profil, sections éditables et sorties de rapport ;
- Historique d'import Excel et conservation brute des sources.

La règle de conception reste : **saisi une fois, réutilisé partout**.

## Import / Export Excel

Toute donnée structurée Missions doit pouvoir **entrer et ressortir via Excel**.

Le classeur canonique METRA Missions est versionné et relationnel. Il contient les données du noyau et du schéma métier V2. Il peut être réimporté afin de restaurer ou fusionner les données par identifiants stables.

Un classeur Excel externe non-METRA peut également être importé. Afin de ne jamais perdre d'information avant mapping :
- toutes les feuilles sont lues ;
- toutes les lignes non vides sont conservées ;
- les formules Excel détectées sont conservées avec la ligne source ;
- le fichier, la feuille et le numéro de ligne restent traçables ;
- les problèmes/doublons/mappings à traiter sont consignés dans le journal d'import.

Le mapping métier progressif d'un classeur externe peut ensuite transformer ces sources en Sites, Équipements, Mesures, Actions, etc. sans perdre la donnée d'origine.

Toute donnée structurée Missions doit pouvoir ressortir sur PC.

L'export Excel est relationnel et lié par identifiants stables. Le format V2 comprend les feuilles cœur ci-dessous, puis les feuilles métier V2 :

- Mission ;
- Clients ;
- Sites ;
- Mission_Sites ;
- Localisations ;
- Phases ;
- Visites ;
- Points ;
- Historique_Points ;
- Point_Acteurs ;
- Acteurs ;
- Equipements ;
- Mesures ;
- Photos ;
- Documents ;
- Notes ;
- Valeurs_Trames.

Les feuilles métier V2 couvrent notamment : Volets, Sujets, Constats, Hypothèses, Décisions, Actions, Références, Séries de mesures, Essais, Documents attendus, Validations, Scénarios, Géométries, Relations d'équipements, Calculs, Annotations, Signatures, Cycle de vie, Provenance, Rapports et journaux d'import.

Les fichiers lourds et images ne sont pas incorporés physiquement dans le classeur ; l'Excel conserve leurs références/chemins.

## Rapports et synthèses

La donnée métier reste la source de vérité ; le texte de rapport est une présentation éditable.
Le schéma prévoit :
- plusieurs profils de rapport ;
- sections ordonnées, masquables et modifiables dans METRA ;
- portée globale / site / bâtiment / installation ;
- sorties Word/PDF et rapports globaux ou individuels ;
- conservation du lien entre contenu généré et données structurées.

## Mesures, calculs et essais

Une valeur peut provenir du terrain, d'un document, de la GTC, d'un compteur, d'une simulation, d'un calcul ou d'une estimation.
Les références sont séparées des mesures afin de permettre :
- théorique ↔ mesuré ;
- contractuel ↔ mesuré ;
- document ↔ terrain ;
- avant ↔ après ;
- campagne précédente ↔ actuelle ;
- comparaison de plusieurs sources.

Les valeurs atypiques sont signalées **À contrôler** ; METRA ne transforme jamais automatiquement un écart mathématique en conclusion technique définitive.

Les calculs enregistrent la formule, les entrées, les hypothèses et le résultat. L'interface utilise une indication compacte de type calculatrice pour ouvrir le détail.

## Plans, géométries et relations techniques

Le noyau prévoit une géométrie générique Point / Ligne / Polygone et un espace de relations entre équipements.
Cela doit permettre progressivement :
- annotations et mesures sur PDF ;
- localisation de réserves et équipements ;
- réseaux tracés ;
- cartographie multi-sites ;
- échanges GeoJSON / SIG ;
- synoptiques cliquables et très visuels ;
- relations telles que UE ↔ UI, production ↔ circuit, automate ↔ sonde/actionneur.

Les traitements lourds doivent rester chargés à la demande afin de préserver la fluidité tablette.

## Fiche Mission modulable

La fiche Mission (`MissionScreen.js`) est une pile de blocs déclarés une seule fois dans `missionSheetRegistry.js` : en-tête et action principale (verrouillés, toujours en tête), puis À traiter, Visites, Progression, Réserves, Avancement multi-sites, Outils épinglés, Mesures récentes, Documents attendus, Indicateurs et Livrables. Un bloc vide se replie en une ligne qui propose l'action pour le remplir.

- **Reprise en un geste** : l'action principale reprend la visite brouillon / en cours la plus récente (`listerReprisesMissions`, `missionSheetQueries.js`) ; l'accueil Missions propose la même carte « Reprendre la visite ».
- **Personnaliser** : bouton de l'en-tête ou appui long sur un titre de bloc. Monter, descendre, compact / détaillé, masquer, « Déplacer vers… » ; aucun glisser-déposer obligatoire (WCAG 2.5.7). Dispositions prêtes Terrain, Bureau, Minimal ; réglage d'usine ; mode gants (cibles de 56 dp).
- **Héritage** : Mission → type → famille → réglage d'usine (`resolveSheetLayout`). « Terminer » enregistre pour cette Mission ou pour toutes les Missions du type ; « Annuler » pendant 6 s. Un bloc ajouté dans une version ultérieure prend sa place par défaut sans réinitialiser la disposition.
- **Outils** : les 26 outils restent accessibles depuis « Tous les outils » (recherche, groupes, étoile pour épingler, 8 au maximum). Les épingles par défaut suivent le parcours recommandé du type. Un outil ouvert 3 fois en 7 jours est **proposé** à l'épinglage (Épingler / Plus tard / Ne plus proposer) : rien ne bouge sans accord.
- **Stockage** : dispositions, usages et mode gants vivent dans la base de préférences d'interface (`uiPrefs.js`, via `missionSheetStore.js`) : aucune migration de la base métier, lecture synchrone, jamais exportés dans un Excel, un ZIP ou un rapport.
- **Tests** : `tests/missionSheetLayout.test.mjs` (37 types, héritage, édition, suggestions) et `tests/missionSheetDb.test.mjs` (requêtes sur base migrée complète, préférences).

## Missions à la carte

- **Briques** : chaque Mission part des outils de son type (`getMissionCapabilities`) puis peut **ajouter** un outil d'un autre type ou **retirer** ceux qu'elle n'utilise pas (« Tous les outils » › « Ajouter ou retirer des briques »). Seule la différence est stockée dans `missions.modules_json` (migration 052, additive) ; une brique retirée disparaît de la fiche, des outils et des épingles, ses données restent en base. La colonne suit l'Excel complet et le ZIP (export `SELECT *`, import par colonnes connues).
- **Modèles** : « Enregistrer comme modèle » (Personnaliser › Ajouter et régler) garde type, briques et disposition dans `mission_models`. À la création, « Partir d'un de mes modèles » applique le tout ; les données d'une Mission ne sont jamais copiées.
- Tests : `tests/missionModules.test.mjs`.

## Trames maison, listes, modèles Word et partage

- **Constructeur de trames** (`MissionFormBuilderScreen`, moteur pur `missionFormEngine.js`) : texte, texte long, nombre (unité, seuils, décimales), date, oui/non, choix unique ou multiple (saisis ou liste de référence), avis Conforme / À surveiller / Non conforme / Sans objet, photos (`capturerPhotoMission`), calcul (`{clé}`, + − × ÷, min, max, abs, round, sqrt ; aucune évaluation de code), titre de section. Pas de champ GPS : la permission de localisation est bloquée dans la version Play. Obligatoire, aide, condition « afficher si » sur un champ placé au-dessus. Une fiche par Mission, site, local, équipement, ou fiches libres. Les erreurs de conception sont signalées sans bloquer.
- **Saisie** (`MissionFormFillScreen`) : enregistrement automatique à chaque modification (règle 10), conditions et calculs en direct, seuils et champs obligatoires signalés sans bloquer. « Terminer » crée une réserve (`mission_points`, `source_type='form_entry'`) pour chaque avis non conforme qui le demande, une seule fois.
- **Versions** : modifier les champs d'une trame incrémente sa version ; une fiche garde ses valeurs et la version avec laquelle elle a été remplie. Une trame déjà remplie est archivée, jamais supprimée.
- **Listes de référence** (`mission_ref_lists`) : saisies ou importées d'une colonne Excel, utilisées par les champs « choix ».
- **Modèles Word à balises** (`docxTemplateEngine.js`, `missionTemplateContext.js`) : `{{mission.nom}}`, répétitions `{{#reserves}}…{{/reserves}}` (ligne de tableau répétée), `{{^liste}}` si vide, `{{#trame_<nom>}}{{<clé>}}{{/trame_<nom>}}`. Les balises coupées par Word sont recollées. Corps, en-têtes et pieds de page.
- **Exports** : feuilles 68 à 71 de l'Excel complet (réimportables, schéma v43 inchangé), un onglet par trame dans l'Excel client. Correctif : les feuilles 66-67 (campagnes) n'avaient pas de requête d'export, ce qui faisait échouer l'Excel complet et le ZIP.
- **Partage par fichier** (`missionPackCore.js`) : un `.metra.json` contient trames, listes, modèles de Mission et modèles Word, jamais de données de Mission. À l'import rien n'est écrasé : doublons ignorés, homonymes renommés « (importé) », liens recâblés.
- **Suivi de travaux (05/12/2026)** : champ **Tableau à lignes** (6 colonnes au plus : texte, nombre, pourcentage, choix ; lignes prévues, par exemple les lots). Pourcentage en un toucher (0, 25, 50, 75, 100) ou au clavier. Une ligne de lot prévue mais jamais renseignée reste vide (ni progression, ni export). Export lisible (« CVC · Avancement 40 % ; … »), et liste `{{#<clé>_lignes}}…{{/<clé>_lignes}}` pour une ligne de tableau Word par ligne saisie.
- **Reprendre la fiche du …** : sur une fiche vide, un bouton reprend la fiche précédente de la même trame et de la même cible (`queryPreviousEntry`). Sont repris : textes, nombres, choix, oui/non et tableaux. Ne sont jamais repris : la date, les photos et les avis, qui sont des constats du jour, ni les réserves. Chaque champ repris est marqué « à revoir » jusqu'à modification ou « Inchangé ». Dans un tableau, l'ancien pourcentage s'affiche à côté (« avant 40 % »).
- **Modèle « Suivi de travaux · compte rendu de chantier »** (premier de « Partir d'un exemple ») : avancement par lot, planning, sécurité et qualité (réserves), décisions et actions, points abordés, prochaine visite, photos.
- Migration 053 (additive). Tests : `tests/missionForms.test.mjs`, `tests/missionExcelRoundtrip.test.mjs`, `tests/missionSuiviTravaux.test.mjs`.

## Validation minimale

Avant fusion d'une évolution Missions, vérifier au minimum :

- Missions absent et OFF sur installation neuve ;
- LAB METRA absent de l'accueil et accessible depuis Paramètres uniquement ;
- déverrouillage LAB 2 secondes sans activation automatique ;
- activation/désactivation persistante ;
- swipe accueil → Missions uniquement si la fonctionnalité est active ;
- tableau de bord Missions visuellement et fonctionnellement distinct des Visites techniques ;
- création d'un brouillon partiel ;
- création d'une visite avec champs vides ;
- reprise après fermeture/redémarrage ;
- ajout d'un Point non prévu ;
- isolation totale vis-à-vis de l'Intranet ;
- migration depuis schema 39 ;
- base neuve schema 41 ;
- migration schema 40 → 41 ;
- import du classeur canonique complet ;
- import d'un classeur Excel externe avec conservation brute des lignes/formules ;
- export Excel structuré ;
- listes longues / fonctionnement hors connexion ;
- compilation Android lorsque la PR est prête à fusionner.

## Corrections après essai sur tablette (02/12/2026)

Essai complet de l'onglet sur Galaxy Tab S6 Lite (Android 16, version Play) avec une Mission de test.

- **Exports** : l'Excel client et le dossier ZIP échouaient pour toute Mission avec un site (`no such column: s.reference`, la colonne est `code`). La mémoire « visite précédente » lisait une table inexistante (`mission_visit_values` au lieu de `mission_template_values`). Le test `tests/missionSqlSchema.test.mjs` prépare désormais toutes les requêtes SQL littérales des modules Missions sur une base migrée.
- **Saisie** : les champs de la trame de visite s'enregistrent au fil de la frappe (600 ms) et au démontage de l'écran ; « Retour » pendant la saisie ne perd plus rien (règle 10).
- **Clavier (Android 15+ bord à bord)** : `adjustResize` ne redimensionne plus la fenêtre. `keyboardInset.js` mesure le recouvrement réel et remonte les feuilles du bas (`KeyboardOverlay`, `BottomSheet`) et les écrans Missions plein écran.
- **Navigation** : après création, la fiche remplace le formulaire (`navigation.replace`) ; « Retour » ne ramène plus à « Nouvelle Mission ».
- **Libellés** : `missionLabels.js` traduit les codes stockés (types, statuts, phases, sources) dans les écrans et le rapport ; dates en jj/mm/aaaa.
- **Rapport** : une section « Trame · … » par trame remplie ; les sections jamais retouchées suivent les données à chaque export ; bouton « Aperçu » ; noms de fichiers lisibles (`Rapport_<Mission>_<date>_<heure>`).
- **Progression** : démarrer une visite termine la préparation et active la phase terrain ; terminer la visite termine la phase terrain. Un choix fait à la main dans Workflow n'est jamais écrasé.
- **Calculs** : plus de « prérempli » à 0 sans équipement ; ΔT, températures et débits repris des trames et des mesures.
- **Ergonomie** : texte ≥ 12 dp, pictogrammes à la place des emoji, outils épinglés en pleine largeur sur tablette, visite listant ses mesures et photos avec « Terminer la visite » en bas.

## Vocabulaire de la Mission (migration 054)

- Table additive `mission_vocabulary` : niveaux et zones (`location_kind`), objets (`object_type`), états (`object_state`), pour une Mission ou partout.
- Une entrée de même clé renomme, recolore, change le pictogramme ou masque une valeur intégrée ; une clé nouvelle (`u_…`) ajoute une valeur. Les colonnes libres existantes ne sont jamais réécrites : une valeur masquée reste lisible là où elle sert.
- Recettes proposées pour « Réseau de chaleur enterré » (tranchée, regard, soudure, vanne ; à poser, posé, testé, remblayé) et « Nouvelle chaufferie ».
- Accès : fiche Mission › Personnaliser › Vocabulaire ; « + Nouveau niveau ou zone » dans Patrimoine ; « + Mes objets » et « + Mes états » dans l'Inventaire.

## Vue d'ensemble (lot 2, première vue)

- Outil « Vue d'ensemble » (`MissionOverviewScreen`, disponible pour toutes les Missions, épinglé d'office pour réseau enterré et chaufferie neuve) : constellation Mission → sites → zones → objets, dessinée automatiquement (`missionOverviewLayout.js`, module pur testé).
- Statut le plus grave remonté de l'objet à la Mission (état de l'objet selon le vocabulaire, points ouverts, réserve urgente = bloquant).
- Toucher = fiche modifiable sur place : renommer (site, zone, objet), niveau de la zone, état de l'objet, ajouter une zone ou un objet, dupliquer, supprimer (objet seulement s'il ne porte aucune preuve ; zone avec confirmation), ouvrir la fiche complète.
- Glisser = déplacer, avec « Annuler » ; flèches dans la fiche pour déplacer sans glisser ; « Remettre en automatique » par élément ou pour tout le dessin. Les positions posées à la main sont des préférences d'affichage (uiPrefs), jamais exportées ni écrasées par le dessin automatique.
- Au-delà de 60 éléments, les objets se regroupent dans leur zone (badge +n).

## Tracé de réseau (lot 2, migration 055)

- Outil « Tracé de réseau » (`MissionNetworkScreen`), proposé d'office pour « Réseau de chaleur enterré », ajoutable à toute Mission par les briques (capacité `network`).
- Chaque nœud (sous-station, regard, vanne, coude, purge) et chaque tronçon est une zone de la Mission : points, photos, mesures et visites s'y rattachent ; la table additive `mission_network_trace` porte l'ordre, la longueur, le DN, la profondeur, l'état, la pression et le résultat d'essai.
- Tracé à l'échelle des longueurs, couleur = état du tronçon (vocabulaire), rouge si essai non conforme ; profil en long avec points bas repérés ; en-tête : longueur totale, mètres par état, essais non conformes.
- Toucher = fiche modifiable ; prolonger, couper un tronçon en deux (regard au milieu, longueur partagée), supprimer un nœud (la longueur rejoint le tronçon voisin ; points, photos et mesures restent dans la Mission).
- Exports : feuilles `72_Vocabulaire` et `73_Trace_Reseau` de l'Excel complet (réimportables, donc dans le ZIP) ; section « Réseau · tronçons et regards » du rapport.

## Chaufferie vivante (lot 2)

- Outil « Chaufferie vivante » (`MissionPlantScreen`), proposé d'office pour chaufferie neuve, diagnostic chaufferie et mise en service ; ajoutable à toute Mission (capacité `plant`).
- Aucune table nouvelle : symboles = équipements de la Mission, tuyaux = `mission_equipment_relations`, valeurs = dernières mesures de chaque équipement ; pictogramme dans `properties_json.plantIcon`. Positions et valeurs affichées = préférences d'affichage (uiPrefs).
- Dessin automatique dans le sens de l'eau (production à gauche), sondes à côté de ce qu'elles mesurent ; flux animés départ / retour (coupés si « réduire les animations ») ; alerte rouge si l'état est bloquant ou si une mesure est à contrôler.
- Toucher = fiche : renommer, pictogramme, état, valeurs à afficher sur le schéma, ajouter une mesure (rattachée à l'équipement, donc au rapport et à l'Excel), relier / retirer une liaison, dupliquer, supprimer (seulement sans preuve), fiche complète. Glisser, flèches, « Remettre en automatique », palette pour ajouter un symbole.

## Plan à épingles (lot 2)

- Outil « Plan à épingles » (`MissionPinBoardScreen`), d'office pour la famille Travaux / Chantier et Contrôle / Conformité, ajoutable partout (capacité `pinBoard`). Aucune migration : épingle = annotation de plan reliée à un point (`linked_entity_type='point'`).
- Appui long sur le plan = poser une réserve à cet endroit (annotation + point + action, comme dans l'outil Plans). Couleur = statut ; rouge si ouverte et urgente.
- Levée en deux temps : « Levée déclarée par l'entreprise » (statut `to_check`), puis « Valider la levée » ; sans photo « après », la validation propose de la prendre ou demande une confirmation explicite. Photos avant / après rattachées au point, historique des statuts, « Annuler » après chaque changement.
- Glisser une épingle la déplace (annotation et géométrie alignées, Annuler) ; filtres par statut et par entreprise ; plusieurs plans.

## Frise du dossier (lot 2, migration 056)

- Outil « Frise du dossier » (`MissionTimelineScreen`), proposé à toute Mission (capacité `timeline`). Une seule ligne de temps : phases, visites, jalons / objectifs, courbe des réserves ouvertes et levées (cumul), trait « aujourd'hui ».
- En tête, une phrase dit si le dossier avance, stagne (rien depuis 21 jours avec des réserves ouvertes), si les réserves montent ou si un jalon est dépassé.
- Étirer une phase par un bord change ses dates, la glisser la décale, la toucher la renomme ou change son statut ; une phase sans date prend celles de ses visites (barre en pointillé), sinon elle est « à placer » d'un toucher. Toucher une visite l'ouvre. Appui long sur la ligne des jalons pose un jalon ; « Objectif » fixe un nombre maximal de réserves ouvertes à une date. Glisser un jalon change sa date. Toucher la courbe lit le nombre de réserves ce jour-là. Chaque geste propose « Annuler ».
- Table additive `mission_milestones` (kind `milestone` / `objective`, `due_date`, `target_open`, `done_at`), CASCADE avec la Mission ; feuille Excel `74_Jalons` (réimportable, donc dans le ZIP).

## Météo du dossier (lot 2)

- Outil « Météo du dossier » (`MissionWeatherScreen`), proposé à toute Mission (capacité `weather`). Le résumé qu'on montre au client ou au chef : un ciel (beau temps, éclaircies, averses, orage) et ses raisons, puis les indicateurs, tous calculés à l'ouverture depuis la base locale, sans réseau.
- Indicateurs : avancement (valeur « Avancement estimé (%) » des trames, écart depuis la visite précédente ; sinon selon les phases), réserves ouvertes (dont bloquantes, levées cette semaine), mesures hors plage (dernière valeur de chaque mesure), prochaine étape (action ou réserve à l'échéance la plus proche, sinon jalon ou phase), actions en retard, documents attendus, prochain jalon, visites.
- Toucher un chiffre ouvre la liste qui le compose, avec « Ouvrir l'outil ». « Personnaliser » choisit les indicateurs, leur ordre et leurs objectifs (préférence d'affichage par Mission, rien en base) ; le ciel se calcule sur les indicateurs affichés. « Partager le résumé » donne un texte prêt pour un courriel ou Teams.
- Le compte rendu reprend la météo en tête (section `meteo`, juste après le contexte, mêmes indicateurs dans le même ordre).

## Sorties de visite (lot 3)

- « Terminer la visite » ouvre l'écran « Sorties de visite » (`MissionVisitOutputsScreen`, capacité `outputs`), aussi accessible depuis la Mission avec le choix de la visite ou de toute la Mission. En un geste :
  - compte rendu PDF de cette visite seule, avec ses photos (`missionVisitReport.js`, HTML imprimé par expo-print) ; pour toute la Mission, le rapport complet existant ;
  - modèle Word maison rempli avec cette seule visite (`genererDepuisModeleWord(..., { visitId })` : constats, mesures, fiches de la visite) ;
  - texte propre pour un courriel ou Teams (constats, mesures hors plage, actions, nombre de photos) ;
  - photos renommées `Site_Local_Constat_[avant|apres]_AAAA-MM-JJ.jpg` (suffixe `_2`, `_3` si deux photos auraient le même nom), en ZIP ;
  - données propres en CSV (ZIP) ;
  - lignes ajoutées à « Mon tableau Excel ».
- Données propres partout (`missionCleanData.js`) : une ligne par élément (réserves et points, actions, mesures, valeurs de trames, photos, visites). Les colonnes sont stables et en français, les dates au format jj/mm/aaaa, la valeur et l'unité sont dans deux colonnes. L'identifiant est fixe et le nom de la photo figure dans la ligne. Le CSV utilise le séparateur `;`, la virgule décimale et un BOM UTF-8 ; il s'ouvre tel quel dans Excel FR, Power BI, Access ou SharePoint.

## Mon tableau Excel (lot 3, migration 057)

- Outil « Mon tableau Excel » (`MissionMyTablesScreen`, capacité `myTables`). On importe une fois son classeur de suivi (.xlsx ou .xlsm), puis on choisit trois choses : la feuille, la ligne d'en-têtes et ce que représente chaque ligne (réserve, action, mesure…). Ensuite, on touche chaque colonne pour choisir la donnée METRA qui y va. Une association est proposée d'après les libellés.
- Chaque visite, ou toute la Mission, ajoute ses lignes à une copie propre à la Mission (`mes-tableaux/<id>/<missionId>.xlsx`). Le classeur d'origine reste intact.
- Le classeur est modifié dans son XML (`missionMyTable.js`), ce qui garde la mise en forme, la largeur des colonnes, les autres feuilles et les tableaux Excel (leur plage est étendue).
  - Une nouvelle ligne reprend le style de la dernière ligne remplie, y compris dans les colonnes non associées. Elle réutilise une ligne vide déjà formatée et recopie, décalées, les formules de la ligne modèle.
  - Une formule existante n'est jamais écrasée.
  - Une date va dans une colonne de dates sous forme de vraie date Excel.
  - Avec une colonne « Identifiant », un second envoi met à jour la ligne au lieu de la dupliquer.
- L'association est rangée dans le classeur, dans la propriété personnalisée `METRA_association`. « Partager le modèle » envoie le classeur vide avec son association, et un collègue qui l'importe la retrouve. « Reprendre une version » remplace la copie de la Mission par un fichier retouché sur PC.
- La table additive `mission_my_tables` est globale. Elle contient le libellé, le type de lignes, le fichier modèle, la feuille, la ligne d'en-têtes, la clé et l'association.
