/**
 * Données propres partout (lot 3) : modèle pur, testable sous Node.
 * Une ligne par élément, colonnes stables en français, dates jj/mm/aaaa,
 * valeur et unité séparées, identifiant fixe (pour mettre à jour au lieu de
 * dupliquer), nom de photo dans la ligne. Sert au CSV (Power BI, Access,
 * SharePoint), à « Mon tableau Excel » et aux sorties de fin de visite.
 */
import { missionDate, missionLabel } from './missionLabels.js';

const CLOSED = new Set(['closed', 'no_follow_up', 'cancelled', 'done', 'validated']);

/** « Chaufferie Nord » → « Chaufferie-Nord » (sans accents ni caractères gênants). */
export function fileSlug(value, max = 40) {
  return String(value || '')
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-+|-+$/g, '')
    .slice(0, max).replace(/-+$/g, '');
}

function isoDay(value) {
  const fr = missionDate(value);
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(fr);
  return m ? `${m[3]}-${m[2]}-${m[1]}` : '';
}

function extensionOf(uri) {
  const m = /\.([a-zA-Z0-9]{2,5})(?:\?.*)?$/.exec(String(uri || ''));
  return m ? `.${m[1].toLowerCase()}` : '.jpg';
}

/**
 * Noms de photos « Site_Local_Constat_date » (date AAAA-MM-JJ pour trier),
 * uniques : _2, _3… si deux photos donneraient le même nom.
 */
export function assignPhotoNames(photos = [], { pointLabels = new Map() } = {}) {
  const taken = new Map();
  const out = new Map();
  for (const p of photos) {
    const constat = p.point_id && pointLabels.get(p.point_id) ? pointLabels.get(p.point_id) : (p.label || p.equipment_type || 'Photo');
    const role = p.phase_role === 'after' ? 'apres' : p.phase_role === 'before' ? 'avant' : '';
    const parts = [fileSlug(p.site_name, 30), fileSlug(p.location_label, 30), fileSlug(constat, 40), role, isoDay(p.taken_at || p.created_at)].filter(Boolean);
    const base = parts.join('_') || 'Photo';
    const n = (taken.get(base) || 0) + 1;
    taken.set(base, n);
    out.set(p.id, `${base}${n > 1 ? `_${n}` : ''}${extensionOf(p.file_uri)}`);
  }
  return out;
}

const num = (v) => (v === null || v === undefined || v === '' || !Number.isFinite(Number(v)) ? '' : Number(v));

/** Tables propres : définition des colonnes (libellé stable, clé). */
export const CLEAN_TABLES = Object.freeze({
  points: { label: 'Réserves et points', file: 'Reserves_points', columns: [
    ['id', 'Identifiant'], ['mission', 'Mission'], ['site', 'Site'], ['local', 'Local'], ['type', 'Type'], ['intitule', 'Intitulé'],
    ['description', 'Description'], ['statut', 'Statut'], ['priorite', 'Priorité'], ['entreprise', 'Entreprise'], ['echeance', 'Échéance'],
    ['constat', 'Date de constat'], ['levee', 'Date de levée'], ['visite', 'Visite'], ['photos', 'Photos'],
  ] },
  actions: { label: 'Actions', file: 'Actions', columns: [
    ['id', 'Identifiant'], ['mission', 'Mission'], ['site', 'Site'], ['intitule', 'Intitulé'], ['statut', 'Statut'], ['priorite', 'Priorité'],
    ['responsable', 'Responsable'], ['echeance', 'Échéance'], ['cout', 'Coût estimé'], ['devise', 'Devise'], ['reserve', 'Réserve d’origine'], ['cloture', 'Date de clôture'],
  ] },
  mesures: { label: 'Mesures', file: 'Mesures', columns: [
    ['id', 'Identifiant'], ['mission', 'Mission'], ['site', 'Site'], ['equipement', 'Équipement'], ['grandeur', 'Grandeur'], ['valeur', 'Valeur'],
    ['unite', 'Unité'], ['texte', 'Valeur texte'], ['controle', 'Contrôle'], ['date', 'Date'], ['visite', 'Visite'],
  ] },
  photos: { label: 'Photos', file: 'Photos', columns: [
    ['id', 'Identifiant'], ['fichier', 'Nom de fichier'], ['site', 'Site'], ['local', 'Local'], ['libelle', 'Libellé'], ['role', 'Rôle'],
    ['reserve', 'Réserve'], ['date', 'Date'], ['visite', 'Visite'],
  ] },
  visites: { label: 'Visites', file: 'Visites', columns: [
    ['id', 'Identifiant'], ['mission', 'Mission'], ['site', 'Site'], ['type', 'Type'], ['date', 'Date'], ['statut', 'Statut'],
  ] },
  valeurs: { label: 'Valeurs de trames', file: 'Valeurs_trames', columns: [
    ['id', 'Identifiant'], ['visite', 'Visite'], ['site', 'Site'], ['local', 'Local'], ['champ', 'Champ'], ['valeur', 'Valeur'], ['unite', 'Unité'],
  ] },
});

function visitTitle(v) {
  if (!v) return '';
  return [v.visit_type ? missionLabel('visitType', v.visit_type) : 'Visite', missionDate(v.visit_date || v.started_at || v.created_at)].filter(Boolean).join(' du ');
}

/** Restreint les données à une visite (ce qui y a été constaté, mesuré, photographié). */
export function scopeToVisit(data, visitId) {
  if (!visitId) return data;
  const points = (data.points || []).filter((p) => p.visit_origin_id === visitId || (data.photos || []).some((ph) => ph.visit_id === visitId && ph.point_id === p.id));
  const pointIds = new Set(points.map((p) => p.id));
  return {
    ...data,
    visits: (data.visits || []).filter((v) => v.id === visitId),
    points,
    actions: (data.actions || []).filter((a) => a.source_point_id && pointIds.has(a.source_point_id)),
    measures: (data.measures || []).filter((m) => m.visit_id === visitId),
    photos: (data.photos || []).filter((ph) => ph.visit_id === visitId),
    values: (data.values || []).filter((v) => v.visit_id === visitId),
  };
}

/** Les six tables propres, prêtes pour CSV / Excel. */
export function buildCleanTables(source = {}, { visitId = null } = {}) {
  const data = scopeToVisit({ points: [], actions: [], measures: [], photos: [], visits: [], values: [], ...source }, visitId);
  const mission = source.mission?.label || source.mission?.reference || '';
  const visitsById = new Map((source.visits || []).map((v) => [v.id, v]));
  const pointLabels = new Map((source.points || []).map((p) => [p.id, p.label]));
  const photoNames = assignPhotoNames(data.photos, { pointLabels });
  const photosByPoint = new Map();
  for (const ph of data.photos) if (ph.point_id) photosByPoint.set(ph.point_id, [...(photosByPoint.get(ph.point_id) || []), photoNames.get(ph.id)]);
  const who = (r) => [r.responsible_company, r.responsible_name].filter(Boolean).join(' · ');
  const make = (key, rows) => ({ key, label: CLEAN_TABLES[key].label, file: CLEAN_TABLES[key].file, columns: CLEAN_TABLES[key].columns.map(([, l]) => l), keys: CLEAN_TABLES[key].columns.map(([k]) => k), rows });
  return {
    points: make('points', data.points.map((p) => ({
      id: p.id, mission, site: p.site_name || '', local: p.location_label || '', type: missionLabel('pointType', p.type, 'Point'), intitule: p.label || '',
      description: p.description || '', statut: missionLabel('pointStatus', p.status), priorite: p.priority || '', entreprise: who(p),
      echeance: missionDate(p.due_date) || p.due_text || '', constat: missionDate(p.source_date || p.created_at),
      levee: CLOSED.has(p.status) ? missionDate(p.closed_at || p.verified_at || p.updated_at) : '', visite: visitTitle(visitsById.get(p.visit_origin_id)),
      photos: (photosByPoint.get(p.id) || []).join(' | '),
    }))),
    actions: make('actions', data.actions.map((a) => ({
      id: a.id, mission, site: a.site_name || '', intitule: a.label || '', statut: missionLabel('actionStatus', a.status), priorite: a.priority || '',
      responsable: who(a), echeance: missionDate(a.due_date) || a.due_text || '', cout: num(a.cost_estimate), devise: a.cost_estimate ? (a.cost_currency || 'EUR') : '',
      reserve: a.source_point_id || '', cloture: CLOSED.has(a.status) ? missionDate(a.closed_at || a.updated_at) : '',
    }))),
    mesures: make('mesures', data.measures.map((m) => ({
      id: m.id, mission, site: m.site_name || '', equipement: [m.equipment_type, m.equipment_brand].filter(Boolean).join(' '), grandeur: m.type || '',
      valeur: num(m.value_number), unite: m.unit || '', texte: m.value_number === null || m.value_number === undefined ? (m.value_text || '') : '',
      controle: m.anomaly_status === 'to_check' ? 'Hors plage' : m.anomaly_status ? 'Dans la plage' : '', date: missionDate(m.measured_at || m.created_at), visite: visitTitle(visitsById.get(m.visit_id)),
    }))),
    photos: make('photos', data.photos.map((ph) => ({
      id: ph.id, fichier: photoNames.get(ph.id), site: ph.site_name || '', local: ph.location_label || '', libelle: ph.label || '',
      role: ph.phase_role === 'after' ? 'Après' : ph.phase_role === 'before' ? 'Avant' : 'Constat', reserve: ph.point_id ? (pointLabels.get(ph.point_id) || '') : '',
      date: missionDate(ph.taken_at || ph.created_at), visite: visitTitle(visitsById.get(ph.visit_id)),
    }))),
    visites: make('visites', data.visits.map((v) => ({
      id: v.id, mission, site: v.site_name || '', type: v.visit_type ? missionLabel('visitType', v.visit_type) : 'Visite', date: missionDate(v.visit_date || v.started_at || v.created_at), statut: missionLabel('visitStatus', v.status),
    }))),
    valeurs: make('valeurs', data.values.filter((v) => !String(v.field_code || '').startsWith('__meta.')).map((v) => ({
      id: v.id, visite: visitTitle(visitsById.get(v.visit_id)), site: v.site_name || '', local: v.location_label || '', champ: v.field_label || v.field_code,
      valeur: v.value_number !== null && v.value_number !== undefined ? num(v.value_number) : v.value_boolean !== null && v.value_boolean !== undefined ? (v.value_boolean ? 'Oui' : 'Non') : v.value_date ? missionDate(v.value_date) : (v.value_text || ''),
      unite: v.unit || '',
    }))),
    photoNames,
  };
}

function csvCell(value, sep) {
  if (value === null || value === undefined) return '';
  const text = typeof value === 'number' ? String(value).replace('.', ',') : String(value);
  return /["\r\n]/.test(text) || text.includes(sep) ? `"${text.replace(/"/g, '""')}"` : text;
}

/** CSV « Excel français » : séparateur ; , décimales à virgule, BOM UTF-8. */
export function toCsv(table, { sep = ';' } = {}) {
  const lines = [table.columns.map((c) => csvCell(c, sep)).join(sep)];
  for (const row of table.rows) lines.push(table.keys.map((k) => csvCell(row[k], sep)).join(sep));
  return `﻿${lines.join('\r\n')}\r\n`;
}

/** Texte propre à coller dans un courriel ou Teams, pour une visite. */
export function visitSummaryText(source, visitId) {
  const t = buildCleanTables(source, { visitId });
  const visit = (source.visits || []).find((v) => v.id === visitId);
  const mission = source.mission?.label || source.mission?.reference || 'Mission';
  const lines = [`${mission} — ${visitTitle(visit) || 'Visite'}${visit?.site_name ? ` — ${visit.site_name}` : ''}`, ''];
  const open = t.points.rows.filter((r) => !['Clôturé', 'Sans suite', 'Annulé'].includes(r.statut));
  lines.push(`Constats : ${t.points.rows.length} (${open.length} ouvert${open.length > 1 ? 's' : ''})`);
  for (const r of t.points.rows.slice(0, 15)) lines.push(`• ${r.intitule}${r.local ? ` (${r.local})` : ''} — ${r.statut}${r.entreprise ? ` — ${r.entreprise}` : ''}${r.echeance ? ` — échéance ${r.echeance}` : ''}`);
  if (t.points.rows.length > 15) lines.push(`• … et ${t.points.rows.length - 15} autres`);
  const out = t.mesures.rows.filter((r) => r.controle === 'Hors plage');
  if (t.mesures.rows.length) {
    lines.push('', `Mesures : ${t.mesures.rows.length}${out.length ? `, dont ${out.length} hors plage` : ''}`);
    for (const r of out.slice(0, 10)) lines.push(`• ${r.grandeur} : ${String(r.valeur).replace('.', ',')}${r.unite ? ` ${r.unite}` : ''}${r.equipement ? ` (${r.equipement})` : ''}`);
  }
  if (t.actions.rows.length) {
    lines.push('', 'Actions :');
    for (const r of t.actions.rows.slice(0, 10)) lines.push(`• ${r.intitule}${r.responsable ? ` — ${r.responsable}` : ''}${r.echeance ? ` — ${r.echeance}` : ''}`);
  }
  if (t.photos.rows.length) lines.push('', `Photos : ${t.photos.rows.length}`);
  return lines.join('\n').trim();
}
