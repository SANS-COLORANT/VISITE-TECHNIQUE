/**
 * Rapport « mis en forme » METRA — gabarit HTML générique.
 *
 * Module pur (aucune dépendance React Native) : il reçoit les données déjà
 * chargées par chargerDonneesVisiteRapport() et produit le HTML de trois
 * documents imprimés séparément :
 *   - la couverture (A4 portrait, pleine page) ;
 *   - le corps (A4 portrait : sommaire, synthèse, rubriques, réserves, photos) ;
 *   - les annexes en paysage (listing matériel), si nécessaire.
 *
 * Le gabarit ne dépend d'aucune trame : il parcourt sections → groupes →
 * lignes. ICPE, VMC, Pré-allumage et toute nouvelle trame passent donc par
 * le même rendu. Aucun texte technique n'est généré : seules les données de
 * la visite sont reprises, avec des corrections purement typographiques
 * (casse des titres en capitales).
 *
 * Repérage des pages : chaque titre recensé au sommaire porte un lien
 * invisible https://metra.local/m/<clé>. Après une première impression, le
 * finisseur PDF lit ces liens pour connaître la page réelle de chaque titre,
 * puis on réimprime avec les bons numéros (voir premiumPdf.js).
 */

import { esc, escMultiligne, typo, dateLongue, dateCourte, normaliserAvis, valeurAffichee } from './premiumTexte.js';
import { icone, iconePour, styleposte } from './premiumIcones.js';
import * as G from './premiumGraphiques.js';

export { esc, typo, dateLongue, dateCourte, normaliserAvis };

export const MARKER_PREFIX = 'https://metra.local/m/';
export const TOC_LINK_PREFIX = 'https://metra.local/t/';


// Coordonnées reprises des comptes rendus Énergie & Service. Une agence sans
// coordonnées connues n'affiche que la ligne des villes et la mention légale.
export const AGENCES = Object.freeze({
  VERSAILLES: { ville: 'Versailles', contact: 'Tél. 01 39 55 17 20 · 143 rue Yves Le Coz · 78000 Versailles · contact.versailles@energieetservice.fr' },
  LYON: { ville: 'Lyon', contact: 'Tél. 04 81 09 27 27 · 3 place Pierre Renaudel · 69486 Lyon · contact.lyon@energieetservice.fr' },
});
const VILLES = ['VERSAILLES', 'NANTES', 'TOURS', 'RENNES', 'LYON', 'BORDEAUX', 'CHERBOURG', 'NÎMES'];
const MENTION_LEGALE = 'SAS au capital de 292 500 € · Siège social : 143 rue Yves le Coz, 78000 Versailles · RCS Versailles B 338 335 201 · NAF 7112B';

const SIGLES = ['CTA', 'ECS', 'EFS', 'EF', 'EC', 'EU', 'VMC', 'ICPE', 'GTB', 'GTC', 'RCU', 'SST', 'BAES', 'CVC', 'TNC', 'PAC', 'CPE', 'P1', 'P2', 'P3', 'GF', 'DF', 'V2V', 'V3V', 'EP', 'TGBT', 'DAS', 'SSI', 'ERP', 'IGH'];

const AVIS = Object.freeze({
  'S': { classe: 's', libelle: 'Satisfaisant' },
  'N.S': { classe: 'ns', libelle: 'Non satisfaisant' },
  'S.O': { classe: 'so', libelle: 'Sans objet' },
  'N.R': { classe: 'nr', libelle: 'Non relevé' },
  'N.V': { classe: 'nv', libelle: 'Non visible' },
});
const ORDRE_AVIS = ['S', 'N.S', 'S.O', 'N.R', 'N.V'];

/* ------------------------------------------------------------------ outils */

/** Titre saisi en capitales → casse de phrase, en gardant les sigles métier. */
export function casseTitre(v = '') {
  const s = String(v || '').trim();
  if (!s || s !== s.toUpperCase() || !/[A-ZÀ-Ý]/.test(s)) return s;
  const bas = s.toLocaleLowerCase('fr-FR');
  let out = bas.charAt(0).toLocaleUpperCase('fr-FR') + bas.slice(1);
  for (const sigle of SIGLES) {
    out = out.replace(new RegExp(`(^|[^a-zà-ÿ0-9])(${sigle.toLowerCase()})(?=$|[^a-zà-ÿ0-9])`, 'gi'), (_, a) => `${a}${sigle}`);
  }
  return out;
}

function commentaireVide(c) {
  const s = String(c || '').trim();
  if (!s || /^[\/\-–—.]+$/.test(s)) return true;
  // Formulation générique « <intitulé> : sans objet pour cette installation. »
  return /^([^:]{0,90}:\s*)?sans objet(\s+pour (cette|l['’]) ?installation)?\s*\.?$/i.test(s);
}

function ligneRenseignee(r) {
  const avis = normaliserAvis(r.avis);
  return Boolean((avis && avis !== 'S.O') || !commentaireVide(r.comment));
}

/**
 * Règle de masquage : une rubrique dont toutes les lignes sont N.V ou S.O
 * (ou vides), sans commentaire informatif, n'apporte rien au lecteur.
 * Une seule ligne avec un autre avis ou un vrai commentaire suffit à la garder.
 */
export function rubriqueSansInteret(group) {
  const rows = group?.rows || [];
  if (!rows.length) return true;
  return rows.every((r) => {
    const a = normaliserAvis(r.avis);
    if (a && a !== 'N.V' && a !== 'S.O') return false;
    return commentaireVide(r.comment);
  });
}

function pastilleAvis(code) {
  const def = AVIS[code];
  if (!def) return code ? `<span class="av">${esc(code)}</span>` : '';
  return `<span class="av ${def.classe}">${esc(code)}</span>`;
}

function marqueur(cle, contenu) {
  return `<a class="mk" href="${MARKER_PREFIX}${encodeURIComponent(cle)}">${contenu}</a>`;
}

/* ------------------------------------------------- préparation des données */

// Read-only projection of the common report editor settings.
export function appliquerMiseEnPagePremium(datas, layout = {}) {
  return (datas || []).map(data => ({ ...data, sections: (data.sections || [])
    .map((section, index) => {
      const ov = layout.sections?.[`${data.visite.id}||${section.panelId}`] || {};
      if (ov.visible === false) return null;
      const ordre = Number.isFinite(Number(ov.ordre)) ? Number(ov.ordre) : index;
      return { section: { ...section, title: ov.title ?? section.title,
        titleSize: ov.titleSize || 'normal', breakBefore: ov.breakBefore ?? section.breakBefore }, ordre };
    }).filter(Boolean).sort((a,b) => a.ordre - b.ordre).map(x => x.section) }));
}

/**
 * Transforme les données METRA en plan de rapport : rubriques conservées,
 * rubriques masquées, comptages. Aucun texte n'est réécrit hormis la casse
 * des titres en capitales.
 */
export function planifierVisite(data, config = {}, index = 0) {
  const masquer = config.afficherLignesVides !== true && config.masquerRubriquesNonVisitees !== false;
  const lignesVides = config.afficherLignesVides === true;
  const sections = [];
  const masquees = [];
  const comptes = Object.fromEntries(ORDRE_AVIS.map((a) => [a, 0]));
  const nonSatisfaisants = [];

  const parSection = [];
  for (const section of data.sections || []) {
    const titreSection = casseTitre(section.title || '');
    parSection.push({ titre: titreSection, comptes: G.compterAvis((section.groups || []).flatMap((g) => g.rows || [])) });
    const groupes = [];
    for (const group of section.groups || []) {
      const titreGroupe = casseTitre(group.title || '');
      for (const r of group.rows || []) {
        const a = normaliserAvis(r.avis);
        if (comptes[a] !== undefined) comptes[a] += 1;
        if (a === 'N.S') nonSatisfaisants.push({ rubrique: titreGroupe || titreSection, intitule: r.label, commentaire: r.comment });
      }
      const rows = (group.rows || []).filter((r) => lignesVides || ligneRenseignee(r));
      if (!rows.length) continue;
      if (masquer && rubriqueSansInteret({ rows })) {
        masquees.push({ section: titreSection, rubrique: titreGroupe });
        continue;
      }
      groupes.push({ titre: titreGroupe, rows, avecAvis: rows.some((r) => r.type === 'controle' || normaliserAvis(r.avis)) });
    }
    if (groupes.length) sections.push({ cle: `v${index}-${section.panelId || sections.length}`, panelId: section.panelId, titre: titreSection, groupes, titleSize: section.titleSize, breakBefore: section.breakBefore });
  }

  const remarques = config.remarques === false ? [] : (data.remarques || []);
  const parPoste = [];
  for (const r of remarques) {
    const poste = String(r.poste || '').trim() || 'Remarques particulières';
    const e = parPoste.find((x) => x.poste === poste);
    if (e) e.n += 1; else parPoste.push({ poste, n: 1 });
  }

  return {
    index,
    data,
    sections,
    masquees,
    comptes,
    parSection,
    nonSatisfaisants,
    remarques,
    parPoste,
    materiel: config.materiel === false ? [] : (data.materiel || []),
  };
}

function libelleInstallation(v) {
  return v?.nom_local || v?.type_local || '';
}

/* ---------------------------------------------------------------- styles */

// Charte Énergie & Service : orange #F07E31, gris #595959, pêche des
// colonnes d'intitulés, spirale du logo, police PT Sans (celle du logo).
function cssCommun(fonts = {}) {
  const face = (nom, src, poids, style = 'normal') => src
    ? `@font-face{font-family:'${nom}';src:url(${src}) format('truetype');font-weight:${poids};font-style:${style}}`
    : '';
  return `
    ${face('ES Sans', fonts.regular, 400)}${face('ES Sans', fonts.bold, 700)}${face('ES Sans', fonts.italic, 400, 'italic')}
    ${face('ES Narrow', fonts.narrow, 400)}${face('ES Narrow', fonts.narrowBold, 700)}
    :root{--orange:#F07E31;--orange-fonce:#D8661B;--orange-clair:#FDEBDD;--peche:#FBE3D1;--peche-clair:#FEF5EE;
      --gris:#595959;--gris-fonce:#3F3F3F;--texte:#333333;--texte2:#6B6B6B;--texte3:#9A9A9A;--filet:#E2DDD8;--fond:#F7F5F3;
      --s:#2E8540;--s-bg:#E4F2E6;--ns:#C0392B;--ns-bg:#FBE4E1;--neutre:#6F6F6F;--neutre-bg:#ECECEC}
    *{box-sizing:border-box}
    html,body{margin:0;padding:0}
    body{font-family:'ES Sans','PT Sans',Roboto,Arial,sans-serif;color:var(--texte);font-size:9.8pt;line-height:1.36;
      -webkit-print-color-adjust:exact;print-color-adjust:exact;hyphens:auto;-webkit-hyphens:auto}
    a.mk{color:inherit;text-decoration:none}
    p,li{orphans:3;widows:3}
    .av{display:inline-block;font-weight:700;font-size:9pt;letter-spacing:.02em;color:var(--neutre)}
    .av.s{color:var(--s)}
    .av.ns{color:#fff;background:var(--ns);border-radius:.8mm;padding:.2mm 1.4mm}
  `;
}

function cssCorps(orientation) {
  const paysage = orientation === 'landscape';
  return `${G.cssGraphiques()}
    @page{size:A4 ${paysage ? 'landscape' : 'portrait'};margin:${paysage ? '22mm 14mm 20mm 14mm' : '25mm 17mm 23mm 17mm'}}
    h1,h2,h3,h4{margin:0}
    p{margin:0 0 2.4mm}
    .page{break-before:page}
    .page:first-child{break-before:auto}

    /* Bandeau de section E&S */
    .sec{display:flex;align-items:stretch;margin:0 0 4.5mm;border-radius:1.4mm;overflow:hidden;background:var(--orange);color:#fff;
      font-size:12.6pt;font-weight:700;letter-spacing:.07em;text-transform:uppercase;line-height:1.2;break-after:avoid}
    .sec .num{display:flex;align-items:center;justify-content:center;min-width:11mm;background:var(--orange-fonce);font-size:13pt;letter-spacing:0}
    .sec .tt{padding:2.3mm 4mm 2.1mm}
    .sec.simple{background:none;color:var(--gris-fonce);letter-spacing:.02em;text-transform:none;font-size:19pt;border-radius:0;overflow:visible;
      padding-left:5mm;position:relative;margin-bottom:6mm}
    .sec.simple:before{content:'';position:absolute;left:0;top:1mm;bottom:1mm;width:1.3mm;background:var(--orange-fonce);box-shadow:2mm 0 0 var(--orange)}
    .bloc{margin-top:8mm}
    .bloc:first-child{margin-top:0}
    .bloc.saut{break-before:page;page-break-before:always}
    .sec.title-small{font-size:10.8pt}.sec.title-large{font-size:15.5pt}
    .signatureBlock .sectionBanner{font-size:10pt;font-weight:700;color:var(--gris-fonce)}
    .signatureBlock{break-inside:avoid}
    .flux{margin-top:10mm}
    .flux:first-child{margin-top:0}
    .sous{font-size:11.2pt;font-weight:700;color:var(--gris-fonce);margin:0 0 2.4mm;padding-bottom:1mm;break-after:avoid;
      background:linear-gradient(var(--orange),var(--orange)) left bottom / 9mm .6mm no-repeat}
    .sous + p,.sous + .texte{margin-top:0}
    section > .sous:not(:first-child),.texte + .sous,table + .sous,p + .sous{margin-top:7mm}
    .grp{margin:0 0 6mm}
    .grp.court{break-inside:avoid}
    .site{display:flex;align-items:center;gap:4mm;margin:0 0 7mm;padding:3.5mm 5mm;background:var(--fond);border-left:1.6mm solid var(--orange)}
    .site .kicker{font-size:8pt;letter-spacing:.12em;text-transform:uppercase;color:var(--orange-fonce);font-weight:700}
    .site h1{font-size:19pt;line-height:1.1;margin-top:.6mm;color:var(--gris-fonce)}
    .site .lieu{color:var(--texte2);font-size:11pt}

    /* Tableaux */
    table{width:100%;border-collapse:collapse;table-layout:fixed}
    thead{display:table-header-group}
    tr{break-inside:avoid}
    th{font-size:7.8pt;font-weight:700;letter-spacing:.05em;text-transform:uppercase;color:#fff;text-align:left;background:var(--gris);
      padding:1.6mm 2.2mm 1.4mm;border:.5pt solid var(--gris)}
    td{padding:1.5mm 2.2mm;border:.5pt solid var(--filet);vertical-align:top;overflow-wrap:anywhere}
    .t-ctrl td{vertical-align:middle}
    .t-ctrl .c-lib{width:31%;background:var(--peche);color:var(--gris-fonce);font-weight:700;border-color:#F3D3BC}
    .t-ctrl .c-avis{width:18mm;text-align:center;padding-left:1mm;padding-right:1mm}
    .t-ctrl td.c-avis.vide{background:#D9D9D9}
    .t-ctrl .c-com{text-align:justify}
    .t-ctrl tr.ns td{background-color:#FFF4F2}
    .t-ctrl tr.ns .c-lib{background:#F9D5CF;box-shadow:inset 1mm 0 0 var(--ns)}
    .muet{color:var(--texte3)}

    /* Sommaire */
    .toc{margin:0 0 12mm}
    .toc-row a{color:inherit;text-decoration:none;display:flex;align-items:baseline;width:100%;padding:1.9mm 0;font-size:11.5pt}
    .toc-row .n{width:9mm;color:var(--orange);font-weight:700}
    .toc-row .t{color:var(--gris-fonce)}
    .toc-row .pts{flex:1;margin:0 2mm;border-bottom:.9pt dotted #A8A8A8;transform:translateY(-1.1mm)}
    .toc-row .p{min-width:7mm;text-align:right;color:var(--gris-fonce);font-weight:700}
    .toc-row.annexe .n{color:var(--gris)}
    .toc-site{font-size:8.4pt;letter-spacing:.12em;text-transform:uppercase;color:var(--orange-fonce);font-weight:700;margin:5mm 0 .5mm}

    .preambule{display:grid;grid-template-columns:1.25fr 1fr;gap:8mm}
    .encart{background:var(--fond);border-radius:1.6mm;padding:4mm 5mm 3mm;border-top:1.2mm solid var(--orange)}
    .encart p{text-align:justify}
    .legende{display:grid;grid-template-columns:12mm 1fr;row-gap:1.6mm;align-items:baseline;font-size:9.8pt}
    .etiquette{font-size:8pt;letter-spacing:.1em;text-transform:uppercase;color:var(--orange-fonce);font-weight:700;margin:0 0 2.6mm}

    /* Synthèse */
    .t-ident{margin:0 0 7mm}
    .t-ident th{width:19%;background:var(--peche);color:var(--gris-fonce);text-transform:none;letter-spacing:0;font-size:9.4pt;border:.5pt solid #F3D3BC}
    .t-ident td{width:31%;font-weight:700;color:var(--gris-fonce)}
    .texte p,.texte li{text-align:justify}
    .texte{font-size:10.2pt;line-height:1.45}
    .chapeau{margin-bottom:1.6mm}
    .points{margin:0 0 3mm;padding-left:6mm}
    .points li{padding:.6mm 0;break-inside:avoid}
    .points li::marker{color:var(--ns);font-weight:700}
    .points .r{color:var(--texte2)}
    .masquees{margin:0;padding-left:5mm;font-size:9.6pt;color:var(--texte2);line-height:1.5}
    .masquees li::marker{color:var(--orange)}
    .masquees b{color:var(--gris-fonce)}
    .note{text-align:justify}

    /* Réserves */
    .t-res .c-poste{width:33mm;font-weight:700;background:var(--peche);color:var(--gris-fonce);border-color:#F3D3BC;hyphens:manual;-webkit-hyphens:manual}
    .t-res .c-date{width:23mm;text-align:center;white-space:nowrap}
    .t-res .c-presta{text-align:justify}
    .t-res .c-n{width:12mm;text-align:center;font-weight:700;color:var(--orange-fonce);background:var(--peche-clair)}
    .t-res tr.grp-h td{background:var(--peche);font-weight:700;color:var(--gris-fonce);font-size:10pt;padding:1.8mm 2.4mm;border-color:#F3D3BC;break-after:avoid}
    .t-res tr.grp-h .c-date{font-size:8.4pt;color:var(--orange-fonce)}

    /* Photos */
    .galerie{display:grid;grid-template-columns:repeat(6,1fr);gap:6mm 7mm;align-items:start}
    .photo{break-inside:avoid;margin:0;border:.5pt solid var(--filet);border-radius:1.4mm;overflow:hidden;background:#fff}
    .photo .cadre{height:56mm;background:var(--fond);display:flex;align-items:center;justify-content:center;overflow:hidden}
    .photo.medium{grid-column:span 3}
    .photo.small{grid-column:span 2}
    .photo.small .cadre{height:38mm}
    .photo.large,.photo.full{grid-column:1 / -1}
    .photo.large .cadre{height:112mm}
    .photo.full .cadre{height:142mm}
    .photo img{max-width:100%;max-height:100%;width:auto;height:auto;display:block}
    .photo figcaption{padding:2mm 3mm 2.2mm;font-size:9.4pt;line-height:1.3;background:var(--peche);color:var(--gris-fonce);text-align:center}
    .photo figcaption .n{font-weight:700;color:var(--orange-fonce)}
    .photo.caption-small figcaption{font-size:7.8pt}
    .photo.caption-large figcaption{font-size:11pt}

    /* Listing matériel (paysage) */
    .t-mat{font-family:'ES Narrow','PT Sans Narrow','ES Sans',sans-serif;font-size:9pt;hyphens:manual;-webkit-hyphens:manual}
    .t-mat th{font-size:7.6pt;padding:1.5mm 1.3mm 1.3mm;text-align:center}
    .t-mat td{padding:1.2mm 1.4mm;text-align:center;vertical-align:middle;line-height:1.25}
    .t-mat td.g,.t-mat th.g{text-align:left}
    .t-mat tbody tr:nth-child(even) td{background:var(--peche-clair)}
    .t-mat .c-cat{background:var(--peche)!important;font-weight:700;color:var(--gris-fonce)}
    .t-mat .c-des{font-weight:700;color:var(--gris-fonce)}
  `;
}

function cssOptions(layout = {}) {
  if (layout.textScale === 'compact') return 'body{font-size:8.7pt}.t-ctrl,.t-res{font-size:8pt}.sous{font-size:10pt}.tuile-v{font-size:9.2pt}.t-mat{font-size:8pt}';
  if (layout.textScale === 'large') return 'body{font-size:11pt}.t-ctrl,.t-res{font-size:10.4pt}.sous{font-size:12.5pt}.tuile-v{font-size:11.5pt}.t-mat{font-size:10pt}';
  return ''; // normal: keep the original premium appearance
}

/* ------------------------------------------------------------- couverture */

const METIERS = ['Copropriétés', 'Bailleurs sociaux', 'Collectivités', 'Tertiaire'];
const FLECHE = '<svg viewBox="0 0 12 8" style="width:3.4mm;height:2.3mm"><path d="M0 4h10M7 1l3 3-3 3" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/></svg>';

export function construireHtmlCouverture({ datas, config = {}, assets = {} }) {
  const v = datas[0]?.visite || {};
  const sites = [...new Set(datas.map((d) => d.visite?.nom_site).filter(Boolean))];
  const client = v.nom_client || '';
  const locaux = [...new Set(datas.map((d) => libelleInstallation(d.visite)).filter(Boolean))];
  const lieu = datas.length === 1
    ? [v.nom_site, libelleInstallation(v)].filter(Boolean).join(' — ')
    : sites.length === 1
      ? `${sites[0]} — ${locaux.length > 1 ? `${locaux.length} installations` : (locaux[0] || `${datas.length} visites`)}`
      : `${sites.length} sites · ${datas.length} visites`;
  const adresse = datas.length === 1 ? (v.adresse || '') : '';
  const cleAgence = String(config.agence || 'VERSAILLES').toUpperCase();
  const agence = AGENCES[cleAgence] || null;
  const villeLettre = agence?.ville || (cleAgence.charAt(0) + cleAgence.slice(1).toLowerCase());
  const dates = [...new Set(datas.map((d) => d.visite?.date_visite).filter(Boolean))].sort();
  const dateVisite = dates.length === 1 ? dateLongue(dates[0]) : dates.length ? `du ${dateLongue(dates[0])} au ${dateLongue(dates[dates.length - 1])}` : '';
  const meta = [
    ['Exploitant', config.exploitant],
    ['Adresse', adresse],
  ].filter(([, val]) => String(val || '').trim());
  const titre = String(config.titreCouverture || '').trim() || 'Rapport de visite technique';
  const metiers = assets.metiers || [];
  const plans = datas.map((d, i) => planifierVisite(d, config, i));
  const somme = (f) => plans.reduce((n, p) => n + f(p), 0);
  const points = somme((p) => Object.values(p.comptes).reduce((a, b) => a + b, 0));
  const chiffres = [
    [points, points > 1 ? 'points contrôlés' : 'point contrôlé'],
    [somme((p) => p.comptes['N.S']), somme((p) => p.comptes['N.S']) > 1 ? 'non satisfaisants' : 'non satisfaisant'],
    [somme((p) => p.remarques.length), somme((p) => p.remarques.length) > 1 ? 'réserves et remarques' : 'réserve'],
    [somme((p) => G.totalEquipements(p.materiel)), 'équipements recensés'],
  ].filter(([n], i) => i === 1 ? points > 0 : n > 0);

  return `<!doctype html><html lang="fr"><head><meta charset="utf-8"><style>${cssCommun(assets.fonts)}
    @page{size:A4 portrait;margin:0}
    body{width:210mm;height:297mm;position:relative;overflow:hidden}
    .logo{position:absolute;left:16mm;top:13mm;width:70mm}
    .lettre{position:absolute;right:17mm;top:20mm;font-size:10.5pt;color:var(--texte)}
    .ref{position:absolute;left:17mm;top:42mm;font-size:10.5pt;color:var(--texte)}
    .ref u{text-decoration-color:var(--orange);text-underline-offset:.8mm}
    .visuel{position:absolute;left:0;right:0;top:52mm;height:138mm;background:var(--fond);overflow:hidden}
    .visuel img{width:100%;height:100%;object-fit:cover;display:block}
    .cartouche{position:absolute;left:17mm;top:156mm;width:132mm;background:var(--orange);color:#fff;border-radius:5mm;padding:6.5mm 8mm 6mm;
      box-shadow:0 1.2mm 4mm rgba(0,0,0,.18)}
    .cartouche .k{font-size:8.6pt;letter-spacing:.18em;text-transform:uppercase;font-weight:700;opacity:.92}
    .cartouche .c{font-size:27pt;line-height:1.05;font-weight:700;margin-top:2mm}
    .cartouche .l{font-size:14pt;line-height:1.2;margin-top:1.4mm}
    .cartouche .d{font-size:10pt;margin-top:3.2mm;padding-top:2.4mm;border-top:.6pt solid rgba(255,255,255,.55);opacity:.95}
    .metiers{position:absolute;left:0;right:0;top:247mm;display:flex;justify-content:center;gap:7mm;font-size:9.6pt;color:var(--gris-fonce);letter-spacing:.04em;text-transform:uppercase}
    .metiers span{display:flex;align-items:center;gap:1.8mm}
    .metiers img{width:5mm;height:5mm}
    .chiffres{position:absolute;left:17mm;right:17mm;top:206mm;display:flex}
    .chiffres div{flex:1;padding:0 4mm;border-left:.6pt solid var(--filet)}
    .chiffres div:first-child{padding-left:0;border-left:0}
    .chiffres b{display:block;font-size:24pt;line-height:1;color:var(--orange)}
    .chiffres .alerte b{color:#C0392B}
    .chiffres span{display:block;font-size:8.6pt;color:var(--texte2);margin-top:1.2mm}
    .meta{position:absolute;left:17mm;right:17mm;top:226mm;display:flex;gap:0;border-top:.6pt solid var(--filet);border-bottom:.6pt solid var(--filet)}
    .meta div{flex:1;padding:2.8mm 4mm 2.6mm 0}
    .meta div + div{padding-left:4mm;border-left:.6pt solid var(--filet)}
    .meta dt{font-size:7.6pt;letter-spacing:.12em;text-transform:uppercase;color:var(--orange-fonce);font-weight:700}
    .meta dd{margin:.8mm 0 0;font-size:10.8pt;font-weight:700;color:var(--gris-fonce)}
    .pied{position:absolute;left:0;right:0;bottom:0}
    .villes{display:flex;justify-content:center;font-size:7.2pt;letter-spacing:.06em;color:var(--texte2);padding-bottom:2.2mm}
    .villes span{padding:0 3.6mm;border-left:.6pt solid #BDBDBD}
    .villes span:first-child{border-left:0}
    .villes .ici{color:var(--orange);font-weight:700}
    .barre{display:flex;height:9mm;color:#fff}
    .barre .contact{flex:1;background:var(--orange);display:flex;align-items:center;justify-content:center;font-size:8.2pt;padding:0 6mm}
    .barre .web{width:52mm;background:var(--gris);display:flex;align-items:center;justify-content:center;gap:2mm;font-weight:700;font-size:10pt}
    .barre .web svg{color:var(--orange)}
    .legal{display:flex;align-items:center;justify-content:space-between;gap:4mm;padding:2mm 10mm 2.6mm;font-size:6.6pt;color:var(--texte2)}
    .legal img{height:9mm;width:auto}
  </style></head><body>
    ${assets.logo ? `<img class="logo" src="${assets.logo}" alt="Énergie &amp; Service"/>` : ''}
    ${config.dateRapport ? `<div class="lettre">${esc(villeLettre)}, le ${esc(dateLongue(config.dateRapport))}</div>` : ''}
    ${config.chrono ? `<div class="ref"><u>Nos réf.</u> : ${esc(config.chrono)}</div>` : ''}
    <div class="visuel">${assets.cover ? `<img src="${assets.cover}" alt=""/>` : ''}</div>
    <div class="cartouche">
      <div class="k">${esc(titre)}</div>
      <div class="c">${esc(client)}</div>
      ${lieu ? `<div class="l">${esc(lieu)}</div>` : ''}
      ${dateVisite ? `<div class="d">${dates.length > 1 ? 'Visites' : 'Visite'} ${dates.length > 1 ? '' : 'du '}${esc(dateVisite)}</div>` : ''}
    </div>
    ${chiffres.length ? `<div class="chiffres">${chiffres.map(([n, l], i) => `<div class="${i === 1 && n ? 'alerte' : ''}"><b>${n}</b><span>${esc(l)}</span></div>`).join('')}</div>` : ''}
    <div class="metiers">${METIERS.map((m, i) => `<span>${metiers[i] ? `<img src="${metiers[i]}" alt=""/>` : ''}${esc(m)}</span>`).join('')}</div>
    ${meta.length ? `<dl class="meta">${meta.map(([k, val]) => `<div><dt>${esc(k)}</dt><dd>${esc(val)}</dd></div>`).join('')}</dl>` : ''}
    <div class="pied">
      <div class="villes">${VILLES.map((c) => `<span class="${c === cleAgence ? 'ici' : ''}">${esc(c)}</span>`).join('')}</div>
      <div class="barre"><div class="contact">${esc(agence?.contact || '')}</div><div class="web">${FLECHE}energieetservice.fr</div></div>
      <div class="legal">${assets.labels?.[0] ? `<img src="${assets.labels[0]}" alt=""/>` : '<span></span>'}<span>${esc(MENTION_LEGALE)}</span>${assets.labels?.[1] ? `<img src="${assets.labels[1]}" alt=""/>` : '<span></span>'}</div>
    </div>
  </body></html>`;
}

/* ------------------------------------------------------------------ corps */

function tableauRubrique(g) {
  const court = g.rows.length <= 8 ? ' court' : '';
  if (!g.avecAvis) {
    return `<div class="grp${court}">${titreRubrique(g.titre)}<table class="t-info t-ctrl"><thead><tr><th class="c-lib">Intitulé</th><th>Relevé / observation</th></tr></thead><tbody>${
      g.rows.map((r) => `<tr><td class="c-lib">${esc(r.label)}</td><td class="c-com">${valeurAffichee(r.comment) ? escMultiligne(valeurAffichee(r.comment)) : '<span class="muet">—</span>'}</td></tr>`).join('')
    }</tbody></table></div>`;
  }
  return `<div class="grp${court}">${titreRubrique(g.titre)}<table class="t-ctrl"><thead><tr><th class="c-lib">Intitulé</th><th class="c-avis" style="text-align:center">Avis</th><th>Commentaire</th></tr></thead><tbody>${
    g.rows.map((r) => {
      const a = normaliserAvis(r.avis);
      const com = valeurAffichee(r.comment);
      return `<tr class="${a === 'N.S' ? 'ns' : ''}"><td class="c-lib">${esc(r.label)}</td><td class="c-avis${a ? '' : ' vide'}">${pastilleAvis(a)}</td><td class="c-com">${com ? escMultiligne(com) : '<span class="muet">—</span>'}</td></tr>`;
    }).join('')
  }</tbody></table></div>`;
}

function productionDeSection(s) {
  const rows = s.groupes.flatMap((g) => g.rows);
  const r = rows.find((x) => /production\s+(chauffage|froid|de chaleur|de froid)/i.test(x.label))
    || rows.find((x) => /^production/i.test(x.label) && !/ecs|eau chaude/i.test(x.label));
  return r ? String(r.comment || '').split(/\s:\s|\n/)[0].trim() : '';
}

/** Rubriques d'une section : graphique adapté quand les données s'y prêtent. */
function rubriquesGraphiques(s, plan) {
  const v = plan.data.visite || {};
  const production = productionDeSection(s);
  const froid = /froid|glac/i.test(`${s.titre} ${production}`);
  let schemaPlace = false;
  const html = s.groupes.map((g) => {
    if (G.convientCarteIdentite(g)) return `${titreRubrique(g.titre)}${G.carteIdentite(g)}`;
    if (G.convientCompteurs(g)) return `${titreRubrique(g.titre)}${G.compteurs(g)}`;
    if (G.convientTemperatures(g)) return `${titreRubrique(g.titre)}${G.temperatures(g)}`;
    const branches = G.reseauxDepuisGroupe(g).map((b) => ({ ...b, equipements: G.equipementsPourBranche(b, plan.materiel || []) }));
    if (branches.length) {
      schemaPlace = true;
      const schema = G.synoptique({ production, installation: libelleInstallation(v), branches, froid });
      return `${titreRubrique(g.titre ? `${g.titre} — schéma de principe` : 'Schéma de principe')}${schema}${tableauRubrique({ ...g, titre: '' })}`;
    }
    return tableauRubrique(g);
  }).join('');
  // Réseaux saisis dans la table METRA (trame ICPE : paramètres de régulation)
  if (!schemaPlace && /regulation|reseau/i.test(s.panelId || '') && (plan.data.reseaux || []).length) {
    const branches = G.reseauxDepuisTable(plan.data.reseaux).map((b) => ({ ...b, equipements: G.equipementsPourBranche(b, plan.materiel || []) }));
    if (branches.length) return `${titreRubrique('Schéma de principe des réseaux')}${G.synoptique({ production, installation: libelleInstallation(v), branches, froid })}${html}`;
  }
  return html;
}

function blocTitre(num, titre, cle, nomIcone = null, titleSize = 'normal') {
  const taille = titleSize === 'small' ? ' title-small' : titleSize === 'large' ? ' title-large' : '';
  return `<h2 class="sec${taille}"><span class="num">${esc(num)}</span>${icone(nomIcone || iconePour(titre), { classe: 'pic' })}<span class="tt">${marqueur(cle, esc(titre))}</span></h2>`;
}

let SPIRALE = '';
function titreRubrique(titre) {
  return titre ? `<h3 class="sous">${esc(titre)}</h3>` : '';
}

/** « Travaux P2 » → « travaux P2 », mais « CTA double flux » reste tel quel. */
function minusculeInitiale(t = '') {
  const s = String(t || '');
  return /^\p{Lu}\p{Ll}/u.test(s) ? s.charAt(0).toLocaleLowerCase('fr-FR') + s.slice(1) : s;
}

function enumerer(items) {
  const l = items.filter(Boolean);
  if (l.length <= 1) return l.join('');
  return `${l.slice(0, -1).join(', ')} et ${l[l.length - 1]}`;
}

const PHRASES_AVIS = {
  'S': (n) => `${n} ${n > 1 ? 'sont satisfaisants' : 'est satisfaisant'}`,
  'N.S': (n) => `${n} ${n > 1 ? 'sont non satisfaisants' : 'est non satisfaisant'}`,
  'S.O': (n) => `${n} ${n > 1 ? 'sont sans objet' : 'est sans objet'}`,
  'N.R': (n) => `${n} ${n > 1 ? 'n’ont pas été relevés' : 'n’a pas été relevé'}`,
  'N.V': (n) => `${n} ${n > 1 ? 'n’étaient pas visibles' : 'n’était pas visible'}`,
};

/**
 * Synthèse rédigée à partir de phrases fixes et des seuls comptages de la
 * visite : aucun avis, aucune appréciation n'est ajouté.
 */
function syntheseHtml(plan, num, cle, config) {
  const v = plan.data.visite || {};
  const ident = [
    ['Client', v.nom_client],
    ['Site', v.nom_site],
    ['Installation', libelleInstallation(v)],
    ['Date de visite', dateLongue(v.date_visite)],
    ['Type de visite', plan.data.trame?.nom && plan.data.trame.nom !== 'Visite technique' ? plan.data.trame.nom : ''],
    ['Exploitant', config.exploitant],
    ['Adresse', v.adresse],
    ['Référence', config.chrono],
  ].filter(([, val]) => String(val || '').trim());
  const lignesIdent = [];
  for (let i = 0; i < ident.length; i += 2) lignesIdent.push(ident.slice(i, i + 2));

  const total = ORDRE_AVIS.reduce((n, a) => n + plan.comptes[a], 0);
  const numReserves = Number(num) + plan.sections.length + 1;
  const paragraphes = [];
  if (total) {
    const repartition = ORDRE_AVIS.filter((a) => plan.comptes[a]).map((a) => PHRASES_AVIS[a](plan.comptes[a]));
    paragraphes.push(`<p>${total} point${total > 1 ? 's' : ''} de contrôle ${total > 1 ? 'ont été examinés' : 'a été examiné'} lors de la visite${v.date_visite ? ` du ${esc(dateLongue(v.date_visite))}` : ''}. Parmi eux, ${esc(enumerer(repartition))}.</p>`);
  }

  let ns = '';
  if (plan.nonSatisfaisants.length) {
    const n = plan.nonSatisfaisants.length;
    ns = `<p class="chapeau">${n > 1 ? `Les ${n} points non satisfaisants sont les suivants :` : 'Le point non satisfaisant est le suivant :'}</p><ol class="points">${plan.nonSatisfaisants.map((p) => {
      const com = String(p.commentaire || '').trim();
      return `<li><b>${esc(p.intitule)}</b> <span class="r">(${esc(p.rubrique)})</span>${com && !commentaireVide(com) ? ` : ${esc(com)}` : '.'}</li>`;
    }).join('')}</ol>`;
  } else if (total) {
    ns = '<p>Aucun point non satisfaisant n’a été relevé.</p>';
  }

  const reserves = plan.remarques.length
    ? `<p>${plan.remarques.length > 1 ? `${plan.remarques.length} réserves et remarques sont détaillées` : 'Une réserve est détaillée'} en partie ${numReserves} : ${esc(enumerer(plan.parPoste.map((p) => `${minusculeInitiale(p.poste)} (${p.n})`)))}.</p>`
    : '';

  const note = config.notes === true && String(plan.data.note || '').trim()
    ? `<h3 class="sous">Observations générales</h3><p class="note">${escMultiligne(String(plan.data.note).trim())}</p>` : '';

  const parSection = [];
  for (const m of plan.masquees) {
    let e = parSection.find((x) => x.section === m.section);
    if (!e) { e = { section: m.section, rubriques: [] }; parSection.push(e); }
    if (m.rubrique && m.rubrique !== m.section) e.rubriques.push(m.rubrique);
  }
  const masquees = parSection.length
    ? `<h3 class="sous">Rubriques non détaillées</h3><p>Les rubriques suivantes étaient non visibles ou sans objet lors de la visite, sans observation particulière ; elles ne sont pas reprises dans le corps du rapport.</p><ul class="masquees">${parSection.map((e) =>
      `<li><b>${esc(e.section)}</b>${e.rubriques.length ? ` : ${esc(enumerer(e.rubriques.map(minusculeInitiale)))}` : ''}</li>`).join('')}</ul>`
    : '';

  return `<section class="page">${blocTitre(num, 'Synthèse de la visite', cle, 'liste')}
    <table class="t-ident">${lignesIdent.map((paire) => `<tr>${paire.map(([k, val]) => `<th>${esc(k)}</th><td>${esc(val)}</td>`).join('')}${paire.length < 2 ? '<th></th><td></td>' : ''}</tr>`).join('')}</table>
    ${note}
    ${total ? `<h3 class="sous">Bilan des points contrôlés</h3><div class="bilan-g"><div class="gauche">${G.donut(plan.comptes)}${G.legendeAvis(plan.comptes)}</div>${G.barresParRubrique(plan.parSection)}</div>` : ''}
    <h3 class="sous">Constats</h3>
    <div class="texte">${paragraphes.join('')}${ns}${reserves}</div>
    ${masquees}
  </section>`;
}

function reservesHtml(plan, num, cle) {
  // Regroupement par poste dans l'ordre d'apparition, numérotation R1, R2…
  // pour le suivi avec l'exploitant. Aucune réserve n'est fusionnée ni retirée.
  const groupes = [];
  plan.remarques.forEach((r, i) => {
    const poste = String(r.poste || '').trim() || 'Remarques particulières';
    let g = groupes.find((x) => x.poste === poste);
    if (!g) { g = { poste, lignes: [] }; groupes.push(g); }
    g.lignes.push({ r, n: i + 1 });
  });
  return `<section class="bloc flux">${blocTitre(num, 'Réserves et remarques particulières', cle, 'outil')}
    ${G.reservesInfographie(plan.parPoste)}
    <table class="t-res"><thead><tr><th class="c-n">N°</th><th>Prestation / remarque</th><th class="c-date" style="text-align:center">Date</th></tr></thead><tbody>${
      groupes.map((g) => `<tr class="grp-h"><td colspan="2">${G.iconePoste(g.poste)}${esc(g.poste)}</td><td class="c-date">${g.lignes.length} ${g.lignes.length > 1 ? 'lignes' : 'ligne'}</td></tr>${g.lignes.map(({ r, n }) =>
        `<tr><td class="c-n">R${n}</td><td class="c-presta">${escMultiligne(String(r.prestation || '').trim() || '—')}</td><td class="c-date">${esc(dateCourte(String(r.intranet_date_reserve || r.date_reserve || r.cree_le || '').slice(0, 10)) || '—')}</td></tr>`).join('')}`).join('')
    }</tbody></table></section>`;
}

function photosHtml(photos, num, cle, offset = 0) {
  return `<section class="bloc flux">${blocTitre(num, offset ? 'Photographies (suite)' : 'Photographies', cle, 'camera')}<div class="galerie">${photos.map((p, i) =>
    `<figure class="photo ${['small','medium','large','full'].includes(p.size) ? p.size : 'medium'} caption-${['small','large'].includes(p.captionSize) ? p.captionSize : 'normal'}"><div class="cadre"><img src="${p.src}" alt=""/></div><figcaption><span class="n">Photo ${offset + i + 1}</span>${p.label ? ` – ${esc(p.label)}` : ''}</figcaption></figure>`).join('')}</div></section>`;
}

function materielHtml(plan, rows = plan.materiel) {
  let cols = [
    ['categorie', 'Catégorie', '11%', 'g c-cat'], ['nombre', 'Nb', '4%', ''], ['designation', 'Désignation', '16%', 'g c-des'],
    ['numero_materiel', 'N° matériel', '8%', ''], ['reseau_desservi', 'Réseau desservi', '9%', ''], ['marque', 'Marque', '8%', ''],
    ['modele', 'Modèle', '9%', ''], ['caracteristiques', 'Caractéristiques', '24%', 'g'], ['annee', 'Année', '5%', ''], ['etat', 'État', '6%', ''],
  ];
  const val = (m, k) => k === 'numero_materiel' ? (m.numero_materiel ?? m.numero) : k === 'reseau_desservi' ? (m.reseau_desservi ?? m.reseau) : m[k];
  // Colonne entièrement vide dans le listing : retirée (désignation toujours gardée).
  const tous = cols;
  const garder = tous.filter(([k]) => k === 'designation' || plan.materiel.some((m) => String(val(m, k) ?? '').trim()));
  const totalLarg = garder.reduce((n, [, , w]) => n + parseFloat(w), 0);
  cols = garder.map(([k, l, w, c]) => [k, l, `${((parseFloat(w) / totalLarg) * 100).toFixed(2)}%`, c]);
  return `<table class="t-mat"><colgroup>${cols.map(([, , w]) => `<col style="width:${w}"/>`).join('')}</colgroup><thead><tr>${
    cols.map(([, l, , c]) => `<th class="${c.includes('g') ? 'g' : ''}">${esc(l)}</th>`).join('')}</tr></thead><tbody>${
    rows.map((m) => `<tr>${cols.map(([k, , , c]) => `<td class="${c}">${escMultiligne(String(val(m, k) ?? '').trim())}</td>`).join('')}</tr>`).join('')
  }</tbody></table>`;
}

function patrimoineHtml(stats, num, cle) {
  const t = stats.totals || {};
  const cards = [[t.sites || 0, 'Site(s)'], [t.reserves?.ouvertes || 0, 'Réserves à traiter'], [t.equipements?.actifs || 0, 'Équipements actifs'], [t.equipements?.aSurveiller || 0, 'À surveiller']];
  return `<section class="bloc">${blocTitre(num, 'Synthèse du patrimoine', cle, 'liste')}<p>${stats.scope === 'locals' ? 'Périmètre : locaux sélectionnés uniquement' : 'Périmètre : sites concernés par le rapport'}</p>${stats.locaux ? `<p>${esc(stats.locaux)}</p>` : ''}<div class="carte">${cards.map(([n,l]) => `<div class="tuile"><div><div class="tuile-l">${esc(l)}</div><div class="tuile-v">${esc(n)}</div></div></div>`).join('')}</div><table class="t-ctrl"><thead><tr><th>Site</th><th>Réserves ouvertes</th><th>Réserves levées</th><th>Équipements actifs</th><th>À surveiller</th></tr></thead><tbody>${(stats.rows || []).map(r => `<tr><td class="c-lib">${esc(r.nom)}</td><td>${r.reserves?.ouvertes || 0}</td><td>${r.reserves?.levees || 0}</td><td>${r.equipements?.actifs || 0}</td><td>${r.equipements?.aSurveiller || 0}</td></tr>`).join('') || '<tr><td colspan="5">Aucune donnée patrimoniale disponible sur le périmètre sélectionné.</td></tr>'}</tbody></table><p>Synthèse calculée au moment de l’export à partir des mêmes données locales que l’écran Synthèse patrimoine.</p></section>`;
}

/**
 * Plan complet + HTML du corps et des annexes.
 * @param pages  Map clé → numéro de page (null au premier passage).
 * @param photosParVisite  Map visiteId → [{src,label}] déjà encodées.
 */
export function construireHtmlCorps({ datas, config = {}, assets = {}, photosParVisite = new Map(), pages = null, fragmenter = false, budgetPhotos = 8 }) {
  SPIRALE = assets.spirale || '';
  const plans = datas.map((d, i) => planifierVisite(d, config, i));
  const multi = plans.length > 1;
  const entrees = [];
  const blocs = [];
  const fragments = [];
  const cssBase = cssCommun(assets.fonts), cssLayout = cssOptions(config.layout);
  const documentHeads = new Map();
  const habiller = (contenu, orientation = 'portrait') => {
    if (!documentHeads.has(orientation)) documentHeads.set(orientation,
      `<!doctype html><html lang="fr"><head><meta charset="utf-8"><style>${cssBase}${cssCorps(orientation)}${cssLayout}</style></head><body>`);
    return documentHeads.get(orientation) + contenu + '</body></html>';
  };
  let n = 0;
  const num = () => String(++n);

  if (config.patrimoine && config.patrimoineData) {
    const cle = 'patrimoine'; const nn = num();
    entrees.push({ type: 'entree', cle, num: nn, titre: 'Synthèse du patrimoine' });
    const html = patrimoineHtml(config.patrimoineData, nn, cle);
    if (fragmenter) fragments.push({ type: 'technique', blocs: [{ cle, html }] });
    else blocs.push(`<section class="page">${html}</section>`);
  }

  for (const plan of plans) {
    const v = plan.data.visite || {};
    const prefixe = `v${plan.index}`;
    const titreSite = [v.nom_site, libelleInstallation(v)].filter(Boolean).join(' — ');
    if (multi) entrees.push({ type: 'site', titre: titreSite });

    const tete = multi ? `<div class="site"><div class="kicker">${esc(plan.data.trame?.nom || 'Visite')} · ${esc(dateLongue(v.date_visite))}</div><h1>${esc(v.nom_site || 'Site')}</h1>${libelleInstallation(v) ? `<div class="lieu">${esc(libelleInstallation(v))}</div>` : ''}</div>` : '';

    let synthese = '';
    const techniques = [];
    if (config.synthese !== false) {
      const k = `${prefixe}-synthese`; const nn = num();
      entrees.push({ type: 'entree', cle: k, num: nn, titre: 'Synthèse de la visite' });
      synthese = syntheseHtml(plan, nn, k, config).replace('<section class="page">', '<div class="bloc">').replace(/<\/section>\s*$/, '</div>');
      if (fragmenter) techniques.push({ cle: k, html: synthese });
    }

    // Les rubriques s'enchaînent sans saut de page forcé : seuls les titres
    // de premier niveau évitent de rester seuls en bas de page.
    // Rubriques, réserves et photos s'enchaînent dans un même flux : pas de
    // page à moitié vide entre deux parties.
    const corpsVisite = [];
    if (plan.sections.length) {
      const parts = plan.sections.map((s) => {
        const nn = num();
        entrees.push({ type: 'entree', cle: s.cle, num: nn, titre: s.titre });
        const resume = G.resumeSection(plan.parSection.find((x) => x.titre === s.titre)?.comptes || {});
        const html = `<div class="bloc${!fragmenter && s.breakBefore ? ' saut' : ''}">${blocTitre(nn, s.titre, s.cle, null, s.titleSize)}${resume}${rubriquesGraphiques(s, plan)}</div>`;
        if (fragmenter) techniques.push({ cle: s.cle, html, breakBefore: s.breakBefore });
        return html;
      });
      corpsVisite.push(...parts);
    }

    if (plan.remarques.length) {
      const k = `${prefixe}-reserves`; const nn = num();
      entrees.push({ type: 'entree', cle: k, num: nn, titre: 'Réserves et remarques particulières' });
      const html = reservesHtml(plan, nn, k);
      corpsVisite.push(html);
      if (fragmenter) techniques.push({ cle: k, html });
    }

    if (fragmenter && techniques.length) {
      techniques[0].html = tete + techniques[0].html;
      let lot = [];
      for (const bloc of techniques) {
        if (bloc.breakBefore && lot.length) { fragments.push({ type: 'technique', blocs: lot }); lot = []; }
        lot.push(bloc);
      }
      if (lot.length) fragments.push({ type: 'technique', blocs: lot });
    }
    const photos = config.photos === false ? [] : (photosParVisite.get(v.id) || []);
    if (photos.length) {
      const k = `${prefixe}-photos`; const nn = num();
      entrees.push({ type: 'entree', cle: k, num: nn, titre: 'Photographies' });
      if (!fragmenter) corpsVisite.push(photosHtml(photos, nn, k));
      else {
        const budget = Math.max(1, Math.min(24, Number(budgetPhotos) || 8));
        let offset = 0;
        while (offset < photos.length) {
          const debut = offset;
          let poids = 0;
          while (offset < photos.length) {
            const size = photos[offset].size;
            // Same decoded-image weighting as the classic bounded planner.
            const cout = size === 'full' ? 5 : size === 'large' ? 3 : 1;
            if (offset > debut && poids + cout > budget) break;
            poids += cout;
            offset++;
          }
          fragments.push({
            type: 'photo', cle: debut === 0 ? k : null,
            photos: photos.slice(debut, offset),
            render: (preparees) => (!techniques.length && debut === 0 ? tete : '') + photosHtml(preparees, nn, k, debut),
          });
        }
      }
    }
    if (plan.data.signatureRapportHtml) {
      const cle = `${prefixe}-signature`; const nn = num();
      entrees.push({ type: 'entree', cle, num: nn, titre: 'Signature du client' });
      const html = `<div class="bloc">${blocTitre(nn, 'Signature du client', cle, 'liste')}${plan.data.signatureRapportHtml}</div>`;
      if (fragmenter) fragments.push({ type: 'technique', blocs: [{ cle, html: !techniques.length && !photos.length ? tete + html : html }] });
      else corpsVisite.push(html);
    }
    // Une visite = un flux continu (synthèse puis rubriques) qui commence sur
    // une nouvelle page : pas de page presque vide après la synthèse.
    if (!fragmenter && (synthese || corpsVisite.length)) blocs.push(`<section class="page">${tete}${synthese}${corpsVisite.map((c, i) => (i === 0 && synthese ? c.replace('<div class="bloc">', '<div class="bloc flux">') : c)).join('')}</section>`);
  }

  // Annexes paysage
  const annexes = plans.filter((p) => p.materiel.length);
  let paysage = null;
  if (annexes.length) {
    const k = 'annexe-materiel';
    entrees.push({ type: 'annexe', cle: k, num: 'A', titre: 'Annexe — Listing du matériel' });
    if (!fragmenter) paysage = `<!doctype html><html lang="fr"><head><meta charset="utf-8"><style>${cssCommun(assets.fonts)}${cssCorps('landscape')}${cssOptions(config.layout)}</style></head><body>
      <section>${blocTitre('A', 'Annexe — Listing du matériel', k, 'liste')}${annexes.map((p) => {
        const v = p.data.visite || {};
        const sousTitre = multi ? `<h3 class="sous" style="margin-top:5mm">${esc([v.nom_site, libelleInstallation(v)].filter(Boolean).join(' — '))}</h3>` : '';
        return `${sousTitre}${G.parcMateriel(p.materiel)}${materielHtml(p)}`;
      }).join('')}</section></body></html>`;
    else {
      let premier = true;
      for (const p of annexes) {
        const v = p.data.visite || {};
        for (let debut = 0; debut < p.materiel.length; debut += 120) {
          const sousTitre = multi ? `<h3 class="sous" style="margin-top:5mm">${esc([v.nom_site, libelleInstallation(v)].filter(Boolean).join(' — '))}</h3>` : '';
          const titre = premier ? 'Annexe — Listing du matériel' : 'Annexe — Listing du matériel (suite)';
          fragments.push({ type: 'annexe', cle: premier ? k : null, html: `<section>${blocTitre('A', titre, k, 'liste')}${sousTitre}${debut === 0 ? G.parcMateriel(p.materiel) : ''}${materielHtml(p, p.materiel.slice(debut, debut + 120))}</section>` });
          premier = false;
        }
      }
    }
  }

  // Sommaire + préambule (première page du corps)
  const rendreSommaire = (pagesSommaire = pages) => {
    const pageDe = (cle) => (pagesSommaire && pagesSommaire[cle] ? String(pagesSommaire[cle]) : '00');
    return `<section class="page">
    <h2 class="sec simple">Sommaire</h2>
    <div class="toc">${entrees.map((e) => {
      if (e.type === 'site') return `<div class="toc-site">${esc(e.titre)}</div>`;
      return `<div class="toc-row${e.type === 'annexe' ? ' annexe' : ''}"><a href="${TOC_LINK_PREFIX}${encodeURIComponent(e.cle)}"><span class="n">${esc(e.num)}.</span><span class="t">${esc(e.titre)}</span><span class="pts"></span><span class="p">${pageDe(e.cle)}</span></a></div>`;
    }).join('')}</div>
    <div class="preambule">
      <div class="encart"><div class="etiquette">Objet du document</div>${preambule(plans, config)}</div>
      <div class="encart"><div class="etiquette">Lecture des avis</div><div class="legende">${ORDRE_AVIS.map((a) => `<span class="lg">${pastilleAvis(a)}</span><span>${esc(AVIS[a].libelle)}</span>`).join('')}</div></div>
    </div>
  </section>`;
  };
  const portrait = fragmenter ? null : habiller(rendreSommaire(), 'portrait').replace('</body>', blocs.join('') + '</body>');
  return { portrait, paysage, entrees, plans, ...(fragmenter ? { fragments, habiller, rendreSommaire: (p) => habiller(rendreSommaire(p)) } : {}) };
}

const PREAMBULES = Object.freeze({
  icpe_v1: ['Pour chaque chaufferie, sous-station chauffage et sous-station ECS, une fiche de conformité a été remplie.', 'Ce compte rendu présente un résumé de chaque fiche, par sous-station et par chaufferie.'],
});

function preambule(plans, config) {
  const perso = String(config.preambule || '').trim();
  if (perso) return perso.split(/\n{2,}/).map((p) => `<p>${escMultiligne(p)}</p>`).join('');
  const ids = [...new Set(plans.map((p) => p.data.trame?.id).filter(Boolean))];
  const texte = ids.length === 1 && PREAMBULES[ids[0]]
    ? PREAMBULES[ids[0]]
    : ['Ce compte rendu reprend, rubrique par rubrique, les constats relevés lors de la visite technique, puis les réserves, les photographies et le listing du matériel.'];
  return texte.map((p) => `<p>${esc(p)}</p>`).join('');
}
