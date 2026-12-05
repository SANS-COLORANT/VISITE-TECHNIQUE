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

Run #101 (`16138ae`) : recovery, bulk, missions OK.
- report : **défaut réel de l'application**. Après 316 s, l'export échoue :
  `OutOfMemoryError: Failed to allocate a 69707512 byte allocation` dans
  `ExponentFileSystem.writeAsStringAsync`. Le PDF de 450 photos passait en
  une seule chaîne base64 (≈ 70 Mo) par le pont Java (tas 192 Mo).
  Corrigé : `reportFileIo.js` lit et écrit le PDF par blocs de 1 Mo avec
  l'API `File` d'expo-file-system ; la copie vers Documents passe par la
  copie native en flux `MetraPdf.copyReportToDocument` (taille vérifiée).
- report-premium : **défaut réel de l'application**. « Cannot read property
  'prototype' of undefined ». Cause : l'étape CI
  `migrate_expo_54_legacy_filesystem.py` réécrivait aussi
  `import { File } from 'expo-file-system'` en `/legacy`, qui n'exporte pas
  `File` : `new File(uri)` recevait `undefined`. Le rapport premium ne
  pouvait donc pas s'enregistrer sur Android depuis `acf9fd5`. Corrigé : la
  migration ne réécrit plus que les imports `import * as X`.
- report, report-premium : le dialogue Android « Allow METRA to access files
  in Documents? » restait seul à l'écran ; le banc ne touchait « Allow »
  qu'après « Use this folder ». Banc corrigé (bouton dont le texte entier est
  Allow / Autoriser).
- pilotage : « app process missing » alors que `STARTUP-DIAG` montre le
  processus METRA dans `ps -A`. Défaut du banc : `pidof` et
  `ps -o NAME` le manquent. Le banc lit maintenant la dernière colonne de
  `ps -A`.
- interface : « matrix did not scroll » (passait en #91, même code de
  matrice). Le banc balaie jusqu'à 12 fois, jusqu'à ce que la première ligne
  sorte de l'écran ; l'assertion est inchangée.
- roundtrip : toutes les étapes principales passent (mise à jour en place,
  AES, mauvais mot de passe, ZIP corrompu). Échec « home unavailable » au
  relancement après l'import de l'ancienne sauvegarde v1. L'annotation
  tronquée à 4 Ko cachait l'écran. Le banc publie maintenant `HOME-DIAG`
  (dernières lignes du journal) et des lignes de sortie raccourcies.
  Cause encore inconnue : à confirmer au prochain run.

Run #102 (`4f798c4`) : 5/8. report, interface, pilotage, bulk, missions OK.
- report : l'export de 450 photos réussit. Le correctif mémoire est confirmé
  sur émulateur.
- roundtrip : **défaut réel de l'application** au démarrage. Écran « Erreur de
  démarrage » : `NativeDatabase.prepareAsync` rejeté, « Cannot convert
  provided JavaScriptObject to the SharedObject, because it doesn't contain
  valid id ». Cause probable : un démarrage dont l'ouverture SQLite échoue
  après `openDatabaseAsync` laissait la connexion native dans le cache
  d'expo-sqlite. L'essai suivant recevait cet objet natif en cache, dont
  l'objet JS avait disparu, et l'erreur d'origine était masquée. Corrigé :
  connexion neuve (`useNewConnection`) et fermeture après un échec. L'erreur
  d'origine sera visible si elle se reproduit.
- recovery : processus disparu juste après le premier lancement (plantage
  natif possible). Même mécanisme suspecté ; à confirmer au prochain run.
- report-premium : le dialogue « Allow METRA to access files in Documents? »
  est resté 25 min à l'écran. Le banc ne lisait que l'attribut `text` du
  bouton ; il lit aussi `content-desc`.

Run #103 (`c6631e8`) : 5/8. recovery, interface, pilotage, bulk, missions OK.
- recovery passe : plus de processus disparu au démarrage depuis le
  correctif SQLite (un seul run, à confirmer).
- roundtrip : plus d'« Erreur de démarrage ». Arrêt plus loin : champ mot de
  passe de restauration absent, lu avant la fin du fondu de la feuille. Le
  banc attend le champ jusqu'à 15 s et publie l'écran sinon.
- report et report-premium : le dialogue « Allow METRA to access files in
  Documents? » reste 25 min à l'écran (report passait en #102). L'appui du
  banc ne le ferme pas, ou le dialogue revient. Le banc publie désormais
  chaque appui (`STORAGE-TAP` : élément, coordonnées, écran après) et
  essaie Tab puis Entrée seulement si le bouton Allow a le focus.

Run #104 (`54f4520`) : 5/8. recovery (2e passage), interface, pilotage, bulk, missions OK.
- report, report-premium : défaut du banc introduit en `54f4520` (expression
  régulière `r"d+"` au lieu de `r"d+"`, perte de la barre oblique).
  Corrigé. Point utile : le banc trouvait bien le bouton ALLOW à chaque tour.
- roundtrip : l'erreur SharedObject revient, sur le 2e argument
  (`NativeStatement`), après une restauration AES réussie puis un
  remplacement de base. Ce n'était donc pas seulement la connexion en cache.
  **Cause trouvée dans expo-modules-core 3.0.30 (SDK 54)** :
  `SharedObjectRegistry.toNativeObject` lit sa table sans le verrou que
  prennent `add` et `delete` sur d'autres fils. Une lecture pendant un
  redimensionnement manque un objet vivant. Corrigé en amont par
  expo/expo#50939 (expo-modules-core 58.x), absent du SDK 54. Rétroporté par
  le plugin `plugins/withMetraSharedObjectRegistryFix.js` au prebuild :
  les deux lectures passent sous `synchronized(this)`, rien d'autre ne
  change, et la construction s'arrête si le fichier a une forme inconnue.
  Le correctif `c6631e8` reste utile (pas de connexion laissée ouverte).

Run #105 (`66081b7`) : **7/8**. roundtrip passe pour la première fois depuis
#91 : le rétroportage expo/expo#50939 est confirmé sur émulateur. report
passe (450 photos). recovery, interface, pilotage, bulk, missions OK.
- report-premium : `STORAGE-TAP` montre un bouton ALLOW
  `android.widget.Button`, cliquable, activé, aux bonnes coordonnées ;
  l'écran ne change pas après chaque appui et le bouton ne prend jamais le
  focus clavier. Hypothèse : une fenêtre couvre le dialogue (clavier resté
  ouvert après les champs du PDF mis en forme), et Android ignore les appuis
  sur une fenêtre masquée. Le banc publie maintenant la pile des fenêtres
  (`STORAGE-WINDOWS`) et ferme le clavier s'il est ouvert.

Run #106 (`102e14e`) : 4/8, **régression causée par le banc**.
- report, report-premium : la détection du clavier (`dumpsys input_method`)
  a dit « ouvert » alors qu'il ne l'était pas ; Retour a fait remonter le
  sélecteur de dossier jusqu'à la racine (« Can’t use this folder »).
  Les deux appuis sur Retour sont retirés. Le banc publie toujours la pile des
  fenêtres et essaie un appui maintenu sur ALLOW.
- bulk : « app process missing » alors que `ps -A` montre METRA vivant. Un
  `pidof` trop lent (35 s) sautait la lecture de `ps -A`. Chaque lecture a
  maintenant son propre délai court.
- recovery : processus démarré puis absent, sans erreur fatale dans le
  journal. Passait en #103, #104, #105 ; intermittent, à surveiller.

Run #107 (`2df7c05`) : **6/8**. recovery, bulk, roundtrip, interface, pilotage,
missions OK. Seuls report et report-premium échouent.
- **Cause trouvée (banc, pas l'application)** : `STORAGE-WINDOWS` ne montre
  aucune fenêtre DocumentsUI, seulement METRA, le clavier et le lanceur. Le
  dialogue « Allow METRA… » était fermé depuis longtemps. `uiautomator dump`
  échoue pendant que l'écran de progression du rapport s'anime, et le banc
  relisait alors l'ancien `/sdcard/metra_ui.xml`. Les appuis destinés à ce
  dialogue fantôme tombaient sur l'écran de génération de METRA. Les runs
  #101 à #107 étaient touchés. Corrigé : le fichier est supprimé avant chaque
  capture ; une capture ratée est vide.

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
