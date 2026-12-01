/**
 * Android premium renderer: keep the original E&S template and final dressing.
 * Only bounded HTML/PDF fragments enter the print bridge; page numbers come
 * from the PDFs actually produced, not estimates or an assumed WebView feature.
 */
import { PDFDocument } from 'pdf-lib';
import { construireHtmlCouverture, construireHtmlCorps, dateLongue } from './premiumTemplate.js';
import { lireMarqueurs, assemblerRapport } from './premiumPdf.js';

export async function genererRapportPremiumAndroid({
  datas, config = {}, assets, photosParVisite, imprimer, preparerPhoto,
  polices, spirale, budgetPhotos = 8, verifierAnnulation = () => {},
  progression = () => {},
}) {
  if (!datas?.length) throw new Error('Aucune visite à mettre en forme.');
  const plan = construireHtmlCorps({ datas, config, assets, photosParVisite, fragmenter: true, budgetPhotos });
  const doc = await PDFDocument.create();
  const positions = Object.create(null);
  const enHaut = Object.create(null);
  let modeMarqueurs = true;
  let impressions = 0;
  let photosPreparees = 0;
  const totalPhotos = plan.fragments.reduce((n, f) => n + (f.photos?.length || 0), 0);

  async function imprimerDoc(html, orientation = 'portrait', pleinePage = false) {
    verifierAnnulation();
    impressions++;
    const bytes = await imprimer(html, { orientation, pleinePage });
    verifierAnnulation();
    const pdf = await PDFDocument.load(bytes);
    if (!pdf.getPageCount()) throw new Error('Impression PDF vide.');
    const w = orientation === 'landscape' ? 842 : 595;
    const h = orientation === 'landscape' ? 595 : 842;
    for (const page of pdf.getPages()) {
      const size = page.getSize();
      if (Math.abs(size.width - w) > 3 || Math.abs(size.height - h) > 3) {
        throw new Error('Impression PDF non A4 (' + orientation + ' : ' + size.width + ' × ' + size.height + ').');
      }
    }
    return { pdf, bytes };
  }

  async function ajouter(pdf, index = null) {
    verifierAnnulation();
    const copies = await doc.copyPages(pdf, pdf.getPageIndices());
    for (const page of copies) {
      verifierAnnulation();
      if (index == null) doc.addPage(page);
      else doc.insertPage(index++, page);
    }
  }

  const couvrir = await imprimerDoc(construireHtmlCouverture({ datas, config, assets }), 'portrait', true);
  if (couvrir.pdf.getPageCount() !== 1) throw new Error('La couverture doit occuper une seule page A4.');

  // Technical sections keep a continuous flow for each visit when markers
  // survive. Otherwise print each original section separately: exact page
  // references still work without annotations or network access.
  for (let i = 0; i < plan.fragments.length; i++) {
    verifierAnnulation();
    const f = plan.fragments[i];
    progression('Mise en page du PDF', i + 1, plan.fragments.length + 2);
    if (f.type === 'technique') {
      if (modeMarqueurs && f.blocs.length > 1) {
        const rendered = await imprimerDoc(plan.habiller(f.blocs.map(b => b.html).join('')));
        let lecture = null;
        try { lecture = await lireMarqueurs(rendered.bytes); } catch { /* unsupported annotations: exact fragment fallback */ }
        if (lecture && f.blocs.every(b => Number.isInteger(lecture.pages[b.cle]) && lecture.pages[b.cle] >= 1 && lecture.pages[b.cle] <= rendered.pdf.getPageCount())) {
          const offset = doc.getPageCount();
          for (const b of f.blocs) {
            positions[b.cle] = offset + lecture.pages[b.cle];
            enHaut[b.cle] = lecture.enHaut[b.cle];
          }
          await ajouter(rendered.pdf);
          continue;
        }
        modeMarqueurs = false;
      }
      for (const b of f.blocs) {
        positions[b.cle] = doc.getPageCount() + 1;
        enHaut[b.cle] = true;
        await ajouter((await imprimerDoc(plan.habiller(b.html))).pdf);
      }
    } else if (f.type === 'photo') {
      const preparees = [];
      for (const photo of f.photos) {
        verifierAnnulation();
        const src = await preparerPhoto(photo);
        if (!src || !String(src).startsWith('data:image/')) {
          throw new Error('Photo inaccessible : ' + (photo.label || photo.id || '?'));
        }
        preparees.push({ ...photo, src });
        photosPreparees++;
        progression('Mise en page du PDF · photos ' + photosPreparees + '/' + totalPhotos, i + 1, plan.fragments.length + 2);
      }
      if (f.cle) { positions[f.cle] = doc.getPageCount() + 1; enHaut[f.cle] = true; }
      await ajouter((await imprimerDoc(plan.habiller(f.render(preparees)))).pdf);
    } else if (f.type === 'annexe') {
      if (f.cle) { positions[f.cle] = doc.getPageCount() + 1; enHaut[f.cle] = true; }
      await ajouter((await imprimerDoc(plan.habiller(f.html, 'landscape'), 'landscape')).pdf);
    }
  }

  const attendues = plan.entrees.filter(e => e.cle);
  if (attendues.some(e => !Number.isInteger(positions[e.cle]))) {
    throw new Error('Pagination incomplète : aucun rapport partiel enregistré.');
  }
  // Body already printed exactly once (apart from marker detection). Only
  // the lightweight TOC is reprinted if its own page count changes.
  let nbSommaire = 1;
  let sommaire;
  let pages;
  let stable = false;
  progression('Pagination du sommaire', plan.fragments.length + 1, plan.fragments.length + 2);
  for (let essai = 0; essai < 5; essai++) {
    pages = Object.fromEntries(Object.entries(positions).map(([k, p]) => [k, p + 1 + nbSommaire]));
    sommaire = await imprimerDoc(plan.rendreSommaire(pages));
    const compte = sommaire.pdf.getPageCount();
    if (compte === nbSommaire) { stable = true; break; }
    nbSommaire = compte;
  }
  if (!stable) throw new Error('Le nombre de pages du sommaire ne se stabilise pas.');
  await ajouter(couvrir.pdf, 0);
  await ajouter(sommaire.pdf, 1);

  const v = datas[0].visite || {};
  const sites = [...new Set(datas.map(d => d.visite?.nom_site).filter(Boolean))];
  const lieu = sites.length === 1 ? sites[0] : sites.length + ' sites';
  const titre = [v.nom_client, lieu].filter(Boolean).join(' — ');
  const sousTitre = String(config.titreCouverture || '').trim() || 'Rapport de visite technique';
  const pied = [
    config.chrono ? ['Nos réf.', config.chrono] : null,
    ['Site', sites.length === 1 ? [lieu, datas.length === 1 ? (v.nom_local || '') : ''].filter(Boolean).join(' — ') : lieu],
    ['Objet', sousTitre],
  ];
  progression('Assemblage et finition du PDF', plan.fragments.length + 2, plan.fragments.length + 2);
  const octets = await assemblerRapport({
    document: doc, polices, spirale, verifierAnnulation,
    entete: { titre, sousTitre: datas.length === 1 && v.date_visite ? 'Visite du ' + dateLongue(v.date_visite) : sousTitre,
      pied, reperes: attendues.map(e => ({ page: pages[e.cle], num: e.num, titre: e.titre, enHaut: enHaut[e.cle] }))
        .sort((a, b) => a.page - b.page) },
    pagesCles: pages,
    metadonnees: { titre: titre + ' — ' + sousTitre, sujet: config.chrono ? 'Référence ' + config.chrono : sousTitre },
  });
  return { octets, pages, entrees: plan.entrees, impressions, photosPreparees, modeMarqueurs };
}
