# MINI-CHAUFFERIE — contrat de visite et conservation des données

## Problème corrigé

La préparation Intranet MINI-CHAUFFERIE était acceptée comme une visite ICPE,
mais son export utilisait les correspondances génériques ICPE. Les 113
critères MINI ont des rubriques et des contrôles propres. Les noms génériques
comme « Type », « Emplacement » ou « Contrôle (1/an) » ne permettent pas de
retrouver une destination sûre. Les validations échouaient avant la mise en
file de l'envoi, et le bilan client conservait seulement leur première ligne.

## Reconnaissance et stockage

- `miniChaufferieIntranet.js` reconnaît le nom MINI-CHAUFFERIE normalisé, jamais
  un identifiant numérique distant seul. Les IDs envoyés restent ceux de la
  préparation réellement figée pour la visite.
- Le contrat définit chaque chemin catégorie / rubrique / critère et son
  `avisApplicable`. Une branche inconnue, un chemin dupliqué ou un type d'avis
  modifié restent bloquants. Un sous-ensemble non vide de branches connues
  n'invente pas les branches absentes.
- `visitTrameContext.js` ajoute les 21 champs spécifiques au formulaire de la
  visite. `trame_id=icpe_v1` et le registre global restent inchangés. Aucun
  changement de schéma SQLite n'est nécessaire.
- Le contexte vient des provenances de la visite : rattachement d'envoi,
  préparation ou historique importé. Une référence Intranet réelle a priorité
  sur le marqueur d'un import Excel ou d'une copie locale. Tout reste lisible
  hors connexion.
- Les caches de progression distinguent `variantKey`, même pour deux visites
  portant le même identifiant local de trame.

## Correspondances métier

| Donnée MINI | Conservation dans METRA |
| --- | --- |
| Informations déjà compatibles | Clés ICPE existantes |
| Bâtiments, logements et surface | Texte MINI dédié ; les anciennes saisies ICPE sont conservées avec leur libellé, sans déduire une surface |
| Coupure gaz et coupure électrique | Deux rubriques distinctes, y compris « Coffret » et « Verre dormant » |
| Désemboueur, disconnecteur et contrôles annuels MINI | Champs supplémentaires avec coordonnées propres |
| Index de compteurs | Lignes actuelles de `compteurs`, indépendantes des avis |
| Avis des compteurs énergie, ECS et appoint | Contrôles supplémentaires MINI, sans modification de l'index |
| Températures | Valeur dans `champs_visite`, avis et observation dans `controles_visite` |
| Température extérieure MINI | Champ de mesure visible et contrôle indépendant ; aucun prélèvement arbitraire dans le premier réseau |
| Réseaux | Cinq cases MINI ; les réseaux supplémentaires partagent la dernière case avec leur nom et leurs paramètres |

Les anciennes unités absentes peuvent être retrouvées uniquement dans une
destination canonique explicitement typée, comme un index ECS en m³. Une unité
explicitement saisie garde priorité. Les kWh sont convertis en MWh dans la
copie envoyée, sans modifier SQLite. Une cuve fioul ou un index sans unité
sûre ne devient jamais un compteur gaz en m³.

Une mesure égale à zéro est conservée. Un champ explicitement effacé reste
vide même si un ancien commentaire contient encore un nombre. Les commentaires
qui ne sont pas des mesures restent des observations, sans créer un faux index.

## Envoi et import

L'export MINI utilise exclusivement le contrat explicite. Tous les critères
présents dans la préparation sont envoyés avec leurs IDs exacts. La politique
existante des avis vides reste inchangée : S.O sur le fil Intranet, aucun avis
fabriqué dans la base locale.

Les valeurs et contrôles ICPE supplémentaires, relevés individuels et unités
non représentables dans une case MINI sont conservés dans les notes de visite,
groupés par rubrique. Les limites serveur de longueur, de nombre de notes et
de taille de requête restent contrôlées ; aucune donnée n'est supprimée pour
contourner ces limites.

Les imports MINI utilisent les mêmes coordonnées métier. Les métadonnées
`visiteSourceId` expriment la provenance, sans effacer une dernière valeur
connue. Une préparation rejouée ne remplace pas une saisie locale ou un
effacement explicite. Les photos gardent le critère associé au contrôle, y
compris les avis MINI des compteurs et les anciens alias de stockage ; une
photo sans correspondance reste une photo de visite.

Le bilan client conserve tous les motifs de validation et toutes les violations
serveur. Le résumé reste court ; « Voir le bilan détaillé » et le partage
fournissent le texte complet, sans copier les objets HTTP ou les identifiants
d'authentification.

## Exports et reprises

Le modèle commun des rapports PDF/Word et le mode photo lisent la définition
contextuelle. Le complément MINI n'apparaît pas sur une visite ICPE ordinaire.

L'export Excel conserve le modèle officiel ICPE et ajoute une feuille
`MINI_CHAUFFERIE_METRA` versionnée : section, champ, type, valeur, avis et
commentaire. L'import vérifie les identités, types, avis et doublons avant toute
écriture. Un marqueur de provenance permet de retrouver le formulaire MINI
après l'import. Aucun classeur officiel MINI absent du dépôt n'est inventé.

Les copies locales conservent uniquement le marqueur de formulaire nécessaire,
sans transporter l'ancien rattachement Intranet. Les reprises maillées
conservent les concepts ICPE existants et donnent des identités distinctes aux
champs propres à MINI. Les photos historiques ne deviennent pas des constats
nouveaux du seul fait d'une reprise.

## Vérification

Les tests utilisent des catalogues et données synthétiques, sans sauvegarde,
identifiants client, mot de passe ni accès à l'Intranet :

```sh
node --test tests/miniChaufferieIntranet.test.mjs
node --test tests/miniChaufferieContext.test.mjs
node --test tests/miniChaufferieContinuity.test.mjs
node --test tests/miniChaufferieImport.test.mjs
node --test tests/miniChaufferieExports.test.mjs
node --test tests/miniChaufferiePayload.test.mjs
node --test tests/intranetSyncDiagnostics.test.mjs
npm run verify:metra
```

Le test des exports écrit et relit un vrai fichier XLSX, réimporte dans SQLite
et vérifie les données communes aux rapports. Le test du payload vérifie les
113 branches, les unités, les effacements, les réseaux et la file de photos.
Les vérifications JavaScript ne valent ni compilation Android ni accusé de
réception de l'Intranet. Le workflow Android de la PR exécute ses validations
natives séparément.
