/**
 * Rapport « PDF mis en forme » — export Android (renderer MÉTRA + pdf-lib).
 *
 * Aucune IA, aucun réseau. Même organisation que reportEditorExporter.js :
 * un document, un PDF par site ou un PDF par local, avec progression,
 * annulation et reprise des échecs. Le PDF classique n'est pas modifié.
 */
import * as FileSystem from 'expo-file-system/legacy';
import { lireOctetsFichier, ecrireOctetsFichier, fichiersBinairesDisponibles } from '../reportFileIo.js';
import { NativeModules } from 'react-native';
import { beginReportPhotoExport, endReportPhotoExport, getReportPhotoData } from '../reportPhotoCache.js';
import { choisirBudgetPdf } from '../reportPdfFragments.js';
import { printClassicHtmlToFile } from '../classicHtmlPrinter.js';
import * as ImageManipulator from 'expo-image-manipulator';
import { Asset } from 'expo-asset';
import { genererRapportPremiumAndroid } from './premiumAndroidPipeline.js';
import { appliquerMiseEnPagePremium } from './premiumTemplate.js';
import { getStatsPatrimoineSelection } from '../patrimoineDb.js';
import {
  dossierRapportsClientMetra, dossierRapportsSiteMetra, dossierRapportsLocalMetra, creerFichierSaf, creerFichierSafDepuisFichier,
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

const ASSET_NOMS = [
  'assets_report_premium_ptsansregular.ttf', 'assets_report_premium_ptsansbold.ttf',
  'assets_report_premium_ptsansnarrowregular.ttf', 'assets_report_premium_ptsansnarrowbold.ttf',
  'assets_report_premium_logoeshd.png', 'assets_report_premium_spiralees.png',
  'assets_report_premium_labelopqibi.png', 'assets_report_premium_labelafaq.png',
  'assets_report_coverbuilding.png', 'assets_report_premium_metiercoproprietes.png',
  'assets_report_premium_metierbailleurs.png', 'assets_report_premium_metiercollectivites.png',
  'assets_report_premium_metiertertiaire.png',
];
async function lireAssetBase64(moduleId, nom) {
  const local = uri => /^(file|content):\/\//i.test(String(uri || ''));
  async function lire(uri) {
    if (!local(uri)) throw new Error('URI locale indisponible');
    const data = await FileSystem.readAsStringAsync(uri, { encoding: FileSystem.EncodingType.Base64 });
    if (!data) throw new Error('Ressource vide');
    return data;
  }
  let cause;
  try {
    const asset = Asset.fromModule(moduleId);
    if (local(asset.localUri)) {
      try { return await lire(asset.localUri); } catch (error) { cause = error; }
    }
    if (!/^https?:/i.test(String(asset.uri || ''))) {
      let timer;
      try {
        const charge = await Promise.race([
          asset.downloadAsync(),
          new Promise((_, reject) => { timer = setTimeout(() => reject(new Error('Délai de chargement dépassé')), 5000); }),
        ]);
        return await lire(charge?.localUri || asset.localUri || asset.uri);
      } finally { clearTimeout(timer); }
    }
  } catch (error) { cause = error; }
  // Android release resources can be packaged as res/raw or res/drawable
  // with no readable Expo file URI. No remote download is required.
  if (typeof NativeModules.MetraPdf?.materializePremiumAsset === 'function') {
    let uri;
    try {
      uri = await NativeModules.MetraPdf.materializePremiumAsset(nom);
      return await lire(uri);
    } catch (error) { cause = error; }
    finally { if (uri) await FileSystem.deleteAsync(uri, { idempotent: true }).catch(() => {}); }
  }
  throw new Error('Ressource premium illisible : ' + nom + ' (' + String(cause?.message || cause || 'introuvable') + ')');
}

let ressourcesEnCache = null;
async function chargerRessources(config) {
  if (ressourcesEnCache) return ressourcesEnCache;
  const modules = [ASSETS.regular, ASSETS.bold, ASSETS.narrow, ASSETS.narrowBold, ASSETS.logo, ASSETS.spirale,
    ASSETS.opqibi, ASSETS.afaq, ASSETS.cover, ...ASSETS.metiers];
  const values = [];
  for (let i = 0; i < modules.length; i++) {
    verifierAnnulation(config);
    progression(config, 'Ressources graphiques', i + 1, modules.length);
    values.push(await lireAssetBase64(modules[i], ASSET_NOMS[i]));
  }
  const [regular, bold, narrow, narrowBold, logo, spirale, opqibi, afaq, cover, ...metiers] = values;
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
    try { return r.base64 ? `data:image/jpeg;base64,${r.base64}` : null; }
    finally { if (r.uri && r.uri !== uri) await FileSystem.deleteAsync(r.uri, { idempotent: true }).catch(() => {}); }
  } catch {
    return null;
  }
}

// Read the same aggregate data source and scope as the classical PDF.
async function chargerPatrimoinePremium(datas, config) {
  if (!config.patrimoine) return null;
  const clientId = datas[0]?.visite?.client_id;
  if (!clientId) throw new Error('Client absent : synthèse du patrimoine impossible.');
  const siteIds = [...new Set(datas.map(d => d.visite?.site_id).filter(Boolean))];
  const installationIds = [...new Set(datas.map(d => d.visite?.installation_id).filter(Boolean))];
  const scope = config.patrimoineScope === 'locals' && installationIds.length ? 'locals' : 'sites';
  const stats = await getStatsPatrimoineSelection({ clientId, siteIds, installationIds, scope });
  const noms = new Map(datas.map(d => [d.visite.site_id, d.visite.nom_site || 'Site']));
  return {
    scope, totals: stats.totals || {},
    locaux: scope === 'locals' ? [...new Set(datas.map(d => d.visite?.nom_local).filter(Boolean))].join(' · ') : '',
    rows: [...(stats.stats || new Map()).entries()].map(([id, s]) => ({
      nom: noms.get(id) || 'Site', reserves: s.reserves, equipements: s.equipements,
    })),
  };
}

// Read the signature of this specific visit using the existing renderer.
async function chargerSignaturesPremium(datas, config) {
  const { lireSignatureVisite, signatureHtml } = require('../visitSignature.js');
  const result = [];
  for (const d of datas) {
    verifierAnnulation(config);
    const sig = await lireSignatureVisite(d.visite.id);
    const site = [d.visite.nom_site, d.visite.nom_local].filter(Boolean).join(' — ');
    result.push({ ...d, signatureRapportHtml: sig ? signatureHtml(sig, { output: 'pdf', site }) : '' });
  }
  return result;
}

function selectionPhotos(datas, photosConfig = [], inclure) {
  const parVisite = new Map();
  if (!inclure) return parVisite;
  const ids = new Set(datas.map(d => d.visite.id));
  const retenues = (photosConfig || []).filter(p => p.include !== false && p.exportAllowed !== false && ids.has(p.visiteId))
    .sort((a, b) => a.ordre - b.ordre);
  const uniques = new Set();
  for (const p of retenues) {
    if (!p.id || uniques.has(p.id)) throw new Error('Identité de photo absente ou répétée : ' + (p.id || '?'));
    uniques.add(p.id);
    if (!parVisite.has(p.visiteId)) parVisite.set(p.visiteId, []);
    parVisite.get(p.visiteId).push(p);
  }
  return parVisite;
}

async function preparerPhoto(p) {
  try {
    const src = await getReportPhotoData(p.uri, p.size);
    if (src && String(src).startsWith('data:image/')) return src;
  } catch (error) {
    throw new Error('Photo du rapport illisible : ' + (p.label || p.id) + ' (' + String(error?.message || error) + ')');
  }
  throw new Error('Photo du rapport illisible : ' + (p.label || p.id));
}

function imprimeur(config, diagnostic = () => {}, nativeMetrics = { nativePrintCalls: 0, nativePrintRetries: 0 }) {
  let printJob = 0;
  return async (html, { orientation }) => {
    verifierAnnulation(config);
    const job = ++printJob;
    const started = Date.now();
    const trace = (phase, details = {}) => {
      try { diagnostic({ phase, printJob: job, ...nativeMetrics, jobElapsedMs: Date.now() - started, ...details }); } catch {}
    };
    const { width, height } = A4[orientation === 'landscape' ? 'landscape' : 'portrait'];
    let r;
    let phase = 'print';
    try {
      trace('print-start');
      // Reuse the already qualified owner of the native WebView lifecycle.
      // A retry is internal to that owner and precedes any read/append here.
      r = await printClassicHtmlToFile({ html, width, height, base64: false }, {
        shouldCancel: () => Boolean(config?.shouldCancel?.()),
        onAttempt: (event) => {
          if (event.event === 'start') nativeMetrics.nativePrintCalls++;
          if (event.event === 'retry') nativeMetrics.nativePrintRetries++;
          trace('native-' + event.event, { attempt: event.attempt, ...(event.code ? { code: event.code } : {}) });
        },
      });
      trace('print-finish');
      verifierAnnulation(config);
      if (!r?.uri) throw new Error('Impression PDF vide.');
      phase = 'read';
      trace('read-start');
      const octets = await lireOctetsFichier(r.uri);
      trace('read-finish', { bytes: octets.length });
      verifierAnnulation(config);
      return octets;
    } catch (error) {
      trace(phase + '-error', { code: error?.code || 'METRA_REPORT_FAILED' });
      throw error;
    } finally { if (r?.uri) await FileSystem.deleteAsync(r.uri, { idempotent: true }).catch(() => {}); }
  };
}

async function enregistrerPdf(dossier, nom, octets, config) {
  verifierAnnulation(config);
  const uri = FileSystem.cacheDirectory + 'metra-premium-' + Date.now() + '-' + Math.random().toString(36).slice(2) + '.pdf';
  try {
    if (typeof octets === 'string') {
      await FileSystem.writeAsStringAsync(uri, octets, { encoding: FileSystem.EncodingType.Base64 });
    } else {
      if (!fichiersBinairesDisponibles()) throw new Error('Écriture binaire du PDF indisponible sur cet appareil.');
      await ecrireOctetsFichier(uri, octets);
    }
    const info = await FileSystem.getInfoAsync(uri, { size: true });
    if (!info.exists || !info.size) throw new Error('PDF temporaire incomplet.');
    verifierAnnulation(config);
    if (typeof NativeModules.MetraPdf?.copyReportToDocument === 'function') {
      return await creerFichierSafDepuisFichier(dossier, nom, MIME_PDF, uri,
        (source, dest) => NativeModules.MetraPdf.copyReportToDocument(source, dest));
    }
    const base64 = await FileSystem.readAsStringAsync(uri, { encoding: FileSystem.EncodingType.Base64 });
    verifierAnnulation(config);
    return await creerFichierSaf(dossier, nom, MIME_PDF, base64);
  } finally { await FileSystem.deleteAsync(uri, { idempotent: true }).catch(() => {}); }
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
  beginReportPhotoExport();
  try {
    progression(config, 'Préparation du rapport mis en forme');
    const res = await chargerRessources(config);
    const datasMisesEnPage = await chargerSignaturesPremium(appliquerMiseEnPagePremium(datas, config.layout), config);
    const patrimoineData = await chargerPatrimoinePremium(datas, config);
    verifierAnnulation(config);
    const cover = config.coverUri ? await imageJpeg(config.coverUri, 1800, 0.85) : null;
    if (config.coverUri && !cover) throw new Error('La photo de couverture sélectionnée est illisible. Choisir une autre image.');
    const photosParVisite = selectionPhotos(datas, photosConfig, config.photos !== false);
    let profile = {};
    try { profile = await NativeModules.MetraPdf?.reportMemoryProfile?.() || {}; } catch {}
    // Same measured memory tiers as the classic renderer. Low-RAM/unknown
    // devices keep eight; capable tablets avoid needless repeated print jobs.
    const budget = choisirBudgetPdf(profile);
    const nativeMetrics = { nativePrintCalls: 0, nativePrintRetries: 0 };
    const diagnostic = metrics => console.log('METRA_REPORT_PROGRESS ' + JSON.stringify({ style: 'premium', budget, ...nativeMetrics, ...metrics }));
    const resultat = await genererRapportPremiumAndroid({
      datas: datasMisesEnPage,
      config: { ...config, titreCouverture: config.objet, patrimoineData },
      assets: { ...res.assets, cover: cover || res.assets.coverStandard },
      photosParVisite,
      imprimer: imprimeur(config, diagnostic, nativeMetrics),
      preparerPhoto,
      polices: res.polices,
      spirale: res.spirale,
      budgetPhotos: budget,
      verifierAnnulation: () => verifierAnnulation(config),
      progression: (phase, done, total) => progression(config, phase, done, total),
      diagnostic,
    });
    verifierAnnulation(config);
    progression(config, 'Enregistrement du PDF');
    const nom = nomFichier(datas, config);
    const uri = await enregistrerPdf(dossier, nom, resultat.octets, config);
    console.log('METRA_REPORT_METRICS ' + JSON.stringify({
      style: 'premium', ...resultat.metrics, ...nativeMetrics,
      visits: datas.length, photos: resultat.photosPreparees, printJobs: resultat.impressions, markers: resultat.modeMarqueurs, budget,
    }));
    progression(config, 'Terminé', 1, 1);
    return { format: 'pdf', uri, nom: nom + '.pdf' };
  } finally { endReportPhotoExport(); }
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
      if (!dossier) throw new Error('Dossier du rapport inaccessible ou non autorisé.');
      const resultat = await exporterRapportPremium({ datas: groupe, config: configDoc, photosConfig, dossierUri: dossier });
      if (resultat.annule) return { annule: false, interrompu: true, resultats, erreurs };
      resultats.push(resultat);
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
