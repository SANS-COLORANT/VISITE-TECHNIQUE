import { candidateSectionCodes } from './intranetStorageAliases.js';
/** Export Excel natif Android piloté par le registre générique de trames. */

import * as XLSX from 'xlsx';
import { isVisitTimeKey } from './visitTime.js';
import { writeTrameManifest } from './trameLibrary.js';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';

import { obtenirTrame, DEFAULT_TRAME_ID } from './trameRegistry.js';
import { lireTramePourVisite } from './visitTrameContext.js';
import { ajouterAnnexeMiniChaufferie } from './miniChaufferieExcel.js';
import { formaterReleves, formaterTemperatureGroupee } from './releveMultiligne.js';
import { getDb, getVisite, listerReseaux, listerMateriel, listerRemarques, listerCompteurs, getNote } from './db.js';
import { libelleChamp, libelleSection, listerAliasesPreAllumage } from './preAllumageAliases.js';
import { chargerPreAllumageModulaire } from './preAllumageModularDb.js';
import { creerFichierSaf, dossierVisiteMetra } from './metraStorage.js';
import { readNetworkProgrammingForVisit } from './networkProgrammingDb.js';
import { construireRemarDynamiquePourRapport, remarDynamicOwnsMapping } from './remarDynamicExportDb.js';
import { networkTemperatureSeries, formatWeeklySchedule, validateWeeklySchedule, pointsFromLegacy } from './networkProgramming.js';
import { isPreviousRemarkTreatment } from './previousRemarkPolicy.js';
import { enrichirLibellesRemarques } from './remarkLabelsDb.js';
import { remarquePourExport } from './remarkPresentation.js';
import { hasEcsForVisit, isEcsFieldApplicable, isEcsOnlyContent } from './ecsApplicability.js';
import { measurementReportComment } from './visitMeasurements.js';

const XLSX_MIME = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

function etendrePlage(sheet, ref) {
  if (!sheet || !ref) return;
  const cellule = XLSX.utils.decode_cell(ref);
  if (!sheet['!ref']) {
    sheet['!ref'] = XLSX.utils.encode_range({ s: cellule, e: cellule });
    return;
  }
  const plage = XLSX.utils.decode_range(sheet['!ref']);
  plage.s.r = Math.min(plage.s.r, cellule.r);
  plage.s.c = Math.min(plage.s.c, cellule.c);
  plage.e.r = Math.max(plage.e.r, cellule.r);
  plage.e.c = Math.max(plage.e.c, cellule.c);
  sheet['!ref'] = XLSX.utils.encode_range(plage);
}

function setCell(sheet, ref, valeur) {
  if (!sheet || !ref || valeur === null || valeur === undefined || valeur === '') return;
  const existante = sheet[ref] || {};
  const numerique = typeof valeur === 'number' && Number.isFinite(valeur);
  sheet[ref] = { ...existante, v: valeur, t: numerique ? 'n' : 's' };
  delete sheet[ref].w;
  etendrePlage(sheet, ref);
}

function viderCellule(sheet, ref) {
  if (!sheet || !ref) return;
  const existante = sheet[ref] || {};
  sheet[ref] = { ...existante, v: '', t: 's' };
  delete sheet[ref].w;
  delete sheet[ref].f;
  etendrePlage(sheet, ref);
}

function supprimerDoublonsAvisCommentaire(sheet) {
  if (!sheet?.['!ref']) return;
  const plage = XLSX.utils.decode_range(sheet['!ref']);
  for (let r = plage.s.r; r <= plage.e.r; r += 1) {
    const refD = XLSX.utils.encode_cell({ r, c: 3 });
    const refE = XLSX.utils.encode_cell({ r, c: 4 });
    const d = String(sheet[refD]?.v ?? '').trim().toLowerCase();
    const e = String(sheet[refE]?.v ?? '').trim().toLowerCase();
    if (d === 'avis') viderCellule(sheet, refD);
    if (e === 'commentaire') viderCellule(sheet, refE);
  }
}

function nomLocalDepuisChamps(champs = []) {
  const lire = (cle) => String((champs.find((row) => row.cle === cle)?.valeur) || '').trim();
  return lire('Nom du local') || lire('Type de LT') || '';
}

function slugFichier(valeur) {
  return String(valeur || 'site').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-zA-Z0-9]+/g, '_').replace(/^_+|_+$/g, '') || 'site';
}

function formaterDateReserve(valeur) {
  if (!valeur) return '';
  const brut = String(valeur).trim();
  const match = brut.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (match) return `${match[3]}/${match[2]}/${match[1]}`;
  const date = new Date(brut);
  if (Number.isNaN(date.getTime())) return brut;
  const p = (n) => String(n).padStart(2, '0');
  return `${p(date.getDate())}/${p(date.getMonth() + 1)}/${date.getFullYear()}`;
}

function indexerParCle(rows = []) {
  const map = new Map();
  for (const row of rows) map.set(`${row.section_code}||${row.cle}`, row);
  return map;
}

function ajouterReseauxComplementaires(wb, reseaux, config) {
  const starts = config?.starts || [];
  const overflow = config?.overflow;
  if (!overflow || reseaux.length <= starts.length) return 0;
  const supplementaires = reseaux.slice(starts.length);
  const colonnes = overflow.columns || [];
  const aoa = [[`Réseaux complémentaires — non prévus dans les ${starts.length} blocs de la trame`], colonnes.map((c) => c.label || c.exportKey), ...supplementaires.map((reseau) => colonnes.map((c) => reseau[c.exportKey] ?? ''))];
  const sheet = XLSX.utils.aoa_to_sheet(aoa);
  sheet['!cols'] = colonnes.map((c) => ({ wch: Math.max(16, Math.min(45, String(c.label || '').length + 6)) }));
  if (wb.Sheets[overflow.sheet]) wb.Sheets[overflow.sheet] = sheet;
  else XLSX.utils.book_append_sheet(wb, sheet, overflow.sheet);
  return supplementaires.length;
}

// Les modules déclaratifs partagent l'export, sans branchement REMAR/ICPE.
function modulesDynamiques(trame) {
  const modules = Object.values(trame.ui?.dynamicPanels || {});
  return { networks: modules.includes('networks'), meters: modules.includes('meters') };
}
function ajouterAnnexeDynamique(wb, feuille, entetes, lignes) {
  if (!lignes.length) return;
  const sheet = XLSX.utils.aoa_to_sheet([entetes, ...lignes]);
  sheet['!cols'] = entetes.map((value) => ({ wch: Math.min(48, Math.max(16, String(value).length + 8)) }));
  if (wb.Sheets[feuille]) wb.Sheets[feuille] = sheet;
  else XLSX.utils.book_append_sheet(wb, sheet, feuille);
}
function exporterAnnexesDynamiques(wb, trame, reseaux, compteurs, photos) {
  const modules = modulesDynamiques(trame);
  const byKey = new Map();
  for (const p of photos || []) {
    const allowed = Number(p.inclure_export ?? (p.entite_key ? 1 : 0)) === 1;
    if (!allowed) continue; // never leak even a caption of an opted-out image
    const key = String(p.entite_key || '');
    const label = String(p.label || 'Photo').split('||')[0].trim() || 'Photo';
    byKey.set(key, [...(byKey.get(key) || []), label]);
  }
  if (modules.networks) ajouterAnnexeDynamique(wb, 'RESEAUX_DETAIL',
    ['N°', 'Réseau', 'T° ext (°C)', 'T° départ (°C)', 'Courbe de chauffe', 'TNC', 'Programme', 'Photos', 'T° retour ECS (°C)', 'T° stockage ECS (°C)'],
    reseaux.map((r, i) => [i + 1, r.nom_reseau || '',
      /\becs\b/i.test(String(r.nom_reseau||'')) ? '' : (r.t_ext_c ?? ''),
      r.t_dep_c ?? '',
      /\becs\b/i.test(String(r.nom_reseau||'')) ? '' : (r.courbe_de_chauffe ?? ''),
      r.tnc ?? '', r.consigne_programme_horaire ?? '',
      (byKey.get(r.reseau_site_id ? `reseau_site||${r.reseau_site_id}` : `reseau||${r.id}`) || []).join(' | '),
      r.t_retour_ecs_c ?? '', r.t_stockage_ecs_c ?? '']));
  if (modules.meters) ajouterAnnexeDynamique(wb, 'COMPTEURS_DETAIL',
    ['Compteur', 'Index', 'Unité', 'Destination trame', 'Précédent', 'Photos'],
    compteurs.map((c) => [c.label || '', c.valeur ?? '', c.unite || '',
      c.destination || 'supplementaire', c.valeur_precedente ?? '',
      (byKey.get(c.compteur_site_id ? `compteur_site||${c.compteur_site_id}` : `compteur||${c.id}`) || []).join(' | ')]));
}
function exporterCompteursDynamiques(sheet, compteurs, mappings, panelIds) {
  for (const m of mappings || []) {
    if (!panelIds.has(m.panelId) || m.type !== 'champ' ||
      !/compteur|index|manom/i.test(`${m.section || ''} ${m.cle || ''}`)) continue;
    const valeurs = compteurs.filter((c) => {
      const destination = String(c.destination || '').trim();
      return destination ? destination === m.cle :
        normaliserTexteCompteur(c.label) === normaliserTexteCompteur(m.cle);
    }).filter((c) => String(c.valeur ?? '').trim());
    if (valeurs.length) setCell(sheet, m.valueCell, formaterReleves(valeurs, { avecNomSeul: true }));
  }
}
function remplirTable(sheet, rows, tableConfig) {
  if (!sheet || !tableConfig) return;
  const startRow = Number(tableConfig.startRow || 1);
  const colonnes = tableConfig.exportColumns || tableConfig.columns || [];
  rows.forEach((row, index) => {
    colonnes.forEach((definition, ci) => {
      const [col, cle] = Array.isArray(definition) ? definition : [String.fromCharCode(65 + ci), definition];
      setCell(sheet, `${col}${startRow + index}`, row[cle]);
    });
  });
}

// Destination « supplementaire » : compteur ajouté sur le terrain sans ligne
// dédiée dans le modèle Excel. Il reste dans les rapports METRA mais n'est
// jamais écrit dans une ligne de la trame ni envoyé à l'Intranet.
const DESTINATION_COMPTEUR_SUPPLEMENTAIRE = 'supplementaire';

function normaliserTexteCompteur(v) {
  return String(v || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
}

/**
 * Règle historique, conservée pour les compteurs sans destination enregistrée
 * (visites antérieures à la migration 045 et jamais renommées).
 * Correction : « eau » doit être un mot entier ; « réseau » ne doit plus
 * envoyer un compteur sur la ligne EF ECS.
 */
function ligneCompteurParLibelle(compteur) {
  const txt = `${compteur?.label || ''} ${compteur?.unite || ''}`.toLowerCase();
  if (/gaz|fioul|cuve/.test(txt)) return 134;
  if (/énergie|energie|calorie|mwh|kwh|élect|elect/.test(txt)) return 135;
  if (/appoint/.test(txt) && /chauff/.test(txt)) return 136;
  if (/(eau froide|ef)/.test(txt) && /(ecs|sanitaire)/.test(txt)) return 137;
  if (/manom|pression/.test(txt) && /chauff/.test(txt)) return 138;
  if (/manom|pression/.test(txt) && /(ecs|sanitaire)/.test(txt)) return 139;
  if (/(^|[^a-zà-ÿ])eau([^a-zà-ÿ]|$)|volum/.test(txt)) return 137;
  return null;
}

function mappingsReleveCompteurs(fieldMappings = []) {
  return (fieldMappings || []).filter((m) =>
    (m.panelId === 'p-releves' || (m.panelId === 'p-remar-releves' && m.section === 'Compteur')) &&
    m.type === 'champ' && /compteur|manom/i.test(`${m.section || ''} ${m.sectionCode || ''} ${m.cle || ''}`) && m.valueCell);
}

/** Ligne Excel d'un compteur : destination explicite d'abord, libellé ensuite. */
function ligneCompteur(compteur, fieldMappings = []) {
  const destination = String(compteur?.destination || '').trim();
  if (destination === DESTINATION_COMPTEUR_SUPPLEMENTAIRE) return null;
  if (destination) {
    const mapping = mappingsReleveCompteurs(fieldMappings).find((m) => m.cle === destination);
    const row = mapping && /^[A-Z]+(\d+)$/.exec(mapping.valueCell);
    if (row) return Number(row[1]);
    return null;
  }
  // REMAR can contain pre-existing ICPE meters for the same local. Without a
  // matching explicit destination do not guess and overwrite a REMAR cell.
  if (fieldMappings.some((m) => m.panelId === 'p-remar-releves')) return null;
  return ligneCompteurParLibelle(compteur);
}

function texteCompteur(compteur) {
  if (compteur?.valeur === null || compteur?.valeur === undefined || compteur?.valeur === '') return '';
  return `${compteur.label || 'Compteur'} : ${compteur.valeur}${compteur.unite ? ` ${compteur.unite}` : ''}`;
}

function exporterCompteurs(sheet, compteurs = [], fieldMappings = []) {
  const groupes = new Map();
  for (const compteur of compteurs) {
    const ligne = ligneCompteur(compteur, fieldMappings);
    if (!ligne || !texteCompteur(compteur)) continue;
    if (!groupes.has(ligne)) groupes.set(ligne, []);
    groupes.get(ligne).push(compteur);
  }
  // Compteurs du même type : une seule cellule, une ligne « nom : index unité » chacun.
  for (const [ligne, liste] of groupes.entries()) setCell(sheet, `C${ligne}`, formaterReleves(liste, { avecNomSeul: true }));
}

function exporterCompteursReseauChaleur(sheet, compteurs = [], fieldMappings = []) {
  const norm = normaliserTexteCompteur;
  const clean = (v) => String(v || '').replace(/^Index\s*/i, '').replace(/\s*\([^)]*\)\s*$/, '').trim();
  const mappings = mappingsReleveCompteurs(fieldMappings);
  for (const mapping of mappings) {
    const cible = norm(clean(mapping.cle));
    // Destination explicite prioritaire : un compteur renommé reste exporté.
    const explicites = compteurs.filter((c) => c.destination === mapping.cle);
    const historiques = /^Index/i.test(mapping.cle || '')
      ? compteurs.filter((c) => !c.destination && (norm(c.label) === cible || norm(clean(c.label)) === cible)) : [];
    // Sans destination, conserver la sélection historique. Avec destination,
    // garder tous les relevés plutôt que perdre silencieusement les doublons.
    const selection = explicites.length ? [...explicites, ...historiques] : historiques.slice(0, 1);
    const renseignes = selection.filter((c) => c.valeur != null && c.valeur !== '');
    if (!renseignes.length) continue;
    const valeur = formaterReleves(renseignes);
    setCell(sheet, mapping.valueCell, valeur);
    if (/^C\d+$/.test(mapping.valueCell || '')) setCell(sheet, `E${mapping.valueCell.slice(1)}`, valeur);
  }
}

function normaliserMaterielPourExport(materiel = []) {
  return materiel.map((m) => ({ ...m, nombre: m.nombre ?? m.nb ?? 1, numero_materiel: m.numero_materiel ?? m.numero ?? '', reseau_desservi: m.reseau_desservi ?? m.reseau ?? '', caracteristiques: m.caracteristiques ?? '', categorie: m.categorie || m.type_code || 'Équipement', designation: m.designation || m.categorie || 'Équipement' }));
}

function normaliserRemarquesPourExport(remarques = [], trameId = '') {
  return remarques.map((r) => ({
    ...remarquePourExport(r),
    // A treated historical remark remains a "Remarque particulière". Its
    // equipment scope is retained in the explicit treatment text; the VMC
    // display label must not replace the nature of this closed notice.
    poste: trameId === 'vmc' && !isPreviousRemarkTreatment(r) && String(r.reference_libelle || '').trim()
      ? String(r.reference_libelle).trim() : r.poste,
    date_reserve: formaterDateReserve(r.intranet_date_reserve || r.cree_le),
  }));
}

function categorieResumeReseau(poste) {
  const p = String(poste || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  if (p.includes('p2') || p.includes('entretien')) return 'P2';
  if (p.includes('p3') || p.includes('garantie totale')) return 'P3';
  if (p.includes('conform')) return 'Conformite';
  if (p.includes('amelior')) return 'Amelioration';
  return 'Remarque';
}

function ecrireResumeReseauChaleur(sheet, remarques = [], summaryRows = {}) {
  for (const perimetre of ['Primaire', 'Secondaire']) {
    const rows = summaryRows?.[perimetre] || {};
    const groupe = remarques.filter((r) => r.perimetre === perimetre);
    for (const [categorie, row] of Object.entries(rows)) {
      const textes = groupe
        .filter((r) => categorieResumeReseau(r.poste) === categorie)
        .map((r) => String(r.prestation || '').trim())
        .filter(Boolean);
      const avis = textes.length ? 'N.S' : 'S.O';
      const commentaire = textes.length ? textes.join('\n\n') : 'Sans Objet.';
      setCell(sheet, `B${row}`, avis);
      setCell(sheet, `C${row}`, commentaire);
      setCell(sheet, `D${row}`, avis);
      setCell(sheet, `E${row}`, commentaire);
    }
  }
}

function validerPerimetresReseauChaleur(materiel = [], remarques = []) {
  const valides = new Set(['Primaire', 'Secondaire']);
  const materielNonClasse = materiel.filter((m) => !valides.has(m.perimetre));
  // Les réserves générales sans périmètre restent dans la feuille REMARQUES.
  // Seules celles explicitement classées alimentent les dix lignes de synthèse.
  if (materielNonClasse.length) {
    throw new Error(`${materielNonClasse.length} équipement(s) Réseau de chaleur doivent être classés Primaire ou Secondaire avant l’export.`);
  }
}

function ajouterFeuillePreAllumageModulaire(wb, modele, champsMap, controlesMap) {
  if (!modele) return;
  const lignes = [['Panneau', 'Local / rubrique', 'Champ / contrôle', 'Avis', 'Valeur / commentaire']];
  for (const rubrique of modele.rubriques || []) {
    for (const champ of rubrique.champs || []) {
      const key = `${rubrique.section_code}||${champ.cle_stockage}`;
      const saisie = champsMap.get(key);
      const controle = controlesMap.get(key);
      lignes.push([rubrique.panel_id, rubrique.nom, champ.libelle, champ.type_code === 'controle' ? (controle?.avis || '') : '', champ.type_code === 'controle' ? (controle?.commentaire || '') : (saisie?.valeur || '')]);
    }
  }
  const feuille = XLSX.utils.aoa_to_sheet(lignes);
  feuille['!cols'] = [{ wch: 24 }, { wch: 34 }, { wch: 58 }, { wch: 12 }, { wch: 72 }];
  const nom = 'PRE-ALLUMAGE MODULAIRE';
  if (wb.Sheets[nom]) wb.Sheets[nom] = feuille;
  else XLSX.utils.book_append_sheet(wb, feuille, nom);
}

async function construireClasseur(visiteId) {
  const db = await getDb();
  const visite = await getVisite(visiteId);
  if (!visite) throw new Error('Visite introuvable');
  const trame = await lireTramePourVisite(db, visite);
  const cfg = trame.excel;
  if (!cfg?.templateBase64) throw new Error(`Aucun modèle Excel configuré pour la trame ${trame.nom}.`);

  const [champs, controles, reseauxBruts, compteursBruts, materielBrut, remarquesBrutes, note, aliases, modelePreAllumage, pointsLibresBruts, photosDynamiques] = await Promise.all([
    db.getAllAsync(`SELECT * FROM champs_visite WHERE visite_id = ?`, [visiteId]),
    db.getAllAsync(`SELECT * FROM controles_visite WHERE visite_id = ?`, [visiteId]),
    listerReseaux(visiteId), listerCompteurs(visiteId), listerMateriel(visiteId), listerRemarques(visiteId), getNote(visiteId),
    trame.id === 'pre_allumage' ? listerAliasesPreAllumage(visiteId) : Promise.resolve({}),
    trame.id === 'pre_allumage' ? chargerPreAllumageModulaire(visiteId) : Promise.resolve(null),
    db.getAllAsync('SELECT libelle,valeur,unite FROM points_mesure_visite WHERE visite_id=? ORDER BY cree_le,id', [visiteId]),
    modulesDynamiques(trame).networks || modulesDynamiques(trame).meters
      ? db.getAllAsync('SELECT entite_key,label,inclure_export FROM photos WHERE visite_id=? ORDER BY cree_le,id', [visiteId])
      : Promise.resolve([]),
  ]);

  const ecsPresent = hasEcsForVisit(champs);
  const reseaux = reseauxBruts.filter(row => ecsPresent || !isEcsOnlyContent(row.nom_reseau));
  const compteurs = compteursBruts.filter(row => ecsPresent || !isEcsOnlyContent(row.label, row.destination));
  const pointsLibres = pointsLibresBruts.filter(row => ecsPresent || !isEcsOnlyContent(row.libelle));

  const remarDynamic = (trame.familyId || trame.id) === 'remar_v1'
    ? await construireRemarDynamiquePourRapport(visiteId,trame)
    : { replacements:new Map(),details:[],ambiguous:[],unsupported:[],hasDynamic:false };

  const programmed = await readNetworkProgrammingForVisit(db, visiteId);
  const reseauxExport = reseaux.map((row) => {
    const extra = programmed.get(row.id);
    if (!extra) return row;
    const output = { ...row };
    if (extra.points?.length) {
      let temperatures;
      try { temperatures = networkTemperatureSeries(extra.points); }
      catch (error) { throw new Error('Courbe du réseau « ' + (row.nom_reseau || row.id) + ' » invalide : ' + error.message); }
      output.t_ext_c = temperatures.ext;
      output.t_dep_c = temperatures.dep;
    } else if (Array.isArray(extra.points) && pointsFromLegacy(row.t_ext_c, row.t_dep_c).length) {
      // An explicitly cleared multipoint curve must not resurrect the old
      // multiline series. Independent scalar measurements remain available.
      output.t_ext_c = '';
      output.t_dep_c = '';
    }
    const hasSchedule = extra.schedule && Object.values(extra.schedule.days || {})
      .some(periods=>Array.isArray(periods) && periods.length > 0);
    if (hasSchedule) {
      try { validateWeeklySchedule(extra.schedule); output.consigne_programme_horaire = formatWeeklySchedule(extra.schedule); }
      catch (error) { throw new Error('Programme du réseau « ' + (row.nom_reseau || row.id) + ' » invalide : ' + error.message); }
    }
    return output;
  });
  const structured = reseaux.flatMap((row,index) => {
    const extra = programmed.get(row.id);
    if (!extra || (!Array.isArray(extra.points) && !extra.schedule)) return [];
    // Keep an explicit [] and an empty schedule: absence and clearing are not
    // interchangeable during import or when an older multiline row exists.
    return [[index+1,row.nom_reseau || '',Array.isArray(extra.points) ? JSON.stringify(extra.points) : '',
      extra.schedule ? JSON.stringify(extra.schedule) : '']];
  });
  const materiel = normaliserMaterielPourExport(materielBrut.filter(row => ecsPresent
    || !isEcsOnlyContent(row.categorie, row.designation)));
  const remarques = normaliserRemarquesPourExport(
    await enrichirLibellesRemarques(db, visiteId, remarquesBrutes, trame), trame.id);
  if (cfg.heatNetwork) validerPerimetresReseauChaleur(materiel, remarques);
  const champsMap = indexerParCle(champs);
  const controlesMap = indexerParCle(controles);
  const wb = XLSX.read(cfg.templateBase64, { type: 'base64', cellStyles: true, cellNF: true, bookVBA: true });
  ajouterAnnexeMiniChaufferie(wb, trame, champs, controles, XLSX);
  if (structured.length) {
    const programming = XLSX.utils.aoa_to_sheet([
      ['N° réseau', 'Nom du réseau', 'Courbe points JSON', 'Programme hebdomadaire JSON'],
      ...structured,
    ]);
    programming['!cols'] = [{wch:14},{wch:30},{wch:65},{wch:75}];
    XLSX.utils.book_append_sheet(wb, programming, 'PROGRAMMATION_RESEAUX');
  }
  // Ne jamais inventer la ventilation de la cellule historique « bât/lgt ».
  // Les deux champs typés possèdent une annexe réversible plutôt que de
  // remplacer la ligne fixe du modèle ICPE (compatible anciens classeurs).
  const siteCountNames = ['Nombre de bâtiments', 'Nombre de logements'];
  const typedCounts = siteCountNames.map((cle) => champs.find((row) =>
    row.section_code === 'infos.informations_g_n_rales' && row.cle === cle)?.valeur ?? '');
  if (typedCounts.some((value) => String(value).trim() !== '')) {
    const countsSheet = XLSX.utils.aoa_to_sheet([
      ['Information du site', 'Valeur'],
      ...siteCountNames.map((cle, i) => [cle, typedCounts[i]]),
    ]);
    countsSheet['!cols'] = [{ wch: 32 }, { wch: 20 }];
    if (wb.Sheets.DONNEES_SITE_METRA) wb.Sheets.DONNEES_SITE_METRA = countsSheet;
    else XLSX.utils.book_append_sheet(wb, countsSheet, 'DONNEES_SITE_METRA');
  }
  // Templates without an official time cell keep this visit metadata in a reversible annex.
  const visitTimeRow = champs.find(row => isVisitTimeKey(row.cle));
  if (visitTimeRow && !(cfg.fieldMappings || []).some(mapping => isVisitTimeKey(mapping.cle))) {
    const visitSheet = XLSX.utils.aoa_to_sheet([
      ['Section', 'Information de visite', 'Valeur'],
      [visitTimeRow.section_code, visitTimeRow.cle, visitTimeRow.valeur ?? ''],
    ]);
    visitSheet['!cols'] = [{ wch: 36 }, { wch: 25 }, { wch: 20 }];
    if (wb.Sheets.VISITE_METRA) wb.Sheets.VISITE_METRA = visitSheet;
    else XLSX.utils.book_append_sheet(wb, visitSheet, 'VISITE_METRA');
  }
  const sheetPrincipale = wb.Sheets[cfg.mainSheet];
  if (!sheetPrincipale) throw new Error(`Feuille principale « ${cfg.mainSheet} » absente du modèle ${trame.nom}.`);

  supprimerDoublonsAvisCommentaire(sheetPrincipale);

  const meta = cfg.metadata || {};
  const nomLocal = nomLocalDepuisChamps(champs);
  const dateGenerale = String(champs.find((row) => row.cle === 'Date de la visite')?.valeur || champs.find((row) => row.cle === 'Date de visite')?.valeur || visite.date_visite || '').trim();
  [meta.client, meta.site, meta.adresse, meta.dateVisite, 'C1', 'C2', 'C3', 'C5'].filter((ref, index, refs) => ref && !['B1', 'B2', 'B3', 'B5'].includes(ref) && refs.indexOf(ref) === index).forEach((ref) => viderCellule(sheetPrincipale, ref));
  setCell(sheetPrincipale, 'B1', visite.nom_client || '');
  setCell(sheetPrincipale, 'B2', visite.nom_site || '');
  setCell(sheetPrincipale, 'B3', cfg.heatNetwork ? (visite.adresse || '') : nomLocal);
  setCell(sheetPrincipale, 'B5', dateGenerale);
  setCell(sheetPrincipale, meta.type, trame.nom);

  if (trame.id === 'pre_allumage') {
    const rubriquesParCode = new Map((modelePreAllumage?.rubriques || []).map((r) => [r.section_code, r]));
    const premieresLignes = new Map();
    for (const mapping of cfg.fieldMappings || []) {
      const ligne = XLSX.utils.decode_cell(mapping.valueCell).r + 1;
      const rubrique = rubriquesParCode.get(mapping.sectionCode);
      const champModulaire = rubrique?.champs?.find((c) => c.cle_stockage === mapping.cle);
      setCell(sheetPrincipale, `A${ligne}`, champModulaire?.libelle || libelleChamp(mapping.sectionCode, mapping.cle, aliases));
      if (!premieresLignes.has(mapping.sectionCode) || ligne < premieresLignes.get(mapping.sectionCode).ligne) premieresLignes.set(mapping.sectionCode, { ligne, mapping });
    }
    for (const { ligne, mapping } of premieresLignes.values()) {
      const rubrique = rubriquesParCode.get(mapping.sectionCode);
      if (ligne > 3) setCell(sheetPrincipale, `A${ligne - 3}`, rubrique?.nom || libelleSection(mapping.panelId, mapping.section, aliases));
    }
  }

  ajouterFeuillePreAllumageModulaire(wb, modelePreAllumage, champsMap, controlesMap);

  for (const mapping of cfg.fieldMappings || []) {
    const mappingSheet = wb.Sheets[mapping.sheet || cfg.mainSheet];
    if (!isEcsFieldApplicable(mapping.panelId, mapping.section, mapping, ecsPresent)) {
      // Garder les adresses du modèle officiel pour le réimport ; aucune ligne
      // SQLite n'est supprimée lorsque la visite ne concerne pas l'ECS.
      for (const address of [mapping.valueCell, mapping.commentCell].filter(Boolean)) {
        viderCellule(mappingSheet, address);
        const row = XLSX.utils.decode_cell(address).r;
        mappingSheet['!rows'] = mappingSheet['!rows'] || [];
        mappingSheet['!rows'][row] = { ...(mappingSheet['!rows'][row] || {}), hidden: true };
      }
      if (cfg.heatNetwork) {
        const row = String(mapping.valueCell || '').match(/\d+$/)?.[0];
        if (row) { viderCellule(mappingSheet, `D${row}`); viderCellule(mappingSheet, `E${row}`); }
      }
      continue;
    }
    const lookup = `${mapping.sectionCode}||${mapping.cle}`;
    const storageKeys = candidateSectionCodes(trame,mapping.panelId,mapping.section,
      {cle:mapping.cle,type:mapping.type}).map(code => `${code}||${mapping.cle}`);
    const champ = storageKeys.map(key=>champsMap.get(key))
      .find(row=>row && ((mapping.panelId === 'p-releves' && mapping.section === 'Températures et pH')
        || String(row.valeur ?? '').trim())) || champsMap.get(lookup);
    const controle = storageKeys.map(key=>controlesMap.get(key))
      .find(row=>row && (row.avis || row.commentaire)) || controlesMap.get(lookup);
    // La nouvelle interface REMAR n'ecrit jamais dans les champs legacy :
    // projection uniquement lors de l'export, en preservant les anciennes
    // visites et les cellules officielles deja definies.
    const replaceDynamic = remarDynamic.replacements.get(
      [mapping.panelId,mapping.section,mapping.cle].join('||')
    );
    if (replaceDynamic) {
      if (mapping.type==='champ') {
        if (replaceDynamic.valeur == null || replaceDynamic.valeur === '') viderCellule(mappingSheet,mapping.valueCell);
        else setCell(mappingSheet,mapping.valueCell,replaceDynamic.valeur);
      } else {
        if (replaceDynamic.avis == null || replaceDynamic.avis === '') viderCellule(mappingSheet,mapping.valueCell);
        else setCell(mappingSheet,mapping.valueCell,replaceDynamic.avis);
        if (replaceDynamic.commentaire == null || replaceDynamic.commentaire === '') viderCellule(mappingSheet,mapping.commentCell);
        else setCell(mappingSheet,mapping.commentCell,replaceDynamic.commentaire);
      }
      continue;
    }
    // Une fiche REMAR dynamique remplace les anciennes cellules plates du
    // même panneau. Une absence de valeur courante ne ressuscite pas un relevé
    // périmé, y compris dans un Excel exporté après plusieurs visites.
    if (remarDynamicOwnsMapping(mapping,remarDynamic)) {
      viderCellule(mappingSheet,mapping.valueCell);
      if(mapping.type==='controle' && mapping.commentCell)
        viderCellule(mappingSheet,mapping.commentCell);
      continue;
    }
    if (mapping.type === 'champ') {
      // Les emplacements fixes « Réseau 1...5 » restent compatibles avec
      // les fichiers REMAR : lorsque l'utilisateur ne les a pas saisis
      // séparément, ils reflètent les noms de réseaux du module dynamique.
      // Les champs déjà renseignés ne sont jamais écrasés.
      if ((trame.familyId || trame.id)==='remar_v1' &&
          trame.ui?.dynamicPanels?.[mapping.panelId] === 'networks' &&
          reseauxExport.length > 0) {
        const position = /^Réseau ([1-9][0-9]*)$/i.exec(String(mapping.cle || ''));
        if (position) {
          const reseau = reseauxExport[Number(position[1]) - 1];
          viderCellule(mappingSheet,mapping.valueCell);
          if (reseau?.nom_reseau) setCell(mappingSheet,mapping.valueCell,reseau.nom_reseau);
          continue;
        }
      }
      if (!champ && trame.ui?.dynamicPanels?.[mapping.panelId] === 'networks') {
        const position = /^Réseau ([1-9][0-9]*)$/i.exec(String(mapping.cle || ''));
        const reseau = position ? reseauxExport[Number(position[1]) - 1] : null;
        if (reseau?.nom_reseau) setCell(mappingSheet, mapping.valueCell, reseau.nom_reseau);
      }
      // Dès que des compteurs existent, leurs relevés font autorité. Ne pas
      // ressusciter l'ancien index Excel après effacement ou réaffectation.
      const remarMeter = mapping.panelId === 'p-remar-releves' && mapping.section === 'Compteur';
      if (remarMeter && compteurs.length) {
        // Les index actuels de compteurs font autorité, même si l'index
        // historique du champ existe toujours dans SQLite.
        viderCellule(mappingSheet,mapping.valueCell);
        continue;
      }
      if ((mapping.panelId === 'p-releves' || remarMeter) &&
          ((compteurs.length && /^Index/i.test(mapping.cle || '')) || compteurs.some((c) => c.destination === mapping.cle))) {
        setCell(mappingSheet, mapping.valueCell, '');
        if (cfg.heatNetwork && /^C\d+$/.test(mapping.valueCell || '')) setCell(mappingSheet, `E${mapping.valueCell.slice(1)}`, '');
        continue;
      }
      if (champ) {
        setCell(mappingSheet, mapping.valueCell, champ.valeur);
        if (cfg.heatNetwork && /^C\d+$/.test(mapping.valueCell || '')) {
          setCell(mappingSheet, `E${mapping.valueCell.slice(1)}`, champ.valeur);
        }
      }
      continue;
    }
    if (controle) {
      const commentaire = /temperature/i.test(mapping.sectionCode || '') ? formaterTemperatureGroupee(mapping.cle, controle.commentaire, pointsLibres) : controle.commentaire;
      setCell(mappingSheet, mapping.valueCell, controle.avis);
      setCell(mappingSheet, mapping.commentCell, commentaire);
      if (cfg.heatNetwork?.mirrorControlColumns && /^B\d+$/.test(mapping.valueCell || '')) {
        const row = mapping.valueCell.slice(1);
        setCell(mappingSheet, `D${row}`, controle.avis);
        setCell(mappingSheet, `E${row}`, commentaire);
      }
    }
    if (mapping.panelId === 'p-releves' && champ) {
      const valeurReleve = /temperature/i.test(mapping.sectionCode || '')
        ? measurementReportComment(formaterTemperatureGroupee(mapping.cle, champ.valeur, pointsLibres), controle?.commentaire, true)
        : champ.valeur;
      const celluleReleve = mapping.commentCell || mapping.valueCell;
      if (valeurReleve == null || valeurReleve === '') viderCellule(mappingSheet, celluleReleve);
      else setCell(mappingSheet, celluleReleve, valeurReleve);
      if (cfg.heatNetwork && mapping.commentCell && /^C\d+$/.test(mapping.commentCell)) {
        const miroir = `E${mapping.commentCell.slice(1)}`;
        if (valeurReleve == null || valeurReleve === '') viderCellule(mappingSheet, miroir);
        else setCell(mappingSheet, miroir, valeurReleve);
      }
    }
  }

  const reseauxCfg = cfg.networks;
  if (reseauxCfg) {
    const sheetReseaux = wb.Sheets[reseauxCfg.mainSheet || cfg.mainSheet] || sheetPrincipale;
    const colonne = reseauxCfg.exportColumn || 'C';
    reseauxExport.slice(0, (reseauxCfg.starts || []).length).forEach((r, i) => {
      const debut = reseauxCfg.starts[i];
      Object.entries(reseauxCfg.exportOffsets || {}).forEach(([champ, offset]) => setCell(sheetReseaux, `${colonne}${debut + offset}`, r[champ]));
    });
  }
  const reseauxSupplementaires = reseauxCfg ? ajouterReseauxComplementaires(wb, reseauxExport, reseauxCfg) : 0;
  const dyn = modulesDynamiques(trame);
  if (cfg.heatNetwork) exporterCompteursReseauChaleur(sheetPrincipale, compteurs, cfg.fieldMappings);
  else if (dyn.meters) {
    const panelIds = new Set(Object.entries(trame.ui.dynamicPanels || {})
      .filter(([, type]) => type === 'meters').map(([id]) => id));
    exporterCompteursDynamiques(sheetPrincipale, compteurs, cfg.fieldMappings, panelIds);
  } else if ((cfg.fieldMappings || []).some((m) =>
    m.panelId === 'p-releves' && /compteur|manom/i.test(m.section || ''))) {
    exporterCompteurs(sheetPrincipale, compteurs, cfg.fieldMappings);
  }
  // On n'écrase aucune case officielle ni aucun autre onglet métier.
  exporterAnnexesDynamiques(wb, trame, reseauxExport, compteurs, photosDynamiques);
  // Annexe reversiblement identifiable, separee du classeur officiel REMAR.
  // Aucun champ historique n'est supprime ni deplace.
  if (remarDynamic.details.length) ajouterAnnexeDynamique(wb,'REMAR_DETAIL',
    ['Famille','Parent','Parent ID','Element','Element ID','Type','Onglet','Rubrique','Champ','Valeur','Avis','Commentaire','Source visite','Statut','Unité'],
    remarDynamic.details.filter(row => ecsPresent || !isEcsOnlyContent(row[1], row[3], row[7], row[8])));
  const remarWarnings = [...remarDynamic.ambiguous,...remarDynamic.unsupported];
  if (remarWarnings.length) ajouterAnnexeDynamique(wb,'REMAR_AVERTISSEMENTS',
    ['Point à vérifier'],remarWarnings.map(x=>[x]));
  const tables = cfg.tables || {};
  if (tables.materiel) remplirTable(wb.Sheets[tables.materiel.sheet], materiel, tables.materiel);
  if (tables.remarques) remplirTable(wb.Sheets[tables.remarques.sheet], remarques, tables.remarques);
  if (cfg.heatNetwork?.summaryRows) ecrireResumeReseauChaleur(sheetPrincipale, remarques, cfg.heatNetwork.summaryRows);
  const noteCfg = tables.note;
  if (noteCfg) setCell(wb.Sheets[noteCfg.sheet], noteCfg.cell, note?.contenu || '');
  if (pointsLibres.length) XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([
    ['Point de mesure', 'Valeur', 'Unité'], ...pointsLibres.map(p => [p.libelle,p.valeur || '',p.unite]),
  ]), 'MESURES_COMPLEMENTAIRES');

  if (trame.libraryManaged) writeTrameManifest(wb, trame);
  return { wb, visite, trame, stats: { champs: champs.length, controles: controles.length, reseaux: reseaux.length, compteurs: compteurs.length, reseauxSupplementaires, materiel: materiel.length, remarques: remarques.length } };
}

async function preparerExport(visiteId) {
  const { wb, visite, trame, stats } = await construireClasseur(visiteId);
  let base64;
  try { base64 = XLSX.write(wb, { type: 'base64', bookType: 'xlsx', compression: true }); }
  catch (e) { throw new Error(`Impossible de générer le classeur Excel : ${e?.message || e}`); }
  if (!base64 || base64.length < 100) throw new Error('Le fichier Excel généré est vide ou invalide.');
  const db = await getDb();
  const nomLocal = nomLocalDepuisChamps(await db.getAllAsync(`SELECT * FROM champs_visite WHERE visite_id = ?`, [visiteId]));
  const morceauxNom = ['Visite', slugFichier(visite.nom_site)];
  if (nomLocal) morceauxNom.push(slugFichier(nomLocal));
  const nomFichier = `${morceauxNom.join('_')}.xlsx`;
  return { base64, nomFichier, trame, stats };
}

async function enregistrerExcelSurAppareil(visiteId) {
  const { base64, nomFichier, trame, stats } = await preparerExport(visiteId);
  const dossier = await dossierVisiteMetra(visiteId, 'Exports');
  if (!dossier) return { annule: true, nomFichier, trameId: trame.id, trameNom: trame.nom, stats };
  try {
    const uri = await creerFichierSaf(dossier, nomFichier, XLSX_MIME, base64);
    return { annule: false, enregistre: true, uri, nomFichier, trameId: trame.id, trameNom: trame.nom, stats };
  } catch (e) {
    throw new Error(`Impossible d’enregistrer l’Excel dans Documents/METRA : ${e?.message || e}`);
  }
}

async function partagerExcel(visiteId) {
  const { base64, nomFichier, trame, stats } = await preparerExport(visiteId);
  const dossier = FileSystem.cacheDirectory || FileSystem.documentDirectory;
  if (!dossier) throw new Error('Stockage local Android indisponible');
  const chemin = dossier + nomFichier;
  await FileSystem.writeAsStringAsync(chemin, base64, { encoding: FileSystem.EncodingType.Base64 });
  if (!(await Sharing.isAvailableAsync())) throw new Error('Le partage de fichiers n’est pas disponible sur cet appareil.');
  await Sharing.shareAsync(chemin, { mimeType: XLSX_MIME, dialogTitle: `Partager la visite — ${trame.nom}`, UTI: 'org.openxmlformats.spreadsheetml.sheet' });
  return { nomFichier, trameId: trame.id, trameNom: trame.nom, stats, chemin };
}

async function exporterEtPartager(visiteId) {
  try { return await enregistrerExcelSurAppareil(visiteId); }
  catch (e) { if (/Documents\/METRA|dossier METRA/i.test(String(e?.message || e))) return partagerExcel(visiteId); throw e; }
}

export { construireClasseur, preparerExport, enregistrerExcelSurAppareil, partagerExcel, exporterEtPartager };
