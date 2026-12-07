/**
 * Visite « Hybridation PAC » : une fiche par installation (local chaufferie),
 * projetée vers la feuille Saisie du kit d'hybridation gaz / PAC (V19).
 * Module pur.
 *
 * Deux sorties :
 *   - « Générer le kit » : une copie du vrai kit importé une fois, dont seules
 *     les cellules d'entrée autorisées sont écrites (missionKitV19Xlsx.js) ;
 *   - la feuille intermédiaire « Saisie » / « Correspondance » d'avant,
 *     gardée et nommée comme telle.
 * Rien n'est inventé : une valeur non saisie ou à résoudre laisse la cellule
 * vide, et le point « À vérifier » dit pourquoi.
 */

export const HYBRIDATION_SOURCE = 'exemple:hybridation_pac';

const ANNEES = ['Année 1', 'Année 2', 'Année 3'];
const POINTS = ['Point 1', 'Point 2', 'Point 3'];
const POSTES_GAZ = ['Poste 1', 'Poste 2', 'Poste 3', 'Poste 4', 'Poste 5'];
const POSTES_ELEC = ['HPH – heures pleines hiver', 'HCH – heures creuses hiver', 'HPE – heures pleines été', 'HCE – heures creuses été'];
const MOIS = ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'];
const OUI_NON_INC = ['Oui', 'Non', 'Inconnu'];
export const STATUTS_CHAUDIERE = Object.freeze(['Existante en service', 'Existante hors service', 'Déposée']);

/** Trame d'exemple : une fiche par chaufferie (local), dans l'ordre de la visite. */
export const TRAME_HYBRIDATION_PAC = Object.freeze({
  key: 'hybridation_pac',
  label: 'Visite hybridation PAC · chaufferie gaz',
  description: 'Une fiche par chaufferie : chaudières, loi d’eau, variantes d’implantation, consommations, climat, prix. « Générer le kit » remplit une copie du kit d’hybridation V19.',
  target: 'location',
  fields: [
    { type: 'section', label: '1 · Projet' },
    { type: 'text', label: 'Maître d’ouvrage', key: 'moa', required: true, prefill: 'mission_client' },
    { type: 'text', label: 'Installation étudiée', key: 'installation', required: true, prefill: 'target_label', help: 'Nom ou repère de la chaufferie, repris en B7 du kit.' },
    { type: 'text', label: 'Référence de l’étude', key: 'reference', prefill: 'mission_reference' },
    { type: 'date', label: 'Date de la visite', key: 'date_visite', prefill: 'visit_date' },
    { type: 'date', label: 'Date de l’étude', key: 'date_etude', required: true, prefill: 'visit_date', help: 'Reprise en B9 du kit, en vraie date Excel.' },

    { type: 'section', label: '2 · Chaudières' },
    { type: 'table', label: 'Chaudières gaz', key: 'chaudieres', columns: [
      { key: 'repere', label: 'Repère', type: 'text' },
      { key: 'statut', label: 'Statut', type: 'select', options: [...STATUTS_CHAUDIERE] },
      { key: 'puissance', label: 'Puissance utile', type: 'number', unit: 'kW' },
      { key: 'source', label: 'Source de la puissance', type: 'select', options: ['Plaque signalétique', 'Document', 'Déclaratif'] },
      { key: 'photos', label: 'Photos', type: 'photo' },
    ] },
    { type: 'yesno', label: 'Inventaire des chaudières confirmé complet', key: 'parc_chaudieres_complet', jour: true, help: '« Oui » active le décompte des chaudières existantes (B29) et la puissance commune (B30).' },
    { type: 'number', label: 'Rendement saisonnier des chaudières (sur PCI)', key: 'rendement_pct', unit: '%', min: 50, max: 110, decimals: 1, help: 'En points : 92 pour 92 %. Repris en B24 divisé par 100.' },
    { type: 'text', label: 'Rendement : période et source', key: 'rendement_source', showIf: { field: 'rendement_pct', op: 'filled' } },

    { type: 'section', label: '3 · Loi d’eau' },
    { type: 'text', label: 'Circuit retenu pour l’étude', key: 'circuit_retenu', help: 'Repère du circuit dont la loi d’eau part dans le kit.' },
    { type: 'table', label: 'Points de loi d’eau', key: 'loi_eau', columns: [
      { key: 'point', label: 'Position dans le kit', type: 'select', options: [...POINTS, 'Autre'] },
      { key: 'circuit', label: 'Circuit', type: 'text' },
      { key: 'air', label: 'Air extérieur', type: 'number', unit: '°C' },
      { key: 'retour', label: 'Retour réseau', type: 'number', unit: '°C' },
      { key: 'depart', label: 'Départ réseau', type: 'number', unit: '°C' },
      { key: 'origine', label: 'Origine', type: 'select', options: ['Réglage', 'Document', 'Mesure'] },
    ] },

    { type: 'section', label: '4 · Variantes d’implantation de la PAC' },
    { type: 'table', label: 'Variantes', key: 'variantes', columns: [
      { key: 'repere', label: 'Repère de la variante', type: 'text' },
      { key: 'emplacement', label: 'Emplacement', type: 'select', options: ['Toiture terrasse', 'Au sol extérieur', 'Cour', 'Local technique', 'À définir'] },
      { key: 'distance', label: 'Linéaire jusqu’à la chaufferie', type: 'number', unit: 'm' },
      { key: 'p_elec_dispo', label: 'Puissance électrique mobilisable', type: 'number', unit: 'kVA' },
      { key: 'puissance_confirmee', label: 'Puissance confirmée', type: 'select', options: OUI_NON_INC },
      { key: 'acoustique', label: 'Contraintes acoustiques', type: 'select', options: OUI_NON_INC },
      { key: 'site_protege', label: 'Site protégé', type: 'select', options: OUI_NON_INC },
      { key: 'contraintes', label: 'Implantation et accès', type: 'text' },
      { key: 'photos', label: 'Vue de l’emplacement', type: 'photo' },
    ] },
    { type: 'text', label: 'Variante retenue (repère)', key: 'variante_retenue' },
    { type: 'photo', label: 'Vue de la chaufferie', key: 'photo_chaufferie', photoRole: 'vue_chaufferie', required: true },
    { type: 'photo', label: 'Plan', key: 'photo_plan', photoRole: 'plan' },
    { type: 'longtext', label: 'Observations', key: 'observations' },

    { type: 'section', label: '5 · Consommations de gaz' },
    { type: 'table', label: 'Consommations annuelles', key: 'conso_annuelles', rowLabels: ANNEES, columns: [
      { key: 'debut', label: 'Début de période', type: 'date' },
      { key: 'fin', label: 'Fin de période', type: 'date' },
      { key: 'annee', label: 'Année civile', type: 'number' },
      { key: 'gaz', label: 'Gaz facturé (MWh PCS)', type: 'number' },
      { key: 'dju', label: 'DJU base 18 °C', type: 'number' },
      { key: 'source', label: 'Source', type: 'text' },
    ] },
    { type: 'table', label: 'Consommations mensuelles de l’année 1', key: 'conso_mensuelles', rowLabels: MOIS, columns: [
      { key: 'mois', label: 'Mois', type: 'text' },
      { key: 'gaz', label: 'Gaz (MWh PCS)', type: 'number' },
      { key: 'dju', label: 'DJU base 18 °C', type: 'number' },
    ] },
    { type: 'select', label: 'Année 1 : chiffre à exporter en cas d’écart', key: 'source_annee1', options: ['Total facturé', 'Somme des 12 mois'], help: 'À choisir seulement si le total facturé et la somme des mois diffèrent.' },
    { type: 'number', label: 'Gaz consommé pour l’ECS, inclus dans les factures', key: 'ecs_gaz', unit: 'MWh PCS/an', min: 0 },
    { type: 'longtext', label: 'ECS : méthode et source', key: 'ecs_methode', showIf: { field: 'ecs_gaz', op: 'filled' } },

    { type: 'section', label: '6 · Climat et puissance de pointe' },
    { type: 'number', label: 'DJU normaux du site (base 18 °C)', key: 'dju_normaux', decimals: 0, min: 0 },
    { type: 'number', label: 'Température intérieure de calcul', key: 't_int', unit: '°C', min: 14, max: 24 },
    { type: 'number', label: 'Température extérieure de base', key: 't_base', unit: '°C', min: -20, max: 5 },
    { type: 'number', label: 'Besoin de pointe documentaire', key: 'p_pointe', unit: 'kW', min: 0 },
    { type: 'text', label: 'Besoin de pointe : étude source', key: 'p_pointe_source', showIf: { field: 'p_pointe', op: 'filled' } },

    { type: 'section', label: '7 · Prix et contrats (si connus)' },
    { type: 'table', label: 'Prix du gaz par poste', key: 'prix_gaz', rowLabels: POSTES_GAZ, columns: [{ key: 'poste', label: 'Poste', type: 'text' }, { key: 'montant', label: '€ HT/MWh PCS', type: 'number' }] },
    { type: 'table', label: 'Tarif électrique', key: 'prix_elec', rowLabels: POSTES_ELEC, columns: [{ key: 'poste', label: 'Poste', type: 'text' }, { key: 'prix', label: '€ HT/MWh', type: 'number' }, { key: 'part_pct', label: 'Part de la conso PAC', type: 'number', unit: '%' }] },
    { type: 'number', label: 'Abonnement gaz annuel', key: 'abonnement_gaz', unit: '€ HT/an', min: 0 },
    { type: 'number', label: 'Maintenance P2 actuelle', key: 'p2', unit: '€ TTC/an', min: 0 },
    { type: 'number', label: 'Garantie totale P3 actuelle', key: 'p3', unit: '€ TTC/an', min: 0 },
  ],
});

const vide = (v) => v === null || v === undefined || String(v).trim() === '';
const txt = (v) => (vide(v) ? '' : String(v).trim());
const num = (v) => {
  if (vide(v)) return null;
  const n = Number(String(v).replace(/\s/g, '').replace(',', '.'));
  return Number.isFinite(n) ? n : null;
};
const norm = (v) => txt(v).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const arrondi = (n) => Math.round(n * 1e6) / 1e6;
const rempli = (r) => r && typeof r === 'object' && Object.entries(r).some(([k, x]) => !k.startsWith('__') && !vide(x) && !(Array.isArray(x) && !x.length));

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
 * B29 / B30 depuis le parc de chaudières. Chaudière déposée : non comptée.
 * Parc hétérogène ou puissance inconnue : B30 vide, à résoudre dans METRA.
 * Fiche ancienne sans tableau : nb_chaudieres / p_chaudiere repris tels quels.
 */
export function projectionChaudieres(values = {}) {
  const v = values || {};
  const rows = (Array.isArray(v.chaudieres) ? v.chaudieres : []).filter(rempli);
  const aVerifier = [];
  if (!rows.length) {
    return { nb: num(v.nb_chaudieres), puissance: num(v.p_chaudiere), provenance: 'Fiche ancienne', aVerifier, detail: [] };
  }
  const statut = (r) => norm(r.statut);
  const sansStatut = rows.filter((r) => !statut(r));
  const existantes = rows.filter((r) => statut(r).startsWith('existante'));
  const complet = v.parc_chaudieres_complet === true || v.parc_chaudieres_complet === 'true';
  let nb = null;
  if (!complet) aVerifier.push({ cellule: 'B29', message: 'Confirmer que l’inventaire des chaudières est complet.' });
  else if (sansStatut.length) aVerifier.push({ cellule: 'B29', message: `Statut à préciser : ${sansStatut.map((r) => txt(r.repere) || 'chaudière sans repère').join(', ')}.` });
  else nb = existantes.length;
  let puissance = null;
  const puissances = existantes.map((r) => num(r.puissance));
  if (nb !== null && existantes.length) {
    if (puissances.some((p) => p === null || p <= 0)) aVerifier.push({ cellule: 'B30', message: 'Puissance utile inconnue pour une chaudière existante.' });
    else if (puissances.every((p) => p === puissances[0])) puissance = puissances[0];
    else aVerifier.push({ cellule: 'B30', message: `Parc hétérogène (${puissances.join(' / ')} kW) : B30 laissée vide, à résoudre dans le kit.` });
  }
  const connues = puissances.filter((p) => p !== null);
  const detail = rows.map((r) => [txt(r.repere), txt(r.statut), num(r.puissance) ?? '', txt(r.source)]);
  return { nb, puissance, provenance: 'Inventaire des chaudières', aVerifier, detail, totalConnu: connues.length ? arrondi(connues.reduce((s, x) => s + x, 0)) : null };
}

/** Points de loi d'eau du circuit retenu, un par position du kit. */
export function projectionLoiEau(values = {}) {
  const v = values || {};
  const rows = (Array.isArray(v.loi_eau) ? v.loi_eau : []).filter(rempli);
  const retenu = norm(v.circuit_retenu);
  const aVerifier = [];
  const points = POINTS.map((pos) => {
    const position = (r) => ([...POINTS, 'Autre'].includes(r.point) ? r.point : r.__ligne);
    const candidats = rows.filter((r) => position(r) === pos &&(!retenu || !norm(r.circuit) || norm(r.circuit) === retenu));
    if (candidats.length > 1) {
      aVerifier.push({ cellule: `B${35 + POINTS.indexOf(pos)}`, message: `${pos} : ${candidats.length} relevés pour le même circuit, garder un seul.` });
      return {};
    }
    return candidats[0] || {};
  });
  if (!retenu && new Set(rows.map((r) => norm(r.circuit)).filter(Boolean)).size > 1) {
    aVerifier.push({ cellule: 'B35', message: 'Plusieurs circuits relevés : choisir le circuit retenu.' });
    return { points: POINTS.map(() => ({})), aVerifier };
  }
  return { points, aVerifier };
}

/**
 * Année 1 : total facturé, ou somme des 12 mois si les mois sont complets
 * et le total absent. En cas d'écart, la cellule reste vide tant que le
 * chiffre à exporter n'est pas choisi dans la fiche.
 */
export function projectionAnnee1(values = {}) {
  const v = values || {};
  const a1 = ligne(v.conso_annuelles, ANNEES, 0);
  const mois = MOIS.map((_, i) => ligne(v.conso_mensuelles, MOIS, i));
  const gazMois = mois.map((r) => num(r.gaz));
  const djuMois = mois.map((r) => num(r.dju));
  const somme = (l) => (l.every((x) => x !== null) ? arrondi(l.reduce((s, x) => s + x, 0)) : null);
  const sommeGaz = somme(gazMois);
  const sommeDju = somme(djuMois);
  const aVerifier = [];
  const choisir = (facture, calcule, cellule, quoi) => {
    if (facture === null) return calcule === null ? { valeur: null } : { valeur: calcule, provenance: 'Somme des 12 mois' };
    if (calcule === null || Math.abs(facture - calcule) < 0.05) return { valeur: facture, provenance: 'Total facturé' };
    if (v.source_annee1 === 'Total facturé') return { valeur: facture, provenance: 'Total facturé (choisi)' };
    if (v.source_annee1 === 'Somme des 12 mois') return { valeur: calcule, provenance: 'Somme des 12 mois (choisie)' };
    aVerifier.push({ cellule, message: `Année 1 : ${quoi} facturé ${facture} et somme des mois ${calcule} diffèrent. Choisir le chiffre à exporter.` });
    return { valeur: null };
  };
  return { gaz: choisir(num(a1.gaz), sommeGaz, 'C13', 'gaz'), dju: choisir(num(a1.dju), sommeDju, 'D13', 'DJU'), sommeGaz, sommeDju, aVerifier };
}

/** Rendement en ratio : points / 100 ; ancienne saisie en ratio gardée. */
function rendementRatio(v) {
  const pct = num(v.rendement_pct);
  if (pct !== null) return { valeur: arrondi(pct / 100), provenance: txt(v.rendement_source) || 'Saisi en %' };
  const r = num(v.rendement);
  if (r === null) return { valeur: null };
  return { valeur: r > 1.5 ? arrondi(r / 100) : r, provenance: 'Fiche ancienne' };
}

/** Part électrique en ratio (le kit V19 porte 0 à 1, affiché en %). */
function partRatio(r) {
  const pct = num(r.part_pct);
  if (pct !== null) return arrondi(pct / 100);
  const p = num(r.part);
  if (p === null) return null;
  return p > 1 ? arrondi(p / 100) : p;
}

/**
 * Projection complète vers la feuille Saisie du kit V19 :
 * { cellules: [{ cellule, libelle, valeur, type, provenance }], aVerifier }.
 * Seules les cellules connues sont rendues ; type « date » pour B9.
 */
export function projectionKitV19(values = {}, { site = '' } = {}) {
  const v = values || {};
  const cellules = [];
  const aVerifier = [];
  const put = (cellule, libelle, valeur, provenance = 'Fiche', type = null) => {
    if (vide(valeur)) return;
    cellules.push({ cellule, libelle, valeur, type: type || (typeof valeur === 'number' ? 'nombre' : 'texte'), provenance });
  };
  put('B5', 'Maître d’ouvrage', txt(v.moa));
  put('B6', 'Site', txt(site), 'Site de la Mission');
  put('B7', 'Installation étudiée', txt(v.installation));
  put('B8', 'Référence de l’étude', txt(v.reference));
  const date = txt(v.date_etude) || txt(v.date_visite);
  if (/^\d{4}-\d{2}-\d{2}/.test(date)) put('B9', 'Date de l’étude', date.slice(0, 10), v.date_etude ? 'Date de l’étude' : 'Date de la visite', 'date');
  const a1 = projectionAnnee1(v);
  aVerifier.push(...a1.aVerifier);
  ANNEES.forEach((label, i) => {
    const r = ligne(v.conso_annuelles, ANNEES, i);
    const src = txt(r.source) || 'Fiche';
    put(`B${13 + i}`, `${label} · année civile`, num(r.annee), src);
    if (i === 0) {
      put('C13', `${label} · gaz facturé (MWh PCS)`, a1.gaz.valeur, a1.gaz.provenance);
      put('D13', `${label} · DJU base 18 °C`, a1.dju.valeur, a1.dju.provenance);
    } else {
      put(`C${13 + i}`, `${label} · gaz facturé (MWh PCS)`, num(r.gaz), src);
      put(`D${13 + i}`, `${label} · DJU base 18 °C`, num(r.dju), src);
    }
    if (!vide(r.debut) && !vide(r.fin) && num(r.annee) === null && (num(r.gaz) !== null || i === 0)) {
      aVerifier.push({ cellule: `B${13 + i}`, message: `${label} : période du ${r.debut} au ${r.fin}, année civile à affecter avant export.` });
    }
  });
  put('B17', 'Gaz consommé pour l’ECS (MWh PCS/an)', num(v.ecs_gaz), txt(v.ecs_methode) || 'Fiche');
  put('B18', 'DJU normaux du site', num(v.dju_normaux));
  put('B22', 'Température intérieure de calcul (°C)', num(v.t_int));
  put('B23', 'Température extérieure de base (°C)', num(v.t_base));
  const eta = rendementRatio(v);
  put('B24', 'Rendement saisonnier des chaudières (PCI)', eta.valeur, eta.provenance);
  const ch = projectionChaudieres(v);
  aVerifier.push(...ch.aVerifier);
  put('B29', 'Nombre de chaudières gaz existantes', ch.nb, ch.provenance);
  put('B30', 'Puissance utile unitaire d’une chaudière (kW)', ch.puissance, ch.provenance);
  put('B31', 'Besoin de pointe documentaire (kW)', num(v.p_pointe), txt(v.p_pointe_source) || 'Fiche');
  const le = projectionLoiEau(v);
  aVerifier.push(...le.aVerifier);
  POINTS.forEach((label, i) => {
    const r = le.points[i];
    const src = [txt(r.circuit), txt(r.origine)].filter(Boolean).join(' · ') || 'Fiche';
    put(`B${35 + i}`, `Loi d’eau ${label} · air extérieur (°C)`, num(r.air), src);
    put(`C${35 + i}`, `Loi d’eau ${label} · retour réseau (°C)`, num(r.retour), src);
  });
  POSTES_GAZ.forEach((label, i) => put(`B${41 + i}`, `Prix du gaz ${label} (€ HT/MWh PCS)`, num(ligne(v.prix_gaz, POSTES_GAZ, i).montant)));
  const parts = [];
  POSTES_ELEC.forEach((label, i) => {
    const r = ligne(v.prix_elec, POSTES_ELEC, i);
    put(`B${49 + i}`, `${label} · prix (€ HT/MWh)`, num(r.prix));
    const p = partRatio(r);
    parts.push(p);
    put(`C${49 + i}`, `${label} · part de la conso PAC`, p);
  });
  if (parts.every((p) => p !== null) && Math.abs(parts.reduce((s, p) => s + p, 0) - 1) > 0.005) {
    aVerifier.push({ cellule: 'C49', message: `Parts électriques : total ${Math.round(parts.reduce((s, p) => s + p, 0) * 1000) / 10} % au lieu de 100 %.` });
  }
  put('B57', 'Abonnement gaz annuel (€ HT/an)', num(v.abonnement_gaz));
  put('B58', 'Maintenance P2 actuelle (€ TTC/an)', num(v.p2));
  put('B59', 'Garantie totale P3 actuelle (€ TTC/an)', num(v.p3));
  MOIS.forEach((label, i) => {
    const r = ligne(v.conso_mensuelles, MOIS, i);
    put(`B${80 + i}`, `${label} · gaz (MWh PCS)`, num(r.gaz));
    put(`C${80 + i}`, `${label} · DJU base 18 °C`, num(r.dju));
  });
  return { cellules, aVerifier, chaudieres: ch };
}

/** Cellules de la feuille Saisie du kit V19 : [{ cellule, libelle, valeur, ... }]. */
export function cellulesKitV19(values = {}, options = {}) {
  return projectionKitV19(values, options).cellules;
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

const serialExcel = (iso) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso));
  return m ? (Date.UTC(+m[1], +m[2] - 1, +m[3]) - Date.UTC(1899, 11, 30)) / 86400000 : null;
};

/**
 * Sortie intermédiaire : par installation, une feuille « Saisie » aux
 * adresses du kit et une feuille « Correspondance » (provenance et points
 * à vérifier). fiches : [{ site, values, nom? }] (nom : suffixe des feuilles)
 */
export function classeurKitV19(XLSX, fiches = []) {
  const wb = XLSX.utils.book_new();
  const pris = new Set();
  const plusieurs = fiches.length > 1;
  for (const fiche of fiches) {
    const { cellules, aVerifier } = projectionKitV19(fiche.values, { site: fiche.site });
    const ws = {};
    const set = (addr, v) => { ws[addr] = typeof v === 'number' ? { t: 'n', v } : { t: 's', v: String(v) }; };
    set('A1', 'Saisie du projet (sortie intermédiaire)');
    set('A2', 'Valeurs relevées dans METRA aux adresses de la feuille Saisie du kit. « Générer le kit » remplit directement une copie du kit.');
    for (const [row, label] of Object.entries(LIBELLES_A)) set(`A${row}`, label);
    ANNEES.forEach((l, i) => set(`A${13 + i}`, l));
    POINTS.forEach((l, i) => set(`A${35 + i}`, `Loi d’eau ${l}`));
    POSTES_GAZ.forEach((l, i) => set(`A${41 + i}`, `Prix du gaz ${l}`));
    POSTES_ELEC.forEach((l, i) => set(`A${49 + i}`, l));
    MOIS.forEach((l, i) => set(`A${80 + i}`, l));
    for (const c of cellules) {
      if (c.type === 'date') ws[c.cellule] = { t: 'n', v: serialExcel(c.valeur), z: 'dd/mm/yyyy' };
      else set(c.cellule, c.valeur);
    }
    ws['!ref'] = 'A1:E91';
    ws['!cols'] = [{ wch: 46 }, { wch: 16 }, { wch: 16 }, { wch: 16 }, { wch: 16 }];
    XLSX.utils.book_append_sheet(wb, ws, nomFeuille(plusieurs ? `Saisie ${fiche.nom || fiche.site}` : 'Saisie', pris));
    const corr = XLSX.utils.aoa_to_sheet([
      ['Cellule du kit', 'Donnée', 'Valeur', 'Provenance'],
      ...cellules.map((c) => [c.cellule, c.libelle, c.valeur, c.provenance]),
      ...(aVerifier.length ? [[], ['À vérifier'], ...aVerifier.map((a) => [a.cellule, a.message])] : []),
    ]);
    corr['!cols'] = [{ wch: 14 }, { wch: 52 }, { wch: 18 }, { wch: 30 }];
    XLSX.utils.book_append_sheet(wb, corr, nomFeuille(plusieurs ? `Correspondance ${fiche.nom || fiche.site}` : 'Correspondance', pris));
  }
  if (!fiches.length) XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([['Aucune fiche « Visite hybridation PAC » sur cette Mission.']]), 'Saisie');
  return wb;
}

const exploitable = (values) => {
  const proposes = new Set(Object.keys(values?.__source || {}));
  return Object.entries(values || {}).some(([k, x]) => !k.startsWith('__') && !proposes.has(k) && !vide(x)
    && (!Array.isArray(x) || x.some((r) => (r && typeof r === 'object' && !r.id ? rempli(r) : true))));
};

/**
 * Fiches hybridation d'une Mission : la plus récente exploitable par
 * installation (local) — ou par site pour une fiche ancienne —, par date
 * d'étude puis de création.
 */
export async function queryKitHybridation(db, missionId) {
  const forms = await db.getAllAsync(
    `SELECT f.id FROM mission_form_links l JOIN mission_forms f ON f.id=l.form_id WHERE l.mission_id=? AND f.source=?`,
    [missionId, HYBRIDATION_SOURCE]
  );
  if (!forms.length) return { forms: 0, fiches: [] };
  const ids = forms.map((f) => f.id);
  const rows = await db.getAllAsync(
    `SELECT e.id,e.target_type,e.target_id,e.target_label,e.values_json,e.created_at,
            COALESCE(s.name, ls.name) AS site_name, l.label AS location_label
       FROM mission_form_entries e
       LEFT JOIN mission_sites s ON e.target_type='site' AND s.id=e.target_id
       LEFT JOIN mission_locations l ON e.target_type='location' AND l.id=e.target_id
       LEFT JOIN mission_sites ls ON ls.id=l.site_id
      WHERE e.mission_id=? AND e.form_id IN (${ids.map(() => '?').join(',')})`,
    [missionId, ...ids]
  );
  const fiches = rows.map((row) => {
    let values = {};
    try { values = JSON.parse(row.values_json || '{}') || {}; } catch {}
    return { ...row, values };
  }).filter((f) => exploitable(f.values))
    .sort((a, b) => txt(b.values.date_etude || b.values.date_visite).localeCompare(txt(a.values.date_etude || a.values.date_visite)) || txt(b.created_at).localeCompare(txt(a.created_at)) || txt(b.id).localeCompare(txt(a.id)));
  const vus = new Set();
  const out = [];
  for (const f of fiches) {
    const key = `${f.target_type}|${f.target_id || '__'}`;
    if (vus.has(key)) continue;
    vus.add(key);
    const installation = txt(f.values.installation) || txt(f.location_label) || txt(f.target_label);
    out.push({ id: f.id, site: f.site_name || f.target_label || 'Site', installation, values: f.values });
  }
  return { forms: forms.length, fiches: out.sort((a, b) => `${a.site} ${a.installation}`.localeCompare(`${b.site} ${b.installation}`, 'fr', { numeric: true })) };
}
