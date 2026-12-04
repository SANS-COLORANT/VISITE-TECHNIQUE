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
| G-01 | Qualification native en échec depuis #62 | en cours (diagnostic `e16eee2`, run #87) |

## P1

| ID | Sujet | Statut |
|---|---|---|
| I-01 | Confirmation « Synchroniser » qui annonce exactement l'envoi | fait `eabf8bd` |
| A-01 | Clavier sans signe moins pour les températures extérieures | fait `9155564` |
| A-02 | Saisie libre d'un stepper : valeur sélectionnée à l'ouverture | fait `9155564` |
| I-08 | `queueMissingSyncedVisitPhotos(v.id)` : mauvais argument dans `syncHierarchy` | à faire |
| I-09 | Double appui sur Synchroniser : pas de garde par ref | à faire |
| I-05 | Ordre des photos : pas de « high-water mark », risque de collision | à faire |
| I-04 | Même `envoiId` réutilisé quand `attempt_count > 1` | à faire |
| P-04 | Reprise de photo : URI de la boîte d'envoi non mise à jour | à faire |
| I-06 | `inclure_export` perdu à la reprise du journal | à faire |
| A-03 | Appareil photo en un appui depuis le contrôle | à faire |
| A-04 | Fin de visite : dialogues successifs à regrouper | à faire |
| A-05 | « Suivant » vers le champ suivant après saisie | à faire |

## P2

| ID | Sujet | Statut |
|---|---|---|
| A-06 | Éviter le changement d'onglet pour ajouter une photo | à faire |
| A-07 | « + Visite » direct depuis la liste des locaux | à faire |
| S-05 | Requête `entite_key` sans index (migration 058) | à faire |
| S-04 | Course à la création d'équipement depuis la liste | à faire |
| R-10 | Fuite du cache de restauration | à faire |

## P3

| ID | Sujet | Statut |
|---|---|---|
| S-02 | PRAGMA hors transaction exclusive | à faire |
| R-07 | Liste `MEDIA_COLUMNS` à centraliser | à faire |
| G-02 | Migrer `actions/*` vers Node 24, `setup-java@v5` | à faire |
