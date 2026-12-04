# METRA — Prochaines actions

1. Lire le run #92 (commit `2356b44`, le premier avec les correctifs report
   et interface) :
   `GET /repos/SANS-COLORANT/VISITE-TECHNIQUE/actions/runs?branch=fix/metra-continuous-c1-20261204`
   puis `GET /repos/SANS-COLORANT/VISITE-TECHNIQUE/check-runs/<job_id>/annotations`.
   Attendu : les 8 scénarios passent. Le run #91 (`6bb3958`) n'a pas le
   correctif report : son échec report est attendu.
2. Quand les 8 scénarios passent : l'artefact `qualified-play-artifact` est
   le premier AAB qualifié du programme. Ne pas publier sur Google Play sans
   autorisation explicite.
3. Ouvrir la PR `fix/metra-continuous-c1-20261204` vers
   `feat/metra-missions-home-ux-20261202` (une PR vers `native-android` est
   impossible tant que la pile n'est pas fusionnée).
4. Backlog : G-02 (après qualification verte), R-08, S-04, I-04, P-03
   (conception seulement, essai sur tablette réelle requis).
5. Décisions métier KI-01 et KI-02 : à présenter, ne pas trancher.
