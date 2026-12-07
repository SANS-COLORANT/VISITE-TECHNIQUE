/**
 * « Rien oublier » : détection des oublis d'une visite ou d'une Mission.
 * Fonctions pures recevant `db` (testées sous Node avec node:sqlite et toutes
 * les migrations). Lecture seule, sauf les réglages et « Ignorer ».
 *
 * Périmètre « visite » : le site de la visite et les lieux qu'elle a touchés.
 * Périmètre « mission » : tout le dossier (bloc « Reste à faire »).
 * Rien n'est bloquant : chaque oubli se lit, s'ouvre ou s'ignore.
 */
import { ecartsSansCommentaire, normalizeFormFields, reprisNonRevus, summarizeEntry, isEmptyValue } from './missionFormEngine.js';
import { queryPreviousEntry } from './missionFormsQueries.js';
import { OUBLI_KIND, OUBLI_REGLES, reglesOubli, reglesActives, mesuresMetierManquantes, resumeListe } from './missionOublis.js';
import { appliquerAppris, queryAppris } from './missionApprentissage.js';
import { queryPhotosVisite } from './missionPhotosHabituelles.js';

const json = (raw, fallback) => {
  try { return raw ? JSON.parse(raw) : fallback; } catch { return fallback; }
};
const newId = (prefix) => `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
const nomEquipement = (e) => [e.type, e.brand, e.model].filter(Boolean).join(' · ') || 'Équipement';
const DOCS_RECUS = ['received', 'validated', 'up_to_date', 'not_existing'];
const TROP = 8; // au-delà, une seule ligne par trame plutôt qu'une ligne par cible

/** Clé stable d'un oubli (même clé que l'index unique de mission_visit_checks). */
export const cleOubli = (item) => `${item.check_key}|${item.entity_type || ''}|${item.entity_id || ''}`;

export async function queryReglesOubli(db, missionId, missionType) {
  const rows = await db.getAllAsync(
    `SELECT * FROM mission_vocabulary WHERE kind=? AND (scope='global' OR (scope='mission' AND mission_id=?))`,
    [OUBLI_KIND, missionId || null]
  ).catch(() => []);
  return reglesOubli({ missionType, missionId, rows });
}

/** Allume ou coupe une règle, pour la Mission ou partout. */
export async function saveRegleOubli(db, { scope = 'mission', missionId = null, key, active }) {
  const regle = OUBLI_REGLES.find((r) => r.key === key);
  if (!regle) throw new Error('Règle inconnue.');
  if (scope === 'mission' && !missionId) throw new Error('Mission requise.');
  const mission = scope === 'mission' ? missionId : null;
  const existing = await db.getFirstAsync(
    `SELECT id FROM mission_vocabulary WHERE scope=? AND COALESCE(mission_id,'')=COALESCE(?,'') AND kind=? AND key=?`,
    [scope, mission, OUBLI_KIND, key]
  );
  if (existing) {
    await db.runAsync(`UPDATE mission_vocabulary SET archived=?,label=?,updated_at=datetime('now') WHERE id=?`, [active ? 0 : 1, regle.label, existing.id]);
    return existing.id;
  }
  const id = newId('mvoc');
  await db.runAsync(
    `INSERT INTO mission_vocabulary(id,scope,mission_id,kind,key,label,archived) VALUES(?,?,?,?,?,?,?)`,
    [id, scope, mission, OUBLI_KIND, key, regle.label, active ? 0 : 1]
  );
  return id;
}

/** Revient à la liste du métier (ou au réglage « partout ») pour cette règle. */
export async function resetRegleOubli(db, { scope = 'mission', missionId = null, key }) {
  await db.runAsync(
    `DELETE FROM mission_vocabulary WHERE scope=? AND COALESCE(mission_id,'')=COALESCE(?,'') AND kind=? AND key=?`,
    [scope, scope === 'mission' ? missionId : null, OUBLI_KIND, key]
  );
}

/** « Ignorer pour cette visite » : l'oubli ne revient plus sur cette visite. */
export async function ignoreOubli(db, { missionId, visitId, item }) {
  if (!visitId || !item?.check_key) return;
  await db.runAsync(
    `INSERT INTO mission_visit_checks(id,mission_id,visit_id,check_key,label,status,severity,entity_type,entity_id,message)
     VALUES(?,?,?,?,?,?,?,?,?,?)
     ON CONFLICT(visit_id,check_key,COALESCE(entity_type,''),COALESCE(entity_id,''))
     DO UPDATE SET status='ignored',updated_at=datetime('now')`,
    [newId('mvcheck'), missionId, visitId, item.check_key, item.label || item.check_key, 'ignored', item.severity || 'info', item.entity_type || null, item.entity_id || null, item.message || null]
  );
}

/**
 * Liste des oublis : [{ check_key, label, severity, entity_type, entity_id, message, famille }],
 * avertissements d'abord. `ignored: false` retire ceux ignorés sur la visite.
 */
export async function queryOublis(db, { missionId, visitId = null, perimetre = null, withIgnored = false } = {}) {
  const scope = perimetre || (visitId ? 'visite' : 'mission');
  const mission = await db.getFirstAsync('SELECT id,type FROM missions WHERE id=?', [missionId]);
  if (!mission) return [];
  const visit = visitId ? await db.getFirstAsync('SELECT * FROM mission_visits WHERE id=? AND mission_id=?', [visitId, missionId]) : null;
  if (scope === 'visite' && !visit) return [];
  const regles = await queryReglesOubli(db, missionId, mission.type);
  const actif = reglesActives(regles);
  const famille = Object.fromEntries(OUBLI_REGLES.map((r) => [r.key, r.famille]));
  const out = [];
  const push = (regle, checkKey, label, severity, entityType, entityId, message) => {
    out.push({ check_key: checkKey, label, severity, entity_type: entityType || null, entity_id: entityId || null, message: message || null, famille: famille[regle] || (regle === 'visite' ? 'visite' : 'suivi'), regle });
  };

  // ---- Périmètre : sites, locaux, équipements ------------------------------
  const missionSites = await db.getAllAsync(
    `SELECT s.id,s.name FROM mission_sites s JOIN mission_site_links l ON l.site_id=s.id WHERE l.mission_id=? ORDER BY s.name COLLATE NOCASE`,
    [missionId]
  );
  // Tri naturel : SST-2 avant SST-10.
  missionSites.sort((a, b) => String(a.name || '').localeCompare(String(b.name || ''), 'fr', { numeric: true, sensitivity: 'base' }));
  const siteIds = missionSites.map((s) => s.id);
  const marks = siteIds.map(() => '?').join(',') || "''";
  const locations = siteIds.length ? await db.getAllAsync(`SELECT id,site_id,label FROM mission_locations WHERE site_id IN (${marks})`, siteIds) : [];
  const equipment = siteIds.length ? await db.getAllAsync(`SELECT id,site_id,location_id,type,brand,model FROM mission_equipment WHERE site_id IN (${marks})`, siteIds) : [];
  const siteOf = new Map();
  for (const s of missionSites) siteOf.set(`site:${s.id}`, s.id);
  for (const l of locations) siteOf.set(`location:${l.id}`, l.site_id);
  for (const e of equipment) siteOf.set(`equipment:${e.id}`, e.site_id);

  let enPerimetre = () => true;
  if (scope === 'visite' && visit.site_id) {
    const touches = new Set([visit.site_id]);
    const autres = await db.getAllAsync(
      `SELECT target_type,target_id FROM mission_form_entries WHERE mission_id=? AND visit_id=? AND target_id IS NOT NULL`,
      [missionId, visitId]
    );
    for (const row of autres) {
      const site = siteOf.get(`${row.target_type}:${row.target_id}`);
      if (site) touches.add(site);
    }
    for (const row of await db.getAllAsync('SELECT DISTINCT site_id FROM mission_points WHERE visit_origin_id=? AND site_id IS NOT NULL', [visitId])) touches.add(row.site_id);
    enPerimetre = (siteId) => !siteId || touches.has(siteId);
  }
  const cibleEnPerimetre = (type, id) => (type === 'mission' || type === 'free' || !id ? true : enPerimetre(siteOf.get(`${type}:${id}`)));

  // ---- Trames : fiches attendues, obligatoires, constats, seuils ----------
  const forms = await db.getAllAsync(
    `SELECT f.* FROM mission_form_links l JOIN mission_forms f ON f.id=l.form_id WHERE l.mission_id=? AND COALESCE(f.archived,0)=0 ORDER BY l.sort_order,l.created_at`,
    [missionId]
  );
  const entries = await db.getAllAsync('SELECT * FROM mission_form_entries WHERE mission_id=? ORDER BY created_at', [missionId]);
  const formById = new Map(forms.map((f) => [f.id, f]));

  if (actif.has('fiche_attendue')) {
    for (const form of forms) {
      const type = form.target_type;
      const faites = new Set(entries.filter((e) => e.form_id === form.id).map((e) => e.target_id || '__'));
      if (type === 'mission') {
        if (!faites.size) push('fiche_attendue', 'fiche_attendue', `Fiche « ${form.label} » jamais ouverte`, 'warning', 'form', form.id, 'Trame de la Mission');
        continue;
      }
      let cibles = [];
      if (type === 'site') cibles = missionSites.map((s) => ({ id: s.id, label: s.name }));
      else if (type === 'location') cibles = locations.map((l) => ({ id: l.id, label: l.label }));
      else if (type === 'equipment') cibles = equipment.map((e) => ({ id: e.id, label: nomEquipement(e) }));
      else continue;
      const manquantes = cibles.filter((c) => !faites.has(c.id) && cibleEnPerimetre(type, c.id));
      if (!manquantes.length) continue;
      if (manquantes.length > TROP) {
        push('fiche_attendue', 'fiche_attendue', `Fiche « ${form.label} » : ${manquantes.length} sans fiche`, 'warning', 'form', form.id, resumeListe(manquantes.map((c) => c.label), 4));
      } else {
        for (const c of manquantes) push('fiche_attendue', 'fiche_attendue', `Fiche « ${form.label} » non remplie`, 'warning', 'form_target', `${form.id}|${c.id}`, c.label);
      }
    }
  }

  for (const entry of entries) {
    const form = formById.get(entry.form_id);
    if (!form || !cibleEnPerimetre(entry.target_type, entry.target_id)) continue;
    if (scope === 'visite' && (entry.target_type === 'mission' || entry.target_type === 'free') && entry.visit_id !== visitId && entry.status === 'done') continue;
    const fields = normalizeFormFields(form.fields_json);
    const values = json(entry.values_json, {});
    const summary = summarizeEntry(fields, values);
    const label = (key) => fields.find((f) => f.key === key)?.label || key;
    const cible = entry.target_label || form.label;
    if (actif.has('fiche_obligatoire') && summary.missing.length) {
      push('fiche_obligatoire', 'fiche_obligatoire', `Fiche « ${form.label} » : ${summary.missing.length} obligatoire(s) vide(s)`, 'warning', 'form_entry', entry.id, `${cible} · ${resumeListe(summary.missing.map(label))}`);
    }
    if (actif.has('constat_non_conforme')) {
      const sans = summary.nonConform.filter((k) => isEmptyValue(values[`${k}__note`]));
      if (sans.length) push('constat_non_conforme', 'constat_non_conforme', 'Non conforme sans constat', 'warning', 'form_entry', entry.id, `${cible} · ${resumeListe(sans.map(label))}`);
    }
    if (actif.has('hors_seuil_commentaire')) {
      const sans = summary.outOfRange.filter((k) => isEmptyValue(values[`${k}__note`]));
      if (sans.length) push('hors_seuil_commentaire', 'hors_seuil_commentaire', 'Valeur hors seuil sans commentaire', 'warning', 'form_entry', entry.id, `${cible} · ${resumeListe(sans.map(label))}`);
    }
    // Comparer à la dernière fois : valeurs reprises jamais confirmées, écarts forts sans commentaire.
    if (actif.has('repris_confirme')) {
      const nonRevus = reprisNonRevus(fields, values);
      if (nonRevus.length) push('repris_confirme', 'repris_non_revu', `Fiche « ${form.label} » : ${nonRevus.length} valeur(s) reprise(s) à confirmer`, 'info', 'form_entry', entry.id, `${cible} · ${resumeListe(nonRevus.map((x) => x.label))}`);
    }
    const aComparer = scope === 'visite' ? entry.visit_id === visitId : entry.status !== 'done';
    if (actif.has('ecart_commentaire') && aComparer && fields.some((f) => ['number', 'calc', 'percent'].includes(f.type))) {
      const avant = await queryPreviousEntry(db, entry.id).catch(() => null);
      const ecarts = avant ? ecartsSansCommentaire(fields, values, json(avant.values_json, {})) : [];
      if (ecarts.length) push('ecart_commentaire', 'ecart_sans_commentaire', 'Écart fort avec la dernière fois sans commentaire', 'warning', 'form_entry', entry.id, `${cible} · ${resumeListe(ecarts.map((x) => `${x.label} ${x.texte}`), 2)}`);
    }
  }

  // ---- Réserves et écarts : photo, constat, suivi --------------------------
  const pointsSql = scope === 'visite'
    ? `SELECT * FROM mission_points WHERE mission_id=? AND visit_origin_id=? AND status NOT IN ('closed','cancelled','no_follow_up') ORDER BY created_at LIMIT 60`
    : `SELECT * FROM mission_points WHERE mission_id=? AND visit_origin_id IS NOT NULL AND status NOT IN ('closed','cancelled','no_follow_up') ORDER BY created_at LIMIT 200`;
  const points = await db.getAllAsync(pointsSql, scope === 'visite' ? [missionId, visitId] : [missionId]);
  if (points.length) {
    const ids = points.map((p) => p.id);
    const pm = ids.map(() => '?').join(',');
    const avecPhoto = new Set((await db.getAllAsync(`SELECT DISTINCT point_id FROM mission_photos WHERE point_id IN (${pm})`, ids)).map((r) => r.point_id));
    const avecNote = new Set([
      ...(await db.getAllAsync(`SELECT DISTINCT point_id FROM mission_notes WHERE point_id IN (${pm}) AND COALESCE(content,'')<>''`, ids)).map((r) => r.point_id),
      ...(await db.getAllAsync(`SELECT DISTINCT point_id FROM mission_voice_notes WHERE point_id IN (${pm}) AND COALESCE(transcript,'')<>''`, ids)).map((r) => r.point_id),
    ]);
    const details = new Map((await db.getAllAsync(`SELECT point_id,requested_action FROM mission_point_details WHERE point_id IN (${pm})`, ids).catch(() => [])).map((r) => [r.point_id, r]));
    const entryById = new Map(entries.map((e) => [e.id, e]));
    const ficheAPhoto = (point) => {
      if (point.source_type !== 'form_entry') return false;
      const entry = entryById.get(point.source_id);
      const form = entry && formById.get(entry.form_id);
      if (!form) return false;
      const values = json(entry.values_json, {});
      return normalizeFormFields(form.fields_json).some((f) => f.type === 'photo' && !isEmptyValue(values[f.key]));
    };
    for (const p of points) {
      if (!enPerimetre(p.site_id)) continue;
      const titre = p.label || p.description || 'Point';
      const ecart = p.type === 'reserve' || p.type === 'control';
      if (ecart && actif.has('photo_reserve') && !avecPhoto.has(p.id) && !ficheAPhoto(p)) {
        push('photo_reserve', 'photo_reserve', p.type === 'reserve' ? 'Réserve sans photo' : 'Écart sans photo', 'warning', 'point', p.id, titre);
      }
      if (ecart && actif.has('constat_point') && !String(p.description || '').trim() && !avecNote.has(p.id)) {
        push('constat_point', 'constat_point', p.type === 'reserve' ? 'Réserve sans constat' : 'Écart sans constat', 'warning', 'point', p.id, titre);
      }
      const suivi = ['reserve', 'action', 'request'].includes(p.type) || String(details.get(p.id)?.requested_action || '').trim();
      if (suivi && actif.has('suivi_points')) {
        if (!p.responsible_actor_id) push('suivi_points', 'point_responsible_missing', 'Point ouvert sans responsable', 'warning', 'point', p.id, titre);
        if (!String(p.due_date || p.due_text || '').trim()) push('suivi_points', 'point_due_missing', 'Point ouvert sans échéance', 'info', 'point', p.id, titre);
      }
    }
  }

  // ---- Documents attendus ---------------------------------------------------
  if (actif.has('documents_attendus')) {
    const docs = await db.getAllAsync(
      `SELECT id,site_id,label,due_date,due_text FROM mission_expected_documents
        WHERE mission_id=? AND document_id IS NULL AND status NOT IN (${DOCS_RECUS.map(() => '?').join(',')}) ORDER BY due_date LIMIT 30`,
      [missionId, ...DOCS_RECUS]
    );
    for (const d of docs) {
      if (!enPerimetre(d.site_id)) continue;
      const echeance = d.due_text || d.due_date;
      push('documents_attendus', 'expected_document_missing', 'Document attendu non reçu', 'info', 'expected_document', d.id, `${d.label}${echeance ? ` · attendu ${echeance}` : ''} · à demander sur place`);
    }
  }

  // ---- Ce qui ne concerne que la visite ------------------------------------
  if (scope === 'visite') {
    const siteId = visit.site_id || null;
    const counts = await db.getFirstAsync(
      `SELECT
        (SELECT COUNT(*) FROM mission_template_values WHERE visit_id=? AND field_code NOT LIKE '__meta.%') AS fields_count,
        (SELECT COUNT(*) FROM mission_points WHERE visit_origin_id=?) AS points_count,
        (SELECT COUNT(*) FROM mission_measures WHERE visit_id=?) AS measures_count,
        (SELECT COUNT(*) FROM mission_photos WHERE visit_id=?) AS photos_count,
        (SELECT COUNT(*) FROM mission_notes WHERE visit_id=?) AS notes_count,
        (SELECT COUNT(*) FROM mission_voice_notes WHERE visit_id=?) AS voice_count,
        (SELECT COUNT(*) FROM mission_form_entries WHERE visit_id=?) AS entries_count`,
      [visitId, visitId, visitId, visitId, visitId, visitId, visitId]
    );
    const total = Object.values(counts || {}).reduce((a, b) => a + Number(b || 0), 0);
    if (!total) push('visite', 'visit_empty', 'Visite sans donnée saisie', 'warning', null, null, 'Rien n’a encore été noté, photographié ou mesuré.');

    if (siteId && actif.has('photo_ensemble')) {
      const generale = await db.getFirstAsync(
        'SELECT COUNT(*) AS n FROM mission_photos WHERE visit_id=? AND location_id IS NULL AND equipment_id IS NULL AND point_id IS NULL',
        [visitId]
      );
      if (!Number(generale?.n || 0)) push('photo_ensemble', 'photo_ensemble_missing', 'Pas de photo d’ensemble du site', 'info', 'visit_photo', null, 'Une vue générale aide à se repérer au retour.');
    }

    if (actif.has('mesures_metier')) {
      const saisies = await db.getAllAsync('SELECT type FROM mission_measures WHERE visit_id=?', [visitId]);
      const manquantes = mesuresMetierManquantes(mission.type, saisies);
      if (manquantes.length) push('mesures_metier', 'mesures_metier_missing', 'Mesures habituelles non relevées', 'info', 'visit_measure', null, resumeListe(manquantes, 4));
    }

    if (siteId) {
      const surSite = equipment.filter((e) => e.site_id === siteId);
      const vus = new Set(surSite.length ? (await db.getAllAsync(
        `SELECT equipment_id AS id FROM mission_photos WHERE visit_id=? AND equipment_id IS NOT NULL
         UNION SELECT equipment_id FROM mission_measures WHERE visit_id=? AND equipment_id IS NOT NULL
         UNION SELECT equipment_id FROM mission_points WHERE visit_origin_id=? AND equipment_id IS NOT NULL
         UNION SELECT equipment_id FROM mission_voice_notes WHERE visit_id=? AND equipment_id IS NOT NULL`,
        [visitId, visitId, visitId, visitId]
      )).map((r) => r.id) : []);
      for (const e of entries) if (e.target_type === 'equipment' && (e.visit_id === visitId || (visit.started_at && e.updated_at >= visit.started_at))) vus.add(e.target_id);

      if (actif.has('photo_equipement')) {
        const sansPhoto = await db.getAllAsync(
          `SELECT e.id,e.type,e.brand,e.model FROM mission_equipment e
            WHERE e.site_id=? AND COALESCE(e.verification_status,'non_verifie') IN ('confirme','different','remplace')
              AND NOT EXISTS(SELECT 1 FROM mission_photos p WHERE p.equipment_id=e.id) LIMIT 20`,
          [siteId]
        );
        for (const e of sansPhoto) push('photo_equipement', 'equipment_photo_missing', 'Équipement vu sans photo', 'info', 'equipment', e.id, nomEquipement(e));
      }

      if (actif.has('lieux_non_vus') && total) {
        const locauxVus = new Set();
        for (const e of surSite) if (vus.has(e.id) && e.location_id) locauxVus.add(e.location_id);
        for (const r of await db.getAllAsync(
          `SELECT location_id FROM mission_photos WHERE visit_id=? AND location_id IS NOT NULL
           UNION SELECT location_id FROM mission_measures WHERE visit_id=? AND location_id IS NOT NULL
           UNION SELECT location_id FROM mission_points WHERE visit_origin_id=? AND location_id IS NOT NULL
           UNION SELECT location_id FROM mission_voice_notes WHERE visit_id=? AND location_id IS NOT NULL`,
          [visitId, visitId, visitId, visitId]
        )) locauxVus.add(r.location_id);
        for (const e of entries) if (e.target_type === 'location' && (e.visit_id === visitId || (visit.started_at && e.updated_at >= visit.started_at))) locauxVus.add(e.target_id);
        const equipes = new Set(surSite.map((e) => e.location_id).filter(Boolean));
        const nonVus = locations.filter((l) => l.site_id === siteId && equipes.has(l.id) && !locauxVus.has(l.id)).slice(0, 20);
        for (const l of nonVus) {
          const n = surSite.filter((e) => e.location_id === l.id).length;
          push('lieux_non_vus', 'location_not_seen', 'Local équipé sans rien de noté', 'info', 'location', l.id, `${l.label} · ${n} équipement(s)`);
        }
      }
    }

    // Repris tels quels de la checklist d'origine.
    const [aEvaluer, importes, essais, campagne] = await Promise.all([
      db.getAllAsync(
        `SELECT e.id,e.type,e.brand,e.model FROM mission_equipment e JOIN mission_site_links l ON l.site_id=e.site_id
          WHERE l.mission_id=? AND (? IS NULL OR e.site_id=?) AND COALESCE(e.state,'non_evalue')='non_evalue'
            AND COALESCE(e.verification_status,'non_verifie') IN ('confirme','different','remplace') LIMIT 20`,
        [missionId, siteId, siteId]
      ),
      db.getAllAsync(
        `SELECT e.id,e.type,e.brand,e.model FROM mission_equipment e JOIN mission_site_links l ON l.site_id=e.site_id
          WHERE l.mission_id=? AND (? IS NULL OR e.site_id=?) AND e.source_type IN ('excel_import','document','import')
            AND COALESCE(e.verification_status,'non_verifie') IN ('non_verifie','a_verifier') LIMIT 20`,
        [missionId, siteId, siteId]
      ),
      db.getAllAsync(
        `SELECT tr.id,p.label AS protocol_label,e.type AS equipment_type FROM mission_test_runs tr
           JOIN mission_test_protocols p ON p.id=tr.protocol_id LEFT JOIN mission_equipment e ON e.id=tr.equipment_id
          WHERE tr.mission_id=? AND tr.visit_id=? AND tr.status<>'completed' ORDER BY tr.created_at LIMIT 10`,
        [missionId, visitId]
      ),
      db.getFirstAsync(
        `SELECT COUNT(*) AS remaining FROM mission_measure_campaign_points cp JOIN mission_measure_campaigns c ON c.id=cp.campaign_id
          WHERE cp.mission_id=? AND (? IS NULL OR cp.site_id=? OR c.site_id=?) AND cp.status='planned'`,
        [missionId, siteId, siteId, siteId]
      ),
    ]);
    for (const e of aEvaluer) push('visite', 'equipment_state_missing', 'État équipement non évalué', 'info', 'equipment', e.id, nomEquipement(e));
    for (const e of importes) push('visite', 'imported_unverified', 'Équipement importé non vérifié sur le terrain', 'warning', 'equipment', e.id, nomEquipement(e));
    for (const run of essais) push('visite', 'test_run_unfinished', 'Essai commencé non terminé', 'warning', 'test_run', run.id, [run.protocol_label, run.equipment_type].filter(Boolean).join(' · '));
    if (Number(campagne?.remaining || 0) > 0) {
      push('visite', 'campaign_points_remaining', 'Campagne de mesures encore incomplète', 'info', 'measurement_campaign', null, `${campagne.remaining} point(s) restent au statut « À mesurer » sur ce site / cette Mission.`);
    }
  }

  // ---- Périmètre Mission : sites jamais visités ----------------------------
  if (scope === 'mission' && actif.has('lieux_non_vus') && missionSites.length > 1) {
    const visites = new Set((await db.getAllAsync('SELECT DISTINCT site_id FROM mission_visits WHERE mission_id=? AND site_id IS NOT NULL', [missionId])).map((r) => r.site_id));
    for (const e of entries) {
      const site = siteOf.get(`${e.target_type}:${e.target_id}`);
      if (site) visites.add(site);
    }
    for (const s of missionSites) if (!visites.has(s.id)) push('lieux_non_vus', 'site_not_seen', 'Site jamais visité', 'info', 'site', s.id, s.name);
  }

  // ---- Photos habituelles du type non encore prises (visite seulement) ---
  if (scope === 'visite' && actif.has('photos_habituelles')) {
    const manquantes = (await queryPhotosVisite(db, { missionType: mission.type, visitId }).catch(() => [])).filter((p) => !p.prise);
    if (manquantes.length) push('photos_habituelles', 'photos_habituelles_missing', `Photos habituelles non prises (${manquantes.length})`, 'info', 'visit_photo_habituelle', null, resumeListe(manquantes.map((p) => p.label), 4));
  }

  // ---- Souvent oublié sur les Missions du même type (visite seulement) ---
  if (scope === 'visite' && actif.has('appris')) {
    const appris = await queryAppris(db, { missionId, missionType: mission.type }).catch(() => null);
    if (appris) {
      const ici = entries.filter((e) => e.visit_id === visitId && formById.has(e.form_id)).map((e) => ({
        id: e.id, form_label: formById.get(e.form_id).label, target_label: e.target_label,
        fields: normalizeFormFields(formById.get(e.form_id).fields_json), values: json(e.values_json, {}),
      }));
      appliquerAppris(out, appris, ici, { obligatoiresDejaSignales: actif.has('fiche_obligatoire') });
    }
  }

  // Site de chaque oubli (classeur « Informations manquantes » par site).
  const entryById = new Map(entries.map((e) => [e.id, e]));
  const pointSite = new Map((await db.getAllAsync('SELECT id,site_id FROM mission_points WHERE mission_id=?', [missionId]).catch(() => [])).map((r) => [r.id, r.site_id]));
  const docSite = new Map((await db.getAllAsync('SELECT id,site_id FROM mission_expected_documents WHERE mission_id=?', [missionId]).catch(() => [])).map((r) => [r.id, r.site_id]));
  for (const item of out) {
    const { entity_type: type, entity_id: id } = item;
    let site = null;
    if (type === 'site') site = id;
    else if (type === 'location' || type === 'equipment') site = siteOf.get(`${type}:${id}`) || null;
    else if (type === 'form_entry') { const e = entryById.get(id); site = e ? siteOf.get(`${e.target_type}:${e.target_id}`) || null : null; }
    else if (type === 'form_target') { const [formId, targetId] = String(id || '').split('|'); const f = formById.get(formId); site = f && targetId ? siteOf.get(`${f.target_type}:${targetId}`) || null : null; }
    else if (type === 'point') site = pointSite.get(id) || null;
    else if (type === 'expected_document') site = docSite.get(id) || null;
    else if (visit?.site_id && (type === 'visit_photo' || type === 'visit_measure' || type === 'visit')) site = visit.site_id;
    item.site_id = site;
  }

  let list = out;
  if (visitId && !withIgnored) {
    const ignores = new Set((await db.getAllAsync("SELECT check_key,entity_type,entity_id FROM mission_visit_checks WHERE visit_id=? AND status='ignored'", [visitId])).map(cleOubli));
    list = out.filter((item) => !ignores.has(cleOubli(item)));
  }
  const vus = new Set();
  list = list.filter((item) => { const k = cleOubli(item); if (vus.has(k)) return false; vus.add(k); return true; });
  // Avertissements d'abord, puis ce qui est souvent oublié sur ce type de Mission.
  return list.sort((a, b) => (a.severity === b.severity ? (b.souvent ? 1 : 0) - (a.souvent ? 1 : 0) : a.severity === 'warning' ? -1 : 1));
}

/** Compte par famille, pour le bandeau et le bloc « Reste à faire ». */
export function compterOublis(list) {
  const out = { total: 0, warning: 0 };
  for (const item of list || []) {
    out.total += 1;
    if (item.severity === 'warning') out.warning += 1;
    out[item.famille] = (out[item.famille] || 0) + 1;
  }
  return out;
}

// Oublis qui ne se recalculent que sur une visite : on garde ceux de la
// dernière fin de visite. Les autres sont recalculés en direct sur le dossier.
const PROPRES_A_LA_VISITE = new Set([
  'location_not_seen', 'mesures_metier_missing', 'photo_ensemble_missing', 'equipment_photo_missing', 'photos_habituelles_missing',
  'equipment_state_missing', 'imported_unverified', 'test_run_unfinished', 'campaign_points_remaining',
]);

/**
 * « Reste à faire » d'une Mission : oublis du dossier en direct, plus ce qui
 * restait ouvert à la fin de la dernière visite.
 */
export async function queryResteAFaire(db, missionId) {
  const live = await queryOublis(db, { missionId, perimetre: 'mission' });
  const last = await db.getFirstAsync(
    `SELECT v.id FROM mission_visits v WHERE v.mission_id=? AND EXISTS(SELECT 1 FROM mission_visit_checks c WHERE c.visit_id=v.id)
      ORDER BY COALESCE(v.completed_at,v.started_at,v.visit_date,v.created_at) DESC LIMIT 1`,
    [missionId]
  );
  if (!last) return live;
  const fromVisit = (await db.getAllAsync("SELECT * FROM mission_visit_checks WHERE visit_id=? AND status='open' ORDER BY created_at", [last.id]))
    .filter((row) => PROPRES_A_LA_VISITE.has(row.check_key))
    .map((row) => ({
      check_key: row.check_key, label: row.label, severity: row.severity, entity_type: row.entity_type, entity_id: row.entity_id,
      message: row.message, visit_id: row.visit_id,
      famille: row.check_key === 'location_not_seen' ? 'lieux' : row.check_key.includes('photo') ? 'photos' : row.check_key === 'mesures_metier_missing' ? 'valeurs' : 'visite',
    }));
  const seen = new Set(live.map(cleOubli));
  return [...live, ...fromVisit.filter((item) => !seen.has(cleOubli(item)))]
    .sort((a, b) => (a.severity === b.severity ? 0 : a.severity === 'warning' ? -1 : 1));
}

/** Nombre d'oublis par Mission (tableau de bord). */
export async function countResteAFaire(db, missionIds = []) {
  const out = {};
  for (const id of missionIds) {
    try { out[id] = compterOublis(await queryResteAFaire(db, id)); } catch { out[id] = null; }
  }
  return out;
}
