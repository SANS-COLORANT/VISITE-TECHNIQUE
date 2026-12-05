# METRA — Historique des builds AAB

État réel : « compilé » ne veut pas dire « qualifié ». Une colonne
« qualifié » à `oui` signifie que les scénarios émulateur du job
`qualify-restore` ont réussi sur l'AAB signé exact.

| Run | Date | Branche | Commit | Résultat | Qualifié | Artefact / remarque |
|---|---|---|---|---|---|---|
| #85 | 2026-12-04 | feat/metra-missions-home-ux-20261202 | 9c957e5 | succès | non (job ignoré) | METRA-PlayStore-AAB-85, 68,1 Mo ; QA APK 68,5 Mo |
| #84 | 2026-12-04 | feat/metra-missions-home-ux-20261202 | 8f7e521 | échec | — | étape « Upgrade Expo to API36 » (résolution des dépendances au build) |
| #83 | 2026-12-03 | feat/metra-missions-home-ux-20261202 | 8306cb1 | succès | non | |
| #82 | 2026-12-03 | feat/metra-missions-home-ux-20261202 | 6708700 | échec | — | |
| #81 | 2026-12-03 | feat/metra-missions-home-ux-20261202 | 0aa3391 | échec | — | |
| #70 | 2026-12-01 | fix/metra-premium-android-20261201 | 9b774af | échec | — | |
| #86 | 2026-12-04 | fix/metra-continuous-c1-20261204 | fcdb378 | AAB signé | non | scénarios : pilotage OK ; recovery, interface, report, report-premium, bulk, missions en échec ; roundtrip en cours |
| #87 | 2026-12-04 | fix/metra-continuous-c1-20261204 | e16eee2 | AAB signé | non | OK : pilotage, missions, interface. Échecs : roundtrip, bulk, recovery (fixture : manifeste « schemaVersion 51 » en dur, corrigé `8ee3afa`) ; report (écran de configuration non détecté) ; report-premium (processus absent au démarrage) |
| #88 | 2026-12-04 | fix/metra-continuous-c1-20261204 | 8ee3afa | AAB signé | non | OK : roundtrip, bulk, recovery (correctif fixtures confirmé), pilotage, missions. Échecs : report et report-premium (tap sur le titre non cliquable de la carte « Créer un rapport », corrigé `2356b44`) ; interface (balayage vers Clients sans effet, banc corrigé `2356b44`) |
| #91 | 2026-12-04 | fix/metra-continuous-c1-20261204 | 6bb3958 | AAB signé | non | 6/8 : seuls report et report-premium échouent (sans le correctif `2356b44`, attendu) |
| #100 | 2026-12-04 | fix/metra-continuous-c1-20261204 | c8e9c77 | AAB signé | non | OK : pilotage, missions, bulk. report/report-premium : export PDF > 30 min ; interface, roundtrip : « app process missing » intermittent ; recovery : option hors écran. Diagnostics ajoutés |
| #101 | 2026-12-05 | fix/metra-continuous-c1-20261204 | 16138ae | AAB signé | non | OK : recovery, bulk, missions. report : OutOfMemoryError à l'écriture base64 du PDF (défaut app, corrigé) ; report-premium : `File` undefined après la migration CI (défaut app, corrigé) ; pilotage : détection de processus du banc ; interface : balayage non reçu ; roundtrip : accueil absent après import v1 (diagnostic ajouté) |
| #102 | 2026-12-05 | fix/metra-continuous-c1-20261204 | 4f798c4 | AAB signé | non | 5/8 : report (export 450 photos confirmé), interface, pilotage, bulk, missions OK. roundtrip : erreur de démarrage SQLite « SharedObject … valid id » (défaut app, corrigé) ; recovery : processus disparu au lancement ; report-premium : dialogue Documents non validé par le banc (corrigé) |
| #103 | 2026-12-05 | fix/metra-continuous-c1-20261204 | c6631e8 | AAB signé | non | 5/8 : recovery (premier passage depuis #91), interface, pilotage, bulk, missions OK. roundtrip : plus d'erreur de démarrage, arrêt sur le champ mot de passe (banc) ; report et report-premium : dialogue d'accès Documents non fermé par le banc |
| #104 | 2026-12-05 | fix/metra-continuous-c1-20261204 | 54f4520 | AAB signé | non | 5/8 : recovery, interface, pilotage, bulk, missions OK. report/report-premium : erreur du banc (regex) ; roundtrip : course dans SharedObjectRegistry d'expo-modules-core (rétroportage expo/expo#50939) |
| #105 | 2026-12-05 | fix/metra-continuous-c1-20261204 | 66081b7 | AAB signé | non | **7/8** : roundtrip (rétroportage confirmé), report, recovery, interface, pilotage, bulk, missions OK. report-premium : appuis sur ALLOW sans effet (dialogue masqué ?) |
| #106 | 2026-12-05 | fix/metra-continuous-c1-20261204 | 102e14e | AAB signé | non | 4/8 : régression du banc (Retour sur fausse détection du clavier) ; bulk : faux « process missing » (délai pidof) ; recovery : processus absent intermittent |
| #107 | 2026-12-05 | fix/metra-continuous-c1-20261204 | 2df7c05 | AAB signé | non | 6/8 : seuls report et report-premium échouent ; cause : capture d'écran périmée relue par le banc (dialogue fantôme), corrigée |

Liens : `https://github.com/SANS-COLORANT/VISITE-TECHNIQUE/actions/runs/<id>`
(run #85 : 47316771230 ; run #84 : 47314714758 ; run #86 : 47422770730 ; run #87 : 47425931583 ; run #88 : 47430196235 ; run #91 : 47433578182 ; run #100 : 47437450212 ; run #101 : 47445411283 ; run #102 : 47450437265 ; run #103 : 47457281191 ; run #104 : 47463813268 ; run #105 : 47466963129 ; run #106 : 47472476230 ; run #107 : 47477118476).

## Numérotation

`versionCode = 1 800 000 000 + 100 × run + tentative` (étape « Stamp version
code »). Le run #86 donnera 1 800 008 601.
