import { canonicalKnownCode, canonicalSectionCode } from './intranetStorageAliases.js';
import { analyserAnnexeMiniChaufferie } from './miniChaufferieExcel.js';
import { visitTimeLocation, isVisitTimeKey } from './visitTime.js';
/** Import Excel générique : détecte la trame, analyse via son mapping puis intègre SQLite. */

import * as XLSX from 'xlsx';
import { readTrameManifest } from './trameLibrary.js';
import { analyserRemarDetailExcel, importerRemarDetailExcel } from './remarExcelDetail.js';
import { importLocalTrame } from './trameLibraryDb.js';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system/legacy';
import { detecterTrameDepuisClasseur } from './trameRegistry.js';
import { getDb, uuidv4 } from './db.js';
import { compteursDepuisCellule, temperaturesDepuisCellule } from './releveMultiligne.js';
import { NETWORK_POINTS_KEY, NETWORK_SCHEDULE_KEY, parseNetworkPoints, pointsFromLegacy, validateNetworkPoints, validateWeeklySchedule } from './networkProgramming.js';

function valeurCellule(sheet, ref) {
  const cell = sheet?.[ref];
  if (!cell || cell.v === null || cell.v === undefined) return '';
  if (cell.t === 'd' && cell.v instanceof Date) return cell.v.toISOString().slice(0, 10);
  if (typeof cell.v === 'number' && cell.z && /[dmy]/i.test(cell.z)) {
    const d = XLSX.SSF.parse_date_code(cell.v);
    if (d) return `${d.y}-${String(d.m).padStart(2, '0')}-${String(d.d).padStart(2, '0')}`;
  }
  return String(cell.v).trim();
}

function normaliserTexte(v) {
  return String(v || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

const META_LABELS = {
  client: ['client', 'nom client', 'nom du client', 'maitre d ouvrage', "maitre d'ouvrage"],
  site: ['site', 'nom site', 'nom du site', 'residence', 'nom residence', 'nom de la residence', 'etablissement'],
  adresse: ['adresse', 'adresse du site', 'adresse site', 'localisation'],
  dateVisite: ['date de visite', 'date visite', 'date du controle', 'date du contrôle', 'date'],
};

function estLibelleMeta(v) {
  const n = normaliserTexte(v).replace(/\s*[:\-–—]\s*$/, '');
  return Object.values(META_LABELS).some((labels) => labels.some((label) => normaliserTexte(label) === n));
}

function valeurApresLibelleInline(texte, labels) {
  const brut = String(texte || '').trim();
  const n = normaliserTexte(brut);
  for (const label of labels) {
    const nl = normaliserTexte(label);
    if (!n.startsWith(nl)) continue;
    const reste = brut.slice(label.length).replace(/^\s*[:\-–—]\s*/, '').trim();
    if (reste && normaliserTexte(reste) !== nl) return reste;
  }
  return '';
}

function lireMetaParLibelle(sheet, type) {
  const labels = (META_LABELS[type] || []).map(normaliserTexte);
  if (!sheet || !labels.length) return '';
  const range = XLSX.utils.decode_range(sheet['!ref'] || 'A1:L40');
  const maxRow = Math.min(range.e.r, 39);
  const maxCol = Math.min(range.e.c, 14);

  for (let r = 0; r <= maxRow; r++) {
    for (let c = 0; c <= maxCol; c++) {
      const ref = XLSX.utils.encode_cell({ r, c });
      const brut = valeurCellule(sheet, ref);
      if (!brut) continue;
      const inline = valeurApresLibelleInline(brut, META_LABELS[type] || []);
      if (inline) return inline;
      const labelCell = normaliserTexte(brut).replace(/\s*[:\-–—]\s*$/, '');
      if (!labels.includes(labelCell)) continue;

      for (let dc = 1; dc <= 5; dc++) {
        const candidat = valeurCellule(sheet, XLSX.utils.encode_cell({ r, c: c + dc }));
        if (candidat && !estLibelleMeta(candidat)) return candidat;
      }
      for (let dr = 1; dr <= 2; dr++) {
        const candidat = valeurCellule(sheet, XLSX.utils.encode_cell({ r: r + dr, c }));
        if (candidat && !estLibelleMeta(candidat)) return candidat;
      }
    }
  }
  return '';
}

function lireMetadonnee(sheet, refConfiguree, type) {
  const directe = refConfiguree ? valeurCellule(sheet, refConfiguree) : '';
  const n = normaliserTexte(directe);
  if (directe && !estLibelleMeta(directe) && !(type !== 'dateVisite' && n === 'icpe')) return directe;
  return lireMetaParLibelle(sheet, type);
}

function nettoyerLabel(cle) {
  return cle.replace(/^Index\s*/i, '').replace(/\s*\([^)]*\)\s*$/, '').trim();
}

// Safety cap is explicit. Reaching it fails loudly instead of losing rows.
const MAX_IMPORT_TABLE_ROWS = 20000;
function borneFinTable(sheet, debut, borneHistorique = 500) {
  const range = sheet?.['!ref'] ? XLSX.utils.decode_range(sheet['!ref']) : null;
  const fin = Math.max(Number(borneHistorique || 500), range ? range.e.r + 1 : debut);
  if (fin - debut + 1 > MAX_IMPORT_TABLE_ROWS)
    throw new Error('Table Excel trop grande (' + (fin - debut + 1) +
      ' lignes) : import refusé sans troncature. Limite de sécurité : ' + MAX_IMPORT_TABLE_ROWS + '.');
  return fin;
}

function lireTable(sheet, config) {
  if (!sheet || !config) return [];
  const resultats = [];
  const debut = Number(config.startRow || 1);
  const fin = borneFinTable(sheet, debut, config.maxImportRow || 500);
  const columns = config.columns || [];
  for (let row = debut; row <= fin; row++) {
    const objet = {};
    let nonVide = false;
    for (const [col, cle] of columns) {
      const valeur = valeurCellule(sheet, `${col}${row}`);
      objet[cle] = valeur;
      if (valeur !== '') nonVide = true;
    }
    if (nonVide) resultats.push(objet);
  }
  return resultats;
}

function infererPerimetreReserveReseau(sheet, summaryRows, prestation) {
  const needle = normaliserTexte(prestation);
  if (!sheet || !summaryRows || !needle) return null;
  const trouves = new Set();
  for (const perimetre of ['Primaire', 'Secondaire']) {
    for (const row of Object.values(summaryRows[perimetre] || {})) {
      const texte = normaliserTexte(valeurCellule(sheet, `C${row}`) || valeurCellule(sheet, `E${row}`));
      if (texte && texte.includes(needle)) trouves.add(perimetre);
    }
  }
  return trouves.size === 1 ? [...trouves][0] : null;
}

function lireReseauxComplementaires(wb, config, ordreDepart) {
  const overflow = config?.overflow;
  const sheet = overflow ? wb.Sheets[overflow.sheet] : null;
  if (!overflow || !sheet) return [];
  const resultats = [];
  const debut = Number(overflow.startRow || 3);
  const fin = borneFinTable(sheet, debut, overflow.maxImportRow || 500);
  for (let row = debut; row <= fin; row++) {
    const reseau = { ordre: ordreDepart + resultats.length };
    let nonVide = false;
    for (const colonne of overflow.columns || []) {
      const valeur = valeurCellule(sheet, `${colonne.col}${row}`);
      reseau[colonne.importKey] = valeur;
      if (valeur !== '') nonVide = true;
    }
    if (nonVide) resultats.push(reseau);
  }
  return resultats;
}

export async function choisirEtAnalyserExcel() {
  const result = await DocumentPicker.getDocumentAsync({
    type: ['application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'application/vnd.ms-excel'],
    copyToCacheDirectory: true,
    multiple: false,
  });
  if (result.canceled) return null;
  const asset = result.assets[0];
  const base64 = await FileSystem.readAsStringAsync(asset.uri, { encoding: FileSystem.EncodingType.Base64 });
  const wb = XLSX.read(base64, { type: 'base64', cellDates: true });
  const analyse = analyserClasseur(wb, asset.name || 'import.xlsx');
  analyse.sourceId = `${analyse.trameId}:${analyse.nomFichier}:${empreinteLegere(base64)}`;
  return analyse;
}

function empreinteLegere(texte) {
  let hash = 2166136261;
  for (let i = 0; i < texte.length; i++) {
    hash ^= texte.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

export function analyserClasseur(wb, nomFichier) {
  const definition = wb.Sheets.METRA_TRAME ? readTrameManifest(wb) : detecterTrameDepuisClasseur(wb, valeurCellule);
  if (!definition) {
    throw new Error('Le format de ce fichier n’est associé à aucune trame connue de l’application.');
  }
  const cfg = definition.excel;
  const principale = wb.Sheets[cfg.mainSheet] || (cfg.legacyMainSheets || []).map((name) => wb.Sheets[name]).find(Boolean);
  if (!principale) throw new Error(`Feuille principale « ${cfg.mainSheet} » absente du fichier.`);

  const champs = [];
  const controles = [];
  const compteurs = [];
  const pointsMesure = [];

  for (const mapping of cfg.fieldMappings || []) {
    const mappingSheet = mapping.sheet ? wb.Sheets[mapping.sheet] : principale;
    let valeur = valeurCellule(mappingSheet, mapping.valueCell);
    let commentaire = mapping.commentCell ? valeurCellule(mappingSheet, mapping.commentCell) : '';
    if (cfg.heatNetwork) {
      const rowValue = String(mapping.valueCell || '').match(/^(?:B|C)(\d+)$/)?.[1];
      const rowComment = String(mapping.commentCell || '').match(/^C(\d+)$/)?.[1];
      if (!valeur && rowValue) valeur = valeurCellule(principale, `${mapping.type === 'controle' ? 'D' : 'E'}${rowValue}`);
      if (!commentaire && rowComment) commentaire = valeurCellule(principale, `E${rowComment}`);
    }
    // A blank visit-time cell is an explicit clearing, including on re-import.
    if (!valeur && !commentaire && !isVisitTimeKey(mapping.cle)) continue;
    const item = { sectionCode: canonicalKnownCode(mapping.sectionCode), cle: mapping.cle, valeur };
    if (mapping.type === 'controle') {
      // La cellule mélange mesure, points additionnels et observation libre.
      // Les nombres rejoignent les champs numériques ; le texte reste un
      // commentaire de contrôle, sans créer de faux point de température.
      if (/temperature/i.test(item.sectionCode || '')) {
        const lecture = temperaturesDepuisCellule({ cle: mapping.cle, texte: commentaire });
        pointsMesure.push(...lecture.points);
        if (lecture.valeur !== '') champs.push({ ...item, valeur: lecture.valeur });
        controles.push({ ...item, avis: valeur, commentaire: lecture.commentaire || '' });
      } else {
        controles.push({ ...item, avis: valeur, commentaire });
      }
    } else {
      // Une cellule de relevé peut contenir plusieurs lignes (un compteur ou
      // une température par ligne, lignes vides ignorées).
      const estIndex = Boolean(valeur) && (
        /^Index/i.test(mapping.cle) ||
        (mapping.panelId === 'p-remar-releves' && mapping.section === 'Compteur')
      );
      const estTemperature = !estIndex && /temperature/i.test(mapping.sectionCode || '') && /\n|\r/.test(valeur);
      if (estIndex) {
        const unite = (mapping.cle.match(/\(([^)]+)\)/) || [])[1] || '';
        const releves = compteursDepuisCellule({ base: nettoyerLabel(mapping.cle), destination: mapping.cle, unite, texte: valeur });
        champs.push({ ...item, valeur: releves[0]?.valeur ?? valeur });
        compteurs.push(...releves);
      } else if (estTemperature) {
        const lecture = temperaturesDepuisCellule({ cle: mapping.cle, texte: valeur });
        champs.push({ ...item, valeur: lecture.commentaire ? valeur : lecture.valeur });
        if (!lecture.commentaire) pointsMesure.push(...lecture.points);
      } else {
        champs.push(item);
      }
    }
  }

  const reseauxCfg = cfg.networks;
  const reseauxSheet = reseauxCfg ? (wb.Sheets[reseauxCfg.mainSheet || cfg.mainSheet] || principale) : null;
  const colonneReseau = reseauxCfg?.importColumn || reseauxCfg?.exportColumn || 'C';
  const colonnesCompatibles = [...new Set([colonneReseau, ...(reseauxCfg?.legacyImportColumns || ['B'])])];
  const reseauxPrincipaux = reseauxCfg ? (reseauxCfg.starts || []).map((row, index) => {
    const r = { ordre: index + 1 };
    for (const [cle, offset] of Object.entries(reseauxCfg.importOffsets || {})) {
      let valeur = '';
      for (const colonne of colonnesCompatibles) {
        valeur = valeurCellule(reseauxSheet, `${colonne}${row + offset}`);
        if (valeur !== '') break;
      }
      r[cle] = valeur;
    }
    return r;
  }).filter((r) => Object.entries(r).some(([k, v]) => k !== 'ordre' && !!v)) : [];
  const reseauxComplementaires = reseauxCfg
    ? lireReseauxComplementaires(wb, reseauxCfg, reseauxPrincipaux.length + 1)
    : [];
  let reseaux = [...reseauxPrincipaux, ...reseauxComplementaires].map((r, index) => ({ ...r, ordre: index + 1 }));
  // Les annexes dynamiques font autorité lorsqu'elles existent : un seul
  // exemplaire de chaque réseau/compteur, sans doublon avec les cases fixes.
  const modules = new Set(Object.values(definition.ui?.dynamicPanels || {}));
  if (modules.has('networks') && wb.Sheets.RESEAUX_DETAIL) {
    reseaux = XLSX.utils.sheet_to_json(wb.Sheets.RESEAUX_DETAIL, { header: 1, defval: '' })
      .slice(1).filter((row) => String(row[1] || '').trim()).map((row, index) => ({
        ordre: index + 1, nom: String(row[1]), tExt: String(row[2] ?? ''),
        tDep: String(row[3] ?? ''), courbe: String(row[4] ?? ''),
        tnc: String(row[5] ?? ''), programme: String(row[6] ?? ''),
        tRetourEcs: String(row[8] ?? ''), tStockageEcs: String(row[9] ?? ''),
      }));
  }
  if (modules.has('meters') && wb.Sheets.COMPTEURS_DETAIL) {
    const rows = XLSX.utils.sheet_to_json(wb.Sheets.COMPTEURS_DETAIL, { header: 1, defval: '' })
      .slice(1).filter((row) => String(row[0] || '').trim()).map((row) => ({
        label: String(row[0]), valeur: String(row[1] ?? ''),
        unite: String(row[2] ?? ''), destination: String(row[3] || 'supplementaire'),
      }));
    compteurs.splice(0, compteurs.length, ...rows);
  }

  // L'onglet additionnel vient uniquement de METRA ; des lignes mal
  // identifiées ne peuvent pas être rattachées au mauvais réseau.
  const annexeRegulation = wb.Sheets.PROGRAMMATION_RESEAUX;
  if (annexeRegulation) {
    const records = XLSX.utils.sheet_to_json(annexeRegulation,{header:1,defval:''}).slice(1);
    for (const line of records) {
      if (!line[2] && !line[3]) continue;
      const ordinal = Number(line[0]);
      const row = reseaux.find(r=>Number(r.ordre)===ordinal && String(r.nom||'').trim()===String(line[1]||'').trim());
      if (!row) throw new Error('Annexe PROGRAMMATION_RESEAUX : réseau introuvable ou déplacé ('+String(line[1]||ordinal)+').');
      try {
        if (line[2]) {
          const parsed = JSON.parse(String(line[2]));
          if (!Array.isArray(parsed)) throw new Error('La courbe attend une liste JSON de points.');
          row.points = validateNetworkPoints(parsed);
        }
        if (line[3]) {
          const parsed = JSON.parse(String(line[3]));
          if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed))
            throw new Error('Le programme attend un objet JSON.');
          row.schedule = validateWeeklySchedule(parsed);
        }
      } catch(error) {
        throw new Error('Programmation du réseau « '+row.nom+' » : '+String(error?.message||error));
      }
    }
  }
  // Compatibilité avec une ancienne trame Excel qui stockait plusieurs
  // températures, ligne par ligne, sans annexe JSON.
  for (const row of reseaux) if (!Array.isArray(row.points)) {
    const inferred = pointsFromLegacy(row.tExt,row.tDep);
    if (inferred.length>=2) row.points=inferred;
  }

  const visitMetadata = wb.Sheets.VISITE_METRA;
  if (visitMetadata) {
    const slot = visitTimeLocation(definition.ui?.panels);
    const sectionCode = valeurCellule(visitMetadata, 'A2');
    const cle = valeurCellule(visitMetadata, 'B2');
    if (!slot || !isVisitTimeKey(cle) || sectionCode !== canonicalSectionCode(slot.panelId, slot.section))
      throw new Error('Annexe VISITE_METRA : information de visite non reconnue.');
    // A user-edited official time cell takes precedence over an old annex.
    if (!(cfg.fieldMappings || []).some(mapping => isVisitTimeKey(mapping.cle)))
      champs.push({ sectionCode, cle, valeur: valeurCellule(visitMetadata, 'C2') });
  }

  // Annexe additionnelle des nombres typés. L'ancienne cellule mixte
  // « Nbr de bât / lgt » n'est ni convertie ni écrasée.
  const siteCounts = wb.Sheets.DONNEES_SITE_METRA;
  if (siteCounts) {
    const authorized = definition.ui?.panels?.['p-infos']?.['Informations générales'] || [];
    for (const [index, cle] of ['Nombre de bâtiments', 'Nombre de logements'].entries()) {
      const row = index + 2;
      if (valeurCellule(siteCounts, 'A' + row) !== cle)
        throw new Error('Annexe DONNEES_SITE_METRA : libellé inattendu à la ligne ' + row + '.');
      const valeur = valeurCellule(siteCounts, 'B' + row);
      if (!valeur) continue;
      if (!authorized.some((field) => field.cle === cle && field.type === 'champ'))
        throw new Error('La trame ' + definition.nom + ' ne prend pas en charge le champ ' + cle + '.');
      if (!/^(0|[1-9]\d*)$/.test(valeur) || !Number.isSafeInteger(Number(valeur)))
        throw new Error('Nombre de bâtiments/logements invalide dans DONNEES_SITE_METRA : ' + cle + '.');
      champs.push({ sectionCode: 'infos.informations_g_n_rales', cle, valeur });
    }
  }
  // Les fiches REMAR multi-instances ne sont pas contenues dans les 141
  // cellules historiques : lire l'annexe sous contrôle strict, sinon refuser.
  const miniChaufferie = analyserAnnexeMiniChaufferie(wb, definition, XLSX);
  if (miniChaufferie) {
    champs.push(...miniChaufferie.champs);
    controles.push(...miniChaufferie.controles);
  }
  const remarDetail=analyserRemarDetailExcel(wb,definition,XLSX);
  const tables = cfg.tables || {};
  const materielCfg = tables.materiel;
  const materiel = materielCfg ? lireTable(wb.Sheets[materielCfg.sheet], materielCfg).map((m) => ({ ...m, etat: m.etat || 'Bon' })) : [];

  const remarquesCfg = tables.remarques;
  const remarques = remarquesCfg ? lireTable(wb.Sheets[remarquesCfg.sheet], remarquesCfg) : [];
  if (cfg.heatNetwork?.summaryRows) {
    remarques.forEach((r) => {
      r.perimetre = infererPerimetreReserveReseau(principale, cfg.heatNetwork.summaryRows, r.prestation);
    });
  }

  const noteCfg = tables.note;
  const note = noteCfg ? valeurCellule(wb.Sheets[noteCfg.sheet], noteCfg.cell) : '';

  if (!champs.length && !controles.length && !reseaux.length && !compteurs.length && !materiel.length && !remarques.length && !remarDetail.length) {
    throw new Error(`La trame ${definition.nom} a été reconnue, mais aucune donnée exploitable n’a été trouvée.`);
  }

  const meta = cfg.metadata || {};
  const clientDetecte = lireMetadonnee(principale, meta.client, 'client');
  const siteDetecte = lireMetadonnee(principale, meta.site, 'site');
  const adresseDetectee = lireMetadonnee(principale, meta.adresse, 'adresse');
  const dateDetectee = lireMetadonnee(principale, meta.dateVisite, 'dateVisite');

  return {
    trameId: definition.id,
    trameNom: miniChaufferie ? 'MINI-CHAUFFERIE' : definition.nom,
    miniChaufferie: miniChaufferie?.marker || null,
    definitionLocale: definition.libraryManaged ? definition : null,
    nomFichier,
    client: clientDetecte || 'Client importé',
    site: siteDetecte || 'Site importé',
    adresse: adresseDetectee,
    dateVisite: dateDetectee || new Date().toISOString().slice(0, 10),
    champs, controles, reseaux, compteurs, pointsMesure, materiel, remarques, remarDetail, note,
  };
}

async function trouverClientEquivalent(db, nom) {
  const cible = normaliserTexte(nom);
  const clients = await db.getAllAsync('SELECT id, nom FROM clients');
  return clients.find((c) => normaliserTexte(c.nom) === cible) || null;
}

async function trouverSiteEquivalent(db, clientId, nom) {
  const cible = normaliserTexte(nom);
  const sites = await db.getAllAsync('SELECT id, nom_site FROM sites WHERE client_id = ?', [clientId]);
  return sites.find((s) => normaliserTexte(s.nom_site) === cible) || null;
}

export async function importerAnalyseExcel(analyse, { installationId = null } = {}) {
  const db = await getDb();
  const deja = await db.getFirstAsync(
    `SELECT entite_id FROM provenances WHERE origine = 'import_excel' AND reference_externe = ?`,
    [analyse.sourceId || `${analyse.trameId}:${analyse.nomFichier}`]
  );
  if (deja) return { visiteId: deja.entite_id, dejaImporte: true };

  if (analyse.definitionLocale) await importLocalTrame(analyse.definitionLocale);
  let visiteId;
  let etape = 'initialisation';
  await db.withTransactionAsync(async () => {
    etape = 'client et site';
    let client = await trouverClientEquivalent(db, analyse.client);
    if (!client) {
      client = { id: uuidv4() };
      await db.runAsync('INSERT INTO clients (id, nom) VALUES (?, ?)', [client.id, String(analyse.client || 'Client importé').trim()]);
    }

    let site = await trouverSiteEquivalent(db, client.id, analyse.site);
    if (!site) {
      site = { id: uuidv4() };
      await db.runAsync(
        'INSERT INTO sites (id, client_id, nom_site, adresse) VALUES (?, ?, ?, ?)',
        [site.id, client.id, String(analyse.site || 'Site importé').trim(), analyse.adresse || null]
      );
    }

    visiteId = uuidv4();
    await db.runAsync(
      `INSERT INTO visites (id, site_id, date_visite, technicien, statut, trame_id)
       VALUES (?, ?, ?, 'Import Excel', 'a_completer', ?)`,
      [visiteId, site.id, analyse.dateVisite, analyse.trameId || 'icpe_v1']
    );

    for (const item of analyse.champs) {
      await db.runAsync(
        `INSERT OR REPLACE INTO champs_visite (visite_id, section_code, cle, valeur) VALUES (?, ?, ?, ?)`,
        [visiteId, item.sectionCode, item.cle, item.valeur]
      );
    }
    for (const item of analyse.controles) {
      await db.runAsync(
        `INSERT OR REPLACE INTO controles_visite (visite_id, section_code, cle, avis, commentaire) VALUES (?, ?, ?, ?, ?)`,
        [visiteId, item.sectionCode, item.cle, item.avis || null, item.commentaire || null]
      );
    }
    await db.runAsync('INSERT INTO notes (visite_id, contenu) VALUES (?, ?)', [visiteId, analyse.note || '']);

    const locaux = await db.getAllAsync('SELECT id,nom FROM installations WHERE site_id = ? AND actif = 1', [site.id]);
    const nomLocal = analyse.nomLocal || analyse.champs.find((c) => c.cle === 'Nom du local')?.valeur;
    let installation = installationId
      ? locaux.find((i) => i.id === installationId)
      : nomLocal ? locaux.find((i) => normaliserTexte(i.nom) === normaliserTexte(nomLocal)) : locaux.length === 1 ? locaux[0] : null;
    if (installationId && !installation) throw new Error('Local absent ou appartenant à un autre site');
    if (!installation && !nomLocal && locaux.length > 1) throw new Error('Plusieurs locaux : sélectionner le local cible de l’import');
    if (!installation) {
      installation = { id: uuidv4() };
      await db.runAsync(
        `INSERT INTO installations (id, site_id, type_code, nom) VALUES (?, ?, ?, ?)`,
        [installation.id, site.id, analyse.trameId === 'reseau_chaleur_v1' ? 'sous_station' : 'chaufferie', nomLocal || (analyse.trameId === 'reseau_chaleur_v1' ? 'Sous-station principale' : 'Installation principale')]
      );
    }
    await db.runAsync('UPDATE visites SET installation_id=? WHERE id=?', [installation.id, visiteId]);

    etape = 'réseaux';
    for (const r of analyse.reseaux) {
      let permanent = await db.getFirstAsync(
        'SELECT id FROM reseaux_site WHERE installation_id = ? AND nom = ? COLLATE NOCASE',
        [installation.id, r.nom || `Réseau ${r.ordre}`]
      );
      if (!permanent) {
        permanent = { id: uuidv4() };
        await db.runAsync(
          `INSERT INTO reseaux_site (id, installation_id, type_code, nom, ordre) VALUES (?, ?, 'chauffage', ?, ?)`,
          [permanent.id, installation.id, r.nom || `Réseau ${r.ordre}`, r.ordre]
        );
      }
      const idReseau = uuidv4();
      await db.runAsync(
        `INSERT INTO reseaux (id, visite_id, reseau_site_id, ordre, nom_reseau, t_ext_c, t_dep_c, t_retour_ecs_c, t_stockage_ecs_c, courbe_de_chauffe, tnc, consigne_programme_horaire) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [idReseau, visiteId, permanent.id, r.ordre, r.nom, r.tExt, r.tDep, r.tRetourEcs||null, r.tStockageEcs||null, r.courbe, r.tnc, r.programme]
      );
      for (const [key,value] of [
        [NETWORK_POINTS_KEY,Array.isArray(r.points)?JSON.stringify(validateNetworkPoints(r.points)):null],
        [NETWORK_SCHEDULE_KEY,r.schedule?JSON.stringify(validateWeeklySchedule(r.schedule)):null],
      ]) {
        if (!value) continue;
        await db.runAsync(
          "INSERT INTO attributs_libres(id,entite_type,entite_id,cle,valeur,type_valeur) VALUES(?,'reseau',?,?,?,'json') ON CONFLICT(entite_type,entite_id,cle) DO UPDATE SET valeur=excluded.valeur",
          [uuidv4(),idReseau,key,value]);
      }
      await db.runAsync(
        `INSERT OR REPLACE INTO observations_reseau (id, reseau_site_id, visite_id, t_ext_c, t_dep_c, t_retour_ecs_c, t_stockage_ecs_c, courbe_de_chauffe, tnc, consigne_programme_horaire) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [uuidv4(), permanent.id, visiteId, r.tExt, r.tDep, r.tRetourEcs||null, r.tStockageEcs||null, r.courbe, r.tnc, r.programme]
      );
    }

    etape = 'équipements';
    const equipementsUtilises = new Set();
    for (const m of analyse.materiel) {
      const equipementsCompatibles = await db.getAllAsync(
        `SELECT id FROM equipements
         WHERE installation_id = ? AND statut = 'actif'
           AND COALESCE(type_code, '') = COALESCE(?, '') COLLATE NOCASE
           AND COALESCE(designation, '') = COALESCE(?, '') COLLATE NOCASE
           AND COALESCE(marque, '') = COALESCE(?, '') COLLATE NOCASE
           AND COALESCE(modele, '') = COALESCE(?, '') COLLATE NOCASE
           AND (? = '' OR COALESCE(numero_serie, '') = ? COLLATE NOCASE)
         ORDER BY cree_le`,
        [installation.id, m.categorie || 'non_classe', m.designation || '', m.marque || '', m.modele || '', m.numero || '', m.numero || '']
      );
      let equipement = equipementsCompatibles.find((item) => !equipementsUtilises.has(item.id)) || null;
      if (!equipement) {
        equipement = { id: uuidv4() };
        await db.runAsync(
          `INSERT INTO equipements (id, installation_id, type_code, designation, marque, modele, numero_serie, annee, statut) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'actif')`,
          [equipement.id, installation.id, m.categorie || 'non_classe', m.designation || null, m.marque || null, m.modele || null, m.numero || null, m.annee || null]
        );
      }
      const equipementId = equipement.id;
      equipementsUtilises.add(equipementId);
      for (const [cle, valeur] of Object.entries({ nombre: m.nombre, numero_materiel: m.numero, reseau_desservi: m.reseau, caracteristiques: m.caracteristiques })) {
        if (valeur == null || String(valeur).trim() === '') continue;
        await db.runAsync(`INSERT INTO attributs_libres(id,entite_type,entite_id,cle,valeur) VALUES(?,'equipement',?,?,?)
          ON CONFLICT(entite_type,entite_id,cle) DO UPDATE SET valeur=excluded.valeur,modifie_le=datetime('now')`,
        [uuidv4(), equipementId, `patrimoine.${cle}`, String(valeur)]);
      }
      const perimetre = m.perimetre === 'Primaire' || m.perimetre === 'Secondaire' ? m.perimetre : null;
      await db.runAsync(
        `INSERT INTO equipement_trames(equipement_id,trame_id,actif,perimetre) VALUES(?,?,1,?)
         ON CONFLICT(equipement_id,trame_id) DO UPDATE SET actif=1,
           perimetre=COALESCE(excluded.perimetre,equipement_trames.perimetre),modifie_le=datetime('now')`,
        [equipementId, analyse.trameId || 'icpe_v1', perimetre]
      );
      await db.runAsync(
        `INSERT INTO materiel (
          id, visite_id, equipement_id, categorie, nombre, designation, numero_materiel,
          reseau_desservi, marque, modele, caracteristiques, annee, etat, perimetre
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          uuidv4(), visiteId, equipementId, m.categorie || null, m.nombre || null,
          m.designation || null, m.numero || null, m.reseau || null, m.marque || null,
          m.modele || null, m.caracteristiques || null, m.annee || null, m.etat || 'Bon', perimetre,
        ]
      );
      await db.runAsync(
        `INSERT OR REPLACE INTO observations_equipement (id, equipement_id, visite_id, etat) VALUES (?, ?, ?, ?)`,
        [uuidv4(), equipementId, visiteId, m.etat]
      );
    }

    // La réimportation des CTA/VMC/froid/filtres/températures est atomique
    // avec l'ensemble de la visite, et ne remplace aucune visite historique.
    etape = 'annexe REMAR_DETAIL';
    if (analyse.remarDetail?.length)
      await importerRemarDetailExcel(db,visiteId,installation.id,analyse.trameId,
        analyse.remarDetail,uuidv4);

    etape = 'compteurs';
    for (const c of analyse.compteurs) {
      let permanent = await db.getFirstAsync(
        'SELECT id FROM compteurs_site WHERE installation_id = ? AND libelle = ? COLLATE NOCASE AND actif = 1',
        [installation.id, c.label]
      );
      if (!permanent) {
        permanent = { id: uuidv4() };
        await db.runAsync(
          `INSERT INTO compteurs_site (id, installation_id, type_code, libelle, unite, destination) VALUES (?, ?, ?, ?, ?, ?)`,
          [permanent.id, installation.id, c.label, c.label, c.unite, c.destination || null]
        );
      } else if (c.destination) {
        await db.runAsync('UPDATE compteurs_site SET destination=COALESCE(destination,?),modifie_le=datetime(\'now\') WHERE id=?', [c.destination, permanent.id]);
      }
      const nombre = Number(String(c.valeur).replace(',', '.'));
      await db.runAsync(
        `INSERT INTO compteurs (id, visite_id, compteur_site_id, label, valeur, unite, destination) VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [uuidv4(), visiteId, permanent.id, c.label, c.valeur, c.unite, c.destination || null]
      );
      await db.runAsync(
        `INSERT OR REPLACE INTO releves_compteur (id, compteur_site_id, visite_id, valeur_texte, valeur_nombre, unite) VALUES (?, ?, ?, ?, ?, ?)`,
        [uuidv4(), permanent.id, visiteId, c.valeur, Number.isFinite(nombre) ? nombre : null, c.unite]
      );
    }

    etape = 'températures';
    for (const p of analyse.pointsMesure || []) {
      await db.runAsync(
        'INSERT INTO points_mesure_visite(id,visite_id,libelle,unite,valeur) VALUES(?,?,?,?,?)',
        [uuidv4(), visiteId, p.libelle, p.unite || '°C', p.valeur]
      );
    }

    etape = 'réserves';
    for (const r of analyse.remarques) {
      const perimetre = r.perimetre === 'Primaire' || r.perimetre === 'Secondaire' ? r.perimetre : null;
      await db.runAsync(
        `INSERT INTO remarques (id, visite_id, poste, prestation, delai, estimatif, origine, perimetre, intranet_date_reserve, intranet_etat_avancement) VALUES (?, ?, ?, ?, ?, ?, 'Import Excel', ?, ?, ?)`,
        [uuidv4(), visiteId, r.poste, r.prestation, Number(r.delai) || null, Number(String(r.estimatif).replace(',', '.')) || null, perimetre, r.date_reserve || null, r.intranet_etat_avancement || null]
      );
    }

    etape = 'finalisation';
    await db.runAsync(
      `INSERT INTO provenances (id, entite_type, entite_id, origine, reference_externe, details_json) VALUES (?, 'visite', ?, 'import_excel', ?, ?)`,
      [
        uuidv4(), visiteId, analyse.sourceId || `${analyse.trameId}:${analyse.nomFichier}`,
        JSON.stringify({
          fichier: analyse.nomFichier,
          trameId: analyse.trameId,
          trameNom: analyse.trameNom,
          ...(analyse.miniChaufferie ? { miniChaufferie: analyse.miniChaufferie } : {}),
          client: analyse.client,
          site: analyse.site,
          dateVisite: analyse.dateVisite,
        }),
      ]
    );
  }).catch((error) => {
    throw new Error(`Import interrompu pendant l’étape « ${etape} » : ${error.message || error}`);
  });

  return { visiteId, dejaImporte: false, trameId: analyse.trameId, trameNom: analyse.trameNom };
}
