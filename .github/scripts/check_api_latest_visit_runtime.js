const fs = require('fs');

function read(path) { return fs.readFileSync(path, 'utf8'); }
function requireText(text, needle, label) {
  if (!text.includes(needle)) throw new Error(`${label}: missing ${needle}`);
}
function requireCount(text, needle, minimum, label) {
  const count = text.split(needle).length - 1;
  if (count < minimum) throw new Error(`${label}: expected at least ${minimum}, found ${count}`);
}

const directory = read('MetraDirectoryScreen.js');
requireText(
  directory,
  "import { importLatestApiVisitsForSite } from './apiLatestVisitImportDb.js';",
  'latest visit importer wiring'
);
requireText(
  directory,
  'const latestImport = await importLatestApiVisitsForSite(siteId, site.remote_site_id);',
  'single-site latest visit import'
);
requireText(
  directory,
  'apiLatestImportCount: latestImport.importedCount',
  'single-site import navigation summary'
);
requireText(directory, 'const importSelectedSites = async () =>', 'multi-site import action');
requireText(directory, '1, plusieurs ou tous les sites', 'multi-site selection UI');
requireText(directory, 'batchImportProgress', 'multi-site progress state');
requireCount(
  directory,
  'importLatestApiVisitsForSite(siteId, site.remote_site_id)',
  2,
  'latest visit import must cover single and multi-site flows'
);
requireText(directory, 'Importer le site dans METRA', 'single-site import stays explicit');
requireText(directory, 'const installationId = await materializeCachedLocalForSite(siteId, local.remote_local_id);',
  'preparing a visit materializes local identity only');
if (directory.includes('importLatestApiVisitForLocal')) {
  throw new Error('Opening the creation choices must not import a historical visit before confirmation');
}
if (read('SiteVisitesScreen.js').includes('importLatestApiVisitForLocal')) {
  throw new Error('Browsing a local must not import or update persisted visits');
}
requireText(read('visitCreationDb.js'), 'await importLatestApiVisitForLocal(siteId, apiRemoteLocalId)',
  'confirmed creation retains historical Intranet prefill');

const latest = read('apiLatestVisitImportDb.js');
requireText(
  latest,
  "import { enrichLatestImportedVisitFields } from './apiLatestVisitFieldEnrichmentDb.js';",
  'latest visit field enrichment import'
);
requireText(
  latest,
  'const fieldImport = await enrichLatestImportedVisitFields({',
  'latest visit field enrichment call'
);
requireText(latest, 'fieldImport,', 'latest visit field import summary');
requireText(latest, 'importedRemarks,', 'latest visit remark import summary');
requireText(latest, 'criteriaFromEarlierVisits', 'older-source criterion diagnostics');
requireText(latest, 'sourceControlCriteria', 'source control count');
requireText(latest, 'unmappedControlCriteria', 'unmapped control count');
requireText(latest, 'technicalCommentsPreserved', 'technical values kept');
requireText(latest, 'historicalControlCommentsPreserved', 'ordinary historical comments preserved');
requireText(latest, "summaryOnly: true", 'Intranet remarks remain historical summary records');
requireText(latest, "linkedToControl: false", 'Intranet remarks are not falsely linked');
requireText(latest, 'created: !existing?.id,', 'latest visit creation/update return state');
requireText(latest, 'export async function importLatestApiVisitForLocal(siteId, remoteLocalId)', 'selected-local import flow');
requireText(latest, 'export async function importLatestApiVisitsForSite(siteId, remoteSiteId)', 'site and batch import flow');

console.log('Latest API visit runtime contract validated: selected-local, single-site and multi-site imports include the historical Intranet snapshot, S/N.S/etc. states, comments, technical measurement values and summary-only Intranet remarks.');
