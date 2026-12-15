/** Local template identity follows an explicit copy, never its server target. */
import { createId } from './database/ids.js';
import { DEFAULT_TRAME_ID } from './trameRegistry.js';
import { lireContexteTrameVisite, lireTramePourVisite, MINI_CHAUFFERIE_VARIANT_KEY } from './visitTrameContext.js';

export async function copierContexteTrameVisite(db, source, cible, sourceDefinition = null) {
  if (!source?.id || !cible?.id || source.id === cible.id
      || (source.trame_id || DEFAULT_TRAME_ID) !== DEFAULT_TRAME_ID
      || (cible.trame_id || DEFAULT_TRAME_ID) !== DEFAULT_TRAME_ID) return false;
  const definition = sourceDefinition || await lireTramePourVisite(db, source);
  if (definition.variantKey !== MINI_CHAUFFERIE_VARIANT_KEY) return false;
  // An explicitly selected remote template, even without its reference yet,
  // must never be replaced by inference from another visit.
  if (String(cible.api_remote_trame_id || '').trim() || await lireContexteTrameVisite(db, cible)) return false;
  const details = {
    schemaVersion: 1,
    sourceType: 'visit_template_copy',
    sourceVisitId: String(source.id),
    miniChaufferie: { version: 1, nom: 'MINI-CHAUFFERIE' },
  };
  await db.runAsync(`INSERT INTO provenances(id,entite_type,entite_id,origine,reference_externe,details_json)
    VALUES(?,'visite',?,'copie_locale',?,?)`, [createId(), cible.id, String(source.id), JSON.stringify(details)]);
  return true;
}
