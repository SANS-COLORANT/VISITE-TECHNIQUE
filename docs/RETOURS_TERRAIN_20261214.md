# MÉTRA — Retours terrain du 14 décembre 2026

## Objet et périmètre

Cette livraison traite les onze observations remontées sur les visites techniques, avec priorité à la conservation des saisies de régulation et des relevés. Elle prolonge le commit `a6c896ec8142f7c7f56307a8ef44f77925cae120` de la branche `fix/metra-continuous-sync-state-20261209`.

Branche de travail : `fix/metra-continuous-field-feedback-20261214`.

Les modifications sont réalisées dans les sources de l'application. Aucune migration destructive, nouvelle dépendance ou transformation du runtime lors de l'installation n'est ajoutée.

## Résultat attendu pour chaque observation

| Observation | Comportement livré |
|---|---|
| Points en fin de remarques | Les points terminaux sont retirés dans le tableau et les restitutions Excel/PDF/Word. Le texte brut, les décimales et la ponctuation interne restent conservés |
| Heure de visite | Champ modifiable au format HH:MM près de la date, initialisé à la création explicite. L'ouverture d'une ancienne visite ne lui invente aucune heure. Conservation dans SQLite, les rapports, Excel et l'envoi Intranet |
| Commentaires NS sous forme d'actions | Les choix prédéfinis utilisent leur prescription corrective métier. Exemple : « Ajouter un vase d'expansion ». Les textes personnels et historiques restent intacts |
| Extracteurs et groupes froids | Familles distinctes dans les listes d'équipements, y compris pour un import générique dont la désignation permet une classification explicite |
| Absence d'ECS | Le choix « Pas d'ECS » masque les onglets, sections, équipements et relevés exclusivement ECS. Réactiver l'ECS redonne accès aux données conservées. Les équipements mixtes restent accessibles pour le chauffage |
| Températures primaires | Groupe Primaire avec départ et retour, ajout de mesures complémentaires et conservation de chaque valeur après fermeture et réouverture |
| Intitulés chauffage/conformité | Les remarques reprennent le panneau, la rubrique et le contrôle exact. Les identifiants des CTA/VMC et de leurs éléments restent distincts |
| Texte caché par le clavier | Les listes remontent le champ actif après ouverture du clavier et après changement de taille du texte ; les feuilles modales compensent le recouvrement réel |
| Température et pH dans Relevés | Saisie décimale, sauvegarde durable, effacement explicite et restitution des valeurs avec leur avis et leur observation |
| Régulation avancée | Ajouts rapides de points, programmes horaires, repli et réouverture utilisent le dernier brouillon. Une erreur de sauvegarde est visible et bloque la fermeture. Une courbe volontairement vidée reste vide |
| Accueil et Clients | Aide accessible dans les deux écrans : Accueil pour reprendre/démarrer, Clients pour préparer le patrimoine et envoyer plusieurs visites. Les mêmes visites sont utilisées ; sauvegarde locale et synchronisation Intranet sont expliquées |

## Causes corrigées

### Régulation et changements d'écran

Plusieurs événements rapprochés utilisaient le même ancien rendu React. Le cas « ajouter deux points immédiatement » ne conservait qu'un point avant la correction. D'autres transitions rechargeaient SQLite avant la fin d'une écriture ou réutilisaient un cache de panneau dépassé.

Le brouillon courant sert désormais de référence aux événements successifs ; l'état et le cache du panneau sont mis à jour ensemble. Les transitions sensibles attendent la fin effective des sauvegardes. Une erreur ne ferme pas la carte et ne fait pas quitter la visite silencieusement.

Une liste de points vide est enregistrée explicitement sous la forme `[]`. L'absence de liste et une liste volontairement vidée ne sont plus confondues. L'export et le réimport de l'annexe `PROGRAMMATION_RESEAUX` conservent cette distinction. Les températures scalaires et le texte libre du programme sont indépendants et restent conservés.

### Relevés

L'éditeur de mesures complémentaires n'actualisait pas toujours l'état de son panneau parent. Une lecture initiale tardive pouvait également recouvrir une saisie récente. Ces parcours sont protégés, y compris lors d'un repli avant le délai d'autosauvegarde.

Les températures et le pH étaient enregistrés dans `champs_visite`, alors que certaines projections ne lisaient que `controles_visite.commentaire`. Les projections prennent désormais la valeur enregistrée tout en conservant séparément l'avis et l'observation. Une valeur explicitement effacée prime sur une ancienne valeur ou un alias historique.

### Présentation des remarques

Les présélections contenaient déjà le constat et la prescription, mais l'interface choisissait le constat. La prescription est désormais utilisée pour les nouvelles sélections NS. Les libellés complets proviennent de la trame et des identifiants d'équipement, sans rapprochement approximatif entre matériels.

La suppression des points et l'ajout du contexte sont des projections d'affichage/export : aucune réécriture automatique des observations anciennes n'est effectuée.

## Conservation et compatibilité

- Les données restent locales et utilisables hors connexion.
- Le choix d'absence ECS n'efface ni les anciennes valeurs ni leurs historiques.
- Les cellules officielles Excel ne sont pas déplacées. Lorsqu'une trame ne prévoit pas l'heure, une annexe `VISITE_METRA` la conserve.
- À l'envoi Intranet, l'heure utilise le critère officiel s'il existe ; sinon une note explicitement libellée « Heure de visite (information METRA) » la conserve. Les notes personnelles et la date serveur restent identiques.
- L'heure d'une nouvelle visite n'est pas reprise de la visite précédente. Une heure modifiée ou volontairement effacée reste inchangée lors d'une réouverture.
- Les commentaires libres gardent leur formulation et leur ponctuation dans la base.
- Les changements antérieurs sur l'ouverture des locaux et les états gris/vert de synchronisation sont conservés.
- Le marqueur d'un ancien outil de récupération APK est adapté au nouveau lot de lecture Excel, sans ajouter cet outil aux chemins de compilation.

## Rapport premium et qualification Android

Le candidat Android précédent, n° 114, compilait mais ne produisait pas d'artefact qualifié : le scénario premium avec 45 visites et 450 photos dépassait 30 minutes. La capture de l'émulateur montrait une progression réelle à 148/182 lors de l'échec.

Le correctif groupe les annexes dans des impressions bornées à 6 fragments, 360 lignes et 512 K caractères HTML, en conservant leurs sauts de page. Les marqueurs sont lus dans le document PDF déjà analysé et les styles communs sont réutilisés. Le budget photo reprend les niveaux mémoire du rapport classique ; le niveau faible ou inconnu reste à 8.

Sur la fixture 45 visites / 450 photos, le plan passe de 180 fragments à 143 au budget 8, ou 98 au budget 16. Ces chiffres décrivent le plan d'impression et ne constituent pas une mesure de durée sur Android. Les nouvelles mesures `METRA_REPORT_PROGRESS` et `METRA_REPORT_METRICS` permettent d'identifier le temps d'impression, de lecture PDF, d'assemblage et de préparation photo.

Aucun seuil de qualification, délai maximal ou contrôle existant n'est relâché. Le résultat Android doit être établi par la CI sur le commit livré, avec les huit scénarios : roundtrip, bulk, recovery, interface, report, report-premium, pilotage et missions.

### Démarrage du banc Android, candidat 115

Le candidat 115 (`4b27d89`) a passé les contrôles CI, compilé et produit un AAB signé, versionCode `1800011501`. Le scénario premium s'est arrêté avant tout export : la première observation du processus était positive, une seconde observation immédiate était négative, et le test échouait sans attendre son délai prévu. Le diagnostic suivant listait le processus MÉTRA et la capture montrait son écran de démarrage ; aucun crash applicatif n'était présent dans le journal recueilli.

Le banc exige désormais deux observations positives espacées d'une seconde. Une observation négative poursuit l'attente dans le délai initial, sans relancer l'application. Les budgets des trois points d'entrée restent respectivement 90, 65 et 75 secondes. Les contrôles d'écran, de crash, de restauration et de fidélité PDF restent identiques. Sept tests Python déterministes couvrent ce comportement, les limites temporelles et les exceptions. Cette correction concerne uniquement les scripts de qualification, pas le runtime Android.

Le candidat 115 reste non qualifié tant que son scénario premium n'est pas validé. La branche relance une qualification complète comprenant le correctif du banc ; son résultat est suivi dans la PR.

### Impression classique interrompable, après le candidat 116

Le candidat 116 (`2c0085b`, versionCode `1800011601`) a validé sept scénarios natifs, dont le premium : 45 visites, 450 photos, 189 pages, export en 426,08 secondes et contrôles du contenu réussis. Cette mesure premium est absolue ; aucun second export à chaud ni comparatif historique premium n'a été exécuté.

Le rapport classique a dépassé son délai de 30 minutes pendant le premier export du candidat. La capture finale affiche « Impression 3/45 » et aucun PDF final n'est produit. Il ne s'agit pas d'une attente de la comparaison historique. L'absence de dump UI, de focus et de lignes applicatives ne démontre pas une panne ADB : le processus était encore détecté et la capture finale était disponible. Le banc perdait les codes de retour et stderr de certaines commandes, et ne conservait pas les diagnostics Android nécessaires pour attribuer la cause interne. Le candidat 116 reste donc non qualifié.

Le correctif rend l'impression du parcours classique fragmenté explicitement interrompable dans le module Android appartenant à MÉTRA. Il conserve les HTML, le format A4, les marges, la résolution et l'assemblage existants. La couverture et les lots utilisent ce même cycle de vie, avec traitement des callbacks de mise en page, d'écriture, d'annulation et d'échec du renderer. Une référence forte garde le travail et son WebView pendant l'impression, conformément au [cycle recommandé par Android](https://developer.android.com/training/printing/html-docs). Le délai local est de 120 secondes par impression ; une reprise unique est permise uniquement pour un échec transitoire et après confirmation du nettoyage natif. Une annulation ou un nettoyage non confirmé ne déclenche pas de reprise. Le découpage historique ne multiplie pas cette reprise, et aucune page n'est ajoutée au PDF final avant le succès et la vérification du fragment.

Ce correctif traite l'attente non bornée et l'absence d'interruption réelle, constatées dans le parcours existant. Il ne prétend pas identifier rétroactivement la cause interne du blocage 116. Le délai repose sur le thread principal Android pour opérer le WebView : il traite un callback absent lorsque ce thread reste réactif, mais ne peut préempter un véritable deadlock natif du thread UI. Dans le candidat 117, le premium avait conservé son moteur Expo Print. Aucun paquet n'est modifié silencieusement : le nouveau code natif est versionné dans `native/` et copié par le mécanisme de packaging existant.

Les journaux du classique distinguent désormais préparation HTML, impression, lecture PDF et ajout des pages, uniquement avec des phases, nombres et durées. Le banc conserve aussi les retours ADB et des diagnostics bornés en cas de blocage. Les délais de qualification, les exigences de contenu et les contrôles d'intégrité restent identiques. Une nouvelle compilation et les huit scénarios natifs doivent valider ce code avant livraison.

### Cycle d'impression partagé avec le premium, après le candidat 117

Le candidat 117 (`468f4a1`, versionCode `1800011701`) a validé sept scénarios natifs. Le classique a produit deux PDF de 141 pages pour 45 visites et 450 photos, en 273,81 secondes à la première génération et 186,10 secondes avec cache. Chaque export a exécuté 46 appels natifs, sans reprise. Les 450 légendes et les 450 images ont été vérifiées. La comparaison historique classique reste indisponible : ces durées ne démontrent aucun facteur d'accélération par rapport à l'ancienne version.

Le premium 117 a dépassé 30 minutes sans PDF final. Les six captures restent sur le fragment 14/100, avec 70 photos préparées. Le dernier jalon périodique rapporte 10 impressions et 40 photos à 34,425 secondes. Le processus reste présent, les sondes ADB répondent, aucun ANR n'est enregistré et les relevés mémoire sont stables. Ces preuves écartent l'affirmation d'une panne ADB ou d'une saturation mémoire démontrée ; elles ne départagent pas l'impression, la lecture du fragment, son analyse et sa copie dans le document final. Aucun export premium 117 n'est déclaré réussi.

Toutes les impressions premium passent désormais par le même contrôleur natif que le classique : couverture, fragments techniques, photos, annexes et sommaire. Les HTML, styles, dimensions A4, orientations et budgets restent identiques. L'annulation est transmise au travail natif en cours ; une reprise unique reste réservée aux erreurs admissibles après nettoyage confirmé. Les limites du délai natif sur un thread principal réellement bloqué restent celles décrites ci-dessus.

Les journaux distinguent maintenant impression, lecture, analyse et ajout des pages, avec phases, nombres et durées uniquement. Le banc conserve les lignes complètes de progression dans une trace bornée à partir des lectures existantes, sans ajouter de sonde répétée ni prolonger les seuils de qualification. Cette instrumentation permet d'identifier la sous-étape en cas de nouvel échec ; elle ne prétend pas attribuer rétroactivement une cause interne certaine au candidat 117.

## Vérification

Les suites ajoutées exercent les gestionnaires JSX de production et SQLite migrée pour la régulation, les mesures et les remarques, ainsi que de vrais classeurs XLSX sérialisés. Les contrôles source, les tests de géométrie du clavier et le bundle Metro ne constituent pas une exécution sur tablette physique.

Les résultats exacts de la préqualification locale sont consignés ci-dessous avant publication. Le résultat de la CI Android et le lien de son artefact sont suivis dans la pull request ; aucune installation Play Store n'est effectuée par cette livraison.

Préqualification exécutée localement le 14 décembre 2026 avec Node 24.24.0 :

| Vérification exécutée | Résultat |
|---|---|
| `npm ci --no-audit --no-fund --prefer-offline`, avec son vrai postinstall | Succès ; empreintes de 899 fichiers source/configuration comparées, aucune mutation |
| `npm run verify:metra` | 143 contrats et 314 vérifications syntaxiques réussis |
| `node .github/scripts/metra_full_audit_runner.cjs` | 40 groupes réussis, 0 échec, avec impressions classique/premium et diagnostics Android |
| `npx expo export --platform android` | Bundle Hermes final généré, 13,8 Mo |
| Régulation, SQLite migrée et gestionnaires réels | 11 scénarios réussis |
| ECS, mesures, repli et relecture SQLite | 7 scénarios réussis |
| Remarques et équipements, SQLite/XLSX/HTML/Word | 4 041 assertions réussies |
| Présélections NS et saisie libre dans les composants réels | 4 tests réussis |
| Heure, géométrie clavier et navigation après sauvegarde | 7 tests réussis |
| Destinations des mesures, réimport XLSX et envoi Intranet | 58 contrôles réussis |
| Suite Excel multi-trames `trameRemar.test.mjs` | 23 tests réussis |
| Pipeline premium : marqueurs, sauts de page, budgets et annulation | 8 tests réussis |
| Attente de démarrage Android, horloge et sonde contrôlées | 7 tests Python réussis |
| Impression classique, annulation, reprise et assemblage | 22 tests réussis, dont compilation/exécution du lifecycle Java de production avec 7 scénarios |
| Impression premium, orientation, annulation et enregistrement | 8 tests de production réussis ; reprise sans duplication, erreurs impression/lecture/analyse sans fichier final, diagnostic non bloquant |
| Diagnostics ADB, timeouts, traces par phase et conservation de l'erreur initiale | 13 tests Python réussis ; traces bornées à 2 Mio et 2 048 événements par export |

Ces comptages se recouvrent : l'audit transversal relance certaines suites. Ils ne doivent pas être additionnés comme un nombre total de tests indépendants. La CI Android demeure une qualification séparée.

## Recette terrain courte

1. Renseigner deux points de courbe et deux plages horaires rapidement ; changer d'onglet, revenir, fermer puis rouvrir l'application. Vérifier les valeurs, puis vider la courbe et vérifier qu'elle reste vide.
2. Saisir une température négative, un pH avec virgule et plusieurs températures primaires. Replier la carte immédiatement et la rouvrir. Exporter puis réimporter le classeur avec une observation sous la température.
3. Sélectionner « Pas d'ECS », vérifier les onglets et le maintien du chauffage, puis réactiver l'ECS et retrouver les valeurs.
4. Saisir une longue remarque en bas de l'écran avec le clavier Samsung affiché. Vérifier que la ligne active reste visible.
5. Créer une visite, modifier son heure, quitter puis rouvrir. Contrôler l'heure et les libellés de remarques dans le rapport choisi.
