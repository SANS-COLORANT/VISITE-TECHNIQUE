/**
 * Rapport « mis en forme » — assemblage et finition PDF (pdf-lib).
 *
 * Module pur : fonctionne dans l'application (React Native) comme dans un
 * script Node de contrôle. Il :
 *   1. lit les liens marqueurs posés par le gabarit pour connaître la page
 *      réelle de chaque titre (sommaire exact, sans estimation) ;
 *   2. assemble couverture + corps portrait + annexes paysage ;
 *   3. remplace les liens du sommaire par des renvois internes cliquables ;
 *   4. appose l'en-tête E&S (spirale, client, site) et le pied de page E&S
 *      (Nos réf. / Site / Objet, pastille « n sur total »).
 */
import { PDFDocument, PDFName, PDFString, PDFHexString, PDFArray, PDFDict, rgb } from 'pdf-lib';
import fontkit from '@pdf-lib/fontkit';
import { MARKER_PREFIX, TOC_LINK_PREFIX } from './premiumTemplate.js';

const MM = 72 / 25.4;
const GRIS_FONCE = rgb(0x3f / 255, 0x3f / 255, 0x3f / 255);
const GRIS = rgb(0x59 / 255, 0x59 / 255, 0x59 / 255);
const ORANGE = rgb(0xf0 / 255, 0x7e / 255, 0x31 / 255);
const BLANC = rgb(1, 1, 1);

function texteUri(annot) {
  const action = annot.lookup(PDFName.of('A'));
  if (!(action instanceof PDFDict)) return null;
  const uri = action.lookup(PDFName.of('URI'));
  if (uri instanceof PDFString || uri instanceof PDFHexString) return uri.decodeText();
  return null;
}

function parcourirLiens(doc, visiteur) {
  // Collecte d'abord, puis traite : le visiteur peut retirer des annotations.
  const liens = [];
  doc.getPages().forEach((page, index) => {
    const annots = page.node.lookup(PDFName.of('Annots'));
    if (!(annots instanceof PDFArray)) return;
    for (let i = 0; i < annots.size(); i += 1) {
      const annot = annots.lookup(i);
      if (!(annot instanceof PDFDict)) continue;
      const uri = texteUri(annot);
      if (uri) liens.push({ page, index, annots, ref: annots.get(i), annot, uri });
    }
  });
  liens.forEach(visiteur);
}

/** Retourne { cle: numéro de page (1 = première page du document lu) }. */
export async function lireMarqueurs(pdfBytes) {
  const doc = await PDFDocument.load(pdfBytes);
  return lireMarqueursDocument(doc);
}

/** Read the already parsed print result; Android need not parse every PDF twice. */
export function lireMarqueursDocument(doc) {
  const pages = {};
  const hauteurs = {};
  const positions = {};
  parcourirLiens(doc, ({ index, uri, annot, page }) => {
    if (!uri.startsWith(MARKER_PREFIX)) return;
    const cle = decodeURIComponent(uri.slice(MARKER_PREFIX.length));
    // Chromium peut poser un éclat de lien (≈1 pt) en bas de la page
    // précédente quand le titre ouvre une page : on retient la page où le
    // lien est réellement visible, c.-à-d. la première de hauteur notable.
    const rect = annot.lookup(PDFName.of('Rect'));
    const h = rect instanceof PDFArray && rect.size() === 4
      ? Math.abs(rect.lookup(3).asNumber() - rect.lookup(1).asNumber()) : 0;
    const haut = rect instanceof PDFArray && rect.size() === 4 ? rect.lookup(3).asNumber() : 0;
    const enHaut = haut > page.getSize().height - 45 * MM;
    if (h < 4) { if (!(cle in pages)) { pages[cle] = index + 1; hauteurs[cle] = h; positions[cle] = enHaut; } return; }
    if (!(cle in pages) || hauteurs[cle] < 4) { pages[cle] = index + 1; hauteurs[cle] = h; positions[cle] = enHaut; }
  });
  return { pages, enHaut: positions, nbPages: doc.getPageCount() };
}

function tronquer(font, texte, taille, largeurMax) {
  let t = String(texte || '');
  if (font.widthOfTextAtSize(t, taille) <= largeurMax) return t;
  while (t.length > 1 && font.widthOfTextAtSize(`${t}…`, taille) > largeurMax) t = t.slice(0, -1);
  return `${t.trim()}…`;
}

/**
 * @param {object} p
 * Les entrées binaires acceptent Uint8Array ou chaîne base64 (cas Android).
 * @param {Uint8Array} p.couverture   PDF de couverture (1 page)
 * @param {Uint8Array} p.portrait     PDF du corps, imprimé avec les bons numéros
 * @param {Uint8Array|null} p.paysage PDF des annexes paysage
 * @param {object} p.polices          { regular, bold } octets TTF
 * @param {Uint8Array} p.spirale      PNG de la spirale E&S (en-tête)
 * @param {object} p.entete           { titre, sousTitre, pied: [[libellé, valeur]…] }
 * @param {object} p.pagesCles        { cle: page dans le document final }
 */
export async function assemblerRapport({ couverture, portrait, paysage = null, polices, spirale, entete = {}, pagesCles = {}, metadonnees = {}, base64 = false, document = null, verifierAnnulation = () => {} }) {
  verifierAnnulation();
  const doc = document || await PDFDocument.create();
  doc.registerFontkit(fontkit);
  // subset:false : le sous-ensemble de fontkit perd des glyphes avec PT Sans.
  const fRegular = await doc.embedFont(polices.regular, { subset: false });
  const fBold = await doc.embedFont(polices.bold || polices.regular, { subset: false });
  const imgSpirale = spirale ? await doc.embedPng(spirale) : null;

  const sources = document ? [] : [couverture, portrait, paysage].filter(Boolean);
  for (const bytes of sources) {
    const src = await PDFDocument.load(bytes);
    const copies = await doc.copyPages(src, src.getPageIndices());
    copies.forEach((p) => doc.addPage(p));
  }

  const pages = doc.getPages();
  const total = pages.length;

  // Liens : marqueurs supprimés, sommaire → renvoi interne.
  parcourirLiens(doc, ({ annots, ref, annot, uri }) => {
    if (uri.startsWith(MARKER_PREFIX)) {
      const idx = annots.indexOf(ref);
      if (idx >= 0) annots.remove(idx);
      return;
    }
    if (uri.startsWith(TOC_LINK_PREFIX)) {
      const cle = decodeURIComponent(uri.slice(TOC_LINK_PREFIX.length));
      const cible = pagesCles[cle];
      annot.delete(PDFName.of('A'));
      if (cible && pages[cible - 1]) {
        annot.set(PDFName.of('Dest'), doc.context.obj([pages[cible - 1].ref, PDFName.of('Fit')]));
      } else {
        const idx = annots.indexOf(ref);
        if (idx >= 0) annots.remove(idx);
        return;
      }
      annot.set(PDFName.of('Border'), doc.context.obj([0, 0, 0]));
    }
  });
  // Les annotations retirées peuvent laisser un tableau vide : sans effet.

  // Signets PDF exacts, même sur les moteurs Android qui suppriment les liens HTML.
  const navigation = [{ titre: 'Couverture', page: 1 }, { titre: 'Sommaire', page: 2 },
    ...(entete.reperes || []).map(r => ({ titre: r.num + '. ' + r.titre, page: r.page }))]
    .filter(r => pages[r.page - 1]);
  if (navigation.length) {
    const ctx = doc.context;
    const outline = ctx.obj({ Type: 'Outlines', Count: navigation.length });
    const root = ctx.register(outline);
    const entries = navigation.map(r => ctx.obj({
      Title: PDFHexString.fromText(r.titre), Parent: root, Dest: ctx.obj([pages[r.page - 1].ref, PDFName.of('Fit')]),
    }));
    const refs = entries.map(e => ctx.register(e));
    entries.forEach((e, i) => {
      if (i) e.set(PDFName.of('Prev'), refs[i - 1]);
      if (i + 1 < refs.length) e.set(PDFName.of('Next'), refs[i + 1]);
    });
    outline.set(PDFName.of('First'), refs[0]);
    outline.set(PDFName.of('Last'), refs[refs.length - 1]);
    doc.catalog.set(PDFName.of('Outlines'), root);
  }

  pages.forEach((page, i) => {
    verifierAnnulation();
    if (i === 0) return; // couverture
    const { width, height } = page.getSize();
    const paysagePage = width > height;
    const marge = (paysagePage ? 14 : 17) * MM;
    const droite = width - marge;

    // En-tête E&S : spirale du logo à gauche, client et site à droite.
    const hautEntete = height - (paysagePage ? 8 : 9) * MM;
    if (imgSpirale) {
      const t = (paysagePage ? 9 : 10) * MM;
      page.drawImage(imgSpirale, { x: marge - 1 * MM, y: hautEntete - t, width: t, height: t });
    }
    const titre = tronquer(fBold, entete.titre || '', 8.6, width / 2);
    // Section en cours en haut de page : celle qui commence sur cette page
    // seulement si son titre est en tête, sinon la précédente.
    const rep = [...(entete.reperes || [])].reverse().find((r) => r.page < i + 1 || (r.page === i + 1 && r.enHaut !== false));
    const sous = tronquer(fRegular, rep ? `${rep.num}. ${rep.titre}` : (entete.sousTitre || ''), 8, width / 2);
    // Onglet de section sur la tranche, comme dans un rapport relié.
    if (rep) {
      const idx = (entete.reperes || []).indexOf(rep);
      const hOnglet = 13 * MM; const pas = 15 * MM;
      const nb = Math.max(1, Math.floor((height - 70 * MM) / pas));
      const yO = height - 34 * MM - (idx % nb) * pas - hOnglet;
      page.drawRectangle({ x: width - 5.5 * MM, y: yO, width: 5.5 * MM, height: hOnglet, color: rep.num === 'A' ? GRIS : ORANGE });
      const t = String(rep.num);
      page.drawText(t, { x: width - 2.75 * MM - fBold.widthOfTextAtSize(t, 9) / 2, y: yO + hOnglet / 2 - 3, size: 9, font: fBold, color: BLANC });
    }
    page.drawText(titre, { x: droite - fBold.widthOfTextAtSize(titre, 8.6), y: hautEntete - 4.2 * MM, size: 8.6, font: fBold, color: GRIS_FONCE });
    page.drawText(sous, { x: droite - fRegular.widthOfTextAtSize(sous, 8), y: hautEntete - 8 * MM, size: 8, font: fRegular, color: GRIS });

    // Pied de page E&S : Nos réf. / Site / Objet, pastille de pagination.
    const base = (paysagePage ? 7 : 8) * MM;
    const lignes = (entete.pied || []).filter(Boolean).slice(0, 3);
    lignes.forEach((l, k) => {
      const [label, valeur] = l;
      const y = base + (lignes.length - 1 - k) * 3.4 * MM;
      page.drawText(`${label} : `, { x: marge, y, size: 7.2, font: fBold, color: GRIS });
      const w = fBold.widthOfTextAtSize(`${label} : `, 7.2);
      page.drawText(tronquer(fRegular, valeur, 7.2, width / 2), { x: marge + w, y, size: 7.2, font: fRegular, color: GRIS });
    });
    const texte = `${i + 1} sur ${total}`;
    const hBadge = 7 * MM;
    const wTexte = fBold.widthOfTextAtSize(texte, 8.4);
    const wOrange = Math.max(20 * MM, wTexte + 8 * MM);
    const wFleche = 7 * MM;
    const xOrange = width - wOrange;
    const yBadge = base - 1.6 * MM;
    page.drawRectangle({ x: xOrange, y: yBadge, width: wOrange, height: hBadge, color: ORANGE });
    page.drawRectangle({ x: xOrange - wFleche, y: yBadge, width: wFleche, height: hBadge, color: GRIS });
    page.drawText(texte, { x: xOrange + (wOrange - wTexte) / 2, y: yBadge + 2.3 * MM, size: 8.4, font: fBold, color: BLANC });
    const cx = xOrange - wFleche / 2; const cy = yBadge + hBadge / 2;
    page.drawLine({ start: { x: cx - 2 * MM, y: cy }, end: { x: cx + 1.8 * MM, y: cy }, thickness: 0.9, color: BLANC });
    page.drawLine({ start: { x: cx + 0.6 * MM, y: cy + 1.1 * MM }, end: { x: cx + 1.9 * MM, y: cy }, thickness: 0.9, color: BLANC });
    page.drawLine({ start: { x: cx + 0.6 * MM, y: cy - 1.1 * MM }, end: { x: cx + 1.9 * MM, y: cy }, thickness: 0.9, color: BLANC });
  });

  if (metadonnees.titre) doc.setTitle(metadonnees.titre);
  if (metadonnees.sujet) doc.setSubject(metadonnees.sujet);
  doc.setAuthor(metadonnees.auteur || 'Énergie & Service');
  doc.setCreator('METRA');
  doc.setProducer('METRA');
  verifierAnnulation();
  const result = await (base64 ? doc.saveAsBase64() : doc.save());
  verifierAnnulation();
  return result;
}
