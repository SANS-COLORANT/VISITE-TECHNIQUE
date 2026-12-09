# Synchronisation et annulation des modifications d’une visite

## Demande et base

La demande du 9 décembre 2026 définit un état commun à tous les parcours METRA :
le bouton reste gris tant que la version locale n’a pas été reconnue par
l’Intranet, devient vert après confirmation complète et redevient gris après
une modification. Le bouton gris permet un nouvel envoi explicite. Le menu
à trois points doit permettre de retrouver la dernière version synchronisée,
afin qu’une modification annulée ne soit pas proposée à l’envoi depuis le client.

Base : `cf0fab2a1f9be4542abff249fab0da3ba5e9a7c3`, branche
`fix/metra-continuous-local-open-20261209`, source du candidat AAB 112.
Le correctif précédent interdisant la création implicite d’une visite à
l’ouverture d’un local est conservé.

## Comportement visible

| Situation | Affichage et action |
| --- | --- |
| Jamais envoyée, sans accusé valide | Icône grise ; l’envoi reste une action explicite. |
| Envoi en cours, différé ou refusé | Icône grise, progression ou motif explicite. |
| Visite reconnue mais photos encore en attente | Icône grise ; les transferts autorisés reprennent par lots. |
| Version locale identique à la version reconnue, photos confirmées | Icône verte. |
| Saisie ou sauvegarde locale en cours | Icône grise immédiatement pour la visite concernée. |
| Modification enregistrée après synchronisation | Icône grise ; clic pour renvoyer cette version. |
| Annulation confirmée et vérifiée | Rétablissement local du dernier état reconnu ; retour au vert et retrait des candidats client. |
| Historique importé de l’Intranet | Mention neutre « Historique Intranet » ; ce n’est pas un nouvel envoi METRA. |

L’état durable vient de `readVisitSyncState`, utilisé par la fiche visite,
la sélection d’envoi client et l’aperçu d’envoi d’une hiérarchie. Une sélection
client est recalculée avant l’envoi ; les visites devenues inutiles sont retirées
du sélecteur. Une visite nouvellement proposée pendant que le sélecteur est
ouvert n’est pas cochée automatiquement.

Les erreurs conservent une icône grise et un message explicite. Elles ne sont
pas assimilées à une confirmation. Un accusé visite ou photo sans identifiant
entier strictement positif et sûr n’est pas accepté.

La consultation des photos de référence et le choix d’un local dans cette
consultation ne sont pas des modifications de la visite. Leurs caches restent
restaurables mais ne changent ni l’empreinte métier ni l’indicateur de
synchronisation. L’import explicite d’une photo locale, lui, constitue bien
une modification.

## Ce que signifie la dernière version synchronisée

La migration additive 058 conserve un instantané natif lié à l’`envoi_id`.
Il est préparé avant le POST et enregistré dans la même transaction que le JSON
immuable de l’envoi. Il comprend les données propres à la visite, les références
nécessaires du patrimoine, les remarques, les notes, la signature et les photos.

Les fichiers photo sont copiés dans le stockage privé avant la transaction.
La copie est vérifiée par taille et MD5 ; cette empreinte sert à vérifier
l’intégrité d’une copie locale, pas à signer un échange avec l’Intranet.
Les lectures courantes de l’icône comparent les données et métadonnées ; elles
ne recopient ni ne hachent toutes les photos à chaque frappe.

L’accusé valide reconnaît cet instantané déjà figé. Il ne capture jamais de
nouveaux changements faits pendant le transfert. Si A est envoyé puis B est
saisi pendant le POST, l’accusé de A laisse B grise. Annuler retrouve A.
Les accusés photo sont archivés séparément et atomiquement avec leur état
de transport. Les transactions de ces accusés sont sérialisées ; les trois
transferts HTTP autorisés restent parallèles.

Une nouvelle photo ajoutée après cet accusé n’est pas découverte et envoyée
automatiquement pour l’ancienne version. Elle appartient à une modification
locale qui demande un nouvel envoi explicite. Le scanner automatique ne compte
que les photos appartenant à la capture autorisée, afin que des visites plus
récentes et modifiées ne bloquent pas une ancienne photo encore à transférer.

Le serveur V1 conserve son contrat de création : le renvoi explicite d’une
modification crée une nouvelle version serveur, référencée à la dernière visite
reconnue, sans créer une seconde visite locale. Une tentative réseau incertaine
réutilise le même UUID et les mêmes données. Elle n’est jamais convertie
automatiquement en un nouvel envoi.

Si une modification est renvoyée alors qu’un précédent transfert photo doit
être repris, le clic explicite reprend d’abord le lot autorisé. Le nouvel
envoi reste interdit tant qu’un résultat photo est incertain. Un changement
de visibilité locale n’efface pas l’identifiant d’une tentative déjà effectuée.

## Annulation dans le menu à trois points

L’action est « Annuler les modifications depuis la dernière synchronisation ».
Elle affiche la date du point de restauration et demande de confirmer la perte
des changements locaux postérieurs. Annuler ce dialogue ne modifie aucune donnée.

Avant la restauration, METRA attend les autosauvegardes et écritures photo en
cours. L’opération vérifie à nouveau l’accusé sélectionné, le client, le local,
la trame, les photos reconnues et l’absence de transfert incertain. Les fichiers
sont préparés avant la transaction, puis les données sont rétablies atomiquement.

La postcondition reconstruit le JSON de l’envoi avec la connexion de la
transaction et compare également l’état natif complet. Les lecteurs REMAR
dynamiques reçoivent cette même connexion ; ils ne relisent pas par erreur
l’ancien état sur la connexion SQLite principale. Un contrôle des clés
étrangères est exécuté avant la validation. Toute incohérence annule la
transaction et conserve les modifications locales.

Le patrimoine partagé n’est pas rétabli aveuglément : une modification
d’équipement, réseau ou compteur qui touche une autre visite, ou dont la
propriété ne peut pas être prouvée, entraîne un refus sans modification.
Le suivi de remarques respecte les actions ultérieures d’autres visites.
Les données écartées sont tracées dans le journal local.

Une restauration réussie invalide les caches des éditeurs, photos et listes.
Elle n’effectue aucun POST. Le nouvel état est relu par le client : la visite
redevenue identique à sa dernière version reconnue n’est plus candidate à l’envoi.

## Conservation des médias et transferts en cours

Une photo en cours de transfert, ou dont le résultat demeure incertain, ne peut
pas être supprimée. Le contrôle existe au niveau SQL pour couvrir également
les suppressions indirectes d’une rubrique ou d’un équipement. Le message
demande de terminer la synchronisation avant cette suppression. Une photo
déjà reconnue, ou une photo en attente jamais tentée, reste supprimable.

Les copies obsolètes sont nettoyées seulement après reconnaissance complète
de la nouvelle version. Une capture incomplète ou pouvant encore servir à un
transport incertain reste conservée. Le nettoyage vérifie les références et
utilise une file persistante pour reprendre un échec du système de fichiers.
Un échec de nettoyage ne transforme jamais un accusé reconnu en échec d’envoi.
Les anciennes copies de travail issues de restaurations successives suivent
le même contrôle de références.

Les URI de sauvegarde sont relatives au stockage privé ; les références
contenues dans des JSON sont normalisées également. Cela permet de conserver
l’identité du point de restauration après restauration d’une sauvegarde sur
un appareil dont le chemin privé est différent.

Le nettoyage est volontairement ciblé. Il conserve les captures dont le
résultat réseau demeure incertain. Les captures refusées avant le premier POST
sont retirées lors de l’abandon vérifié de l’envoi et leurs fichiers sont
nettoyés après une prochaine synchronisation complète. Ce correctif n’ajoute
pas de balayage général de fichiers orphelins après suppression totale d’une
visite ou arrêt forcé au milieu d’une première copie de capture.

## Compatibilité et limites explicites

Les anciens envois ne possèdent pas de copie complète de l’état natif et des
photos. Une copie fidèle ne peut pas être reconstruite rétroactivement à partir
du seul JSON serveur. L’application indique donc que l’annulation est
indisponible ; une prochaine synchronisation créera un point fiable. Les anciens
accusés continuent d’être comparés au contenu exporté, aux photos et aux
révisions locales suivies après la migration. Ils ne sont jamais transformés
silencieusement en un faux point de restauration.

Un échec d’autosauvegarde d’un éditeur déjà démonté reste bloquant pendant la
session. Le hook ne possède pas une identité métier du champ permettant de
prouver qu’une saisie ultérieure a corrigé cette erreur. Rejouer l’ancienne
closure pourrait écraser une valeur plus récente. Le message indique de
rouvrir la visite, vérifier et réenregistrer les éléments concernés, attendre
leur sauvegarde locale puis relancer METRA avant un nouvel envoi. Un succès
sur une autre photo ou un autre champ n’efface pas cette erreur.

## Validation

Résultats locaux sur les sources finales du 9 décembre 2026 :

| Vérification | Résultat |
| --- | --- |
| Audit transversal `metra_full_audit_runner.cjs` | 36 commandes réussies, 0 échec. |
| Contrôle source inclus dans cet audit | 135 contrats et 302 analyses syntaxiques réussis. |
| Intégration de synchronisation réelle SQLite | 43 scénarios réussis, dont deux connexions WAL pour REMAR. |
| Captures, migration et restauration | 22 scénarios réussis. |
| UI de synchronisation et finalisation | 34 tests réussis, dont 31 propres à la synchronisation. |
| Contrats d’envoi Intranet conservés | 74 contrôles réussis. |
| Retake photo, transport legacy et capture figée | 2 tests réussis. |
| Absence de création implicite à l’ouverture du local | 12 tests réussis. |
| Export Expo Android | Réussi ; bundle Hermes `AppEntry-81cce924c163d92d742ee14c325f1dc2.hbc`. |

Ces niveaux se recouvrent : les tests ciblés sont aussi exécutés par le
contrôle source de l’audit. Les nombres ne doivent pas être additionnés comme
s’il s’agissait de scénarios tous distincts.

Les tests exécutables ajoutés ou renforcés sont enregistrés dans le contrôle
source CI, sans modification à la volée des sources de l’application :

- `test_visit_local_changes.js` : notifications SQLite natives, coalescence,
  propriétaire de la visite, suppression et démontage du listener.
- `test_intranet_visit_snapshot.js` : migration, capture native complète,
  restauration atomique, fichiers, partage du patrimoine, suivi, changement
  d’appareil et nettoyage des anciennes copies.
- `test_intranet_sync_state.js` : vrais modules métier et SQLite, parcours
  individuel/client, cinq trames, modifications pendant POST, photos seules,
  accusés invalides, rejeux et annulation sans POST.
- `visitSyncUi.test.mjs` : rendu des boutons/menu/sélecteur, changements de
  contexte, barrière de sauvegarde, erreur photo déjà terminée et absence de
  rejeu d’une ancienne saisie après remontage d’un éditeur.
- `test_intranet_visit_upload.js` et `photoRetakeOutbox.test.mjs` : contrats
  antérieurs, UUID stables, transfert figé et absence de famine du scanner.

SQLite et les modules métier sont réels dans les tests d’intégration. Les
échanges HTTP et les API natives de fichiers/caméra sont pilotés ou simulés.
Une exportation JavaScript Expo et un audit source ne constituent pas une
qualification Android, un essai sur tablette ou un échange avec le serveur
de production. Le workflow natif et ses portes de qualification restent
nécessaires pour qualifier un AAB.
