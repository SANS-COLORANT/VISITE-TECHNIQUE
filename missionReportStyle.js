/**
 * Style E&S des rapports Mission (Word et PDF). Module pur, testable sous Node.
 *
 * Règles de la maison :
 *   - Tahoma, titres ardoise (5A6770), un filet orange fin (F07E31) sous le titre ;
 *   - tableaux : en-tête ardoise texte blanc, bordures D9D9D9, Tahoma 9,5 ;
 *   - « Synthèse », jamais « En bref » ; pas de ligne « Sources » ; « Coordonnées »
 *     et non « GPS (WGS84) » ; nombres en chiffres ;
 *   - pas de bandeau orange de chiffres clés, pas de barres latérales, pas de
 *     petites notes grises ;
 *   - jamais d'information manquante dans le rapport : les vides sont retirés et
 *     reportés à part (voir `nettoyerRapport`).
 */

export const ES = Object.freeze({
  police: 'Tahoma',
  ardoise: '5A6770',
  orange: 'F07E31',
  texte: '1F2328',
  bordure: 'D9D9D9',
  fondEntete: '5A6770',
  tailleTexte: 20, // demi-points : 10 pt
  tailleTableau: 19, // 9,5 pt
  tailleTitre: 36, // 18 pt
  tailleH1: 26, // 13 pt
  tailleH2: 22, // 11 pt
});

const VIDES = new Set(['', '—', '–', '-', '/', '?', 'à compléter', 'a completer', 'non renseigné', 'non renseigne', 'n/a', 'na', 'nc', 'n.c.', 'inconnu', 'à préciser', 'a preciser', 'à vérifier', 'a verifier', 'null', 'undefined']);

/** Vrai si la valeur ne dit rien (vide, tiret, « À compléter »…). */
export function estVide(value) {
  if (value === null || value === undefined) return true;
  if (typeof value === 'number') return !Number.isFinite(value);
  return VIDES.has(String(value).trim().toLowerCase());
}

const NOMBRES = { deux: 2, trois: 3, quatre: 4, cinq: 5, six: 6, sept: 7, huit: 8, dix: 10, onze: 11, douze: 12, treize: 13, quatorze: 14, quinze: 15, seize: 16, vingt: 20, trente: 30, quarante: 40, cinquante: 50, soixante: 60 };
const RE_NOMBRES = new RegExp(`(^|[\\s(«'’])(${Object.keys(NOMBRES).join('|')})(?=\\s+[a-zàâçéèêëîïôûùüÿœ0-9])`, 'giu');

/**
 * Remet un texte aux règles de la maison. « un/une » restent (ce sont aussi
 * des articles), « neuf » aussi (adjectif) ; « deux » à « soixante » passent
 * en chiffres devant un mot.
 */
export function texteES(value) {
  let text = String(value ?? '');
  text = text.replace(/\bEn bref\b/g, 'Synthèse').replace(/\ben bref\b/g, 'synthèse');
  text = text.replace(/GPS\s*\(\s*WGS\s*84\s*\)/gi, 'Coordonnées').replace(/\bWGS\s*84\b/gi, '').replace(/\(\s*\)/g, '');
  text = text.split('\n').filter((line) => !/^\s*sources?\s*[:：]/i.test(line)).join('\n');
  text = text.replace(RE_NOMBRES, (m, before, word) => before + NOMBRES[word.toLowerCase()]);
  return text.replace(/[ \t]{2,}/g, ' ').trim();
}

/** Bloc { type:'manquants', items:[…] } : jamais rendu, reporté à part. */
export function blocManquants(items, section = null) {
  const list = (items || []).map((i) => String(i || '').trim()).filter(Boolean);
  return list.length ? { type: 'manquants', section, items: list } : null;
}

/**
 * Nettoie les blocs d'une section.
 *   - tableau à 2 colonnes (libellé / valeur) : la ligne vide part, son libellé
 *     va dans les manquants ;
 *   - autre tableau : une ligne entièrement vide part, une case vide reste vide
 *     (sans tiret) et sa colonne est reportée ; une colonne vide sur toutes
 *     les lignes est retirée ;
 *   - paragraphe vide : retiré ; texte remis aux règles ;
 *   - bloc « manquants » : retiré et reporté.
 */
export function nettoyerBlocs(blocks, { section = null } = {}) {
  const out = [];
  const manquants = [];
  for (const block of blocks || []) {
    if (!block) continue;
    if (block.type === 'manquants') {
      for (const item of block.items || []) manquants.push({ section: block.section || section, item: String(item) });
      continue;
    }
    if (block.type === 'table') {
      let headers = (block.headers || []).map((h) => texteES(h));
      let rows = (block.rows || []).map((row) => (row || []).map((v) => (estVide(v) ? '' : texteES(v))));
      if (headers.length === 2) {
        const kept = [];
        for (const row of rows) {
          if (row[1] === '') { if (row[0]) manquants.push({ section, item: row[0] }); } else kept.push(row);
        }
        rows = kept;
      } else {
        rows = rows.filter((row) => row.some((v) => v !== ''));
        for (const row of rows) {
          const vides = headers.filter((h, col) => col > 0 && h && (row[col] ?? '') === '');
          if (vides.length) manquants.push({ section, item: (row[0] || headers[0] || 'Ligne') + ' : ' + vides.join(', ') });
        }
        if (rows.length) {
          const keep = headers.map((_, col) => rows.some((row) => (row[col] ?? '') !== ''));
          if (keep.some((k) => !k) && keep.some(Boolean)) {
            headers = headers.filter((_, col) => keep[col]);
            rows = rows.map((row) => row.filter((_, col) => keep[col]));
          }
        }
      }
      if (rows.length) out.push({ ...block, headers, rows });
      continue;
    }
    if (block.type === 'photos') {
      if ((block.refs || []).length) out.push({ type: 'photos', refs: [...block.refs] });
      continue;
    }
    const text = texteES(block.text || '');
    if (text) out.push({ ...block, type: block.type === 'heading' ? 'heading' : 'paragraph', text });
  }
  return { blocks: out, manquants };
}

/**
 * Rapport prêt à rendre : sections visibles nettoyées (une section sans
 * contenu disparaît), titres remis aux règles, manquants regroupés.
 * `lireBlocs(section)` rend la liste brute des blocs d'une section.
 */
export function nettoyerRapport(report, lireBlocs) {
  const sections = [];
  const manquants = [];
  for (const section of (report?.sections || []).filter((s) => !Number(s.hidden))) {
    const title = texteES(section.title || 'Section');
    const { blocks, manquants: vides } = nettoyerBlocs(lireBlocs(section), { section: title });
    manquants.push(...vides);
    if (blocks.length) sections.push({ ...section, title, blocks });
  }
  return { sections, manquants };
}

// ---------------------------------------------------------------- Word (XML)

export function xmlEsc(value = '') {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function runs(text, rPr = '') {
  const lines = String(text ?? '').split('\n');
  return lines.map((line, i) => '<w:r>' + (rPr ? '<w:rPr>' + rPr + '</w:rPr>' : '') + (i ? '<w:br/>' : '') + '<w:t xml:space="preserve">' + xmlEsc(line) + '</w:t></w:r>').join('');
}

/** Paragraphe Word au style donné (Normal, Titre, Titre1, Titre2, Tableau, Legende). */
export function wPara(text, { style = null, bold = false, color = null, pageBreak = false, align = null, keepNext = false } = {}) {
  const pPr = (style ? '<w:pStyle w:val="' + style + '"/>' : '') + (keepNext ? '<w:keepNext/>' : '') + (pageBreak ? '<w:pageBreakBefore/>' : '') + (align ? '<w:jc w:val="' + align + '"/>' : '');
  const rPr = (bold ? '<w:b/>' : '') + (color ? '<w:color w:val="' + color + '"/>' : '');
  return '<w:p>' + (pPr ? '<w:pPr>' + pPr + '</w:pPr>' : '') + runs(text, rPr) + '</w:p>';
}

export const wTitre = (text) => wPara(text, { style: 'Titre' });
export const wTitre1 = (text, opts = {}) => wPara(text, { style: 'Titre1', keepNext: true, ...opts });
export const wTitre2 = (text) => wPara(text, { style: 'Titre2', keepNext: true });

function wCell(text, { header = false, width = null } = {}) {
  const tcPr = (width ? '<w:tcW w:w="' + width + '" w:type="dxa"/>' : '') + (header ? '<w:shd w:val="clear" w:color="auto" w:fill="' + ES.fondEntete + '"/>' : '');
  return '<w:tc>' + (tcPr ? '<w:tcPr>' + tcPr + '</w:tcPr>' : '') + wPara(text, { style: 'Tableau', bold: header, color: header ? 'FFFFFF' : null }) + '</w:tc>';
}

/** Tableau E&S : en-tête ardoise texte blanc, bordures D9D9D9, Tahoma 9,5. */
export function wTable(headers = [], rows = [], { largeur = 10206 } = {}) {
  const n = Math.max(headers.length, ...rows.map((r) => r.length), 1);
  const col = Math.floor(largeur / n);
  const b = (side) => '<w:' + side + ' w:val="single" w:sz="4" w:space="0" w:color="' + ES.bordure + '"/>';
  const borders = '<w:tblBorders>' + ['top', 'left', 'bottom', 'right', 'insideH', 'insideV'].map(b).join('') + '</w:tblBorders>';
  const grid = '<w:tblGrid>' + Array.from({ length: n }, () => '<w:gridCol w:w="' + col + '"/>').join('') + '</w:tblGrid>';
  const head = headers.length ? '<w:tr><w:trPr><w:tblHeader/><w:cantSplit/></w:trPr>' + headers.map((h) => wCell(h, { header: true, width: col })).join('') + '</w:tr>' : '';
  const body = rows.map((row) => '<w:tr><w:trPr><w:cantSplit/></w:trPr>' + Array.from({ length: n }, (_, i) => wCell(row[i] ?? '', { width: col })).join('') + '</w:tr>').join('');
  const cellMar = '<w:tblCellMar><w:top w:w="40" w:type="dxa"/><w:left w:w="80" w:type="dxa"/><w:bottom w:w="40" w:type="dxa"/><w:right w:w="80" w:type="dxa"/></w:tblCellMar>';
  return '<w:tbl><w:tblPr><w:tblW w:w="' + largeur + '" w:type="dxa"/>' + borders + '<w:tblLayout w:type="fixed"/>' + cellMar + '</w:tblPr>' + grid + head + body + '</w:tbl>' + wPara('', { style: 'Espace' });
}

/** Image en ligne (relation rId déjà déclarée). cx, cy en EMU. */
export function wImage({ rId, id, name = 'Photo', cx, cy }) {
  return '<w:p><w:pPr><w:pStyle w:val="Image"/><w:keepNext/></w:pPr><w:r><w:drawing>' +
    '<wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="' + cx + '" cy="' + cy + '"/><wp:docPr id="' + id + '" name="' + xmlEsc(name) + '"/>' +
    '<wp:cNvGraphicFramePr><a:graphicFrameLocks xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" noChangeAspect="1"/></wp:cNvGraphicFramePr>' +
    '<a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture">' +
    '<pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:nvPicPr><pic:cNvPr id="' + id + '" name="' + xmlEsc(name) + '"/><pic:cNvPicPr/></pic:nvPicPr>' +
    '<pic:blipFill><a:blip r:embed="' + rId + '"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill>' +
    '<pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="' + cx + '" cy="' + cy + '"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic>' +
    '</a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>';
}

/** Taille d'affichage d'une photo (EMU) : largeur max, hauteur max, proportions gardées. */
export function tailleImage(width, height, { maxCm = 15.5, maxHautCm = 10 } = {}) {
  const EMU = 360000;
  const w = Number(width) || 4;
  const h = Number(height) || 3;
  let cx = maxCm * EMU;
  let cy = cx * (h / w);
  if (cy > maxHautCm * EMU) { cy = maxHautCm * EMU; cx = cy * (w / h); }
  return { cx: Math.round(cx), cy: Math.round(cy) };
}

export function stylesXmlES() {
  const font = '<w:rFonts w:ascii="' + ES.police + '" w:hAnsi="' + ES.police + '" w:eastAsia="' + ES.police + '" w:cs="' + ES.police + '"/>';
  const sz = (v) => '<w:sz w:val="' + v + '"/><w:szCs w:val="' + v + '"/>';
  const style = (id, name, pPr, rPr) => '<w:style w:type="paragraph" w:customStyle="1" w:styleId="' + id + '"><w:name w:val="' + xmlEsc(name) + '"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/>' +
    (pPr ? '<w:pPr>' + pPr + '</w:pPr>' : '') + (rPr ? '<w:rPr>' + rPr + '</w:rPr>' : '') + '</w:style>';
  return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">' +
    '<w:docDefaults><w:rPrDefault><w:rPr>' + font + sz(ES.tailleTexte) + '<w:color w:val="' + ES.texte + '"/><w:lang w:val="fr-FR"/></w:rPr></w:rPrDefault>' +
    '<w:pPrDefault><w:pPr><w:spacing w:after="100" w:line="264" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>' +
    '<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style>' +
    style('Titre', 'Titre E&S', '<w:pBdr><w:bottom w:val="single" w:sz="6" w:space="4" w:color="' + ES.orange + '"/></w:pBdr><w:spacing w:after="240"/>', '<w:b/>' + sz(ES.tailleTitre) + '<w:color w:val="' + ES.ardoise + '"/>') +
    style('SousTitre', 'Sous-titre E&S', '<w:spacing w:after="240"/>', sz(ES.tailleTexte) + '<w:color w:val="' + ES.ardoise + '"/>') +
    style('Titre1', 'Titre 1 E&S', '<w:keepNext/><w:spacing w:before="280" w:after="120"/><w:outlineLvl w:val="0"/>', '<w:b/>' + sz(ES.tailleH1) + '<w:color w:val="' + ES.ardoise + '"/>') +
    style('Titre2', 'Titre 2 E&S', '<w:keepNext/><w:spacing w:before="180" w:after="80"/><w:outlineLvl w:val="1"/>', '<w:b/>' + sz(ES.tailleH2) + '<w:color w:val="' + ES.ardoise + '"/>') +
    style('Tableau', 'Texte tableau E&S', '<w:spacing w:before="0" w:after="0" w:line="240" w:lineRule="auto"/>', sz(ES.tailleTableau)) +
    style('Image', 'Image E&S', '<w:jc w:val="center"/><w:spacing w:before="120" w:after="40"/>', '') +
    style('Legende', 'Légende E&S', '<w:jc w:val="center"/><w:spacing w:after="200"/>', sz(ES.tailleTableau)) +
    style('Espace', 'Espace E&S', '<w:spacing w:before="0" w:after="60"/>', sz(8)) +
    '</w:styles>';
}

export const NS_DOCUMENT = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"';

export function contentTypesES() {
  return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="jpeg" ContentType="image/jpeg"/><Default Extension="png" ContentType="image/png"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/><Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/></Types>';
}

export function documentRelsES(images = []) {
  return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rIdStyles" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>' +
    images.map((img) => '<Relationship Id="' + img.rId + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/' + img.file + '"/>').join('') +
    '</Relationships>';
}

/**
 * Corps Word complet. `photos` : [{ rId, file, cx, cy, legende }] déjà préparées.
 * `titre`, `sousTitre` : en-tête du rapport.
 */
export function documentXmlES({ titre, sousTitre = '', sections = [], photos = [] }) {
  const body = [wTitre(texteES(titre || 'Rapport Mission'))];
  if (sousTitre) body.push(wPara(texteES(sousTitre), { style: 'SousTitre' }));
  // Une photo citée par un bloc « photos » (refs) est placée dans sa section ;
  // les autres restent dans « Photographies » en fin de rapport.
  const parRef = new Map(photos.map((photo, i) => [photo.ref, { photo, id: i + 1 }]).filter(([ref]) => ref));
  const placees = new Set();
  const image = ({ photo, id }) => {
    body.push(wImage({ rId: photo.rId, id, name: photo.legende || 'Photo ' + id, cx: photo.cx, cy: photo.cy }));
    body.push(wPara(texteES(photo.legende || 'Photo ' + id), { style: 'Legende' }));
  };
  for (const section of sections) {
    body.push(wTitre1(section.title));
    for (const block of section.blocks || []) {
      if (block.type === 'table') body.push(wTable(block.headers || [], block.rows || []));
      else if (block.type === 'heading') body.push(wTitre2(block.text));
      else if (block.type === 'photos') {
        for (const ref of block.refs || []) {
          const p = parRef.get(ref);
          if (!p || placees.has(p.id)) continue;
          placees.add(p.id);
          image(p);
        }
      } else body.push(wPara(block.text));
    }
  }
  const reste = photos.map((photo, i) => ({ photo, id: i + 1 })).filter((p) => !placees.has(p.id));
  if (reste.length) {
    body.push(wTitre1('Photographies', { pageBreak: true }));
    reste.forEach(image);
  }
  body.push('<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="850" w:bottom="1134" w:left="850" w:header="567" w:footer="567" w:gutter="0"/></w:sectPr>');
  return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document ' + NS_DOCUMENT + '><w:body>' + body.join('') + '</w:body></w:document>';
}

// ---------------------------------------------------------------- PDF (HTML)

export function htmlEsc(value = '') {
  return String(value ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

export const CSS_ES = '@page{size:A4;margin:20mm 15mm 20mm 15mm}' +
  'body{font-family:Tahoma,Verdana,sans-serif;color:#' + ES.texte + ';font-size:10pt;line-height:1.4}' +
  'h1{font-size:18pt;color:#' + ES.ardoise + ';margin:0 0 3mm;padding-bottom:2mm;border-bottom:0.6pt solid #' + ES.orange + '}' +
  '.sous{color:#' + ES.ardoise + ';margin:0 0 7mm}' +
  'h2{font-size:13pt;color:#' + ES.ardoise + ';margin:7mm 0 2.5mm;page-break-after:avoid}' +
  'h3{font-size:11pt;color:#' + ES.ardoise + ';margin:4mm 0 2mm;page-break-after:avoid}' +
  'p{margin:0 0 2mm}' +
  'table{width:100%;border-collapse:collapse;margin:2mm 0 5mm;font-size:9.5pt;page-break-inside:auto}' +
  'th,td{border:0.5pt solid #' + ES.bordure + ';padding:1.2mm 1.8mm;vertical-align:top;text-align:left}' +
  'th{background:#' + ES.fondEntete + ';color:#fff;font-weight:700}thead{display:table-header-group}tr{page-break-inside:avoid}' +
  '.saut{page-break-before:always}.photos{display:grid;grid-template-columns:1fr 1fr;gap:5mm}' +
  '.photos figure{margin:0;page-break-inside:avoid}.photos img{width:100%;max-height:95mm;object-fit:contain}' +
  '.photos figcaption{text-align:center;font-size:9.5pt;margin-top:1.5mm}';

/** HTML E&S pour le PDF. `photos` : [{ dataUri, legende }]. */
export function htmlES({ titre, sousTitre = '', sections = [], photos = [] }) {
  const parRef = new Map(photos.filter((p) => p.ref).map((p) => [p.ref, p]));
  const placees = new Set();
  const figure = (p) => '<figure><img src="' + p.dataUri + '"/><figcaption>' + htmlEsc(texteES(p.legende || 'Photo')).split(String.fromCharCode(10)).join('<br/>') + '</figcaption></figure>';
  const body = sections.map((section) => '<section><h2>' + htmlEsc(section.title) + '</h2>' + (section.blocks || []).map((block) => {
    if (block.type === 'photos') {
      const liste = (block.refs || []).map((ref) => parRef.get(ref)).filter((p) => p && !placees.has(p));
      liste.forEach((p) => placees.add(p));
      return liste.length ? '<div class="photos">' + liste.map(figure).join('') + '</div>' : '';
    }
    if (block.type === 'table') {
      const head = '<thead><tr>' + (block.headers || []).map((v) => '<th>' + htmlEsc(v) + '</th>').join('') + '</tr></thead>';
      const rows = '<tbody>' + (block.rows || []).map((row) => '<tr>' + row.map((v) => '<td>' + htmlEsc(v) + '</td>').join('') + '</tr>').join('') + '</tbody>';
      return '<table>' + head + rows + '</table>';
    }
    if (block.type === 'heading') return '<h3>' + htmlEsc(block.text) + '</h3>';
    return '<p>' + htmlEsc(block.text).replace(/\n/g, '<br/>') + '</p>';
  }).join('') + '</section>').join('');
  const reste = photos.filter((p) => !placees.has(p));
  const gallery = reste.length
    ? '<section class="saut"><h2>Photographies</h2><div class="photos">' + reste.map(figure).join('') + '</div></section>'
    : '';
  return '<!doctype html><html lang="fr"><head><meta charset="utf-8"/><style>' + CSS_ES + '</style></head><body>' +
    '<h1>' + htmlEsc(texteES(titre || 'Rapport Mission')) + '</h1>' + (sousTitre ? '<div class="sous">' + htmlEsc(texteES(sousTitre)) + '</div>' : '') +
    body + gallery + '</body></html>';
}

const ROLES_RAPPORT = { vue_chaufferie: 'Vue de la chaufferie', plan: 'Plan' };
const ORDRE_ROLE = { vue_chaufferie: 0, plan: 1 };

/** Légende d'une photo : rôle fixe ou libellé, puis contexte (site · local · équipement). */
export function legendePhoto(photo, index = 0) {
  const ctx = [photo?.site_name, photo?.location_label, [photo?.equipment_type, photo?.equipment_brand].filter(Boolean).join(' ')].filter(Boolean).join(' · ');
  const role = ROLES_RAPPORT[photo?.phase_role] || null;
  const label = role || String(photo?.label || '').trim();
  return [label || 'Photo ' + (index + 1), ctx && ctx !== label ? ctx : null].filter(Boolean).join(' · ');
}

/**
 * Ordre des photos du rapport : d'abord, site par site, la vue de la
 * chaufferie puis le plan (rôles fixes) ; ensuite les autres, dans l'ordre
 * de prise de vue.
 */
export function ordrePhotosRapport(photos = []) {
  const list = (photos || []).map((p, i) => ({ p, i }));
  const fixes = list.filter(({ p }) => p && p.phase_role in ORDRE_ROLE)
    .sort((a, b) => String(a.p.site_name || '').localeCompare(String(b.p.site_name || ''), 'fr', { numeric: true }) || ORDRE_ROLE[a.p.phase_role] - ORDRE_ROLE[b.p.phase_role] || a.i - b.i);
  const autres = list.filter(({ p }) => p && !(p.phase_role in ORDRE_ROLE));
  return [...fixes, ...autres].map(({ p }) => p);
}

// ------------------------------------------------------- contrôle données ↔ rapport

const normCtrl = (v) => String(v ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim().toLowerCase();
const INTERDITS = [
  { re: /(^|\s)[—–](\s|$)/, label: 'tiret à la place d’une valeur' },
  { re: /a completer|non renseigne|a preciser/, label: 'information manquante écrite dans le rapport' },
  { re: /\ben bref\b/, label: '« En bref » au lieu de « Synthèse »' },
  { re: /^\s*sources?\s*:/m, label: 'ligne « Sources »' },
  { re: /wgs\s*84/, label: '« GPS (WGS84) » au lieu de « Coordonnées »' },
];

/**
 * Contrôle du rapport exporté contre les données de la Mission, comme le
 * contrôle Excel ↔ Word du bureau.
 *   rendu : sections nettoyées telles qu'exportées ({ title, blocks }) ;
 *   auto  : sections recalculées depuis les données (mêmes formes).
 * Chaque case non vide des tableaux de données doit se retrouver dans le
 * rendu (même section si elle existe, sinon n'importe où). Retourne
 * { controles, ecarts:[{ section, valeur, ligne }], interdits:[{ section, motif, extrait }] }.
 */
export function controlerRapport({ rendu = [], auto = [] } = {}) {
  const texteSection = new Map();
  let tout = '';
  for (const section of rendu || []) {
    const parts = [];
    for (const b of section.blocks || []) {
      if (b.type === 'table') parts.push(...(b.headers || []), ...(b.rows || []).flat());
      else parts.push(b.text || '');
    }
    const t = ' ' + parts.map(normCtrl).join(' | ') + ' ';
    texteSection.set(normCtrl(section.title), t);
    tout += t;
  }
  const ecarts = [];
  let controles = 0;
  for (const section of auto || []) {
    const cible = texteSection.get(normCtrl(section.title)) ?? tout;
    for (const b of section.blocks || []) {
      if (b.type !== 'table') continue;
      for (const row of b.rows || []) {
        row.forEach((cell, col) => {
          const v = normCtrl(cell);
          if (!v || estVide(cell)) return;
          controles += 1;
          if (!cible.includes(v)) ecarts.push({ section: section.title, valeur: String(cell), ligne: col ? String(row[0] ?? '') : '' });
        });
      }
    }
  }
  const interdits = [];
  for (const section of rendu || []) {
    const brut = (section.blocks || []).map((b) => (b.type === 'table' ? [...(b.headers || []), ...(b.rows || []).flat()].join(' | ') : b.text || '')).join('\n');
    const n = normCtrl(brut);
    for (const rule of INTERDITS) {
      const m = (rule.label.includes('tiret') ? brut : n).match(rule.re);
      if (m) interdits.push({ section: section.title, motif: rule.label, extrait: String(m[0]).trim() });
    }
  }
  return { controles, ecarts, interdits };
}
