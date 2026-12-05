/**
 * Réserve chiffrée à la quantité (additif) : « 3 m » de calorifuge ou
 * « 2 u » de vannes. Le prix HT reste dans `estimatif` ; le prix unitaire se
 * déduit (estimatif / quantité) et se reprend pour la même prestation aux
 * réserves suivantes. Aucune donnée existante n'est modifiée.
 */
export const migration054 = {
  version: 54,
  name: 'reserve_quantite',
  sql: `
    ALTER TABLE remarques ADD COLUMN quantite REAL;
    ALTER TABLE remarques ADD COLUMN unite TEXT;
  `,
};
