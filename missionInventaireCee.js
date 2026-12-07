/**
 * Modèle « Inventaire CEE par sous-station » : une fiche par SST (un local
 * de type sous-station dans le site), rendue dans le classeur de travail du
 * bureau (Synthèse, Chaufferie, Bâtiments, Photos, Journal modifications,
 * plus Réseaux et Sources) et dans un rapport individuel par SST. Module pur.
 *
 * Règles du métier (spécification du 7 décembre 2026) :
 *   - un rapport par SST, même quand plusieurs SST partagent une adresse ;
 *   - Source « Visite » seulement si la fiche de cette SST porte sa vue
 *     d'ensemble ; une photo d'une autre trame ou d'une autre SST ne compte
 *     jamais ;
 *   - totaux calculés seulement sur une couverture complète et des valeurs
 *     toutes connues ; sinon le détail est publié et le total reste vide ou
 *     documentaire, avec sa qualification dans « Sources » ;
 *   - un bâtiment desservi par deux départs reste un seul bâtiment ;
 *   - toute valeur modifiée après coup est tracée, ligne enfant comprise ;
 *   - OUI / NON en majuscules, nombres en chiffres.
 * Les fiches anciennes (une par site, valeurs agrégées) restent lisibles.
 */

export const CEE_SST_SOURCE = 'exemple:cee_sst';

export const PHOTO_ROLES = Object.freeze({
  vue_chaufferie: 'Vue de la chaufferie ou de la sous-station',
  plan: 'Plan',
});

const ETAT = ['Excellent', 'Bon', 'Moyen', 'Mauvais'];
const POSE = ['En pleine terre', 'Caniveau', 'Aérien', 'En galerie'];
const MATERIAU = ['Acier noir', 'Acier préisolé', 'PEHD', 'Cuivre', 'Autre'];
const SOURCE_DONNEE = ['Plan', 'Inventaire', 'Relevé sur place'];
const OUI_NON_AC = ['Oui', 'Non', 'À confirmer'];
export const COUVERTURES = Object.freeze(['Complète', 'Partielle', 'Inconnue', 'Sans objet']);

const colonnesTroncon = (avecDepart) => [
  { key: 'repere', label: 'Repère du tronçon', type: 'text' },
  ...(avecDepart ? [{ key: 'depart', label: 'Départ (repère)', type: 'text' }] : []),
  { key: 'longueur', label: 'Longueur', type: 'number', unit: 'm' },
  { key: 'dn', label: 'DN', type: 'number' },
  { key: 'materiau', label: 'Matériau', type: 'select', options: MATERIAU },
  { key: 'pose', label: 'Mode de pose', type: 'select', options: POSE },
  { key: 'etat', label: 'État constaté', type: 'select', options: ETAT },
  { key: 'source', label: 'Source de la longueur et du DN', type: 'select', options: SOURCE_DONNEE },
  { key: 'photos', label: 'Photos', type: 'photo' },
];

/** Trame d'exemple : une fiche par SST (local), dans l'ordre de la visite. */
export const TRAME_CEE_SST = Object.freeze({
  key: 'cee_sst',
  label: 'Inventaire CEE · sous-station',
  description: 'Une fiche par sous-station : abonné, primaire, SST, départs et secondaire, bâtiments desservis, synthèse. Export « Inventaire CEE par SST » et un rapport par SST.',
  target: 'location',
  fields: [
    { type: 'section', label: '1 · Sous-station visitée' },
    { type: 'text', label: 'Nom de l’abonné', key: 'abonne', required: true, prefill: 'mission_client', help: 'Proposé depuis le client de la Mission : corrige-le si l’abonné est différent.' },
    { type: 'text', label: 'Commune', key: 'ville', prefill: 'site_city' },
    { type: 'number', label: 'Année de raccordement', key: 'annee_raccordement', decimals: 0, min: 1950, max: 2100 },
    { type: 'date', label: 'Date de la visite', key: 'date_visite', required: true, prefill: 'visit_date' },

    { type: 'section', label: '2 · Arrivée du réseau primaire' },
    { type: 'select', label: 'Couverture du relevé primaire', key: 'couverture_primaire', options: [...COUVERTURES], help: '« Complète » seulement si tous les tronçons jusqu’à la SST sont relevés : le linéaire est alors additionné.' },
    { type: 'table', label: 'Tronçons primaires', key: 'troncons_primaires', columns: colonnesTroncon(false), help: 'Une ligne à chaque changement de DN, de matériau ou de mode de pose.' },

    { type: 'section', label: '3 · Sous-station' },
    { type: 'select', label: 'Usages', key: 'usages', options: ['Chauffage', 'ECS', 'ECS + Chauffage'] },
    { type: 'text', label: 'Repère sur plan ou coordonnées de la sous-station', key: 'coord_chaufferie' },
    { type: 'select', label: 'État des installations de la sous-station', key: 'etat_chaufferie', options: ETAT },
    { type: 'longtext', label: 'Constat de la sous-station', key: 'commentaire' },
    { type: 'photo', label: 'Vue d’ensemble de la sous-station', key: 'photo_chaufferie', photoRole: 'vue_chaufferie', required: true },

    { type: 'section', label: '4 · Départs et réseau secondaire' },
    { type: 'table', label: 'Départs', key: 'departs', columns: [
      { key: 'repere', label: 'Repère du départ', type: 'text' },
      { key: 'sst_secondaire', label: 'SST secondaire', type: 'text', help: 'Laisser vide pour une desserte directe.' },
      { key: 'observation', label: 'Observation', type: 'text' },
    ] },
    { type: 'select', label: 'Couverture du relevé secondaire', key: 'couverture_secondaire', options: [...COUVERTURES] },
    { type: 'table', label: 'Tronçons secondaires', key: 'troncons_secondaires', columns: colonnesTroncon(true) },

    { type: 'section', label: '5 · Bâtiments desservis' },
    { type: 'select', label: 'Couverture de la desserte', key: 'couverture_desserte', options: [...COUVERTURES], help: '« Complète » : tous les bâtiments desservis par cette SST sont listés. Le total de logements est alors calculé.' },
    { type: 'table', label: 'Bâtiments', key: 'batiments', columns: [
      { key: 'batiment', label: 'Repère du bâtiment', type: 'text' },
      { key: 'id_rnb', label: 'ID-RNB', type: 'text' },
      { key: 'adresse', label: 'Adresse', type: 'text' },
      { key: 'departs', label: 'Départs desservants', type: 'text', help: 'Repères des départs, séparés par une virgule.' },
      { key: 'logements', label: 'Logements desservis par cette SST', type: 'number' },
      { key: 'sociaux', label: 'Logements sociaux', type: 'select', options: OUI_NON_AC },
      { key: 'place', label: 'Place pour une SST', type: 'select', options: OUI_NON_AC },
      { key: 'coordonnees', label: 'Emplacement envisagé', type: 'text' },
      { key: 'commentaire', label: 'Observation', type: 'text' },
    ] },
    { type: 'number', label: 'Total documentaire des logements', key: 'nb_logements_documentaire', decimals: 0, min: 0, showIf: { field: 'couverture_desserte', op: 'neq', value: 'Complète' }, help: 'Seulement si la liste des bâtiments est partielle.' },
    { type: 'text', label: 'Source du total documentaire', key: 'nb_logements_source', showIf: { field: 'nb_logements_documentaire', op: 'filled' } },

    { type: 'section', label: '6 · Synthèse' },
    { type: 'select', label: 'Schéma de desserte retenu', key: 'schema', options: ['Cas 1', 'Cas 2', 'Cas 3', 'Cas 4', 'Sans objet'], help: 'Cas 1 à 4 selon la légende du modèle client.' },
    { type: 'photo', label: 'Plan de desserte', key: 'photo_plan', photoRole: 'plan' },
    { type: 'select', label: 'Niveau de criticité', key: 'criticite', options: ['Faible', 'Moyen', 'Élevé'] },
    { type: 'longtext', label: 'Motif de la criticité', key: 'criticite_motif', showIf: { field: 'criticite', op: 'filled' } },
    { type: 'number', label: 'Nombre de fuites', key: 'fuites_an', decimals: 0, min: 0 },
    { type: 'date', label: 'Fuites : début de la période', key: 'fuites_debut', showIf: { field: 'fuites_an', op: 'filled' } },
    { type: 'date', label: 'Fuites : fin de la période', key: 'fuites_fin', showIf: { field: 'fuites_an', op: 'filled' } },
    { type: 'text', label: 'Fuites : source', key: 'fuites_source', showIf: { field: 'fuites_an', op: 'filled' } },
    { type: 'number', label: 'Opportunités « Coup de pouce » identifiées', key: 'coups_de_pouce', decimals: 0, min: 0 },
    { type: 'longtext', label: 'Justification des opportunités', key: 'coups_de_pouce_justification', showIf: { field: 'coups_de_pouce', op: 'filled' } },
  ],
});

const txt = (v) => (v === null || v === undefined ? '' : String(v).trim());
const vide = (v) => v === null || v === undefined || (typeof v === 'string' && v.trim() === '') || (Array.isArray(v) && !v.length);
const ouiNon = (v) => {
  if (v === true || v === 'true' || v === 1) return 'OUI';
  if (v === false || v === 'false' || v === 0) return 'NON';
  const t = txt(v).toLowerCase();
  return t === 'oui' ? 'OUI' : t === 'non' ? 'NON' : '';
};
const num = (v) => {
  if (vide(v)) return null;
  const n = Number(String(v).replace(/\s/g, '').replace(',', '.'));
  return Number.isFinite(n) ? n : null;
};
const nombre = (v) => {
  if (vide(v)) return '';
  const n = num(v);
  return n === null ? txt(v) : n;
};
const norm = (v) => txt(v).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ');
const lignes = (v) => (Array.isArray(v) ? v : []).filter((r) => r && typeof r === 'object' && Object.entries(r).some(([k, x]) => !k.startsWith('__') && !vide(x)));
const complete = (c) => txt(c) === 'Complète';
const somme = (a) => Math.round(a.reduce((s, x) => s + x, 0) * 1000) / 1000;
const dateFr = (iso) => (/^\d{4}-\d{2}-\d{2}/.test(iso) ? iso.slice(0, 10).split('-').reverse().join('/') : iso);
const commune = (rows, key) => {
  const vals = rows.map((r) => txt(r[key])).filter(Boolean);
  if (!vals.length || vals.length !== rows.length) return '';
  return vals.every((v) => norm(v) === norm(vals[0])) ? vals[0] : '';
};
const communeNombre = (rows, key) => {
  const vals = rows.map((r) => num(r[key]));
  if (!vals.length || vals.some((v) => v === null)) return '';
  return vals.every((v) => v === vals[0]) ? vals[0] : '';
};

/** Tronçons distincts (par repère, sinon par identifiant de ligne). */
function tronconsDistincts(rows) {
  const vus = new Map();
  for (const [i, r] of lignes(rows).entries()) {
    const cle = norm(r.repere) || r.__id || `#${i}`;
    if (!vus.has(cle)) vus.set(cle, r);
  }
  return [...vus.values()];
}

/** Bâtiments distincts : un bâtiment listé deux fois (deux départs) n'en fait qu'un. */
export function batimentsDistincts(rows) {
  const par = new Map();
  for (const [i, r] of lignes(rows).entries()) {
    const cle = norm(r.id_rnb) || norm(r.batiment) || norm(r.adresse) || r.__id || `#${i}`;
    const departs = txt(r.departs || r.depart).split(/[,;]+/).map((d) => d.trim()).filter(Boolean);
    const deja = par.get(cle);
    if (!deja) { par.set(cle, { ...r, departs }); continue; }
    for (const d of departs) if (!deja.departs.some((x) => norm(x) === norm(d))) deja.departs.push(d);
    for (const k of ['batiment', 'id_rnb', 'adresse', 'logements', 'sociaux', 'place', 'coordonnees', 'commentaire']) if (vide(deja[k]) && !vide(r[k])) deja[k] = r[k];
  }
  return [...par.values()];
}

/**
 * Valeurs de synthèse d'une SST, calculées depuis le détail, avec leur
 * qualification. Les fiches anciennes (valeurs agrégées) sont reprises telles
 * quelles quand le détail est absent.
 */
export function projectionSst(values = {}) {
  const v = values || {};
  const sources = [];
  // Logements desservis.
  const bats = batimentsDistincts(v.batiments);
  const connus = bats.map((b) => num(b.logements)).filter((n) => n !== null);
  const sousTotal = connus.length ? somme(connus) : null;
  let logements = '';
  if (complete(v.couverture_desserte) && bats.length && connus.length === bats.length) {
    logements = sousTotal;
    sources.push(['Nombre total de logements desservis', logements, 'Calculé', `${bats.length} bâtiment(s) distinct(s), desserte complète`]);
  } else if (num(v.nb_logements_documentaire) !== null) {
    logements = num(v.nb_logements_documentaire);
    sources.push(['Nombre total de logements desservis', logements, 'Total documentaire', txt(v.nb_logements_source) || 'Source à préciser']);
    if (sousTotal !== null) sources.push(['Sous-total relevé', sousTotal, 'Relevé partiel', `${connus.length} bâtiment(s) renseigné(s)`]);
  } else if (!bats.length && num(v.nb_logements) !== null) {
    logements = num(v.nb_logements);
    sources.push(['Nombre total de logements desservis', logements, 'Saisi', 'Fiche ancienne']);
  } else if (sousTotal !== null) {
    sources.push(['Sous-total relevé', sousTotal, 'Relevé partiel', `${connus.length} bâtiment(s) renseigné(s) sur ${bats.length}`]);
  }
  // Logements sociaux : OUI dès une présence confirmée ; NON seulement sur une desserte complète.
  let sociaux = '';
  if (bats.some((b) => norm(b.sociaux) === 'oui')) sociaux = 'OUI';
  else if (complete(v.couverture_desserte) && bats.length && bats.every((b) => norm(b.sociaux) === 'non')) sociaux = 'NON';
  else if (!bats.some((b) => !vide(b.sociaux))) sociaux = ouiNon(v.logements_sociaux);

  const reseau = (rows, couverture, ancien, libelle) => {
    const tr = tronconsDistincts(rows);
    if (!tr.length) {
      return { longueur: nombre(v[`${ancien}_longueur`]), dn: nombre(v[`${ancien}_dn`]), pose: txt(v[`${ancien}_pose`]), materiau: txt(v[`${ancien}_materiau`]), etat: txt(v[`${ancien}_etat`]), troncons: [] };
    }
    const longueurs = tr.map((r) => num(r.longueur));
    const toutes = longueurs.every((n) => n !== null);
    const releve = somme(longueurs.filter((n) => n !== null));
    const longueur = complete(couverture) && toutes ? releve : '';
    sources.push([libelle, longueur === '' ? releve : longueur, longueur === '' ? 'Relevé partiel' : 'Calculé',
      `${tr.length} tronçon(s), couverture ${txt(couverture).toLowerCase() || 'non précisée'}`]);
    return { longueur, dn: communeNombre(tr, 'dn'), pose: commune(tr, 'pose'), materiau: commune(tr, 'materiau'), etat: commune(tr, 'etat'), troncons: tr };
  };
  const primaire = reseau(v.troncons_primaires, v.couverture_primaire, 'prim', 'Linéaire primaire (m)');
  const secondaire = reseau(v.troncons_secondaires, v.couverture_secondaire, 'sec', 'Linéaire secondaire (m)');

  // Plusieurs SST secondaires / plusieurs départs : déduits des repères.
  const departs = lignes(v.departs);
  const sstSec = new Set(departs.map((d) => norm(d.sst_secondaire)).filter(Boolean));
  const repDeparts = new Set([...departs.map((d) => norm(d.repere)), ...bats.flatMap((b) => b.departs.map(norm))].filter(Boolean));
  const deduit = (n, ancien) => {
    if (n >= 2) return 'OUI';
    if (complete(v.couverture_secondaire) && (departs.length || bats.length)) return 'NON';
    return departs.length || bats.length ? '' : ouiNon(ancien);
  };
  const plusieursSst = deduit(sstSec.size, v.plusieurs_sst);
  const plusieursDeparts = deduit(repDeparts.size, v.plusieurs_departs);

  if (num(v.fuites_an) !== null && (txt(v.fuites_debut) || txt(v.fuites_fin) || txt(v.fuites_source))) {
    const periode = [txt(v.fuites_debut), txt(v.fuites_fin)].filter(Boolean).map(dateFr).join(' au ');
    sources.push(['Nombre de fuites', num(v.fuites_an), 'Période', [periode, txt(v.fuites_source)].filter(Boolean).join(' · ')]);
  }
  for (const [cle, origine] of Object.entries(v.__source || {})) {
    if (!vide(v[cle])) sources.push([LIBELLES[cle] || cle, txt(v[cle]), 'Proposé', String(origine)]);
  }
  return { logements, sociaux, primaire, secondaire, plusieursSst, plusieursDeparts, batiments: bats, sources };
}

const LIBELLES = Object.fromEntries(TRAME_CEE_SST.fields.filter((f) => f.key).map((f) => [f.key, f.label]));

const schemaClasseur = (v) => {
  const t = txt(v);
  if (/^sans objet$/i.test(t)) return 'Non applicable';
  return t.replace(/^Cas\s+/i, '');
};

/** Règle par site des fiches anciennes : une photo de chaufferie du site. */
export function sourceSst(siteId, photos = []) {
  return (photos || []).some((p) => p && p.site_id === siteId && p.phase_role === 'vue_chaufferie') ? 'Visite' : 'Hypothèse';
}

/**
 * Source d'une fiche : la vue d'ensemble doit être liée à cette fiche.
 * Une fiche ancienne (une par site) garde la règle par site.
 */
export function sourceFiche(entry, photos = []) {
  const v = entry?.values || {};
  if (Array.isArray(v.photo_chaufferie) && v.photo_chaufferie.length) return 'Visite';
  if (entry?.target_type === 'site') return sourceSst(entry.target_id, photos);
  return 'Hypothèse';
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
  reseaux: ['N° SST', 'Réseau', 'Repère du tronçon', 'Départ', 'Longueur (m)', 'DN', 'Matériau', 'Mode de pose', 'État', 'Source de la donnée'],
  sources: ['N° SST', 'Donnée', 'Valeur', 'Qualification', 'Origine'],
});

const CHAMP_FEUILLE = {
  abonne: 'Synthèse', ville: 'Synthèse', annee_raccordement: 'Synthèse', logements_sociaux: 'Synthèse', nb_logements: 'Synthèse', nb_logements_documentaire: 'Synthèse', criticite: 'Synthèse', fuites_an: 'Synthèse',
  usages: 'Synthèse', schema: 'Synthèse', coups_de_pouce: 'Synthèse', coord_chaufferie: 'Chaufferie', etat_chaufferie: 'Chaufferie', plusieurs_sst: 'Chaufferie', plusieurs_departs: 'Chaufferie',
  commentaire: 'Chaufferie', departs: 'Chaufferie', batiments: 'Bâtiments', troncons_primaires: 'Réseaux', troncons_secondaires: 'Réseaux',
};

const nomFichier = (p) => txt(p?.file_uri).split('/').pop() || txt(p?.label);
const idsPhotos = (v) => (Array.isArray(v) ? v.map((p) => (typeof p === 'string' ? p : p?.id)).filter(Boolean) : []);

/** Photos d'une fiche par rôle : liées par la fiche, sinon (fiche ancienne) par site. */
export function photosFiche(entry, photos = []) {
  const v = entry?.values || {};
  const par = (ids) => ids.map((id) => (photos || []).find((p) => p.id === id)).filter(Boolean);
  const vue = par(idsPhotos(v.photo_chaufferie));
  const plan = par(idsPhotos(v.photo_plan));
  if (entry?.target_type === 'site' && !vue.length && !plan.length) {
    const mine = (photos || []).filter((p) => p.site_id === entry.target_id);
    return { vue: mine.filter((p) => p.phase_role === 'vue_chaufferie'), plan: mine.filter((p) => p.phase_role === 'plan') };
  }
  return { vue, plan };
}

/**
 * Lignes des feuilles à partir des fiches CEE.
 *   entries : [{ id, target_type, target_id, target_label, values }] (une par SST)
 *   photos  : [{ id, site_id, phase_role, file_uri, label }]
 *   journal : [{ date, entry_id, key, label, avant, apres }]
 */
export function lignesInventaireCee({ entries = [], photos = [], journal = [] } = {}) {
  const tri = [...entries].sort((a, b) => txt(a.target_label).localeCompare(txt(b.target_label), 'fr', { numeric: true }));
  const out = { synthese: [], chaufferie: [], batiments: [], photos: [], journal: [], reseaux: [], sources: [] };
  for (const entry of tri) {
    const v = entry.values || {};
    const sst = txt(entry.target_label);
    const source = sourceFiche(entry, photos);
    const p = projectionSst(v);
    out.synthese.push([source, sst, txt(v.abonne), txt(v.ville), nombre(v.annee_raccordement), p.sociaux, p.logements, txt(v.criticite), nombre(v.fuites_an),
      p.primaire.longueur, p.primaire.dn, p.primaire.pose, p.primaire.materiau, p.primaire.etat,
      p.secondaire.longueur, p.secondaire.dn, p.secondaire.pose, p.secondaire.materiau, p.secondaire.etat,
      txt(v.usages), schemaClasseur(v.schema), nombre(v.coups_de_pouce)]);
    out.chaufferie.push([sst, txt(v.abonne), txt(v.coord_chaufferie), txt(v.etat_chaufferie), p.plusieursSst, p.plusieursDeparts, txt(v.commentaire)]);
    const sstSecDe = new Map(lignes(v.departs).map((d) => [norm(d.repere), txt(d.sst_secondaire)]));
    for (const b of p.batiments) {
      const desserte = b.departs.map((d) => (sstSecDe.get(norm(d)) ? `${d} (${sstSecDe.get(norm(d))})` : d)).join(', ');
      const nom = [txt(b.batiment), txt(b.id_rnb), txt(b.adresse)].filter(Boolean).join(' · ');
      out.batiments.push([source, sst, txt(v.abonne), desserte, nom, nombre(b.logements), txt(b.place).toUpperCase(), txt(b.coordonnees), txt(b.commentaire)]);
    }
    for (const [reseau, data] of [['Primaire', p.primaire], ['Secondaire', p.secondaire]]) {
      for (const t of data.troncons) out.reseaux.push([sst, reseau, txt(t.repere), txt(t.depart), nombre(t.longueur), nombre(t.dn), txt(t.materiau), txt(t.pose), txt(t.etat), txt(t.source)]);
    }
    for (const s of p.sources) out.sources.push([sst, ...s]);
    const ph = photosFiche(entry, photos);
    out.photos.push([sst, source, ph.vue.map(nomFichier).join(', '), ph.plan.map(nomFichier).join(', ')]);
  }
  const sstDe = new Map(entries.map((e) => [e.id, txt(e.target_label)]));
  out.journal = [...(journal || [])]
    .filter((j) => !j.entry_id || sstDe.has(j.entry_id))
    .sort((a, b) => txt(a.date).localeCompare(txt(b.date)))
    .map((j) => [txt(j.date).slice(0, 10), CHAMP_FEUILLE[String(j.key).split('.')[0]] || 'Synthèse', [sstDe.get(j.entry_id), j.label || j.key].filter(Boolean).join(' · '), valeurJournal(j.avant), valeurJournal(j.apres), txt(j.motif) || 'Modifié dans METRA']);
  return out;
}

function valeurJournal(v) {
  if (v === null || v === undefined || v === '') return '(vide)';
  if (v === true) return 'OUI';
  if (v === false) return 'NON';
  if (Array.isArray(v)) return `${v.length} ligne(s)`;
  if (typeof v === 'object') return JSON.stringify(v);
  return String(v);
}

/** Classeur « Inventaire CEE par SST » (SheetJS). Les cinq feuilles d'origine gardent leurs colonnes. */
export function classeurInventaireCee(XLSX, l) {
  const wb = XLSX.utils.book_new();
  const add = (nom, entetes, rows, largeur = 18) => {
    const ws = XLSX.utils.aoa_to_sheet([entetes, ...rows]);
    ws['!cols'] = entetes.map((h) => ({ wch: Math.max(10, Math.min(40, Math.max(largeur, Math.round(h.length * 0.8)))) }));
    if (rows.length) ws['!autofilter'] = { ref: XLSX.utils.encode_range({ s: { r: 0, c: 0 }, e: { r: rows.length, c: entetes.length - 1 } }) };
    XLSX.utils.book_append_sheet(wb, ws, nom);
  };
  add('Synthèse', CEE_FEUILLES.synthese, l.synthese, 14);
  add('Chaufferie', CEE_FEUILLES.chaufferie, l.chaufferie, 20);
  add('Bâtiments', CEE_FEUILLES.batiments, l.batiments, 18);
  add('Photos', CEE_FEUILLES.photos, l.photos, 30);
  add('Journal modifications', CEE_FEUILLES.journal, l.journal, 22);
  add('Réseaux', CEE_FEUILLES.reseaux, l.reseaux || [], 16);
  add('Sources', CEE_FEUILLES.sources, l.sources || [], 24);
  return wb;
}

/**
 * Rapport individuel d'une SST : sections au format du rapport E&S
 * ({ title, blocks }) et photos de cette SST seulement.
 */
export function rapportSst(entry, { photos = [] } = {}) {
  const v = entry?.values || {};
  const p = projectionSst(v);
  const sst = txt(entry?.target_label);
  const t = (headers, rows) => ({ type: 'table', headers, rows: rows.filter((r) => r.some((c) => !vide(c))) });
  const paire = (rows) => ({ type: 'table', headers: ['Donnée', 'Valeur'], rows: rows.filter(([, val]) => !vide(val)).map(([a, b]) => [a, String(b)]) });
  const metres = (x) => (x === '' ? '' : `${x} m`);
  const sections = [
    { title: 'Sous-station', blocks: [
      paire([['Sous-station', sst], ['Abonné', txt(v.abonne)], ['Commune', txt(v.ville)], ['Année de raccordement', txt(v.annee_raccordement)], ['Date de la visite', dateFr(txt(v.date_visite))], ['Usages', txt(v.usages)], ['Repère ou coordonnées', txt(v.coord_chaufferie)], ['État des installations', txt(v.etat_chaufferie)]]),
      ...(txt(v.commentaire) ? [{ type: 'paragraph', text: txt(v.commentaire) }] : []),
    ] },
    { title: 'Réseau primaire', blocks: [
      paire([['Couverture du relevé', txt(v.couverture_primaire)], ['Linéaire', metres(p.primaire.longueur)], ['DN', p.primaire.dn], ['Matériau', p.primaire.materiau], ['Mode de pose', p.primaire.pose], ['État', p.primaire.etat]]),
      t(['Tronçon', 'Longueur (m)', 'DN', 'Matériau', 'Pose', 'État', 'Source'], p.primaire.troncons.map((r) => [txt(r.repere), String(nombre(r.longueur)), String(nombre(r.dn)), txt(r.materiau), txt(r.pose), txt(r.etat), txt(r.source)])),
    ] },
    { title: 'Départs et réseau secondaire', blocks: [
      paire([['Plusieurs départs', p.plusieursDeparts], ['Plusieurs SST secondaires', p.plusieursSst], ['Couverture du relevé', txt(v.couverture_secondaire)], ['Linéaire', metres(p.secondaire.longueur)]]),
      t(['Départ', 'SST secondaire', 'Observation'], lignes(v.departs).map((d) => [txt(d.repere), txt(d.sst_secondaire) || 'Desserte directe', txt(d.observation)])),
      t(['Tronçon', 'Départ', 'Longueur (m)', 'DN', 'Matériau', 'Pose', 'État'], p.secondaire.troncons.map((r) => [txt(r.repere), txt(r.depart), String(nombre(r.longueur)), String(nombre(r.dn)), txt(r.materiau), txt(r.pose), txt(r.etat)])),
    ] },
    { title: 'Bâtiments desservis', blocks: [
      paire([['Couverture de la desserte', txt(v.couverture_desserte)], ['Logements desservis', p.logements], ['Logements sociaux', p.sociaux]]),
      t(['Bâtiment', 'Départs', 'Logements', 'Logements sociaux', 'Place pour une SST', 'Emplacement'], p.batiments.map((b) => [[txt(b.batiment), txt(b.id_rnb), txt(b.adresse)].filter(Boolean).join(' · '), b.departs.join(', '), String(nombre(b.logements)), txt(b.sociaux), txt(b.place), txt(b.coordonnees)])),
    ] },
    { title: 'Synthèse', blocks: [
      paire([['Schéma de desserte retenu', txt(v.schema)], ['Niveau de criticité', txt(v.criticite)], ['Nombre de fuites', txt(v.fuites_an)], ['Opportunités « Coup de pouce »', txt(v.coups_de_pouce)]]),
      ...[v.criticite_motif, v.coups_de_pouce_justification].filter((x) => txt(x)).map((x) => ({ type: 'paragraph', text: txt(x) })),
    ] },
  ].map((s) => ({ ...s, blocks: s.blocks.filter((b) => b.type !== 'table' || b.rows.length) })).filter((s) => s.blocks.length);
  const ph = photosFiche(entry, photos);
  const photosRapport = [
    ...ph.vue.map((x) => ({ ...x, legende: `Vue d’ensemble · ${sst}` })),
    ...ph.plan.map((x) => ({ ...x, legende: `Plan de desserte · ${sst}` })),
  ];
  return { titre: `Inventaire CEE · ${sst}`, sousTitre: [txt(v.abonne), txt(v.ville), dateFr(txt(v.date_visite))].filter(Boolean).join(' · '), source: sourceFiche(entry, photos), sections, photos: photosRapport };
}

/**
 * Journal : diff entre anciennes et nouvelles valeurs d'une fiche.
 * Seules les valeurs déjà remplies puis changées comptent (une première
 * saisie n'est pas une modification). Dans un tableau, chaque cellule
 * remplie puis changée d'une ligne est tracée avec le repère de la ligne
 * (ligne suivie par son identifiant). Les clés techniques (« __ ») et les
 * photos sont ignorées.
 */
export function changementsFiche(avant = {}, apres = {}, fields = []) {
  const types = new Map((fields || []).map((f) => [f.key, f]));
  const out = [];
  const keys = new Set([...Object.keys(avant || {}), ...Object.keys(apres || {})]);
  const estVide = (x) => x === null || x === undefined || x === '' || (Array.isArray(x) && !x.length);
  for (const key of keys) {
    if (key.startsWith('__') || key.endsWith('__note')) continue;
    const field = types.get(key);
    if (field && ['photo', 'signature', 'file', 'section', 'calc'].includes(field.type)) continue;
    const a = avant?.[key];
    const b = apres?.[key];
    if (field?.type === 'table' && Array.isArray(a)) {
      const cols = (field.columns || []).filter((c) => c.type !== 'photo');
      const suiteDe = new Map((Array.isArray(b) ? b : []).filter((r) => r && r.__id).map((r) => [r.__id, r]));
      for (const [i, row] of a.entries()) {
        if (!row || typeof row !== 'object') continue;
        const suite = row.__id ? suiteDe.get(row.__id) : (Array.isArray(b) ? b[i] : undefined);
        const repere = txt(row[cols[0]?.key]) || txt(row.__ligne) || `ligne ${i + 1}`;
        for (const c of cols) {
          const x = row[c.key];
          if (estVide(x)) continue;
          const y = suite ? suite[c.key] : undefined;
          if (JSON.stringify(x) === JSON.stringify(y ?? null)) continue;
          out.push({ key: `${key}.${row.__id || i}.${c.key}`, label: `${field.label} · ${repere} · ${c.label}`, avant: x, apres: estVide(y) ? null : y });
        }
      }
      continue;
    }
    if (estVide(a)) continue;
    if (JSON.stringify(a) === JSON.stringify(b ?? null)) continue;
    out.push({ key, label: field?.label || key, avant: a, apres: estVide(b) ? null : b });
  }
  return out;
}

/** Fiche exploitable : au moins une valeur saisie, hors valeurs seulement proposées. */
export function ficheExploitable(values = {}) {
  const proposes = new Set(Object.keys(values?.__source || {}));
  return Object.entries(values || {}).some(([k, x]) => {
    if (k.startsWith('__') || proposes.has(k) || vide(x)) return false;
    return Array.isArray(x) ? lignes(x).length > 0 || x.some((p) => typeof p === 'string' || p?.id) : true;
  });
}

/**
 * Données de l'inventaire pour une Mission : fiches CEE (trame d'exemple ou
 * copie qui en garde la source), une par SST — la dernière fiche
 * exploitable par date de visite —, photos de la Mission et journal.
 */
export async function queryInventaireCee(db, missionId) {
  const forms = await db.getAllAsync(
    `SELECT f.id FROM mission_form_links l JOIN mission_forms f ON f.id=l.form_id
      WHERE l.mission_id=? AND f.target_type IN ('site','location')
        AND (f.source=? OR (f.fields_json LIKE '%"photoRole":"vue_chaufferie"%' AND f.fields_json LIKE '%"key":"abonne"%'))`,
    [missionId, CEE_SST_SOURCE]
  );
  if (!forms.length) return { forms: 0, entries: [], photos: [], journal: [] };
  const ids = forms.map((f) => f.id);
  const rows = await db.getAllAsync(
    `SELECT id,target_type,target_id,target_label,values_json,created_at FROM mission_form_entries
      WHERE mission_id=? AND target_type IN ('site','location') AND form_id IN (${ids.map(() => '?').join(',')})`,
    [missionId, ...ids]
  );
  const fiches = rows.map((row) => {
    let values = {};
    try { values = JSON.parse(row.values_json || '{}') || {}; } catch {}
    return { ...row, values };
  }).filter((f) => ficheExploitable(f.values))
    .sort((a, b) => txt(b.values.date_visite).localeCompare(txt(a.values.date_visite)) || txt(b.created_at).localeCompare(txt(a.created_at)) || txt(b.id).localeCompare(txt(a.id)));
  const parCible = new Map();
  for (const f of fiches) {
    const cle = `${f.target_type}|${f.target_id}`;
    if (!parCible.has(cle)) parCible.set(cle, { id: f.id, target_type: f.target_type, target_id: f.target_id, target_label: f.target_label, values: f.values });
  }
  const entries = [...parCible.values()];
  const photos = await db.getAllAsync(
    'SELECT id,site_id,phase_role,file_uri,label FROM mission_photos WHERE mission_id=? ORDER BY COALESCE(taken_at,created_at)',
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
