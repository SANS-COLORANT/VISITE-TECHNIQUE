/**
 * Rapport « PDF mis en forme » — export Android (expo-print + pdf-lib).
 *
 * Aucune IA, aucun réseau. Même organisation que reportEditorExporter.js :
 * un document, un PDF par site ou un PDF par local, avec progression,
 * annulation et reprise des échecs. Le PDF classique n'est pas modifié.
 */
import * as FileSystem from 'expo-file-system/legacy';
import * as Print from 'expo-print';
import * as ImageManipulator from 'expo-image-manipulator';
import { Asset } from 'expo-asset';
import { genererRapportPremium } from './premiumPipeline.js';
import {
  dossierRapportsClientMetra, dossierRapportsSiteMetra, dossierRapportsLocalMetra, creerFichierSaf,
} from '../metraStorage.js';

const MIME_PDF = 'application/pdf';

const ASSETS = Object.freeze({
  regular: require('../assets/report/premium/PTSans-Regular.ttf'),
  bold: require('../assets/report/premium/PTSans-Bold.ttf'),
  narrow: require('../assets/report/premium/PTSansNarrow-Regular.ttf'),
  narrowBold: require('../assets/report/premium/PTSansNarrow-Bold.ttf'),
  logo: require('../assets/report/premium/logo-es-hd.png'),
  spirale: require('../assets/report/premium/spirale-es.png'),
  opqibi: require('../assets/report/premium/label-opqibi.png'),
  afaq: require('../assets/report/premium/label-afaq.png'),
  cover: require('../assets/report/cover-building.png'),
  metiers: [
    require('../assets/report/premium/metier-coproprietes.png'),
    require('../assets/report/premium/metier-bailleurs.png'),
    require('../assets/report/premium/metier-collectivites.png'),
    require('../assets/report/premium/metier-tertiaire.png'),
  ],
});

// Dimensions A4 en points pour expo-print (72 dpi).
const A4 = { portrait: { width: 595, height: 842 }, landscape: { width: 842, height: 595 } };

function verifierAnnulation(config) {
  if (config?.shouldCancel?.()) {
    throw Object.assign(new Error('Génération annulée. Aucun PDF incomplet enregistré.'), { code: 'METRA_REPORT_CANCELLED' });
  }
}

function progression(config, phase, done = 0, total = 1) {
  try { config?.onReportProgress?.({ phase, done, total }); } catch {}
}

async function lireAssetBase64(moduleId) {
  const asset = Asset.fromModule(moduleId);
  if (!asset.localUri) await asset.downloadAsync();
  const uri = asset.localUri || asset.uri;
  if (!/^(file|content):\/\//i.test(String(uri || ''))) throw new Error('Ressource du rapport introuvable sur l’appareil.');
  return FileSystem.readAsStringAsync(uri, { encoding: FileSystem.EncodingType.Base64 });
}

let ressourcesEnCache = null;
async function chargerRessources() {
  if (ressourcesEnCache) return ressourcesEnCache;
  const [regular, bold, narrow, narrowBold, logo, spirale, opqibi, afaq, cover, ...metiers] = await Promise.all([
    ASSETS.regular, ASSETS.bold, ASSETS.narrow, ASSETS.narrowBold, ASSETS.logo, ASSETS.spirale,
    ASSETS.opqibi, ASSETS.afaq, ASSETS.cover, ...ASSETS.metiers,
  ].map(lireAssetBase64));
  const ttf = (b) => `data:font/ttf;base64,${b}`;
  const png = (b) => `data:image/png;base64,${b}`;
  ressourcesEnCache = {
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
  return ressourcesEnCache;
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
        const ov = layout?.sections?.[`${data.visite.id}||${section.panelId}`] || {};
        if (ov.visible === false) return null;
        const ordre = Number.isFinite(Number(ov.ordre)) ? Number(ov.ordre) : index;
        return { section: { ...section, title: ov.title ?? section.title }, ordre };
      })
      .filter(Boolean)
      .sort((a, b) => a.ordre - b.ordre)
      .map((x) => x.section);
    return {
      ...data,
      sections,
      remarques: data.remarques || [],
      materiel: data.materiel || [],
      note: data.note || '',
    };
  });
}

async function preparerPhotos(datas, photosConfig = [], inclure, config) {
  const parVisite = new Map();
  if (!inclure) return parVisite;
  const ids = new Set(datas.map((d) => d.visite.id));
  const retenues = (photosConfig || []).filter((p) => p.include !== false && ids.has(p.visiteId)).sort((a, b) => a.ordre - b.ordre);
  let n = 0;
  for (const p of retenues) {
    verifierAnnulation(config);
    n += 1;
    progression(config, 'Préparation des photos', n, retenues.length);
    let src = null;
    try {
      // Cache privé des photos de rapport (déjà préparé par l'écran Rapport).
      src = await require('../reportPhotoCache.js').getReportPhotoData(p.uri, p.size === 'large' || p.size === 'full' ? 'large' : 'medium');
    } catch {}
    if (!src || !String(src).startsWith('data:')) src = await imageJpeg(p.uri, 1500, 0.8);
    if (!src) continue;
    if (!parVisite.has(p.visiteId)) parVisite.set(p.visiteId, []);
    parVisite.get(p.visiteId).push({ src, label: p.label || '', size: p.size || 'medium' });
  }
  return parVisite;
}

function imprimeur(config) {
  let n = 0;
  return async (html, { orientation }) => {
    verifierAnnulation(config);
    n += 1;
    progression(config, 'Mise en page du PDF', n, 4);
    const { width, height } = A4[orientation === 'landscape' ? 'landscape' : 'portrait'];
    const r = await Print.printToFileAsync({ html, width, height, base64: true });
    FileSystem.deleteAsync(r.uri, { idempotent: true }).catch(() => {});
    if (!r.base64) throw new Error('Impression PDF vide.');
    return r.base64;
  };
}

function nomFichier(datas, config) {
  const v = datas[0]?.visite || {};
  const sites = [...new Set(datas.map((d) => d.visite?.nom_site).filter(Boolean))];
  const locaux = [...new Set(datas.map((d) => d.visite?.nom_local).filter(Boolean))];
  const lieu = sites.length === 1 ? [sites[0], datas.length === 1 || locaux.length === 1 ? locaux[0] : ''].filter(Boolean).join(' ') : `${sites.length} sites`;
  const brut = [config.chrono, v.nom_client, lieu, 'Rapport mis en forme'].filter(Boolean).join(' - ');
  return brut.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\w .\-]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 120);
}

async function exporterUn({ datas, config, photosConfig, dossier }) {
  verifierAnnulation(config);
  progression(config, 'Préparation du rapport mis en forme');
  const res = await chargerRessources();
  const datasMisesEnPage = appliquerMiseEnPage(datas, config.layout);
  const cover = config.coverUri ? await imageJpeg(config.coverUri, 1800, 0.85) : null;
  const photosParVisite = await preparerPhotos(datas, photosConfig, config.photos !== false, config);

  const { octets } = await genererRapportPremium({
    datas: datasMisesEnPage,
    config: { ...config, titreCouverture: config.objet },
    assets: { ...res.assets, cover: cover || res.assets.coverStandard },
    photosParVisite,
    imprimer: imprimeur(config),
    polices: res.polices,
    spirale: res.spirale,
    base64: true,
  });
  verifierAnnulation(config);
  progression(config, 'Enregistrement du PDF');
  const nom = nomFichier(datas, config);
  const uri = await creerFichierSaf(dossier, nom, MIME_PDF, octets);
  return { format: 'pdf', uri, nom: `${nom}.pdf` };
}

export async function exporterRapportPremium({ datas, config, photosConfig, dossierUri = null }) {
  verifierAnnulation(config);
  const clientNom = datas?.[0]?.visite?.nom_client || 'Client';
  const clientId = datas?.[0]?.visite?.client_id || null;
  const dossier = dossierUri || await dossierRapportsClientMetra(clientNom, clientId);
  if (!dossier) return { annule: true };
  return { annule: false, ...(await exporterUn({ datas, config, photosConfig, dossier })) };
}

async function exporterParGroupes({ groupes, config, photosConfig, dossierPour }) {
  const resultats = [];
  const erreurs = [];
  let numero = 0;
  for (const groupe of groupes) {
    if (config.shouldCancel?.()) break;
    numero += 1;
    const ids = new Set(groupe.map((d) => d.visite.id));
    const configDoc = {
      ...(config.coverVisiteId && !ids.has(config.coverVisiteId) ? { ...config, coverUri: null, coverVisiteId: null } : config),
      onReportProgress: groupes.length > 1 && config.onReportProgress
        ? (d) => config.onReportProgress({ ...d, doc: numero, docs: groupes.length }) : config.onReportProgress,
    };
    try {
      const dossier = await dossierPour(groupe);
      resultats.push(await exporterRapportPremium({ datas: groupe, config: configDoc, photosConfig, dossierUri: dossier }));
    } catch (e) {
      if (e?.code === 'METRA_REPORT_CANCELLED') return { annule: false, interrompu: true, resultats, erreurs };
      erreurs.push({
        visiteIds: groupe.map((d) => d.visite.id),
        siteNom: groupe[0]?.visite?.nom_site || '',
        localNom: groupe[0]?.visite?.nom_local || '',
        message: String(e?.message || e),
      });
    }
  }
  return { annule: false, interrompu: Boolean(config.shouldCancel?.()), resultats, erreurs };
}

function grouper(datas, cle) {
  const map = new Map();
  for (const d of datas || []) {
    const k = cle(d);
    if (!map.has(k)) map.set(k, []);
    map.get(k).push(d);
  }
  return [...map.values()];
}

export async function exporterRapportsPremiumParSite({ datas, config, photosConfig, dossiersParSite = true }) {
  const v0 = datas?.[0]?.visite || {};
  const clientNom = v0.nom_client || 'Client';
  const clientId = v0.client_id || null;
  const dossierClient = await dossierRapportsClientMetra(clientNom, clientId);
  if (!dossierClient) return { annule: true, resultats: [] };
  return exporterParGroupes({
    groupes: grouper(datas, (d) => d.visite.site_id || d.visite.nom_site || d.visite.id),
    config,
    photosConfig,
    dossierPour: (g) => (dossiersParSite === false ? dossierClient
      : dossierRapportsSiteMetra({ clientNom, siteNom: g[0]?.visite?.nom_site || 'Site', clientId, siteId: g[0]?.visite?.site_id })),
  });
}

export async function exporterRapportsPremiumParLocal({ datas, config, photosConfig, dossiersParLocal = true }) {
  const v0 = datas?.[0]?.visite || {};
  const clientNom = v0.nom_client || 'Client';
  const clientId = v0.client_id || null;
  const dossierClient = await dossierRapportsClientMetra(clientNom, clientId);
  if (!dossierClient) return { annule: true, resultats: [] };
  return exporterParGroupes({
    groupes: grouper(datas, (d) => d.visite?.installation_id || `visite:${d.visite?.id}`),
    config,
    photosConfig,
    dossierPour: (g) => (dossiersParLocal === false ? dossierClient
      : dossierRapportsLocalMetra({
        clientNom, siteNom: g[0]?.visite?.nom_site || 'Site',
        localNom: g[0]?.visite?.nom_local || g[0]?.visite?.type_local || 'Visite non rattachée',
        clientId, siteId: g[0]?.visite?.site_id, localId: g[0]?.visite?.installation_id,
      })),
  });
}
