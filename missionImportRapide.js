/**
 * Import rapide METRA : un classeur lisible par un humain ou par ChatGPT.
 *
 * - Feuilles en français, une ligne par élément, aucun identifiant : on
 *   désigne un site, un local ou un équipement par son nom.
 * - Les colonnes sont reconnues sans tenir compte des accents, de la casse
 *   ni d'un astérisque ; une colonne inconnue est ignorée et signalée.
 * - Fusion : rien n'est effacé. Un élément déjà présent (même nom) est
 *   complété ; un nouveau est créé. Réimporter le même fichier ne crée pas
 *   de doublon.
 * - Ce qui vient du fichier n'est jamais présenté comme constaté sur place :
 *   équipements « à vérifier », valeurs de fiches marquées « repris, à revoir ».
 * - Aperçu : tout est joué dans une transaction annulée, puis montré avant
 *   l'import réel.
 *
 * Module pur : reçoit `db` et le module XLSX (testé sous Node).
 */
import { normalizeField, normalizeFormFields, VERDICTS } from './missionFormEngine.js';

export const IMPORT_RAPIDE_FORMAT = 'METRA_IMPORT_RAPIDE_V1';
const MARQUE = `Format : ${IMPORT_RAPIDE_FORMAT}`;

const col = (key, header, aide, exemple = '', extra = {}) => ({ key, header, aide, exemple, ...extra });

/** Feuilles et colonnes du modèle. `requis` : la ligne est ignorée sans cette valeur. */
export const IMPORT_RAPIDE_FEUILLES = Object.freeze([
  {
    nom: 'Mission', cle: 'mission', champValeur: true,
    aide: 'Une valeur par ligne. Laisser vide ce qui est inconnu.',
    colonnes: [
      col('nom', 'Nom de la Mission', 'Titre court du dossier', 'BANC Résidence Les Tilleuls · CEE'),
      col('reference', 'Référence', 'Référence interne ou du client', 'BANC-2026-014'),
      col('client', 'Client', 'Nom du client', 'BANC Syndic'),
      col('type', 'Type de Mission', 'Code de la feuille Valeurs_possibles (colonne Types de Mission)', 'diagnostic_chaufferie_ss'),
      col('description', 'Description', 'Objet de la Mission en une ou deux phrases', ''),
      col('responsable', 'Chargé de mission', 'Nom du responsable', ''),
      col('debut', 'Date de début', 'JJ/MM/AAAA', '06/12/2026'),
      col('fin', 'Date de fin', 'JJ/MM/AAAA', ''),
      col('echeance', 'Échéance (texte)', 'Ex. « Rendu fin janvier »', ''),
      col('statut', 'Statut', 'Brouillon, En cours, En attente, Clôturée', 'En cours'),
    ],
  },
  {
    nom: 'Sites', cle: 'sites', aide: 'Un site par ligne : bâtiment, sous-station, chaufferie, adresse…',
    colonnes: [
      col('nom', 'Site', 'Nom du site, unique dans la Mission', 'BANC SST 01', { requis: true }),
      col('code', 'Code', 'Code ou numéro du site', 'SST-01'),
      col('adresse', 'Adresse', '', '12 rue des Lilas'),
      col('ville', 'Ville', '', 'Versailles'),
      col('notes', 'Notes', 'Accès, gardien, contraintes', 'Clé chez le gardien'),
    ],
  },
  {
    nom: 'Locaux', cle: 'locaux', aide: 'Locaux, niveaux, zones. « Dans » permet de ranger un local dans un autre.',
    colonnes: [
      col('site', 'Site', 'Nom exact du site (feuille Sites)', 'BANC SST 01', { requis: true }),
      col('local', 'Local', 'Nom du local ou de la zone', 'Local échangeur', { requis: true }),
      col('type', 'Type de local', 'Libellé ou code de la feuille Valeurs_possibles', 'Sous-station'),
      col('dans', 'Dans', 'Local parent (même site), facultatif', 'Sous-sol'),
    ],
  },
  {
    nom: 'Equipements', cle: 'equipements', aide: 'Un équipement par ligne. Il sera « à vérifier » sur place.',
    colonnes: [
      col('site', 'Site', 'Nom exact du site', 'BANC SST 01', { requis: true }),
      col('local', 'Local', 'Nom du local (facultatif)', 'Local échangeur'),
      col('type', 'Type', 'Ex. Chaudière, Échangeur, Pompe, Ballon ECS, CTA, PAC', 'Échangeur', { requis: true }),
      col('marque', 'Marque', '', 'BANC'),
      col('modele', 'Modèle', '', 'PL-40'),
      col('annee', 'Année', 'Année de mise en service', '2012'),
      col('serie', 'N° de série', '', ''),
      col('puissance', 'Puissance', 'Valeur et unité, ex. « 450 kW »', '450 kW'),
      col('quantite', 'Quantité', 'Nombre d’équipements identiques', '1'),
      col('remarque', 'Remarque', 'Ce que dit le document source', ''),
    ],
  },
  {
    nom: 'Intervenants', cle: 'intervenants', aide: 'Entreprises et personnes de la Mission (annuaire).',
    colonnes: [
      col('nom', 'Nom', 'Personne', 'BANC Martin'),
      col('entreprise', 'Entreprise', '', 'BANC Thermique', { requis: true }),
      col('role', 'Rôle', 'Ex. Exploitant, Entreprise CVC, Maître d’ouvrage', 'Exploitant'),
      col('telephone', 'Téléphone', '', ''),
      col('email', 'E-mail', '', ''),
    ],
  },
  {
    nom: 'Points', cle: 'points', aide: 'Réserves, actions, demandes déjà connues (compte rendu, PV, mail…).',
    colonnes: [
      col('type', 'Type', 'Réserve, Action, Demande, Contrôle, Décision, Information', 'Réserve'),
      col('titre', 'Titre', 'Court, une idée', 'Calorifuge arraché sur départ primaire', { requis: true }),
      col('description', 'Description', 'Constat détaillé', ''),
      col('site', 'Site', '', 'BANC SST 01'),
      col('local', 'Local', '', ''),
      col('equipement', 'Équipement', 'Type, marque ou modèle tels que dans la feuille Equipements', ''),
      col('responsable', 'Responsable', 'Entreprise (feuille Intervenants)', 'BANC Thermique'),
      col('echeance', 'Échéance', 'JJ/MM/AAAA ou texte', ''),
      col('priorite', 'Priorité', 'Ex. Urgent, À traiter', ''),
      col('statut', 'Statut', 'Ouvert, En cours, En attente, Clôturé', 'Ouvert'),
    ],
  },
  {
    nom: 'Mesures', cle: 'mesures', aide: 'Valeurs connues (relevés, GTC, documents). Source précisée en commentaire.',
    colonnes: [
      col('site', 'Site', '', 'BANC SST 01'),
      col('local', 'Local', '', ''),
      col('equipement', 'Équipement', '', 'Échangeur'),
      col('type', 'Grandeur', 'Ex. Température départ, Pression, Débit, Puissance', 'Température départ', { requis: true }),
      col('valeur', 'Valeur', 'Nombre (virgule acceptée) ou texte', '72', { requis: true }),
      col('unite', 'Unité', '', '°C'),
      col('cible', 'Valeur attendue', 'Facultatif, pour l’écart', '75'),
      col('commentaire', 'Commentaire', 'Source de la valeur', 'Relevé GTC du 01/12'),
    ],
  },
  {
    nom: 'Documents_attendus', cle: 'documents', aide: 'Documents à obtenir : METRA les rappellera sur place.',
    colonnes: [
      col('libelle', 'Document', '', 'PV d’essai d’étanchéité', { requis: true }),
      col('site', 'Site', '', ''),
      col('type', 'Type', 'Ex. PV, DOE, Plan, Contrat, Facture', 'PV'),
      col('echeance', 'Échéance', 'JJ/MM/AAAA ou texte', ''),
      col('commentaire', 'Commentaire', '', ''),
    ],
  },
  {
    nom: 'Notes', cle: 'notes', aide: 'Informations utiles en vrac : accès, historique, contexte.',
    colonnes: [
      col('site', 'Site', 'Facultatif', ''),
      col('texte', 'Note', '', 'Chaufferie au 2e sous-sol, accès par le parking.', { requis: true }),
    ],
  },
  {
    nom: 'Trames', cle: 'trames', aide: 'Une ligne par champ. Les lignes d’une même trame se suivent.',
    colonnes: [
      col('trame', 'Trame', 'Nom de la trame (formulaire)', 'Fiche SST', { requis: true }),
      col('cible', 'Une fiche pour', 'La Mission, Chaque site, Chaque local, Chaque équipement, Fiches libres', 'Chaque site'),
      col('champ', 'Champ', 'Libellé du champ', 'Température départ', { requis: true }),
      col('type', 'Type de champ', 'Voir Valeurs_possibles (Types de champ)', 'Nombre'),
      col('obligatoire', 'Obligatoire', 'Oui / Non', 'Oui'),
      col('choix', 'Choix', 'Pour un choix : valeurs séparées par « ; »', ''),
      col('unite', 'Unité', 'Pour un nombre', '°C'),
      col('min', 'Seuil bas', 'Pour un nombre', '60'),
      col('max', 'Seuil haut', 'Pour un nombre', '90'),
      col('aide', 'Aide', 'Phrase d’aide sous le champ', ''),
      col('reserve', 'Réserve si non conforme', 'Oui / Non, pour un avis', ''),
    ],
  },
  {
    nom: 'Fiches', cle: 'fiches', aide: 'Valeurs déjà connues d’une fiche. Elles seront « reprises, à revoir » sur place.',
    colonnes: [
      col('trame', 'Trame', 'Nom de la trame', 'Fiche SST', { requis: true }),
      col('site', 'Site', 'Pour une fiche par site, local ou équipement', 'BANC SST 01'),
      col('local', 'Local', '', ''),
      col('equipement', 'Équipement', '', ''),
      col('champ', 'Champ', 'Libellé du champ dans la trame', 'Température départ', { requis: true }),
      col('valeur', 'Valeur', 'Oui/Non, Conforme/Non conforme, nombre, texte, date JJ/MM/AAAA', '72', { requis: true }),
    ],
  },
  {
    nom: 'Listes', cle: 'listes', aide: 'Listes de choix réutilisables (entreprises, lots, marques…).',
    colonnes: [
      col('liste', 'Liste', '', 'Lots CVC', { requis: true }),
      col('valeur', 'Valeur', '', 'Lot 1 · Production', { requis: true }),
    ],
  },
]);

const TYPES_CHAMP = Object.freeze({
  section: ['section', 'titre', 'titre de section'],
  text: ['texte', 'texte court', 'text'],
  longtext: ['texte long', 'commentaire', 'longtext'],
  number: ['nombre', 'numerique', 'valeur', 'number'],
  date: ['date'],
  time: ['heure', 'time'],
  percent: ['pourcentage', '%', 'percent'],
  yesno: ['oui/non', 'oui non', 'booleen', 'yesno'],
  select: ['choix', 'choix unique', 'liste', 'select'],
  multiselect: ['choix multiples', 'choix multiple', 'multiselect'],
  verdict: ['avis', 'conformite', 'avis (conforme / non conforme)', 'verdict'],
  company: ['entreprise', 'annuaire', 'company'],
  photo: ['photo', 'photos'],
  barcode: ['code-barres', 'code barre', 'qr', 'barcode'],
  file: ['piece jointe', 'fichier', 'file'],
  signature: ['signature'],
});
const CIBLES = Object.freeze({ mission: ['la mission', 'mission'], site: ['chaque site', 'site', 'par site'], location: ['chaque local', 'local', 'par local'], equipment: ['chaque equipement', 'equipement', 'par equipement'], free: ['fiches libres', 'libre', 'libres'] });
const TYPES_POINT = Object.freeze({ reserve: ['reserve', 'reserves'], action: ['action'], request: ['demande', 'request'], control: ['controle', 'ecart', 'a controler'], decision: ['decision'], information: ['information', 'info'] });
const STATUTS_POINT = Object.freeze({ open: ['ouvert', 'a traiter'], in_progress: ['en cours'], waiting: ['en attente'], to_check: ['a controler'], closed: ['cloture', 'clos', 'leve', 'levee', 'ferme'], no_follow_up: ['sans suite'], cancelled: ['annule'] });
const STATUTS_MISSION = Object.freeze({ draft: ['brouillon'], active: ['en cours', 'actif', 'active'], waiting: ['en attente'], closed: ['cloturee', 'terminee', 'close'], cancelled: ['annulee'] });

/** « Équipement » → « equipement » ; sans accents, casse, astérisque ni ponctuation. */
export function norm(value) {
  return String(value ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[*’']/g, ' ').replace(/[^a-z0-9%/]+/g, ' ').trim();
}
const txt = (value) => {
  if (value == null) return null;
  const out = String(value).trim();
  return out || null;
};
const code = (dict, value, fallback = null) => {
  const n = norm(value);
  if (!n) return fallback;
  for (const [key, words] of Object.entries(dict)) if (key === n || words.includes(n)) return key;
  return fallback;
};
export function nombre(value) {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  const m = String(value ?? '').replace(/\s/g, '').replace(',', '.').match(/^-?\d+(\.\d+)?/);
  return m ? Number(m[0]) : null;
}
/** JJ/MM/AAAA, AAAA-MM-JJ ou numéro de série Excel → AAAA-MM-JJ. */
export function dateIso(value) {
  if (value == null || value === '') return null;
  if (typeof value === 'number' && value > 20000 && value < 80000) {
    const d = new Date(Math.round((value - 25569) * 86400000));
    return d.toISOString().slice(0, 10);
  }
  const s = String(value).trim();
  let m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (m) return `${m[1]}-${m[2]}-${m[3]}`;
  m = s.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2,4})$/);
  if (m) {
    const y = m[3].length === 2 ? `20${m[3]}` : m[3];
    return `${y}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
  }
  return null;
}
const annee4 = (v) => { const n = nombre(v); return n != null && n > 1800 && n < 2200 ? String(Math.round(n)) : null; };
const newId = (prefix) => `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
const now = () => new Date().toISOString();

// ---------------------------------------------------------------------------
// Modèle

/**
 * Construit le classeur modèle. `data` (facultatif) pré-remplit les feuilles
 * avec une Mission existante, pour que ChatGPT complète sans dupliquer.
 */
export function construireModeleImportRapide(XLSX, { catalogues = {}, data = null } = {}) {
  const wb = XLSX.utils.book_new();
  const lisezMoi = [
    ['METRA · Import rapide'],
    [MARQUE],
    [''],
    ['À quoi sert ce fichier'],
    ['Préparer une Mission (ou compléter une Mission en cours) avant d’aller sur place : sites, locaux, équipements, intervenants, réserves, mesures, documents attendus, trames.'],
    ['Remplissez-le vous-même ou demandez à ChatGPT de le remplir à partir de vos documents, puis importez-le dans METRA (Missions › Importer un Excel, ou Dossier › Livrables › Importer).'],
    [''],
    ['Règles'],
    ['1. Ne changez ni le nom des feuilles ni les en-têtes de colonnes (ligne 1).'],
    ['2. Une ligne par élément. Laissez vide ce qui est inconnu : n’inventez rien.'],
    ['3. Désignez un site, un local ou un équipement par son nom, écrit pareil d’une feuille à l’autre.'],
    ['4. Dates au format JJ/MM/AAAA. Nombres avec virgule ou point, unité dans la colonne Unité.'],
    ['5. Pour les codes (type de Mission, type de local, type de champ), utilisez la feuille Valeurs_possibles.'],
    ['6. Rien n’est effacé dans METRA : l’import complète. Réimporter le même fichier ne crée pas de doublon.'],
    ['7. Les équipements importés sont « à vérifier » sur place, et les valeurs de fiches « reprises, à revoir ».'],
    [''],
    ['Consigne à copier dans ChatGPT'],
    ['Tu vas remplir le classeur Excel METRA joint (format METRA_IMPORT_RAPIDE_V1) à partir des documents que je te donne. Respecte strictement : (1) ne modifie ni les noms de feuilles ni la ligne d’en-têtes ; (2) une ligne par élément ; (3) laisse vide toute information absente des documents, n’invente rien ; (4) écris les noms de sites, locaux et équipements exactement de la même façon dans toutes les feuilles ; (5) dates JJ/MM/AAAA, nombres sans unité dans la colonne Valeur et unité dans la colonne Unité ; (6) pour les codes, choisis uniquement dans la feuille Valeurs_possibles ; (7) supprime les lignes qui commencent par « Exemple : » (METRA les ignore de toute façon) ; (8) rends-moi le fichier .xlsx complet. À la fin, liste-moi en texte ce que tu n’as pas trouvé dans les documents.'],
    [''],
    ['Feuilles'],
    ...IMPORT_RAPIDE_FEUILLES.map((f) => [`${f.nom} : ${f.aide}`]),
  ];
  const sheetLisez = XLSX.utils.aoa_to_sheet(lisezMoi);
  sheetLisez['!cols'] = [{ wch: 140 }];
  XLSX.utils.book_append_sheet(wb, sheetLisez, 'LISEZ-MOI');

  for (const feuille of IMPORT_RAPIDE_FEUILLES) {
    let rows;
    if (feuille.champValeur) {
      const valeurs = data?.mission || {};
      // Modèle vierge : la colonne Valeur reste vide, l'exemple va dans l'aide.
      rows = [['Champ', 'Valeur', 'Aide'], ...feuille.colonnes.map((c) => [c.header, data ? (valeurs[c.key] ?? '') : '', [c.aide, !data && c.exemple ? `Ex. : ${c.exemple}` : ''].filter(Boolean).join(' · ')])];
    } else {
      // Modèle vierge : une ligne d'exemple marquée « Exemple : », jamais importée.
      const exemple = Object.fromEntries(feuille.colonnes.map((c, i) => [c.key, i === 0 && c.exemple !== '' ? `${EXEMPLE}${c.exemple}` : c.exemple]));
      if (!feuille.colonnes[0]?.exemple) exemple[feuille.colonnes[0].key] = EXEMPLE.trim();
      const lignes = data ? (data[feuille.cle] || []) : [exemple];
      rows = [feuille.colonnes.map((c) => c.header), ...lignes.map((l) => feuille.colonnes.map((c) => l[c.key] ?? ''))];
    }
    const sheet = XLSX.utils.aoa_to_sheet(rows);
    sheet['!cols'] = (feuille.champValeur ? ['Champ', 'Valeur', 'Aide'] : feuille.colonnes.map((c) => c.header)).map((h, i) => ({ wch: feuille.champValeur ? [26, 40, 60][i] : Math.max(14, Math.min(40, h.length + 6)) }));
    XLSX.utils.book_append_sheet(wb, sheet, feuille.nom);
  }

  // Valeurs possibles, côte à côte.
  const colonnes = [
    ['Types de Mission (code)', ...(catalogues.missionTypes || []).map(([k]) => k)],
    ['Types de Mission (libellé)', ...(catalogues.missionTypes || []).map(([, l]) => l)],
    ['Types de local', ...(catalogues.locationKinds || []).map(([, l]) => l)],
    ['Types de champ', 'Titre de section', 'Texte court', 'Texte long', 'Nombre', 'Date', 'Heure', 'Pourcentage', 'Oui/Non', 'Choix unique', 'Choix multiples', 'Avis', 'Entreprise', 'Photo', 'Code-barres', 'Pièce jointe', 'Signature'],
    ['Une fiche pour', 'La Mission', 'Chaque site', 'Chaque local', 'Chaque équipement', 'Fiches libres'],
    ['Types de point', 'Réserve', 'Action', 'Demande', 'Contrôle', 'Décision', 'Information'],
    ['Statuts de point', 'Ouvert', 'En cours', 'En attente', 'À contrôler', 'Clôturé', 'Sans suite'],
    ['Avis', ...VERDICTS.map((v) => v.label)],
  ];
  const hauteur = Math.max(...colonnes.map((c) => c.length));
  const aoa = Array.from({ length: hauteur }, (_, r) => colonnes.map((c) => c[r] ?? ''));
  const valeurs = XLSX.utils.aoa_to_sheet(aoa);
  valeurs['!cols'] = colonnes.map(() => ({ wch: 30 }));
  XLSX.utils.book_append_sheet(wb, valeurs, 'Valeurs_possibles');
  return wb;
}

// ---------------------------------------------------------------------------
// Lecture

export function estClasseurImportRapide(workbook) {
  const lisez = workbook?.Sheets?.['LISEZ-MOI'];
  if (lisez) {
    for (const cell of Object.values(lisez)) if (typeof cell?.v === 'string' && cell.v.includes(IMPORT_RAPIDE_FORMAT)) return true;
  }
  // Sans LISEZ-MOI (ChatGPT l'a retirée) : au moins deux feuilles du modèle avec leurs en-têtes.
  const noms = new Set((workbook?.SheetNames || []).map(norm));
  return IMPORT_RAPIDE_FEUILLES.filter((f) => !f.champValeur && noms.has(norm(f.nom))).length >= 2 && noms.has('mission');
}

/** Lignes d'une feuille du modèle, colonnes rendues par clé. */
const EXEMPLE = 'Exemple : ';
export const EXEMPLE_IGNORE = 'Ligne d’exemple du modèle : ignorée.';

export function lireClasseurImportRapide(XLSX, workbook) {
  const out = { problemes: [] };
  const parNom = new Map((workbook.SheetNames || []).map((n) => [norm(n), n]));
  for (const feuille of IMPORT_RAPIDE_FEUILLES) {
    const vrai = parNom.get(norm(feuille.nom));
    const sheet = vrai ? workbook.Sheets[vrai] : null;
    const aoa = sheet ? XLSX.utils.sheet_to_json(sheet, { header: 1, defval: null, raw: true }) : [];
    if (feuille.champValeur) {
      const mission = {};
      for (const row of aoa.slice(1)) {
        const c = feuille.colonnes.find((x) => norm(x.header) === norm(row?.[0]) || x.key === norm(row?.[0]));
        if (c && row?.[1] != null && String(row[1]).trim() !== '') mission[c.key] = row[1];
      }
      out.mission = mission;
      continue;
    }
    const entetes = (aoa[0] || []).map((h) => {
      const n = norm(h);
      return feuille.colonnes.find((c) => norm(c.header) === n || c.key === n.replace(/ /g, '') || norm(c.key) === n)?.key || null;
    });
    (aoa[0] || []).forEach((h, i) => {
      if (h != null && String(h).trim() && !entetes[i]) out.problemes.push({ feuille: feuille.nom, ligne: 1, message: `Colonne « ${h} » inconnue : ignorée.` });
    });
    const lignes = [];
    aoa.slice(1).forEach((row, index) => {
      const ligne = { __ligne: index + 2 };
      let vide = true;
      entetes.forEach((key, i) => {
        if (!key) return;
        const v = row?.[i];
        if (v != null && String(v).trim() !== '') { ligne[key] = typeof v === 'string' ? v.trim() : v; vide = false; }
      });
      if (vide) return;
      // Ligne d'exemple du modèle (« Exemple : … ») : jamais une donnée.
      const premiere = entetes.map((key, i) => (key ? row?.[i] : null)).find((v) => v != null && String(v).trim() !== '');
      if (/^\s*exemple\s*:/i.test(String(premiere ?? ''))) {
        out.problemes.push({ feuille: feuille.nom, ligne: index + 2, message: EXEMPLE_IGNORE });
        return;
      }
      const manque = feuille.colonnes.filter((c) => c.requis && (ligne[c.key] == null || ligne[c.key] === ''));
      if (manque.length) {
        out.problemes.push({ feuille: feuille.nom, ligne: index + 2, message: `${manque.map((c) => c.header).join(', ')} manquant : ligne ignorée.` });
        return;
      }
      lignes.push(ligne);
    });
    out[feuille.cle] = lignes;
  }
  return out;
}

// ---------------------------------------------------------------------------
// Import

class Apercu extends Error {
  constructor(resultat) { super('apercu'); this.resultat = resultat; }
}

/**
 * Importe (ou simule avec `apercu: true`). Retour : { missionId, crees, completes,
 * problemes, apercu }. `catalogues` : { missionTypes: [[code, libellé, famille]], locationKinds: [[code, libellé]] }.
 */
export async function importerImportRapide(db, lu, { missionId = null, catalogues = {}, apercu = false, sourceName = 'Import rapide' } = {}) {
  const resultat = { missionId: null, crees: {}, completes: {}, problemes: [...(lu.problemes || [])], apercu };
  const cree = (k) => { resultat.crees[k] = (resultat.crees[k] || 0) + 1; };
  const complete = (k) => { resultat.completes[k] = (resultat.completes[k] || 0) + 1; };
  const probleme = (feuille, ligne, message) => resultat.problemes.push({ feuille, ligne, message });

  const run = async () => {
    // ---- Mission -----------------------------------------------------------
    const m = lu.mission || {};
    let mission = missionId ? await db.getFirstAsync('SELECT * FROM missions WHERE id=?', [missionId]) : null;
    if (!mission && txt(m.reference)) mission = await db.getFirstAsync('SELECT * FROM missions WHERE reference=? ORDER BY updated_at DESC', [txt(m.reference)]);
    if (!mission && txt(m.nom)) mission = await db.getFirstAsync('SELECT * FROM missions WHERE label=? ORDER BY updated_at DESC', [txt(m.nom)]);
    const types = catalogues.missionTypes || [];
    const typeTrouve = txt(m.type) ? types.find(([k, l]) => k === txt(m.type) || norm(l) === norm(m.type)) : null;
    if (txt(m.type) && !typeTrouve) probleme('Mission', null, `Type « ${m.type} » inconnu : ignoré.`);
    let clientId = mission?.client_id || null;
    if (txt(m.client)) {
      const client = await db.getFirstAsync('SELECT id FROM mission_clients WHERE lower(name)=lower(?)', [txt(m.client)]);
      if (client) clientId = client.id;
      else {
        clientId = newId('mcli');
        await db.runAsync('INSERT INTO mission_clients(id,name) VALUES(?,?)', [clientId, txt(m.client)]);
        cree('clients');
      }
    }
    const statut = code(STATUTS_MISSION, m.statut);
    if (!mission) {
      const id = newId('mis');
      await db.runAsync(
        `INSERT INTO missions(id,client_id,family,type,label,reference,description,responsible_name,status,start_date,end_date,due_text,created_at,updated_at)
         VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
        [id, clientId, typeTrouve?.[2] || 'campagne_multisites', typeTrouve?.[0] || 'import_excel_externe', txt(m.nom) || sourceName, txt(m.reference), txt(m.description), txt(m.responsable), statut || 'draft', dateIso(m.debut) || now().slice(0, 10), dateIso(m.fin), txt(m.echeance), now(), now()]
      );
      await db.runAsync('INSERT INTO mission_phases(id,mission_id,type,label,status,sort_order) VALUES(?,?,?,?,?,?)', [newId('mph'), id, 'preparation', 'Préparation / import', 'planned', 0]);
      mission = await db.getFirstAsync('SELECT * FROM missions WHERE id=?', [id]);
      cree('missions');
    } else {
      // Compléter sans écraser : une valeur déjà saisie dans METRA reste.
      const patch = {
        client_id: mission.client_id || clientId, reference: mission.reference || txt(m.reference), description: mission.description || txt(m.description),
        responsible_name: mission.responsible_name || txt(m.responsable), end_date: mission.end_date || dateIso(m.fin), due_text: mission.due_text || txt(m.echeance),
      };
      const changes = Object.entries(patch).filter(([k, v]) => v != null && v !== mission[k]);
      if (changes.length) {
        await db.runAsync(`UPDATE missions SET ${changes.map(([k]) => `${k}=?`).join(',')},updated_at=? WHERE id=?`, [...changes.map(([, v]) => v), now(), mission.id]);
        complete('missions');
      }
    }
    const mid = mission.id;
    resultat.missionId = mid;

    // ---- Sites -------------------------------------------------------------
    const sites = new Map();
    for (const s of await db.getAllAsync('SELECT s.* FROM mission_sites s JOIN mission_site_links l ON l.site_id=s.id WHERE l.mission_id=?', [mid])) sites.set(norm(s.name), s);
    const site = async (nom, feuille, ligne, creer = false) => {
      if (!txt(nom)) return null;
      const found = sites.get(norm(nom));
      if (found) return found;
      if (!creer) { probleme(feuille, ligne, `Site « ${nom} » absent de la feuille Sites : créé.`); }
      const id = newId('msite');
      await db.runAsync('INSERT INTO mission_sites(id,client_id,name) VALUES(?,?,?)', [id, mission.client_id || clientId || null, txt(nom)]);
      await db.runAsync('INSERT OR IGNORE INTO mission_site_links(mission_id,site_id) VALUES(?,?)', [mid, id]);
      const row = { id, name: txt(nom) };
      sites.set(norm(nom), row);
      cree('sites');
      return row;
    };
    for (const l of lu.sites || []) {
      const nouveau = !sites.has(norm(l.nom));
      const s = sites.get(norm(l.nom)) || await site(l.nom, 'Sites', l.__ligne, true);
      const full = await db.getFirstAsync('SELECT * FROM mission_sites WHERE id=?', [s.id]);
      const patch = { code: full.code || txt(l.code), address: full.address || txt(l.adresse), city: full.city || txt(l.ville), notes: full.notes || txt(l.notes) };
      const changes = Object.entries(patch).filter(([k, v]) => v != null && v !== full[k]);
      if (changes.length) {
        await db.runAsync(`UPDATE mission_sites SET ${changes.map(([k]) => `${k}=?`).join(',')},updated_at=datetime('now') WHERE id=?`, [...changes.map(([, v]) => String(v)), s.id]);
        if (!nouveau) complete('sites');
      }
    }

    // ---- Locaux ------------------------------------------------------------
    const kinds = catalogues.locationKinds || [];
    const locaux = new Map();
    const siteIds = [...sites.values()].map((s) => s.id);
    if (siteIds.length) {
      for (const l of await db.getAllAsync(`SELECT * FROM mission_locations WHERE site_id IN (${siteIds.map(() => '?').join(',')})`, siteIds)) locaux.set(`${l.site_id}|${norm(l.label)}`, l);
    }
    const local = async (s, nom, feuille, ligne, kind = null) => {
      if (!s || !txt(nom)) return null;
      const k = `${s.id}|${norm(nom)}`;
      if (locaux.has(k)) return locaux.get(k);
      if (feuille !== 'Locaux') probleme(feuille, ligne, `Local « ${nom} » absent de la feuille Locaux : créé.`);
      const id = newId('mloc');
      await db.runAsync('INSERT INTO mission_locations(id,site_id,kind,label,sort_order) VALUES(?,?,?,?,?)', [id, s.id, kind || 'room', txt(nom), locaux.size]);
      const row = { id, site_id: s.id, label: txt(nom) };
      locaux.set(k, row);
      cree('locaux');
      return row;
    };
    for (const l of lu.locaux || []) {
      const s = await site(l.site, 'Locaux', l.__ligne);
      const kind = txt(l.type) ? (kinds.find(([k, lab]) => k === txt(l.type) || norm(lab) === norm(l.type))?.[0] || null) : null;
      if (txt(l.type) && !kind) probleme('Locaux', l.__ligne, `Type de local « ${l.type} » inconnu : « Local / pièce » retenu.`);
      const loc = await local(s, l.local, 'Locaux', l.__ligne, kind);
      if (txt(l.dans)) {
        const parent = await local(s, l.dans, 'Locaux', l.__ligne);
        if (parent && parent.id !== loc.id) await db.runAsync('UPDATE mission_locations SET parent_location_id=COALESCE(parent_location_id,?) WHERE id=?', [parent.id, loc.id]);
      }
    }

    // ---- Équipements -------------------------------------------------------
    const tousSites = [...sites.values()].map((s) => s.id);
    const equipements = tousSites.length
      ? await db.getAllAsync(`SELECT * FROM mission_equipment WHERE site_id IN (${tousSites.map(() => '?').join(',')})`, tousSites)
      : [];
    const libelleEq = (e) => [e.type, e.brand, e.model].filter(Boolean).join(' ');
    const trouverEquipement = (s, loc, nom) => {
      if (!s || !txt(nom)) return null;
      const n = norm(nom);
      const candidats = equipements.filter((e) => e.site_id === s.id && (!loc || e.location_id === loc.id || !e.location_id));
      const props = (e) => { try { return JSON.parse(e.properties_json || '{}'); } catch { return {}; } };
      return candidats.find((e) => norm(libelleEq(e)) === n)
        || candidats.find((e) => norm(props(e).serial) === n && n)
        || (candidats.filter((e) => norm(e.type) === n).length === 1 ? candidats.find((e) => norm(e.type) === n) : null)
        || candidats.find((e) => norm(libelleEq(e)).includes(n))
        || null;
    };
    for (const l of lu.equipements || []) {
      const s = await site(l.site, 'Equipements', l.__ligne);
      const loc = await local(s, l.local, 'Equipements', l.__ligne);
      const nom = [l.type, l.marque, l.modele].filter(Boolean).join(' ');
      const exist = equipements.find((e) => e.site_id === s.id && (e.location_id || null) === (loc?.id || null) && norm(libelleEq(e)) === norm(nom)
        && (!txt(l.serie) || norm(JSON.parse(e.properties_json || '{}').serial) === norm(l.serie) || !JSON.parse(e.properties_json || '{}').serial));
      const props = {};
      if (txt(l.serie)) props.serial = txt(l.serie);
      if (txt(l.puissance)) props.power = txt(l.puissance);
      if (nombre(l.quantite) && nombre(l.quantite) > 1) props.quantity = nombre(l.quantite);
      if (txt(l.remarque)) props.import_note = txt(l.remarque);
      if (exist) {
        const before = JSON.parse(exist.properties_json || '{}');
        const merged = { ...props, ...before };
        const annee = exist.installation_year || annee4(l.annee);
        if (JSON.stringify(merged) !== JSON.stringify(before) || annee !== exist.installation_year) {
          await db.runAsync('UPDATE mission_equipment SET properties_json=?,installation_year=?,updated_at=datetime(\'now\') WHERE id=?', [JSON.stringify(merged), annee || null, exist.id]);
          complete('equipements');
        }
        continue;
      }
      const id = newId('meq');
      await db.runAsync(
        `INSERT INTO mission_equipment(id,site_id,location_id,type,brand,model,installation_year,state,properties_json,source_type,source_date,verification_status)
         VALUES(?,?,?,?,?,?,?,?,?,?,?,?)`,
        [id, s.id, loc?.id || null, txt(l.type), txt(l.marque), txt(l.modele), annee4(l.annee), 'non_evalue', JSON.stringify(props), 'import', now(), 'a_verifier']
      );
      equipements.push({ id, site_id: s.id, location_id: loc?.id || null, type: txt(l.type), brand: txt(l.marque), model: txt(l.modele), properties_json: JSON.stringify(props) });
      cree('equipements');
    }

    // ---- Intervenants ------------------------------------------------------
    const acteurs = await db.getAllAsync('SELECT * FROM mission_actors WHERE mission_id=?', [mid]);
    const acteur = async (entreprise, nom = null, extra = {}) => {
      if (!txt(entreprise) && !txt(nom)) return null;
      const found = acteurs.find((a) => norm(a.company) === norm(entreprise) && (!txt(nom) || !a.name || norm(a.name) === norm(nom)));
      if (found) return found;
      const id = newId('mact');
      await db.runAsync('INSERT INTO mission_actors(id,mission_id,name,company,role,phone,email) VALUES(?,?,?,?,?,?,?)', [id, mid, txt(nom), txt(entreprise), txt(extra.role), txt(extra.telephone), txt(extra.email)]);
      const row = { id, name: txt(nom), company: txt(entreprise) };
      acteurs.push(row);
      cree('intervenants');
      return row;
    };
    for (const l of lu.intervenants || []) await acteur(l.entreprise, l.nom, l);

    // ---- Points ------------------------------------------------------------
    const points = await db.getAllAsync('SELECT id,label,site_id FROM mission_points WHERE mission_id=?', [mid]);
    for (const l of lu.points || []) {
      const s = await site(l.site, 'Points', l.__ligne);
      const loc = await local(s, l.local, 'Points', l.__ligne);
      const eq = trouverEquipement(s, loc, l.equipement);
      if (txt(l.equipement) && !eq) probleme('Points', l.__ligne, `Équipement « ${l.equipement} » introuvable : point gardé sans équipement.`);
      if (points.some((p) => norm(p.label) === norm(l.titre) && (p.site_id || null) === (s?.id || null))) continue;
      const resp = await acteur(l.responsable);
      const id = newId('mpt');
      const echeance = dateIso(l.echeance);
      await db.runAsync(
        `INSERT INTO mission_points(id,mission_id,site_id,location_id,equipment_id,type,label,description,status,responsible_actor_id,due_date,due_text,priority,source_type,source_date,created_at,updated_at)
         VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
        [id, mid, s?.id || null, loc?.id || null, eq?.id || null, code(TYPES_POINT, l.type, 'information'), txt(l.titre), txt(l.description), code(STATUTS_POINT, l.statut, 'open'), resp?.id || null, echeance, echeance ? null : txt(l.echeance), txt(l.priorite), 'import', now(), now(), now()]
      );
      points.push({ id, label: txt(l.titre), site_id: s?.id || null });
      cree('points');
    }

    // ---- Mesures -----------------------------------------------------------
    const mesures = await db.getAllAsync('SELECT type,value_number,value_text,equipment_id,site_id FROM mission_measures WHERE mission_id=?', [mid]);
    for (const l of lu.mesures || []) {
      const s = await site(l.site, 'Mesures', l.__ligne);
      const loc = await local(s, l.local, 'Mesures', l.__ligne);
      const eq = trouverEquipement(s, loc, l.equipement);
      if (txt(l.equipement) && !eq) probleme('Mesures', l.__ligne, `Équipement « ${l.equipement} » introuvable : mesure gardée sur le site.`);
      const n = nombre(l.valeur);
      const t = n == null ? txt(l.valeur) : null;
      if (mesures.some((x) => norm(x.type) === norm(l.type) && x.value_number === n && (x.value_text || null) === t && (x.equipment_id || null) === (eq?.id || null) && (x.site_id || null) === (s?.id || null))) continue;
      await db.runAsync(
        `INSERT INTO mission_measures(id,mission_id,site_id,location_id,equipment_id,type,value_number,value_text,unit,target_value,comment,created_at,updated_at)
         VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)`,
        [newId('mme'), mid, s?.id || null, loc?.id || null, eq?.id || null, txt(l.type), n, t, txt(l.unite), nombre(l.cible), txt(l.commentaire) || 'Import rapide', now(), now()]
      );
      mesures.push({ type: txt(l.type), value_number: n, value_text: t, equipment_id: eq?.id || null, site_id: s?.id || null });
      cree('mesures');
    }

    // ---- Documents attendus ------------------------------------------------
    const docs = await db.getAllAsync('SELECT label,site_id FROM mission_expected_documents WHERE mission_id=?', [mid]);
    for (const l of lu.documents || []) {
      const s = await site(l.site, 'Documents_attendus', l.__ligne);
      if (docs.some((d) => norm(d.label) === norm(l.libelle) && (d.site_id || null) === (s?.id || null))) continue;
      const echeance = dateIso(l.echeance);
      await db.runAsync(
        `INSERT INTO mission_expected_documents(id,mission_id,site_id,type,label,status,due_date,due_text,comment) VALUES(?,?,?,?,?,?,?,?,?)`,
        [newId('mexd'), mid, s?.id || null, txt(l.type), txt(l.libelle), 'expected', echeance, echeance ? null : txt(l.echeance), txt(l.commentaire)]
      );
      docs.push({ label: txt(l.libelle), site_id: s?.id || null });
      cree('documents');
    }

    // ---- Notes -------------------------------------------------------------
    const notes = await db.getAllAsync('SELECT content FROM mission_notes WHERE mission_id=?', [mid]);
    for (const l of lu.notes || []) {
      const s = await site(l.site, 'Notes', l.__ligne);
      if (notes.some((n) => norm(n.content) === norm(l.texte))) continue;
      await db.runAsync('INSERT INTO mission_notes(id,mission_id,site_id,type,content,visibility) VALUES(?,?,?,?,?,?)', [newId('mnote'), mid, s?.id || null, 'import', txt(l.texte), 'internal']);
      notes.push({ content: txt(l.texte) });
      cree('notes');
    }

    // ---- Listes ------------------------------------------------------------
    const listes = new Map();
    for (const l of lu.listes || []) {
      const k = norm(l.liste);
      if (!listes.has(k)) listes.set(k, { label: txt(l.liste), items: [] });
      listes.get(k).items.push(String(l.valeur).trim());
    }
    for (const { label, items } of listes.values()) {
      const exist = await db.getFirstAsync('SELECT * FROM mission_ref_lists WHERE lower(label)=lower(?)', [label]);
      if (exist) {
        const before = JSON.parse(exist.items_json || '[]');
        const merged = [...before, ...items.filter((i) => !before.some((b) => norm(b) === norm(i)))];
        if (merged.length !== before.length) {
          await db.runAsync('UPDATE mission_ref_lists SET items_json=?,updated_at=? WHERE id=?', [JSON.stringify(merged), now(), exist.id]);
          complete('listes');
        }
      } else {
        await db.runAsync('INSERT INTO mission_ref_lists(id,label,items_json,source_name,created_at,updated_at) VALUES(?,?,?,?,?,?)', [newId('mlist'), label, JSON.stringify(items), sourceName, now(), now()]);
        cree('listes');
      }
    }

    // ---- Trames ------------------------------------------------------------
    const parTrame = new Map();
    for (const l of lu.trames || []) {
      const k = norm(l.trame);
      if (!parTrame.has(k)) parTrame.set(k, { label: txt(l.trame), cible: code(CIBLES, l.cible, 'mission'), lignes: [] });
      parTrame.get(k).lignes.push(l);
    }
    for (const { label, cible, lignes } of parTrame.values()) {
      const exist = await db.getFirstAsync('SELECT * FROM mission_forms WHERE lower(label)=lower(?) AND COALESCE(archived,0)=0 ORDER BY updated_at DESC', [label]);
      const fields = exist ? normalizeFormFields(exist.fields_json) : [];
      let ajout = 0;
      for (const l of lignes) {
        if (fields.some((f) => norm(f.label) === norm(l.champ))) continue;
        const type = code(TYPES_CHAMP, l.type, 'text');
        if (txt(l.type) && !code(TYPES_CHAMP, l.type)) probleme('Trames', l.__ligne, `Type de champ « ${l.type} » inconnu : « Texte court » retenu.`);
        fields.push(normalizeField({
          type, label: txt(l.champ), required: norm(l.obligatoire) === 'oui', help: txt(l.aide),
          options: txt(l.choix) ? String(l.choix).split(/[;\n]/).map((x) => x.trim()).filter(Boolean) : undefined,
          unit: txt(l.unite), min: l.min, max: l.max, reserveOnNok: norm(l.reserve) === 'oui',
        }, fields.map((f) => f.key)));
        ajout += 1;
      }
      let formId = exist?.id;
      if (!exist) {
        formId = newId('mform');
        await db.runAsync('INSERT INTO mission_forms(id,label,target_type,fields_json,version,source,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?)', [formId, label, cible, JSON.stringify(fields), 1, 'import_rapide', now(), now()]);
        cree('trames');
      } else if (ajout) {
        await db.runAsync('UPDATE mission_forms SET fields_json=?,version=version+1,updated_at=? WHERE id=?', [JSON.stringify(fields), now(), formId]);
        complete('trames');
      }
      const lien = await db.getFirstAsync('SELECT 1 AS ok FROM mission_form_links WHERE mission_id=? AND form_id=?', [mid, formId]);
      if (!lien) {
        const max = await db.getFirstAsync('SELECT COALESCE(MAX(sort_order),-1) AS m FROM mission_form_links WHERE mission_id=?', [mid]);
        await db.runAsync('INSERT INTO mission_form_links(mission_id,form_id,sort_order,created_at) VALUES(?,?,?,?)', [mid, formId, Number(max?.m ?? -1) + 1, now()]);
      }
    }

    // ---- Fiches ------------------------------------------------------------
    const parFiche = new Map();
    for (const l of lu.fiches || []) {
      const form = await db.getFirstAsync(
        `SELECT f.* FROM mission_forms f JOIN mission_form_links k ON k.form_id=f.id WHERE k.mission_id=? AND lower(f.label)=lower(?)`,
        [mid, txt(l.trame)]
      );
      if (!form) { probleme('Fiches', l.__ligne, `Trame « ${l.trame} » absente de la Mission : ligne ignorée.`); continue; }
      const s = await site(l.site, 'Fiches', l.__ligne);
      const loc = await local(s, l.local, 'Fiches', l.__ligne);
      let cible = { type: form.target_type, id: null, label: 'Mission' };
      if (form.target_type === 'site') cible = s ? { type: 'site', id: s.id, label: s.name } : null;
      else if (form.target_type === 'location') cible = loc ? { type: 'location', id: loc.id, label: loc.label } : null;
      else if (form.target_type === 'equipment') {
        const eq = trouverEquipement(s, loc, l.equipement);
        cible = eq ? { type: 'equipment', id: eq.id, label: libelleEq(eq) } : null;
      } else if (form.target_type === 'free') cible = { type: 'free', id: null, label: txt(l.site) || 'Fiche importée' };
      if (!cible) { probleme('Fiches', l.__ligne, `Cible introuvable pour la trame « ${form.label} » : ligne ignorée.`); continue; }
      const k = `${form.id}|${cible.id || cible.label}`;
      if (!parFiche.has(k)) parFiche.set(k, { form, cible, lignes: [] });
      parFiche.get(k).lignes.push(l);
    }
    for (const { form, cible, lignes } of parFiche.values()) {
      const fields = normalizeFormFields(form.fields_json);
      let entry = await db.getFirstAsync(
        'SELECT * FROM mission_form_entries WHERE mission_id=? AND form_id=? AND target_id IS ? AND (target_id IS NOT NULL OR target_label IS ?) ORDER BY updated_at DESC',
        [mid, form.id, cible.id, cible.label]
      );
      if (!entry) {
        const id = newId('mfe');
        await db.runAsync(
          `INSERT INTO mission_form_entries(id,mission_id,form_id,form_version,target_type,target_id,target_label,values_json,status,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?)`,
          [id, mid, form.id, form.version, cible.type, cible.id, cible.label, '{}', 'draft', now(), now()]
        );
        entry = { id, values_json: '{}' };
        cree('fiches');
      }
      const values = JSON.parse(entry.values_json || '{}');
      const repris = new Set(values.__repris || []);
      let change = 0;
      for (const l of lignes) {
        const field = fields.find((f) => norm(f.label) === norm(l.champ) || f.key === l.champ);
        if (!field) { probleme('Fiches', l.__ligne, `Champ « ${l.champ} » absent de la trame « ${form.label} » : ignoré.`); continue; }
        if (values[field.key] != null && values[field.key] !== '') continue; // jamais écraser une saisie
        const v = valeurChamp(field, l.valeur);
        if (v == null) { probleme('Fiches', l.__ligne, `Valeur « ${l.valeur} » illisible pour « ${field.label} » : ignorée.`); continue; }
        values[field.key] = v;
        repris.add(field.key);
        change += 1;
      }
      if (!change) continue;
      values.__repris = [...repris];
      values.__reprise = { de: 'import', le: now() };
      await db.runAsync('UPDATE mission_form_entries SET values_json=?,updated_at=? WHERE id=?', [JSON.stringify(values), now(), entry.id]);
      complete('valeurs de fiches');
    }

    await db.runAsync(
      `INSERT INTO mission_import_batches(id,mission_id,source_name,source_type,mode,status,summary_json,completed_at) VALUES(?,?,?,?,?,?,?,?)`,
      [newId('mimp'), mid, sourceName, 'excel', 'import_rapide', 'completed', JSON.stringify({ crees: resultat.crees, completes: resultat.completes, problemes: resultat.problemes.length }), now()]
    );
  };

  if (!apercu) {
    await db.withTransactionAsync(async () => { await db.execAsync('PRAGMA defer_foreign_keys=ON'); await run(); });
    return resultat;
  }
  try {
    await db.withTransactionAsync(async () => { await run(); throw new Apercu(resultat); });
  } catch (e) {
    if (e instanceof Apercu) return e.resultat;
    throw e;
  }
  return resultat;
}

/** Valeur d'une cellule rendue dans le type du champ. Null : illisible. */
export function valeurChamp(field, raw) {
  const s = txt(raw);
  if (s == null) return null;
  switch (field.type) {
    case 'number': case 'percent': return nombre(raw);
    case 'yesno': { const n = norm(s); return ['oui', 'yes', 'vrai', 'true', '1', 'x'].includes(n) ? true : ['non', 'no', 'faux', 'false', '0'].includes(n) ? false : null; }
    case 'verdict': {
      const n = norm(s);
      const v = VERDICTS.find((x) => norm(x.label) === n || x.key === n) || (n === 'nc' ? VERDICTS.find((x) => x.key === 'nok') : null) || (n === 'so' ? VERDICTS.find((x) => x.key === 'na') : null);
      return v?.key || null;
    }
    case 'date': return dateIso(raw);
    case 'multiselect': return s.split(/[;\n]/).map((x) => x.trim()).filter(Boolean);
    case 'photo': case 'signature': case 'file': case 'table': case 'calc': case 'section': return null;
    default: return s;
  }
}

const LIBELLES_RESUME = {
  missions: ['Mission', 'Missions'], clients: ['client', 'clients'], sites: ['site', 'sites'], locaux: ['local', 'locaux'],
  equipements: ['équipement', 'équipements'], intervenants: ['intervenant', 'intervenants'], points: ['point', 'points'],
  mesures: ['mesure', 'mesures'], documents: ['document attendu', 'documents attendus'], notes: ['note', 'notes'],
  trames: ['trame', 'trames'], fiches: ['fiche', 'fiches'], listes: ['liste', 'listes'],
};

/** Récapitulatif lisible (aperçu et toast). Les lignes d'exemple ignorées tiennent en une ligne. */
export function resumeImportRapide(r) {
  const parts = (obj) => Object.entries(obj || {}).map(([k, n]) => {
    const [un, plusieurs] = LIBELLES_RESUME[k] || [k, k];
    return `${n} ${n > 1 ? plusieurs : un}`;
  }).join(', ');
  const lignes = [];
  if (Object.keys(r.crees || {}).length) lignes.push(`Créés : ${parts(r.crees)}.`);
  if (Object.keys(r.completes || {}).length) lignes.push(`Complétés : ${parts(r.completes)}.`);
  if (!lignes.length) lignes.push('Rien de nouveau : tout est déjà dans METRA.');
  const problemes = r.problemes || [];
  const exemples = problemes.filter((p) => p.message === EXEMPLE_IGNORE).length;
  const autres = problemes.filter((p) => p.message !== EXEMPLE_IGNORE);
  if (autres.length) lignes.push(`${autres.length} remarque(s) : ${autres.slice(0, 3).map((p) => `${p.feuille}${p.ligne ? ` l.${p.ligne}` : ''} · ${p.message}`).join(' ')}${autres.length > 3 ? ' …' : ''}`);
  if (exemples) lignes.push(exemples > 1 ? `${exemples} lignes d’exemple du modèle ignorées.` : '1 ligne d’exemple du modèle ignorée.');
  return lignes.join('\n');
}

/** Données d'une Mission au format du modèle (pour l'export pré-rempli). */
export async function donneesImportRapide(db, missionId, { catalogues = {} } = {}) {
  const m = await db.getFirstAsync('SELECT m.*,c.name AS client_name FROM missions m LEFT JOIN mission_clients c ON c.id=m.client_id WHERE m.id=?', [missionId]);
  if (!m) throw new Error('Mission introuvable.');
  const fr = (iso) => (iso && /^\d{4}-\d{2}-\d{2}/.test(iso) ? iso.slice(0, 10).split('-').reverse().join('/') : '');
  const sites = await db.getAllAsync('SELECT s.* FROM mission_sites s JOIN mission_site_links l ON l.site_id=s.id WHERE l.mission_id=? ORDER BY s.name', [missionId]);
  const siteNom = new Map(sites.map((s) => [s.id, s.name]));
  const ids = sites.map((s) => s.id);
  const marks = ids.map(() => '?').join(',') || "''";
  const locs = ids.length ? await db.getAllAsync(`SELECT * FROM mission_locations WHERE site_id IN (${marks}) ORDER BY site_id,sort_order,label`, ids) : [];
  const locNom = new Map(locs.map((l) => [l.id, l.label]));
  const eqs = ids.length ? await db.getAllAsync(`SELECT * FROM mission_equipment WHERE site_id IN (${marks}) ORDER BY site_id,type`, ids) : [];
  const eqNom = new Map(eqs.map((e) => [e.id, [e.type, e.brand, e.model].filter(Boolean).join(' ')]));
  const kindLabel = new Map((catalogues.locationKinds || []).map(([k, l]) => [k, l]));
  const typeLabel = { reserve: 'Réserve', action: 'Action', request: 'Demande', control: 'Contrôle', decision: 'Décision', information: 'Information' };
  const statutLabel = { open: 'Ouvert', in_progress: 'En cours', waiting: 'En attente', to_check: 'À contrôler', closed: 'Clôturé', no_follow_up: 'Sans suite', cancelled: 'Annulé' };
  const forms = await db.getAllAsync('SELECT f.* FROM mission_form_links l JOIN mission_forms f ON f.id=l.form_id WHERE l.mission_id=? ORDER BY l.sort_order', [missionId]);
  const cibleLabel = { mission: 'La Mission', site: 'Chaque site', location: 'Chaque local', equipment: 'Chaque équipement', free: 'Fiches libres' };
  const typeChampLabel = { section: 'Titre de section', text: 'Texte court', longtext: 'Texte long', number: 'Nombre', date: 'Date', time: 'Heure', percent: 'Pourcentage', yesno: 'Oui/Non', select: 'Choix unique', multiselect: 'Choix multiples', verdict: 'Avis', company: 'Entreprise', photo: 'Photo', barcode: 'Code-barres', file: 'Pièce jointe', signature: 'Signature', table: 'Texte long', calc: 'Nombre' };
  return {
    mission: { nom: m.label, reference: m.reference, client: m.client_name, type: m.type, description: m.description, responsable: m.responsible_name, debut: fr(m.start_date), fin: fr(m.end_date), echeance: m.due_text, statut: { draft: 'Brouillon', active: 'En cours', waiting: 'En attente', closed: 'Clôturée', cancelled: 'Annulée' }[m.status] || '' },
    sites: sites.map((s) => ({ nom: s.name, code: s.code, adresse: s.address, ville: s.city, notes: s.notes })),
    locaux: locs.map((l) => ({ site: siteNom.get(l.site_id), local: l.label, type: kindLabel.get(l.kind) || l.kind, dans: locNom.get(l.parent_location_id) || '' })),
    equipements: eqs.map((e) => {
      let p = {};
      try { p = JSON.parse(e.properties_json || '{}'); } catch { p = {}; }
      return { site: siteNom.get(e.site_id), local: locNom.get(e.location_id) || '', type: e.type, marque: e.brand, modele: e.model, annee: e.installation_year, serie: p.serial || '', puissance: p.power || '', quantite: p.quantity || '', remarque: p.import_note || '' };
    }),
    intervenants: (await db.getAllAsync('SELECT * FROM mission_actors WHERE mission_id=? ORDER BY company,name', [missionId])).map((a) => ({ nom: a.name, entreprise: a.company, role: a.role, telephone: a.phone, email: a.email })),
    points: (await db.getAllAsync('SELECT p.*,a.company FROM mission_points p LEFT JOIN mission_actors a ON a.id=p.responsible_actor_id WHERE p.mission_id=? ORDER BY p.created_at', [missionId])).map((p) => ({
      type: typeLabel[p.type] || p.type, titre: p.label, description: p.description, site: siteNom.get(p.site_id) || '', local: locNom.get(p.location_id) || '', equipement: eqNom.get(p.equipment_id) || '',
      responsable: p.company || '', echeance: fr(p.due_date) || p.due_text || '', priorite: p.priority, statut: statutLabel[p.status] || p.status,
    })),
    mesures: (await db.getAllAsync('SELECT * FROM mission_measures WHERE mission_id=? ORDER BY created_at', [missionId])).map((x) => ({
      site: siteNom.get(x.site_id) || '', local: locNom.get(x.location_id) || '', equipement: eqNom.get(x.equipment_id) || '', type: x.type, valeur: x.value_number ?? x.value_text, unite: x.unit, cible: x.target_value, commentaire: x.comment,
    })),
    documents: (await db.getAllAsync("SELECT * FROM mission_expected_documents WHERE mission_id=? ORDER BY created_at", [missionId])).map((d) => ({ libelle: d.label, site: siteNom.get(d.site_id) || '', type: d.type, echeance: fr(d.due_date) || d.due_text || '', commentaire: d.comment })),
    notes: (await db.getAllAsync('SELECT * FROM mission_notes WHERE mission_id=? ORDER BY created_at', [missionId])).map((n) => ({ site: siteNom.get(n.site_id) || '', texte: n.content })),
    trames: forms.flatMap((f) => normalizeFormFields(f.fields_json).map((x) => ({
      trame: f.label, cible: cibleLabel[f.target_type] || '', champ: x.label, type: typeChampLabel[x.type] || 'Texte court', obligatoire: x.required ? 'Oui' : '',
      choix: (x.options || []).join(' ; '), unite: x.unit || '', min: x.min ?? '', max: x.max ?? '', aide: x.help || '', reserve: x.reserveOnNok ? 'Oui' : '',
    }))),
    fiches: [],
    listes: [],
  };
}
