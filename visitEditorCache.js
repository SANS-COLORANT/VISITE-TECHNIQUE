import { invaliderCacheTrameGenerique } from './TrameGenericPanel.js';
import { invaliderCacheRegulation } from './OptimizedRegulationPanel.js';
import { invaliderCacheRemarques } from './OptimizedRemarksPanel.js';
import { forgetVisitPhotos } from './photoRuntimeCache.js';
import { forgetVisitRuntime } from './visitRuntimeCache.js';
import { invalidateLocalVisits } from './navigationPrewarm.js';

/** Called only after a successful restore; failed/cancelled restores keep drafts. */
export function invalidateVisitEditorCaches(visiteId, { siteId = null, installationId = null } = {}) {
  invaliderCacheTrameGenerique(visiteId);
  invaliderCacheRegulation(visiteId);
  invaliderCacheRemarques(visiteId);
  forgetVisitPhotos(visiteId);
  forgetVisitRuntime(visiteId);
  if (siteId) {
    invalidateLocalVisits(siteId, installationId, false);
    invalidateLocalVisits(siteId, null, false);
    if (!installationId) invalidateLocalVisits(siteId, null, true);
  }
}
