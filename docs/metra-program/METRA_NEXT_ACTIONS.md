# METRA — Prochaines actions

1. Lire les annotations du run #88 (et suivants) :
   `GET /repos/SANS-COLORANT/VISITE-TECHNIQUE/actions/runs/<id>/jobs` puis
   `GET /repos/SANS-COLORANT/VISITE-TECHNIQUE/check-runs/<job_id>/annotations`.
   Attendu : roundtrip, bulk, recovery passent (fixtures `8ee3afa`).
   À diagnostiquer : report (lignes `WAIT-MISS … visible:`), report-premium
   (lignes logcat du processus METRA / lmkd).
2. Quand les 8 scénarios passent : l'artefact `qualified-play-artifact` est
   le premier AAB qualifié du programme. Ne pas publier sur Google Play sans
   autorisation explicite.
3. Ouvrir la PR `fix/metra-continuous-c1-20261204` vers
   `feat/metra-missions-home-ux-20261202`.
4. Backlog : A-07, A-10, A-11, reste de A-04 (« Marquer terminée »),
   S-05 (index `entite_key`, migration 058).
5. Décisions métier KI-01 et KI-02 : à présenter, ne pas trancher.
