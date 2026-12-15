# Commentaire automatique après un avis S

## Comportement demandé

Le choix explicite de **S** enregistre l'avis et une observation positive dans
la même ligne SQLite. L'utilisateur n'a plus besoin d'un deuxième appui sur
une suggestion pour retrouver un texte dans son rapport.

La phrase S prévue par la trame est prioritaire. À défaut, le libellé du point
est repris : « Accessibilité : état satisfaisant au contrôle. ». Cette phrase
exprime l'avis choisi ; elle ne fabrique ni date de contrôle, ni mesure, ni
attestation d'entretien.

Un commentaire libre existant est conservé, y compris les sauts de ligne et
les nombres. Un ancien commentaire d'anomalie N.S n'est pas recopié comme
observation satisfaisante. Les valeurs de relevé existantes restent intactes,
y compris zéro. Les index, températures et autres champs de mesure ne sont
jamais remplis avec une valeur déduite du bouton S.

## Tout en S et anciennes visites

**Tout en S** traite les contrôles sans avis et complète les contrôles déjà S
dont le commentaire est vide ou vaut seulement `/`. Il conserve les réponses
N.S, S.O, N.R et N.V, ainsi que tout commentaire libre. Un contrôle lié à une
réserve reste à traiter individuellement.

Les lignes sont relues en base après la sauvegarde des brouillons. Le lot est
transactionnel : une erreur SQLite annule toutes ses écritures. L'annulation
restaure l'état précédent seulement si le contrôle et ses réserves n'ont pas
été modifiés depuis le lot. Une saisie ultérieure distincte est conservée.

Pour une ancienne visite contenant S sans texte, l'utilisateur peut recliquer
sur S ou utiliser Tout en S. L'ouverture de la visite, l'import, la reprise
d'une visite et les exports ne génèrent aucun constat supplémentaire.

## Stockage et rapports

La politique de commentaire est partagée dans `controlPositiveComment.js`.
Elle est appelée par les actions de saisie, pas par `controlDb.js` ni par les
rapports. Les mises à jour partielles SQLite sont atomiques : une sauvegarde
différée de commentaire ne rétablit plus un ancien avis.

Les rapports PDF standard, Word, premium, Excel et le payload Intranet lisent
le commentaire enregistré. Ils ne nécessitent aucun remplacement automatique
au moment de la génération. Une suppression manuelle reste donc visible.

## Vérification

Les tests utilisent des données synthétiques :

- politique de texte positif, presets, mesures et avis conservés ;
- écritures partielles concurrentes sur une vraie base SQLite ;
- vrais boutons des composants de contrôle, autosauvegarde et erreurs ;
- lot transactionnel, données périmées, annulation et barrières de sauvegarde ;
- capture ICPE et MINI-CHAUFFERIE jusqu'au modèle commun, HTML PDF/Word et
  premium, véritable classeur XLSX et payload Intranet.

Les exports sont vérifiés en lecture seule. La qualification native Android
et le contrôle de l'AAB restent ceux du workflow de publication. Les tests de
payload n'envoient aucune visite sur l'Intranet.
