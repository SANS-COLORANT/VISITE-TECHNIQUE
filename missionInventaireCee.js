/**
 * Modèle « Inventaire CEE par sous-station » : une fiche par SST, rendue dans
 * un classeur à la manière de l'inventaire de travail du bureau (Synthèse,
 * Chaufferie, Bâtiments, Photos, Journal modifications). Module pur.
 *
 * Règles du métier :
 *   - Source « Visite » si la SST a une photo de chaufferie (rôle fixe), sinon
 *     « Hypothèse » ;
 *   - toute valeur modifiée après coup est tracée dans « Journal modifications » ;
 *   - rien n'est calculé ni inventé : le classeur reprend ce qui est saisi ;
 *   - OUI / NON en majuscules, nombres en chiffres.
 */

export const CEE_SST_SOURCE = 'exemple:cee_sst';

export const PHOTO_ROLES = Object.freeze({
  vue_chaufferie: 'Vue de la chaufferie ou de la sous-station',
  plan: 'Plan',
});

const ETAT = ['Excellent', 'Bon', 'Moyen', 'Mauvais'];
const POSE = ['En pleine terre', 'Caniveau', 'Aérien', 'En galerie'];
const MATERIAU = ['Acier noir', 'Acier préisolé', 'PEHD', 'Cuivre', 'Autre'];

/** Trame d'exemple (une fiche par site = une SST). */
export const TRAME_CEE_SST = Object.freeze({
  key: 'cee_sst',
  label: 'Inventaire CEE · sous-station',
  description: 'Une fiche par SST : abonné, réseaux, chaufferie, bâtiments desservis, vue de la chaufferie et plan. Export « Inventaire CEE par SST ».',
  target: 'site',
  fields: [
    { type: 'section', label: 'Abonné' },
    { type: 'text', label: 'Nom de l’abonné', key: 'abonne', required: true },
    { type: 'text', label: 'Ville', key: 'ville' },
    { type: 'number', label: 'Année de raccordement', key: 'annee_raccordement', decimals: 0, min: 1950, max: 2100 },
    { type: 'yesno', label: 'Logements sociaux', key: 'logements_sociaux' },
    { type: 'number', label: 'Nombre total de logements desservis', key: 'nb_logements', decimals: 0, min: 0 },
    { type: 'select', label: 'Indice de criticité', key: 'criticite', options: ['Faible', 'Moyen', 'Élevé'] },
    { type: 'number', label: 'Nombre de fuites par an', key: 'fuites_an', decimals: 0, min: 0 },
    { type: 'section', label: 'Réseau primaire jusqu’à la SST' },
    { type: 'number', label: 'Longueur du réseau primaire', key: 'prim_longueur', unit: 'm', min: 0 },
    { type: 'number', label: 'DN du réseau primaire', key: 'prim_dn', decimals: 0, min: 10, max: 1000 },
    { type: 'select', label: 'Mode de pose du réseau primaire', key: 'prim_pose', options: POSE },
    { type: 'select', label: 'Matériau du réseau primaire', key: 'prim_materiau', options: MATERIAU },
    { type: 'select', label: 'État du réseau primaire', key: 'prim_etat', options: ETAT },
    { type: 'section', label: 'Réseau secondaire jusqu’aux SST secondaires' },
    { type: 'number', label: 'Longueur du réseau secondaire', key: 'sec_longueur', unit: 'm', min: 0 },
    { type: 'number', label: 'DN du réseau secondaire', key: 'sec_dn', decimals: 0, min: 10, max: 1000 },
    { type: 'select', label: 'Mode de pose du réseau secondaire', key: 'sec_pose', options: POSE },
    { type: 'select', label: 'Matériau du réseau secondaire', key: 'sec_materiau', options: MATERIAU },
    { type: 'select', label: 'État du réseau secondaire', key: 'sec_etat', options: ETAT },
    { type: 'section', label: 'Chaufferie' },
    { type: 'select', label: 'Usages', key: 'usages', options: ['Chauffage', 'ECS', 'ECS + Chauffage'] },
    { type: 'text', label: 'Coordonnées de la chaufferie', key: 'coord_chaufferie', help: 'Latitude, longitude' },
    { type: 'select', label: 'État des installations de la chaufferie', key: 'etat_chaufferie', options: ETAT },
    { type: 'yesno', label: 'Plusieurs sous-stations secondaires', key: 'plusieurs_sst' },
    { type: 'yesno', label: 'Plusieurs départs en chaufferie', key: 'plusieurs_departs' },
    { type: 'select', label: 'Schéma retenu', key: 'schema', options: ['1', '2', '3', '4', 'Non applicable'] },
    { type: 'number', label: 'Nombre de coups de pouce identifiés', key: 'coups_de_pouce', decimals: 0, min: 0 },
    { type: 'section', label: 'Bâtiments desservis' },
    {
      type: 'table',
      label: 'Bâtiments et départs',
      key: 'batiments',
      columns: [
        { key: 'depart', label: 'N° départ ou SST secondaire', type: 'text' },
        { key: 'batiment', label: 'Bâtiment (ID-RNB, adresse)', type: 'text' },
        { key: 'logements', label: 'Logements desservis', type: 'number' },
        { key: 'place', label: 'Place pour une SST', type: 'select', options: ['OUI', 'NON'] },
        { key: 'coordonnees', label: 'Coordonnées', type: 'text' },
        { key: 'commentaire', label: 'Commentaire', type: 'text' },
      ],
    },
    { type: 'section', label: 'Photos du rapport' },
    { type: 'photo', label: 'Vue de la chaufferie', key: 'photo_chaufferie', photoRole: 'vue_chaufferie', required: true },
    { type: 'photo', label: 'Plan', key: 'photo_plan', photoRole: 'plan' },
    { type: 'longtext', label: 'Commentaire', key: 'commentaire' },
  ],
});

const txt = (v) => (v === null || v === undefined ? '' : String(v).trim());
const ouiNon = (v) => (v === true || v === 'true' || v === 1 ? 'OUI' : v === false || v === 'false' || v === 0 ? 'NON' : '');
const nombre = (v) => {
  if (v === null || v === undefined || v === '') return '';
  const n = Number(String(v).replace(',', '.'));
  return Number.isFinite(n) ? n : txt(v);
};

/** « Visite » si une photo de chaufferie existe pour ce site, sinon « Hypothèse ». */
export function sourceSst(siteId, photos = []) {
  return (photos || []).some((p) => p && p.site_id === siteId && p.phase_role === 'vue_chaufferie') ? 'Visite' : 'Hypothèse';
}

export const CEE_FEUILLES = Object.freeze({
  synthese: ['Source', 'N° SST', 'Nom de l’abonné', 'Ville', 'Année de raccordement', 'Logements sociaux ?', 'Nombre total de logements desservis', 'Indice de criticité', 'Nombre de fuites par an',
    'Longueur réseau primaire (m)', 'DN réseau primaire', 'Mode de pose réseau primaire', 'Matériau réseau primaire', 'État réseau primaire',
    'Longueur réseau secondaire (m)', 'DN réseau secondaire', 'Mode de pose réseau secondaire', 'Matériau réseau secondaire', 'État réseau secondaire',
    'Chauffage - ECS', 'Schéma retenu', 'Nombre de coups de pouce identifiés'],
  chaufferie: ['N° SST', 'Nom de l’abonné', 'Coordonnées de la chaufferie', 'État des installations de la chaufferie', 'Plusieurs sous-stations secondaires', 'Plusieurs départs', 'Commentaire'],
  batiments: ['Source', 'N° SST', 'Nom de l’abonné', 'N° départ ou SST secondaire', 'Bâtiment (ID-RNB, adresse)', 'Logements desservis', 'Place pour une SST', 'Coordonnées', 'Commentaire'],
  photos: ['N° SST', 'Source', 'Vue de la chaufferie', 'Plan'],
  journal: ['Date', 'Feuille', 'Élément', 'Avant', 'Après', 'Motif'],
});

const CHAMP_FEUILLE = {
  abonne: 'Synthèse', ville: 'Synthèse', annee_raccordement: 'Synthèse', logements_sociaux: 'Synthèse', nb_logements: 'Synthèse', criticite: 'Synthèse', fuites_an: 'Synthèse',
  usages: 'Synthèse', schema: 'Synthèse', coups_de_pouce: 'Synthèse', coord_chaufferie: 'Chaufferie', etat_chaufferie: 'Chaufferie', plusieurs_sst: 'Chaufferie', plusieurs_departs: 'Chaufferie',
  commentaire: 'Chaufferie', batiments: 'Bâtiments',
};

/**
 * Lignes des feuilles à partir des fiches CEE.
 *   entries : [{ target_id, target_label, values }] (une par SST)
 *   photos  : [{ site_id, phase_role, file_uri, label }]
 *   journal : [{ date, entry_id, key, label, avant, apres }]
 */
export function lignesInventaireCee({ entries = [], photos = [], journal = [] } = {}) {
  const tri = [...entries].sort((a, b) => txt(a.target_label).localeCompare(txt(b.target_label), 'fr', { numeric: true }));
  const synthese = [];
  const chaufferie = [];
  const batiments = [];
  const photosRows = [];
  const nomFichier = (p) => txt(p?.file_uri).split('/').pop() || txt(p?.label);
  for (const entry of tri) {
    const v = entry.values || {};
    const sst = txt(entry.target_label);
    const source = sourceSst(entry.target_id, photos);
    synthese.push([source, sst, txt(v.abonne), txt(v.ville), nombre(v.annee_raccordement), ouiNon(v.logements_sociaux), nombre(v.nb_logements), txt(v.criticite), nombre(v.fuites_an),
      nombre(v.prim_longueur), nombre(v.prim_dn), txt(v.prim_pose), txt(v.prim_materiau), txt(v.prim_etat),
      nombre(v.sec_longueur), nombre(v.sec_dn), txt(v.sec_pose), txt(v.sec_materiau), txt(v.sec_etat),
      txt(v.usages), txt(v.schema), nombre(v.coups_de_pouce)]);
    chaufferie.push([sst, txt(v.abonne), txt(v.coord_chaufferie), txt(v.etat_chaufferie), ouiNon(v.plusieurs_sst), ouiNon(v.plusieurs_departs), txt(v.commentaire)]);
    for (const row of Array.isArray(v.batiments) ? v.batiments : []) {
      if (!row || !Object.entries(row).some(([k, x]) => !k.startsWith('__') && txt(x))) continue;
      batiments.push([source, sst, txt(v.abonne), txt(row.depart), txt(row.batiment), nombre(row.logements), txt(row.place).toUpperCase(), txt(row.coordonnees), txt(row.commentaire)]);
    }
    const mine = (photos || []).filter((p) => p.site_id === entry.target_id);
    photosRows.push([sst, source, mine.filter((p) => p.phase_role === 'vue_chaufferie').map(nomFichier).join(', '), mine.filter((p) => p.phase_role === 'plan').map(nomFichier).join(', ')]);
  }
  const sstDe = new Map(entries.map((e) => [e.id, txt(e.target_label)]));
  const journalRows = [...(journal || [])]
    .sort((a, b) => txt(a.date).localeCompare(txt(b.date)))
    .map((j) => [txt(j.date).slice(0, 10), CHAMP_FEUILLE[j.key] || 'Synthèse', [sstDe.get(j.entry_id), j.label || j.key].filter(Boolean).join(' · '), valeurJournal(j.avant), valeurJournal(j.apres), txt(j.motif) || 'Modifié dans METRA']);
  return { synthese, chaufferie, batiments, photos: photosRows, journal: journalRows };
}

function valeurJournal(v) {
  if (v === null || v === undefined || v === '') return '(vide)';
  if (v === true) return 'OUI';
  if (v === false) return 'NON';
  if (Array.isArray(v)) return `${v.length} ligne(s)`;
  if (typeof v === 'object') return JSON.stringify(v);
  return String(v);
}

/** Classeur « Inventaire CEE par SST » (SheetJS). */
export function classeurInventaireCee(XLSX, lignes) {
  const wb = XLSX.utils.book_new();
  const add = (nom, entetes, rows, largeur = 18) => {
    const ws = XLSX.utils.aoa_to_sheet([entetes, ...rows]);
    ws['!cols'] = entetes.map((h) => ({ wch: Math.max(10, Math.min(40, Math.max(largeur, Math.round(h.length * 0.8)))) }));
    if (rows.length) ws['!autofilter'] = { ref: XLSX.utils.encode_range({ s: { r: 0, c: 0 }, e: { r: rows.length, c: entetes.length - 1 } }) };
    XLSX.utils.book_append_sheet(wb, ws, nom);
  };
  add('Synthèse', CEE_FEUILLES.synthese, lignes.synthese, 14);
  add('Chaufferie', CEE_FEUILLES.chaufferie, lignes.chaufferie, 20);
  add('Bâtiments', CEE_FEUILLES.batiments, lignes.batiments, 18);
  add('Photos', CEE_FEUILLES.photos, lignes.photos, 30);
  add('Journal modifications', CEE_FEUILLES.journal, lignes.journal, 22);
  return wb;
}

/**
 * Journal : diff entre anciennes et nouvelles valeurs d'une fiche.
 * Seules les valeurs déjà remplies puis changées comptent (une première
 * saisie n'est pas une modification). Les clés techniques (« __ ») et les
 * photos sont ignorées.
 */
export function changementsFiche(avant = {}, apres = {}, fields = []) {
  const types = new Map((fields || []).map((f) => [f.key, f]));
  const out = [];
  const keys = new Set([...Object.keys(avant || {}), ...Object.keys(apres || {})]);
  for (const key of keys) {
    if (key.startsWith('__') || key.endsWith('__note')) continue;
    const field = types.get(key);
    if (field && ['photo', 'signature', 'file', 'section', 'calc'].includes(field.type)) continue;
    const a = avant?.[key];
    const b = apres?.[key];
    const vide = (x) => x === null || x === undefined || x === '' || (Array.isArray(x) && !x.length);
    if (vide(a)) continue;
    if (JSON.stringify(a) === JSON.stringify(b ?? null)) continue;
    out.push({ key, label: field?.label || key, avant: a, apres: vide(b) ? null : b });
  }
  return out;
}

/**
 * Données de l'inventaire pour une Mission : fiches des trames CEE par SST
 * (trame d'exemple ou copie qui en garde la source), photos à rôle fixe et
 * journal des modifications de ces fiches.
 */
export async function queryInventaireCee(db, missionId) {
  const forms = await db.getAllAsync(
    `SELECT f.id FROM mission_form_links l JOIN mission_forms f ON f.id=l.form_id
      WHERE l.mission_id=? AND f.target_type='site' AND (f.source=? OR f.fields_json LIKE '%"photoRole":"vue_chaufferie"%')`,
    [missionId, CEE_SST_SOURCE]
  );
  if (!forms.length) return { forms: 0, entries: [], photos: [], journal: [] };
  const ids = forms.map((f) => f.id);
  const rows = await db.getAllAsync(
    `SELECT id,target_id,target_label,values_json,updated_at FROM mission_form_entries
      WHERE mission_id=? AND target_type='site' AND form_id IN (${ids.map(() => '?').join(',')}) ORDER BY updated_at DESC`,
    [missionId, ...ids]
  );
  // Une SST = la fiche la plus récente.
  const parSite = new Map();
  for (const row of rows) {
    if (parSite.has(row.target_id)) continue;
    let values = {};
    try { values = JSON.parse(row.values_json || '{}') || {}; } catch {}
    parSite.set(row.target_id, { id: row.id, target_id: row.target_id, target_label: row.target_label, values });
  }
  const entries = [...parSite.values()];
  const photos = await db.getAllAsync(
    "SELECT site_id,phase_role,file_uri,label FROM mission_photos WHERE mission_id=? AND phase_role IN ('vue_chaufferie','plan') ORDER BY COALESCE(taken_at,created_at)",
    [missionId]
  );
  const journal = [];
  for (const entry of entries) {
    const logs = await db.getAllAsync("SELECT entite_id,ancienne_valeur_json,nouvelle_valeur_json,cree_le FROM journal_modifications WHERE entite_type='mission_form_entry' AND entite_id LIKE ?", [`${entry.id}|%`]);
    for (const log of logs) {
      let a = {};
      let b = {};
      try { a = JSON.parse(log.ancienne_valeur_json || '{}'); } catch {}
      try { b = JSON.parse(log.nouvelle_valeur_json || '{}'); } catch {}
      journal.push({ date: log.cree_le, entry_id: entry.id, key: String(log.entite_id).split('|')[1], label: a.label, avant: a.valeur, apres: b.valeur });
    }
  }
  return { forms: forms.length, entries, photos, journal };
}
