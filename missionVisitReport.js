/**
 * Compte rendu d'une seule visite (PDF via expo-print) : HTML pur, testable
 * sous Node. Mêmes données propres que le CSV et « Mon tableau Excel ».
 */
import { buildCleanTables } from './missionCleanData.js';
import { missionDate, missionLabel } from './missionLabels.js';

export function escHtml(value = '') {
  return String(value ?? '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

const frNumber = (v) => (typeof v === 'number' ? String(v).replace('.', ',') : String(v ?? ''));

function table(headers, rows) {
  if (!rows.length) return '';
  return `<table><thead><tr>${headers.map((h) => `<th>${escHtml(h)}</th>`).join('')}</tr></thead><tbody>${
    rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
}

const STYLE = '@page{size:A4;margin:15mm 14mm}body{font-family:Arial,sans-serif;color:#19221d;font-size:10pt;line-height:1.4}'
  + 'h1{font-size:20pt;color:#245f45;margin:0 0 1.5mm}h2{font-size:13pt;color:#2f7d58;margin:7mm 0 2.5mm;border-bottom:1px solid #cfe4d7;padding-bottom:1.5mm}'
  + '.meta{color:#627168;margin-bottom:5mm}.sum{margin:0 0 4mm}'
  + 'table{width:100%;border-collapse:collapse;margin:2mm 0 4mm}th,td{border:1px solid #d7dfda;padding:1.8mm 2mm;vertical-align:top;text-align:left}'
  + 'th{background:#eef6f1;color:#245f45;font-size:9pt}tr{page-break-inside:avoid}.out{color:#a4372b;font-weight:700}'
  + '.thumbs{display:flex;gap:2mm;margin-top:1.5mm}.thumbs img{width:34mm;height:25mm;object-fit:cover;border-radius:1mm}'
  + '.photos{display:grid;grid-template-columns:1fr 1fr;gap:4mm}.photos figure{margin:0;page-break-inside:avoid}.photos img{width:100%;max-height:80mm;object-fit:contain}'
  + '.photos figcaption{font-size:8pt;color:#627168;margin-top:1mm;word-break:break-all}';

/**
 * @param source  données propres (chargerDonneesPropres)
 * @param visitId visite à restituer
 * @param photoData Map id photo → data URI (déjà réduite) ; absente = pas d'image
 */
export function buildVisitReportHtml(source, visitId, { photoData = new Map(), now = new Date() } = {}) {
  const t = buildCleanTables(source, { visitId });
  const visit = (source.visits || []).find((v) => v.id === visitId) || {};
  const mission = source.mission?.label || source.mission?.reference || 'Mission';
  const title = `${visit.visit_type ? missionLabel('visitType', visit.visit_type) : 'Visite'} du ${missionDate(visit.visit_date || visit.started_at || visit.created_at) || missionDate(now)}`;
  const scopedPhotos = (source.photos || []).filter((p) => p.visit_id === visitId);
  const img = (p) => (photoData.get(p.id) ? `<img src="${photoData.get(p.id)}"/>` : '');
  const open = t.points.rows.filter((r) => !['Clôturé', 'Sans suite', 'Annulé'].includes(r.statut)).length;
  const outCount = t.mesures.rows.filter((r) => r.controle === 'Hors plage').length;
  const sum = [
    `${t.points.rows.length} constat${t.points.rows.length > 1 ? 's' : ''} (${open} ouvert${open > 1 ? 's' : ''})`,
    `${t.mesures.rows.length} mesure${t.mesures.rows.length > 1 ? 's' : ''}${outCount ? `, dont ${outCount} hors plage` : ''}`,
    `${t.photos.rows.length} photo${t.photos.rows.length > 1 ? 's' : ''}`,
  ].join(' · ');
  const body = [
    `<h1>${escHtml(mission)}</h1>`,
    `<div class="meta">${escHtml([title, visit.site_name].filter(Boolean).join(' · '))}</div>`,
    `<p class="sum">${escHtml(sum)}</p>`,
  ];
  if (t.points.rows.length) {
    body.push('<h2>Constats</h2>', table(['Constat', 'Local', 'Statut', 'Entreprise', 'Échéance'], t.points.rows.map((r) => {
      const thumbs = scopedPhotos.filter((p) => p.point_id === r.id).slice(0, 3).map(img).join('');
      return [`<b>${escHtml(r.intitule)}</b>${r.description ? `<br/>${escHtml(r.description)}` : ''}${thumbs ? `<div class="thumbs">${thumbs}</div>` : ''}`,
        escHtml(r.local), escHtml(r.statut), escHtml(r.entreprise), escHtml(r.echeance)];
    })));
  }
  if (t.mesures.rows.length) {
    body.push('<h2>Mesures</h2>', table(['Grandeur', 'Valeur', 'Équipement', 'Contrôle'], t.mesures.rows.map((r) => [
      escHtml(r.grandeur), escHtml(`${r.valeur !== '' ? frNumber(r.valeur) : r.texte}${r.unite ? ` ${r.unite}` : ''}`), escHtml(r.equipement),
      r.controle === 'Hors plage' ? '<span class="out">Hors plage</span>' : escHtml(r.controle),
    ])));
  }
  if (t.valeurs.rows.length) {
    body.push('<h2>Relevés</h2>', table(['Champ', 'Valeur', 'Site / local'], t.valeurs.rows.map((r) => [
      escHtml(r.champ), escHtml(`${frNumber(r.valeur)}${r.unite ? ` ${r.unite}` : ''}`), escHtml([r.site, r.local].filter(Boolean).join(' · ')),
    ])));
  }
  if (t.actions.rows.length) {
    body.push('<h2>Actions</h2>', table(['Action', 'Responsable', 'Échéance', 'Statut'], t.actions.rows.map((r) => [
      escHtml(r.intitule), escHtml(r.responsable), escHtml(r.echeance), escHtml(r.statut),
    ])));
  }
  const loose = scopedPhotos.filter((p) => !p.point_id && photoData.get(p.id));
  if (loose.length) {
    body.push('<h2>Photos</h2><div class="photos">', ...loose.map((p) => `<figure>${img(p)}<figcaption>${escHtml(t.photoNames.get(p.id) || '')}</figcaption></figure>`), '</div>');
  }
  if (!t.points.rows.length && !t.mesures.rows.length && !t.valeurs.rows.length && !loose.length) body.push('<p>Aucun constat, mesure ni relevé pour cette visite.</p>');
  return `<!doctype html><html><head><meta charset="utf-8"/><style>${STYLE}</style></head><body>${body.join('')}</body></html>`;
}

/** Données d'un modèle Word restreintes à une visite (constats, mesures, fiches). */
export function scopeTemplateSource(source, visitId) {
  if (!visitId) return source;
  return {
    ...source,
    visits: (source.visits || []).filter((v) => v.id === visitId),
    points: (source.points || []).filter((p) => p.visit_origin_id === visitId),
    measures: (source.measures || []).filter((m) => m.visit_id === visitId),
    entries: (source.entries || []).filter((e) => e.visit_id === visitId),
  };
}
