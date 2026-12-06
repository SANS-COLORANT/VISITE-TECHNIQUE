/**
 * Visite « Hybridation PAC » : une fiche par installation, puis la feuille
 * Saisie du kit d'hybridation gaz / PAC (V19) aux mêmes cellules. Module pur.
 *
 * Le kit garde ses formules : METRA ne l'écrit pas. Le classeur produit
 * porte une feuille « Saisie » dont les valeurs sont aux adresses du kit
 * (copier B5:E90 puis « Collage spécial › Valeurs »), et une feuille
 * « Correspondance » cellule par cellule. Rien n'est inventé : une valeur
 * non saisie laisse la cellule vide.
 */

export const HYBRIDATION_SOURCE = 'exemple:hybridation_pac';

const ANNEES = ['Année 1', 'Année 2', 'Année 3'];
const POINTS = ['Point 1', 'Point 2', 'Point 3'];
const POSTES_GAZ = ['Poste 1', 'Poste 2', 'Poste 3', 'Poste 4', 'Poste 5'];
const POSTES_ELEC = ['HPH – heures pleines hiver', 'HCH – heures creuses hiver', 'HPE – heures pleines été', 'HCE – heures creuses été'];
const MOIS = ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'];

/** Trame d'exemple (une fiche par site). */
export const TRAME_HYBRIDATION_PAC = Object.freeze({
  key: 'hybridation_pac',
  label: 'Visite hybridation PAC · chaufferie gaz',
  description: 'Une fiche par installation : consommations, chaufferie, loi d’eau, implantation de la PAC, photos. Export vers la feuille Saisie du kit d’hybridation.',
  target: 'site',
  fields: [
    { type: 'section', label: 'Projet' },
    { type: 'text', label: 'Maître d’ouvrage', key: 'moa' },
    { type: 'text', label: 'Installation étudiée', key: 'installation', required: true },
    { type: 'text', label: 'Référence de l’étude', key: 'reference' },
    { type: 'date', label: 'Date de la visite', key: 'date_visite', required: true },
    { type: 'section', label: 'Consommations de gaz' },
    {
      type: 'table', label: 'Consommations annuelles', key: 'conso_annuelles', rowLabels: ANNEES,
      columns: [
        { key: 'periode', label: 'Période', type: 'text' },
        { key: 'annee', label: 'Année civile', type: 'number' },
        { key: 'gaz', label: 'Gaz facturé (MWh PCS)', type: 'number' },
        { key: 'dju', label: 'DJU base 18 °C', type: 'number' },
      ],
    },
    { type: 'number', label: 'Gaz consommé pour l’ECS, inclus dans les factures', key: 'ecs_gaz', unit: 'MWh PCS/an', min: 0 },
    { type: 'number', label: 'DJU normaux du site (base 18 °C)', key: 'dju_normaux', decimals: 0, min: 0 },
    { type: 'number', label: 'Température intérieure de calcul', key: 't_int', unit: '°C', min: 14, max: 24 },
    { type: 'number', label: 'Température extérieure de base', key: 't_base', unit: '°C', min: -20, max: 5 },
    { type: 'section', label: 'Chaufferie existante' },
    { type: 'number', label: 'Nombre de chaudières gaz', key: 'nb_chaudieres', decimals: 0, min: 0 },
    { type: 'number', label: 'Puissance utile unitaire d’une chaudière', key: 'p_chaudiere', unit: 'kW', min: 0 },
    { type: 'number', label: 'Besoin de pointe documentaire', key: 'p_pointe', unit: 'kW', min: 0 },
    { type: 'number', label: 'Rendement saisonnier des chaudières (sur PCI)', key: 'rendement', min: 0.5, max: 1.1, decimals: 2 },
    {
      type: 'table', label: 'Loi d’eau du réseau (retour)', key: 'loi_eau', rowLabels: POINTS,
      columns: [
        { key: 'point', label: 'Point', type: 'text' },
        { key: 'air', label: 'Air extérieur (°C)', type: 'number' },
        { key: 'retour', label: 'Retour réseau (°C)', type: 'number' },
      ],
    },
    { type: 'section', label: 'Implantation de la PAC' },
    { type: 'select', label: 'Emplacement envisagé', key: 'emplacement', options: ['Toiture terrasse', 'Au sol extérieur', 'Cour', 'Local technique', 'À définir'] },
    { type: 'number', label: 'Distance entre la PAC et la chaufferie', key: 'distance', unit: 'm', min: 0 },
    { type: 'number', label: 'Puissance électrique disponible', key: 'p_elec_dispo', unit: 'kVA', min: 0 },
    { type: 'yesno', label: 'Contraintes acoustiques (voisinage)', key: 'acoustique' },
    { type: 'yesno', label: 'Site protégé (ABF, monument)', key: 'site_protege' },
    { type: 'longtext', label: 'Contraintes d’implantation et d’accès', key: 'contraintes' },
    { type: 'section', label: 'Prix et contrats (si connus)' },
    { type: 'table', label: 'Prix du gaz par poste', key: 'prix_gaz', rowLabels: POSTES_GAZ, columns: [{ key: 'poste', label: 'Poste', type: 'text' }, { key: 'montant', label: '€ HT/MWh PCS', type: 'number' }] },
    { type: 'table', label: 'Tarif électrique', key: 'prix_elec', rowLabels: POSTES_ELEC, columns: [{ key: 'poste', label: 'Poste', type: 'text' }, { key: 'prix', label: '€ HT/MWh', type: 'number' }, { key: 'part', label: 'Part de la conso PAC', type: 'number' }] },
    { type: 'number', label: 'Abonnement gaz annuel', key: 'abonnement_gaz', unit: '€ HT/an', min: 0 },
    { type: 'number', label: 'Maintenance P2 actuelle', key: 'p2', unit: '€ TTC/an', min: 0 },
    { type: 'number', label: 'Garantie totale P3 actuelle', key: 'p3', unit: '€ TTC/an', min: 0 },
    {
      type: 'table', label: 'Consommations mensuelles de l’année 1', key: 'conso_mensuelles', rowLabels: MOIS,
      columns: [{ key: 'mois', label: 'Mois', type: 'text' }, { key: 'gaz', label: 'Gaz (MWh PCS)', type: 'number' }, { key: 'dju', label: 'DJU base 18 °C', type: 'number' }],
    },
    { type: 'section', label: 'Photos du rapport' },
    { type: 'photo', label: 'Vue de la chaufferie', key: 'photo_chaufferie', photoRole: 'vue_chaufferie', required: true },
    { type: 'photo', label: 'Plan', key: 'photo_plan', photoRole: 'plan' },
    { type: 'photo', label: 'Emplacement envisagé pour la PAC', key: 'photo_emplacement' },
    { type: 'longtext', label: 'Observations', key: 'observations' },
  ],
});

const vide = (v) => v === null || v === undefined || String(v).trim() === '';
const num = (v) => {
  if (vide(v)) return null;
  const n = Number(String(v).replace(/\s/g, '').replace(',', '.'));
  return Number.isFinite(n) ? n : null;
};

/**
 * Ligne d'un tableau à libellés prévus : par libellé ; par rang seulement si
 * aucune ligne ne porte de libellé (tableau importé tel quel).
 */
function ligne(rows, labels, index) {
  const list = Array.isArray(rows) ? rows : [];
  if (list.some((r) => r && r.__ligne)) return list.find((r) => r && r.__ligne === labels[index]) || {};
  return list[index] || {};
}

/**
 * Cellules de la feuille Saisie du kit V19 : [{ cellule, libelle, valeur }].
 * Seules les cellules saisies dans METRA sont rendues.
 */
export function cellulesKitV19(values = {}, { site = '' } = {}) {
  const v = values || {};
  const out = [];
  const put = (cellule, libelle, valeur) => { if (!vide(valeur)) out.push({ cellule, libelle, valeur }); };
  put('B5', 'Maître d’ouvrage', v.moa);
  put('B6', 'Site', site);
  put('B7', 'Installation étudiée', v.installation);
  put('B8', 'Référence de l’étude', v.reference);
  put('B9', 'Date de l’étude', v.date_visite);
  ANNEES.forEach((label, i) => {
    const r = ligne(v.conso_annuelles, ANNEES, i);
    put(`B${13 + i}`, `${label} · année civile`, num(r.annee));
    put(`C${13 + i}`, `${label} · gaz facturé (MWh PCS)`, num(r.gaz));
    put(`D${13 + i}`, `${label} · DJU base 18 °C`, num(r.dju));
  });
  put('B17', 'Gaz consommé pour l’ECS (MWh PCS/an)', num(v.ecs_gaz));
  put('B18', 'DJU normaux du site', num(v.dju_normaux));
  put('B22', 'Température intérieure de calcul (°C)', num(v.t_int));
  put('B23', 'Température extérieure de base (°C)', num(v.t_base));
  put('B24', 'Rendement saisonnier des chaudières (PCI)', num(v.rendement));
  put('B29', 'Nombre de chaudières gaz existantes', num(v.nb_chaudieres));
  put('B30', 'Puissance utile unitaire d’une chaudière (kW)', num(v.p_chaudiere));
  put('B31', 'Besoin de pointe documentaire (kW)', num(v.p_pointe));
  POINTS.forEach((label, i) => {
    const r = ligne(v.loi_eau, POINTS, i);
    put(`B${35 + i}`, `Loi d’eau ${label} · air extérieur (°C)`, num(r.air));
    put(`C${35 + i}`, `Loi d’eau ${label} · retour réseau (°C)`, num(r.retour));
  });
  POSTES_GAZ.forEach((label, i) => put(`B${41 + i}`, `Prix du gaz ${label} (€ HT/MWh PCS)`, num(ligne(v.prix_gaz, POSTES_GAZ, i).montant)));
  POSTES_ELEC.forEach((label, i) => {
    const r = ligne(v.prix_elec, POSTES_ELEC, i);
    put(`B${49 + i}`, `${label} · prix (€ HT/MWh)`, num(r.prix));
    put(`C${49 + i}`, `${label} · part de la conso PAC`, num(r.part));
  });
  put('B57', 'Abonnement gaz annuel (€ HT/an)', num(v.abonnement_gaz));
  put('B58', 'Maintenance P2 actuelle (€ TTC/an)', num(v.p2));
  put('B59', 'Garantie totale P3 actuelle (€ TTC/an)', num(v.p3));
  MOIS.forEach((label, i) => {
    const r = ligne(v.conso_mensuelles, MOIS, i);
    put(`B${80 + i}`, `${label} · gaz (MWh PCS)`, num(r.gaz));
    put(`C${80 + i}`, `${label} · DJU base 18 °C`, num(r.dju));
  });
  return out;
}

const LIBELLES_A = { 5: 'Maître d’ouvrage', 6: 'Site', 7: 'Installation étudiée', 8: 'Référence de l’étude', 9: 'Date de l’étude', 17: 'Gaz consommé pour l’ECS', 18: 'DJU normaux du site', 22: 'Température intérieure de calcul', 23: 'Température extérieure de base', 24: 'Rendement saisonnier des chaudières', 29: 'Nombre de chaudières gaz existantes', 30: 'Puissance utile unitaire d’une chaudière', 31: 'Besoin de pointe documentaire', 57: 'Abonnement gaz annuel', 58: 'Maintenance P2 actuelle', 59: 'Garantie totale P3 actuelle' };

/** Nom de feuille Excel sûr (31 caractères, sans caractères interdits, unique). */
function nomFeuille(base, pris) {
  let nom = String(base).replace(/[\\/?*[\]:]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 31) || 'Saisie';
  let n = 2;
  while (pris.has(nom)) nom = `${nom.slice(0, 27)} ${n++}`;
  pris.add(nom);
  return nom;
}

/**
 * Classeur pour le kit : par installation, une feuille « Saisie » aux
 * adresses du kit et une feuille « Correspondance ».
 * fiches : [{ site, values }]
 */
export function classeurKitV19(XLSX, fiches = []) {
  const wb = XLSX.utils.book_new();
  const pris = new Set();
  const plusieurs = fiches.length > 1;
  for (const fiche of fiches) {
    const cellules = cellulesKitV19(fiche.values, { site: fiche.site });
    const ws = {};
    const set = (addr, v) => { ws[addr] = typeof v === 'number' ? { t: 'n', v } : { t: 's', v: String(v) }; };
    set('A1', 'Saisie du projet');
    set('A2', 'Valeurs relevées dans METRA, aux adresses de la feuille Saisie du kit. Copier puis coller en valeurs.');
    for (const [row, label] of Object.entries(LIBELLES_A)) set(`A${row}`, label);
    ANNEES.forEach((l, i) => set(`A${13 + i}`, l));
    POINTS.forEach((l, i) => set(`A${35 + i}`, `Loi d’eau ${l}`));
    POSTES_GAZ.forEach((l, i) => set(`A${41 + i}`, `Prix du gaz ${l}`));
    POSTES_ELEC.forEach((l, i) => set(`A${49 + i}`, l));
    MOIS.forEach((l, i) => set(`A${80 + i}`, l));
    for (const c of cellules) set(c.cellule, c.valeur);
    // Date de l'étude : vraie date Excel, pas un texte.
    const date = cellules.find((c) => c.cellule === 'B9');
    const m = date && /^(\d{4})-(\d{2})-(\d{2})/.exec(String(date.valeur));
    if (m) ws.B9 = { t: 'n', v: (Date.UTC(+m[1], +m[2] - 1, +m[3]) - Date.UTC(1899, 11, 30)) / 86400000, z: 'dd/mm/yyyy' };
    ws['!ref'] = 'A1:E91';
    ws['!cols'] = [{ wch: 46 }, { wch: 16 }, { wch: 16 }, { wch: 16 }, { wch: 16 }];
    XLSX.utils.book_append_sheet(wb, ws, nomFeuille(plusieurs ? `Saisie ${fiche.site}` : 'Saisie', pris));
    const corr = XLSX.utils.aoa_to_sheet([['Cellule du kit', 'Donnée', 'Valeur'], ...cellules.map((c) => [c.cellule, c.libelle, c.valeur])]);
    corr['!cols'] = [{ wch: 14 }, { wch: 52 }, { wch: 18 }];
    XLSX.utils.book_append_sheet(wb, corr, nomFeuille(plusieurs ? `Correspondance ${fiche.site}` : 'Correspondance', pris));
  }
  if (!fiches.length) XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([['Aucune fiche « Visite hybridation PAC » sur cette Mission.']]), 'Saisie');
  return wb;
}

/** Fiches hybridation d'une Mission : la plus récente par site. */
export async function queryKitHybridation(db, missionId) {
  const forms = await db.getAllAsync(
    `SELECT f.id FROM mission_form_links l JOIN mission_forms f ON f.id=l.form_id WHERE l.mission_id=? AND f.source=?`,
    [missionId, HYBRIDATION_SOURCE]
  );
  if (!forms.length) return { forms: 0, fiches: [] };
  const ids = forms.map((f) => f.id);
  const rows = await db.getAllAsync(
    `SELECT e.target_id,e.target_label,e.values_json,s.name AS site_name FROM mission_form_entries e LEFT JOIN mission_sites s ON s.id=e.target_id
      WHERE e.mission_id=? AND e.form_id IN (${ids.map(() => '?').join(',')}) ORDER BY e.updated_at DESC`,
    [missionId, ...ids]
  );
  const vus = new Set();
  const fiches = [];
  for (const row of rows) {
    const key = row.target_id || '__';
    if (vus.has(key)) continue;
    vus.add(key);
    let values = {};
    try { values = JSON.parse(row.values_json || '{}') || {}; } catch {}
    fiches.push({ site: row.site_name || row.target_label || 'Site', values });
  }
  return { forms: forms.length, fiches: fiches.sort((a, b) => a.site.localeCompare(b.site, 'fr', { numeric: true })) };
}
