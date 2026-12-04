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
| I-04 | Même `envoiId` réutilisé quand `attempt_count > 1` | à faire |
| P-04 | Reprise de photo : URI de la boîte d'envoi non mise à jour | fait `59c014e` |
| I-06 | Photo libre récupérée du journal devenue publiable (`inclure_export`) | fait `0198e32` (P0 confidentialité) |
| A-03 | Appareil photo en un appui depuis le contrôle | fait `a2418a4` |
| A-04 | Fin de visite : relecture + « Visite non terminée » en un seul choix | fait `67dfde7` ; reste « Marquer terminée » dans le menu Terminer |
| A-05 | « Suivant » vers le champ suivant après saisie | fait `09da9b9` (panneau Relevés) |

## P2

| ID | Sujet | Statut |
|---|---|---|
| A-06 | Anomalie rapide et photo libre sans changement d'onglet | fait `5bc9ac4` |
| A-08 | 5 avis sur la ligne de contrôle (tablette) | fait `cbe51e8` |
| A-09 | Commentaire positif en un appui après S (règle 5) | fait `8b1abdd` |
| A-10 | Levée de réserve : toast « Annuler » au lieu d'une confirmation | à faire |
| A-11 | Photo libre : libellé = onglet actif | à faire |
| A-07 | « + Visite » direct depuis la liste des locaux | à faire (attendre le chargement des visites pour la trame par défaut) |
| S-05 | Requête `entite_key` sans index (migration 058) | à faire |
| S-04 | Course à la création d'équipement depuis la liste | à faire |
| R-10 | Fuite du cache de restauration | à faire |

## P3

| ID | Sujet | Statut |
|---|---|---|
| S-02 | PRAGMA hors transaction exclusive | à faire |
| R-07 | Liste `MEDIA_COLUMNS` à centraliser | à faire |
| G-02 | Migrer `actions/*` vers Node 24, `setup-java@v5` | à faire |
