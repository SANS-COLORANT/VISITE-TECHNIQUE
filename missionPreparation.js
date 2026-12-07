/**
 * Préparer la visite (07/12/2026) : une page à lire au bureau avant de partir,
 * pour ne rien oublier sur place. Tout est tiré de ce que l'app sait déjà :
 *   1. contacts et accès du site, notes de la dernière visite ;
 *   2. documents attendus à demander sur place ;
 *   3. réserves et points ouverts (échéance dépassée d'abord) ;
 *   4. ce qui est resté à faire à la fin de la dernière visite (oublis restés
 *      ouverts, champs restés vides et toujours vides) ;
 *   5. fiches et lieux encore à faire ;
 *   6. ce qui est souvent oublié sur les Missions du même type ;
 *   7. les photos prises d'habitude sur ce type de Mission.
 * Rien n'est écrit en base. Le texte peut être partagé (courriel, Teams).
 * Requêtes recevant `db` et fonctions pures (testées sous Node).
 */
import { CHAMP_VIDE, queryAppris, TRACE } from './missionApprentissage.js';
import { isEmptyValue } from './missionFormEngine.js';
import { queryOublis } from './missionOublisQueries.js';
import { queryPhotosHabituelles } from './missionPhotosHabituelles.js';

const DOCS_RECUS = ['received', 'validated', 'up_to_date', 'not_existing'];
const POINTS_CLOS = ['closed', 'cancelled', 'no_follow_up'];
const txt = (v) => String(v ?? '').trim();
const json = (raw, fallback) => {
  try { return raw ? JSON.parse(raw) : fallback; } catch { return fallback; }
};

/** JJ/MM/AAAA d'une date ISO. */
export function dateFr(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(txt(iso));
  return m ? `${m[3]}/${m[2]}/${m[1]}` : '';
}

const enRetard = (due, aujourdhui) => !!due && txt(due).slice(0, 10) < aujourdhui;

/** Sections non vides, dans l'ordre de lecture. */
export const SECTIONS_PREPARATION = Object.freeze([
  { key: 'contacts', titre: 'Contacts et accès' },
  { key: 'documents', titre: 'Documents à demander sur place' },
  { key: 'points', titre: 'Réserves et points ouverts' },
  { key: 'derniere', titre: 'Resté à faire la dernière fois' },
  { key: 'fiches', titre: 'Fiches et lieux à faire' },
  { key: 'souvent', titre: 'Souvent oublié sur ce type de Mission' },
  { key: 'photos', titre: 'Photos habituelles à prendre' },
]);

/**
 * @returns { mission, site, sections: [{ key, titre, items: [{ label, detail, tone }] }], total }
 * tone : 'danger' (en retard), 'warning' (à faire), 'info'.
 */
export async function queryPreparationVisite(db, { missionId, siteId = null, aujourdhui = new Date().toISOString().slice(0, 10) } = {}) {
  const mission = await db.getFirstAsync(
    'SELECT m.id,m.type,m.label,m.reference,c.name AS client_name FROM missions m LEFT JOIN mission_clients c ON c.id=m.client_id WHERE m.id=?',
    [missionId]
  );
  if (!mission) throw new Error('Mission introuvable.');
  const site = siteId ? await db.getFirstAsync('SELECT * FROM mission_sites WHERE id=?', [siteId]) : null;
  const surSite = (col) => (siteId ? ` AND (${col} IS NULL OR ${col}=?)` : '');
  const avecSite = (params) => (siteId ? [...params, siteId] : params);
  const sections = Object.fromEntries(SECTIONS_PREPARATION.map((s) => [s.key, []]));

  // 1. Contacts et accès.
  if (site) {
    const lieu = [txt(site.address), txt(site.city)].filter(Boolean).join(', ');
    if (lieu) sections.contacts.push({ label: 'Adresse', detail: lieu, tone: 'info' });
    if (txt(site.notes)) sections.contacts.push({ label: 'Notes du site', detail: txt(site.notes), tone: 'info' });
  }
  for (const a of await db.getAllAsync(
    `SELECT name,company,role,phone,email FROM mission_actors WHERE mission_id=?${surSite('site_id')} ORDER BY name COLLATE NOCASE`,
    avecSite([missionId])
  ).catch(() => [])) {
    const nom = txt(a.name) || txt(a.company);
    if (!nom) continue;
    sections.contacts.push({ label: [nom, txt(a.name) && txt(a.company) ? a.company : ''].filter(Boolean).join(' · '), detail: [txt(a.role), txt(a.phone), txt(a.email)].filter(Boolean).join(' · '), tone: 'info' });
  }

  // Dernière visite terminée : de cette Mission, sinon d'une autre Mission sur ce site.
  const derniere = await db.getFirstAsync(
    `SELECT v.*, m.label AS mission_label FROM mission_visits v JOIN missions m ON m.id=v.mission_id
      WHERE (v.mission_id=?${siteId ? ' OR v.site_id=?' : ''})${siteId ? ' AND (v.site_id IS NULL OR v.site_id=?)' : ''}
        AND (v.status IN ('done','completed') OR v.completed_at IS NOT NULL)
      ORDER BY CASE WHEN v.mission_id=? THEN 0 ELSE 1 END, COALESCE(v.completed_at,v.started_at,v.visit_date,v.created_at) DESC LIMIT 1`,
    siteId ? [missionId, siteId, siteId, missionId] : [missionId, missionId]
  );
  if (derniere && txt(derniere.notes)) {
    sections.contacts.push({ label: `Notes de la visite du ${dateFr(derniere.completed_at || derniere.visit_date || derniere.started_at)}`, detail: txt(derniere.notes), tone: 'info' });
  }

  // 2. Documents attendus.
  for (const d of await db.getAllAsync(
    `SELECT d.label,d.due_date,d.due_text,a.name AS responsable FROM mission_expected_documents d LEFT JOIN mission_actors a ON a.id=d.responsible_actor_id
      WHERE d.mission_id=? AND d.document_id IS NULL AND d.status NOT IN (${DOCS_RECUS.map(() => '?').join(',')})${surSite('d.site_id')} ORDER BY d.due_date`,
    avecSite([missionId, ...DOCS_RECUS])
  ).catch(() => [])) {
    const retard = enRetard(d.due_date, aujourdhui);
    sections.documents.push({ label: d.label, detail: [txt(d.responsable) ? `auprès de ${d.responsable}` : '', d.due_date ? `${retard ? 'attendu depuis le' : 'pour le'} ${dateFr(d.due_date)}` : txt(d.due_text)].filter(Boolean).join(' · '), tone: retard ? 'danger' : 'warning' });
  }

  // 3. Réserves et points ouverts.
  const points = await db.getAllAsync(
    `SELECT p.label,p.type,p.status,p.due_date,l.label AS lieu FROM mission_points p LEFT JOIN mission_locations l ON l.id=p.location_id
      WHERE p.mission_id=? AND p.status NOT IN (${POINTS_CLOS.map(() => '?').join(',')})${surSite('p.site_id')} ORDER BY p.due_date IS NULL, p.due_date LIMIT 60`,
    avecSite([missionId, ...POINTS_CLOS])
  ).catch(() => []);
  points.sort((a, b) => Number(enRetard(b.due_date, aujourdhui)) - Number(enRetard(a.due_date, aujourdhui)));
  for (const p of points) {
    const retard = enRetard(p.due_date, aujourdhui);
    sections.points.push({ label: txt(p.label) || 'Point sans titre', detail: [p.type === 'reserve' ? 'Réserve' : 'Point', txt(p.lieu), p.due_date ? `${retard ? 'échéance dépassée le' : 'échéance'} ${dateFr(p.due_date)}` : ''].filter(Boolean).join(' · '), tone: retard ? 'danger' : 'warning' });
  }

  // 4. Resté à faire à la fin de la dernière visite.
  if (derniere) {
    const quand = `visite du ${dateFr(derniere.completed_at || derniere.visit_date || derniere.started_at)}${derniere.mission_id !== missionId ? ` (${derniere.mission_label || 'autre Mission'})` : ''}`;
    for (const c of await db.getAllAsync(
      `SELECT label,message FROM mission_visit_checks WHERE visit_id=? AND status='open' AND check_key NOT LIKE 'appris%' ORDER BY severity DESC, created_at`,
      [derniere.id]
    )) sections.derniere.push({ label: c.label, detail: [txt(c.message), quand].filter(Boolean).join(' · '), tone: 'warning' });
    for (const t of await db.getAllAsync(
      `SELECT c.check_key,c.label,c.message,e.values_json FROM mission_visit_checks c JOIN mission_form_entries e ON e.id=c.entity_id
        WHERE c.visit_id=? AND c.status='${TRACE}' AND c.check_key LIKE '${CHAMP_VIDE}%'`,
      [derniere.id]
    )) {
      // Toujours vide aujourd'hui : à relever cette fois.
      if (!isEmptyValue(json(t.values_json, {})?.[t.check_key.slice(CHAMP_VIDE.length)])) continue;
      sections.derniere.push({ label: `« ${t.label} » resté vide`, detail: [txt(t.message), quand].filter(Boolean).join(' · '), tone: 'warning' });
    }
  }

  // 5. Fiches et lieux à faire (règles « Rien oublier » de la Mission).
  const oublis = await queryOublis(db, { missionId, perimetre: 'mission' }).catch(() => []);
  const sitesMission = new Set((await db.getAllAsync('SELECT site_id FROM mission_site_links WHERE mission_id=?', [missionId])).map((r) => r.site_id));
  // Site concerné : celui de l'oubli, le site jamais vu, ou la cible « site » d'une fiche manquante.
  const siteDe = (o) => {
    if (o.site_id) return o.site_id;
    if (o.check_key === 'site_not_seen') return o.entity_id;
    const cible = o.entity_type === 'form_target' ? String(o.entity_id || '').split('|')[1] : null;
    return sitesMission.has(cible) ? cible : null;
  };
  for (const o of oublis) {
    if (!['fiche_attendue', 'site_not_seen'].includes(o.check_key)) continue;
    const sid = siteDe(o);
    if (siteId && sid && sid !== siteId) continue;
    sections.fiches.push({ label: o.label, detail: txt(o.message), tone: 'warning' });
  }

  // 6. Souvent oublié sur les Missions du même type.
  const appris = await queryAppris(db, { missionId, missionType: mission.type }).catch(() => null);
  if (appris) {
    for (const [, a] of appris.oublis) sections.souvent.push({ label: a.label || 'Oubli habituel', detail: `${a.fois} visites sur ${a.total}`, tone: 'info' });
    for (const [, a] of appris.champs) sections.souvent.push({ label: `« ${a.label} » (${a.formLabel})`, detail: `rempli après la visite ${a.fois} fois sur ${a.total}`, tone: 'info' });
  }

  // 7. Photos habituelles du type.
  const photos = await queryPhotosHabituelles(db, { missionType: mission.type }).catch(() => null);
  for (const p of photos?.photos || []) sections.photos.push({ label: p.label, detail: `${p.fois} visites sur ${p.total}`, tone: 'info' });

  const out = SECTIONS_PREPARATION.map((s) => ({ ...s, items: sections[s.key] })).filter((s) => s.items.length);
  return { mission, site, derniere: derniere ? { id: derniere.id, date: derniere.completed_at || derniere.visit_date || derniere.started_at, mission_label: derniere.mission_label } : null, sections: out, total: out.reduce((n, s) => n + s.items.length, 0) };
}

/** Texte à partager (courriel, Teams), une ligne par élément. */
export function textePreparation(prep) {
  if (!prep) return '';
  const tete = [`Préparer la visite · ${txt(prep.mission?.label) || 'Mission'}`, txt(prep.site?.name), txt(prep.mission?.client_name)].filter(Boolean).join(' · ');
  const lignes = [tete];
  if (!prep.sections?.length) lignes.push('', 'Rien de particulier à préparer.');
  for (const s of prep.sections || []) {
    lignes.push('', s.titre);
    for (const i of s.items) lignes.push(`- ${i.label}${i.detail ? ` : ${i.detail}` : ''}`);
  }
  return lignes.join('\n');
}

