/** Explicit bulk opinions. The database, not a possibly stale UI cache,
 * decides which controls are still eligible. Nothing is written on read. */
import { commentaireControleVide, commentairePourAvisS, peutCompleterAvisS } from './controlPositiveComment.js';

const AVIS = new Set(['S', 'N.S', 'S.O', 'N.R', 'N.V']);
const opinion = value => String(value ?? '').trim();
const keyOf = (sectionCode, cle) => `${sectionCode}||${cle}`;
const sameRow = (a, b) => !!a === !!b && (!a || (
  a.controle_rowid === b.controle_rowid && a.avis === b.avis && a.commentaire === b.commentaire
));
const reserveState = rows => JSON.stringify(rows || []);

async function transaction(db, work) {
  if (typeof db?.withExclusiveTransactionAsync !== 'function') {
    throw new Error('Une transaction SQLite isolée est nécessaire pour les avis en masse.');
  }
  let result;
  await db.withExclusiveTransactionAsync(async tx => { result = await work(tx); });
  return result;
}

async function readReserves(db, visiteId) {
  const rows = await db.getAllAsync(
    'SELECT * FROM remarques WHERE visite_id=? AND controle_key IS NOT NULL ORDER BY id', [visiteId]);
  const result = new Map();
  for (const row of rows) {
    const list = result.get(row.controle_key) || [];
    list.push(row);
    result.set(row.controle_key, list);
  }
  return result;
}

function uniqueControls(items) {
  const result = new Map();
  for (const item of items || []) {
    if (!item?.field || item.field.type === 'champ' || !item.sectionCode || !item.field.cle) continue;
    const key = keyOf(item.sectionCode, item.field.cle);
    result.set(key, { ...item, key });
  }
  return [...result.values()];
}

/** Returns the committed rows plus a short-lived, exact undo snapshot. */
export async function appliquerAvisControlesEnMasse(db, visiteId, items, avis = 'S') {
  if (!visiteId || !AVIS.has(avis)) throw new Error('Avis de contrôle en masse invalide.');
  return transaction(db, async tx => {
    const rows = await tx.getAllAsync(
      'SELECT rowid AS controle_rowid,* FROM controles_visite WHERE visite_id=?', [visiteId]);
    const current = new Map(rows.map(row => [keyOf(row.section_code, row.cle), row]));
    const reserves = await readReserves(tx, visiteId);
    const changes = [], skipped = [], controls = uniqueControls(items);
    for (const { field, sectionCode, key } of controls) {
      const before = current.get(key) || null;
      const eligible = avis === 'S'
        ? peutCompleterAvisS({ field, sectionCode, avis: before?.avis, commentaire: before?.commentaire })
        : !opinion(before?.avis);
      if (!eligible) { skipped.push({ key, reason: 'deja_renseigne' }); continue; }
      // An existing reserve is evidence which a batch must not silently clear
      // or contradict. Its associated opinion can be corrected individually.
      if (avis !== 'N.S' && reserves.get(key)?.length) {
        skipped.push({ key, reason: 'reserve_existante' }); continue;
      }
      const commentaire = avis === 'S'
        ? commentairePourAvisS({ field, sectionCode, avis: before?.avis, commentaire: before?.commentaire })
        : !commentaireControleVide(before?.commentaire) ? before.commentaire
          : avis === 'N.S' ? '' : (field.presets?.[avis]?.[0]?.commentaire || '');
      await tx.runAsync(
        `INSERT INTO controles_visite(visite_id,section_code,cle,avis,commentaire) VALUES(?,?,?,?,?)
         ON CONFLICT(visite_id,section_code,cle)
         DO UPDATE SET avis=excluded.avis,commentaire=excluded.commentaire`,
        [visiteId, sectionCode, field.cle, avis, commentaire]);
      const after = await tx.getFirstAsync(
        'SELECT rowid AS controle_rowid,* FROM controles_visite WHERE visite_id=? AND section_code=? AND cle=?',
        [visiteId, sectionCode, field.cle]);
      changes.push({ key, sectionCode, cle: field.cle, before, after,
        reserves: reserveState(reserves.get(key)) });
      current.set(key, after);
    }
    return { visiteId, avis, changes, skipped,
      rows: controls.map(({ key }) => ({ key, row: current.get(key) || null })) };
  });
}

/** Undo only rows which still contain exactly the result of this batch.
 * A later edit/reserve is retained, including edits made while the toast was
 * visible. An originally absent row becomes absent again; NULL stays NULL. */
export async function annulerAvisControlesEnMasse(db, batch) {
  if (!batch?.visiteId || !Array.isArray(batch.changes)) throw new Error('Lot à annuler introuvable.');
  return transaction(db, async tx => {
    const reserves = await readReserves(tx, batch.visiteId);
    const restored = [], skipped = [], rows = [];
    for (const change of batch.changes) {
      const args = [batch.visiteId, change.sectionCode, change.cle];
      const current = await tx.getFirstAsync(
        'SELECT rowid AS controle_rowid,* FROM controles_visite WHERE visite_id=? AND section_code=? AND cle=?', args);
      if (!sameRow(current, change.after) || reserveState(reserves.get(change.key)) !== change.reserves) {
        skipped.push(change.key);
        rows.push({ key: change.key, row: current });
        continue;
      }
      if (change.before) {
        await tx.runAsync(
          'UPDATE controles_visite SET avis=?,commentaire=? WHERE visite_id=? AND section_code=? AND cle=?',
          [change.before.avis, change.before.commentaire, ...args]);
      } else {
        await tx.runAsync('DELETE FROM controles_visite WHERE visite_id=? AND section_code=? AND cle=?', args);
      }
      restored.push(change.key);
      rows.push({ key: change.key, row: change.before });
    }
    return { restored, skipped, rows };
  });
}
