/** Photos habituelles du type — branchement sur la base locale (calcul : missionPhotosHabituelles.js). */
import { getDb } from './db.js';
import { queryPhotosVisite } from './missionPhotosHabituelles.js';

export const listerPhotosHabituellesVisite = async (missionType, visitId) => queryPhotosVisite(await getDb(), { missionType, visitId });
