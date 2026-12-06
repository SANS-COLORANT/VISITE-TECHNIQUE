/**
 * « Informations manquantes » : ce qui manque au rapport, jamais écrit dans
 * le Word, rendu dans un classeur à part (un par Mission ou par site).
 * Module pur (testable sous Node).
 *
 * Deux origines :
 *   - le rapport : lignes vides retirées au nettoyage (voir missionReportStyle) ;
 *   - le dossier : les oublis « Rien oublier » (fiches, photos, valeurs…).
 */

export const MANQUANTS_FEUILLE = 'Informations manquantes';
export const MANQUANTS_COLONNES = ['Site', 'Rubrique', 'Information manquante', 'Précision', 'Origine', 'Complété'];

const FAMILLES = { visite: 'Visite', photos: 'Photos', valeurs: 'Valeurs et relevés', lieux: 'Lieux', constats: 'Constats', documents: 'Documents', suivi: 'Suivi des points' };

/**
 * Lignes du classeur.
 *   rapport : [{ section, item }] issus du nettoyage du rapport ;
 *   oublis  : items de queryOublis (avec site_id quand connu) ;
 *   sites   : Map ou objet id → nom ;
 *   siteId  : si donné, seules les lignes de ce site (et celles sans site
 *             venant du rapport du site) sont gardées.
 */
export function lignesManquants({ rapport = [], oublis = [], sites = {}, siteId = null, siteRapport = null } = {}) {
  const nom = (id) => (id ? (sites instanceof Map ? sites.get(id) : sites[id]) || '' : '');
  const out = [];
  const vus = new Set();
  const add = (row) => {
    const key = [row.site, row.rubrique, row.information, row.precision].join('|').toLowerCase();
    if (vus.has(key)) return;
    vus.add(key);
    out.push(row);
  };
  for (const m of rapport || []) {
    add({ site: siteRapport || '', rubrique: m.section || 'Rapport', information: String(m.item || ''), precision: '', origine: 'Rapport' });
  }
  for (const o of oublis || []) {
    if (siteId && o.site_id && o.site_id !== siteId) continue;
    if (siteId && !o.site_id && o.entity_type === 'site' && o.entity_id !== siteId) continue;
    const site = nom(o.site_id || (o.entity_type === 'site' ? o.entity_id : null));
    add({ site, rubrique: FAMILLES[o.famille] || 'Suivi', information: String(o.label || ''), precision: String(o.message || ''), origine: 'Dossier' });
  }
  return out.sort((a, b) => (a.site || '').localeCompare(b.site || '', 'fr') || a.rubrique.localeCompare(b.rubrique, 'fr'));
}

/** Classeur prêt à écrire (SheetJS). Aucune ligne : une ligne « Rien ne manque ». */
export function classeurManquants(XLSX, { titre = 'Mission', lignes = [] } = {}) {
  const aoa = [
    [MANQUANTS_FEUILLE + ' · ' + titre],
    ['Document de travail. À compléter puis à reporter dans METRA. Ne pas joindre au rapport.'],
    [],
    MANQUANTS_COLONNES,
    ...(lignes.length
      ? lignes.map((l) => [l.site, l.rubrique, l.information, l.precision, l.origine, ''])
      : [['', '', 'Rien ne manque d’après les données de la Mission.', '', '', '']]),
  ];
  const ws = XLSX.utils.aoa_to_sheet(aoa);
  ws['!cols'] = [{ wch: 24 }, { wch: 26 }, { wch: 60 }, { wch: 40 }, { wch: 10 }, { wch: 12 }];
  ws['!autofilter'] = { ref: XLSX.utils.encode_range({ s: { r: 3, c: 0 }, e: { r: 3 + Math.max(lignes.length, 1), c: MANQUANTS_COLONNES.length - 1 } }) };
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, MANQUANTS_FEUILLE);
  return wb;
}
