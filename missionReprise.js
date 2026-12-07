/**
 * Reprise automatique (07/12/2026) : à la création, l'app retrouve seule les
 * Missions déjà faites qui ressemblent à la nouvelle (même type, même client,
 * même site) et propose d'en reprendre la façon de travailler, sans qu'un
 * modèle ait été enregistré.
 *
 * Ce qui est repris : briques, trames rattachées, règles « Rien oublier » et
 * vocabulaire propres à la Mission, documents attendus (statut remis à
 * « attendu »), disposition de la fiche (côté écran). Jamais une donnée de
 * visite : ni fiche remplie, ni photo, ni mesure, ni point.
 *
 * Fonctions pures (classement) et requêtes recevant `db` (testées sous Node).
 */

const txt = (v) => String(v ?? '').trim();

function newId(prefix) {
  return `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
}

const liste = (v) => txt(v).split(',').map((s) => s.trim()).filter(Boolean);

/** Date courte JJ/MM/AAAA d'une date ISO (vide si absente). */
export function dateCourte(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(txt(iso));
  return m ? `${m[3]}/${m[2]}/${m[1]}` : '';
}

/** Une Mission vaut d'être reprise si elle a une façon de travailler à copier. */
function aDeQuoiReprendre(row) {
  return Number(row?.nb_trames) > 0 || Number(row?.nb_visites) > 0 || Number(row?.nb_documents) > 0 || Number(row?.nb_regles) > 0 || !!txt(row?.modules_json);
}

/**
 * Missions semblables, de la plus proche à la moins proche.
 * @param rows lignes de queryMissionsCandidates
 * @param choix { type, family, clientId, siteId, excludeId }
 * @returns [{ ...row, score, raisons: [] }]
 *
 * Sans type, client ni site choisi : une seule Mission par type (la plus
 * récente), les types les plus employés d'abord, pour retrouver d'un geste
 * ses types déjà faits. Avec un type :
 * seulement les Missions de ce type, la même client et le même site d'abord.
 */
export function missionsSemblables(rows, choix = {}, max = 3) {
  const { type = null, family = null, clientId = null, siteId = null, excludeId = null } = choix || {};
  const recence = (r) => txt(r.derniere_visite) || txt(r.updated_at) || txt(r.created_at);
  const candidats = (Array.isArray(rows) ? rows : []).filter((r) => r && r.id !== excludeId && aDeQuoiReprendre(r));
  const rien = !type && !clientId && !siteId;
  const scored = [];
  for (const r of candidats) {
    const raisons = [];
    let score = 0;
    if (type) {
      if (r.type !== type) continue;
      score += 6;
      raisons.push('même type');
    } else if (family && r.family === family) {
      score += 1;
    }
    if (clientId && r.client_id === clientId) { score += 3; raisons.push('même client'); }
    if (siteId && liste(r.site_ids).includes(siteId)) { score += 4; raisons.push('même site'); }
    if (!rien && !type && score === 0) continue;
    scored.push({ ...r, score, raisons });
  }
  scored.sort((a, b) => b.score - a.score || recence(b).localeCompare(recence(a)));
  if (!rien) return scored.slice(0, max);
  // Rien choisi : les types les plus employés d'abord, la plus récente de chacun.
  const emplois = new Map();
  for (const r of scored) emplois.set(r.type || `libre:${r.id}`, (emplois.get(r.type || `libre:${r.id}`) || 0) + 1);
  scored.sort((a, b) => emplois.get(b.type || `libre:${b.id}`) - emplois.get(a.type || `libre:${a.id}`) || recence(b).localeCompare(recence(a)));
  const vus = new Set();
  const out = [];
  for (const r of scored) {
    const cle = r.type || `libre:${r.id}`;
    if (vus.has(cle)) continue;
    vus.add(cle);
    out.push(r);
    if (out.length >= max) break;
  }
  return out;
}

/** Ligne d'explication d'une carte : pourquoi elle est proposée, ce qu'elle apporte. */
export function resumeReprise(row) {
  const parts = [];
  if (row?.raisons?.length) parts.push(row.raisons.join(' · '));
  if (txt(row?.client_name)) parts.push(txt(row.client_name));
  const quand = dateCourte(row?.derniere_visite || row?.updated_at || row?.created_at);
  if (quand) parts.push(Number(row?.nb_visites) > 0 ? `visite du ${quand}` : `créée le ${quand}`);
  const n = Number(row?.nb_trames) || 0;
  if (n) parts.push(`${n} trame${n > 1 ? 's' : ''}`);
  const d = Number(row?.nb_documents) || 0;
  if (d) parts.push(`${d} document${d > 1 ? 's' : ''} attendu${d > 1 ? 's' : ''}`);
  return parts.join(' · ');
}

/** Toutes les Missions avec ce qu'il faut pour les classer. */
export async function queryMissionsCandidates(db) {
  return db.getAllAsync(
    `SELECT m.id,m.label,m.family,m.type,m.client_id,m.reference,m.created_at,m.updated_at,m.modules_json,
            c.name AS client_name,
            (SELECT group_concat(site_id) FROM mission_site_links WHERE mission_id=m.id) AS site_ids,
            (SELECT COUNT(*) FROM mission_form_links WHERE mission_id=m.id) AS nb_trames,
            (SELECT COUNT(*) FROM mission_visits WHERE mission_id=m.id) AS nb_visites,
            (SELECT COUNT(*) FROM mission_expected_documents WHERE mission_id=m.id) AS nb_documents,
            (SELECT COUNT(*) FROM mission_vocabulary WHERE mission_id=m.id AND scope='mission') AS nb_regles,
            (SELECT MAX(COALESCE(completed_at,started_at,visit_date,created_at)) FROM mission_visits WHERE mission_id=m.id) AS derniere_visite
       FROM missions m LEFT JOIN mission_clients c ON c.id=m.client_id`
  );
}

/**
 * Copie la façon de travailler de `sourceId` vers `missionId` (nouvelle).
 * Rien n'est écrasé : une trame déjà rattachée, une règle déjà réglée ou un
 * document déjà attendu restent tels quels.
 */
export async function applyMissionReprise(db, { sourceId, missionId }) {
  if (!sourceId || !missionId || sourceId === missionId) throw new Error('Mission source requise.');
  const source = await db.getFirstAsync('SELECT id,modules_json FROM missions WHERE id=?', [sourceId]);
  const cible = await db.getFirstAsync('SELECT id,modules_json FROM missions WHERE id=?', [missionId]);
  if (!source || !cible) throw new Error('Mission introuvable.');
  const now = new Date().toISOString();
  const out = { briques: false, trames: 0, vocabulaire: 0, documents: 0 };

  if (txt(source.modules_json) && !txt(cible.modules_json)) {
    await db.runAsync('UPDATE missions SET modules_json=?, updated_at=? WHERE id=?', [source.modules_json, now, missionId]);
    out.briques = true;
  }

  const forms = await db.getAllAsync(
    `SELECT l.form_id FROM mission_form_links l JOIN mission_forms f ON f.id=l.form_id
      WHERE l.mission_id=? AND COALESCE(f.archived,0)=0 ORDER BY l.sort_order,l.created_at`,
    [sourceId]
  );
  const max = await db.getFirstAsync('SELECT COALESCE(MAX(sort_order),-1) AS m FROM mission_form_links WHERE mission_id=?', [missionId]);
  let ordre = Number(max?.m ?? -1);
  for (const { form_id: formId } of forms) {
    const r = await db.runAsync('INSERT OR IGNORE INTO mission_form_links(mission_id,form_id,sort_order,created_at) VALUES(?,?,?,?)', [missionId, formId, ordre + 1, now]);
    if (Number(r?.changes ?? 1) > 0) { ordre += 1; out.trames += 1; }
  }

  const vocab = await db.getAllAsync(`SELECT * FROM mission_vocabulary WHERE scope='mission' AND mission_id=?`, [sourceId]);
  for (const v of vocab) {
    const deja = await db.getFirstAsync(`SELECT id FROM mission_vocabulary WHERE scope='mission' AND mission_id=? AND kind=? AND key=?`, [missionId, v.kind, v.key]);
    if (deja) continue;
    await db.runAsync(
      `INSERT INTO mission_vocabulary(id,scope,mission_id,kind,key,label,icon,color,sort_order,archived) VALUES(?,?,?,?,?,?,?,?,?,?)`,
      [newId('mvoc'), 'mission', missionId, v.kind, v.key, v.label, v.icon ?? null, v.color ?? null, Number(v.sort_order) || 0, Number(v.archived) || 0]
    );
    out.vocabulaire += 1;
  }

  const docs = await db.getAllAsync('SELECT type,label FROM mission_expected_documents WHERE mission_id=? ORDER BY created_at', [sourceId]);
  const dejaDocs = new Set((await db.getAllAsync('SELECT label FROM mission_expected_documents WHERE mission_id=?', [missionId])).map((d) => txt(d.label).toLowerCase()));
  for (const d of docs) {
    const cle = txt(d.label).toLowerCase();
    if (!cle || dejaDocs.has(cle)) continue;
    dejaDocs.add(cle);
    await db.runAsync(
      `INSERT INTO mission_expected_documents(id,mission_id,type,label,status) VALUES(?,?,?,?,'expected')`,
      [newId('mexpdoc'), missionId, d.type ?? null, d.label]
    );
    out.documents += 1;
  }
  return out;
}
