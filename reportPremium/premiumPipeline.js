/**
 * Rapport « mis en forme » — enchaînement des étapes, indépendant du moteur
 * d'impression. L'application fournit `imprimer` (expo-print), le script de
 * contrôle Node fournit une implémentation Chromium.
 *
 * imprimer(html, { orientation: 'portrait' | 'landscape', pleinePage }) → Uint8Array
 */
import { construireHtmlCouverture, construireHtmlCorps, dateLongue } from './premiumTemplate.js';
import { lireMarqueurs, assemblerRapport } from './premiumPdf.js';

function memesPages(a, b) {
  const ka = Object.keys(a); const kb = Object.keys(b);
  return ka.length === kb.length && ka.every((k) => a[k] === b[k]);
}

export async function genererRapportPremium({ datas, config = {}, assets, photosParVisite, imprimer, polices, spirale, base64 = false }) {
  if (!datas?.length) throw new Error('Aucune visite à mettre en forme.');

  const couverture = await imprimer(construireHtmlCouverture({ datas, config, assets }), { orientation: 'portrait', pleinePage: true });
  const pagesCouverture = 1;

  let corps = construireHtmlCorps({ datas, config, assets, photosParVisite, pages: null });
  const paysage = corps.paysage ? await imprimer(corps.paysage, { orientation: 'landscape' }) : null;
  let portrait = await imprimer(corps.portrait, { orientation: 'portrait' });

  const calculer = (lecture) => {
    const pages = {};
    for (const [cle, p] of Object.entries(lecture.pages)) pages[cle] = pagesCouverture + p;
    if (corps.paysage) pages['annexe-materiel'] = pagesCouverture + lecture.nbPages + 1;
    return pages;
  };

  let lecture = await lireMarqueurs(portrait);
  let pages = calculer(lecture);
  const attendues = corps.entrees.filter((e) => e.cle && e.cle !== 'annexe-materiel').map((e) => e.cle);
  const manquantes = attendues.filter((c) => !(c in lecture.pages));
  if (manquantes.length) {
    // Moteur d'impression sans liens : le sommaire resterait faux. On le dit
    // plutôt que de livrer des numéros inventés.
    throw new Error(`Repérage des pages impossible (${manquantes.length} titre(s)). Le moteur d'impression n'a pas conservé les liens.`);
  }

  for (let essai = 0; essai < 3; essai += 1) {
    corps = construireHtmlCorps({ datas, config, assets, photosParVisite, pages });
    portrait = await imprimer(corps.portrait, { orientation: 'portrait' });
    lecture = await lireMarqueurs(portrait);
    const verif = calculer(lecture);
    if (memesPages(verif, pages)) break;
    pages = verif;
  }

  const v = datas[0].visite || {};
  const sites = [...new Set(datas.map((d) => d.visite?.nom_site).filter(Boolean))];
  const titre = [v.nom_client, sites.length === 1 ? sites[0] : `${sites.length} sites`].filter(Boolean).join(' — ');
  const sousTitre = String(config.titreCouverture || '').trim() || 'Rapport de visite technique';
  const pied = [
    config.chrono ? ['Nos réf.', config.chrono] : null,
    ['Site', sites.length === 1 ? [sites[0], datas.length === 1 ? (v.nom_local || '') : ''].filter(Boolean).join(' — ') : `${sites.length} sites`],
    ['Objet', sousTitre],
  ];

  const octets = await assemblerRapport({
    couverture, portrait, paysage, polices, spirale,
    entete: {
      titre,
      sousTitre: datas.length === 1 && v.date_visite ? `Visite du ${dateLongue(v.date_visite)}` : sousTitre,
      pied,
      reperes: corps.entrees.filter((e) => e.cle && pages[e.cle]).map((e) => ({ page: pages[e.cle], num: e.num, titre: e.titre, enHaut: e.cle === 'annexe-materiel' ? true : lecture.enHaut?.[e.cle] })).sort((a, b) => a.page - b.page),
    },
    pagesCles: pages,
    metadonnees: { titre: `${titre} — ${sousTitre}`, sujet: config.chrono ? `Référence ${config.chrono}` : sousTitre },
    base64,
  });
  return { octets, pages, entrees: corps.entrees, plans: corps.plans };
}
