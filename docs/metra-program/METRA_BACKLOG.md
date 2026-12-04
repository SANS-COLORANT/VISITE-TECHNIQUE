# METRA — Backlog priorisé

Priorité : P0 perte de données ou blocage terrain · P1 temps de visite ou
fiabilité Intranet · P2 confort · P3 dette. Statut : à faire, en cours,
fait (commit), bloqué (raison).

## P0

| ID | Sujet | Statut |
|---|---|---|
| D-01 | Photos écrasées si « # » dans un nom (URI tronquée) | fait `6947b0c` |
| D-02 | Rollback croisé des transactions sur la connexion SQLite partagée | fait `a1d693d` |
| D-03 | Visite « en cours » orpheline si la préparation échoue | fait `9c24553` |
| G-01 | Qualification native en échec depuis #62 | en cours : fixtures `8ee3afa` ; report et report-premium à diagnostiquer (run #88) |

## P1

| ID | Sujet | Statut |
|---|---|---|
| I-01 | Confirmation « Synchroniser » qui annonce exactement l'envoi | fait `eabf8bd` |
| A-01 | Clavier sans signe moins pour les températures extérieures | fait `9155564` |
| A-02 | Saisie libre d'un stepper : valeur sélectionnée à l'ouverture | fait `9155564` |
| I-08 | `queueMissingSyncedVisitPhotos(v.id)` : mauvais argument dans `syncHierarchy` | fait `1e8c300` |
| I-09 | Double appui sur Synchroniser : pas de garde par ref | fait `1e8c300` |
| I-05 | Ordre des photos : réutilisation d'un ordre jamais envoyé après retrait | P3 : cas limite, contrainte serveur inconnue |
| I-04 | Même `envoiId` réutilisé quand `attempt_count > 1` | vérifié, voulu : après un POST incertain, le rejeu garde envoiId et JSON gelé pour l'accusé idempotent ; une modification ultérieure est détectée (`isSyncedVisitChangedLocally`) et part en nouvelle version sur action explicite |
| P-04 | Reprise de photo : URI de la boîte d'envoi non mise à jour | fait `59c014e`, restreint `6bb3958` (seul un envoi jamais tenté suit le nouveau fichier) ; un envoi déjà tenté s'arrête avec « photo_retaken » et demande de renvoyer la visite (`911b629`) |
| I-06 | Photo libre récupérée du journal devenue publiable (`inclure_export`) | fait `0198e32` (P0 confidentialité) |
| A-03 | Appareil photo en un appui depuis le contrôle | fait `a2418a4` |
| A-04 | Fin de visite : relecture + « Visite non terminée » en un seul choix ; « Marquer la visite terminée » | fait `67dfde7`, `ffe9b97` |
| A-05 | « Suivant » vers le champ suivant après saisie | fait `09da9b9` (panneau Relevés) |

| P-03 | Photo perdue si Android tue METRA pendant que l'appareil photo est ouvert | à faire, conception ci-dessous |
| R-08 | Export : « copié et vérifié » = chiffrement de chaque entrée + taille de la copie ; pas de test de déchiffrement | fait : le message dit exactement ce qui est contrôlé ; un déchiffrement complet doublerait temps et espace disque (rejeté) |

P-03, conception : avant `launchMetraCamera`, écrire dans `_meta` l'intention
de capture (visite, `entite_key`, libellé, type contrôle/libre). Au
démarrage (ou à l'ouverture de la visite), appeler
`ImagePicker.getPendingResultAsync()` ; si une image revient, l'enregistrer
par le pipeline existant (`preparerPhotoNommee`, journal, `ajouterPhoto`
avec la règle `inclure_export`), puis effacer l'intention. Ne livrer
qu'avec un essai sur tablette réelle (option développeur « Ne pas conserver
les activités »).

## P2

| ID | Sujet | Statut |
|---|---|---|
| A-06 | Anomalie rapide et photo libre sans changement d'onglet | fait `5bc9ac4` |
| A-08 | 5 avis sur la ligne de contrôle (tablette) | fait `cbe51e8` |
| A-09 | Commentaire positif en un appui après S (règle 5) | fait `8b1abdd` |
| A-10 | Levée de réserve : toast « Annuler » au lieu d'une confirmation | écarté : confirmation voulue (décision terrain-C, `a5de07d`, contrat `test_reserve_verification_terrain.js`) |
| A-11 | Photo libre : libellé = onglet actif | fait `806254e` (« Libre · <onglet> », sauf Photos et Remarques) |
| A-07 | « + Visite » direct depuis la liste des locaux | fait `93aa565` ; corrige aussi la réouverture de la fiche au retour d'une visite (chemin Intranet) |
| A-12 | Carte « Créer un rapport » : le titre n'était pas cliquable | fait `2356b44` (toute la carte est le bouton) |
| S-05 | Requête `entite_key` sans visite (balayage complet) | fait `ae95836`, sans migration |
| S-04 | Course à la création d'équipement depuis la liste | fait (file par visite pour lister et ajouter du matériel) |
| R-10 | Fuite du cache de restauration | fait `ff8037b` |

## P3

| ID | Sujet | Statut |
|---|---|---|
| S-02 | PRAGMA hors transaction exclusive | vérifié : seul `defer_foreign_keys` (import Excel Missions) s'exécute dans une transaction, et SQLite le remet à zéro au COMMIT ; pas de correctif |
| R-07 | Liste `MEDIA_COLUMNS` à centraliser | fait autrement : la revue a montré que plans de site, images client/site et file d'envoi photo n'étaient pas recalés après restauration sur un autre appareil ; ils le sont désormais (sans entrer dans le décompte des médias manquants) |
| G-02 | Migrer `actions/*` vers Node 24, `setup-java@v5` | à faire après la première qualification verte (ne pas changer le banc pendant le diagnostic) |
