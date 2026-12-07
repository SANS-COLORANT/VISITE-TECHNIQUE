/**
 * « Rien oublier » : ce qu'une visite doit rapporter au bureau.
 * Module pur (testable sous Node).
 *
 * Trois sources, dans cet ordre :
 *   1. la liste du métier (type de Mission), livrée par METRA ;
 *   2. les réglages « partout » de l'utilisateur ;
 *   3. les réglages de la Mission.
 * Les champs obligatoires des trames s'y ajoutent toujours : l'utilisateur
 * les règle lui-même dans le constructeur.
 *
 * Jamais bloquant : la liste rappelle, l'utilisateur peut toujours partir.
 * Les réglages sont rangés dans mission_vocabulary (genre « oubli_regle »,
 * archived = 1 pour une règle coupée) : aucune migration.
 */
import { getMissionFieldPlaybook } from './missionFieldPlaybooks.js';

export const OUBLI_KIND = 'oubli_regle';

const ALL = ['diagnostic', 'study', 'works', 'reception', 'passation', 'campaign', 'control'];

/**
 * Règles connues. `bases` : socles de métier où la règle est active d'office.
 * `famille` : photos, valeurs, lieux, constats ou suivi (les quatre oublis
 * cités par l'utilisateur, plus le suivi des points).
 */
export const OUBLI_REGLES = Object.freeze([
  { key: 'fiche_attendue', famille: 'lieux', label: 'Une fiche sur chaque lieu ou équipement prévu par une trame', bases: ALL },
  { key: 'fiche_obligatoire', famille: 'valeurs', label: 'Champs obligatoires des fiches remplis', bases: ALL },
  { key: 'constat_non_conforme', famille: 'constats', label: 'Un constat écrit pour chaque avis non conforme', bases: ALL },
  { key: 'hors_seuil_commentaire', famille: 'valeurs', label: 'Un commentaire sur chaque valeur hors seuil', bases: ALL },
  { key: 'photo_reserve', famille: 'photos', label: 'Une photo pour chaque réserve ou écart', bases: ALL },
  { key: 'constat_point', famille: 'constats', label: 'Une description pour chaque réserve ou écart', bases: ALL },
  { key: 'photo_ensemble', famille: 'photos', label: 'Une photo d’ensemble du site', bases: ['diagnostic', 'study', 'reception', 'passation', 'campaign', 'control'] },
  { key: 'photo_equipement', famille: 'photos', label: 'Une photo de chaque équipement vu (plaque)', bases: ['diagnostic', 'study', 'reception', 'passation', 'campaign', 'control'] },
  { key: 'photos_habituelles', famille: 'photos', label: 'Les photos prises d’habitude sur les Missions du même type', bases: ALL },
  { key: 'lieux_non_vus', famille: 'lieux', label: 'Chaque local équipé du site visité', bases: ['diagnostic', 'study', 'passation', 'campaign', 'control'] },
  { key: 'mesures_metier', famille: 'valeurs', label: 'Les mesures habituelles du métier relevées', bases: ['diagnostic', 'study', 'reception', 'campaign', 'control'] },
  { key: 'documents_attendus', famille: 'documents', label: 'Documents attendus demandés sur place', bases: ALL },
  { key: 'suivi_points', famille: 'suivi', label: 'Un responsable et une échéance pour chaque point ouvert', bases: ALL },
  { key: 'repris_confirme', famille: 'valeurs', label: 'Chaque valeur reprise de la dernière fois confirmée sur place', bases: ALL },
  { key: 'ecart_commentaire', famille: 'valeurs', label: 'Un commentaire sur chaque écart fort avec la dernière fois', bases: ALL },
  { key: 'appris', famille: 'visite', label: 'Rappeler ce qui est souvent oublié sur les Missions du même type', bases: ALL },
]);

export const OUBLI_FAMILLES = Object.freeze([
  { key: 'visite', label: 'Visite' },
  { key: 'photos', label: 'Photos' },
  { key: 'valeurs', label: 'Valeurs et relevés' },
  { key: 'lieux', label: 'Lieux' },
  { key: 'constats', label: 'Constats' },
  { key: 'documents', label: 'Documents' },
  { key: 'suivi', label: 'Suivi des points' },
]);

/** Socle de métier (works, reception…) d'un type de Mission. */
export function baseMetier(missionType) {
  return getMissionFieldPlaybook(missionType)?.base || 'diagnostic';
}

/**
 * Règles résolues pour une Mission : [{ key, label, famille, active, source }].
 * source : 'metier' | 'partout' | 'mission'.
 */
export function reglesOubli({ missionType = null, missionId = null, rows = [] } = {}) {
  const base = baseMetier(missionType);
  const mine = (rows || []).filter((r) => r && r.kind === OUBLI_KIND);
  return OUBLI_REGLES.map((regle) => {
    let active = regle.bases.includes(base);
    let source = 'metier';
    const partout = mine.find((r) => r.scope === 'global' && r.key === regle.key);
    if (partout) { active = !Number(partout.archived); source = 'partout'; }
    const mission = missionId ? mine.find((r) => r.scope === 'mission' && r.mission_id === missionId && r.key === regle.key) : null;
    if (mission) { active = !Number(mission.archived); source = 'mission'; }
    return { key: regle.key, label: regle.label, famille: regle.famille, active, source };
  });
}

export function reglesActives(regles) {
  return new Set((regles || []).filter((r) => r.active).map((r) => r.key));
}

/** Mesures habituelles du métier encore absentes (comparaison sans accents ni casse). */
export function mesuresMetierManquantes(missionType, saisies = []) {
  const norm = (v) => String(v || '').normalize('NFD').replace(/[̀-ͯ]/g, '').trim().toLowerCase();
  const faites = new Set((saisies || []).map((m) => norm(m?.type)));
  return (getMissionFieldPlaybook(missionType)?.measures || [])
    .filter((m) => !faites.has(norm(m.type)))
    .map((m) => m.label || m.type);
}

/** Libellé court d'une liste (« A, B, C et 2 autres »). */
export function resumeListe(items, max = 3) {
  const list = (items || []).filter(Boolean);
  if (list.length <= max) return list.join(', ');
  return `${list.slice(0, max).join(', ')} et ${list.length - max} autre(s)`;
}

/** Où mène le bouton « Aller » d'un oubli. Null : ligne seulement informative. */
export function destinationOubli(item, { missionId, visitId = null, siteId = null } = {}) {
  const type = item?.entity_type;
  const id = item?.entity_id;
  if (type === 'form_entry' && id) return { route: 'MissionFormFill', params: { missionId, entryId: id, showMissing: true } };
  if (type === 'form_target' && id) {
    const [formId, targetId] = String(id).split('|');
    return { route: 'MissionForms', params: { missionId, newEntryFormId: formId, newEntryTargetId: targetId || null } };
  }
  if (type === 'form' && id) return { route: 'MissionForms', params: { missionId, newEntryFormId: id } };
  if (type === 'location' && id) return { context: { locationId: id } };
  if (type === 'equipment' && id) return { route: 'MissionEquipment', params: { missionId, equipmentId: id, siteId } };
  if (type === 'point') return { route: 'MissionActions', params: { missionId, siteId: siteId || null, pointId: id || null } };
  if (type === 'expected_document') return { route: 'MissionDocuments', params: { missionId } };
  if (type === 'test_run') return { route: 'MissionTests', params: { missionId, visitId } };
  if (type === 'measurement_campaign') return { route: 'MissionMeasurementCampaign', params: { missionId } };
  if (type === 'visit_photo') return { action: 'photo' };
  if (type === 'visit_photo_habituelle') return { action: 'photos' };
  if (type === 'visit_measure') return { action: 'measure' };
  return null;
}
