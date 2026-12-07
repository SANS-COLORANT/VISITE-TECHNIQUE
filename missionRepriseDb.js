/**
 * Reprise automatique — branchement sur la base locale.
 * Classement et requêtes : missionReprise.js (testé sous Node).
 */
import { getDb } from './db.js';
import { applyMissionReprise, queryMissionsCandidates } from './missionReprise.js';
import { missionSheetStore } from './missionSheetStore.js';
import { SHEET_PREF_KEYS } from './missionSheetPrefs.js';

export const listerMissionsCandidates = async () => queryMissionsCandidates(await getDb());

/** Reprend la façon de travailler d'une Mission, disposition de la fiche comprise. */
export async function reprendreMission(sourceId, missionId) {
  const out = await applyMissionReprise(await getDb(), { sourceId, missionId });
  const layout = missionSheetStore.readStoredLayouts({ missionId: sourceId })?.mission;
  if (layout) missionSheetStore.restoreRaw(SHEET_PREF_KEYS.layout('mission', missionId), layout);
  return out;
}
