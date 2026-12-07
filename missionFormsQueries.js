/**
 * Trames Missions — lectures / écritures SQLite (fonctions pures recevant `db`,
 * testées sous Node avec node:sqlite et toutes les migrations).
 * Tables Missions uniquement : aucune donnée Intranet.
 */
import { fieldsChanged, normalizeFormFields, summarizeEntry, VERDICTS } from './missionFormEngine.js';
import { changementsFiche } from './missionInventaireCee.js';

const text = (value) => {
  const out = String(value ?? '').trim();
  return out || null;
};
const now = () => new Date().toISOString();
export const newId = (prefix) => `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
const json = (raw, fallback) => {
  if (raw == null || raw === '') return fallback;
  try { return JSON.parse(raw); } catch { return fallback; }
};

// ------------------------------------------------------------------ trames
export async function queryForms(db, { includeArchived = false } = {}) {
  return db.getAllAsync(
    `SELECT f.*,
            (SELECT COUNT(*) FROM mission_form_entries e WHERE e.form_id=f.id) AS entry_count,
            (SELECT COUNT(*) FROM mission_form_links l WHERE l.form_id=f.id) AS mission_count
       FROM mission_forms f
      WHERE ${includeArchived ? '1=1' : 'f.archived=0'}
      ORDER BY f.updated_at DESC, f.label COLLATE NOCASE`
  );
}

export async function getForm(db, formId) {
  return db.getFirstAsync('SELECT * FROM mission_forms WHERE id=?', [formId]);
}

/** Crée ou met à jour une trame ; la version augmente quand les champs changent. */
export async function saveForm(db, { id = null, label, description = null, targetType = 'mission', fields = [], source = null }) {
  const name = text(label);
  if (!name) throw new Error('Nom de la trame requis.');
  const clean = normalizeFormFields(fields);
  const fieldsJson = JSON.stringify(clean);
  if (id) {
    const before = await getForm(db, id);
    if (!before) throw new Error('Trame introuvable.');
    const version = fieldsChanged(before.fields_json, clean) ? Number(before.version || 1) + 1 : Number(before.version || 1);
    await db.runAsync(
      'UPDATE mission_forms SET label=?, description=?, target_type=?, fields_json=?, version=?, updated_at=? WHERE id=?',
      [name, text(description), text(targetType) || 'mission', fieldsJson, version, now(), id]
    );
    return id;
  }
  const formId = newId('mform');
  await db.runAsync(
    'INSERT INTO mission_forms(id,label,description,target_type,fields_json,version,source,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?)',
    [formId, name, text(description), text(targetType) || 'mission', fieldsJson, 1, text(source), now(), now()]
  );
  return formId;
}

export async function duplicateForm(db, formId) {
  const form = await getForm(db, formId);
  if (!form) throw new Error('Trame introuvable.');
  return saveForm(db, { label: `${form.label} (copie)`, description: form.description, targetType: form.target_type, fields: json(form.fields_json, []) });
}

/** Supprime une trame jamais remplie ; une trame qui a des fiches est archivée (fiches conservées). */
export async function removeForm(db, formId) {
  const used = await db.getFirstAsync('SELECT COUNT(*) AS n FROM mission_form_entries WHERE form_id=?', [formId]);
  if (Number(used?.n || 0) > 0) {
    await db.runAsync('UPDATE mission_forms SET archived=1, updated_at=? WHERE id=?', [now(), formId]);
    return 'archived';
  }
  await db.runAsync('DELETE FROM mission_forms WHERE id=?', [formId]);
  return 'deleted';
}

// ---------------------------------------------------------- rattachements
export async function queryMissionForms(db, missionId) {
  return db.getAllAsync(
    `SELECT f.*, l.sort_order,
            (SELECT COUNT(*) FROM mission_form_entries e WHERE e.form_id=f.id AND e.mission_id=l.mission_id) AS entry_count,
            (SELECT COUNT(*) FROM mission_form_entries e WHERE e.form_id=f.id AND e.mission_id=l.mission_id AND e.status='done') AS done_count
       FROM mission_form_links l JOIN mission_forms f ON f.id=l.form_id
      WHERE l.mission_id=?
      ORDER BY l.sort_order, l.created_at`,
    [missionId]
  );
}

export async function attachForm(db, missionId, formId) {
  const max = await db.getFirstAsync('SELECT COALESCE(MAX(sort_order),-1) AS m FROM mission_form_links WHERE mission_id=?', [missionId]);
  await db.runAsync('INSERT OR IGNORE INTO mission_form_links(mission_id,form_id,sort_order,created_at) VALUES(?,?,?,?)', [missionId, formId, Number(max?.m ?? -1) + 1, now()]);
}

/** Retire la trame de la Mission ; les fiches déjà remplies restent. */
export async function detachForm(db, missionId, formId) {
  await db.runAsync('DELETE FROM mission_form_links WHERE mission_id=? AND form_id=?', [missionId, formId]);
}

// ------------------------------------------------------------------ fiches
export async function queryEntries(db, missionId, formId = null) {
  return db.getAllAsync(
    `SELECT * FROM mission_form_entries WHERE mission_id=? ${formId ? 'AND form_id=?' : ''} ORDER BY status='done', updated_at DESC`,
    formId ? [missionId, formId] : [missionId]
  );
}

export async function getEntry(db, entryId) {
  return db.getFirstAsync('SELECT * FROM mission_form_entries WHERE id=?', [entryId]);
}

export async function createEntry(db, { missionId, formId, targetType = null, targetId = null, targetLabel = null, visitId = null }) {
  const form = await getForm(db, formId);
  if (!form) throw new Error('Trame introuvable.');
  const id = newId('mfe');
  await db.runAsync(
    `INSERT INTO mission_form_entries(id,mission_id,form_id,form_version,target_type,target_id,target_label,visit_id,values_json,status,created_at,updated_at)
     VALUES(?,?,?,?,?,?,?,?,?,?,?,?)`,
    [id, missionId, formId, form.version, text(targetType) || form.target_type, text(targetId), text(targetLabel), text(visitId), '{}', 'draft', now(), now()]
  );
  return id;
}

/** Enregistrement automatique : chaque modification est gardée, même incomplète. */
export async function saveEntryValues(db, entryId, values) {
  const before = await db.getFirstAsync('SELECT e.values_json,f.fields_json FROM mission_form_entries e LEFT JOIN mission_forms f ON f.id=e.form_id WHERE e.id=?', [entryId]).catch(() => null);
  // La table technique des points créés suit la fiche, même si l'écran ne l'a pas.
  let suite = values || {};
  if (before && !suite.__reserves) {
    try { const r = JSON.parse(before.values_json || '{}')?.__reserves; if (r) suite = { ...suite, __reserves: r }; } catch {}
  }
  await db.runAsync('UPDATE mission_form_entries SET values_json=?, updated_at=? WHERE id=?', [JSON.stringify(suite), now(), entryId]);
  if (before) await journaliserFiche(db, entryId, before, suite).catch(() => {});
}

/**
 * Journal des modifications : une valeur déjà remplie puis changée est
 * tracée (« Avant » d'origine gardé, « Après » mis à jour). Revenir à la
 * valeur d'origine efface la ligne.
 */
async function journaliserFiche(db, entryId, before, values) {
  let avant = {};
  let fields = [];
  try { avant = JSON.parse(before.values_json || '{}') || {}; } catch {}
  try { fields = normalizeFormFields(JSON.parse(before.fields_json || '[]')); } catch {}
  for (const c of changementsFiche(avant, values || {}, fields)) {
    const entite = `${entryId}|${c.key}`;
    const row = await db.getFirstAsync("SELECT id,ancienne_valeur_json FROM journal_modifications WHERE entite_type='mission_form_entry' AND entite_id=?", [entite]);
    if (!row) {
      await db.runAsync(
        "INSERT INTO journal_modifications(id,entite_type,entite_id,action,ancienne_valeur_json,nouvelle_valeur_json,auteur,cree_le) VALUES(?,'mission_form_entry',?,'modification',?,?,?,?)",
        [newId('jmod'), entite, JSON.stringify({ valeur: c.avant, label: c.label }), JSON.stringify({ valeur: c.apres }), 'METRA', now()]
      );
      continue;
    }
    let origine = null;
    try { origine = JSON.parse(row.ancienne_valeur_json || '{}').valeur; } catch {}
    if (JSON.stringify(origine ?? null) === JSON.stringify(c.apres ?? null)) await db.runAsync('DELETE FROM journal_modifications WHERE id=?', [row.id]);
    else await db.runAsync('UPDATE journal_modifications SET nouvelle_valeur_json=?, cree_le=? WHERE id=?', [JSON.stringify({ valeur: c.apres }), now(), row.id]);
  }
}

// Levée de réserves : réponse de la colonne « Levée » → statut de la réserve.
const STATUT_LEVEE = { 'levée': 'closed', 'partiellement levée': 'in_progress' };

/** Statut d'un point à partir de la colonne « Statut » d'une ligne d'action. */
export function pointStatusFromRow(value) {
  const v = String(value || '').normalize('NFD').replace(/[̀-ͯ]/g, '').trim().toLowerCase();
  if (/^(levee|cloture|clos|fait|faite|terminee?|realisee?)$/.test(v)) return 'closed';
  if (/^(en cours|partiellement levee)$/.test(v)) return 'in_progress';
  if (/^(en attente)$/.test(v)) return 'waiting';
  return 'open';
}

/**
 * Termine une fiche. Chaque avis « Non conforme » d'un champ qui le demande
 * crée une réserve (une seule fois par champ, même si on termine plusieurs fois).
 * Dans un tableau tiré des réserves ouvertes, « Levée » clôt la réserve et
 * « Partiellement levée » la passe en cours, avec une ligne d'historique.
 */
// Point déjà créé pour cette ligne : retrouvé par sa source, même si la
// fiche a perdu sa table technique « __reserves » (enregistrement concurrent).
function pointDeSource(db, entry, cle) {
  return db.getFirstAsync('SELECT id FROM mission_points WHERE mission_id=? AND source_id=?', [entry.mission_id, `${entry.id}|${cle}`]).catch(() => null);
}

export async function completeEntry(db, entryId) {
  const entry = await getEntry(db, entryId);
  if (!entry) throw new Error('Fiche introuvable.');
  const form = await getForm(db, entry.form_id);
  const fields = normalizeFormFields(form?.fields_json);
  const values = json(entry.values_json, {});
  const { nonConform, visible } = summarizeEntry(fields, values);
  const created = { ...(values.__reserves || {}) };
  const newReserves = [];
  const levees = [];
  await db.withTransactionAsync(async () => {
    for (const key of nonConform) {
      const field = fields.find((f) => f.key === key);
      if (!field?.reserveOnNok || created[key]) continue;
      const pointId = newId('mpt');
      const stamp = now();
      const label = `${field.label}${entry.target_label ? ` — ${entry.target_label}` : ''}`;
      const detail = [`${VERDICTS.find((v) => v.key === 'nok').label} · trame « ${form.label} »`, values[`${key}__note`]].filter(Boolean).join('\n');
      await db.runAsync(
        `INSERT INTO mission_points(id,mission_id,site_id,visit_origin_id,location_id,equipment_id,type,label,description,status,source_type,source_id,source_date,created_at,updated_at)
         VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
        [pointId, entry.mission_id, entry.target_type === 'site' ? entry.target_id : null, entry.visit_id, entry.target_type === 'location' ? entry.target_id : null, entry.target_type === 'equipment' ? entry.target_id : null, 'reserve', label, detail, 'open', 'form_entry', entry.id, stamp, stamp, stamp]
      );
      await db.runAsync(
        'INSERT INTO mission_point_history(id,point_id,visit_id,status_before,status_after,comment,source,created_at) VALUES(?,?,?,?,?,?,?,?)',
        [newId('mphist'), pointId, entry.visit_id, null, 'open', `Créée par la trame « ${form.label} »`, 'form_entry', stamp]
      );
      created[key] = pointId;
      newReserves.push(pointId);
    }
    for (const field of visible) {
      if (field.type !== 'table' || field.rowSource !== 'reserves') continue;
      const col = (field.columns || []).find((c) => c.type === 'select' && (c.options || []).some((o) => STATUT_LEVEE[String(o).toLowerCase()]));
      if (!col) continue;
      for (const row of Array.isArray(values[field.key]) ? values[field.key] : []) {
        const reponse = text(row?.[col.key]);
        const statut = reponse ? STATUT_LEVEE[reponse.toLowerCase()] : null;
        if (!row?.__point || !statut) continue;
        const point = await db.getFirstAsync('SELECT id,status FROM mission_points WHERE id=? AND mission_id=?', [row.__point, entry.mission_id]);
        if (!point || point.status === statut || ['closed', 'no_follow_up'].includes(point.status)) continue;
        const stamp = now();
        const remarque = (field.columns || []).filter((c) => c.key !== col.key && c !== field.columns[0]).map((c) => text(row[c.key])).filter(Boolean).join(' · ');
        await db.runAsync('UPDATE mission_points SET status=?,updated_at=?,closed_at=? WHERE id=?', [statut, stamp, statut === 'closed' ? stamp : null, point.id]);
        await db.runAsync(
          'INSERT INTO mission_point_history(id,point_id,visit_id,status_before,status_after,comment,source,created_at) VALUES(?,?,?,?,?,?,?,?)',
          [newId('mphist'), point.id, entry.visit_id, point.status, statut, [`${reponse} · trame « ${form.label} »`, remarque].filter(Boolean).join('\n'), 'form_entry', stamp]
        );
        levees.push({ id: point.id, statut });
      }
    }
    // Tableau « une ligne = un point suivi » (réserves et actions d'un
    // compte rendu) : le point est créé une seule fois par ligne (clé
    // `champ:identifiant de ligne`), puis son statut et son échéance suivent
    // la ligne. Relancer « Terminer » ne crée jamais de doublon.
    for (const field of visible) {
      if (field.type !== 'table' || !field.rowsToPoints) continue;
      const cols = field.columns || [];
      const colStatut = cols.find((c) => c.key === 'statut') || cols.find((c) => c.type === 'select' && /statut|etat/.test(c.key));
      for (const [index, row] of (Array.isArray(values[field.key]) ? values[field.key] : []).entries()) {
        const label = text(row?.[cols[0]?.key]);
        if (!label) continue;
        const cle = `${field.key}:${row.__id || index}`;
        const status = pointStatusFromRow(colStatut ? row[colStatut.key] : null);
        const due = /^\d{4}-\d{2}-\d{2}/.test(String(row.echeance || '')) ? String(row.echeance).slice(0, 10) : null;
        const detail = [row.ouvrage ? `Ouvrage : ${row.ouvrage}` : null, row.responsable ? `Responsable : ${row.responsable}` : null, `Trame « ${form.label} »`].filter(Boolean).join('\n');
        const stamp = now();
        if (!created[cle]) created[cle] = (await pointDeSource(db, entry, cle))?.id;
        if (!created[cle]) delete created[cle];
        const existing = created[cle] ? await db.getFirstAsync('SELECT id,status,due_date,label FROM mission_points WHERE id=? AND mission_id=?', [created[cle], entry.mission_id]) : null;
        if (existing) {
          if (existing.status !== status || (existing.due_date || null) !== due || existing.label !== label) {
            await db.runAsync('UPDATE mission_points SET status=?,due_date=?,label=?,description=?,updated_at=?,closed_at=? WHERE id=?', [status, due, label, detail, stamp, status === 'closed' ? stamp : null, existing.id]);
            if (existing.status !== status) {
              await db.runAsync('INSERT INTO mission_point_history(id,point_id,visit_id,status_before,status_after,comment,source,created_at) VALUES(?,?,?,?,?,?,?,?)',
                [newId('mphist'), existing.id, entry.visit_id, existing.status, status, `Trame « ${form.label} »`, 'form_entry', stamp]);
              levees.push({ id: existing.id, statut: status });
            }
          }
          continue;
        }
        const pointId = newId('mpt');
        const type = /r[ée]serve/i.test(String(row.type || field.label)) ? 'reserve' : 'action';
        await db.runAsync(
          `INSERT INTO mission_points(id,mission_id,site_id,visit_origin_id,location_id,equipment_id,type,label,description,status,due_date,source_type,source_id,source_date,created_at,updated_at,closed_at)
           VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
          [pointId, entry.mission_id, entry.target_type === 'site' ? entry.target_id : null, entry.visit_id, entry.target_type === 'location' ? entry.target_id : null, entry.target_type === 'equipment' ? entry.target_id : null, type, label, detail, status, due, 'form_entry', `${entry.id}|${cle}`, stamp, stamp, stamp, status === 'closed' ? stamp : null]
        );
        await db.runAsync('INSERT INTO mission_point_history(id,point_id,visit_id,status_before,status_after,comment,source,created_at) VALUES(?,?,?,?,?,?,?,?)',
          [newId('mphist'), pointId, entry.visit_id, null, status, `Créé par la trame « ${form.label} »`, 'form_entry', stamp]);
        created[cle] = pointId;
        newReserves.push(pointId);
      }
    }
    // Essai ou constat non conforme sur une ligne : une réserve par ligne
    // (clé `champ:nc:identifiant de ligne`). La même ligne de nouveau non
    // conforme rouvre le même point ; repassée conforme, elle le lève.
    for (const field of visible) {
      if (field.type !== 'table' || !field.rowsToReserves) continue;
      const cols = field.columns || [];
      for (const [index, row] of (Array.isArray(values[field.key]) ? values[field.key] : []).entries()) {
        if (!row || typeof row !== 'object') continue;
        // Avis lu dans toute colonne Choix (ou « résultat », « verdict », « avis ») :
        // une trame créée dans le constructeur marche comme les trames livrées.
        const avisLus = [row.resultat, row.verdict, ...cols.filter((c) => c.type === 'select' || /resultat|verdict|avis|conformit/.test(c.key)).map((c) => row[c.key])]
          .map((v) => String(v ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').trim().toLowerCase());
        const nc = avisLus.some((v) => v === 'non conforme' || v === 'nok');
        const avis = nc ? 'non conforme' : avisLus.some((v) => v === 'conforme' || v === 'ok') ? 'conforme' : '';
        const cle = `${field.key}:nc:${row.__id || index}`;
        if (!created[cle]) created[cle] = (await pointDeSource(db, entry, cle))?.id;
        if (!created[cle]) delete created[cle];
        if (!nc && !created[cle]) continue;
        if (!nc && avis !== 'conforme' && avis !== 'ok') continue;
        const status = nc ? 'open' : 'closed';
        const stamp = now();
        const existing = created[cle] ? await db.getFirstAsync('SELECT id,status FROM mission_points WHERE id=? AND mission_id=?', [created[cle], entry.mission_id]) : null;
        if (existing) {
          if (existing.status !== status) {
            await db.runAsync('UPDATE mission_points SET status=?,updated_at=?,closed_at=? WHERE id=?', [status, stamp, status === 'closed' ? stamp : null, existing.id]);
            await db.runAsync('INSERT INTO mission_point_history(id,point_id,visit_id,status_before,status_after,comment,source,created_at) VALUES(?,?,?,?,?,?,?,?)',
              [newId('mphist'), existing.id, entry.visit_id, existing.status, status, `${status === 'open' ? 'Rouverte' : 'Levée'} par la trame « ${form.label} »`, 'form_entry', stamp]);
            levees.push({ id: existing.id, statut: status });
          }
          continue;
        }
        const ouvrage = text(row.ouvrage) || text(row[cols[0]?.key]);
        const label = [ouvrage, text(row.type), 'non conforme'].filter(Boolean).join(' · ');
        const detail = [text(row.constat || row.mesure), `${field.label} · trame « ${form.label} »`].filter(Boolean).join('\n');
        const pointId = newId('mpt');
        await db.runAsync(
          `INSERT INTO mission_points(id,mission_id,site_id,visit_origin_id,location_id,equipment_id,type,label,description,status,source_type,source_id,source_date,created_at,updated_at)
           VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
          [pointId, entry.mission_id, entry.target_type === 'site' ? entry.target_id : null, entry.visit_id, entry.target_type === 'location' ? entry.target_id : null, entry.target_type === 'equipment' ? entry.target_id : null, 'reserve', label, detail, 'open', 'form_entry', `${entry.id}|${cle}`, stamp, stamp, stamp]
        );
        await db.runAsync('INSERT INTO mission_point_history(id,point_id,visit_id,status_before,status_after,comment,source,created_at) VALUES(?,?,?,?,?,?,?,?)',
          [newId('mphist'), pointId, entry.visit_id, null, 'open', `Créée par la trame « ${form.label} »`, 'form_entry', stamp]);
        created[cle] = pointId;
        newReserves.push(pointId);
      }
    }
    const nextValues = Object.keys(created).length ? { ...values, __reserves: created } : values;
    await db.runAsync('UPDATE mission_form_entries SET values_json=?, status=?, completed_at=?, updated_at=? WHERE id=?', [JSON.stringify(nextValues), 'done', now(), now(), entryId]);
  });
  return { reserves: newReserves, levees };
}

/**
 * Fiche précédente de la même trame, pour la même cible (même site, local ou
 * équipement ; fiches libres ou de Mission : la dernière de la Mission),
 * créée avant celle-ci et déjà renseignée. Sert à « Reprendre la fiche du … ».
 */
export async function queryPreviousEntry(db, entryId) {
  const entry = await getEntry(db, entryId);
  if (!entry) return null;
  const memeMission = await db.getFirstAsync(
    `SELECT * FROM mission_form_entries
      WHERE form_id=? AND mission_id=? AND id<>? AND target_id IS ? AND created_at<=?
        AND values_json IS NOT NULL AND values_json NOT IN ('', '{}')
      ORDER BY COALESCE(completed_at, updated_at) DESC LIMIT 1`,
    [entry.form_id, entry.mission_id, entry.id, entry.target_id ?? null, entry.created_at]
  );
  if (memeMission || !entry.target_id) return memeMission;
  // Même site, même local ou même équipement vu dans une Mission passée
  // (entretien annuel, nouvelle campagne) : la dernière fiche terminée.
  return db.getFirstAsync(
    `SELECT e.*, m.label AS mission_label FROM mission_form_entries e JOIN missions m ON m.id=e.mission_id
      WHERE e.form_id=? AND e.mission_id<>? AND e.target_type IS ? AND e.target_id=? AND e.status='done' AND e.created_at<=?
        AND e.values_json IS NOT NULL AND e.values_json NOT IN ('', '{}')
      ORDER BY COALESCE(e.completed_at, e.updated_at) DESC LIMIT 1`,
    [entry.form_id, entry.mission_id, entry.target_type ?? null, entry.target_id, entry.created_at]
  );
}

/**
 * Contexte d'une fiche (règle « Contexte ») : date de la visite liée, client
 * et référence de la Mission, site de la cible. Lu dans Missions seulement.
 */
export async function queryEntryContext(db, entry) {
  if (!entry) return {};
  const mission = await db.getFirstAsync('SELECT m.reference, c.name AS client_name FROM missions m LEFT JOIN mission_clients c ON c.id=m.client_id WHERE m.id=?', [entry.mission_id]).catch(() => null);
  const visit = entry.visit_id ? await db.getFirstAsync('SELECT visit_date, site_id FROM mission_visits WHERE id=?', [entry.visit_id]).catch(() => null) : null;
  let siteId = entry.target_type === 'site' ? entry.target_id : null;
  if (!siteId && entry.target_type === 'location') siteId = (await db.getFirstAsync('SELECT site_id FROM mission_locations WHERE id=?', [entry.target_id]).catch(() => null))?.site_id || null;
  if (!siteId && entry.target_type === 'equipment') siteId = (await db.getFirstAsync('SELECT site_id FROM mission_equipment WHERE id=?', [entry.target_id]).catch(() => null))?.site_id || null;
  if (!siteId) siteId = visit?.site_id || null;
  const site = siteId ? await db.getFirstAsync('SELECT name, city FROM mission_sites WHERE id=?', [siteId]).catch(() => null) : null;
  const label = String(entry.target_label || '').split(' · ')[0];
  return {
    visit_date: visit?.visit_date ? String(visit.visit_date).slice(0, 10) : null,
    mission_client: mission?.client_name || null,
    mission_reference: mission?.reference || null,
    site_name: site?.name || null,
    site_city: site?.city || null,
    target_label: label || null,
  };
}

export async function reopenEntry(db, entryId) {
  await db.runAsync("UPDATE mission_form_entries SET status='draft', completed_at=NULL, updated_at=? WHERE id=?", [now(), entryId]);
}

export async function deleteEntry(db, entryId) {
  await db.runAsync('DELETE FROM mission_form_entries WHERE id=?', [entryId]);
}

/** Cibles possibles d'une fiche : sites, locaux ou équipements de la Mission. */
export async function queryFormTargets(db, missionId, targetType) {
  if (targetType === 'site') {
    return db.getAllAsync('SELECT s.id, s.name AS label FROM mission_sites s JOIN mission_site_links l ON l.site_id=s.id WHERE l.mission_id=? ORDER BY s.name COLLATE NOCASE', [missionId]);
  }
  if (targetType === 'location') {
    return db.getAllAsync(
      `SELECT lo.id, lo.label || ' · ' || s.name AS label FROM mission_locations lo JOIN mission_sites s ON s.id=lo.site_id
        WHERE lo.site_id IN (SELECT site_id FROM mission_site_links WHERE mission_id=?) ORDER BY s.name, lo.sort_order, lo.label`,
      [missionId]
    );
  }
  if (targetType === 'equipment') {
    return db.getAllAsync(
      `SELECT e.id, TRIM(COALESCE(e.type,'Équipement') || ' ' || COALESCE(e.brand,'') || ' ' || COALESCE(e.model,'')) || ' · ' || s.name AS label
         FROM mission_equipment e JOIN mission_sites s ON s.id=e.site_id
        WHERE e.site_id IN (SELECT site_id FROM mission_site_links WHERE mission_id=?) ORDER BY s.name, e.type, e.brand`,
      [missionId]
    );
  }
  return [];
}

// ------------------------------------------------------ listes de référence
export async function queryRefLists(db) {
  return db.getAllAsync('SELECT * FROM mission_ref_lists ORDER BY label COLLATE NOCASE');
}

export function cleanListItems(items) {
  const seen = new Set();
  const out = [];
  for (const raw of Array.isArray(items) ? items : []) {
    const item = String(raw ?? '').trim();
    if (!item || seen.has(item.toLowerCase())) continue;
    seen.add(item.toLowerCase());
    out.push(item);
  }
  return out;
}

export async function saveRefList(db, { id = null, label, items = [], sourceName = null }) {
  const name = text(label);
  if (!name) throw new Error('Nom de la liste requis.');
  const itemsJson = JSON.stringify(cleanListItems(items));
  if (id) {
    await db.runAsync('UPDATE mission_ref_lists SET label=?, items_json=?, source_name=COALESCE(?,source_name), updated_at=? WHERE id=?', [name, itemsJson, text(sourceName), now(), id]);
    return id;
  }
  const listId = newId('mlist');
  await db.runAsync('INSERT INTO mission_ref_lists(id,label,items_json,source_name,created_at,updated_at) VALUES(?,?,?,?,?,?)', [listId, name, itemsJson, text(sourceName), now(), now()]);
  return listId;
}

export async function deleteRefList(db, listId) {
  await db.runAsync('DELETE FROM mission_ref_lists WHERE id=?', [listId]);
}

// --------------------------------------------------------- modèles Word
export async function queryReportTemplates(db) {
  return db.getAllAsync('SELECT * FROM mission_report_templates ORDER BY updated_at DESC');
}

export async function insertReportTemplate(db, { label, fileUri, originalName = null, tags = [] }) {
  const id = newId('mtpl');
  await db.runAsync(
    'INSERT INTO mission_report_templates(id,label,file_uri,original_name,tags_json,created_at,updated_at) VALUES(?,?,?,?,?,?,?)',
    [id, text(label) || 'Modèle Word', fileUri, text(originalName), JSON.stringify(tags), now(), now()]
  );
  return id;
}

export async function deleteReportTemplate(db, id) {
  const row = await db.getFirstAsync('SELECT file_uri FROM mission_report_templates WHERE id=?', [id]);
  await db.runAsync('DELETE FROM mission_report_templates WHERE id=?', [id]);
  return row?.file_uri || null;
}

/** Tout ce qu'il faut pour remplir un modèle Word pour une Mission. */
export async function queryTemplateSource(db, missionId) {
  const [mission, sites, points, measures, visits, forms, entries] = await Promise.all([
    db.getFirstAsync('SELECT m.*, c.name AS client_name FROM missions m LEFT JOIN mission_clients c ON c.id=m.client_id WHERE m.id=?', [missionId]),
    db.getAllAsync('SELECT s.* FROM mission_sites s JOIN mission_site_links l ON l.site_id=s.id WHERE l.mission_id=? ORDER BY s.name', [missionId]),
    db.getAllAsync('SELECT * FROM mission_points WHERE mission_id=? ORDER BY created_at', [missionId]),
    db.getAllAsync('SELECT m.*, d.measured_at FROM mission_measures m LEFT JOIN mission_measure_details d ON d.measure_id=m.id WHERE m.mission_id=? ORDER BY COALESCE(d.measured_at,m.created_at)', [missionId]),
    db.getAllAsync('SELECT * FROM mission_visits WHERE mission_id=? ORDER BY COALESCE(visit_date,created_at)', [missionId]),
    db.getAllAsync(
      `SELECT DISTINCT f.* FROM mission_forms f
        WHERE f.id IN (SELECT form_id FROM mission_form_links WHERE mission_id=?) OR f.id IN (SELECT form_id FROM mission_form_entries WHERE mission_id=?)
        ORDER BY f.label`,
      [missionId, missionId]
    ),
    db.getAllAsync('SELECT * FROM mission_form_entries WHERE mission_id=? ORDER BY created_at', [missionId]),
  ]);
  return { mission, sites, points, measures, visits, forms, entries };
}

// ------------------------------------------------------- annuaire, réserves

/**
 * Annuaire des entreprises de la Mission (intervenants : entreprise, sinon
 * nom), sans doublon, pour le champ « Entreprise (annuaire) ».
 */
export async function queryMissionCompanies(db, missionId) {
  const rows = await db.getAllAsync(
    `SELECT id, TRIM(COALESCE(NULLIF(TRIM(company),''), name, '')) AS label, role
       FROM mission_actors WHERE mission_id=? ORDER BY created_at`,
    [missionId]
  );
  const seen = new Set();
  const out = [];
  for (const row of rows) {
    const label = text(row.label);
    if (!label || seen.has(label.toLowerCase())) continue;
    seen.add(label.toLowerCase());
    out.push({ id: row.id, label, role: text(row.role) });
  }
  return out.sort((a, b) => a.label.localeCompare(b.label, 'fr', { sensitivity: 'base' }));
}

/** Entreprise saisie sur le terrain : ajoutée à l'annuaire de la Mission si elle n'y est pas. */
export async function addMissionCompany(db, { missionId, company, role = null }) {
  const label = text(company);
  if (!missionId || !label) return null;
  const found = await db.getFirstAsync(
    "SELECT id FROM mission_actors WHERE mission_id=? AND LOWER(TRIM(COALESCE(NULLIF(TRIM(company),''), name, '')))=LOWER(?) LIMIT 1",
    [missionId, label]
  );
  if (found) return found.id;
  const id = newId('mact');
  await db.runAsync(
    'INSERT INTO mission_actors(id,mission_id,company,role,actor_type,created_at,updated_at) VALUES(?,?,?,?,?,?,?)',
    [id, missionId, label, text(role), 'company', now(), now()]
  );
  return id;
}

/** Réserves encore ouvertes de la Mission (lignes d'un tableau « levée de réserves »). */
export async function queryOpenReserves(db, missionId) {
  return db.getAllAsync(
    `SELECT id, label FROM mission_points
      WHERE mission_id=? AND type='reserve' AND COALESCE(status,'open') NOT IN ('closed','no_follow_up')
      ORDER BY created_at`,
    [missionId]
  );
}
