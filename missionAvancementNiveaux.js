/**
 * Suivi de travaux d'un réseau de froid, du primaire aux terminaux.
 * Une fiche par visite ; chaque constat porte sur un ouvrage d'une des
 * quatre parties (primaire, sous-station, secondaire, terminaux). Module pur.
 *
 * Règles (spécification du 7 décembre 2026) :
 *   - le compte rendu d'une visite ne lit que les fiches de cette visite et
 *     des visites antérieures (aucune contamination future) ;
 *   - l'avancement d'un ouvrage est son dernier constat à la date de la
 *     visite exportée, avec « Non revu lors de cette visite » s'il vient
 *     d'avant ;
 *   - un pourcentage par partie seulement si toutes ses lignes ont une
 *     quantité prévue et une quantité posée ;
 *   - exécution et résultat d'un essai restent distincts ; « À faire » et
 *     « Sans objet » gardent un résultat vide ;
 *   - les réserves gardent leur statut connu à la date de la visite ;
 *   - les photos sont rangées sous leur ouvrage.
 * Les anciennes fiches (quatre niveaux agrégés) restent lisibles.
 */

export const FROID_SOURCE = 'exemple:froid_primaire_terminaux';

export const PARTIES_FROID = Object.freeze([
  { code: 'primaire', label: 'Primaire' },
  { code: 'sous_station', label: 'Sous-station' },
  { code: 'secondaire', label: 'Secondaire' },
  { code: 'terminaux', label: 'Terminaux' },
]);

/** Libellés des quatre niveaux des anciennes fiches (lignes agrégées). */
export const NIVEAUX_FROID = Object.freeze([
  'Primaire · branchement et comptage',
  'Sous-station froid · échangeur et régulation',
  'Distribution secondaire · réseaux et colonnes',
  'Terminaux · CTA, ventilo-convecteurs, poutres',
]);

const EXECUTION = ['Non démarré', 'En cours', 'Terminé'];
const PLANNING = ['Conforme', 'En retard', 'Bloqué', 'À confirmer'];
const TYPES_ESSAI = ['Épreuve en pression', 'Rinçage', 'Désembouage', 'Équilibrage', 'Mise en service'];
const EXEC_ESSAI = ['À faire', 'Réalisé', 'Sans objet'];
const RESULTAT = ['Conforme', 'Non conforme', 'À confirmer'];
const PARTIES = PARTIES_FROID.map((p) => p.label);

export const TRAME_FROID = Object.freeze({
  key: 'froid_primaire_terminaux',
  label: 'Suivi de travaux · réseau de froid, du primaire aux terminaux',
  description: 'Une fiche par visite : constats par ouvrage, essais, calorifuge et pare-vapeur, actions. Le compte rendu reprend le dernier avancement de chaque ouvrage et range les photos sous leur ouvrage.',
  target: 'free',
  fields: [
    { type: 'section', label: '1 · Visite' },
    { type: 'date', label: 'Date de la visite', key: 'date_visite', required: true, prefill: 'visit_date' },
    { type: 'text', label: 'Ouvrages ou zones visités', key: 'perimetre', jour: true },
    { type: 'longtext', label: 'Participants', key: 'participants', jour: true },
    { type: 'number', label: 'Effectif sur site', key: 'effectif', decimals: 0, min: 0, jour: true },

    { type: 'section', label: '2 · Constats par ouvrage' },
    { type: 'table', label: 'Constats d’ouvrage', key: 'constats', jour: true, help: 'Une ligne par ouvrage revu, dans l’ordre hydraulique : primaire, sous-station, secondaire, terminaux.', columns: [
      { key: 'partie', label: 'Partie du réseau', type: 'select', options: PARTIES },
      { key: 'ouvrage', label: 'Ouvrage (repère)', type: 'text' },
      { key: 'entreprise', label: 'Entreprise', type: 'text' },
      { key: 'travaux', label: 'Travaux constatés', type: 'text' },
      { key: 'avancement', label: 'Avancement', type: 'percent' },
      { key: 'etat_execution', label: 'État d’exécution', type: 'select', options: EXECUTION },
      { key: 'etat_planning', label: 'Situation planning', type: 'select', options: PLANNING },
      { key: 'cause_planning', label: 'Cause du retard ou du blocage', type: 'text' },
      { key: 'qte_prevue', label: 'Quantité prévue', type: 'number' },
      { key: 'qte_posee', label: 'Quantité posée', type: 'number' },
      { key: 'qte_mes', label: 'Quantité mise en service', type: 'number' },
      { key: 'photos', label: 'Photos', type: 'photo' },
    ] },

    { type: 'section', label: '3 · Essais et mise en service' },
    { type: 'table', label: 'Essais', key: 'essais', jour: true, rowsToReserves: true, columns: [
      { key: 'ouvrage', label: 'Ouvrage (repère)', type: 'text' },
      { key: 'type', label: 'Essai', type: 'select', options: TYPES_ESSAI },
      { key: 'date', label: 'Date', type: 'date' },
      { key: 'execution', label: 'Exécution', type: 'select', options: EXEC_ESSAI },
      { key: 'resultat', label: 'Résultat', type: 'select', options: RESULTAT, help: 'Seulement pour un essai réalisé.' },
      { key: 'mesure', label: 'Mesure et référence attendue', type: 'text' },
      { key: 'pv', label: 'Référence du PV', type: 'text' },
      { key: 'photos', label: 'Photos', type: 'photo' },
    ] },

    { type: 'section', label: '4 · Calorifuge et pare-vapeur' },
    { type: 'table', label: 'Qualité d’exécution', key: 'qualite', jour: true, rowsToReserves: true, columns: [
      { key: 'ouvrage', label: 'Ouvrage (repère)', type: 'text' },
      { key: 'type', label: 'Contrôle', type: 'select', options: ['Calorifuge', 'Pare-vapeur'] },
      { key: 'verdict', label: 'Avis', type: 'select', options: RESULTAT },
      { key: 'constat', label: 'Constat', type: 'text' },
      { key: 'photos', label: 'Photos', type: 'photo' },
    ] },

    { type: 'section', label: '5 · Réserves et actions' },
    { type: 'table', label: 'Actions', key: 'actions', jour: true, rowsToPoints: true, columns: [
      { key: 'intitule', label: 'Intitulé', type: 'text' },
      { key: 'ouvrage', label: 'Ouvrage', type: 'text' },
      { key: 'responsable', label: 'Responsable', type: 'text' },
      { key: 'echeance', label: 'Échéance', type: 'date' },
      { key: 'statut', label: 'Statut', type: 'select', options: ['Ouverte', 'En cours', 'En attente', 'Levée'] },
    ] },

    { type: 'section', label: '6 · Synthèse de visite' },
    { type: 'verdict', label: 'Propreté et sécurité du chantier', key: 'securite', reserveOnNok: true, jour: true },
    { type: 'longtext', label: 'Points abordés', key: 'points', jour: true },
    { type: 'longtext', label: 'Décisions', key: 'decisions', jour: true },
    { type: 'longtext', label: 'Documents attendus', key: 'documents' },
    { type: 'date', label: 'Prochaine visite', key: 'prochaine' },
  ],
});

const txt = (v) => (v === null || v === undefined ? '' : String(v).trim());
const vide = (v) => v === null || v === undefined || txt(v) === '' || (Array.isArray(v) && !v.length);
const num = (v) => {
  if (vide(v)) return null;
  const n = Number(String(v).replace(/\s/g, '').replace(',', '.').replace('%', ''));
  return Number.isFinite(n) ? n : null;
};
const norm = (v) => txt(v).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ');
const dateFr = (iso) => (/^\d{4}-\d{2}-\d{2}/.test(txt(iso)) ? txt(iso).slice(0, 10).split('-').reverse().join('/') : txt(iso));
const pct = (n) => (n === null || n === undefined ? '' : `${String(Math.round(n * 10) / 10).replace('.', ',')} %`);
const idsPhotos = (v) => (Array.isArray(v) ? v.map((p) => (typeof p === 'string' ? p : p?.id)).filter(Boolean) : []);
const rempli = (r) => r && typeof r === 'object' && Object.entries(r).some(([k, x]) => !k.startsWith('__') && !vide(x));

function parse(json, fallback) {
  if (json && typeof json === 'object') return json;
  try { return JSON.parse(json || '') ?? fallback; } catch { return fallback; }
}

function rangee(rows, niveau, index) {
  const list = Array.isArray(rows) ? rows : [];
  if (list.some((r) => r && r.__ligne)) return list.find((r) => r && r.__ligne === niveau) || null;
  return list[index] || null;
}

const partieCode = (v) => {
  const n = norm(v);
  const p = PARTIES_FROID.find((x) => norm(x.label) === n || x.code === n);
  return p ? p.code : '';
};
const partieLabel = (code) => PARTIES_FROID.find((p) => p.code === code)?.label || '';

/**
 * Fiche de suivi : date et heure de la visite (et non de l'édition), id.
 * entry : { id, visit_id, values|values_json, visit_date?, visit_time?, created_at }
 */
export function ficheFroid(entry = {}) {
  const values = parse(entry.values ?? entry.values_json, {}) || {};
  const date = txt(values.date_visite || entry.visit_date || entry.completed_at || entry.created_at).slice(0, 10);
  const heure = txt(entry.visit_time || entry.visit_started_at || '');
  return { id: entry.id || '', visitId: entry.visit_id || null, date, heure, created: txt(entry.created_at), completed: txt(entry.completed_at), values, reserves: values.__reserves || {} };
}
const cleFiche = (f) => `${f.date}|${f.heure}|${f.created}|${f.id}`;

// Ancien état unique : « En retard » ou « Bloqué » renseignent le planning
// et laissent l'exécution à confirmer.
function etatAncien(etat) {
  const e = txt(etat);
  if (['En retard', 'Bloqué'].includes(e)) return { etat_execution: '', etat_planning: e };
  return { etat_execution: EXECUTION.includes(e) ? e : '', etat_planning: '' };
}

/** Constats d'une fiche : lignes d'ouvrage, ou quatre lignes agrégées d'une ancienne fiche. */
export function constatsFiche(f) {
  const out = [];
  const v = f.values || {};
  (Array.isArray(v.constats) ? v.constats : []).forEach((r, i) => {
    if (!rempli(r)) return;
    const partie = partieCode(r.partie);
    out.push({
      id: r.__id || `${f.id}#c${i}`, ficheId: f.id, visitId: f.visitId, date: f.date, heure: f.heure, created: f.created,
      partie, ouvrage: txt(r.ouvrage) || (partie ? `Ensemble ${partieLabel(partie).toLowerCase()}` : 'Ouvrage'),
      entreprise: txt(r.entreprise), travaux: txt(r.travaux), avancement: num(r.avancement),
      etat_execution: txt(r.etat_execution), etat_planning: txt(r.etat_planning), cause_planning: txt(r.cause_planning),
      qte_prevue: num(r.qte_prevue), qte_posee: num(r.qte_posee), qte_mes: num(r.qte_mes), photos: idsPhotos(r.photos), ancien: false,
    });
  });
  NIVEAUX_FROID.forEach((niveau, i) => {
    const r = rangee(v.avancement_niveaux, niveau, i);
    if (!r || (num(r.avancement) === null && !txt(r.etat) && !txt(r.observation))) return;
    out.push({
      id: r.__id || `${f.id}#n${i}`, ficheId: f.id, visitId: f.visitId, date: f.date, heure: f.heure, created: f.created,
      partie: PARTIES_FROID[i].code, ouvrage: `Ensemble ${PARTIES_FROID[i].label.toLowerCase()}`, entreprise: txt(r.entreprise), travaux: txt(r.observation),
      avancement: num(r.avancement), ...etatAncien(r.etat), cause_planning: '', qte_prevue: null, qte_posee: null, qte_mes: null, photos: [], ancien: true,
    });
  });
  return out;
}

// Ancien essai : « Fait » = réalisé, résultat à confirmer ; « Non conforme » reste un résultat.
function essaiAncien(valeur) {
  const v = txt(valeur);
  if (v === 'Fait') return { execution: 'Réalisé', resultat: 'À confirmer' };
  if (v === 'Non conforme') return { execution: 'Réalisé', resultat: 'Non conforme' };
  if (v === 'À faire' || v === 'Sans objet') return { execution: v, resultat: '' };
  return null;
}

/** Essais d'une fiche (lignes, ou anciennes colonnes par niveau). */
export function essaisFiche(f) {
  const v = f.values || {};
  const out = [];
  (Array.isArray(v.essais) ? v.essais : []).forEach((r, i) => {
    if (!rempli(r)) return;
    const execution = txt(r.execution);
    out.push({
      id: r.__id || `${f.id}#e${i}`, ficheId: f.id, ouvrage: txt(r.ouvrage), type: txt(r.type), date: txt(r.date) || f.date,
      execution, resultat: execution === 'Réalisé' ? txt(r.resultat) : '', mesure: txt(r.mesure), pv: txt(r.pv), photos: idsPhotos(r.photos),
    });
  });
  NIVEAUX_FROID.forEach((niveau, i) => {
    const r = rangee(v.essais_niveaux, niveau, i);
    if (!r) return;
    for (const [k, type] of [['pression', 'Épreuve en pression'], ['rincage', 'Rinçage et désembouage'], ['equilibrage', 'Équilibrage'], ['mes', 'Mise en service']]) {
      const e = essaiAncien(r[k]);
      if (e) out.push({ id: `${f.id}#n${i}${k}`, ficheId: f.id, ouvrage: `Ensemble ${PARTIES_FROID[i].label.toLowerCase()}`, type, date: f.date, ...e, mesure: '', pv: '', photos: [] });
    }
  });
  return out;
}

/** Calorifuge et pare-vapeur : lignes, ou ancien avis unique. */
export function qualiteFiche(f) {
  const v = f.values || {};
  const out = (Array.isArray(v.qualite) ? v.qualite : []).filter(rempli).map((r, i) => ({
    id: r.__id || `${f.id}#q${i}`, ficheId: f.id, ouvrage: txt(r.ouvrage), type: txt(r.type), verdict: txt(r.verdict), constat: txt(r.constat), photos: idsPhotos(r.photos),
  }));
  const ancien = txt(v.calorifuge);
  if (ancien) out.push({ id: `${f.id}#qcal`, ficheId: f.id, ouvrage: 'Ensemble du réseau', type: 'Calorifuge et pare-vapeur', verdict: { ok: 'Conforme', nok: 'Non conforme', na: 'Sans objet' }[ancien] || ancien, constat: txt(v.calorifuge__note), photos: [] });
  return out;
}

/** Statut d'un point connu à une date (historique), ou null s'il n'existait pas encore. */
export function statutALaDate(point, historique = [], borne = '') {
  const iso = (d) => txt(d).replace(' ', 'T');
  const lignes = (historique || []).filter((h) => h.point_id === point.id).sort((a, b) => iso(a.created_at).localeCompare(iso(b.created_at)));
  if (!borne) return lignes.length ? lignes[lignes.length - 1].status_after : point.status;
  const avant = lignes.filter((h) => iso(h.created_at) <= borne);
  if (!lignes.length) return iso(point.created_at) <= borne ? point.status : null;
  return avant.length ? avant[avant.length - 1].status_after : null;
}

const STATUTS = { open: 'Ouverte', in_progress: 'En cours', waiting: 'En attente', closed: 'Levée' };

/**
 * Projection d'une visite.
 *   entries    : fiches de la trame (avec visit_id, visit_date, visit_time)
 *   visitId    : visite exportée (dernière fiche si null)
 *   points     : points de la Mission ({ id, label, status, due_date, description, source_id, created_at })
 *   historique : mission_point_history
 *   photos     : photos connues ({ id, file_uri, label, taken_at })
 */
export function projectionFroid({ entries = [], visitId = null, points = [], historique = [], photos = [], aJour = false } = {}) {
  const fiches = (entries || []).map(ficheFroid).sort((a, b) => cleFiche(a).localeCompare(cleFiche(b)));
  const courantes = visitId ? fiches.filter((f) => f.visitId === visitId) : fiches;
  const courante = courantes[courantes.length - 1] || null;
  if (!courante) return null;
  const borneCle = cleFiche(courante);
  const eligibles = fiches.filter((f) => cleFiche(f) <= borneCle);
  const aVerifier = [];

  // Avancement : dernier constat de chaque ouvrage jusqu'à cette visite.
  const dernier = new Map();
  for (const f of eligibles) {
    for (const c of constatsFiche(f)) dernier.set(`${c.partie}|${norm(c.ouvrage)}`, c);
  }
  const parties = PARTIES_FROID.map((p) => {
    const lignes = [...dernier.values()].filter((c) => c.partie === p.code).map((c) => ({
      ...c, revu: c.ficheId === courante.id, mention: c.ficheId === courante.id ? '' : 'Non revu lors de cette visite',
      progression: c.qte_prevue > 0 && c.qte_posee !== null ? Math.round((1000 * c.qte_posee) / c.qte_prevue) / 10 : null,
    }));
    const base = lignes.length && lignes.every((l) => l.qte_prevue > 0 && l.qte_posee !== null);
    const pourcentage = base ? Math.round((1000 * lignes.reduce((s, l) => s + l.qte_posee, 0)) / lignes.reduce((s, l) => s + l.qte_prevue, 0)) / 10 : null;
    return { ...p, lignes, pourcentage };
  });
  const sansPartie = [...dernier.values()].filter((c) => !c.partie);
  for (const c of sansPartie) aVerifier.push(`Constat « ${c.ouvrage} » sans partie du réseau.`);

  const constats = constatsFiche(courante);
  const essais = essaisFiche(courante);
  const qualite = qualiteFiche(courante);
  for (const c of constats) {
    if (['En retard', 'Bloqué'].includes(c.etat_planning) && !c.cause_planning && !c.ancien) aVerifier.push(`${c.ouvrage} : cause du ${c.etat_planning === 'Bloqué' ? 'blocage' : 'retard'} à préciser.`);
  }
  for (const e of essais) if (e.execution === 'Réalisé' && !e.resultat) aVerifier.push(`${e.ouvrage} · ${e.type} : résultat à préciser.`);

  // Réserves et actions : statut connu à la date de la visite.
  // Borne : fin du jour de la visite, ou clôture de sa fiche si plus tardive.
  // Rapport de Mission « à jour » : statut actuel.
  const finJour = `${courante.date}T23:59:59`;
  const cloture = courante.completed.replace(' ', 'T');
  const borne = aJour ? '' : (cloture > finJour ? cloture : finJour);
  const idsFiches = new Set(eligibles.map((f) => f.id));
  const lignesActions = new Map();
  for (const f of eligibles) {
    for (const r of Array.isArray(f.values.actions) ? f.values.actions : []) if (r?.__id) lignesActions.set(`${f.id}|actions:${r.__id}`, r);
  }
  const pointsVisite = (points || [])
    .filter((p) => idsFiches.has(String(p.source_id || '').split('|')[0]))
    .sort((a, b) => txt(a.created_at).localeCompare(txt(b.created_at)) || txt(a.id).localeCompare(txt(b.id)))
    .map((p, i) => {
      const statut = statutALaDate(p, historique, borne);
      if (statut === null) return null;
      const r = lignesActions.get(p.source_id) || {};
      const desc = txt(p.description);
      return {
        id: p.id, repere: `A${i + 1}`, ouvrage: txt(r.ouvrage) || (/Ouvrage : (.+)/.exec(desc)?.[1] || '') || txt(p.label).split(' · ')[0],
        intitule: txt(r.intitule) || txt(p.label), statut: STATUTS[statut] || statut, responsable: txt(r.responsable) || (/Responsable : (.+)/.exec(desc)?.[1] || ''),
        echeance: dateFr(p.due_date || r.echeance), type: p.type || '',
      };
    }).filter(Boolean);
  const dejaPoints = new Set(Object.values(courante.reserves || {}));
  const brouillons = (Array.isArray(courante.values.actions) ? courante.values.actions : [])
    .filter((r) => txt(r?.intitule) && !(r.__id && dejaPoints.has(courante.reserves[`actions:${r.__id}`])))
    .map((r) => ({ id: r.__id || '', repere: '', ouvrage: txt(r.ouvrage), intitule: txt(r.intitule), statut: txt(r.statut) || 'Ouverte', responsable: txt(r.responsable), echeance: dateFr(r.echeance), type: 'action' }));

  // Photos du jour, rangées sous leur ouvrage.
  const connues = new Map((photos || []).map((p) => [p.id, p]));
  const photosJour = [];
  const ajouter = (ids, ouvrage, partie, legende, essaiId = null) => {
    for (const id of ids) {
      if (photosJour.some((p) => p.media_id === id)) continue;
      const p = connues.get(id);
      if (!p && connues.size) aVerifier.push(`Photo introuvable pour ${ouvrage}.`);
      photosJour.push({ media_id: id, ouvrage, partie, essai_id: essaiId, legende, date: dateFr(txt(p?.taken_at || courante.date)) });
    }
  };
  for (const c of constats) ajouter(c.photos, c.ouvrage, c.partie, `${c.ouvrage} · ${c.travaux || 'constat'}`);
  const partieOuvrage = (o) => constats.find((c) => norm(c.ouvrage) === norm(o))?.partie || [...dernier.values()].find((c) => norm(c.ouvrage) === norm(o))?.partie || '';
  for (const e of essais) ajouter(e.photos, e.ouvrage, partieOuvrage(e.ouvrage), `${e.ouvrage} · ${e.type}${e.resultat ? ` · ${e.resultat.toLowerCase()}` : ''}`, e.id);
  for (const q of qualite) ajouter(q.photos, q.ouvrage, partieOuvrage(q.ouvrage), `${q.ouvrage} · ${q.type}${q.verdict ? ` · ${q.verdict.toLowerCase()}` : ''}`);

  const v = courante.values;
  return {
    fiche: courante, date: courante.date, parties, constats, essais, qualite,
    points: [...pointsVisite, ...brouillons], photos: photosJour, aVerifier,
    synthese: {
      perimetre: txt(v.perimetre), participants: txt(v.participants), effectif: num(v.effectif),
      securite: { ok: 'Conforme', nok: 'Non conforme', na: 'Sans objet' }[txt(v.securite)] || txt(v.securite),
      points_abordes: txt(v.points), decisions: txt(v.decisions), documents: txt(v.documents), prochaine: dateFr(v.prochaine),
    },
    partieOuvrage,
  };
}

/** Section du rapport E&S : quatre parties dans l'ordre du parcours, photos sous leur ouvrage. */
export function sectionFroid(p) {
  if (!p) return null;
  const s = p.synthese;
  const blocks = [];
  const tete = [['Date de la visite', dateFr(p.date)], ['Ouvrages ou zones visités', s.perimetre], ['Participants', s.participants], ['Effectif sur site', s.effectif === null ? '' : String(s.effectif)]];
  if (tete.some(([, x]) => x)) blocks.push({ type: 'table', headers: ['Visite', ''], rows: tete.filter(([, x]) => x) });
  for (const partie of p.parties) {
    blocks.push({ type: 'heading', text: `${partie.label}${partie.pourcentage !== null ? ` · ${pct(partie.pourcentage)}` : ''}` });
    if (!partie.lignes.length) { blocks.push({ type: 'paragraph', text: 'Aucun ouvrage relevé à cette date.' }); continue; }
    blocks.push({ type: 'table', headers: ['Ouvrage', 'Entreprise', 'Avancement', 'Exécution', 'Planning', 'Constat du'],
      rows: partie.lignes.map((l) => [l.ouvrage, l.entreprise, l.avancement !== null ? pct(l.avancement) : l.progression !== null ? `${pct(l.progression)} (quantités)` : '', l.etat_execution || (l.ancien ? 'À confirmer' : ''), [l.etat_planning, l.cause_planning].filter(Boolean).join(' : '), `${dateFr(l.date)}${l.revu ? '' : ' · non revu lors de cette visite'}`]) });
    const duJour = p.constats.filter((c) => c.partie === partie.code && (c.travaux || c.qte_posee !== null));
    if (duJour.length) {
      blocks.push({ type: 'table', headers: ['Ouvrage', 'Travaux constatés', 'Prévu', 'Posé', 'Mis en service'],
        rows: duJour.map((c) => [c.ouvrage, c.travaux, c.qte_prevue ?? '', c.qte_posee ?? '', c.qte_mes ?? ''].map(String)) });
    }
    const essais = p.essais.filter((e) => p.partieOuvrage(e.ouvrage) === partie.code);
    if (essais.length) {
      blocks.push({ type: 'table', headers: ['Ouvrage', 'Essai', 'Date', 'Exécution', 'Résultat', 'Mesure', 'PV'],
        rows: essais.map((e) => [e.ouvrage, e.type, dateFr(e.date), e.execution, e.resultat, e.mesure, e.pv]) });
    }
    const qualite = p.qualite.filter((q) => p.partieOuvrage(q.ouvrage) === partie.code);
    if (qualite.length) blocks.push({ type: 'table', headers: ['Ouvrage', 'Contrôle', 'Avis', 'Constat'], rows: qualite.map((q) => [q.ouvrage, q.type, q.verdict, q.constat]) });
    const refs = p.photos.filter((x) => x.partie === partie.code).map((x) => x.media_id);
    if (refs.length) blocks.push({ type: 'photos', refs });
  }
  const autresEssais = p.essais.filter((e) => !p.partieOuvrage(e.ouvrage));
  const autresQualite = p.qualite.filter((q) => !p.partieOuvrage(q.ouvrage));
  if (autresEssais.length || autresQualite.length) {
    blocks.push({ type: 'heading', text: 'Ensemble du réseau' });
    if (autresEssais.length) blocks.push({ type: 'table', headers: ['Ouvrage', 'Essai', 'Date', 'Exécution', 'Résultat', 'Mesure', 'PV'], rows: autresEssais.map((e) => [e.ouvrage, e.type, dateFr(e.date), e.execution, e.resultat, e.mesure, e.pv]) });
    if (autresQualite.length) blocks.push({ type: 'table', headers: ['Ouvrage', 'Contrôle', 'Avis', 'Constat'], rows: autresQualite.map((q) => [q.ouvrage, q.type, q.verdict, q.constat]) });
    const refs = p.photos.filter((x) => !x.partie).map((x) => x.media_id);
    if (refs.length) blocks.push({ type: 'photos', refs });
  }
  if (p.points.length) {
    blocks.push({ type: 'heading', text: 'Réserves et actions' });
    blocks.push({ type: 'table', headers: ['Repère', 'Ouvrage', 'Intitulé', 'Statut', 'Responsable', 'Échéance'], rows: p.points.map((x) => [x.repere, x.ouvrage, x.intitule, x.statut, x.responsable, x.echeance]) });
  }
  const fin = [['Propreté et sécurité', s.securite], ['Points abordés', s.points_abordes], ['Décisions', s.decisions], ['Documents attendus', s.documents], ['Prochaine visite', s.prochaine]].filter(([, x]) => x);
  if (fin.length) { blocks.push({ type: 'heading', text: 'Synthèse de visite' }); blocks.push({ type: 'table', headers: ['Sujet', ''], rows: fin }); }
  return { key: 'froid_suivi', title: `Réseau de froid · visite du ${dateFr(p.date)}`, content: blocks };
}

/** Clés du modèle Word (boucles froid_*), valeurs déjà formatées. */
export function contexteFroidModele(p) {
  if (!p) return {};
  const s = p.synthese;
  return {
    froid_date: dateFr(p.date),
    froid_avancement: p.parties.flatMap((partie) => partie.lignes.map((l) => ({
      partie: partie.label, ouvrage: l.ouvrage, entreprise: l.entreprise,
      avancement: l.avancement !== null ? pct(l.avancement) : l.progression !== null ? pct(l.progression) : '',
      quantites: [l.qte_posee, l.qte_prevue].every((x) => x !== null) ? `${l.qte_posee} / ${l.qte_prevue}` : '',
      etat_execution: l.etat_execution || (l.ancien ? 'À confirmer' : ''), etat_planning: l.etat_planning, date_constat: dateFr(l.date), mention_revue: l.mention,
    }))),
    froid_parties: p.parties.map((x) => ({ partie: x.label, pourcentage: x.pourcentage !== null ? pct(x.pourcentage) : '', ouvrages: String(x.lignes.length) })),
    froid_constats: p.constats.map((c) => ({ partie: partieLabel(c.partie), ouvrage: c.ouvrage, travaux: c.travaux, qualite: p.qualite.filter((q) => norm(q.ouvrage) === norm(c.ouvrage)).map((q) => `${q.type} : ${q.verdict}${q.constat ? ` (${q.constat})` : ''}`).join(' · ') })),
    froid_essais: p.essais.map((e) => ({ ouvrage: e.ouvrage, type: e.type, date: dateFr(e.date), execution: e.execution, resultat: e.resultat, mesures: e.mesure, reference_pv: e.pv })),
    froid_points: p.points.map((x) => ({ repere: x.repere, ouvrage: x.ouvrage, intitule: x.intitule, statut: x.statut, responsable: x.responsable, echeance: x.echeance })),
    froid_photos: p.photos.map((x) => ({ media_id: x.media_id, ouvrage: x.ouvrage, essai_id: x.essai_id || '', legende: x.legende, date: x.date })),
    froid_perimetre: s.perimetre, froid_participants: s.participants, froid_effectif: s.effectif === null ? '' : String(s.effectif),
    froid_securite: s.securite, froid_points_abordes: s.points_abordes, froid_decisions: s.decisions, froid_documents: s.documents, froid_prochaine_visite: s.prochaine,
  };
}

// --- Vue historique des anciennes fiches (synthèse par niveau) --------------

const dateFiche = (e, values) => txt(values.date_visite) || txt(e.completed_at || e.updated_at || e.created_at).slice(0, 10);

/**
 * Dernier relevé par niveau (anciennes fiches à quatre lignes agrégées).
 * Retourne [{ niveau, avancement (0..100 | null), etat, entreprise, essais, date }].
 */
export function avancementParNiveau(entries = []) {
  const fiches = (entries || [])
    .map((e) => ({ e, values: parse(e.values ?? e.values_json, {}) || {} }))
    .sort((a, b) => dateFiche(b.e, b.values).localeCompare(dateFiche(a.e, a.values)));
  return NIVEAUX_FROID.map((niveau, index) => {
    const out = { niveau, avancement: null, etat: '', entreprise: '', essais: '', date: '' };
    for (const { e, values } of fiches) {
      const r = rangee(values.avancement_niveaux, niveau, index);
      if (!r) continue;
      const n = r.avancement === '' || r.avancement === null || r.avancement === undefined ? null : Number(r.avancement);
      if (n === null && !txt(r.etat)) continue;
      out.avancement = Number.isFinite(n) ? Math.max(0, Math.min(100, n)) : null;
      out.etat = txt(r.etat);
      out.entreprise = txt(r.entreprise);
      out.date = dateFiche(e, values);
      break;
    }
    for (const { values } of fiches) {
      const r = rangee(values.essais_niveaux, niveau, index);
      if (!r) continue;
      const faits = [['pression', 'pression'], ['rincage', 'rinçage'], ['equilibrage', 'équilibrage'], ['mes', 'mise en service']]
        .filter(([k]) => txt(r[k])).map(([k, l]) => `${l} : ${txt(r[k]).toLowerCase()}`);
      if (!faits.length) continue;
      out.essais = faits.join(' · ');
      break;
    }
    return out;
  });
}

/** Moyenne simple des niveaux renseignés (vue historique seulement). */
export function avancementGlobal(niveaux = []) {
  const vals = (niveaux || []).map((n) => n.avancement).filter((v) => Number.isFinite(v));
  return vals.length ? Math.round(vals.reduce((a, b) => a + b, 0) / vals.length) : null;
}

/**
 * Section de rapport de la Mission : compte rendu de la dernière visite
 * (projection ci-dessus), ou null si aucune fiche n'est renseignée.
 */
export function sectionAvancementNiveaux(entries = [], options = {}) {
  const p = projectionFroid({ entries, ...options });
  if (!p) return null;
  const rien = !p.parties.some((x) => x.lignes.length) && !p.essais.length && !p.qualite.length && !p.points.length;
  return rien ? null : sectionFroid(p);
}

/**
 * Données de suivi froid d'une Mission : fiches de la trame (avec la date et
 * l'heure de leur visite), points, historique des points et photos.
 */
export async function queryFroid(db, missionId) {
  const entries = await db.getAllAsync(
    `SELECT e.id,e.visit_id,e.values_json,e.created_at,e.completed_at,v.visit_date,COALESCE(v.started_at,v.created_at) AS visit_time
       FROM mission_form_entries e JOIN mission_forms f ON f.id=e.form_id LEFT JOIN mission_visits v ON v.id=e.visit_id
      WHERE e.mission_id=? AND f.source=?`,
    [missionId, FROID_SOURCE]
  ).catch(() => []);
  if (!entries.length) return { entries: [], points: [], historique: [], photos: [] };
  const [points, historique, photos] = await Promise.all([
    db.getAllAsync('SELECT id,type,label,description,status,due_date,source_id,created_at FROM mission_points WHERE mission_id=?', [missionId]),
    db.getAllAsync('SELECT h.point_id,h.status_after,h.created_at FROM mission_point_history h JOIN mission_points p ON p.id=h.point_id WHERE p.mission_id=?', [missionId]),
    db.getAllAsync("SELECT id,file_uri,preview_uri,label,taken_at,created_at FROM mission_photos WHERE mission_id=? AND COALESCE(visibility,'')<>'excluded'", [missionId]),
  ]);
  return { entries, points, historique, photos };
}
