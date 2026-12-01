/**
 * Rapport « mis en forme » — export Android (expo-print + pdf-lib).
 *
 * Aucune IA, aucun réseau : le gabarit premiumTemplate.js est imprimé par la
 * WebView, puis premiumPdf.js assemble et pagine. Fonctionne pour toutes les
 * trames déclarées dans trameRegistry.js.
 */
import * as FileSystem from 'expo-file-system';
import * as Print from 'expo-print';
import * as ImageManipulator from 'expo-image-manipulator';
import { Asset } from 'expo-asset';
import { genererRapportPremium } from './premiumPipeline.js';
import { dossierRapportsClientMetra, dossierRapportsSiteMetra } from '../metraStorage.js';

const MIME_PDF = 'application/pdf';

const ASSETS = Object.freeze({
  regular: require('../assets/report/premium/PTSans-Regular.ttf'),
  bold: require('../assets/report/premium/PTSans-Bold.ttf'),
  narrow: require('../assets/report/premium/PTSansNarrow-Regular.ttf'),
  narrowBold: require('../assets/report/premium/PTSansNarrow-Bold.ttf'),
  logo: require('../assets/report/premium/logo-es-hd.png'),
  spirale: require('../assets/report/premium/spirale-es.png'),
  metiers: [
    require('../assets/report/premium/metier-coproprietes.png'),
    require('../assets/report/premium/metier-bailleurs.png'),
    require('../assets/report/premium/metier-collectivites.png'),
    require('../assets/report/premium/metier-tertiaire.png'),
  ],
  opqibi: require('../assets/report/premium/label-opqibi.png'),
  afaq: require('../assets/report/premium/label-afaq.png'),
  cover: require('../assets/report/cover-building.png'),
});

// Dimensions A4 en points pour expo-print (72 dpi).
const A4 = { portrait: { width: 595, height: 842 }, landscape: { width: 842, height: 595 } };

async function lireAssetBase64(moduleId) {
  const asset = Asset.fromModule(moduleId);
  if (!asset.localUri) await asset.downloadAsync();
  const uri = asset.localUri || asset.uri;
  if (!/^(file|content):\/\//i.test(String(uri || ''))) throw new Error('Ressource du rapport introuvable sur l’appareil.');
  return FileSystem.readAsStringAsync(uri, { encoding: FileSystem.EncodingType.Base64 });
}

async function chargerRessources() {
  const [regular, bold, narrow, narrowBold, logo, spirale, opqibi, afaq, cover, ...metiers] = await Promise.all([
    ASSETS.regular, ASSETS.bold, ASSETS.narrow, ASSETS.narrowBold, ASSETS.logo, ASSETS.spirale,
    ASSETS.opqibi, ASSETS.afaq, ASSETS.cover, ...ASSETS.metiers,
  ].map(lireAssetBase64));
  const ttf = (b) => `data:font/ttf;base64,${b}`;
  const png = (b) => `data:image/png;base64,${b}`;
  return {
    assets: {
      fonts: { regular: ttf(regular), bold: ttf(bold), narrow: ttf(narrow), narrowBold: ttf(narrowBold) },
      logo: png(logo),
      spirale: png(spirale),
      metiers: metiers.map(png),
      labels: [png(opqibi), png(afaq)],
      coverStandard: png(cover),
    },
    polices: { regular, bold },
    spirale,
  };
}

async function imageJpeg(uri, largeur, qualite) {
  if (!uri) return null;
  try {
    const r = await ImageManipulator.manipulateAsync(uri, [{ resize: { width: largeur } }], {
      compress: qualite, format: ImageManipulator.SaveFormat.JPEG, base64: true,
    });
    return r.base64 ? `data:image/jpeg;base64,${r.base64}` : null;
  } catch {
    return null;
  }
}

/** Les réglages de l'écran « Mise en page » (masquer, ordonner, renommer) restent valables. */
function appliquerMiseEnPage(datas, layout = {}) {
  return (datas || []).map((data) => {
    const sections = (data.sections || [])
      .map((section, index) => {
        const ov = layout.sections?.[`${data.visite.id}||${section.panelId}`] || {};
        if (ov.visible === false) return null;
        const ordre = Number.isFinite(Number(ov.ordre)) ? Number(ov.ordre) : index;
        return { section: { ...section, title: ov.title ?? section.title }, ordre };
      })
      .filter(Boolean)
      .sort((a, b) => a.ordre - b.ordre)
      .map((x) => x.section);
    return { ...data, sections };
  });
}

async function preparerPhotos(datas, photosConfig = [], inclure = true) {
  const parVisite = new Map();
  if (!inclure) return parVisite;
  const ids = new Set(datas.map((d) => d.visite.id));
  const retenues = (photosConfig || []).filter((p) => p.include !== false && ids.has(p.visiteId)).sort((a, b) => a.ordre - b.ordre);
  for (const p of retenues) {
    const src = await imageJpeg(p.uri, 1500, 0.8);
    if (!src) continue;
    if (!parVisite.has(p.visiteId)) parVisite.set(p.visiteId, []);
    parVisite.get(p.visiteId).push({ src, label: p.label || '', size: p.size || 'medium' });
  }
  return parVisite;
}

async function imprimer(html, { orientation }) {
  const { width, height } = A4[orientation === 'landscape' ? 'landscape' : 'portrait'];
  const r = await Print.printToFileAsync({ html, width, height, base64: true });
  FileSystem.deleteAsync(r.uri, { idempotent: true }).catch(() => {});
  if (!r.base64) throw new Error('Impression PDF vide.');
  return r.base64;
}

function nomFichier(datas, config) {
  const v = datas[0]?.visite || {};
  const sites = [...new Set(datas.map((d) => d.visite?.nom_site).filter(Boolean))];
  const brut = [config.chrono, v.nom_client, sites.length === 1 ? sites[0] : `${sites.length} sites`, 'Rapport de visite']
    .filter(Boolean).join(' - ');
  return `${brut.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\w .\-]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 120)}.pdf`;
}

async function exporterUn({ datas, config, photosConfig, dossier }) {
  const res = await chargerRessources();
  const datasMisesEnPage = appliquerMiseEnPage(datas, config.layout);
  const cover = config.coverUri ? await imageJpeg(config.coverUri, 1800, 0.85) : null;
  const photosParVisite = await preparerPhotos(datas, photosConfig, config.photos !== false);
  const cfg = { ...config, titreCouverture: config.objet };

  const { octets } = await genererRapportPremium({
    datas: datasMisesEnPage,
    config: cfg,
    assets: { ...res.assets, cover: cover || res.assets.coverStandard },
    photosParVisite,
    imprimer,
    polices: res.polices,
    spirale: res.spirale,
    base64: true,
  });

  const nom = nomFichier(datas, config);
  const uri = await FileSystem.StorageAccessFramework.createFileAsync(dossier, nom.replace(/\.pdf$/, ''), MIME_PDF);
  await FileSystem.writeAsStringAsync(uri, octets, { encoding: FileSystem.EncodingType.Base64 });
  return { format: 'premium', uri, nom };
}

export async function exporterRapportPremium({ datas, config, photosConfig, dossierUri = null }) {
  const clientNom = datas?.[0]?.visite?.nom_client || 'Client';
  const dossier = dossierUri || await dossierRapportsClientMetra(clientNom);
  if (!dossier) return { annule: true };
  return { annule: false, ...(await exporterUn({ datas, config, photosConfig, dossier })) };
}

export async function exporterRapportsPremiumParSite({ datas, config, photosConfig, dossiersParSite = true }) {
  const clientNom = datas?.[0]?.visite?.nom_client || 'Client';
  const dossierClient = await dossierRapportsClientMetra(clientNom);
  if (!dossierClient) return { annule: true, resultats: [] };
  const groupes = new Map();
  for (const data of datas) {
    const key = data.visite.site_id || data.visite.nom_site || data.visite.id;
    if (!groupes.has(key)) groupes.set(key, []);
    groupes.get(key).push(data);
  }
  const resultats = [];
  for (const siteDatas of groupes.values()) {
    const visiteIds = new Set(siteDatas.map((d) => d.visite.id));
    const siteConfig = config.coverVisiteId && !visiteIds.has(config.coverVisiteId) ? { ...config, coverUri: null } : config;
    const dossier = dossiersParSite === false
      ? dossierClient
      : await dossierRapportsSiteMetra({ clientNom, siteNom: siteDatas[0]?.visite?.nom_site || 'Site' });
    resultats.push(await exporterRapportPremium({ datas: siteDatas, config: siteConfig, photosConfig, dossierUri: dossier }));
  }
  return { annule: false, resultats };
}
