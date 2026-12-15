const fs = require('fs');

function read(path) { return fs.readFileSync(path, 'utf8'); }
function requireText(text, needle, label) {
  if (!text.includes(needle)) throw new Error(`${label}: missing ${needle}`);
}
function forbidText(text, needle, label) {
  if (text.includes(needle)) throw new Error(`${label}: forbidden ${needle}`);
}

const carry = read('visitCarryForwardDb.js');
requireText(carry, "if (trame.id === 'pre_allumage') return Boolean(field.stable || field.carryForward);", 'pre-allumage durable fields only');
requireText(carry, "import { construireIndexSemantiqueTrame } from './trameSemanticMesh.js';", 'cross-trame semantic mesh wiring');
requireText(carry, 'async function copyReusableControls', 'control carry-forward');
requireText(carry, 'async function listPriorLocalVisits', 'same-local history across trames');
requireText(carry, "if (trame.id === 'pre_allumage') return 0;", 'pre-allumage controls stay blank');
requireText(carry, 'async function collectSemanticSnapshot', 'cross-trame semantic snapshot');
requireText(carry, 'const commentaire = clean(source.commentaire) || clean(source.textValue) || null;', 'field/control values can cross representation boundaries');
requireText(carry, 'SELECT id,ordre,nom_reseau,t_ext_c,t_dep_c,t_retour_ecs_c,t_stockage_ecs_c,courbe_de_chauffe,tnc,consigne_programme_horaire,reseau_site_id', 'network values selected');
requireText(carry, "entite_type='reseau' AND entite_id=? AND origine='api_symfony'", 'network Intranet provenance carried forward');
requireText(carry, 'row.t_ext_c ?? null', 'external temperature carry-forward');
requireText(carry, 'row.t_dep_c ?? null', 'departure temperature carry-forward');
requireText(carry, 'row.t_retour_ecs_c ?? null', 'ECS return temperature carry-forward');
requireText(carry, 'row.t_stockage_ecs_c ?? null', 'ECS storage temperature carry-forward');
requireText(carry, 'SELECT id,label,valeur,unite,compteur_site_id,destination FROM compteurs', 'meter values selected');
requireText(carry, 'row.valeur ?? null', 'meter value carry-forward');
requireText(carry, 'copiedControls', 'control copy summary');
requireText(carry, 'async function copyUnresolvedReserves', 'open reserve carry-forward');
requireText(carry, "reference_type='reserve_historique'", 'reserve lineage across visits/trames');
requireText(carry, "['Terminé', 'Annulé'].includes", 'closed reserves do not reappear');
forbidText(carry, 'FROM photos', 'historical photos must not be cloned');

const latest = read('apiLatestVisitImportDb.js');
requireText(latest, 'function meaningfulRemoteValue(value)', 'Intranet placeholder normalization');
requireText(latest, "v === '/' ? null : v", 'slash placeholder is empty');
requireText(latest, 'const ref = sanitizeRemoteReference(sourceRef);', 'sanitized latest visit reference');
requireText(latest, 'export async function importLatestApiVisitForLocal(siteId, remoteLocalId)', 'selected-local latest visit import');
requireText(latest, "placeholderRule: 'slash_is_empty'", 'import provenance placeholder rule');
requireText(latest, "criteriaRule: 'preparation_values_are_latest_known_visiteSourceId_is_provenance_only'", 'latest-known criterion semantics');
requireText(latest, 'criteriaFromEarlierVisits', 'older criterion source diagnostics');
requireText(latest, 'function contextScore(candidate, categoryName, subCategoryName)', 'branch-aware conformity matching');
requireText(latest, 'contextOverlap(candidate.panelIdKey, categoryKey)', 'category context disambiguates duplicate criterion names');
requireText(latest, 'function isTechnicalControlTarget(trameId, target)', 'technical control exception');
requireText(latest, 'const mini = isMiniChaufferieTrame(ref?.trame);', 'measurement parsing is scoped to the MINI template');
requireText(latest, 'const miniTarget = mini ? miniChaufferieCriterionTarget(ref.trame, category, subCategory, criterion) : null;',
  'non-MINI controls cannot acquire a MINI measurement target');
requireText(latest, 'const commentaire = miniTarget?.temperature || miniTarget?.meterSource',
  'only explicit MINI meter/temperature comments are split');
requireText(latest, '? miniChaufferieImportedReading(miniTarget, rawComment).commentaire : rawComment;',
  'ordinary and non-MINI historical control comments are preserved verbatim');
requireText(latest, 'sourceControlCriteria', 'control import diagnostics');
requireText(latest, 'unmappedControlCriteria', 'unmapped control diagnostics');
requireText(latest, "controlCommentRule: 'latest_known_control_comments_preserved_with_source_provenance'", 'historical comment semantics');
requireText(latest, "intranetRemarksRule: 'latest_remote_visit_summary_only_not_linked_to_controls'", 'Intranet remarks summary-only semantics');
requireText(latest, "controle_key=NULL", 'Intranet remarks must stay independent from controls');
forbidText(latest, 'remoteId(criterion?.visiteSourceId) !== remoteVisitId', 'older preparation controls must not be rejected');
forbidText(latest, 'remoteId(criterion?.visiteSourceId) === remoteVisitId', 'source visit id must not gate controls');

const fields = read('apiLatestVisitFieldEnrichmentDb.js');
requireText(fields, 'function meaningfulRemoteValue(value)', 'field placeholder normalization');
requireText(fields, 'function criterionReference(category, subCategory, criterion)', 'branch-safe criterion identity');
requireText(fields, "rule: 'preparation_values_are_latest_known_visiteSourceId_is_provenance_only'", 'latest-known field semantics');
requireText(fields, 'networkValuesFromEarlierVisits', 'older network source diagnostics');
requireText(fields, 'valuesFromEarlierVisits', 'older field source diagnostics');
forbidText(fields, 'remoteId(criterion?.visiteSourceId) !== remoteVisitId', 'older preparation fields must not be rejected');
forbidText(fields, 'remoteId(criterion?.visiteSourceId) === remoteVisitId', 'source visit id must not gate fields or networks');
forbidText(fields, "networkCriterionRefs.add(remoteId(criterion?.id)", 'reused criterion ids must be scoped by branch');

const preparation = read('apiVisitPreparationDb.js');
requireText(preparation, 'criteriaAreLatestKnownPreparationValues: true', 'preparation criteria meaning');
requireText(preparation, 'criteriaSourceVisitIdIsProvenanceOnly: true', 'source visit provenance meaning');
requireText(preparation, 'criteriaCanPrefillCurrentVisit: !preAllumage', 'ICPE/VMC preparation prefill');
requireText(preparation, 'preAllumageControlsMustStayBlank: preAllumage', 'Pré-allumage exception');
forbidText(preparation, 'previousCriteriaMustNotSeedCurrentVisit: true', 'stale no-prefill semantic');
forbidText(preparation, 'criteriaAreHistoricalReferenceOnly: true', 'stale reference-only semantic');

const creation = read('visitCreationDb.js');
requireText(creation, "import { importLatestApiVisitForLocal } from './apiLatestVisitImportDb.js';", 'prepared visit history importer wiring');
const historicalImport = creation.indexOf('await importLatestApiVisitForLocal(siteId, apiRemoteLocalId);');
const referenceImport = creation.indexOf('await importApiReferenceForVisit(id, apiRemoteLocalId, apiRemoteClientId, selectedPreparation?.reference || null);');
if (historicalImport < 0 || referenceImport < 0 || historicalImport > referenceImport ||
    !creation.includes('if (!selectedPreparation?.different) await importLatestApiVisitForLocal') ||
    !creation.includes('selectedSymfonyTrame: selectedPreparation?.different === true') ||
    !creation.includes('await importSelectedPreparationCriteria(')) {
  throw new Error('Existing-trame visits must import the historical reference first; changed-trame visits must use the Symfony-selected preparation without old-history reuse.');
}

console.log('Visit preparation contract validated: latest-known fields, S/N.S/etc., comments and open reserves can cross trames through canonical concepts without cloning photos/conclusions; Pré-allumage controls remain to be redone.');
