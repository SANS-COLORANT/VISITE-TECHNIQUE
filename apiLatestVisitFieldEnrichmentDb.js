import { canonicalSectionCode } from './intranetStorageAliases.js';
import { createId } from './database/ids.js';
import { DEFAULT_TRAME_ID, obtenirTrame } from './trameRegistry.js';
import { compteursDepuisCellule } from './releveMultiligne.js';
import { isMiniChaufferieTrame, miniChaufferieCriterionTarget, miniChaufferieImportedReading } from './miniChaufferieIntranet.js';

function clean(value) { return value == null ? '' : String(value).trim(); }
function text(value) { const valueText = clean(value); return valueText || null; }
function meaningfulRemoteValue(value) {
  const valueText = clean(value);
  return !valueText || valueText === '/' ? null : valueText;
}
function normalize(value) {
  return clean(value)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}
function remoteId(value) { const valueText = clean(value); return valueText || null; }
function sectionCode(panelId, section) {
  return canonicalSectionCode(panelId, section);
}
function criterionReference(category, subCategory, criterion) {
  return [
    remoteId(category?.id) || normalize(category?.nom) || '?',
    remoteId(subCategory?.id) || normalize(subCategory?.nom) || '?',
    remoteId(criterion?.id) || normalize(criterion?.nom) || '?',
  ].join(':');
}
function criterionSourceRelation(criterion, latestVisitId) {
  const sourceId = remoteId(criterion?.visiteSourceId);
  if (!sourceId) return 'without_source';
  return sourceId === remoteId(latestVisitId) ? 'latest_visit' : 'earlier_visit';
}

function buildFieldCandidates(trameId) {
  const definition = obtenirTrame(trameId || DEFAULT_TRAME_ID);
  const candidates = [];
  for (const [panelId, sections] of Object.entries(definition?.ui?.panels || {})) {
    for (const [section, fields] of Object.entries(sections || {})) {
      for (const field of fields || []) {
        if (!field?.cle) continue;
        candidates.push({
          panelId,
          section,
          sectionCode: sectionCode(panelId, section),
          cle: field.cle,
          type: field.type || 'champ',
          key: normalize(field.cle),
          sectionKey: normalize(section),
          panelKey: normalize(definition?.ui?.labels?.[panelId] || panelId),
        });
      }
    }
  }
  return candidates;
}

function preferredType(criterion) {
  if (criterion?.avisApplicable === true) return 'controle';
  if (criterion?.avisApplicable === false) return 'champ';
  const avis = normalize(criterion?.avis).replace(/\s+/g, '');
  if (['s', 'ns', 'so', 'nv', 'nr'].includes(avis)) return 'controle';
  return null;
}

function findFieldCandidate(candidates, criterion, categoryName, subCategoryName) {
  const key = normalize(criterion?.nom);
  if (!key) return null;
  const exact = candidates.filter((candidate) => candidate.key === key);
  if (!exact.length) return null;
  if (exact.length === 1) return exact[0];

  const context = [normalize(subCategoryName), normalize(categoryName)].filter(Boolean);
  const wantedType = preferredType(criterion);
  const scored = exact.map((candidate) => {
    let score = wantedType && candidate.type === wantedType ? 6 : 0;
    for (const token of context) {
      if (candidate.sectionKey === token) score += 10;
      else if (candidate.sectionKey && (candidate.sectionKey.includes(token) || token.includes(candidate.sectionKey))) score += 5;
      if (candidate.panelKey === token) score += 4;
      else if (candidate.panelKey && (candidate.panelKey.includes(token) || token.includes(candidate.panelKey))) score += 2;
    }
    return { candidate, score };
  }).sort((a, b) => b.score - a.score);

  if (scored.length === 1) return scored[0].candidate;
  if (scored[0].score > scored[1].score) return scored[0].candidate;
  const preferred = wantedType ? scored.filter((row) => row.candidate.type === wantedType) : [];
  return preferred.length === 1 ? preferred[0].candidate : null;
}

function criterionValue(criterion) {
  const comment = meaningfulRemoteValue(criterion?.commentaire);
  if (comment != null) return comment;
  if (criterion?.avisApplicable === false) return meaningfulRemoteValue(criterion?.avis);
  return null;
}

async function upsertProvenance(db, entiteType, entiteId, referenceExterne, details) {
  const ref = remoteId(referenceExterne);
  const existing = await db.getFirstAsync(
    `SELECT id FROM provenances WHERE entite_type=? AND entite_id=? AND origine='api_symfony' AND COALESCE(reference_externe,'')=COALESCE(?,'') ORDER BY importe_le DESC LIMIT 1`,
    [entiteType, entiteId, ref]
  );
  if (existing?.id) {
    await db.runAsync(`UPDATE provenances SET details_json=?,importe_le=datetime('now') WHERE id=?`, [JSON.stringify(details ?? null), existing.id]);
    return existing.id;
  }
  const id = createId();
  await db.runAsync(
    `INSERT INTO provenances(id,entite_type,entite_id,origine,reference_externe,details_json) VALUES(?,?,?,?,?,?)`,
    [id, entiteType, entiteId, 'api_symfony', ref, JSON.stringify(details ?? null)]
  );
  return id;
}

async function upsertField(db, visiteId, target, value, preserveExisting = false) {
  const finalValue = meaningfulRemoteValue(value);
  if (finalValue == null) return false;
  if (preserveExisting && target.storageCodes?.length) {
    const codes = [...new Set(target.storageCodes)];
    const existing = await db.getFirstAsync(
      `SELECT 1 FROM champs_visite WHERE visite_id=? AND cle=? AND section_code IN (${codes.map(() => '?').join(',')}) LIMIT 1`,
      [visiteId, target.cle, ...codes]);
    if (existing) return false;
  }
  const result = await db.runAsync(
    `INSERT INTO champs_visite(visite_id,section_code,cle,valeur) VALUES(?,?,?,?)
     ON CONFLICT(visite_id,section_code,cle) ${preserveExisting ? 'DO NOTHING' : 'DO UPDATE SET valeur=excluded.valeur'}`,
    [visiteId, target.sectionCode, target.cle, finalValue]
  );
  return result?.changes !== 0;
}

async function importMetadataFields(db, visiteId, siteId, remoteVisitId, ref, candidates, preserveExisting = false) {
  const site = await db.getFirstAsync(
    `SELECT s.nom_site,s.adresse,c.nom AS nom_client FROM sites s LEFT JOIN clients c ON c.id=s.client_id WHERE s.id=? LIMIT 1`,
    [siteId]
  );
  const wanted = [
    ['p-infos', 'Général', 'Nom du client', site?.nom_client],
    ['p-infos', 'Général', 'Nom du site', site?.nom_site || ref?.site?.nom],
    ['p-infos', 'Général', 'Nom du local', ref?.local?.designation],
    ['p-infos', 'Général', 'Trame utilisée', ref?.trame?.nom],
    ['p-infos', 'Général', 'Date de la visite', ref?.derniereVisite?.date],
    ['p-infos', 'Informations générales', 'Date de visite', ref?.derniereVisite?.date],
    ['p-infos', 'Informations générales', 'Nom du site', site?.nom_site || ref?.site?.nom],
    ['p-infos', 'Informations générales', 'Adresse', site?.adresse],
  ];
  let count = 0;
  for (const [panelId, section, key, value] of wanted) {
    if (text(value) == null) continue;
    const target = candidates.find((candidate) => candidate.panelId === panelId && candidate.section === section && candidate.cle === key);
    if (!target) continue;
    if (await upsertField(db, visiteId, target, value, preserveExisting)) count += 1;
  }
  if (count) {
    await upsertProvenance(db, 'visite_champs_meta', visiteId, remoteVisitId, {
      sourceType: 'latest_remote_visit_metadata', fieldCount: count,
    });
  }
  return count;
}

const NETWORK_COLUMNS = Object.freeze({
  't ext c': 't_ext_c',
  't dep c': 't_dep_c',
  'nom reseau': 'nom_reseau',
  'courbe de chauffe': 'courbe_de_chauffe',
  tnc: 'tnc',
  'consigne et programme horaire': 'consigne_programme_horaire',
});

function networkColumn(name) { return NETWORK_COLUMNS[normalize(name)] || null; }
function isFixedRegulationGroup(name) {
  const normalized = normalize(name);
  return normalized === 'cascade chaudieres' || normalized === 'reseau ecs';
}
function looksLikeNetworkGroup(name, criteria) {
  if (isFixedRegulationGroup(name)) return false;
  const normalized = normalize(name);
  const matching = criteria.filter((criterion) => networkColumn(criterion?.nom));
  return matching.length >= 2 || (matching.length >= 1 && /^(circuit|reseau)(\s|$)/.test(normalized));
}

async function importNetworks(db, visiteId, remoteVisitId, ref, preserveExisting = false) {
  if ((ref?.trame?.categories || []).length === 0) {
    return { count: 0, refs: new Set(), valuesFromLatestVisit: 0, valuesFromEarlierVisits: 0, valuesWithoutSourceVisit: 0 };
  }
  const groups = [];
  const networkCriterionRefs = new Set();
  let valuesFromLatestVisit = 0;
  let valuesFromEarlierVisits = 0;
  let valuesWithoutSourceVisit = 0;
  const mini = isMiniChaufferieTrame(ref?.trame);

  for (const category of ref.trame.categories || []) {
    const subCategories = Array.isArray(category?.sousCategories) ? category.sousCategories : [];
    for (const subCategory of subCategories) {
      // Chaque valeur de la préparation est déjà la dernière valeur connue du
      // critère. visiteSourceId indique seulement d'où elle provient.
      const criteria = (Array.isArray(subCategory?.criteres) ? subCategory.criteres : []).filter((criterion) =>
        criterionValue(criterion) != null && (!mini ||
          miniChaufferieCriterionTarget(ref.trame, category, subCategory, criterion)?.kind === 'network'));
      const groupName = text(subCategory?.nom) || text(category?.nom) || '';
      if (mini ? !criteria.length : !looksLikeNetworkGroup(groupName, criteria)) continue;
      const networkSlot = mini ? miniChaufferieCriterionTarget(ref.trame, category, subCategory, criteria[0]).networkSlot : null;
      groups.push({ category, subCategory, groupName, criteria, networkSlot });
      for (const criterion of criteria) {
        if (!networkColumn(criterion?.nom)) continue;
        networkCriterionRefs.add(criterionReference(category, subCategory, criterion));
        const relation = criterionSourceRelation(criterion, remoteVisitId);
        if (relation === 'latest_visit') valuesFromLatestVisit += 1;
        else if (relation === 'earlier_visit') valuesFromEarlierVisits += 1;
        else valuesWithoutSourceVisit += 1;
      }
    }
  }

  const keepLocalNetworks = preserveExisting && Boolean(await db.getFirstAsync(
    'SELECT id FROM reseaux WHERE visite_id=? LIMIT 1', [visiteId]));
  let count = 0;
  for (let index = 0; index < groups.length; index += 1) {
    const group = groups[index];
    if (keepLocalNetworks) continue;
    const syntheticRef = `${remoteVisitId}:network:${remoteId(group.category?.id) || normalize(group.category?.nom)}:${remoteId(group.subCategory?.id) || normalize(group.subCategory?.nom)}`;
    const linked = await db.getFirstAsync(
      `SELECT r.id FROM provenances p JOIN reseaux r ON r.id=p.entite_id
       WHERE p.entite_type='reseau' AND p.origine='api_symfony' AND p.reference_externe=? AND r.visite_id=?
       ORDER BY p.importe_le DESC LIMIT 1`,
      [syntheticRef, visiteId]
    );
    const values = {
      nom_reseau: text(group.groupName) || `Réseau ${index + 1}`,
      t_ext_c: null,
      t_dep_c: null,
      courbe_de_chauffe: null,
      tnc: null,
      consigne_programme_horaire: null,
    };
    for (const criterion of group.criteria) {
      const column = mini
        ? miniChaufferieCriterionTarget(ref.trame, group.category, group.subCategory, criterion)?.networkColumn
        : networkColumn(criterion?.nom);
      const value = criterionValue(criterion);
      if (column && value != null) values[column] = value;
    }
    const reseauId = linked?.id || createId();
    const order = group.networkSlot ? group.networkSlot - 1 : index;
    if (linked?.id) {
      await db.runAsync(
        `UPDATE reseaux SET visite_id=?,ordre=?,nom_reseau=?,t_ext_c=?,t_dep_c=?,courbe_de_chauffe=?,tnc=?,consigne_programme_horaire=? WHERE id=?`,
        [visiteId, order, values.nom_reseau, values.t_ext_c, values.t_dep_c, values.courbe_de_chauffe, values.tnc, values.consigne_programme_horaire, reseauId]
      );
    } else {
      await db.runAsync(
        `INSERT INTO reseaux(id,visite_id,ordre,nom_reseau,t_ext_c,t_dep_c,courbe_de_chauffe,tnc,consigne_programme_horaire)
         VALUES(?,?,?,?,?,?,?,?,?)`,
        [reseauId, visiteId, order, values.nom_reseau, values.t_ext_c, values.t_dep_c, values.courbe_de_chauffe, values.tnc, values.consigne_programme_horaire]
      );
    }
    await upsertProvenance(db, 'reseau', reseauId, syntheticRef, {
      sourceType: 'latest_known_preparation_network', remoteVisitId,
      remoteCategoryId: remoteId(group.category?.id), remoteSubCategoryId: remoteId(group.subCategory?.id),
      payload: group,
    });
    count += 1;
  }
  return { count, refs: networkCriterionRefs, valuesFromLatestVisit, valuesFromEarlierVisits, valuesWithoutSourceVisit };
}

function meterUnit(fieldName) {
  const normalized = normalize(fieldName);
  if (normalized.includes('mwh')) return 'MWh';
  if (clean(fieldName).includes('m³') || normalized.includes('m3')) return 'm³';
  if (normalized.includes('kwh')) return 'kWh';
  if (normalized.includes('fioul')) return 'L';
  return null;
}
function meterLabel(fieldName) {
  return clean(fieldName).replace(/\s*\([^)]*\)\s*$/, '').trim();
}

function isMeterFieldTarget(target) {
  return (target?.panelId === 'p-releves' && /^index/i.test(target.cle)) ||
    (target?.panelId === 'p-remar-releves' && target.section === 'Compteur');
}

async function upsertMeterFromField(db, visiteId, remoteVisitId, criterion, target, value, options = {}) {
  if (!isMeterFieldTarget(target)) return 0;
  // The Intranet criterion may contain several meters separated by newlines.
  // Parse each into an independent visit counter, retaining the shared
  // destination. Never create a meter with a newline in its index value.
  const readings = options.readings || compteursDepuisCellule({
    base: meterLabel(target.cle), destination: target.cle,
    unite: target.unit || meterUnit(target.cle), texte: value,
  });
  const referenceBase = `${remoteVisitId}:meter:${options.referencePath || remoteId(criterion?.id) || normalize(target.cle)}`;
  let count = 0;
  for (let index = 0; index < readings.length; index++) {
    const item = readings[index];
    const reference = index === 0 ? referenceBase : `${referenceBase}:line:${index + 1}`;
    let row = await db.getFirstAsync(
      `SELECT c.id FROM provenances p JOIN compteurs c ON c.id=p.entite_id
       WHERE p.entite_type='compteur' AND p.origine='api_symfony' AND p.reference_externe=? AND c.visite_id=?
       ORDER BY p.importe_le DESC LIMIT 1`, [reference, visiteId]
    );
    if (!row?.id && index === 0) {
      row = await db.getFirstAsync(
        `SELECT id FROM compteurs WHERE visite_id=? AND
         (destination=? OR (destination IS NULL AND lower(trim(COALESCE(label,'')))=lower(trim(?))))
         ORDER BY id LIMIT 1`, [visiteId, target.cle, item.label]
      );
    }
    if (row?.id && options.preserveExisting) continue;
    const compteurId = row?.id || createId();
    if (row?.id) {
      await db.runAsync(`UPDATE compteurs SET visite_id=?,label=CASE WHEN destination IS NULL THEN ? ELSE label END,
        valeur=?,unite=?,destination=COALESCE(destination,?) WHERE id=?`,
        [visiteId, item.label, item.valeur, item.unite, target.cle, compteurId]);
    } else {
      await db.runAsync(`INSERT INTO compteurs(id,visite_id,label,valeur,unite,destination) VALUES(?,?,?,?,?,?)`,
        [compteurId, visiteId, item.label, item.valeur, item.unite, target.cle]);
    }
    await upsertProvenance(db, 'compteur', compteurId, reference, {
      sourceType: 'latest_known_preparation_meter', remoteVisitId,
      sourceVisitId: remoteId(criterion?.visiteSourceId), criterion,
      line: index + 1, totalLines: readings.length,
    });
    count += 1;
  }
  return count;
}

async function upsertTemperaturePoints(db, visiteId, remoteVisitId, criterionRef, criterion, points) {
  for (let index = 0; index < points.length; index += 1) {
    const item = points[index];
    const reference = `${remoteVisitId}:temperature:${criterionRef}:point:${index + 2}`;
    const existing = await db.getFirstAsync(
      `SELECT m.id FROM provenances p JOIN points_mesure_visite m ON m.id=p.entite_id
       WHERE p.entite_type='point_mesure_visite' AND p.origine='api_symfony' AND p.reference_externe=? AND m.visite_id=?
       ORDER BY p.importe_le DESC LIMIT 1`, [reference, visiteId]);
    const id = existing?.id || createId();
    if (existing?.id) {
      await db.runAsync('UPDATE points_mesure_visite SET libelle=?,unite=?,valeur=? WHERE id=? AND visite_id=?',
        [item.libelle, item.unite, item.valeur, id, visiteId]);
    } else {
      await db.runAsync('INSERT INTO points_mesure_visite(id,visite_id,libelle,unite,valeur) VALUES(?,?,?,?,?)',
        [id, visiteId, item.libelle, item.unite, item.valeur]);
    }
    await upsertProvenance(db, 'point_mesure_visite', id, reference, {
      sourceType: 'latest_known_preparation_temperature', remoteVisitId,
      sourceVisitId: remoteId(criterion?.visiteSourceId), referencePath: criterionRef,
      line: index + 2, criterion,
    });
  }
  return points.length;
}

async function preserveMiniMeterObservation(db, visiteId, remoteVisitId, criterionRef, target, observation, preserveExisting = false) {
  if (!observation || target.opinionSource) return;
  const reference = `${remoteVisitId}:meter-observation:${criterionRef}`;
  if (preserveExisting && await db.getFirstAsync(`SELECT 1 FROM provenances
    WHERE entite_type='visite_note_import' AND entite_id=? AND origine='api_symfony' AND reference_externe=? LIMIT 1`,
  [visiteId, reference])) return;
  // Gas has no opinion/comment control in MINI. Keep an actual observation
  // in the visible visit notes, without manufacturing a second meter.
  const paragraph = `${target.remoteMeterName || target.cle} — observation Intranet :\n${observation}`;
  const note = await db.getFirstAsync('SELECT contenu FROM notes WHERE visite_id=?', [visiteId]);
  if (!String(note?.contenu || '').includes(paragraph)) {
    const contenu = [text(note?.contenu), paragraph].filter(Boolean).join('\n\n');
    await db.runAsync(`INSERT INTO notes(visite_id,contenu) VALUES(?,?)
      ON CONFLICT(visite_id) DO UPDATE SET contenu=excluded.contenu`, [visiteId, contenu]);
  }
  await upsertProvenance(db, 'visite_note_import', visiteId, reference, {
    sourceType: 'mini_chaufferie_meter_observation', referencePath: criterionRef, observation,
  });
}

export async function enrichLatestImportedVisitFields({ db, visiteId, siteId, remoteVisitId, trameId, ref, preserveExisting = false }) {
  const candidates = buildFieldCandidates(trameId);
  const mini = isMiniChaufferieTrame(ref?.trame);
  const networkImport = trameId === DEFAULT_TRAME_ID
    ? await importNetworks(db, visiteId, remoteVisitId, ref, preserveExisting)
    : { count: 0, refs: new Set(), valuesFromLatestVisit: 0, valuesFromEarlierVisits: 0, valuesWithoutSourceVisit: 0 };
  const metadataFields = await importMetadataFields(db, visiteId, siteId, remoteVisitId, ref, candidates, preserveExisting);

  let mappedFields = 0;
  let importedMeters = 0;
  let importedTemperaturePoints = 0;
  let skippedAmbiguous = 0;
  let valuesFromLatestVisit = 0;
  let valuesFromEarlierVisits = 0;
  let valuesWithoutSourceVisit = 0;
  const imported = [];

  for (const category of Array.isArray(ref?.trame?.categories) ? ref.trame.categories : []) {
    for (const subCategory of Array.isArray(category?.sousCategories) ? category.sousCategories : []) {
      for (const criterion of Array.isArray(subCategory?.criteres) ? subCategory.criteres : []) {
        // Ne jamais filtrer sur visiteSourceId : l'API fournit déjà la valeur
        // la plus récente disponible pour chaque critère, même si sa source est
        // antérieure à la dernière visite du local.
        const value = criterionValue(criterion);
        if (value == null) continue;
        const criterionRef = criterionReference(category, subCategory, criterion);
        if (networkImport.refs.has(criterionRef)) continue;

        const target = mini
          ? miniChaufferieCriterionTarget(ref.trame, category, subCategory, criterion)
          : findFieldCandidate(candidates, criterion, category?.nom, subCategory?.nom);
        if (!target) { skippedAmbiguous += 1; continue; }
        if (target.kind === 'network') continue;
        const temperature = mini && target.temperature;
        if (target.type !== 'champ' && !temperature) continue;
        // The new visit's date is not a historical preparation value.
        if (mini && preserveExisting && target.panelId === 'p-infos' && target.cle === 'Date de visite') continue;
        if (preserveExisting && isMeterFieldTarget(target) && await db.getFirstAsync(
          'SELECT id FROM compteurs WHERE visite_id=? AND destination=? LIMIT 1', [visiteId, target.cle])) continue;
        const measurement = mini && (target.meterSource || temperature)
          ? miniChaufferieImportedReading(target, value) : null;
        if (mini && target.meterSource) await preserveMiniMeterObservation(
          db, visiteId, remoteVisitId, criterionRef, target, measurement.commentaire, preserveExisting);
        const meterCell = isMeterFieldTarget(target)
          ? measurement?.readings || compteursDepuisCellule({ base: meterLabel(target.cle), destination: target.cle, unite: meterUnit(target.cle), texte: value })
          : [];
        const fieldValue = measurement ? measurement.valeur : (meterCell.length ? meterCell[0].valeur : value);
        if (await upsertField(db, visiteId, target, fieldValue, preserveExisting)) {
          mappedFields += 1;
          const relation = criterionSourceRelation(criterion, remoteVisitId);
          if (relation === 'latest_visit') valuesFromLatestVisit += 1;
          else if (relation === 'earlier_visit') valuesFromEarlierVisits += 1;
          else valuesWithoutSourceVisit += 1;
          imported.push({
            remoteCriterionId: remoteId(criterion?.id),
            referencePath: criterionRef,
            sourceVisitId: remoteId(criterion?.visiteSourceId),
            remoteName: criterion?.nom,
            target: `${target.sectionCode}||${target.cle}`,
          });
          importedMeters += await upsertMeterFromField(db, visiteId, remoteVisitId, criterion, target, value, {
            preserveExisting, ...(mini ? { readings: meterCell, referencePath: criterionRef } : {}),
          });
          if (temperature) importedTemperaturePoints += await upsertTemperaturePoints(
            db, visiteId, remoteVisitId, criterionRef, criterion, measurement.points);
        }
      }
    }
  }

  await upsertProvenance(db, 'visite_champs', visiteId, remoteVisitId, {
    sourceType: 'latest_known_preparation_non_control_fields',
    remoteVisitId,
    mappedFields,
    metadataFields,
    importedNetworks: networkImport.count,
    importedMeters,
    importedTemperaturePoints,
    skippedAmbiguous,
    valuesFromLatestVisit,
    valuesFromEarlierVisits,
    valuesWithoutSourceVisit,
    networkValuesFromLatestVisit: networkImport.valuesFromLatestVisit,
    networkValuesFromEarlierVisits: networkImport.valuesFromEarlierVisits,
    networkValuesWithoutSourceVisit: networkImport.valuesWithoutSourceVisit,
    imported,
    rule: 'preparation_values_are_latest_known_visiteSourceId_is_provenance_only',
  });

  return {
    mappedFields,
    metadataFields,
    importedNetworks: networkImport.count,
    importedMeters,
    importedTemperaturePoints,
    skippedAmbiguous,
    valuesFromLatestVisit,
    valuesFromEarlierVisits,
    valuesWithoutSourceVisit,
    networkValuesFromLatestVisit: networkImport.valuesFromLatestVisit,
    networkValuesFromEarlierVisits: networkImport.valuesFromEarlierVisits,
    networkValuesWithoutSourceVisit: networkImport.valuesWithoutSourceVisit,
  };
}
