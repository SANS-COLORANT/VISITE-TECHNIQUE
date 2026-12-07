/**
 * Réseau de froid : compte rendu Word d'une visite (photos sous leur
 * ouvrage) et clés froid_* des modèles Word. Logique : missionAvancementNiveaux.js
 * (testée sous Node).
 */
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { getDb } from './db.js';
import { contexteFroidModele, projectionFroid, queryFroid, sectionFroid } from './missionAvancementNiveaux.js';
import { ecrireDocxES, photoRapport } from './missionReportExporter.js';
import { nettoyerBlocs } from './missionReportStyle.js';

const DOCX_MIME = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
const sur = (v, n = 50) => String(v || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, n);

async function projection(missionId, visitId) {
  const db = await getDb();
  const data = await queryFroid(db, missionId);
  return { db, data, p: projectionFroid({ ...data, visitId }) };
}

/** Vrai si la visite (ou la Mission) a une fiche de suivi froid. */
export async function aSuiviFroid(missionId, visitId = null) {
  const { data } = await projection(missionId, visitId);
  return visitId ? data.entries.some((e) => e.visit_id === visitId) : data.entries.length > 0;
}

/** Clés froid_* à fusionner dans le contexte d'un modèle Word. */
export async function contexteFroidPourModele(missionId, visitId = null) {
  const { p } = await projection(missionId, visitId).catch(() => ({ p: null }));
  return contexteFroidModele(p);
}

/** Compte rendu Word de la visite, au style E&S, photos sous leur ouvrage. */
export async function exporterCompteRenduFroid(missionId, visitId, { share = true } = {}) {
  const { db, data, p } = await projection(missionId, visitId);
  if (!p) throw new Error('Aucune fiche « Suivi de travaux · réseau de froid » pour cette visite.');
  const mission = await db.getFirstAsync('SELECT m.label,m.reference,c.name AS client_name FROM missions m LEFT JOIN mission_clients c ON c.id=m.client_id WHERE m.id=?', [missionId]).catch(() => null);
  const section = sectionFroid(p);
  const { blocks } = nettoyerBlocs(section.content, { section: section.title });
  const images = [];
  for (const ph of p.photos) {
    const source = data.photos.find((x) => x.id === ph.media_id);
    const image = source ? await photoRapport(source.preview_uri || source.file_uri).catch(() => null) : null;
    if (image) images.push({ ...image, legende: `${ph.legende} · ${ph.date}`, ref: ph.media_id });
  }
  const root = FileSystem.documentDirectory || FileSystem.cacheDirectory;
  if (!root) throw new Error('Stockage local indisponible.');
  const dossier = `${root}METRA_Missions_Rapports/`;
  await FileSystem.makeDirectoryAsync(dossier, { intermediates: true }).catch(() => {});
  const nom = `Compte_rendu_froid_${sur(mission?.label || mission?.reference || 'Mission')}_${p.date}.docx`;
  const temporaire = `${FileSystem.cacheDirectory}${Date.now()}_${nom}`;
  await ecrireDocxES({
    titre: `Suivi de travaux réseau de froid · visite du ${p.date.split('-').reverse().join('/')}`,
    sousTitre: [mission?.client_name, mission?.reference, mission?.label].filter(Boolean).join(' · '),
    sections: [{ title: 'Constats de la visite', blocks }],
    images,
  }, temporaire);
  // Écrit d'abord à côté, puis publié : un échec laisse le fichier précédent intact.
  await FileSystem.deleteAsync(dossier + nom, { idempotent: true }).catch(() => {});
  await FileSystem.moveAsync({ from: temporaire, to: dossier + nom });
  if (share && await Sharing.isAvailableAsync()) await Sharing.shareAsync(dossier + nom, { mimeType: DOCX_MIME, dialogTitle: 'Compte rendu réseau de froid' });
  return { uri: dossier + nom, name: nom, aVerifier: p.aVerifier };
}
