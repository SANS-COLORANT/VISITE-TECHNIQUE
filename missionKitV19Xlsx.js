/**
 * Écriture directe dans une copie du vrai kit d'hybridation V19 (.xlsx).
 * Module pur : on lui passe le XML du classeur (workbook.xml, ses relations)
 * et celui de la feuille Saisie ; il rend le XML modifié.
 *
 * Règles (spécification du 7 décembre 2026) :
 *   - profil déclaré : version, feuille, noms définis attendus (empreinte de
 *     structure), adresses d'entrée autorisées et leur type ;
 *   - seules ces adresses sont écrites ; une cellule qui porte une formule
 *     n'est jamais écrite (refus avant publication) ;
 *   - le style de chaque cellule est gardé, la date part en vraie date Excel ;
 *   - une entrée sans valeur dans METRA est vidée : le kit livré contient un
 *     projet d'exemple qui ne doit pas passer dans l'étude ;
 *   - recalcul complet demandé à l'ouverture (fullCalcOnLoad).
 * Le reste du paquet (formules, feuilles, graphiques, noms, styles) n'est pas
 * touché.
 */

const POINTS_LE = [1, 2, 3];

export const KIT_V19_PROFIL = Object.freeze({
  version: 'V19',
  feuille: 'Saisie',
  // Empreinte : noms définis du kit et l'adresse qu'ils doivent viser.
  noms: Object.freeze({
    Projet_MOA: 'B5', Projet_Site: 'B6', Projet_Install: 'B7', Projet_Ref: 'B8', Projet_Date: 'B9',
    ECS_gaz: 'B17', DJU_normal: 'B18', T_int: 'B22', T_base: 'B23', Eta: 'B24',
    Chaud_nb: 'B29', Chaud_P: 'B30', Pointe_doc: 'B31',
    ...Object.fromEntries(POINTS_LE.flatMap((i) => [[`LE_T${i}`, `B${34 + i}`], [`LE_R${i}`, `C${34 + i}`]])),
    Abo_gaz: 'B57', Maint_P2: 'B58', Maint_P3: 'B59',
  }),
  // Adresses d'entrée autorisées (feuille Saisie).
  entrees: Object.freeze([
    'B5', 'B6', 'B7', 'B8', 'B9',
    'B13', 'C13', 'D13', 'B14', 'C14', 'D14', 'B15', 'C15', 'D15',
    'B17', 'B18', 'B22', 'B23', 'B24', 'B29', 'B30', 'B31',
    'B35', 'C35', 'B36', 'C36', 'B37', 'C37',
    'B41', 'B42', 'B43', 'B44', 'B45',
    'B49', 'C49', 'B50', 'C50', 'B51', 'C51', 'B52', 'C52',
    'B57', 'B58', 'B59',
    ...Array.from({ length: 12 }, (_, i) => [`B${80 + i}`, `C${80 + i}`]).flat(),
  ]),
  vides: 'effacer',
});

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const unesc = (s) => String(s).replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');

export function colonneIndex(ref) {
  const lettres = /^([A-Z]+)/.exec(ref)?.[1] || '';
  return [...lettres].reduce((n, c) => n * 26 + (c.charCodeAt(0) - 64), 0);
}
const ligneDe = (ref) => Number(/(\d+)$/.exec(ref)?.[1] || 0);

/** Chemin de la feuille `nom` dans le paquet (ex. « xl/worksheets/sheet2.xml »). */
export function cheminFeuille(workbookXml, relsXml, nom) {
  const sheet = [...String(workbookXml).matchAll(/<sheet\b[^>]*>/g)].map((m) => m[0])
    .find((tag) => unesc(/\bname="([^"]*)"/.exec(tag)?.[1] || '') === nom);
  if (!sheet) return null;
  const rid = /\br:id="([^"]+)"/.exec(sheet)?.[1];
  const rel = [...String(relsXml).matchAll(/<Relationship\b[^>]*>/g)].map((m) => m[0]).find((tag) => /\bId="([^"]+)"/.exec(tag)?.[1] === rid);
  const cible = rel && /\bTarget="([^"]+)"/.exec(rel)?.[1];
  if (!cible) return null;
  return cible.startsWith('/') ? cible.slice(1) : `xl/${cible}`;
}

/** Noms définis du classeur : { nom: 'Feuille!$B$5' }. */
export function nomsDefinis(workbookXml) {
  const out = {};
  for (const m of String(workbookXml).matchAll(/<definedName\b([^>]*)>([^<]*)<\/definedName>/g)) {
    const nom = /\bname="([^"]+)"/.exec(m[1])?.[1];
    if (nom && !/\blocalSheetId=/.test(m[1])) out[nom] = unesc(m[2]);
  }
  return out;
}

const regCellule = (ref) => new RegExp(`<c r="${ref}"(?=[\\s/>])([^>]*?)(?:/>|>([\\s\\S]*?)</c>)`);

/** Contenu brut d'une cellule : { attrs, inner } ou null. */
export function lireCellule(sheetXml, ref) {
  const m = regCellule(ref).exec(sheetXml);
  return m ? { attrs: m[1] || '', inner: m[2] || '', brut: m[0] } : null;
}

/** Valeur lisible d'une cellule (nombre, texte en ligne, ou index de chaîne partagée). */
export function valeurCellule(sheetXml, ref, partagees = []) {
  const c = lireCellule(sheetXml, ref);
  if (!c) return null;
  const t = /\bt="([^"]+)"/.exec(c.attrs)?.[1];
  if (t === 'inlineStr') return unesc(/<t[^>]*>([\s\S]*?)<\/t>/.exec(c.inner)?.[1] || '');
  const v = /<v>([\s\S]*?)<\/v>/.exec(c.inner)?.[1];
  if (v === undefined) return null;
  if (t === 's') return partagees[Number(v)] ?? null;
  if (t === 'str' || t === 'e') return unesc(v);
  if (t === 'b') return v === '1';
  return Number(v);
}

/**
 * Vérifie que le classeur est bien le kit attendu : feuille présente, noms
 * définis aux bonnes adresses, aucune formule sur une entrée autorisée.
 */
export function verifierKit(workbookXml, sheetXml, profil = KIT_V19_PROFIL) {
  const erreurs = [];
  const noms = nomsDefinis(workbookXml);
  for (const [nom, adresse] of Object.entries(profil.noms)) {
    const attendu = `${profil.feuille}!$${adresse.replace(/(\d+)/, '$$$1')}`;
    if (!noms[nom]) erreurs.push(`Nom défini absent : ${nom} (attendu ${adresse}).`);
    else if (noms[nom].replace(/'/g, '') !== attendu) erreurs.push(`Nom défini ${nom} sur ${noms[nom]} au lieu de ${attendu}.`);
  }
  if (!sheetXml) erreurs.push(`Feuille « ${profil.feuille} » introuvable.`);
  else {
    for (const ref of profil.entrees) {
      const c = lireCellule(sheetXml, ref);
      if (c && /<f[\s>/]/.test(c.inner)) erreurs.push(`${ref} porte une formule : écriture refusée.`);
    }
  }
  return erreurs;
}

function celluleXml(ref, attrs, valeur, type) {
  const garde = String(attrs || '').replace(/\s+(t|cm|vm)="[^"]*"/g, '');
  if (valeur === null || valeur === undefined || valeur === '') return `<c r="${ref}"${garde}/>`;
  if (type === 'date') {
    const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(valeur));
    if (!m) return `<c r="${ref}"${garde}/>`;
    const serial = (Date.UTC(+m[1], +m[2] - 1, +m[3]) - Date.UTC(1899, 11, 30)) / 86400000;
    return `<c r="${ref}"${garde}><v>${serial}</v></c>`;
  }
  if (typeof valeur === 'number' && Number.isFinite(valeur)) return `<c r="${ref}"${garde}><v>${valeur}</v></c>`;
  return `<c r="${ref}"${garde} t="inlineStr"><is><t xml:space="preserve">${esc(valeur)}</t></is></c>`;
}

/** Remplace (ou insère à sa place) la cellule `ref`. */
function poserCellule(sheetXml, ref, valeur, type) {
  const c = lireCellule(sheetXml, ref);
  if (c) return sheetXml.replace(c.brut, () => celluleXml(ref, c.attrs, valeur, type));
  if (valeur === null || valeur === undefined || valeur === '') return sheetXml;
  const nouvelle = celluleXml(ref, '', valeur, type);
  const n = ligneDe(ref);
  const row = new RegExp(`<row r="${n}"(?=[\\s/>])([^>]*?)(?:/>|>([\\s\\S]*?)</row>)`).exec(sheetXml);
  if (row) {
    const cells = [...String(row[2] || '').matchAll(/<c r="([A-Z]+\d+)"[^>]*?(?:\/>|>[\s\S]*?<\/c>)/g)];
    const apres = cells.find((m) => colonneIndex(m[1]) > colonneIndex(ref));
    const contenu = row[2] || '';
    const inner = apres ? contenu.replace(apres[0], () => nouvelle + apres[0]) : contenu + nouvelle;
    return sheetXml.replace(row[0], () => `<row r="${n}"${row[1]}>${inner}</row>`);
  }
  const rows = [...sheetXml.matchAll(/<row r="(\d+)"/g)];
  const suivante = rows.find((m) => Number(m[1]) > n);
  const ligne = `<row r="${n}">${nouvelle}</row>`;
  if (suivante) return sheetXml.slice(0, suivante.index) + ligne + sheetXml.slice(suivante.index);
  if (/<sheetData\s*\/>/.test(sheetXml)) return sheetXml.replace(/<sheetData\s*\/>/, `<sheetData>${ligne}</sheetData>`);
  return sheetXml.replace('</sheetData>', `${ligne}</sheetData>`);
}

/** Demande à Excel de tout recalculer à l'ouverture. */
export function activerRecalcul(workbookXml) {
  const xml = String(workbookXml);
  if (/<calcPr\b[^>]*fullCalcOnLoad="1"/.test(xml)) return xml;
  if (/<calcPr\b/.test(xml)) {
    return xml.replace(/<calcPr\b([^>]*?)(\/?)>/, (m, attrs, fin) => `<calcPr${attrs.replace(/\s+fullCalcOnLoad="[^"]*"/, '')} fullCalcOnLoad="1"${fin}>`);
  }
  return xml.replace('</workbook>', '<calcPr fullCalcOnLoad="1"/></workbook>');
}

/**
 * Écrit les cellules dans la feuille Saisie du kit.
 *   cellules : [{ cellule, valeur, type }] (projectionKitV19)
 * Rend { erreurs, sheetXml, workbookXml, journal: [{ cellule, action, avant, apres }] }.
 * Avec une erreur, rien n'est rendu à écrire.
 */
export function remplirKitV19({ workbookXml, sheetXml, partagees = [] }, cellules = [], profil = KIT_V19_PROFIL) {
  const erreurs = verifierKit(workbookXml, sheetXml, profil);
  const autorisees = new Set(profil.entrees);
  for (const c of cellules) if (!autorisees.has(c.cellule)) erreurs.push(`${c.cellule} n’est pas une entrée autorisée du profil ${profil.version}.`);
  if (erreurs.length) return { erreurs, journal: [] };
  const parRef = new Map(cellules.map((c) => [c.cellule, c]));
  let xml = String(sheetXml);
  const journal = [];
  for (const ref of profil.entrees) {
    const c = parRef.get(ref);
    const avant = valeurCellule(xml, ref, partagees);
    if (c) {
      xml = poserCellule(xml, ref, c.valeur, c.type);
      journal.push({ cellule: ref, action: 'écrite', avant, apres: c.valeur, provenance: c.provenance || '' });
    } else if (profil.vides === 'effacer' && avant !== null && avant !== '') {
      xml = poserCellule(xml, ref, null, null);
      journal.push({ cellule: ref, action: 'vidée', avant, apres: null, provenance: 'Valeur du modèle, absente de la fiche' });
    }
  }
  return { erreurs: [], sheetXml: xml, workbookXml: activerRecalcul(workbookXml), journal };
}

/** Chaînes partagées (xl/sharedStrings.xml) en tableau, pour lire les anciennes valeurs. */
export function lireChainesPartagees(xml) {
  return [...String(xml || '').matchAll(/<si>([\s\S]*?)<\/si>/g)].map((m) => [...m[1].matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)].map((t) => unesc(t[1])).join(''));
}
