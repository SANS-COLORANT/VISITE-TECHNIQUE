/**
 * Suivi de travaux d'un réseau de froid, du primaire jusqu'aux terminaux.
 * Une fiche par visite ; l'avancement de chaque niveau est le dernier relevé
 * (la visite la plus récente où il a été renseigné). Module pur.
 */

export const FROID_SOURCE = 'exemple:froid_primaire_terminaux';

export const NIVEAUX_FROID = Object.freeze([
  'Primaire · branchement et comptage',
  'Sous-station froid · échangeur et régulation',
  'Distribution secondaire · réseaux et colonnes',
  'Terminaux · CTA, ventilo-convecteurs, poutres',
]);

const ETATS = ['Non démarré', 'En cours', 'En retard', 'Bloqué', 'Terminé'];
const ESSAI = ['À faire', 'Fait', 'Non conforme', 'Sans objet'];

export const TRAME_FROID = Object.freeze({
  key: 'froid_primaire_terminaux',
  label: 'Suivi de travaux · réseau de froid, du primaire aux terminaux',
  description: 'Une fiche par visite : avancement et essais par niveau, du branchement primaire aux terminaux. Le rapport reprend le dernier avancement de chaque niveau.',
  target: 'free',
  fields: [
    { type: 'date', label: 'Date de la visite', key: 'date_visite', required: true },
    { type: 'number', label: 'Effectif sur site', key: 'effectif', decimals: 0, min: 0 },
    { type: 'section', label: 'Avancement par niveau' },
    {
      type: 'table', label: 'Avancement du primaire aux terminaux', key: 'avancement_niveaux', rowLabels: [...NIVEAUX_FROID],
      columns: [
        { key: 'niveau', label: 'Niveau', type: 'text' },
        { key: 'entreprise', label: 'Entreprise', type: 'text' },
        { key: 'avancement', label: 'Avancement', type: 'percent' },
        { key: 'etat', label: 'État', type: 'select', options: ETATS },
        { key: 'observation', label: 'Observation', type: 'text' },
      ],
    },
    { type: 'section', label: 'Essais et mise en service' },
    {
      type: 'table', label: 'Essais par niveau', key: 'essais_niveaux', rowLabels: [...NIVEAUX_FROID],
      columns: [
        { key: 'niveau', label: 'Niveau', type: 'text' },
        { key: 'pression', label: 'Épreuve en pression', type: 'select', options: ESSAI },
        { key: 'rincage', label: 'Rinçage et désembouage', type: 'select', options: ESSAI },
        { key: 'equilibrage', label: 'Équilibrage', type: 'select', options: ESSAI },
        { key: 'mes', label: 'Mise en service', type: 'select', options: ESSAI },
      ],
    },
    { type: 'verdict', label: 'Calorifuge et pare-vapeur (anti-condensation)', key: 'calorifuge', reserveOnNok: true },
    { type: 'verdict', label: 'Propreté et sécurité du chantier', key: 'securite', reserveOnNok: true },
    { type: 'longtext', label: 'Points abordés', key: 'points' },
    { type: 'date', label: 'Prochaine visite', key: 'prochaine' },
    { type: 'photo', label: 'Photos' },
  ],
});

const txt = (v) => (v === null || v === undefined ? '' : String(v).trim());

function parse(json, fallback) {
  if (json && typeof json === 'object') return json;
  try { return JSON.parse(json || '') ?? fallback; } catch { return fallback; }
}

function rangee(rows, niveau, index) {
  const list = Array.isArray(rows) ? rows : [];
  if (list.some((r) => r && r.__ligne)) return list.find((r) => r && r.__ligne === niveau) || null;
  return list[index] || null;
}

const dateFr = (iso) => (/^\d{4}-\d{2}-\d{2}$/.test(iso) ? iso.split('-').reverse().join('/') : iso);

const dateFiche = (e, values) => txt(values.date_visite) || txt(e.completed_at || e.updated_at || e.created_at).slice(0, 10);

/**
 * Dernier relevé par niveau.
 * entries : fiches de la trame ({ values_json | values, created_at, updated_at, completed_at }).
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
      const pct = r.avancement === '' || r.avancement === null || r.avancement === undefined ? null : Number(r.avancement);
      if (pct === null && !txt(r.etat)) continue;
      out.avancement = Number.isFinite(pct) ? Math.max(0, Math.min(100, pct)) : null;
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

/** Avancement d'ensemble : moyenne simple des niveaux renseignés (null si aucun). */
export function avancementGlobal(niveaux = []) {
  const vals = (niveaux || []).map((n) => n.avancement).filter((v) => Number.isFinite(v));
  return vals.length ? Math.round(vals.reduce((a, b) => a + b, 0) / vals.length) : null;
}

/** Section de rapport (blocs) ou null si rien n'est renseigné. */
export function sectionAvancementNiveaux(entries = []) {
  const niveaux = avancementParNiveau(entries);
  if (!niveaux.some((n) => n.avancement !== null || n.etat || n.essais)) return null;
  const global = avancementGlobal(niveaux);
  return {
    key: 'avancement_niveaux',
    title: 'Avancement du primaire aux terminaux',
    content: [
      ...(global !== null ? [{ type: 'paragraph', text: `Avancement d’ensemble : ${global} % (moyenne des niveaux renseignés, dernier relevé de chacun).` }] : []),
      {
        type: 'table',
        headers: ['Niveau', 'Avancement', 'État', 'Entreprise', 'Essais', 'Relevé du'],
        rows: niveaux.map((n) => [n.niveau, n.avancement === null ? '' : `${n.avancement} %`, n.etat, n.entreprise, n.essais, dateFr(n.date)]),
      },
    ],
  };
}
