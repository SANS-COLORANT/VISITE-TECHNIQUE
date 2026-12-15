/**
 * Contrat explicite de la trame Symfony MINI-CHAUFFERIE.
 *
 * Les identifiants numériques viennent toujours du catalogue figé de la visite.
 * Seul le chemin catégorie / rubrique / critère autorise une correspondance :
 * « Type », « Emplacement » ou « Contrôle (1/an) » ne sont jamais des identités.
 * Ce module pur ne lit ni la base ni le réseau et n'invente aucun avis.
 *
 * Les anciennes visites restent icpe_v1. Leurs données compatibles gardent
 * leurs clés de stockage ; les critères propres à MINI ont un espace distinct,
 * également utilisé par le panneau complémentaire de saisie et par l'import.
 */
import { canonicalSectionCode, candidateSectionCodes } from './intranetStorageAliases.js';
import { compteursDepuisCellule, lireLigneReleve, temperaturesDepuisCellule } from './releveMultiligne.js';

export const MINI_CHAUFFERIE_PANEL_ID = 'p-mini-chaufferie';
export const MINI_CHAUFFERIE_PANEL_LABEL = 'Mini-chaufferie';
export const MINI_CHAUFFERIE_NETWORK_CAPACITY = 5;

const clean = value => String(value ?? '').trim();
const normalize = value => clean(value).normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const nameOf = value => typeof value === 'string' ? value : value?.nom;
const pathKey = (category, section, criterion) =>
  [category, section, criterion].map(value => normalize(nameOf(value))).join('||');

export function isMiniChaufferieTrame(remote) {
  // An ID alone is not a schema: never apply this contract to an unrelated
  // catalogue that happens to use the same numeric type_trame_id.
  return normalize(remote?.nom ?? remote?.trame?.nom) === 'mini chaufferie';
}

function source(panelId, section, cle, type = 'controle', options = {}) {
  const storageCodes = Object.freeze(candidateSectionCodes(null, panelId, section, { cle, type }));
  return Object.freeze({
    panelId, section, sectionCode: canonicalSectionCode(panelId, section), storageCodes,
    cle, label: cle, type, key: normalize(cle), aliases: Object.freeze([]),
    sectionKey: normalize(section), panelKey: normalize(panelId.replace(/^p-/, '')),
    ...options,
  });
}

function supplementary(section, cle, type = 'controle', options = {}) {
  return source(MINI_CHAUFFERIE_PANEL_ID, section, cle, type, {
    miniSpecific: true,
    semanticKey: `mini_chaufferie.${canonicalSectionCode(MINI_CHAUFFERIE_PANEL_ID, section)}.${normalize(cle).replace(/\s+/g, '_')}`,
    ...options,
  });
}

const SITE_COMPOSITE = supplementary('Informations du site', 'Nb bâtiment, nb logement & surface', 'champ');
const OUTDOOR_TEMPERATURE = supplementary('Température chaufferie', 'Extérieur (°C)', 'controle', { temperature: true });
const ENERGY_OPINION = supplementary('Compteur', "Compteur d'énergie (MWh)");
const ECS_OPINION = supplementary('Compteur', 'Compteur ECS (m³)');
const TOPUP_OPINION = supplementary('Compteur', 'Compteur appoint (m³)');

/** Unique definition reused by the visit overlay, imports and exports. */
export const MINI_CHAUFFERIE_EXTRA_FIELDS = Object.freeze([
  SITE_COMPOSITE,
  supplementary('Conformité incendie', 'Extincteurs : Contrôle (1/an)'),
  supplementary('Désemboueur', 'Type'),
  supplementary('Désemboueur', 'Marque', 'champ'),
  supplementary('Désemboueur', 'Emplacement'),
  supplementary('Compteur de chaleur', 'Emplacement'),
  supplementary('Compteur de chaleur', 'Contrôle (1/an)'),
  // The combined remote category does not say which ICPE disconnector it
  // means. Heating and ECS controls must not be collapsed into this one.
  supplementary('Disconnecteur', 'Type de disconnection'),
  supplementary('Disconnecteur', 'Emplacement'),
  supplementary('Disconnecteur', 'Contrôle (1/an)'),
  supplementary('Contrôle chaudière', 'Ramonage (gaz : 1/an - fioul : 2/an)'),
  supplementary('Contrôle chaudière', 'Contrôle 4/400 kW'),
  supplementary("Analyse d'eau chauffage", 'Commentaires'),
  supplementary("Analyse d'eau chauffage", 'Contrôle (1/an)'),
  supplementary('Ensemble contrôle ECS', "Analyses d'eau ECS (1/an)"),
  supplementary('Ensemble contrôle ECS', 'Analyses légionnelles (1/an)'),
  supplementary('Ensemble contrôle ECS', 'Entretien Ballon ECS'),
  ENERGY_OPINION, ECS_OPINION, TOPUP_OPINION,
  OUTDOOR_TEMPERATURE,
]);

export const MINI_CHAUFFERIE_SUPPLEMENTARY_FIELDS = MINI_CHAUFFERIE_EXTRA_FIELDS;

const extra = (section, cle) => MINI_CHAUFFERIE_EXTRA_FIELDS.find(field =>
  normalize(field.section) === normalize(section) && normalize(field.cle) === normalize(cle));
const GENERAL = 'INFORMATION GÉNÉRALE CHAUFFERIE';
const LOCAL = 'CONFORMITÉ LOCAL MINI CHAUFFERIE';
const HEATING_ECS = 'CONFORMITÉ CHAUFFAGE & ECS';
const DISTRIBUTION = 'RÉSEAU';
const MEASURES = 'COMPTEUR & TEMPÉRATURE';
const mappings = [];

function add(category, section, criterion, avisApplicable, target) {
  mappings.push(Object.freeze({
    category, remoteSection: section, criterion, avisApplicable,
    path: pathKey(category, section, criterion),
    target: Object.freeze({ kind: 'candidate', ...target, remoteAvisApplicable: avisApplicable }),
  }));
}

function same(category, remoteSection, panelId, localSection, fields) {
  for (const field of fields) {
    const [cle, type = 'controle'] = Array.isArray(field) ? field : [field];
    add(category, remoteSection, cle, type !== 'champ', source(panelId, localSection, cle, type));
  }
}

const INFO_SECTION = 'Informations générales';
for (const cle of ['Date de visite', 'Nom du site', 'Adresse'])
  add(GENERAL, 'Informations du site', cle, false, source('p-infos', INFO_SECTION, cle, 'champ'));
add(GENERAL, 'Informations du site', SITE_COMPOSITE.cle, false, { ...SITE_COMPOSITE, kind: 'composite' });
add(GENERAL, 'Informations du site', 'Production chauffage', false,
  source('p-infos', 'Description des principaux équipements', 'Production primaire', 'champ'));
for (const cle of ['Type de régulation', 'Production ECS'])
  add(GENERAL, 'Informations du site', cle, false,
    source('p-infos', 'Description des principaux équipements', cle, 'champ'));
same(GENERAL, 'Informations du site', 'p-conf-local', 'Partie local', ['Situation', 'Accessibilité']);

const NETWORK_FIELDS = Object.freeze([
  ['T°ext(°C)', 't_ext_c'], ['T°dép(°C)', 't_dep_c'], ['Nom réseau', 'nom_reseau'],
  ['Courbe de chauffe', 'courbe_de_chauffe'], ['TNC', 'tnc'],
  ['Consigne et Programme horaire', 'consigne_programme_horaire'],
]);
for (let slot = 1; slot <= MINI_CHAUFFERIE_NETWORK_CAPACITY; slot++) {
  for (const [cle, networkColumn] of NETWORK_FIELDS) {
    const section = `Réseau n°${slot}`;
    add(GENERAL, section, cle, false, {
      ...source('p-regulation', section, cle, 'champ'),
      kind: 'network', networkSlot: slot, networkColumn,
    });
  }
}

same(LOCAL, 'Coupure gaz extérieur', 'p-conf-energie', 'Coupure extérieure combustible', [
  'Coffret', 'Verre dormant', 'Signalétique "Coupure combustible extérieure"',
]);
same(LOCAL, 'Coupure extérieure électrique', 'p-conf-energie', 'Coupure extérieure électrique', [
  'Présence à chaque accès', 'Coffret', 'Verre dormant', 'Signalétique "Coupure électrique extérieure"',
  'Séparation Force/Lumière/Relevage', 'Signalétique Force/Lumière/Relevage',
]);
same(LOCAL, "Portes d'accès", 'p-conf-local', "Portes d'accès", [
  ['Nb', 'champ'], "Sens d'ouverture", 'Degré coupe-feu', 'Barre anti panique', 'Ferme porte', 'Repérage chaufferie',
]);
same(LOCAL, 'Conformité incendie', 'p-conf-local', "Lutte contre l'incendie", [
  'Extincteurs: Type', 'Extincteurs: Signalétique', 'Degré coupe-feu des parois',
]);
add(LOCAL, 'Conformité incendie', 'Extincteurs : Contrôle (1/an)', true,
  extra('Conformité incendie', 'Extincteurs : Contrôle (1/an)'));
same(LOCAL, 'Ventilation', 'p-conf-local', 'Ventilation', [
  'Ventilation basse', 'Ventilation haute', 'Emplacements', 'Section',
]);
same(LOCAL, 'Evacuations des EU du local', 'p-conf-local', 'Evacuations des EU du local', [
  'Type', 'Etat', 'Traitement des condensats', 'Caillebotis',
]);
same(LOCAL, 'Autres', 'p-conf-energie', 'Autres', [
  'Eclairage', 'Chemins de câbles électriques avec liaison équipotentiel', 'Etat du local', 'Calorifuge',
]);

same(HEATING_ECS, 'Conduits de fumées', 'p-conf-chauffage', 'Conduits de fumées', [
  ['Nb', 'champ'], 'Type', 'Section', 'Thermomètre',
]);
for (const section of ['Désemboueur', 'Compteur de chaleur', 'Disconnecteur', 'Contrôle chaudière',
  "Analyse d'eau chauffage", 'Ensemble contrôle ECS']) {
  for (const field of MINI_CHAUFFERIE_EXTRA_FIELDS.filter(item => item.section === section))
    add(HEATING_ECS, section, field.cle, field.type !== 'champ', field);
}

same(DISTRIBUTION, 'Distribution chauffage', 'p-distrib', 'Distribution chauffage', [
  'Matériaux tuyauterie', 'Type de distribution', 'Equipement sur aller', 'Equipement sur retour',
  "Type d'émetteur", 'Type de robinetterie', 'Calorifuge (type / état)', 'Variation de vitesse',
].map(cle => [cle, 'champ']));
same(DISTRIBUTION, 'Distribution ECS', 'p-distrib', 'Distribution ECS', [
  'Matériaux tuyauterie', 'Type de distribution', 'Equipement sur aller', 'Equipement sur retour',
  'Calorifuge (type / état)', 'Présence mitigeur',
].map(cle => [cle, 'champ']));

const METER_SECTION = 'Relevés des compteurs et manomètres';
const METER_MAPPINGS = [
  ['Compteur Gaz (m³)', 'Index compteur(s) gaz(m³)/Cuve fioul (litres ou %)', null, 'm³'],
  ["Compteur d'énergie (MWh)", 'Index compteur énergie (MWh)', ENERGY_OPINION, 'MWh'],
  ['Compteur ECS (m³)', 'Index compteur alimentation EF ECS (m³)', ECS_OPINION, 'm³'],
  ['Compteur appoint (m³)', 'Index compteur d’appoint eau chauffage (m³)', TOPUP_OPINION, 'm³'],
];
for (const [remoteName, localKey, opinionSource, unit] of METER_MAPPINGS) {
  add(MEASURES, 'Compteur', remoteName, Boolean(opinionSource),
    source('p-releves', METER_SECTION, localKey, 'champ', {
      meterSource: true, numericIndex: true, specialPanel: true,
      opinionSource, unit, remoteMeterName: remoteName,
      // The mixed ICPE gas/oil field is not proof of a gas measurement.
      // A caller must respect the actual meter unit and preserve an oil
      // reading in complementary notes instead of relabelling it as m³.
      requiresVolumeUnit: remoteName === 'Compteur Gaz (m³)',
    }));
}

add(MEASURES, 'Température chaufferie', OUTDOOR_TEMPERATURE.cle, true, OUTDOOR_TEMPERATURE);
for (const [remoteName, localKey] of [
  ['Chauffage aller (°C)', 'CHAUFFAGE: T° départ (°C)'],
  ['Chauffage retour (°C)', 'CHAUFFAGE: T° retour (°C)'],
  ['ECS départ (°C)', 'EAU CHAUDE SANITAIRE: T° départ (°C) '],
  ['ECS bouclage (°C)', 'EAU CHAUDE SANITAIRE: T° retour (°C)'],
  ['ECS stockage (°C)', 'EAU CHAUDE SANITAIRE: T° stockage (°C)'],
]) {
  add(MEASURES, 'Température chaufferie', remoteName, true,
    source('p-releves', 'Températures et pH', localKey, 'controle', { temperature: true }));
}

export const MINI_CHAUFFERIE_CRITERION_MAPPINGS = Object.freeze(mappings);
const BY_PATH = new Map(mappings.map(mapping => [mapping.path, mapping]));
if (BY_PATH.size !== mappings.length || mappings.length !== 113)
  throw new Error('Contrat MINI-CHAUFFERIE incomplet ou ambigu.');

/**
 * The same target is used for export and import. A changed/unknown path or a
 * changed avisApplicable flag remains unsupported; the caller must retain its
 * validation error instead of falling back to a fuzzy or generic match.
 */
export function miniChaufferieCriterionTarget(remote, category, subCategory, criterion) {
  if (!isMiniChaufferieTrame(remote)) return null;
  const mapping = BY_PATH.get(pathKey(category, subCategory, criterion));
  if (!mapping || typeof criterion?.avisApplicable !== 'boolean' ||
      criterion.avisApplicable !== mapping.avisApplicable) return null;
  return mapping.target;
}

/** Fail before creating a visit if the selected MINI catalogue has changed. */
export function assertMiniChaufferiePreparation(remote) {
  if (!isMiniChaufferieTrame(remote)) return;
  const seen = new Set(), issues = [];
  for (const category of Array.isArray(remote?.categories) ? remote.categories : []) {
    for (const section of Array.isArray(category?.sousCategories) ? category.sousCategories : []) {
      for (const criterion of Array.isArray(section?.criteres) ? section.criteres : []) {
        const key = pathKey(category, section, criterion);
        const label = [category?.nom, section?.nom, criterion?.nom].map(clean).join(' / ');
        if (!miniChaufferieCriterionTarget(remote, category, section, criterion))
          issues.push(`${label} : correspondance MINI-CHAUFFERIE inconnue ou avis modifié.`);
        else if (seen.has(key)) issues.push(`${label} : critère présent plusieurs fois.`);
        seen.add(key);
      }
    }
  }
  if (!seen.size) issues.push('La préparation MINI-CHAUFFERIE ne contient aucun critère.');
  if (issues.length) {
    const error = new Error('La structure MINI-CHAUFFERIE reçue ne correspond pas au contrat pris en charge. Actualise le référentiel avant de créer cette visite.');
    error.code = 'mini_chaufferie_unsupported_schema';
    error.issues = issues;
    throw error;
  }
}

/**
 * Read the measurement block without interpreting an observation as an index.
 * The caller stores the opinion and observation separately from the editable
 * measurement field, including the dedicated MINI outdoor temperature.
 */
export function miniChaufferieImportedReading(target, value) {
  const raw = clean(value);
  if (!raw || raw === '/') return { valeur: '', points: [], readings: [], commentaire: null };
  if (target?.temperature) {
    const reading = temperaturesDepuisCellule({ cle: target.cle, texte: raw });
    return { ...reading, readings: [], commentaire: reading.commentaire || null };
  }
  if (!target?.meterSource) return { valeur: '', points: [], readings: [], commentaire: raw };

  const measurements = [], observations = [];
  let observing = false;
  for (const line of raw.split(/\r\n|\r|\n|\u2028|\u2029|\s\|\s/)) {
    if (!line.trim() && !observing) continue;
    const reading = lireLigneReleve(line);
    const numeric = reading && /^[-+]?\d[\d\s]*(?:[.,]\d+)?$/.test(reading.valeur) &&
      /^(?:m[³3]|[kMGT]?Wh|[kMGT]?J|L|litres?|%)?$/i.test(reading.unite);
    if (!observing && numeric) measurements.push(line.trim());
    else { observing = true; observations.push(line); }
  }
  const readings = compteursDepuisCellule({
    base: target.remoteMeterName || target.cle, destination: target.cle,
    unite: target.unit, texte: measurements.join('\n'),
  });
  return {
    valeur: readings[0]?.valeur ?? '', points: [], readings,
    commentaire: observations.join('\n').trim() || null,
  };
}

const meaningful = value => {
  const text = clean(value);
  return text && text !== '/' ? text : null;
};
const fieldKey = (sectionCode, cle) => `${sectionCode}||${cle}`;

function fieldStore(fields) {
  if (fields instanceof Map) return fields;
  return new Map((Array.isArray(fields) ? fields : []).map(row =>
    [fieldKey(row.section_code, row.cle), row.valeur]));
}

/**
 * A current explicit MINI row wins, including an explicit clearing. On an
 * old ICPE visit, the unsplit mixed text and independently entered counts are
 * preserved as labelled lines. No residential assumption or number parsing.
 * Unconsumed legacy values can be retained separately in visit notes.
 */
export function miniChaufferieSiteComposite(fields) {
  const store = fieldStore(fields);
  const direct = fieldKey(SITE_COMPOSITE.sectionCode, SITE_COMPOSITE.cle);
  if (store.has(direct)) return { value: meaningful(store.get(direct)), consumedKeys: [direct] };
  const sectionCode = canonicalSectionCode('p-infos', INFO_SECTION);
  const parts = [], consumedKeys = [];
  for (const [cle, label] of [
    ['Nbr de bât / lgt', 'Bâtiments / logements (saisie ICPE)'],
    ['Nombre de bâtiments', 'Nombre de bâtiments'],
    ['Nombre de logements', 'Nombre de logements'],
  ]) {
    const key = fieldKey(sectionCode, cle);
    const value = meaningful(store.get(key));
    if (value !== null) { parts.push(`${label} : ${value}`); consumedKeys.push(key); }
  }
  return { value: parts.length ? parts.join('\n') : null, consumedKeys };
}

/** Storage coordinates only; the serializer decides which values it used. */
export function miniChaufferieSourceKeys(target) {
  const champs = [], controles = [];
  if (!target || target.kind === 'network') return { champs, controles };
  const keys = item => (item.storageCodes || [item.sectionCode]).map(code => fieldKey(code, item.cle));
  if (target.type === 'champ' || target.temperature === true) champs.push(...keys(target));
  if (target.type === 'controle') controles.push(...keys(target));
  if (target.opinionSource) controles.push(...keys(target.opinionSource));
  return { champs: [...new Set(champs)], controles: [...new Set(controles)] };
}
