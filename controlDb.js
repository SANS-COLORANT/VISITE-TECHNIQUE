import { openAppDatabase } from './database/index.js';

/**
 * Met à jour partiellement un contrôle sans effacer l'avis lorsque seul le
 * commentaire change (et inversement). Compatible avec l'API utilisée par
 * ControleGenerique : { avis } / { commentaire }.
 */
export async function upsertControlePartiel(visiteId, sectionCode, cle, patch = {}) {
  const db = await openAppDatabase();
  const hasAvis = Object.prototype.hasOwnProperty.call(patch, 'avis');
  const hasCommentaire = Object.prototype.hasOwnProperty.call(patch, 'commentaire');
  if (!hasAvis && !hasCommentaire) return;

  // Read/merge/write used to let a delayed comment autosave restore an older
  // opinion. SQLite applies each partial patch atomically to the current row.
  await db.runAsync(
    `INSERT INTO controles_visite(visite_id,section_code,cle,avis,commentaire)
     VALUES(?,?,?,?,?)
     ON CONFLICT(visite_id,section_code,cle)
     DO UPDATE SET
       avis=CASE WHEN ? THEN excluded.avis ELSE controles_visite.avis END,
       commentaire=CASE WHEN ? THEN excluded.commentaire ELSE controles_visite.commentaire END`,
    [visiteId, sectionCode, cle, hasAvis ? (patch.avis ?? null) : null,
      hasCommentaire ? (patch.commentaire ?? null) : null, Number(hasAvis), Number(hasCommentaire)]
  );
}
