import { getDb } from './db.js';
import { obtenirTrame } from './trameRegistry.js';
import { construireRemarDynamiquePourRapport, remarDynamicOwnsMapping } from './remarDynamicExportDb.js';
import { remarMappingsForRemote, isRemarCompleteTrame } from './remarSymfonyCompleteContract.js';
import { formaterReleves, formaterTemperatureGroupee } from './releveMultiligne.js';
import { candidateSectionCodes as candidateStorageCodes, resolveAliasValue as candidateStoredValue } from './intranetStorageAliases.js';
import { isMiniChaufferieTrame, miniChaufferieCriterionTarget, miniChaufferieSiteComposite,
  miniChaufferieSourceKeys, MINI_CHAUFFERIE_NETWORK_CAPACITY } from './miniChaufferieIntranet.js';

export const INTRANET_MAX_BODY_BYTES = 5 * 1024 * 1024;
export const INTRANET_AVIS = Object.freeze(['S.O', 'S', 'N.S', 'N.R', 'N.V']);
export const INTRANET_PROGRESS = Object.freeze(['Non réalisé', 'Devis émis', 'En cours', 'Terminé', 'Annulé']);
export const INTRANET_MATERIAL_STATES = Object.freeze(['Hors service', 'Vétuste', 'Moyen', 'Bon', 'Neuf']);

// Offline historical test harnesses evaluate this module without ES imports.
// Production always supplies the full remote-version contract.
const isPublishedComplete = remote =>
  typeof isRemarCompleteTrame === 'function' && isRemarCompleteTrame(remote);
const isMiniChaufferie = remote =>
  typeof isMiniChaufferieTrame === 'function' && isMiniChaufferieTrame(remote);
const mappingsForRemarRemote = (definition, remote) =>
  typeof remarMappingsForRemote === 'function'
    ? remarMappingsForRemote(definition, remote)
    : (definition?.excel?.fieldMappings || []);

function clean(value) { return value == null ? '' : String(value).trim(); }
function nullable(value) { const v = clean(value); return v || null; }
function normalize(value) {
  return clean(value).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}
function isVisitTimeKey(value) {
  return /^heure (?:de (?:la )?)?visite$/.test(normalize(value));
}
function storedVisitTime(fields, candidates) {
  const rows = fields.filter(row => isVisitTimeKey(row.cle));
  if (!rows.length) return null;
  // The UI stores this extra metadata beside the visit date when the official
  // template has no time field. Keep that row authoritative even when empty;
  // an old alias or control comment must not resurrect a cleared hour.
  const metadata = candidates.find(row => row.type === 'champ' && isVisitTimeKey(row.cle))
    || candidates.find(row => row.type === 'champ' && normalize(row.cle) === 'date de visite')
    || candidates.find(row => row.type === 'champ' && normalize(row.cle) === 'date de la visite');
  if (!metadata) return rows[0];
  for (const code of metadata.storageCodes || [metadata.sectionCode]) {
    const row = rows.find(item => item.section_code === code && item.cle === metadata.cle)
      || rows.find(item => item.section_code === code);
    if (row) return row;
  }
  return rows[0];
}
function dateOnly(value) { const v = clean(value); const m = v.match(/^(\d{4}-\d{2}-\d{2})/); return m ? m[1] : null; }
function validDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(value || ''))) return false;
  const [y, m, d] = String(value).split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
}
function apiId(value, label, issues) {
  const raw = clean(value);
  if (!/^\d+$/.test(raw)) { issues.push(`${label} : identifiant Intranet invalide.`); return null; }
  const n = Number(raw);
  if (!Number.isSafeInteger(n) || n <= 0) { issues.push(`${label} : identifiant Intranet hors plage.`); return null; }
  return n;
}
function utf8ByteLength(value) {
  let bytes = 0;
  const s = String(value || '');
  for (let i = 0; i < s.length; i += 1) {
    const code = s.charCodeAt(i);
    if (code < 0x80) bytes += 1;
    else if (code < 0x800) bytes += 2;
    else if (code >= 0xD800 && code <= 0xDBFF && i + 1 < s.length && s.charCodeAt(i + 1) >= 0xDC00 && s.charCodeAt(i + 1) <= 0xDFFF) { bytes += 4; i += 1; }
    else bytes += 3;
  }
  return bytes;
}
function preserveFreeText(issues, path, value) {
  if (!Array.isArray(issues?.freeTextFallbacks)) return false;
  issues.freeTextFallbacks.push({ path: String(path), value: String(value) });
  return true;
}
function clipWithoutBreakingUnicode(value, max) {
  let result = '';
  for (const point of String(value)) {
    if (result.length + point.length > max) break;
    result += point;
  }
  return result;
}
function splitFreeText(value, maxLength) {
  const chunks = [];
  let part = '';
  for (const point of String(value)) {
    if (part.length + point.length > maxLength) { chunks.push(part); part = ''; }
    part += point;
  }
  if (part || !chunks.length) chunks.push(part);
  return chunks;
}
function freeTextAsVisitNotes(value, path) {
  const label = clipWithoutBreakingUnicode(path, 110);
  const parts = splitFreeText(value, 800);
  return parts.map((part, index) => ({
    contenu: `Saisie libre METRA · ${label} · ${index + 1}/${parts.length}\n${part}`,
  }));
}

/**
 * Alternative V1 for a REMAR measurement that has NO corresponding Symfony
 * criterion. The value is transported as a distinct, identified VISIT NOTE,
 * never as a made-up criterion or under another meter/temperature family.
 * All original content stays in METRA/REMAR_DETAIL and each note keeps its
 * local element ID, field, unit and current inspection status.
 *
 * Only measurement call sites opt into this fallback. Unsafe remote criterion
 * identity, invalid API targets and missing official controls still fail.
 */
function preserveRemarMeasurementInNotes(issues, {panel,section,cle,nom,id,unite,valeur,avis,commentaire,destination}={}) {
  if (![valeur,avis,commentaire].some(x=>meaningfulRemote(x)!==null)) return true;
  const parts=[
    'Nature : relevé REMAR complémentaire, hors critère Symfony officiel',
    'Panneau : '+clean(panel), 'Rubrique : '+clean(section),
    'Nom : '+clean(nom), 'ID METRA : '+clean(id),
    'Champ : '+clean(cle),
    'Unité : '+(clean(unite)||'non renseignée'),
  ];
  if (destination) parts.push('Destination METRA : '+clean(destination));
  if (meaningfulRemote(valeur)!==null) parts.push('Valeur : '+String(valeur));
  if (meaningfulRemote(avis)!==null) parts.push('Avis : '+String(avis));
  if (meaningfulRemote(commentaire)!==null) parts.push('Commentaire : '+String(commentaire));
  const path='REMAR complément / '+[section,nom].filter(Boolean).join(' / ');
  if (!preserveFreeText(issues,path,parts.join('\n'))) return false;
  issues.remarSupplementalCount=Number(issues.remarSupplementalCount||0)+1;
  return true;
}
function limited(value, max, path, issues, { required = false } = {}) {
  const v = nullable(value);
  if (required && !v) issues.push(`${path} : valeur obligatoire.`);
  if (v && v.length > max) {
    // V1 impose une longueur maximale : conserver l'original intégral
    // dans les notes de visite, et n'envoyer ici qu'un aperçu compatible.
    if (preserveFreeText(issues, path, v)) return clipWithoutBreakingUnicode(v, max);
    issues.push(`${path} : ${v.length} caractères, maximum ${max}.`);
  }
  return v;
}
function exactComment(value, issues, path) {
  const v = clean(value);
  if (v.length > 1500) {
    if (preserveFreeText(issues, path, v)) return clipWithoutBreakingUnicode(v, 1500);
    issues.push(`${path} : ${v.length} caractères, maximum 1500.`);
  }
  // Le serveur accepte commentaire:null mais ne crée alors pas LocalCritere.
  // Une chaîne non nulle est donc systématique afin de ne perdre aucun avis.
  return v || '/';
}
function meaningfulRemote(value) { const v = clean(value); return !v || v === '/' ? null : v; }

/**
 * P0 avant l'API Symfony V2 : le POST historique remplace intégralement
 * ListingMateriel. Vérification par multiensemble de TOUTES les colonnes
 * métier de la préparation figée, pas par simple nombre de lignes.
 * Les champs id ne sont volontairement pas utilisés : l'API POST V1 ne
 * transporte pas les IDs et Symfony les régénère.
 */
const MATERIAL_SNAPSHOT_FIELDS = Object.freeze([
  'categorie', 'nombre', 'designation', 'numeroMateriel', 'reseauDesservi',
  'marque', 'modele', 'caracteristiques', 'annee', 'etat',
]);
const MATERIAL_SNAPSHOT_ALIASES = Object.freeze({
  numeroMateriel: 'numero_materiel', reseauDesservi: 'reseau_desservi',
});
function materialSnapshotValue(row, key) {
  return clean(row?.[key] ?? row?.[MATERIAL_SNAPSHOT_ALIASES[key]]).normalize('NFC');
}
function materialSnapshotSignature(row) {
  return JSON.stringify(MATERIAL_SNAPSHOT_FIELDS.map((key) => materialSnapshotValue(row, key)));
}

/**
 * Correction non destructive des anciennes importations : le catalogue
 * a parfois canonisé GRUNDFOS -> Grundfos dans la ligne de visite.
 * Reprendre STRICTEMENT la graphie d'origine Intranet si les neuf autres
 * colonnes métier sont identiques et si la marque ne diffère que par une
 * variante typographique (casse/accents). Aucune modification SQLite.
 * Une véritable modification de modèle, état, quantité, numéro ou marque
 * reste bloquante jusqu'à la mutation V2 par ID stable.
 */
export function restoreReferenceEquivalentBrands(reference, outgoing) {
  if (!Array.isArray(reference) || !Array.isArray(outgoing)) return outgoing;
  const available = new Map();
  reference.forEach((row, i) => {
    const signature = materialSnapshotSignature(row);
    if (!available.has(signature)) available.set(signature, []);
    available.get(signature).push(i);
  });
  const consumed = new Set();
  const exactMatches = new Set();
  outgoing.forEach((row, i) => {
    const candidates = available.get(materialSnapshotSignature(row)) || [];
    const refIndex = candidates.find((index) => !consumed.has(index));
    if (refIndex !== undefined) { consumed.add(refIndex); exactMatches.add(i); }
  });
  const signatureSansMarque = (row) => JSON.stringify([
    ...MATERIAL_SNAPSHOT_FIELDS.filter((key) => key !== 'marque').map((key) => materialSnapshotValue(row, key)),
    normalize(materialSnapshotValue(row, 'marque')),
  ]);
  const compatible = new Map();
  reference.forEach((row, index) => {
    if (consumed.has(index) || !materialSnapshotValue(row, 'marque')) return;
    const key = signatureSansMarque(row);
    if (!compatible.has(key)) compatible.set(key, []);
    compatible.get(key).push(index);
  });
  return outgoing.map((row, index) => {
    if (exactMatches.has(index)) return row;
    const candidates = compatible.get(signatureSansMarque(row)) || [];
    const refIndex = candidates.find((i) => !consumed.has(i));
    if (refIndex === undefined) return row;
    const brand = materialSnapshotValue(reference[refIndex], 'marque');
    if (!brand || normalize(brand) !== normalize(materialSnapshotValue(row, 'marque'))) return row;
    consumed.add(refIndex);
    return { ...row, marque: brand };
  });
}
/**
 * Le POST Symfony V1 n'accepte que cinq états et remplace le listing complet.
 * Si l'état de terrain diffère, le conserver MOT POUR MOT dans les notes
 * de visite, tout en transmettant la valeur déjà présente au patrimoine
 * serveur. Ne choisir ni « Moyen » ni « Vétuste » à la place du technicien.
 * Le rattachement n'est possible que lorsque toutes les autres colonnes
 * identifient sans ambiguïté les mêmes lignes et la même multiplicité.
 */
/**
 * Symfony V1 limite le statut matériel à cinq valeurs. La désignation,
 * la quantité et les équipements restent ceux saisis par le technicien :
 * ne jamais les remplacer par la référence Intranet, ni dédoublonner ici.
 * Un état libre est transmis intégralement en note structurée, et le champ
 * enum du POST utilise l'ancien état seulement si sa correspondance est
 * certaine; sinon null. Un état valide (même modifié) est envoyé tel quel.
 */
export function preserveMaterialStatesForV1(reference, outgoing, issues) {
  if (!Array.isArray(outgoing)) return outgoing;
  const withoutState = (row) => JSON.stringify(
    MATERIAL_SNAPSHOT_FIELDS.filter(key => key !== 'etat').map(key => materialSnapshotValue(row, key))
  );
  const grouped = new Map();
  for (const row of Array.isArray(reference) ? reference : []) {
    const key = withoutState(row);
    if (!grouped.has(key)) grouped.set(key, []);
    grouped.get(key).push(row);
  }
  const counts = new Map();
  for (const row of outgoing) {
    const key = withoutState(row);
    counts.set(key, (counts.get(key) || 0) + 1);
  }
  return outgoing.map((row, index) => {
    const state = materialSnapshotValue(row, 'etat');
    if (!state || INTRANET_MATERIAL_STATES.includes(state)) return row;
    preserveFreeText(issues,
      `Matériel ${index + 1} · ${clean(row?.designation) || 'Sans désignation'} / état saisi`, state);
    const references = grouped.get(withoutState(row)) || [];
    const distinctStates = [...new Set(references.map(r => materialSnapshotValue(r, 'etat')))];
    const unchangedPhysicalGroup = references.length > 0 && references.length === counts.get(withoutState(row));
    const canonicalState = unchangedPhysicalGroup && distinctStates.length === 1
      && INTRANET_MATERIAL_STATES.includes(distinctStates[0]) ? distinctStates[0] : null;
    return { ...row, etat: canonicalState };
  });
}

export function inspectIntranetMaterialSnapshot(reference, outgoing, declaredCount = null) {
  const issues = [];
  if (!Array.isArray(reference)) {
    issues.push('Matériel Intranet : liste de référence complète absente. Actualise la préparation du local ; envoi bloqué pour éviter un effacement.');
    return { safe: false, issues, referenceCount: null, outgoingCount: Array.isArray(outgoing) ? outgoing.length : null };
  }
  if (!Array.isArray(outgoing)) {
    issues.push('Matériel Intranet : liste à envoyer absente ou invalide.');
    return { safe: false, issues, referenceCount: reference.length, outgoingCount: null };
  }
  if (declaredCount != null && String(declaredCount).trim() !== '') {
    const declared = Number(declaredCount);
    if (!Number.isSafeInteger(declared) || declared < 0 || declared !== reference.length) {
      issues.push('Matériel Intranet : quantité de référence incohérente ; actualise la préparation avant envoi.');
    }
  }
  const remaining = new Map();
  for (const row of reference) {
    const fingerprint = materialSnapshotSignature(row);
    remaining.set(fingerprint, (remaining.get(fingerprint) || 0) + 1);
  }
  const unmatchedOutgoing = [];
  for (const row of outgoing) {
    const fingerprint = materialSnapshotSignature(row);
    const left = remaining.get(fingerprint) || 0;
    if (left > 0) remaining.set(fingerprint, left - 1);
    else unmatchedOutgoing.push(row);
  }
  const missingRows = reference.filter((row) => {
    const fingerprint = materialSnapshotSignature(row);
    const left = remaining.get(fingerprint) || 0;
    if (!left) return false;
    remaining.set(fingerprint, left - 1);
    return true;
  });
  const missing = missingRows.length;
  const samples = missingRows.slice(0, 3).map((row) => {
    const identity = [row.designation, row.numeroMateriel || row.numero_materiel, row.marque].map(clean).filter(Boolean).join(' · ') || 'Équipement sans désignation';
    const number = materialSnapshotValue(row, 'numeroMateriel');
    const candidates = number
      ? unmatchedOutgoing.filter((candidate) => materialSnapshotValue(candidate, 'numeroMateriel') === number)
      : [];
    const exactCandidate = candidates.length === 1 ? candidates[0] : null;
    const changed = exactCandidate ? MATERIAL_SNAPSHOT_FIELDS.filter((field) =>
      materialSnapshotValue(row, field) !== materialSnapshotValue(exactCandidate, field)) : [];
    return `« ${identity} »${changed.length ? ` (écart : ${changed.join(', ')})` : ' (absent ou identité différente)'}`;
  });
  if (missing) {
    issues.push(`Matériel Intranet : ${missing}/${reference.length} ligne(s) anciennes absentes ou modifiées parmi ${outgoing.length} envoyées. ${samples.join(' ; ')}. L'API V1 remplace le patrimoine complet : envoi bloqué jusqu'au contrat serveur de mutation par identifiant stable.`);
  }
  // Une liste V1 peut être complète mais contenir des répétitions supplémentaires
  // du même équipement historique. Le contrôle précédent n'y voyait aucun
  // manque et laissait partir 28 références devenues 81 lignes. Ne jamais
  // fusionner ni supprimer sans identité stable : refuser le POST dangereux.
  // Seule la casse / les accents de la marque sont neutralisés, jamais la
  // désignation, le numéro, la quantité, l'état ou le modèle.
  const comparable = (row) => JSON.stringify(MATERIAL_SNAPSHOT_FIELDS.map((field) =>
    field === 'marque' ? normalize(materialSnapshotValue(row, field)) : materialSnapshotValue(row, field)));
  const referenceCounts = new Map();
  const outgoingCounts = new Map();
  for (const row of reference) {
    const key = comparable(row);
    referenceCounts.set(key, (referenceCounts.get(key) || 0) + 1);
  }
  for (const row of outgoing) {
    const key = comparable(row);
    if (!outgoingCounts.has(key)) outgoingCounts.set(key, { count: 0, row });
    outgoingCounts.get(key).count += 1;
  }
  const repeated = [];
  let duplicateCount = 0;
  for (const [key, group] of outgoingCounts.entries()) {
    const expected = referenceCounts.get(key) || 0;
    const maxAllowed = Math.max(1, expected); // une ligne nouvelle distincte reste admissible
    if (group.count > maxAllowed) {
      duplicateCount += group.count - maxAllowed;
      repeated.push(`« ${clean(group.row.designation) || 'Équipement sans désignation'} » ×${group.count} (référence : ${expected})`);
    }
  }
  if (duplicateCount) {
    issues.push(`Matériel Intranet : ${duplicateCount} ligne(s) répétées en supplément de la référence, dont ${repeated.slice(0, 3).join(' ; ')}. Refus avant POST pour éviter une multiplication des équipements dans l'Intranet. Nettoyage uniquement après rapprochement des identifiants physiques.`);
  }
  return { safe: issues.length === 0, issues, referenceCount: reference.length, outgoingCount: outgoing.length, missing, samples, duplicateCount };
}

/** Contrôle des anciennes files d'attente avant leur éventuel premier POST.
 * Ne modifie JAMAIS payload_json ni envoiId : le rejeu demeure octet-identique.
 */
export async function validateQueuedVisitMaterialSnapshot(visiteId, serializedPayload) {
  const db = await getDb();
  const visit = await db.getFirstAsync('SELECT id,api_remote_local_id FROM visites WHERE id=?', [String(visiteId)]);
  const frozen = visit ? await frozenContext(db, visit) : null;
  let parsed = null;
  try { parsed = JSON.parse(serializedPayload); } catch {}
  const wire = Array.isArray(parsed?.visites) && parsed.visites.length === 1 ? parsed.visites[0] : null;
  const issues = [];
  // Refuser une destination incohérente, mais jamais le contenu métier du
  // listing matériel : il appartient au technicien. Les JSON déjà gelés doivent
  // rester identiques entre les replays, même après un rafraîchissement du
  // référentiel de patrimoine.
  if (!visit || frozen?.historical)
    issues.push('Visite introuvable ou historique : envoi de création non autorisé.');
  if (!wire || String(wire.localId) !== String(visit?.api_remote_local_id))
    issues.push('Le local du JSON gelé ne correspond plus au local de la visite.');
  if (wire && !Array.isArray(wire.materiels))
    issues.push('Format matériel du JSON gelé invalide.');
  if (issues.length) {
    const error = new IntranetVisitValidationError(issues);
    error.code = 'material_snapshot_unsafe';
    error.status = 422; // Bloquage local, jamais une réponse HTTP serveur.
    throw error;
  }
  return true;
}

/**
 * Les dix « Opération à effectuer » du réseau de chaleur sont des synthèses
 * de réserves (Primaire/Secondaire × P2/P3/Conformité/Amélioration/Remarque),
 * et non des champs de saisie. Respecter le regroupement de l'Excel RCU.
 */
// Les libellés de présentation Symfony peuvent changer sans changer la
// catégorie métier. Alias stricts, cantonnés à la branche de synthèse RCU
// déclarée par le référentiel de trame (pas de fuzzy matching global).
const HEAT_SUMMARY_CRITERION_ALIASES = Object.freeze({
  P2: Object.freeze(['P2', 'Entretien P2', 'Entretien']),
  P3: Object.freeze(['P3', 'Travaux P3', 'Garantie totale']),
  Conformite: Object.freeze(['Conformité', 'Mise en conformité', 'Travaux de conformité']),
  Amelioration: Object.freeze(['Amélioration', 'Améliorations', 'Travaux d’amélioration']),
  Remarque: Object.freeze([
    'Remarque', 'Remarques', 'Remarque particulière', 'Remarques particulières',
    'Observation', 'Observations', 'Remarque générale', 'Remarques générales',
  ]),
});
function resumeReseauCategorie(criterionName, summaryRows) {
  const nom = normalize(criterionName);
  if (!nom || !summaryRows) return null;
  const matches = Object.keys(summaryRows).filter((key) =>
    (HEAT_SUMMARY_CRITERION_ALIASES[key] || [key]).some((alias) => normalize(alias) === nom));
  return matches.length === 1 ? matches[0] : null;
}
function categorieResumeReseau(poste) {
  // Même classement et même ordre de priorité que dans excelExport.js.
  const p = normalize(poste);
  if (p.includes('p2') || p.includes('entretien')) return 'P2';
  if (p.includes('p3') || p.includes('garantie totale')) return 'P3';
  if (p.includes('conform')) return 'Conformite';
  if (p.includes('amelior')) return 'Amelioration';
  return 'Remarque';
}
function criterionResumeReseau(definition, criterionName, categoryName, subCategoryName) {
  // Chemin serveur réel : « P2 » [REMARQUES SUR LE PRIMAIRE > Opération à effectuer].
  const sub = normalize(subCategoryName);
  if (sub !== 'operation a effectuer' && sub !== 'operations a effectuer') return null;
  const match = normalize(categoryName).match(/^remarques? (?:sur le|du) (primaire|secondaire)$/);
  if (!match) return null;
  const perimetre = match[1] === 'primaire' ? 'Primaire' : 'Secondaire';
  const summaryRows = definition?.excel?.heatNetwork?.summaryRows?.[perimetre];
  const categorie = resumeReseauCategorie(criterionName, summaryRows);
  // Seul le modèle métier explicitement publié autorise le rapprochement.
  if (!categorie || !Number.isInteger(summaryRows?.[categorie])) return null;
  return { perimetre, categorie };
}
function valueResumeReseau(remarques, mapping) {
  const textes = (remarques || [])
    .filter((r) => r.perimetre === mapping.perimetre && categorieResumeReseau(r.poste) === mapping.categorie)
    .map((r) => clean(r.prestation)).filter(Boolean);
  return { avis: textes.length ? 'N.S' : 'S.O',
    commentaire: textes.length ? textes.join('\n\n') : '/' };
}

/**
 * Le référentiel de trame, et non son id, déclare les sous-systèmes disponibles.
 * La même règle fonctionne pour une trame intégrée, nouvelle ou personnalisée.
 */
function mappingCapabilities(definition) {
  const specials = new Set(definition?.ui?.specialPanels || []);
  const dynamic = new Set(Object.values(definition?.ui?.dynamicPanels || {}));
  const fields = Object.values(definition?.ui?.panels || {}).flatMap((sections) =>
    Object.values(sections || {}).flatMap((items) => Array.isArray(items) ? items : []));
  return {
    networks: Boolean(definition?.intranet?.networks === true ||
      definition?.excel?.networks?.exportOffsets || specials.has('p-regulation') ||
      dynamic.has('networks')),
    meters: Boolean(definition?.intranet?.meters === true || specials.has('p-releves') ||
      dynamic.has('meters') ||
      fields.some((field) => field?.numericIndex === true || field?.intranetSource === 'compteur')),
  };
}
export function inspectIntranetTrameCapabilities(trameId) {
  return mappingCapabilities(obtenirTrame(trameId));
}

function buildStaticCandidates(localTrameId, remoteTrame = null) {
  const definition = obtenirTrame(localTrameId);
  const candidates = [];
  const specialPanels = new Set(definition?.ui?.specialPanels || []);
  for (const [panelId, sections] of Object.entries(definition?.ui?.panels || {})) {
    for (const [section, fields] of Object.entries(sections || {})) {
      for (const field of fields || []) {
        if (!field?.cle || field.hiddenInApp === true) continue;
        const aliases = [field.label, ...(Array.isArray(field.intranetAliases) ? field.intranetAliases : [])]
          .filter((value) => typeof value === 'string').map(normalize).filter(Boolean);
        const storageCodes = candidateStorageCodes(definition, panelId, section, field);
        candidates.push({ panelId, section, sectionCode: storageCodes[0], storageCodes, cle: field.cle,
          label: field.label || field.cle, type: field.type || 'champ', key: normalize(field.cle),
          aliases: [...new Set(aliases)], numericIndex: field.numericIndex === true,
          meterSource: field.intranetSource === 'compteur',
          specialPanel: specialPanels.has(panelId) || definition?.ui?.dynamicPanels?.[panelId] === 'meters',
          temperature: normalize(field.numeric?.unit) === 'c' || /temperature/.test(normalize(section)),
          sectionKey: normalize(section), panelKey: normalize(definition?.ui?.labels?.[panelId] || panelId) });
      }
    }
  }
  // Symfony REMAR COMPLÈTE is a distinct *remote* version. Do not
  // change the historical Excel template or introduce visual fields.
  if ((definition?.familyId || definition?.id)==='remar_v1' && remoteTrame) {
    const published=mappingsForRemarRemote(definition,remoteTrame);
    const allowed=new Set(published.map(m=>[m.panelId,m.section,m.cle].join('||')));
    const active=isPublishedComplete(remoteTrame)
      ?candidates.filter(c=>allowed.has([c.panelId,c.section,c.cle].join('||')))
      :candidates.slice();
    for(const m of published) {
      const existing=active.find(c=>c.panelId===m.panelId&&c.section===m.section&&c.cle===m.cle);
      if(existing && m.remoteCle) existing.aliases=[...new Set([...(existing.aliases||[]),normalize(m.remoteCle)])];
      if(!existing && (isPublishedComplete(remoteTrame) || m.remarOptional)) active.push({panelId:m.panelId,section:m.section,
        sectionCode:m.sectionCode,storageCodes:[m.sectionCode],cle:m.cle,
        label:m.remoteCle||m.cle,type:m.type,key:normalize(m.remoteCle||m.cle),
        aliases:[normalize(m.cle)],specialPanel:m.remarOptional===true,
        meterSource:m.remarOptional===true && m.section==='Compteur',
        temperature:m.remarOptional===true && m.section==='Température chaufferie',
        sectionKey:normalize(m.section),
        panelKey:normalize(definition.ui?.labels?.[m.panelId]||m.panelId)});
    }
    return active;
  }
  return candidates;
}

async function buildCandidates(db, visite, remoteTrame = null) {
  const candidates = buildStaticCandidates(visite.trame_id, remoteTrame);
  const definition = obtenirTrame(visite.trame_id);
  // Les formulaires à rubriques modulaires sont reconnus par leur structure.
  if (!Object.keys(definition?.ui?.panels || {}).some((id) => id.startsWith('p-pa-'))) return candidates;
  const rows = await db.getAllAsync(`
    SELECT r.panel_id,r.section_code,r.nom AS section_name,c.cle_stockage,c.libelle,c.type_code
    FROM pre_allumage_champs c JOIN pre_allumage_rubriques r ON r.id=c.rubrique_id
    WHERE r.visite_id=? ORDER BY r.ordre,c.ordre`, [visite.id]);
  for (const row of rows || []) {
    candidates.push({ panelId: row.panel_id, section: row.section_name, sectionCode: row.section_code,
      cle: row.cle_stockage, label: row.libelle, type: row.type_code || 'champ', key: normalize(row.libelle || row.cle_stockage),
      sectionKey: normalize(row.section_name), panelKey: normalize(definition?.ui?.labels?.[row.panel_id] || row.panel_id),
      storageCodes: [row.section_code], dynamic: true });
  }
  return candidates;
}

const PANEL_CATEGORY_CONTEXTS = Object.freeze({
  'p-conf-local': ['local'],
  'p-conf-energie': ['energie'],
  'p-conf-chauffage': ['chauffage'],
  'p-conf-ecs': ['ecs', 'eau chaude sanitaire', 'sanitaire'],
  'p-conf-adouc': ['adoucisseur', 'adoucissement'],
});

function categoryPanelBonus(candidate, categoryName) {
  const tokens = PANEL_CATEGORY_CONTEXTS[candidate?.panelId];
  if (!tokens?.length) return 0;
  const category = normalize(categoryName);
  if (!category) return 0;
  return tokens.some((token) => category.includes(normalize(token))) ? 40 : 0;
}

function preferredType(criterion) { return criterion?.avisApplicable === true ? 'controle' : 'champ'; }
function candidateScore(candidate, criterion, categoryName, subCategoryName) {
  let score = candidate.type === preferredType(criterion) ? 8 : 0;
  // Des panneaux métier de différentes trames peuvent partager un libellé
  // (chauffage, ECS, etc.). La catégorie
  // Intranet est alors le discriminant métier fort. En son absence on conserve
  // le fail-safe historique et METRA refuse de deviner.
  score += categoryPanelBonus(candidate, categoryName);
  const contexts = [normalize(subCategoryName), normalize(categoryName)].filter(Boolean);
  for (const token of contexts) {
    if (candidate.sectionKey === token) score += 20;
    else if (candidate.sectionKey && (candidate.sectionKey.includes(token) || token.includes(candidate.sectionKey))) score += 9;
    if (candidate.panelKey === token) score += 7;
    else if (candidate.panelKey && (candidate.panelKey.includes(token) || token.includes(candidate.panelKey))) score += 3;
  }
  if (candidate.dynamic) score += 1;
  return score;
}
/**
 * REMAR CLASSIQUE (Symfony 16) expose les reseaux chauffage sous
 * « INFORMATION GENERALE CHAUFFERIE / Réseaux / Réseau 1..5 ».
 * Les mêmes noms existent dans la production de froid de METRA : la
 * sous-catégorie « Réseaux » ne suffit PAS à désambiguïser, seule la
 * catégorie métier distante permet de décider sans deviner.
 */
function scopeRemarNumberedNetworkCandidates(matches, criterionKey, categoryName, subCategoryName) {
  if(!/^reseau [1-5]$/.test(criterionKey)) return matches;
  const heating=matches.filter(c=>c.panelId==='p-remar-reseaux');
  const cooling=matches.filter(c=>c.panelId==='p-remar-froid');
  if(!heating.length||!cooling.length)return matches;
  const category=normalize(categoryName);
  const section=normalize(subCategoryName);
  if(/(?:^| )(?:chaufferie|chauffage)(?: |$)/.test(category) ||
    section==='reseaux chauffage')return heating;
  if(/(?:^| )(?:froid|climatisation)(?: |$)/.test(category) ||
    section==='reseaux froid')return cooling;
  // Ne pas choisir au score une case frigorifique pour un chauffage.
  return [];
}
/**
 * Symfony publishes identical three site criteria in two distinct REMAR
 * categories: INFORMATION GÉNÉRALE CHAUFFERIE and INFORMATION GÉNÉRALE
 * PRODUCTION FROID. Their subcategory ("Informations du site") and name
 * are insufficient to determine which SQLite field owns the observation.
 *
 * Only the explicit *server category* may choose p-infos vs p-remar-froid.
 * Unknown/mixed category: return no candidate instead of silently putting
 * chaufferie data into cold (or vice-versa).
 * Keep this restriction limited to the three verified REMAR duplicates.
 */
const REMAR_DUPLICATED_SITE_CRITERIA=new Set([
  'type de regulation','situation','accessibilite',
]);
function scopeRemarSiteCandidates(matches, criterionKey, categoryName) {
  if(!REMAR_DUPLICATED_SITE_CRITERIA.has(criterionKey) ||
     !matches.some(c=>c.panelId==='p-infos') ||
     !matches.some(c=>c.panelId==='p-remar-froid'))return matches;
  const category=normalize(categoryName);
  const isHeating=/(?:^| )(?:chaufferie|chauffage)(?: |$)/.test(category);
  const isCooling=/(?:^| )(?:froid|frigorifique)(?: |$)/.test(category);
  if(isHeating===isCooling)return [];
  const owner=isCooling?'p-remar-froid':'p-infos';
  return matches.filter(c=>c.panelId===owner);
}
function scopeRemarCandidates(matches, criterionKey, categoryName, subCategoryName) {
  return scopeRemarSiteCandidates(
    scopeRemarNumberedNetworkCandidates(matches,criterionKey,categoryName,subCategoryName),
    criterionKey,categoryName
  );
}
function findCandidate(candidates, criterion, categoryName, subCategoryName) {
  const key = normalize(criterion?.nom);
  if (!key) return null;
  const exact = candidates.filter((candidate) => candidate.key === key);
  // Priorité aux clés exactes. En leur absence, seuls les alias explicites
  // sont autorisés : jamais de rapprochement flou ou arbitraire.
  const matches = exact.length ? exact : candidates.filter((candidate) => candidate.aliases?.includes(key));
  const scoped=scopeRemarCandidates(matches,key,categoryName,subCategoryName);
  if (!scoped.length) return null;
  const ranked = scoped.map((candidate) => ({ candidate, score: candidateScore(candidate, criterion, categoryName, subCategoryName) }))
    .sort((a, b) => b.score - a.score);
  if (ranked.length === 1 || ranked[0].score > ranked[1].score) return ranked[0].candidate;
  const same = ranked.filter((r) => r.score === ranked[0].score);
  const identity = new Set(same.map((r) => `${r.candidate.sectionCode}||${r.candidate.cle}||${r.candidate.type}`));
  return identity.size === 1 ? same[0].candidate : null;
}

export function inspectIntranetCriterionCandidate(localTrameId, criterion, categoryName, subCategoryName, remoteTrame = null) {
  if (isMiniChaufferie(remoteTrame)) {
    const target = miniChaufferieCriterionTarget(remoteTrame, categoryName, subCategoryName, criterion);
    return { resolved: target, candidates: target ? [target] : [] };
  }
  const candidates = buildStaticCandidates(localTrameId, remoteTrame);
  const key = normalize(criterion?.nom);
  const exact = candidates.filter((candidate) => candidate.key === key);
  const matches = exact.length ? exact : candidates.filter((candidate) => candidate.aliases?.includes(key));
  const scoped=scopeRemarCandidates(matches,key,categoryName,subCategoryName);
  const ranked = scoped.map((candidate) => ({
    panelId: candidate.panelId,
    section: candidate.section,
    sectionCode: candidate.sectionCode,
    cle: candidate.cle,
    type: candidate.type,
    score: candidateScore(candidate, criterion, categoryName, subCategoryName),
  })).sort((a, b) => b.score - a.score);
  const resolved = findCandidate(candidates, criterion, categoryName, subCategoryName);
  return {
    resolved: resolved ? { panelId: resolved.panelId, section: resolved.section, sectionCode: resolved.sectionCode, cle: resolved.cle, type: resolved.type } : null,
    candidates: ranked,
  };
}

const NETWORK_COLUMNS = Object.freeze({
  't ext c': 't_ext_c', 't ext': 't_ext_c', 'temperature exterieure': 't_ext_c',
  'temperature exterieure c': 't_ext_c',
  't dep c': 't_dep_c', 't dep': 't_dep_c', 'temperature depart': 't_dep_c',
  'temperature depart c': 't_dep_c',
  'temperature depart ecs': 't_dep_c', 'temperature depart ecs c': 't_dep_c',
  'temperature retour ecs': 't_retour_ecs_c', 'temperature retour ecs c': 't_retour_ecs_c',
  'temperature de stockage ecs': 't_stockage_ecs_c', 'temperature stockage ecs': 't_stockage_ecs_c',
  'temperature de stockage ecs c': 't_stockage_ecs_c', 'temperature stockage ecs c': 't_stockage_ecs_c',
  'nom reseau': 'nom_reseau', 'nom du reseau': 'nom_reseau',
  'courbe de chauffe': 'courbe_de_chauffe', tnc: 'tnc',
  'consigne et programme horaire': 'consigne_programme_horaire',
  'consigne programme horaire': 'consigne_programme_horaire',
});
function networkColumn(name) { return NETWORK_COLUMNS[normalize(name)] || null; }
// Sous REMAR V1, les paramètres d'un réseau peuvent rester dans la même
// case « Réseau n » que son nom : aucune courbe/TNC n'est jetée.
// Les métadonnées de visite utilisent déjà les IDs et la date du POST :
// elles ne doivent pas exiger un deuxième critère dans le tableau Symfony.
function remarVisitMetadataCovered(definition,mapping) {
  if(mapping?.panelId!=='p-infos'||mapping?.type!=='champ')return false;
  const field=definition?.ui?.panels?.[mapping.panelId]?.[mapping.section]
    ?.find(f=>f.cle===mapping.cle&&f.type===mapping.type);
  return ['client','site','local','type','dateVisite'].includes(field?.meta);
}

// Destination de repli autorisée uniquement lorsqu'elle est nommée
// explicitement « Réseaux de chauffage » (ou synonyme métier exact),
// de type texte, et unique dans le référentiel réellement reçu de Symfony.
function remarNetworkSummaryTarget(categories) {
  const names=new Set(['reseaux','reseaux de chauffage','reseau chauffage',
    'circuits de chauffage','reseaux chauffage']);
  const matches=[];
  for(const cat of categories||[])for(const sub of cat.sousCategories||[])
    for(const c of sub.criteres||[]) {
      const label=normalize(c.nom);
      const context=normalize(clean(cat.nom)+' '+clean(sub.nom));
      // « Réseaux » seul est insuffisant sans contexte chauffage/distribution.
      const contextOk=label!=='reseaux' || /reseau|chauffage|circuit|distribution/.test(context);
      if(c.avisApplicable!==true && names.has(label) && contextOk)
        matches.push({criterion:c,category:cat,subCategory:sub});
    }
  return matches.length===1?matches[0]:null;
}

function remarNetworkText(row,index) {
  const title=clean(row?.nom_reseau)||'Réseau '+index;
  const ecs=/\becs\b/i.test(title)&&/boucle|bouclage|retour|distribution/i.test(title);
  const attrs=(ecs
    ? [['t_dep_c','Température départ ECS','°C'],['t_retour_ecs_c','Température retour ECS','°C'],['t_stockage_ecs_c','Température de stockage ECS','°C']]
    : [['t_ext_c','T° extérieure','°C'],['t_dep_c','T° départ','°C'],
       ['courbe_de_chauffe','Courbe de chauffe',''],['tnc','TNC','°C'],
       ['consigne_programme_horaire','Consigne / programme','']])
    .filter(([field])=>meaningfulRemote(row?.[field])!==null)
    .map(([field,label,unite])=>label+' : '+clean(row[field])+(unite?' '+unite:''));
  return [title,...attrs].join('\n');
}
function fixedRegulation(name) { const n = normalize(name); return n === 'cascade chaudieres' || n === 'reseau ecs'; }
function isNetworkGroup(subCategory) {
  if (fixedRegulation(subCategory?.nom)) return false;
  const criteria = Array.isArray(subCategory?.criteres) ? subCategory.criteres : [];
  const count = criteria.filter((criterion) => networkColumn(criterion?.nom)).length;
  return count >= 2 || (count >= 1 && /^(circuit|reseau)(\s|$)/.test(normalize(subCategory?.nom)));
}
function cleanCounterLabel(value) { return normalize(String(value || '').replace(/\s*\([^)]*\)\s*$/, '')); }
function isMeterCandidate(candidate, capabilities) {
  return capabilities.meters && candidate?.type === 'champ' &&
    (candidate.numericIndex === true || candidate.meterSource === true ||
      (candidate.specialPanel && /^(index|compteur|pression)\b/.test(candidate.key)));
}
function isTemperatureCandidate(candidate) {
  return candidate?.temperature === true || /temperature/.test(candidate?.sectionKey || '');
}
// The technician may read energy meters in either kWh or MWh. Symfony's
// official REMAR destination is MWh. Keep the original number/unit unchanged
// in SQLite and convert ONLY the outgoing copy, without floating-point
// rounding, guessed units, or implicit regrouping with gas / ECS / water.
const REMAR_ENERGY_DESTINATION="Compteur d'énergie (MWh)";
function remarEnergyUnit(value) {
  const unit=normalize(value).replace(/\s/g,'');
  return unit==='mwh'||unit==='kwh'?unit:null;
}
function remarEnergyIndexToMWh(counter) {
  const unit=remarEnergyUnit(counter?.unite);
  if(!unit)return null;
  const raw=clean(counter?.valeur).replace(/[\s\u00a0\u202f]/g,'');
  if(!raw)return {valeur:raw,unite:'MWh'};
  // Strict decimal index (French comma or dot). Any units embedded in
  // the value, operators or malformed numbers remain supplemental notes.
  const match=/^([+-]?)(\d+)(?:[.,](\d+))?$/.exec(raw);
  if(!match)return null;
  if(unit==='mwh')return {valeur:raw,unite:'MWh'};
  const negative=match[1]==='-'?'-':'';
  const decimals=match[3]||'';
  const scale=decimals.length+3;
  const padded=(match[2]+decimals).padStart(scale+1,'0');
  const whole=padded.slice(0,-scale).replace(/^0+(?=\d)/,'');
  const fractional=padded.slice(-scale).replace(/0+$/,'');
  const value=whole+(fractional?','+fractional:'');
  return {valeur:(value==='0'?'':negative)+value,unite:'MWh'};
}
// REMAR extra counters can only occupy an official destination when their
// field and unit really agree. kWh becomes MWh in the outbound payload.
// Historical raw readings retain their local value and chosen unit.
function destinationCompteurRemar(counter, destinations) {
  const stated=clean(counter?.destination);
  const unit=normalize(clean(counter?.unite).replace(/[³]/g,'3')).replace(/\s/g,'');
  const volume=unit==='m3', energy=remarEnergyUnit(counter?.unite)!==null;
  if(destinations.includes(stated)) {
    if(stated===REMAR_ENERGY_DESTINATION && !energy)return null;
    return stated;
  }
  if(stated && stated!=='supplementaire')return null;
  const label=normalize(counter?.label);
  const matches=[];
  const push=(name,ok)=>{if(ok&&destinations.includes(name))matches.push(name);};
  push('Compteur Gaz (m³)',/\bgaz\b/.test(label)&&volume);
  push(REMAR_ENERGY_DESTINATION,/\b(energie|calorie|calorifique)\b/.test(label)&&energy);
  push('Compteur ECS (m³)',/\b(ecs|sanitaire)\b/.test(label)&&volume);
  push('Compteur appoint (m³)',/\bappoint\b/.test(label)&&volume);
  push('Compteur eau froide générale (m³)',
    /\beau\s+froide\s+generale\b/.test(label)&&volume);
  return matches.length===1?matches[0]:null;
}
function counterValue(counters, criterion, candidate) {
  const keys = new Set([cleanCounterLabel(criterion?.nom), cleanCounterLabel(candidate?.label), cleanCounterLabel(candidate?.cle)].filter(Boolean));
  // Destination explicite (migration 045) prioritaire : un compteur renommé
  // reste rattaché à son critère ; « supplementaire » n'est jamais envoyé.
  // Sans destination, la correspondance historique par libellé s'applique.
  const exact = counters.filter((counter) => {
    const destination = String(counter?.destination || '').trim();
    if (destination) return destination !== 'supplementaire' && destination === candidate?.cle;
    return keys.has(cleanCounterLabel(counter.label));
  });
  if (exact.length === 1) return { status: 'matched', value: exact[0].valeur };
  if (exact.length === 0) return { status: 'missing', value: null };
  // Plusieurs compteurs du même type : une seule cellule, une ligne
  // « nom : index unité » par compteur (lignes sans index ignorées).
  return { status: 'matched', value: formaterReleves(exact) || null };
}

// MINI names the destination unit explicitly. Keep the actual meter family
// and unit: in particular an oil tank is never a gas meter in cubic metres.
// Unsupported readings remain labelled complementary notes below.
function miniCounterValue(counters, criterion, candidate, consumed) {
  const keys = new Set([criterion?.nom, candidate.label, candidate.cle]
    .map(cleanCounterLabel).filter(Boolean));
  const matched = counters.filter(counter => {
    const destination = clean(counter.destination);
    return destination ? destination === candidate.cle : keys.has(cleanCounterLabel(counter.label));
  });
  const accepted = [];
  for (const counter of matched) {
    if (candidate.requiresVolumeUnit && /\b(fioul|fuel|mazout|cuve)\b/.test(normalize(counter.label))) continue;
    // Older ICPE rows omit unite but have an exact typed destination such as
    // "Index compteur alimentation EF ECS (m³)". That destination supplies
    // its declared unit; the mixed gas/oil destination cannot do so.
    const declaredUnit = clean(counter.unite) ||
      (clean(counter.destination) === candidate.cle && !candidate.requiresVolumeUnit ? candidate.unit : '');
    const unit = normalize(declaredUnit.replace(/³/g, '3')).replace(/\s/g, '');
    let outgoing = null;
    if (candidate.unit === 'MWh') {
      if (unit === 'mwh') outgoing = { ...counter, unite: 'MWh' };
      else if (unit === 'kwh') {
        const converted = remarEnergyIndexToMWh({ ...counter, unite: declaredUnit });
        if (converted) outgoing = { ...counter, ...converted };
      }
    } else if (unit === 'm3') outgoing = { ...counter, unite: 'm³' };
    if (!outgoing) continue;
    consumed.add(counter);
    accepted.push(outgoing);
  }
  return accepted.length === 1 ? accepted[0].valeur : formaterReleves(accepted) || null;
}

function preserveMiniComplement(fields, controls, counters, networks, measurePoints, used, candidates, issues) {
  const groups = new Map();
  const labels = new Map(candidates.flatMap(candidate =>
    (candidate.storageCodes || [candidate.sectionCode]).map(code => [code, candidate.section])));
  const add = (section, value) => {
    if (!groups.has(section)) groups.set(section, []);
    groups.get(section).push(value);
  };
  for (const field of fields) {
    const key = `${field.section_code}||${field.cle}`;
    if (!used.champs.has(key) && !isVisitTimeKey(field.cle) && meaningfulRemote(field.valeur) !== null)
      add(labels.get(field.section_code) || field.section_code, `${field.cle} : ${field.valeur}`);
  }
  for (const control of controls) {
    const key = `${control.section_code}||${control.cle}`;
    if (used.controles.has(key)) continue;
    const parts = [];
    if (meaningfulRemote(control.avis) !== null) parts.push(`Avis : ${control.avis}`);
    if (meaningfulRemote(control.commentaire) !== null) parts.push(`Observation : ${control.commentaire}`);
    if (parts.length) add(labels.get(control.section_code) || control.section_code,
      `${control.cle}\n${parts.join('\n')}`);
  }
  for (const counter of counters) {
    if (used.counters.has(counter) || meaningfulRemote(counter.valeur) === null) continue;
    add('Compteurs complémentaires', [
      clean(counter.label) || 'Compteur', `Index : ${counter.valeur}`,
      `Unité : ${clean(counter.unite) || 'non renseignée'}`,
      `Destination METRA : ${clean(counter.destination) || 'non renseignée'}`,
    ].join('\n'));
  }
  const columns = [
    ['nom_reseau', 'Nom'], ['t_ext_c', 'T° extérieure (°C)'], ['t_dep_c', 'T° départ (°C)'],
    ['t_retour_ecs_c', 'T° retour ECS (°C)'], ['t_stockage_ecs_c', 'T° stockage ECS (°C)'],
    ['courbe_de_chauffe', 'Courbe de chauffe'], ['tnc', 'TNC'],
    ['consigne_programme_horaire', 'Consigne et programme horaire'],
  ];
  for (const [index, network] of networks.entries()) {
    const sent = used.networks.get(network) || new Set();
    const lines = columns.filter(([key]) => !sent.has(key) && meaningfulRemote(network[key]) !== null)
      .map(([key, label]) => `${label} : ${network[key]}`);
    if (lines.length) add('Réseaux complémentaires',
      [`Réseau ${index + 1} · ${clean(network.nom_reseau)}`, ...lines].join('\n'));
  }
  // Individual readings keep their labels and units even when no MINI
  // criterion exists for that measurement family (primary loop, pH, etc.).
  for (const point of measurePoints) {
    if (meaningfulRemote(point.valeur) !== null)
      add('Relevés individuels METRA', `${clean(point.libelle) || 'Mesure'} : ${point.valeur} ${clean(point.unite)}`.trim());
  }
  for (const [section, lines] of groups)
    preserveFreeText(issues, `Complément MINI-CHAUFFERIE / ${section}`, lines.join('\n\n'));
  issues.miniSupplementalSections = groups.size;
}

function applicableAvis(value, issues, path) {
  const current = nullable(value);
  // Règle de transmission demandée : un avis vide devient S.O sur le fil
  // Intranet uniquement, tandis que la base METRA conserve son état vide.
  // Tout avis explicitement saisi (dont N.V, N.R, S.O et N.S) reste inchangé.
  if (current == null) return 'S.O';
  if (!INTRANET_AVIS.includes(current)) {
    issues.push(`${path} : avis « ${current} » invalide (${INTRANET_AVIS.join(', ')}).`);
    return null;
  }
  return current;
}
function remoteNetworkKey(categoryId, subCategoryId) { return `${clean(categoryId)}:${clean(subCategoryId)}`; }
function numberedNetwork(name) {
  const match = normalize(name).match(/^(?:reseau|circuit) (?:n |no |numero )?([1-9]\d*)$/);
  return match ? Number(match[1]) : null;
}
function mapNetworksToRemoteGroups(networks, groups, provenanceRows, issues, capacity = 0) {
  const assignments = new Map();
  if (!networks.length) return assignments;
  const used = new Set();
  const groupKey = group => remoteNetworkKey(group.category?.id, group.subCategory?.id);
  const slotNumber = group => numberedNetwork(group.subCategory?.nom) ?? numberedNetwork(group.category?.nom);
  const slots = new Map();
  const duplicateSlots = new Set();
  for (const group of groups) {
    const categoryNumber = numberedNetwork(group.category?.nom);
    const subCategoryNumber = numberedNetwork(group.subCategory?.nom);
    if (categoryNumber !== null && subCategoryNumber !== null && categoryNumber !== subCategoryNumber)
      issues.push(`Réseau : les numéros de catégorie ${categoryNumber} et de sous-catégorie ${subCategoryNumber} se contredisent dans la trame Intranet.`);
    const number = slotNumber(group);
    if (number === null || (capacity > 0 && number > capacity)) continue;
    if (slots.has(number)) {
      duplicateSlots.add(number);
      issues.push(`Réseau ${number} : plusieurs cases Intranet portent ce numéro. Actualise la trame de ce local.`);
    } else slots.set(number, group);
  }
  const put = (group, rows) => {
    assignments.set(groupKey(group), rows);
    rows.forEach(row => used.add(String(row.id)));
  };
  const provenanceByRemote = new Map();
  for (const row of provenanceRows || []) {
    let details = null;
    try { details = JSON.parse(row.details_json || 'null'); } catch {}
    const key = remoteNetworkKey(details?.remoteCategoryId, details?.remoteSubCategoryId);
    if (key === ':') continue;
    if (!provenanceByRemote.has(key)) provenanceByRemote.set(key, []);
    provenanceByRemote.get(key).push(String(row.entite_id));
  }
  for (const group of groups) {
    const key = remoteNetworkKey(group.category?.id, group.subCategory?.id);
    const ids = [...new Set(provenanceByRemote.get(key) || [])];
    const matches = networks.filter((network) => ids.includes(String(network.id)));
    if (matches.length === 1 && !used.has(String(matches[0].id))) put(group, matches);
    else if (matches.length === 1) issues.push(`Réseau « ${clean(matches[0].nom_reseau)} » : la référence Intranet désigne plusieurs cases.`);
    else if (matches.length > 1) issues.push(`Réseau « ${clean(group.subCategory?.nom) || key} » : plusieurs réseaux locaux portent la même référence Intranet.`);
  }
  for (const group of groups) {
    const key = remoteNetworkKey(group.category?.id, group.subCategory?.id);
    if (assignments.has(key)) continue;
    const expectedName = normalize(group.subCategory?.nom);
    const expectedNumber = slotNumber(group);
    const matches = networks.filter((network) => !used.has(String(network.id)) &&
      (normalize(network.nom_reseau) === expectedName ||
        (expectedNumber !== null && numberedNetwork(network.nom_reseau) === expectedNumber)));
    const sameNameGroups = expectedNumber === null ? groups.filter(other =>
      !assignments.has(groupKey(other)) && normalize(other.subCategory?.nom) === expectedName) : [];
    if (matches.length && sameNameGroups.length > 1)
      issues.push(`Réseau « ${clean(group.subCategory?.nom)} » : plusieurs groupes Intranet portent le même nom, sans référence d'origine permettant de les distinguer.`);
    else if (matches.length === 1) put(group, matches);
    else if (matches.length > 1) issues.push(`Réseau « ${clean(group.subCategory?.nom) || key} » : plusieurs noms de réseaux locaux correspondent.`);
  }
  // « Réseau 1…6 » désigne les cases du modèle, pas les noms que le
  // technicien donne aux circuits dans Températures. Après les identités
  // et noms explicites, remplir les cases libres dans l'ordre METRA
  // (requête ORDER BY ordre,id), indépendamment de l'ordre reçu de l'API.
  // Un trou ou un doublon coupe cette série : ne pas décaler une valeur
  // vers une autre case pour masquer une préparation incomplète.
  for (let number = 1; slots.has(number) && !duplicateSlots.has(number); number++) {
    const group = slots.get(number);
    if (assignments.has(groupKey(group))) continue;
    const row = networks.find(network => !used.has(String(network.id)) && numberedNetwork(network.nom_reseau) === null);
    if (row) put(group, [row]);
  }
  const completeSlots = capacity > 0 && Array.from({length: capacity}, (_, i) => i + 1)
    .every(number => slots.has(number) && !duplicateSlots.has(number));
  if (completeSlots) {
    const last = slots.get(capacity), key = groupKey(last);
    const extra = networks.filter(network => !used.has(String(network.id)) &&
      (numberedNetwork(network.nom_reseau) === null || numberedNetwork(network.nom_reseau) > capacity));
    // Comme dans Excel et RCU, le surplus partage la dernière case
    // officielle, avec un nom pour chaque ligne de chaque paramètre.
    if (extra.length) put(last, [...(assignments.get(key) || []), ...extra]);
  }
  const remainingGroups = groups.filter(group => !assignments.has(groupKey(group)));
  let remainingNetworks = networks.filter(network => !used.has(String(network.id)));
  // Un groupe métier non numéroté conserve le comportement historique :
  // seule une dernière paire unique peut être résolue sans nom commun.
  if (remainingNetworks.length === 1 && remainingGroups.length === 1 && slotNumber(remainingGroups[0]) === null) {
    put(remainingGroups[0], remainingNetworks);
    remainingNetworks = [];
  }
  if (remainingNetworks.length) {
    issues.push(`${remainingNetworks.length} réseau(x) METRA ne peuvent pas être rattachés sans ambiguïté à la trame Intranet : ${remainingNetworks.map(row => clean(row.nom_reseau) || 'sans nom').join(', ')}. Actualise la trame de ce local ; les réseaux restent conservés dans la visite.`);
  }
  return assignments;
}

/**
 * RCU : les cases "Réseau 1..6" sont des emplacements, pas des noms de
 * réseaux locaux. Les correspondances se font par numéro d'emplacement
 * explicite dans le référentiel Symfony, puis par ordre du réseau METRA.
 * Un identifiant Symfony de provenance valide reste prioritaire.
 */
const RCU_SLOT_COLUMNS=Object.freeze([
  ['nom_reseau','Nom du réseau'],['t_ext_c','T° extérieure (°C)'],
  ['t_dep_c','T° départ (°C)'],['courbe_de_chauffe','Courbe de chauffe'],
  ['tnc','TNC'],['consigne_programme_horaire','Consigne / programme horaire'],
  ['t_retour_ecs_c','Température retour ECS (°C)'],
  ['t_stockage_ecs_c','Température de stockage ECS (°C)'],
]);
function rcuSlotNumber(name,max) {
  const n=numberedNetwork(name);
  return n!==null && n>=1 && n<=max ? n : null;
}
function rcuFullNetwork(network,index) {
  const lines=['Réseau '+index+' : '+(clean(network.nom_reseau)||'Sans nom')];
  for(const [key,title] of RCU_SLOT_COLUMNS.slice(1))
    if(meaningfulRemote(network[key])!==null)lines.push(title+' : '+clean(network[key]));
  return lines.join('\n');
}
function rcuColumnText(rows,column,slot) {
  if(!rows.length)return null;
  if(rows.length===1)return rows[0][column];
  return rows.map((r,i)=>'Réseau '+(slot+i)+' ('+(clean(r.nom_reseau)||'sans nom')+
    ') : '+(meaningfulRemote(r[column])??'/')).join('\n');
}
function networkGroupColumnText(rows,column,slot,group) {
  const present = new Set((group?.criteres || []).map(criterion => networkColumn(criterion.nom)).filter(Boolean));
  const groupName = normalize(group?.nom);
  const label = (row, index) => 'Réseau '+(slot+index)+' ('+(clean(row.nom_reseau)||'sans nom')+')';
  // Certains référentiels ne publient que les températures du réseau.
  // Dans ce cas, garder son nom avec la mesure au lieu de l'effacer lors
  // du rattachement à une simple case numérotée.
  const value = !present.has('nom_reseau') && rows.some(row => normalize(row.nom_reseau) !== groupName)
    ? rows.map((row,index) => label(row,index)+' : '+(meaningfulRemote(row[column]) ?? '/')).join('\n')
    : rcuColumnText(rows,column,slot);
  const anchor = RCU_SLOT_COLUMNS.find(([key]) => present.has(key))?.[0];
  if (column !== anchor) return value;
  // Tous les champs saisis doivent survivre à un groupe API partiel,
  // notamment retour/stockage ECS, courbe, TNC et horaires. Conserver les
  // paramètres non publiés comme lignes identifiées dans une case réseau
  // réellement existante, sans ajouter d'identifiant ni modifier SQLite.
  const extra = rows.flatMap((row,index) => RCU_SLOT_COLUMNS
    .filter(([key]) => key !== 'nom_reseau' && !present.has(key) && meaningfulRemote(row[key]) !== null)
    .map(([key,title]) => label(row,index)+' · '+title+' : '+clean(row[key])));
  return extra.length ? [meaningfulRemote(value) ?? '/', ...extra].join('\n') : value;
}
function rcuNetworkPlan(networks,groups,categories,provenanceRows,max,issues) {
  const rows=networks||[], capacity=Number(max)||6;
  const slots=new Map(),groupRows=new Map(),directRows=new Map(),used=new Set();
  const groupKeys=new Set(groups.map(g=>remoteNetworkKey(g.category?.id,g.subCategory?.id)));
  const issue=message=>issues.push('Réseau de chaleur : '+message);
  const groupKey=g=>remoteNetworkKey(g.category?.id,g.subCategory?.id);
  const directKey=(c,s,k)=>remoteNetworkKey(c.id,s.id)+':'+clean(k.id);

  for(const group of groups) {
    const number=rcuSlotNumber(group.subCategory?.nom,capacity) ??
      rcuSlotNumber(group.category?.nom,capacity);
    if(!number)continue;
    if(slots.has(number))issue('doublon de groupe Réseau '+number+' dans le référentiel Intranet.');
    else slots.set(number,{type:'group',group});
  }
  for(const category of categories||[])for(const sub of category.sousCategories||[]){
    if(groupKeys.has(remoteNetworkKey(category.id,sub.id)))continue;
    for(const criterion of sub.criteres||[]){
      const number=rcuSlotNumber(criterion.nom,capacity);
      if(!number||criterion.avisApplicable===true)continue;
      if(slots.has(number))issue('plusieurs critères pour la case Réseau '+number+'.');
      else {
        slots.set(number,{type:'direct',category,sub,criterion});
        // Une case existante sans réseau local reste un critère valide
        // envoyé comme "/" et non une erreur de champ METRA manquant.
        directRows.set(directKey(category,sub,criterion),[]);
      }
    }
  }

  const provenance=new Map();
  for(const row of provenanceRows||[]){
    let details;try{details=JSON.parse(row.details_json||'null')}catch{}
    const key=remoteNetworkKey(details?.remoteCategoryId,details?.remoteSubCategoryId);
    if(key===':')continue;
    if(!provenance.has(key))provenance.set(key,new Set());
    provenance.get(key).add(String(row.entite_id));
  }
  const put=(number,networksForSlot)=>{
    const target=slots.get(number);
    if(!target||!networksForSlot?.length)return;
    const key=target.type==='group'?groupKey(target.group):
      directKey(target.category,target.sub,target.criterion);
    (target.type==='group'?groupRows:directRows).set(key,networksForSlot);
    networksForSlot.forEach(row=>used.add(String(row.id)));
  };
  const keyFor=(target)=>target.type==='group'?groupKey(target.group):
    directKey(target.category,target.sub,target.criterion);

  // Une association d'origine est plus fiable qu'une position.
  for(const [n,target] of [...slots.entries()].sort((a,b)=>a[0]-b[0])){
    if(target.type!=='group')continue;
    const ids=provenance.get(groupKey(target.group))||new Set();
    const matches=rows.filter(row=>ids.has(String(row.id)));
    if(matches.length>1)issue('plusieurs réseaux locaux associés au groupe Réseau '+n+'.');
    else if(matches.length===1){
      if(used.has(String(matches[0].id)))issue('le même réseau est associé à plusieurs cases.');
      else put(n,matches);
    }
  }
  // "Chauffage bâtiment A" peut remplir la case Réseau 1 sans porter le nom
  // littéral "Réseau 1". L'ordre enregistré de la liste METRA est la règle.
  for(const [n,target] of [...slots.entries()].sort((a,b)=>a[0]-b[0])){
    const key=keyFor(target), map=target.type==='group'?groupRows:directRows;
    if((map.get(key)||[]).length)continue;
    const row=rows[n-1];
    if(!row||used.has(String(row.id)))continue;
    const explicit=numberedNetwork(row.nom_reseau);
    if(explicit!==null&&explicit!==n){
      issue('« '+clean(row.nom_reseau)+' » est incompatible avec la case numéro '+n+'.');
      continue;
    }
    put(n,[row]);
  }

  // Au-delà des six emplacements déclarés, réseau 7+ après réseau 6, dans
  // la même case, avec une ligne distincte et le nom pour chaque valeur.
  if(rows.length>capacity && slots.has(capacity)){
    const last=slots.get(capacity);
    const map=last.type==='group'?groupRows:directRows,key=keyFor(last);
    const current=map.get(key)||[];
    const extra=rows.slice(capacity).filter(row=>!used.has(String(row.id)));
    if(!current.length)issue('case Réseau '+capacity+' introuvable pour les réseaux supplémentaires.');
    else if(extra.length){map.set(key,[...current,...extra]);extra.forEach(r=>used.add(String(r.id)));}
  }

  // Compatibilité des groupes non numérotés : uniquement par identité API ou
  // nom exact, jamais par une permutation arbitraire.
  for(const group of groups){
    const key=groupKey(group);
    if(groupRows.has(key))continue;
    const label=normalize(group.subCategory?.nom);
    const matches=rows.filter(row=>!used.has(String(row.id)) &&
      (provenance.get(key)?.has(String(row.id))||normalize(row.nom_reseau)===label));
    if(matches.length===1){groupRows.set(key,matches);used.add(String(matches[0].id));}
    else if(matches.length>1)issue('plusieurs réseaux candidats pour « '+clean(group.subCategory?.nom)+' ».');
  }
  const remaining=rows.filter(row=>!used.has(String(row.id)));
  if(remaining.length){
    const valid=[...slots.keys()].sort((a,b)=>a-b);
    issue(remaining.length+' réseau(x) sans emplacement Intranet identifié ('+
      remaining.map(row=>clean(row.nom_reseau)||'sans nom').join(', ')+'). '+
      'Cases reconnues : '+(valid.length?valid.join(', '):'aucune')+
      '. Vérifie les intitulés du référentiel lié ; aucune valeur n’est déplacée en notes.');
  }
  return {groupRows,directRows};
}

async function frozenContext(db, visite) {
  const rows = await db.getAllAsync(`SELECT details_json,reference_externe,importe_le FROM provenances
    WHERE entite_type='visite' AND entite_id=? AND origine='api_symfony' ORDER BY importe_le DESC`, [visite.id]);
  let preparedContext = null;
  for (const row of rows || []) {
    try {
      const details = JSON.parse(row.details_json || 'null');
      if (details?.sourceType === 'imported_latest_visit') return { historical: true, details };
      // An explicit send-time destination must win over an older preparation
      // reference, including when SQLite timestamps fall in the same second.
      if (details?.sourceType === 'upload_binding') return { historical: false, details };
      if (details?.sourceType === 'preparation_visite' && !preparedContext) preparedContext = { historical: false, details };
    } catch {}
  }
  return preparedContext;
}

async function resolveRemoteClientId(db, visite, details, issues) {
  if (nullable(visite.api_remote_client_id)) return apiId(visite.api_remote_client_id, 'Client', issues);
  const remoteSiteId = nullable(details?.site?.id);
  if (!remoteSiteId) { issues.push('Client : site Intranet d’origine absent de la référence figée.'); return null; }
  const own = await db.getAllAsync(`
    SELECT cs.remote_client_id FROM api_client_site_links cs
    JOIN api_client_links c ON c.remote_client_id=cs.remote_client_id
    JOIN sites s ON s.id=?
    WHERE cs.remote_site_id=? AND c.local_client_id=s.client_id AND cs.remote_present=1`, [visite.site_id, remoteSiteId]);
  const rows = own.length === 1 ? own : await db.getAllAsync(
    `SELECT remote_client_id FROM api_client_site_links WHERE remote_site_id=? AND remote_present=1`, [remoteSiteId]);
  if (rows.length !== 1) { issues.push('Client : association Intranet ambiguë. Reprépare cette visite depuis le client Intranet.'); return null; }
  return apiId(rows[0].remote_client_id, 'Client', issues);
}

function sourceVisitId(visite, details, issues) {
  const raw = nullable(visite.api_source_remote_visit_id) ?? nullable(details?.derniereVisite?.id);
  if (raw == null) return null;
  return apiId(raw, 'Dernière visite source', issues);
}
function remoteTrameId(visite, details, issues) {
  return apiId(nullable(visite.api_remote_trame_id) ?? nullable(details?.trame?.id), 'Trame', issues);
}
function countRemoteCriteria(trame) {
  return (Array.isArray(trame?.categories) ? trame.categories : []).reduce((total, category) => {
    const subs = Array.isArray(category?.sousCategories) ? category.sousCategories : [];
    return total + subs.reduce((subtotal, subCategory) => subtotal + (Array.isArray(subCategory?.criteres) ? subCategory.criteres.length : 0), 0);
  }, 0);
}


/**
 * Symfony V1 a une seule case par critère : une collection de matériels ou
 * relevés de même rubrique devient un TEXTE multiligne, jamais plusieurs
 * critères avec le même identifiant distant. Les IDs restent en SQLite.
 * Les avis d'origines différentes restent visibles ligne par ligne.
 *
 * La matrice est tirée de REMAR_DETAIL (source multi-instance de la visite),
 * et non des « replacements » Excel limités à l'équipement de référence.
 */
function groupRemarDetailsForIntranet(projection, definition, issues, remoteTrame = null) {
  if(!Array.isArray(projection?.details)||!projection.details.length)return null;
  // A row being present in METRA's 141-field Excel definition does NOT
  // mean that this particular Symfony template publishes that criterion.
  // Verify CTA improvement slots against the actual frozen remote criteria,
  // including category and subcategory, before deciding to map or use notes.
  const official=mappingsForRemarRemote(definition,remoteTrame);
  const candidates=buildStaticCandidates('remar_v1',remoteTrame);
  const publishedEnergy=new Map();
  for(const category of remoteTrame?.categories||[])
    for(const sub of category?.sousCategories||[])
      for(const criterion of sub?.criteres||[]){
        const resolved=findCandidate(candidates,criterion,category.nom,sub.nom);
        if(resolved?.panelId==='p-remar-cta-energie'){
          const destination=[resolved.panelId,resolved.section,resolved.cle].join('||');
          publishedEnergy.set(destination,(publishedEnergy.get(destination)||0)+1);
        }
      }
  const mappings=new Map(official.filter(m=>m.panelId!=='p-remar-cta-energie' ||
    publishedEnergy.get([m.panelId,m.section,m.cle].join('||'))===1)
    .map(m=>[[m.panelId,m.section,m.cle].join('||'),m]));
  const parents=new Map(),children=new Map(),rows=[],groups=new Map();
  // The Excel reference may expose CTA improvements that Symfony does not.
  // Count per-key coverage when preserving per-equipment values in notes:
  // otherwise the later flat "replacements" pass reports false blockers.
  const preserved=new Set();
  issues.remarPreservedDynamicFields=preserved;
  const key=(p,s,c)=>[p,s,c].join('||');
  const has=row=>[row.valeur,row.avis,row.commentaire].some(v=>meaningfulRemote(v)!==null);
  const report=(label,reason)=>issues.push('REMAR / '+label+' : '+reason);
  const add=(p,s,c,entry)=>{
    const mapping=mappings.get(key(p,s,c));
    if(!mapping){
      // A dynamic measurement with no remote slot remains sendable as a
      // fully identified visit note, not as an invented official criterion.
      if (!entry.force && (p==='p-remar-releves' || p==='p-remar-cta-mesures') &&
          preserveRemarMeasurementInNotes(issues,{
            panel:p,section:s,cle:c,nom:entry.label,id:entry.id,
            unite:entry.unite,valeur:entry.valeur,avis:entry.avis,
            commentaire:entry.commentaire,
          })) return;
      report(entry.label,'aucune case officielle pour '+p+' / '+s+' / '+c);
      return;
    }
    if(!has(entry)&&!entry.force)return;
    const identity=key(p,s,c);
    if(!groups.has(identity))groups.set(identity,{mapping,entries:[]});
    groups.get(identity).entries.push(entry);
  };
  for(const line of projection.details) {
    const row={family:clean(line[0]),parentId:clean(line[2]),parentName:clean(line[1]),
      name:clean(line[3]),id:clean(line[4]),type:clean(line[5]),
      panel:clean(line[6]),section:clean(line[7]),cle:clean(line[8]),
      valeur:clean(line[9]),avis:clean(line[10]),commentaire:clean(line[11]),
      inherited:line[13]==='Historique à confirmer',unite:clean(line[14])};
    if(!row.id||!row.type)continue;
    if(row.type==='equipement'){
      if(row.cle==='Identité patrimoine')parents.set(row.id,{name:row.name,family:row.family});
      else rows.push(row);
    }else if(['filtre_cta','mesure_cta','reseau_froid','temperature_chaufferie'].includes(row.type)){
      const childKey=row.type+'||'+row.id;
      if(!children.has(childKey))children.set(childKey,{
        type:row.type,name:row.name,id:row.id,parentId:row.parentId,
        family:row.family,unite:row.unite,values:new Map()});
      if(row.cle!=='Type / presence')children.get(childKey).values.set(row.cle,row);
    }else if(has(row) && !row.inherited)report(row.name,'type de donnée supplémentaire non associé à un champ officiel');
  }

  // Le nom de chaque CTA reste vérifiable, même lorsqu'aucun champ
  // technique n'est renseigné sur la CTA supplémentaire.
  const cta=[...parents].filter(([,p])=>p.family==='cta');
  const vmc=[...parents].filter(([,p])=>p.family==='vmc');
  const froid=[...parents].filter(([,p])=>p.family==='froid');
  cta.forEach(([,p])=>add('p-remar-cta','Informations techniques',
    'Désignation CTA',{label:p.name,valeur:p.name,force:true,forceName:true}));
  if(vmc.length) {
    vmc.forEach(([,p])=>add('p-remar-vmc','Informations générales','Nombre de caissons',{
      label:p.name,valeur:'1',force:true,forceName:true}));
  }
  // Pour le froid, le champ Production froid porte déjà les observations
  // de chaque groupe ; si aucune n'existe, y préserver au moins son nom.
  for(const [id,p] of froid){
    const observed=rows.some(r=>r.id===id&&r.panel==='p-remar-froid'&&r.cle==='Production froid'&&!r.inherited&&has(r));
    if(!observed)add('p-remar-froid','Informations du site','Production froid',{
      label:p.name,valeur:'Équipement déclaré, production non renseignée',force:true,forceName:true});
  }

  for(const row of rows) {
    if(row.inherited||!has(row))continue;
    if(row.panel==='p-remar-vmc'&&row.cle==='Nombre de caissons')continue;
    if(row.panel==='p-remar-cta'&&row.cle==='Désignation CTA')continue;
    if(row.panel==='p-remar-froid'&&/^Réseau [1-9]\d*$/.test(row.cle))continue;
    const parent=parents.get(row.id);
    const label=parent?.name||row.name||row.id;
    if(!mappings.has(key(row.panel,row.section,row.cle))){
      const supplementaryPanels=['p-remar-releves','p-remar-cta-mesures','p-remar-cta-energie'];
      const saved=supplementaryPanels.includes(row.panel) &&
        preserveRemarMeasurementInNotes(issues,{
          panel:row.panel,section:row.section,cle:row.cle,
          nom:label,id:row.id,unite:row.unite,
          valeur:row.valeur,avis:row.avis,commentaire:row.commentaire,
        });
      if(saved)preserved.add(key(row.panel,row.section,row.cle));
      else report(label,'champ additionnel '+row.cle+' absent du modèle REMAR officiel');
      continue;
    }
    add(row.panel,row.section,row.cle,{...row,label});
  }

  const measureTargets={
    'air neuf':['Températures','Air neuf'],
    'apres recuperation':['Températures','Après récupération'],
    'recuperation':['Températures','Après récupération'],
    'batterie chaude':['Températures','Batterie chaude'],
    'batterie froide':['Températures','Batterie froide'],
    'batterie pre chauffage':['Températures','Batterie pré-chauffage'],
    'commentaires':['Températures','Commentaires'],
    'soufflage':['Températures','Soufflage'],
    'extraction reprise':['Températures','Extraction / Reprise'],
    'vitesse soufflage':['Variation de vitesse','Soufflage'],
    'vitesse extraction':['Variation de vitesse','Extraction / Reprise'],
    'consigne soufflage':['Consignes','Soufflage'],
    'consigne extraction':['Consignes','Extraction / Reprise'],
    'pression':['Consignes','Pression'],
  };
  const temperatureTargets={
    'primaire aller':'Primaire aller (°C)',
    'primaire retour':'Primaire retour (°C)',
    'chauffage aller':'Chauffage aller (°C)',
    'chauffage retour':'Chauffage retour (°C)',
    'ecs depart':'ECS départ (°C)','ecs bouclage':'ECS bouclage (°C)',
    'ecs stockage':'ECS stockage (°C)',
  };
  const counters=new Map();
  for(const item of children.values()) {
    const parent=parents.get(item.parentId);
    const label=parent?parent.name+' / '+item.name:item.name;
    const ordinalKey=item.parentId+'||'+item.type;
    const position=(counters.get(ordinalKey)||0)+1;
    counters.set(ordinalKey,position);
    const read=(cle)=>item.values.get(cle);
    const current=(cle)=>{const row=read(cle);return row&&!row.inherited?row:null;};
    const allowed=new Set();
    if(item.type==='filtre_cta'){
      const section='Filtre n°'+Math.min(position,3);
      const classe=current('Classe de filtration'),etat=current('Etat du filtre');
      allowed.add('Classe de filtration');allowed.add('Etat du filtre');
      if(isPublishedComplete(remoteTrame)) {
        for (const field of ['Pertes de charge (Pa)',"Seuil d'alarme (Pa)"]) {
          allowed.add(field);
          const reading=current(field);
          if(reading && has(reading)) add('p-remar-filtres',section,field,{...reading,label,unite:'Pa'});
        }
      }
      add('p-remar-filtres',section,'Type de filtre',{
        label,valeur:classe?.valeur||item.name,
        avis:classe?.avis,commentaire:classe?.commentaire,force:true});
      // An installed filter exists even if its inspection has not been
      // recorded. Publish the explicit empty state on the right named
      // filter instead of guessing from another filter or a past visit.
      add('p-remar-filtres',section,'Etat du filtre',{
        label,avis:etat?.avis,commentaire:etat?.commentaire,force:true});
    }else if(item.type==='mesure_cta'){
      const dest=measureTargets[normalize(item.name)];
      const v=current('Valeur');allowed.add('Valeur');
      if(dest) {
        if(v&&has(v))add('p-remar-cta-mesures',dest[0],dest[1],{...v,label,unite:item.unite});
      }else if(v&&has(v) && !preserveRemarMeasurementInNotes(issues,{
        panel:'p-remar-cta-mesures',section:'mesure_cta',cle:'Valeur',
        nom:label,id:item.id,unite:item.unite,
        valeur:v.valeur,avis:v.avis,commentaire:v.commentaire,
      }))report(label,'mesure supplémentaire sans destination précise dans la trame Symfony');
    }else if(item.type==='reseau_froid'){
      const section='Réseaux',field='Réseau '+Math.min(position,isPublishedComplete(remoteTrame)?5:3);
      const observations=[...item.values.values()].filter(r=>!r.inherited&&has(r))
        .map(r=>r.cle+' : '+[r.valeur,r.avis,r.commentaire].filter(Boolean).join(' / '));
      item.values.forEach((v,k)=>allowed.add(k));
      add('p-remar-froid',section,field,{
        label,valeur:item.name+(observations.length?' — '+observations.join(' ; '):''),force:true});
    }else if(item.type==='temperature_chaufferie'){
      const dest=temperatureTargets[normalize(item.name)];
      const v=current('Valeur');allowed.add('Valeur');
      if(dest && v && has(v))
        add('p-remar-releves','Température chaufferie',dest,{...v,label,unite:item.unite});
      else if(!dest && v && has(v) &&
        !preserveRemarMeasurementInNotes(issues,{
          panel:'p-remar-releves',section:'Température chaufferie',cle:'Valeur',
          nom:label,id:item.id,unite:item.unite,
          valeur:v.valeur,avis:v.avis,commentaire:v.commentaire,
        }))
        report(label,'température sans case officielle compatible');
    }
    for(const [cle,r] of item.values){
      if(!allowed.has(cle)&&!r.inherited&&has(r)){
        const isReading=item.type==='mesure_cta'||item.type==='temperature_chaufferie';
        if(!isReading || !preserveRemarMeasurementInNotes(issues,{
          panel:r.panel,section:r.section,cle,nom:label,id:item.id,unite:item.unite,
          valeur:r.valeur,avis:r.avis,commentaire:r.commentaire,
        }))report(label,'observation supplémentaire non rattachable : '+cle);
      }
    }
  }

  // A visit is publishable even when zero inspections have been performed.
  // Represent every actual CTA/control explicitly, including blanks, so a
  // verified CTA never silently supplies the opinion of a second CTA.
  // Nothing is written back to SQLite and past observations remain inherited.
  for(const [id,parent] of cta){
    for(const panel of (isPublishedComplete(remoteTrame)?['p-remar-cta']:['p-remar-cta','p-remar-cta-energie'])){
      for(const [section,items] of Object.entries(definition?.ui?.panels?.[panel]||{})){
        for(const item of items.filter(x=>x.type==='controle')){
          const target=key(panel,section,item.cle);
          if(!mappings.has(target))continue;
          const existing=groups.get(target)?.entries.some(x=>x.id===id);
          if(!existing)add(panel,section,item.cle,{
            id,label:parent.name,avis:'',commentaire:'',force:true,
          });
        }
      }
    }
  }

  const result=new Map();
  const escapeLine=value=>String(value??'').replace(/\\/g,'\\\\').replace(/\r\n|\r|\n|\u2028|\u2029/g,'\\n');
  const priority=['N.S','N.R','N.V','S','S.O'];
  const displayValue=e=>{
    const raw=e.valeur||(!e.valeur&&['N.R','N.V','S.O'].includes(e.avis)?e.avis:'');
    const unit=raw&&e.unite&&!['N.R','N.V','S.O'].includes(raw)?' '+e.unite:'';
    return raw+unit;
  };
  for(const [target,group] of groups){
    const {mapping,entries}=group;
    const family=mapping.panelId.includes('cta')||mapping.panelId==='p-remar-filtres'?'cta'
      :mapping.panelId==='p-remar-vmc'?'vmc'
      :mapping.panelId==='p-remar-froid'?'froid':null;
    const familyCount=family==='cta'?cta.length:family==='vmc'?vmc.length:family==='froid'?froid.length:0;
    const multiline=entries.length>1||familyCount>0||entries.some(e=>e.forceName===true);
    if(mapping.type==='controle'){
      // Missing avis/comments remain blank in METRA; only the outbound
      // representation shows [S.O] and / for each named equipment.
      // A non-empty *invalid* code must still fail closed.
      const valid=entries.filter(e=>['S','N.S','N.R','S.O','N.V'].includes(e.avis));
      for(const e of entries.filter(e=>e.avis && !['S','N.S','N.R','S.O','N.V'].includes(e.avis)))
        report(e.label+' / '+mapping.cle,'code avis inconnu');
      const explicit=priority.find(s=>valid.some(e=>e.avis===s))||null;
      const hasUnfilled=entries.some(e=>!e.avis);
      // Symfony V1 requires a wire status. An unassessed CTA/filter is
      // reported as S.O only in transport, never written back to SQLite.
      // Explicit N.S, N.R or N.V always wins over this empty-field fallback.
      const avis=hasUnfilled&&(!explicit||['S','S.O'].includes(explicit))?'S.O':explicit;
      const commentaire=multiline?entries.map(e=>{
        const status=e.avis||'S.O';
        if(/[\r\n]/.test(e.label)||e.label.includes(' : '))report(e.label,'nom ambigu pour le format multiligne');
        return e.label+' : ['+status+'] '+escapeLine(e.commentaire||'/');
      }).join('\n'):entries[0]?.commentaire||'';
      result.set(target,{type:'controle',avis,commentaire});
    }else{
      const value=multiline?entries.map(e=>{
        const v=displayValue(e);
        if(/[\r\n]/.test(e.label)||e.label.includes(' : '))report(e.label,'nom ambigu pour le format multiligne');
        return e.label+' : '+escapeLine(v||'/')+(e.commentaire?' — '+escapeLine(e.commentaire):'')+
          (e.avis&&v!==e.avis?' ['+e.avis+']':'');
      }).join('\n'):entries.length===1?displayValue(entries[0])+
        (entries[0].commentaire?' — '+entries[0].commentaire:''):'';
      result.set(target,{type:'champ',valeur:value});
    }
  }
  return result;
}

async function buildCriteria(db, visite, details, issues) {
  const remoteTrame = details?.trame;
  const categories = Array.isArray(remoteTrame?.categories) ? remoteTrame.categories : [];
  if (!categories.length) { issues.push('Trame Intranet : aucun critère de référence figé pour cette visite.'); return []; }
  const [candidates, fields, controls, networks, counters, networkProvenances, measurePoints] = await Promise.all([
    buildCandidates(db, visite, remoteTrame),
    db.getAllAsync(`SELECT section_code,cle,valeur FROM champs_visite WHERE visite_id=?`, [visite.id]),
    db.getAllAsync(`SELECT section_code,cle,avis,commentaire FROM controles_visite WHERE visite_id=?`, [visite.id]),
    db.getAllAsync(`SELECT * FROM reseaux WHERE visite_id=? ORDER BY ordre,id`, [visite.id]),
    db.getAllAsync(`SELECT * FROM compteurs WHERE visite_id=? ORDER BY id`, [visite.id]),
    db.getAllAsync(`SELECT p.entite_id,p.details_json FROM provenances p JOIN reseaux r ON r.id=p.entite_id WHERE p.entite_type='reseau' AND p.origine='api_symfony' AND r.visite_id=? ORDER BY p.importe_le DESC`, [visite.id]),
    db.getAllAsync(`SELECT libelle,valeur,unite FROM points_mesure_visite WHERE visite_id=? ORDER BY cree_le,id`, [visite.id]).catch(() => []),
  ]);
  const definition = obtenirTrame(visite.trame_id);
  const capabilities = mappingCapabilities(definition);
  const isMini = isMiniChaufferie(remoteTrame);
  if (isMini && definition?.id !== 'icpe_v1')
    issues.push('MINI-CHAUFFERIE : la visite doit conserver sa famille locale ICPE.');
  const miniUsed = { champs: new Set(), controles: new Set(), counters: new Set(), networks: new Map() };
  const heatSummaryEnabled = Boolean(definition?.excel?.heatNetwork?.summaryRows);
  const isRcuHeatNetwork = definition?.id === 'reseau_chaleur_v1' && heatSummaryEnabled;
  const heatRemarks = heatSummaryEnabled
    ? await db.getAllAsync('SELECT id,poste,prestation,perimetre FROM remarques WHERE visite_id=? ORDER BY cree_le,id', [visite.id])
    : [];
  // Une réserve générale/historique sans périmètre reste présente dans
  // visites[].remarques (buildRemarks ci-dessous). Elle n'entre pas dans
  // les 10 critères de synthèse Primaire/Secondaire : ne jamais lui inventer
  // un périmètre, mais ne pas bloquer son envoi pour ce seul motif.
  // Les critères inconnus, informations invalides ou perdues restent bloquants.
  const isTemperature = isTemperatureCandidate;
  const fieldMap = new Map(fields.map((row) => [`${row.section_code}||${row.cle}`, row.valeur]));
  const controlMap = new Map(controls.map((row) => [`${row.section_code}||${row.cle}`, row]));
  const visitTime = storedVisitTime(fields, candidates);
  let visitTimeTransmitted = false;
  // REMAR multi-instance: injecter seulement les fiches identifiees sans
  // ambiguite dans les anciennes destinations officielles. Les autres points
  // sont exposes dans l'annexe Excel mais NE DOIVENT PAS etre perdus lors d'un
  // envoi Intranet : bloquer cet envoi tant que Symfony ne fournit pas de route
  // structuree pour les instances supplementaires.
  const isRemar=(definition?.familyId || definition?.id)==='remar_v1';
  let remarGrouped=null;
  if (isRemar) {
    const remap = await construireRemarDynamiquePourRapport(visite.id,definition,{db});
    if (remap.hasDynamic) {
      // Une seule politique pour Excel et Intranet : aucun ancien champ plat
      // ne peut prendre la place d'une fiche CTA, VMC, froid ou température.
      for (const map of definition?.excel?.fieldMappings || []) {
        if (!remarDynamicOwnsMapping(map,remap)) continue;
        const key=`${map.sectionCode}||${map.cle}`;
        if (map.type==='controle') controlMap.set(key,{avis:null,commentaire:null});
        else fieldMap.set(key,null);
      }
      remarGrouped=groupRemarDetailsForIntranet(remap,definition,issues,remoteTrame);
      // Les avertissements de projection Excel « 2 CTA / 1 cellule » ne
      // s'appliquent plus si le détail est transmis sur plusieurs lignes.
      // Le regroupement vérifie indépendamment toutes les données rejetées.
      if(!remarGrouped) {
        for(const warning of [...remap.ambiguous,...remap.unsupported])
          issues.push('REMAR dynamique non transmissible sans perte : '+warning);
      }
      // Unfilled REMAR CTA/filter controls are not transmission errors.
      // The group serializer writes per-equipment [S.O] / on the wire,
      // without modifying local controls, comments or inherited readings.
      // All other structural and non-REMAR checks remain strict.
      const byOfficial = new Map(mappingsForRemarRemote(definition,remoteTrame)
        .map(m=>[[m.panelId,m.section,m.cle].join('||'),m]));
      for (const [key,value] of remap.replacements) {
        // This CTA improvement was transported as per-equipment visit notes:
        // do not re-inject the flat Excel reference or create a second blocker.
        if(issues.remarPreservedDynamicFields?.has(key))continue;
        const mapping = byOfficial.get(key);
        if (!mapping) {
          // An optional CTA improvement from a reference equipment is already
          // represented by an IDENTIFIED, per-equipment visit note. Do not
          // reject it again merely because the reference Excel has a cell.
          if(issues.remarPreservedDynamicFields?.has(key))continue;
          if([value?.valeur,value?.avis,value?.commentaire].every(v=>meaningfulRemote(v)===null))continue;
          issues.push(`REMAR : correspondance officielle introuvable pour ${key}.`);
          continue;
        }
        const storageKey = `${mapping.sectionCode}||${mapping.cle}`;
        const confirmed=value.inherited!==true;
        if (mapping.type==='controle') {
          controlMap.set(storageKey,{avis:confirmed?(value.avis??null):null,
            commentaire:confirmed?(value.commentaire??null):null});
        } else {
          fieldMap.set(storageKey,confirmed?(value.valeur??null):null);
        }
      }
      // Pour Symfony seulement : les lignes de toutes les CTA/caissons
      // écrasent la vue Excel centrée sur une seule référence.
      if(remarGrouped) {
        const byOfficial=new Map(mappingsForRemarRemote(definition,remoteTrame)
          .map(m=>[[m.panelId,m.section,m.cle].join('||'),m]));
        for(const [key,group] of remarGrouped){
          const mapping=byOfficial.get(key);
          if(!mapping){issues.push('REMAR : destination regroupée introuvable : '+key);continue;}
          const storage=mapping.sectionCode+'||'+mapping.cle;
          if(group.type==='controle')
            controlMap.set(storage,{avis:group.avis,commentaire:group.commentaire});
          else fieldMap.set(storage,group.valeur);
        }
      }
    }
  }
  const remoteNetworkGroups = capabilities.networks
    ? categories.flatMap(category=>(category.sousCategories||[])
      .filter(sub=>isMini
        ? (sub.criteres || []).some(c => miniChaufferieCriterionTarget(remoteTrame, category, sub, c)?.kind === 'network')
        : isNetworkGroup(sub)||(
          numberedNetwork(category.nom)!==null&&(sub.criteres||[]).some(c=>networkColumn(c.nom))))
      .map(subCategory=>({category,subCategory}))) : [];
  const remoteNetworkGroupKeys=new Set(remoteNetworkGroups.map(group=>
    remoteNetworkKey(group.category?.id,group.subCategory?.id)));
  // REMAR V1 représente ses réseaux dans cinq champs nommés « Réseau 1..5 »,
  // et non dans les sous-catégories de régulation ICPE/RCU. Ne jamais envoyer
  // ces cinq noms comme "/" ni exiger des groupes serveur inexistants.
  const remarFixedNetworks=isRemar && remoteNetworkGroups.length===0;
  const directRemarNetworkSlots=remarFixedNetworks ? categories.flatMap(cat=>
    (cat.sousCategories||[]).flatMap(sub=>(sub.criteres||[])
      .map(criterion=>findCandidate(candidates,criterion,cat.nom,sub.nom))
      .filter(candidate=>candidate?.panelId==='p-remar-reseaux' &&
        /^Réseau [1-5]$/.test(candidate.cle)))) : [];
  // Aucun doublon : un résumé n'est utilisable que si AUCUNE des cinq
  // cases du référentiel officiel n'est présente dans la trame distante.
  const remarNetworkSummary=remarFixedNetworks && directRemarNetworkSlots.length===0
    ? remarNetworkSummaryTarget(categories) : null;
  const rcuSlotCapacity=definition?.excel?.networks?.starts?.length||6;
  const rcuNetworkSlots=isRcuHeatNetwork
    ? rcuNetworkPlan(networks,remoteNetworkGroups,categories,
      networkProvenances,rcuSlotCapacity,issues) : null;
  const networkAssignments=!isRcuHeatNetwork&&capabilities.networks&&!remarFixedNetworks
    ? mapNetworksToRemoteGroups(networks,remoteNetworkGroups,networkProvenances,issues,
      isMini ? MINI_CHAUFFERIE_NETWORK_CAPACITY : definition?.excel?.networks?.starts?.length || (isRemar ? 5 : 0))
    : new Map();
  if (remarFixedNetworks && networks.length>0) {
    const remoteSlots=new Set(categories.flatMap(category=>
      (category.sousCategories||[]).flatMap(subCategory=>
        (subCategory.criteres||[]).map(criterion=>
          findCandidate(candidates,criterion,category.nom,subCategory.nom))
        .filter(candidate=>candidate?.panelId==='p-remar-reseaux')
        .map(candidate=>candidate.cle))));
    if(!remarNetworkSummary) {
      for (let i=0;i<Math.min(networks.length,5);i++) {
        if (!remoteSlots.has(`Réseau ${i+1}`))
          issues.push(`Réseau REMAR ${i+1} : aucun critère Intranet officiel correspondant à cette case.`);
      }
    }
    // Les réseaux 6+ partagent la cinquième case, en conservant chaque
    // numéro, nom et paramètre sur sa propre ligne. La taille est validée
    // par exactComment() avant l'envoi, sans troncature.

  }
  let countersForWire=counters;
  if(isRemar && counters.length){
    // Le texte d'un compteur sans destination peut encore être conservé en
    // annexe Excel, mais aucun critère de l'Intranet ne l'acceptera
    // automatiquement. Refus au lieu d'une suppression silencieuse.
    const destinations=mappingsForRemarRemote(definition,remoteTrame)
      .filter(m=>m.panelId==='p-remar-releves' && m.section==='Compteur')
      .map(m=>m.cle);
    countersForWire=counters.map(counter=>{
      let destination=destinationCompteurRemar(counter,destinations);
      let published=counter;
      if(destination===REMAR_ENERGY_DESTINATION){
        const converted=remarEnergyIndexToMWh(counter);
        if(!converted && meaningfulRemote(counter.valeur))destination=null;
        else if(converted)published={...counter,...converted};
      }
      if(meaningfulRemote(counter.valeur)&&!destination &&
        !preserveRemarMeasurementInNotes(issues,{
          panel:'p-remar-releves',section:'Compteur',cle:'Index',
          nom:clean(counter.label)||String(counter.id),id:counter.id,
          unite:counter.unite,valeur:counter.valeur,
          destination:counter.destination,
        }))
        issues.push('Compteur REMAR « '+(clean(counter.label)||counter.id)+
          ' » : destination Intranet ambiguë ou inconnue, conservation en notes indisponible.');
      // No mutation of the technician's value / unit in SQLite. An outgoing
      // MWh conversion is applied only to the temporary wire-level copy.
      return {...published,destination:destination||'supplementaire'};
    });
  }
  const result = [];
  const seenRemoteBranches = new Set();
  const seenSummaryTargets = new Set();
  const mappedLocalRemar = new Map();
  const seenMiniTargets = new Set();
  let ordinal = 0;
  for (const category of categories) {
    for (const subCategory of Array.isArray(category?.sousCategories) ? category.sousCategories : []) {
      const groupKey=remoteNetworkKey(category?.id,subCategory?.id);
      const networkGroup=capabilities.networks&&remoteNetworkGroupKeys.has(groupKey);
      const networkRows=!isRcuHeatNetwork&&networkGroup?networkAssignments.get(groupKey):null;
      const rcuGroupRows=isRcuHeatNetwork&&networkGroup
        ?(rcuNetworkSlots.groupRows.get(groupKey)||[]):[];
      const rcuGroupNumber=rcuSlotNumber(subCategory.nom,rcuSlotCapacity) ??
        rcuSlotNumber(category.nom,rcuSlotCapacity) ?? 1;
      for (const criterion of Array.isArray(subCategory?.criteres) ? subCategory.criteres : []) {
        const criterionName = clean(criterion?.nom) || criterion?.id || ordinal + 1;
        const categoryName = clean(category?.nom) || `catégorie ${category?.id || '?'}`;
        const subCategoryName = clean(subCategory?.nom) || `sous-catégorie ${subCategory?.id || '?'}`;
        const path = `Critère « ${criterionName} » [${categoryName} > ${subCategoryName}]`;
        const categorieId = apiId(category?.id, `${path} / catégorie`, issues);
        const sousCategorieId = apiId(subCategory?.id, `${path} / sous-catégorie`, issues);
        const critereId = apiId(criterion?.id, `${path} / identifiant`, issues);
        if (categorieId && sousCategorieId && critereId) {
          const remoteBranch = `${categorieId}:${sousCategorieId}:${critereId}`;
          if (seenRemoteBranches.has(remoteBranch)) issues.push(`${path} : branche Intranet dupliquée (${remoteBranch}). Actualise la préparation avant l’envoi.`);
          else seenRemoteBranches.add(remoteBranch);
        }
        const applicable = criterion?.avisApplicable === true;
        let avis = null;
        let commentaire = '/';
        const miniTarget = isMini
          ? miniChaufferieCriterionTarget(remoteTrame, category, subCategory, criterion) : null;
        const column = isMini ? (miniTarget?.kind === 'network' ? miniTarget.networkColumn : null)
          : networkGroup ? networkColumn(criterion?.nom) : null;
        const rcuDirectRows=rcuNetworkSlots?.directRows.get(groupKey+':'+clean(criterion?.id));
        const heatSummary=criterionResumeReseau(definition,criterion?.nom,category?.nom,subCategory?.nom);
        const candidate=column||heatSummary||rcuDirectRows?null:
          isMini ? miniTarget : findCandidate(candidates,criterion,category?.nom,subCategory?.nom);
        if (miniTarget) {
          const identity = miniTarget.kind === 'network'
            ? `network:${miniTarget.networkSlot}:${miniTarget.networkColumn}`
            : `${miniTarget.sectionCode}||${miniTarget.cle}`;
          if (seenMiniTargets.has(identity)) issues.push(`${path} : destination MINI-CHAUFFERIE dupliquée.`);
          seenMiniTargets.add(identity);
          if (miniTarget.kind !== 'composite') {
            const keys = miniChaufferieSourceKeys(miniTarget);
            if (!miniTarget.meterSource) keys.champs.forEach(key => miniUsed.champs.add(key));
            keys.controles.forEach(key => miniUsed.controles.add(key));
          }
        }
        const remarSummaryHere=remarNetworkSummary &&
          criterion===remarNetworkSummary.criterion &&
          category===remarNetworkSummary.category &&
          subCategory===remarNetworkSummary.subCategory;
        if(isRemar && candidate){
          const storage=[candidate.panelId,candidate.section,candidate.cle].join('||');
          const previous=mappedLocalRemar.get(storage);
          if(previous)issues.push(`REMAR : le point « ${candidate.cle} » (${candidate.panelId} / ${candidate.section}) est associé à plusieurs critères Intranet (${previous} et ${path}). Vérifie les IDs métier avant envoi.`);
          else mappedLocalRemar.set(storage,path);
        }

        if (heatSummary) {
          const semanticTarget = `${heatSummary.perimetre}:${heatSummary.categorie}`;
          if (seenSummaryTargets.has(semanticTarget)) {
            issues.push(`${path} : synthèse RCU « ${semanticTarget} » déjà mappée à un autre critère. Confirme les critères Intranet avant envoi.`);
          }
          seenSummaryTargets.add(semanticTarget);
          const summary = valueResumeReseau(heatRemarks, heatSummary);
          avis = applicable ? summary.avis : null;
          commentaire = exactComment(summary.commentaire, issues, `${path} / commentaire`);
        } else if (column) {
          if (isMini) for (const row of networkRows || []) {
            if (!miniUsed.networks.has(row)) miniUsed.networks.set(row, new Set());
            miniUsed.networks.get(row).add(column);
          }
          if (isRcuHeatNetwork && rcuGroupRows.length)
            commentaire=exactComment(networkGroupColumnText(rcuGroupRows,column,rcuGroupNumber,subCategory),
              issues,`${path} / commentaire`);
          else if(networkRows?.length) commentaire=exactComment(
            networkGroupColumnText(networkRows,column,numberedNetwork(subCategory.nom) ?? numberedNetwork(category.nom) ?? 1,subCategory),
            issues,`${path} / commentaire`);
          if(applicable) issues.push(`${path} : critère réseau déclaré avec avis, mapping non supporté sans ambiguïté.`);
        } else if (rcuDirectRows) {
          const start=rcuSlotNumber(criterion?.nom,rcuSlotCapacity)||1;
          commentaire=exactComment(rcuDirectRows.map((row,i)=>rcuFullNetwork(row,start+i)).join('\n\n'),
            issues,`${path} / commentaire`);
          if(applicable) issues.push(`${path} : case réseau texte déclarée avec avis.`);
        } else if (remarSummaryHere) {
          const selected=networks.length?networks:
            (definition?.excel?.fieldMappings||[])
              .filter(m=>m.panelId==='p-remar-reseaux'&&/^Réseau [1-9]\d*$/.test(m.cle))
              .map((m,i)=>({nom_reseau:fieldMap.get(m.sectionCode+'||'+m.cle),ordre:i+1}))
              .filter(row=>meaningfulRemote(row.nom_reseau)!==null);
          const lines=selected.map((network,index)=>
            'Réseau '+(index+1)+' : '+remarNetworkText(network,index+1));
          commentaire=exactComment(lines.join('\n')||null,issues,path+' / commentaire');
        } else if (!candidate) {
          issues.push(`${path} : aucun champ METRA correspondant de façon sûre.`);
        } else if (isMini && candidate.kind === 'composite') {
          const composite = miniChaufferieSiteComposite(fieldMap);
          composite.consumedKeys.forEach(key => miniUsed.champs.add(key));
          commentaire = exactComment(composite.value, issues, `${path} / commentaire`);
        } else if (isMini && candidate.meterSource) {
          const control = candidate.opinionSource
            ? candidateStoredValue(controlMap, candidate.opinionSource, issues, path) : null;
          if (applicable) avis = applicableAvis(control?.avis, issues, `${path} / avis`);
          const value = miniCounterValue(counters, criterion, candidate, miniUsed.counters);
          // An old flat index is only covered when it is identical to the
          // current meter reading. Otherwise keep it labelled in the notes.
          for (const key of miniChaufferieSourceKeys(candidate).champs)
            if (fieldMap.has(key) && clean(fieldMap.get(key)) === clean(value)) miniUsed.champs.add(key);
          const observation = clean(control?.commentaire);
          const numericOnly = /^[+-]?(?:\d+(?:[.,]\d+)?|[.,]\d+)\s*(?:[kM]?Wh|m[³3])?$/i.test(observation);
          // A numeric observation is not proof of a current meter reading.
          // Keep the text independently instead of resurrecting a deleted
          // index or silently discarding an observation typed in the control.
          if (numericOnly) preserveFreeText(issues, `${path} / observation du contrôle`, observation);
          commentaire = exactComment([...new Set([clean(value), numericOnly ? '' : observation])]
            .filter(Boolean).join('\n'), issues, `${path} / commentaire`);
        } else if (candidate.type === 'champ' && isVisitTimeKey(candidate.cle)) {
          // A real, matched Symfony time criterion already carries this value.
          // Explicit clearing stays empty even if an old control has an hour.
          const value = visitTime?.valeur ?? null;
          commentaire = exactComment(value, issues, `${path} / commentaire`);
          if (applicable) {
            const control = candidateStoredValue(controlMap, candidate, issues, path);
            avis = applicableAvis(control?.avis, issues, `${path} / avis`);
          }
          visitTimeTransmitted = true;
        } else if (isRemar && applicable && candidate.type==='champ') {
          // In Symfony, "avisApplicable=oui" is not proof that the METRA
          // storage field is a conformity control. Heating/cold "Situation"
          // and "Accessibilité", as well as counters and temperatures, are
          // legitimate text/measurement fields. Always preserve their actual
          // value in commentaire, even when Symfony also requires an avis.
          // Never manufacture S or N.S: an empty opinion is S.O only on
          // the outbound wire; the technical measurement remains untouched.
          const control=candidateStoredValue(controlMap,candidate,issues,path);
          avis=applicableAvis(control?.avis,issues,`${path} / avis`);
          let value;
          if(isMeterCandidate(candidate,capabilities)){
            const counter=counterValue(countersForWire,criterion,candidate);
            value=counter.status==='missing' && counters.length===0
              ?candidateStoredValue(fieldMap,candidate,issues,path):counter.value;
          }else{
            value=candidateStoredValue(fieldMap,candidate,issues,path);
            if(isTemperature(candidate))
              value=formaterTemperatureGroupee(candidate.cle,value,measurePoints);
          }
          commentaire=exactComment(meaningfulRemote(value) ?? control?.commentaire,
            issues,`${path} / commentaire`);
        } else if (applicable) {
          const control = candidateStoredValue(controlMap, candidate, issues, path);
          avis = applicableAvis(control?.avis, issues, `${path} / avis`);
          let temperature = control?.commentaire;
          if (isTemperature(candidate)) {
            // Les tuiles température/pH enregistrent la mesure dans champs_visite.
            // L'avis et l'observation du contrôle restent indépendants. Une
            // mesure effacée explicitement ne reprend pas un ancien chiffre.
            const codes = candidate.storageCodes || [candidate.sectionCode];
            const fieldKey = codes.map(code => code + '||' + candidate.cle).find(key => fieldMap.has(key));
            if (fieldKey) {
              const value = clean(fieldMap.get(fieldKey));
              const comment = clean(control?.commentaire);
              const numericOnly = /^[+-]?(?:\d+(?:[.,]\d+)?|[.,]\d+)\s*(?:°\s*C|pH)?$/i.test(comment);
              const measurement = formaterTemperatureGroupee(candidate.cle, value, measurePoints);
              temperature = numericOnly ? measurement : [measurement, comment].filter(Boolean).join('\n');
            } else temperature = formaterTemperatureGroupee(candidate.cle, control?.commentaire, measurePoints);
          }
          commentaire = exactComment(temperature, issues, `${path} / commentaire`);
        } else {
          let value;
          const remarNetworkSlot=remarFixedNetworks && candidate.panelId==='p-remar-reseaux'
            ? /^Réseau ([1-5])$/i.exec(String(candidate.cle||'')) : null;
          if (remarNetworkSlot && networks.length) {
            const slot=Number(remarNetworkSlot[1]);
            const selected=slot===5?networks.slice(4):networks.slice(slot-1,slot);
            value=selected.length===1?remarNetworkText(selected[0],slot):
              selected.length>1?selected.map((row,index)=>
                'Réseau '+(slot+index)+' : '+remarNetworkText(row,slot+index)).join('\n'):null;
          } else if (isMeterCandidate(candidate, capabilities)) {
            const counter = counterValue(isRemar ? countersForWire : counters, criterion, candidate);
            // Dans les panneaux spécialisés, l'index courant remplace
            // l'ancienne valeur de préremplissage. Les champs génériques
            // restent utilisables s'ils n'ont aucun compteur dynamique.
            const manualFallback = (!candidate.specialPanel || candidate.panelId === 'p-remar-releves' || /^pression\b/.test(candidate.key)) &&
              !(isRemar && candidate.panelId==='p-remar-releves' && counters.length>0);
            value = counter.status === 'missing' && manualFallback
              ? candidateStoredValue(fieldMap, candidate, issues, path) : counter.value;
          } else {
            value = candidateStoredValue(fieldMap, candidate, issues, path);
            if (isTemperature(candidate)) value = formaterTemperatureGroupee(candidate.cle, value, measurePoints);
          }
          commentaire = exactComment(value, issues, `${path} / commentaire`);
        }
        result.push({ categorieId, sousCategorieId, critereId, avis: applicable ? avis : null, commentaire });
        ordinal += 1;
      }
    }
  }
  const hour = meaningfulRemote(visitTime?.valeur);
  if (hour !== null && !visitTimeTransmitted) {
    // The existing notes contract preserves the extra metadata without adding
    // an invented criterion ID or changing Symfony's date-only visit field.
    preserveFreeText(issues, 'Heure de visite (information METRA)', hour);
  }
  if (isMini) preserveMiniComplement(fields, controls, counters, networks, measurePoints,
    miniUsed, candidates, issues);
  if (!result.length) issues.push('Trame Intranet : la liste des critères est vide.');
  if(isRemar){
    // Une correspondance par critère distant ne suffit pas : l'ancien moteur
    // pouvait réussir le POST en ignorant une saisie locale présente, comme
    // lors de l'incident A2. Refaire la vérification dans l'autre sens.
    for(const mapping of mappingsForRemarRemote(definition,remoteTrame)){
      const dataKey=`${mapping.sectionCode}||${mapping.cle}`;
      const destination=[mapping.panelId,mapping.section,mapping.cle].join('||');
      const data=mapping.type==='controle' ? controlMap.get(dataKey) : fieldMap.get(dataKey);
      const present=mapping.type==='controle'
        ? meaningfulRemote(data?.avis)||meaningfulRemote(data?.commentaire)
        : meaningfulRemote(data);
      const networkCovered=remarNetworkSummary &&
        mapping.panelId==='p-remar-reseaux' && /^Réseau [1-9]\d*$/.test(mapping.cle);
      if(present && !mappedLocalRemar.has(destination) &&
         !issues.remarPreservedDynamicFields?.has(destination) &&
         !remarVisitMetadataCovered(definition,mapping) && !networkCovered)
        issues.push(`REMAR : saisie locale « ${mapping.cle} » (${mapping.panelId} / ${mapping.section}) non couverte par les critères de la trame Symfony. Envoi refusé pour conserver la donnée.`);
    }
  }
  return result;
}

async function buildRemarks(db, visiteId, issues) {
  const rows = await db.getAllAsync(`SELECT * FROM remarques WHERE visite_id=? ORDER BY cree_le,id`, [visiteId]);
  return rows.map((row, index) => {
    const prefix = `Réserve ${index + 1}`;
    const explicitDateReserve = nullable(row.intranet_date_reserve);
    const dateReserve = explicitDateReserve || dateOnly(row.cree_le);
    if (!dateReserve || !validDate(dateReserve)) issues.push(`${prefix} / date réserve : date YYYY-MM-DD requise.`);
    const delai = nullable(row.intranet_delai);
    if (delai && !validDate(delai)) issues.push(`${prefix} / échéance : format YYYY-MM-DD requis.`);
    const progress = nullable(row.intranet_etat_avancement);
    if (progress && !INTRANET_PROGRESS.includes(progress))
      preserveFreeText(issues, `${prefix} / état d’avancement saisi`, progress);
    return {
      poste: limited(row.poste, 50, `${prefix} / poste`, issues, { required: true }),
      prestation: limited(row.prestation, 765, `${prefix} / prestation`, issues, { required: true }),
      dateReserve,
      delai,
      etatAvancement: INTRANET_PROGRESS.includes(progress) ? progress : null,
      estimatif: limited(row.estimatif, 128, `${prefix} / estimatif`, issues),
    };
  });
}

async function buildMaterials(db, visiteId, sourceMaterialCount, issues) {
  const rows = await db.getAllAsync(`SELECT m.*,
      (SELECT a.valeur FROM attributs_libres a WHERE a.entite_type='equipement' AND a.entite_id=m.equipement_id
       AND a.cle IN ('api_symfony.etat_reference','api_symfony.etat')
       ORDER BY CASE WHEN a.cle='api_symfony.etat_reference' THEN 0 ELSE 1 END, a.modifie_le DESC LIMIT 1) AS intranet_reference_state,
      -- Recover only from the linked equipment in the SAME physical
      -- installation, not from a similarly named entry on another site.
      -- Retirement changes the current inventory, not the identity of an
      -- equipment that is still present in this historical visit snapshot.
      (SELECT e.designation FROM equipements e JOIN visites v ON v.id=m.visite_id
       WHERE e.id=m.equipement_id AND e.installation_id=v.installation_id
         LIMIT 1) AS linked_equipment_designation
    FROM materiel m WHERE m.visite_id=? ORDER BY m.cree_le,m.id`, [visiteId]);
  const result = rows.map((row, index) => {
    const prefix = `Matériel ${index + 1}`;
    const currentState = nullable(row.etat);
    const referenceState = nullable(row.intranet_reference_state);
    const state = currentState || (INTRANET_MATERIAL_STATES.includes(referenceState) ? referenceState : null);
    const designation=nullable(row.designation)||nullable(row.linked_equipment_designation);
    if(!designation)
      issues.push(`${prefix} / désignation : valeur obligatoire. Ouvre Équipements, puis « Désignations à compléter », et renseigne le nom du ${prefix.toLowerCase()}${nullable(row.categorie)?` (${clean(row.categorie)})`:''} (matériel ID ${clean(row.id)}).`);
    return {
      categorie: limited(row.categorie, 255, `${prefix} / catégorie`, issues, { required: true }),
      nombre: limited(row.nombre, 255, `${prefix} / nombre`, issues, { required: true }),
      designation: limited(designation, 255, `${prefix} / désignation`, issues),
      numeroMateriel: limited(row.numero_materiel, 255, `${prefix} / numéro matériel`, issues),
      reseauDesservi: limited(row.reseau_desservi, 255, `${prefix} / réseau desservi`, issues),
      marque: limited(row.marque, 255, `${prefix} / marque`, issues),
      modele: limited(row.modele, 255, `${prefix} / modèle`, issues),
      caracteristiques: limited(row.caracteristiques, 255, `${prefix} / caractéristiques`, issues),
      annee: limited(row.annee, 128, `${prefix} / année`, issues),
      etat: state,
    };
  });
  const sourceCount = Number(sourceMaterialCount || 0);
  const removedSourceMaterialCount = Math.max(0, sourceCount - result.length);
  return {
    materiels: result,
    destructiveMaterialChange: removedSourceMaterialCount > 0,
    destructiveMaterialClear: result.length === 0 && sourceCount > 0,
    removedSourceMaterialCount,
    sourceMaterialCount: sourceCount,
  };
}

async function buildNotes(db, visiteId, issues) {
  const row = await db.getFirstAsync(`SELECT contenu FROM notes WHERE visite_id=?`, [visiteId]);
  const value = nullable(row?.contenu);
  if (!value) return [];
  if (value.length <= 1000) return [{ contenu: value }];
  // Le texte original est intégralement transmis en plusieurs notes ordonnées.
  return freeTextAsVisitNotes(value, 'Note de visite');
}

/**
 * Export de diagnostic volontaire (bouton Partager), sans données terrain,
 * identifiants d'authentification, photos ou valeurs individuelles. Permet
 * de confronter le vrai référentiel Symfony aux 141 points locaux, au lieu
 * de refaire les tests contre un catalogue synthétique toujours complet.
 */
function frozenRemarCriteriaDiagnostic(trame) {
  if(!trame)return '';
  const rows=[
    'Catalogue de la trame Intranet effectivement liée à cette visite :',
    'Trame : '+clean(trame.nom||'?')+' (id : '+clean(trame.id||'?')+')',
  ];
  for(const category of trame.categories||[]){
    for(const sub of category.sousCategories||[]){
      for(const criterion of sub.criteres||[]){
        rows.push([
          'cat '+clean(category.id)+' : '+clean(category.nom),
          'sous-cat '+clean(sub.id)+' : '+clean(sub.nom),
          'crit '+clean(criterion.id)+' : '+clean(criterion.nom),
          'avisApplicable='+(criterion.avisApplicable===true?'oui':'non'),
        ].join(' | '));
      }
    }
  }
  return rows.join('\n');
}

export class IntranetVisitValidationError extends Error {
  constructor(issues, details = {}) {
    super(issues.length === 1 ? issues[0] : `${issues.length} éléments empêchent l’envoi vers l’Intranet.`);
    this.name = 'IntranetVisitValidationError';
    this.code = 'local_validation_failed';
    this.issues = issues;
    Object.assign(this, details);
  }
}

export async function buildIntranetVisitPayload(visiteId, envoiId, { db: suppliedDb = null } = {}) {
  const issues = [];
  issues.freeTextFallbacks = [];
  issues.remarSupplementalCount = 0;
  const db = suppliedDb || await getDb();
  const visite = await db.getFirstAsync(`SELECT v.*,s.client_id FROM visites v JOIN sites s ON s.id=v.site_id WHERE v.id=?`, [visiteId]);
  if (!visite) throw new IntranetVisitValidationError(['Visite introuvable.']);
  if (!visite.api_remote_local_id) throw new IntranetVisitValidationError(['Cette visite n’est pas encore rattachée à une destination Intranet. Choisis le client, le site et le local depuis le bloc Synchronisation Intranet.']);
  const context = await frozenContext(db, visite);
  if (context?.historical) throw new IntranetVisitValidationError(['Une visite historique importée depuis l’Intranet ne peut jamais être renvoyée comme nouvelle visite.']);
  if (!context?.details) throw new IntranetVisitValidationError(['Référence Intranet figée absente. Associe ou réassocie cette visite à un local Intranet disposant d’une préparation à jour.']);
  const details = context.details;
  if (visite.trame_id === 'pre_allumage') {
    const localCount = await db.getFirstAsync(`SELECT COUNT(*) AS n FROM pre_allumage_locaux WHERE visite_id=?`, [visite.id]);
    if (Number(localCount?.n || 0) > 1) issues.push('Pré-allumage : cette visite METRA contient plusieurs locaux alors que l’API Intranet exige une visite par local. Aucun rapprochement automatique n’est effectué.');
  }
  const remoteClientId = await resolveRemoteClientId(db, visite, details, issues);
  const localId = apiId(visite.api_remote_local_id, 'Local', issues);
  const trameId = remoteTrameId(visite, details, issues);
  const derniereVisiteIdSource = sourceVisitId(visite, details, issues);
  const date = dateOnly(visite.date_visite);
  if (!date || !validDate(date)) issues.push('Date de visite : format YYYY-MM-DD requis.');
  const status = visite.statut === 'terminee' || visite.statut === 'exportee' ? 'Terminé' : 'En cours';
  const sourceMaterials = Array.isArray(details?.materiels)
    ? details.materiels.length
    : Number(details?.preparationMeta?.materialCount ?? ((await db.getFirstAsync(
      `SELECT material_count FROM api_local_links WHERE remote_local_id=?`, [String(visite.api_remote_local_id)]
    ))?.material_count ?? 0));
  const [criteres, remarques, materialData, notes] = await Promise.all([
    buildCriteria(db, visite, details, issues), buildRemarks(db, visite.id, issues),
    buildMaterials(db, visite.id, sourceMaterials, issues), buildNotes(db, visite.id, issues),
  ]);
  // Ne jamais écraser une vraie modification terrain. Ne rétablir la graphie
  // serveur d'une marque que si les neuf autres attributs sont inchangés.
  const outgoingMaterials = preserveMaterialStatesForV1(
    details?.materiels, materialData.materiels, issues
  );
  for (const entry of issues.freeTextFallbacks) {
    notes.push(...freeTextAsVisitNotes(entry.value, entry.path));
  }
  const checkedMaterials = inspectIntranetMaterialSnapshot(
    details?.materiels, outgoingMaterials,
    details?.preparationMeta?.materialCount ?? sourceMaterials
  );
  // Le listing V1 est une photographie complète. Les écarts / homonymes
  // doivent être remontés à l'utilisateur, PAS bloquer son envoi volontaire.
  const materialWarnings = checkedMaterials.issues;
  const expectedCriteria = countRemoteCriteria(details?.trame);
  if (criteres.length !== expectedCriteria) issues.push(`Critères : ${criteres.length}/${expectedCriteria}, la trame Intranet doit être envoyée intégralement.`);
  if (criteres.length > 2000) issues.push(`Critères : ${criteres.length}, maximum 2000 par visite.`);
  if (remarques.length > 500) issues.push(`Réserves : ${remarques.length}, maximum 500 par visite.`);
  if (materialData.materiels.length > 1000) issues.push(`Matériels : ${materialData.materiels.length}, maximum 1000 par visite.`);
  if (notes.length > 100) issues.push(`Notes : ${notes.length}, maximum 100 par visite.`);
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(String(envoiId || ''))) issues.push('envoiId : UUID v4 requis.');

  const visitWire = { localId, trameId, derniereVisiteIdSource, date, statut: status, criteres, remarques, materiels: outgoingMaterials, notes };
  const payload = { envoiId: String(envoiId || ''), visites: [visitWire] };
  const serialized = JSON.stringify(payload);
  const payloadBytes = utf8ByteLength(serialized);
  if (payloadBytes > INTRANET_MAX_BODY_BYTES) issues.push(`Envoi trop volumineux : ${(payloadBytes / 1048576).toFixed(2)} Mio, maximum 5 Mio.`);
  if (issues.length) throw new IntranetVisitValidationError(issues, {
    destructiveMaterialChange: materialData.destructiveMaterialChange,
    destructiveMaterialClear: materialData.destructiveMaterialClear,
    removedSourceMaterialCount: materialData.removedSourceMaterialCount,
    sourceMaterialCount: materialData.sourceMaterialCount,
    remoteClientId,
    remoteCriteriaDiagnostic: visite.trame_id==='remar_v1' &&
      issues.some(issue=>/non couverte par les critères|Réseau REMAR .*aucun critère/.test(issue))
      ? frozenRemarCriteriaDiagnostic(details?.trame) : null,
  });
  return {
    remoteClientId: String(remoteClientId), payload, serialized, payloadBytes,
    destructiveMaterialChange: materialData.destructiveMaterialChange,
    destructiveMaterialClear: materialData.destructiveMaterialClear,
    removedSourceMaterialCount: materialData.removedSourceMaterialCount,
    sourceMaterialCount: materialData.sourceMaterialCount,
    materialWarnings,
    summary: { criteria: criteres.length, remarks: remarques.length, materials: materialData.materiels.length, notes: notes.length,
      photosExcluded: true, conclusionExcluded: true,
      freeTextInVisitNotes: issues.freeTextFallbacks.length,
      ...(isMiniChaufferie(details?.trame) ? { miniSupplementalSectionsInNotes: issues.miniSupplementalSections || 0 } : {}),
      remarSupplementalReadingsInNotes: issues.remarSupplementalCount },
  };
}

export function inspectIntranetVisitWirePayload(serialized) {
  const parsed = JSON.parse(serialized);
  return { parsed, payloadBytes: utf8ByteLength(serialized) };
}
