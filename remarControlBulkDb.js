import { commentaireControleVide, peutCompleterAvisS } from './controlPositiveComment.js';
import { commentaireRemarPropose } from './remarFieldGuidance.js';
import { enregistrerRemarValeur, listerRemarValeurs } from './remarDynamicDb.js';

const codeSection = section => String(section).toLowerCase().normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '_');

/** Same edit/ownership rules as an individual REMAR value, on the caller's
 * transaction. Free observations and explicit non-S opinions stay untouched. */
export async function appliquerAvisRemarEnMasse(db, visiteId,
  { ownerType = 'equipement', ownerId, panelId, fields = [], equipmentLabel = '' }, avis = 'S') {
  if (!['S', 'N.R', 'S.O'].includes(avis)) throw new Error('Avis rapide REMAR invalide.');
  if (typeof db?.withExclusiveTransactionAsync !== 'function') {
    throw new Error('Une transaction SQLite isolée est nécessaire pour les avis en masse.');
  }
  let result;
  await db.withExclusiveTransactionAsync(async tx => {
    const current = await listerRemarValeurs(visiteId, ownerType, ownerId, { db: tx });
    const reserves = await tx.getAllAsync(
      'SELECT controle_key FROM remarques WHERE visite_id=? AND controle_key IS NOT NULL', [visiteId]);
    const keysWithReserve = new Set(reserves.map(row => row.controle_key));
    const changes = [], skipped = [], seen = new Set();
    for (const { section, field } of fields) {
      if (field.type !== 'controle') continue;
      const key = [panelId, section, field.cle].join('||');
      if (seen.has(key)) continue;
      seen.add(key);
      const row = current[key];
      const eligible = avis === 'S'
        ? (row?.inherited && row.avis === 'S')
          || peutCompleterAvisS({ field, sectionCode: section, avis: row?.avis, commentaire: row?.commentaire })
        : !String(row?.avis ?? '').trim();
      if (!eligible) { skipped.push({ key, reason: 'deja_renseigne' }); continue; }
      const controlKey = ['remar', ownerType, ownerId, panelId, codeSection(section), field.cle].join('||');
      if (keysWithReserve.has(controlKey)) {
        skipped.push({ key, reason: 'reserve_existante' }); continue;
      }
      const commentaire = commentaireControleVide(row?.commentaire)
        ? commentaireRemarPropose(field, avis, equipmentLabel) : row.commentaire;
      await enregistrerRemarValeur(visiteId, { ownerType, ownerId, panelId,
        sectionCode: section, cle: field.cle, avis, commentaire }, { db: tx });
      changes.push(key);
    }
    result = { changes, skipped,
      values: await listerRemarValeurs(visiteId, ownerType, ownerId, { db: tx }) };
  });
  return result;
}
