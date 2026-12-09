/** Capture photo native Android + stockage durable et nommage métier. */

import React, { useState, useCallback, useEffect, useRef } from 'react';
import { TouchableOpacity, Text, Alert, View, Modal, useWindowDimensions } from 'react-native';
import * as FileSystem from 'expo-file-system/legacy';
import * as ImageManipulator from 'expo-image-manipulator';
import { ajouterPhoto, remplacerPhoto } from './db.js';
import { upsertRemarquePrescription } from './remarkDb.js';
import { openAppDatabase } from './database/index.js';
import { supprimerPhotoComplete } from './photoDb.js';
import { copierPhotoDansDocuments, supprimerCopiePhotoDocuments } from './photoDocumentsStorage.js';
import { styles, COLORS, FONTS } from './styles.js';
import { BottomSheet } from './VisitKit.js';
import { PhotoGalleryImportSheet } from './PhotoGalleryImportSheet.js';
import { choisirPhotoDansGalerie, compresserPhotoDeGalerie, nettoyerPhotoTemporaireGalerie } from './photoGalleryImport.js';
import { createId } from './database/ids.js';
import { CvcIcon } from './MetraCvcIcons.js';
import { confirmerPhotoJournalisee, journaliserPhotoEnAttente } from './photoPersistenceJournal.js';
import { forgetPhotoVariants, preparePhotoVariants } from './photoVariantCache.js';
import { PhotoVariantImage } from './PhotoVariantImage.js';
import { beginExternalSave, endExternalSave } from './saveActivity.js';
import { launchMetraCamera, prewarmCameraRuntime } from './cameraRuntime.js';
import { prewarmPhotoCaptureContext } from './photoCaptureContext.js';
import { segmentNomFichierLisible } from './photoFileName.js';
import { loadVisitPhotos, peekVisitPhotos, removeRuntimePhoto, replaceRuntimePhoto, subscribeVisitPhotos, upsertRuntimePhoto } from './photoRuntimeCache.js';
import { feedback, hapticTick } from './fieldFeedback.js';

function typePhotoDepuisEntite(entiteKey) {
  const type = String(entiteKey || '').split('||')[0];
  return ({
    remarque: 'Reserve', materiel: 'Equipement', equipement: 'Equipement',
    reseau: 'Reseau', reseau_site: 'Reseau', compteur: 'Compteur', compteur_site: 'Compteur',
  })[type] || 'Photo';
}

function estCleControle(entiteKey) {
  const cle = String(entiteKey || '');
  if (!cle.includes('||')) return false;
  const prefixe = cle.split('||')[0];
  return prefixe.startsWith('conf-');
}

function horodatagePhoto(date = new Date()) {
  const p = (n) => String(n).padStart(2, '0');
  return {
    date: `${p(date.getDate())}${p(date.getMonth() + 1)}${date.getFullYear()}`,
    heure: `${p(date.getHours())}${p(date.getMinutes())}${p(date.getSeconds())}`,
  };
}

function segmentNomPhoto(valeur = '', fallback = 'Photo') {
  return segmentNomFichierLisible(valeur, fallback, 80);
}

function libelleCaissonVmc(index, nom) {
  const base = `Caisson n°${index}`;
  const brut = String(nom || '').trim();
  if (!brut || new RegExp(`^Caisson(?: n°)? ${index}$`, 'i').test(brut)) return base;
  return `${base} - ${brut}`;
}

async function clePhotoCanoniqueVmc(visiteId, entiteKey) {
  const cle = String(entiteKey || '').trim();
  if (!cle.startsWith('remarque||')) return cle;
  const remarqueId = cle.slice('remarque||'.length);
  if (!remarqueId) return cle;
  try {
    const db = await openAppDatabase();
    const remarque = await db.getFirstAsync(
      `SELECT controle_key FROM remarques WHERE visite_id=? AND id=? LIMIT 1`,
      [visiteId, remarqueId]
    );
    const controleKey = String(remarque?.controle_key || '').trim();
    // Une réserve VMC et son contrôle partagent la même preuve photo. On garde
    // le contrôle comme rattachement canonique pour que l'image ne disparaisse
    // jamais si l'avis repasse ensuite de N.S à S.
    if (/^vmc-c\d+\./.test(controleKey)) return controleKey;
  } catch {}
  return cle;
}

async function libellePhotoMetier(visiteId, entiteKey, label) {
  const libelleInitial = String(label || typePhotoDepuisEntite(entiteKey) || 'Photo').trim() || 'Photo';
  const sectionCode = String(entiteKey || '').split('||')[0];
  const matchVmc = sectionCode.match(/^vmc-c(\d+)\./);
  if (!matchVmc) return libelleInitial;

  // Si le libellé est déjà qualifié par un caisson (ex. depuis la carte Réserve),
  // on le conserve tel quel afin de ne jamais créer « Caisson n°1 · Caisson n°1 … ».
  if (/^Caisson n°\d+(?:\s*-\s*[^·]+)?\s*·/i.test(libelleInitial)) return libelleInitial;

  const index = Number(matchVmc[1]);
  let nomCaisson = '';
  try {
    const db = await openAppDatabase();
    const row = await db.getFirstAsync(
      `SELECT valeur FROM champs_visite WHERE visite_id=? AND section_code='vmc.config' AND cle=?`,
      [visiteId, `caisson_${index}_nom`]
    );
    nomCaisson = String(row?.valeur || '').trim();
  } catch {}

  return `${libelleCaissonVmc(index, nomCaisson)} · ${libelleInitial}`;
}

// Capture rapide : l'appareil photo rend le fichier brut sans le réencoder
// (qualité 1 = simple copie côté natif, retour quasi immédiat). La photo est
// ensuite réduite (2560 px max, JPEG 0,6 : poids comparable à avant) en
// arrière-plan, hors du chemin visuel, avant d'être rangée dans la visite.
const CAPTURE_MAX_PX = 2560;
const CAPTURE_JPEG = 0.6;
const capturesBrutes = new Map();

export async function compacterCapture(uri) {
  const dims = capturesBrutes.get(uri);
  if (!dims) return uri;
  capturesBrutes.delete(uri);
  try {
    const w = Number(dims.width || 0); const h = Number(dims.height || 0);
    const actions = w >= h
      ? (w > CAPTURE_MAX_PX ? [{ resize: { width: CAPTURE_MAX_PX } }] : [])
      : (h > CAPTURE_MAX_PX ? [{ resize: { height: CAPTURE_MAX_PX } }] : []);
    const out = await ImageManipulator.manipulateAsync(uri, actions, { compress: CAPTURE_JPEG, format: ImageManipulator.SaveFormat.JPEG });
    if (!out?.uri) return uri;
    // Le brut peut encore être lu (OCR du Mode Photo) : suppression différée.
    if (FileSystem.cacheDirectory && String(uri).startsWith(FileSystem.cacheDirectory)) {
      setTimeout(() => { FileSystem.deleteAsync(uri, { idempotent: true }).catch(() => {}); }, 90000);
    }
    return out.uri;
  } catch (e) {
    console.warn('Réduction photo impossible, original conservé', e);
    return uri;
  }
}

async function copierPhotoDurable(uriSource, visiteId, nom) {
  const context = await prewarmPhotoCaptureContext(visiteId);
  if (!context?.directory) throw new Error('Stockage photo METRA indisponible');
  const destination = context.directory + nom;
  const source = await compacterCapture(uriSource);
  await FileSystem.copyAsync({ from: source, to: destination });
  if (source !== uriSource) FileSystem.deleteAsync(source, { idempotent: true }).catch(() => {});
  return destination;
}

async function supprimerPhotoGeree(uri) {
  if (!uri || !FileSystem.documentDirectory || !String(uri).startsWith(`${FileSystem.documentDirectory}visite-technique/photos/`)) return;
  forgetPhotoVariants(uri).catch(() => {});
  try { await FileSystem.deleteAsync(uri, { idempotent: true }); } catch {}
}

async function preparerPhotoNommee({ visiteId, entiteKey = null, label = 'Photo', uri, titreImporte = null }) {
  if (!uri) return { uri: null, nom: null, label: null };
  const [entiteCanonique, context] = await Promise.all([
    clePhotoCanoniqueVmc(visiteId, entiteKey),
    prewarmPhotoCaptureContext(visiteId),
  ]);
  const type = typePhotoDepuisEntite(entiteCanonique);
  const labelMetier = await libellePhotoMetier(visiteId, entiteCanonique, label);
  // Avoid a filename collision when two photos are captured in the same second.
  // Limit path segments for Android's per-file name size constraint.
  const client = segmentNomPhoto(context?.clientName || context?.client, 'Client').slice(0,36);
  const site = segmentNomPhoto(context?.siteName || context?.site, 'Site').slice(0,36);
  const local = segmentNomPhoto(context?.localName || context?.local, 'Local').slice(0,36);
  const motif = titreImporte ? ' - ' + segmentNomPhoto(titreImporte).slice(0,50) : '';
  const stamp = horodatagePhoto();
  const nom = `${client} - ${site} - ${local}${motif} - ${stamp.date} - ${stamp.heure} - ${createId().slice(0,8)}.jpg`;
  const uriDurable = await copierPhotoDurable(uri, visiteId, nom);
  // La copie interne reste la source canonique pour le backup. Une seconde copie
  // est déposée dans Documents afin d'être directement visible par l'utilisateur.
  copierPhotoDansDocuments(uriDurable, nom).catch(() => null);
  // Miniature + aperçu se génèrent en arrière-plan. L'original reste la seule
  // source durable et n'est jamais chargé dans les listes si une variante existe.
  preparePhotoVariants(uriDurable).catch(() => {});
  return { uri: uriDurable, nom, label: labelMetier, entiteKey: entiteCanonique };
}

async function enregistrerPhotoNommee(args) { const photo = await preparerPhotoNommee(args); return photo.uri; }

async function prendrePhoto() {
  const result = await launchMetraCamera({ quality: 1, allowsEditing: false });
  if (result?.status === 'permission') {
    Alert.alert('Permission requise', "L'accès à l'appareil photo est nécessaire pour prendre une photo.");
    return null;
  }
  if (result?.uri) capturesBrutes.set(result.uri, { width: result.asset?.width, height: result.asset?.height });
  return result?.uri || null;
}

async function resoudreReserveDepuisControle(visiteId, controleKey, label, { create = true } = {}) {
  if (!estCleControle(controleKey)) return null;
  const db = await openAppDatabase();
  let remarque = await db.getFirstAsync(
    `SELECT * FROM remarques WHERE visite_id=? AND controle_key=? LIMIT 1`,
    [visiteId, controleKey]
  );
  if (!remarque?.id && !create) {
    return { entiteKey: controleKey, label: label || 'Réserve', needsReserve: true };
  }
  if (!remarque?.id) {
    const id = await upsertRemarquePrescription(
      visiteId,
      controleKey,
      { poste: 'Observation', prestation: String(label || 'Non conformité'), delai: null, estimatif: null },
      String(label || 'Non conformité')
    );
    remarque = { id, prestation: String(label || 'Non conformité') };
  }
  return { entiteKey: `remarque||${remarque.id}`, label: remarque.prestation || label || 'Réserve' };
}

function PhotoButton({ visiteId, entiteKey, label, style, beforeCapture, onPhotoSaved, controlPhoto = false }) {
  const { width, height } = useWindowDimensions();
  const compactPhone = Math.min(width, height) < 600;
  const [photos, setPhotos] = useState([]);
  const [photosChargees, setPhotosChargees] = useState(false);
  const [viewerVisible, setViewerVisible] = useState(false);
  const [sourceVisible,setSourceVisible] = useState(false);
  const [galerieAsset,setGalerieAsset] = useState(null);
  const [galerieBusy,setGalerieBusy] = useState(false);
  const [galerieRemplacement,setGalerieRemplacement] = useState(null);
  const [viewerHd, setViewerHd] = useState(false);
  const [index, setIndex] = useState(0);
  const canonicalKeyRef = useRef(String(entiteKey || ''));
  const legacyReserveKeyRef = useRef(null);
  const targetPromiseRef = useRef(null);
  // A second tap before the camera opens must not record the same capture twice.
  const tapCaptureRef = useRef(false);
  const estReserve = String(entiteKey || '').startsWith('remarque||');

  useEffect(() => {
    setPhotos([]);
    setPhotosChargees(false);
    setViewerVisible(false);
    setSourceVisible(false);
    setGalerieAsset(null);
    setGalerieBusy(false);
    setGalerieRemplacement(null);
    setViewerHd(false);
    setIndex(0);
    canonicalKeyRef.current = String(entiteKey || '');
    legacyReserveKeyRef.current = null;
    targetPromiseRef.current = null;
  }, [visiteId, entiteKey]);

  const appliquerPhotos = useCallback((rows, cle = canonicalKeyRef.current) => {
    const wanted = String(cle || '');
    const legacy = controlPhoto ? String(legacyReserveKeyRef.current || '') : '';
    const items = (rows || []).filter((row) => {
      const linked = String(row.entite_key || '');
      return linked === wanted || (legacy && linked === legacy);
    });
    setPhotos(items);
    setPhotosChargees(true);
    setIndex((actuel) => Math.min(actuel, Math.max(0, items.length - 1)));
    return items;
  }, [controlPhoto]);

  const charger = useCallback(async (cle = entiteKey) => {
    const canonique = await clePhotoCanoniqueVmc(visiteId, cle);
    canonicalKeyRef.current = String(canonique || '');
    const cached = peekVisitPhotos(visiteId);
    if (cached) return appliquerPhotos(cached, canonique);
    const rows = await loadVisitPhotos(visiteId);
    return appliquerPhotos(rows, canonique);
  }, [visiteId, entiteKey, appliquerPhotos]);

  // Un seul index photo est chargé par visite. Tous les boutons se mettent à jour
  // depuis ce cache partagé, sans requête SQLite au moment où le technicien touche
  // l'appareil photo.
  useEffect(() => {
    let alive = true;
    let unsubscribe = () => {};
    (async () => {
      // Opt-in: generic control photographs are attached to the stable
      // control identity, not a transient reserve. S/S.O never creates one.
      const reserveExistante = await resoudreReserveDepuisControle(
        visiteId, entiteKey, label, { create: false });
      // New control photos are always saved under their stable controlKey.
      // Still DISPLAY old photos linked to a previously created reserve.
      legacyReserveKeyRef.current = controlPhoto &&
        String(reserveExistante?.entiteKey || '').startsWith('remarque||')
        ? reserveExistante.entiteKey : null;
      const cleCandidate = controlPhoto ? entiteKey
        : (reserveExistante?.entiteKey || entiteKey);
      const canonique = await clePhotoCanoniqueVmc(visiteId, cleCandidate);
      if (!alive) return;
      canonicalKeyRef.current = String(canonique || '');
      const cached = peekVisitPhotos(visiteId);
      if (cached) appliquerPhotos(cached, canonique);
      unsubscribe = subscribeVisitPhotos(visiteId, (rows) => {
        if (alive) appliquerPhotos(rows, canonicalKeyRef.current);
      });
      if (!cached) await loadVisitPhotos(visiteId).catch(() => {});
      if (alive) setPhotosChargees(true);
    })().catch(() => { if (alive) setPhotosChargees(true); });
    return () => { alive = false; unsubscribe(); };
  }, [visiteId, entiteKey, appliquerPhotos, controlPhoto]);

  const resoudreCible = useCallback(async ({ createReserve = true } = {}) => {
    let cible = null;
    if (beforeCapture) {
      const cibleAvant = await beforeCapture();
      if (typeof cibleAvant === 'string') cible = { entiteKey: cibleAvant, label };
      else if (cibleAvant) cible = { entiteKey: cibleAvant.entiteKey || entiteKey, label: cibleAvant.label || label };
    }
    if (!cible) {
      const reserve = controlPhoto ? null
        : await resoudreReserveDepuisControle(visiteId, entiteKey, label, { create: createReserve });
      cible = reserve || { entiteKey, label };
    }
    const canonique = await clePhotoCanoniqueVmc(visiteId, cible.entiteKey);
    const labelMetier = await libellePhotoMetier(visiteId, canonique, cible.label || label);
    return { ...cible, entiteKey: canonique, label: labelMetier || cible.label || label };
  }, [beforeCapture, visiteId, entiteKey, label, controlPhoto]);

  const prechaufferCapture = useCallback(() => {
    prewarmCameraRuntime().catch(() => {});
    prewarmPhotoCaptureContext(visiteId).catch(() => {});
    if (!peekVisitPhotos(visiteId)) loadVisitPhotos(visiteId).catch(() => {});
    if (!targetPromiseRef.current) {
      targetPromiseRef.current = Promise.resolve()
        .then(() => resoudreCible({ createReserve: false }))
        .catch((error) => {
          targetPromiseRef.current = null;
          throw error;
        });
    }
    return targetPromiseRef.current;
  }, [visiteId, resoudreCible]);


  const ajouter = async ({uriImportee=null,titreImporte=null,surRetourAppareil=null} = {}) => {
    let saveKey = null;
    let tempId = null;
    let journalKey = null;
    try {
      const ciblePromise = prechaufferCapture();
      let captureUri;
      try { captureUri = uriImportee || await prendrePhoto(); }
      finally { surRetourAppareil?.(); }
      if (!captureUri) return false;
      const ciblePrechauffee = await ciblePromise;
      targetPromiseRef.current = null;

      tempId = `photo-pending:${Date.now()}:${Math.random().toString(36).slice(2, 7)}`;
      const optimistic = {
        id: tempId,
        visite_id: visiteId,
        entite_key: ciblePrechauffee.entiteKey || entiteKey || null,
        uri: captureUri,
        label: titreImporte || ciblePrechauffee.label || label || 'Photo',
        cree_le: new Date().toISOString(),
        pending: true,
      };
      // Retour caméra -> photo visible immédiatement. Une éventuelle création de
      // réserve et toute la persistance restent hors du chemin visuel.
      upsertRuntimePhoto(visiteId, optimistic);
      setIndex(Math.max(0, photos.length));

      saveKey = `photo:${visiteId}:${Date.now()}`;
      beginExternalSave(saveKey, visiteId);
      const cible = ciblePrechauffee.needsReserve
        ? await resoudreCible({ createReserve: true })
        : ciblePrechauffee;
      canonicalKeyRef.current = String(cible.entiteKey || entiteKey || '');
      const photo = await preparerPhotoNommee({ visiteId, entiteKey: cible.entiteKey, label: titreImporte || cible.label, uri: captureUri, titreImporte });
      const labelFinal = photo.label || cible.label || typePhotoDepuisEntite(cible.entiteKey);
      const labelDb = photo.nom ? `${labelFinal}||${photo.nom}` : (labelFinal || null);
      const cibleKey = photo.entiteKey || cible.entiteKey;

      // Dès que la copie privée METRA existe, on remplace l'URI temporaire.
      replaceRuntimePhoto(visiteId, tempId, {
        ...optimistic,
        id: tempId,
        entite_key: cibleKey || null,
        uri: photo.uri,
        label: labelDb,
        pending: true,
      });

      journalKey = await journaliserPhotoEnAttente({ visiteId, entiteKey: cibleKey, uri: photo.uri, labelDb });
      const photoId = await ajouterPhoto(visiteId, cibleKey, photo.uri, labelDb);
      await confirmerPhotoJournalisee(journalKey).catch(() => {});
      journalKey = null;
      feedback('Photo ajoutée');

      replaceRuntimePhoto(visiteId, tempId, {
        id: photoId,
        visite_id: visiteId,
        entite_key: cibleKey || null,
        uri: photo.uri,
        label: labelDb,
        cree_le: new Date().toISOString(),
        pending: false,
      });
      endExternalSave(saveKey);
      saveKey = null;
      onPhotoSaved?.({ id: photoId, entiteKey: cibleKey, uri: photo.uri, ocrUri: captureUri, label: labelFinal });
      return true;
    } catch (e) {
      targetPromiseRef.current = null;
      // Si la copie durable a déjà été journalisée, on laisse la ligne optimiste :
      // la récupération au prochain accès pourra finaliser SQLite.
      if (tempId && !journalKey) removeRuntimePhoto(visiteId, tempId);
      if (saveKey) endExternalSave(saveKey, e);
      Alert.alert('Erreur photo', String(e?.message || e));
      return false;
    }
  };

  const onPress = async () => {
    if (tapCaptureRef.current) return;
    tapCaptureRef.current = true;
    try {
      if (photosChargees && photos.length > 0) {
        setIndex(0);
        setViewerHd(false);
        setViewerVisible(true);
        return;
      }
      // onPressIn a déjà préchauffé permissions, cible, dossier et index photos.
      // Si l'index vient juste d'arriver, on respecte encore le comportement
      // historique "photos existantes -> visionneuse".
      const cible = await prechaufferCapture();
      const cached = peekVisitPhotos(visiteId, cible.entiteKey);
      if (cached?.length) {
        setPhotos(cached);
        setPhotosChargees(true);
        setIndex(0);
        setViewerHd(false);
        setViewerVisible(true);
        return;
      }
      // One tap = camera: most field photos are taken, not imported.
      // A long press still offers camera or gallery (see onLongPress).
      // The guard covers the wait for the camera (where a second tap would
      // record the same capture twice), not the save that follows.
      await ajouter({ surRetourAppareil: () => { tapCaptureRef.current = false; } });
    } catch (e) { Alert.alert('Erreur photo', String(e?.message || e)); }
    finally { tapCaptureRef.current = false; }
  };

  const ouvrirChoixSource = () => {
    prechaufferCapture().catch(() => {});
    setSourceVisible(true);
  };

  const reprendre = async ({uriImportee=null,titreImporte=null,photoARemplacer=null} = {}) => {
    const photoExistante = photoARemplacer || photos[index]; if (!photoExistante || photoExistante.pending) return false;
    const ancienne = { ...photoExistante };
    let saveKey = null;
    try {
      prewarmCameraRuntime().catch(() => {});
      prewarmPhotoCaptureContext(visiteId).catch(() => {});
      const captureUri = uriImportee || await prendrePhoto(); if (!captureUri) return false;
      const cibleKey = photoExistante.entite_key || await clePhotoCanoniqueVmc(visiteId, entiteKey);

      // La nouvelle prise remplace visuellement l'ancienne dès le retour caméra.
      upsertRuntimePhoto(visiteId, { ...photoExistante, uri: captureUri, pending: true });
      saveKey = `photo-replace:${visiteId}:${photoExistante.id}`;
      beginExternalSave(saveKey, visiteId);

      const nouvelle = await preparerPhotoNommee({ visiteId, entiteKey: cibleKey, label: titreImporte || label, uri: captureUri, titreImporte });
      const labelDb = nouvelle.nom ? `${nouvelle.label || label || 'Photo'}||${nouvelle.nom}` : (nouvelle.label || label || null);
      upsertRuntimePhoto(visiteId, { ...photoExistante, uri: nouvelle.uri, label: labelDb, entite_key: nouvelle.entiteKey || cibleKey, pending: true });

      await remplacerPhoto(photoExistante.id, nouvelle.uri);
      if (nouvelle.label) {
        const db = await openAppDatabase();
        await db.runAsync(`UPDATE photos SET label=?, entite_key=? WHERE id=?`, [labelDb, nouvelle.entiteKey || cibleKey, photoExistante.id]);
      }
      await supprimerCopiePhotoDocuments(ancienne.uri).catch(() => {});
      await supprimerPhotoGeree(ancienne.uri);
      upsertRuntimePhoto(visiteId, { ...photoExistante, uri: nouvelle.uri, label: labelDb, entite_key: nouvelle.entiteKey || cibleKey, pending: false });
      endExternalSave(saveKey);
      saveKey = null;
      onPhotoSaved?.({ id: photoExistante.id, entiteKey: nouvelle.entiteKey || cibleKey, uri: nouvelle.uri, ocrUri: captureUri, label: nouvelle.label || label });
      return true;
    } catch (e) {
      upsertRuntimePhoto(visiteId, ancienne);
      if (saveKey) endExternalSave(saveKey, e);
      Alert.alert('Erreur photo', String(e?.message || e));
      return false;
    }
  };

  const ouvrirGalerie = async ({remplacerExistante=false} = {}) => {
    const cible = remplacerExistante ? photos[index] : null;
    setSourceVisible(false);
    setViewerVisible(false);
    // Android must finish dismissing the current Modal before starting the OS picker.
    await new Promise(resolve=>setTimeout(resolve,280));
    try {
      const asset = await choisirPhotoDansGalerie();
      if (!asset) return;
      setGalerieRemplacement(cible && !cible.pending ? cible : null);
      setGalerieAsset(asset);
    } catch(error) {
      Alert.alert('Galerie indisponible',String(error?.message||error));
    }
  };

  const enregistrerGalerie = async titre => {
    if (!galerieAsset?.uri || galerieBusy) return;
    setGalerieBusy(true);
    let compactee = null;
    try {
      compactee = await compresserPhotoDeGalerie(galerieAsset);
      const ok = galerieRemplacement
        ? await reprendre({uriImportee:compactee.uri,titreImporte:titre,photoARemplacer:galerieRemplacement})
        : await ajouter({uriImportee:compactee.uri,titreImporte:titre});
      if (ok) {
        setGalerieAsset(null);
        setGalerieRemplacement(null);
      }
    } catch(error) {
      Alert.alert('Import photo impossible',String(error?.message||error));
    } finally {
      if(compactee?.uri) await nettoyerPhotoTemporaireGalerie(compactee.uri);
      setGalerieBusy(false);
    }
  };

  const actionSource = source => {
    setSourceVisible(false);
    // Do not stack native Modal and Android camera/picker transitions.
    setTimeout(()=>{
      if(source==='gallery') ouvrirGalerie().catch(e=>Alert.alert('Galerie',String(e?.message||e)));
      else ajouter().catch(e=>Alert.alert('Appareil photo',String(e?.message||e)));
    },260);
  };

  const demanderSuppression = () => {
    const photo = photos[index];
    if (!photo) return;
    Alert.alert(
      'Supprimer cette photo ?',
      'La photo sera retirée de la visite et supprimée du stockage local de la tablette.',
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Supprimer',
          style: 'destructive',
          onPress: async () => {
            if (photo.pending) return;
            const backup = { ...photo };
            removeRuntimePhoto(visiteId, photo.id);
            const restant = photos.filter((item) => item.id !== photo.id);
            if (restant.length === 0) setViewerVisible(false);
            else setIndex((actuel) => Math.min(actuel, restant.length - 1));
            try {
              await supprimerPhotoComplete(photo.id);
            } catch (e) {
              upsertRuntimePhoto(visiteId, backup);
              Alert.alert('Suppression impossible', String(e?.message || e));
            }
          },
        },
      ]
    );
  };

  const hasPhotos = photosChargees && photos.length > 0;
  const iconColor = hasPhotos ? COLORS.green : COLORS.orangeDark;

  return <>
    <TouchableOpacity
      accessibilityRole="button"
      accessibilityLabel={hasPhotos ? `Voir les photos (${photos.length})` : 'Prendre une photo'}
      style={[
        styles.photoBtn,
        hasPhotos && styles.photoBtnTaken,
        compactPhone && { width: 46, minWidth: 46, height: 46, minHeight: 46, paddingHorizontal: 0, paddingVertical: 0, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
        !compactPhone && estReserve && hasPhotos && { minHeight: 58, flexDirection: 'row', alignItems: 'center', gap: 8 },
        style,
      ]}
      onPressIn={() => { prechaufferCapture().catch(() => {}); }}
      onPress={onPress}
      onLongPress={ouvrirChoixSource}
      accessibilityHint="Appui long : appareil photo ou galerie"
    >
      {estReserve && hasPhotos && photos[0]?.uri
        ? <PhotoVariantImage uri={photos[0].uri} variant={photos[0].pending ? 'original' : 'thumb'} style={{ width: compactPhone ? 40 : 44, height: compactPhone ? 40 : 44, borderRadius: compactPhone ? 10 : 7 }} resizeMode="cover" />
        : null}
      {compactPhone ? (
        !(estReserve && hasPhotos && photos[0]?.uri) ? <CvcIcon name={hasPhotos ? 'eye' : 'camera'} size={22} color={iconColor} /> : null
      ) : (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <CvcIcon name={hasPhotos ? 'eye' : 'camera'} size={18} color={iconColor} />
          <Text style={[styles.photoBtnText, hasPhotos && styles.photoBtnTextTaken]}>{hasPhotos ? String(photos.length) : 'Photo'}</Text>
        </View>
      )}
      {/* Un seul cliché doit aussi être comptabilisé visiblement sur téléphone. */}
      {compactPhone && hasPhotos ? (
        <View style={{ position: 'absolute', right: -5, top: -5, minWidth: 18, height: 18, paddingHorizontal: 4, borderRadius: 9, backgroundColor: COLORS.green, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ color: COLORS.white, fontSize: 9, fontFamily: FONTS.black }}>{photos.length}</Text>
        </View>
      ) : null}
    </TouchableOpacity>
    <Modal visible={viewerVisible} transparent animationType="fade" onRequestClose={() => setViewerVisible(false)}>
      <View style={styles.photoViewerOverlay}>
        <View style={styles.photoViewerHeader}>
          <Text style={styles.photoViewerTitle}>{label || 'Photo'} · {index + 1}/{photos.length}</Text>
          <TouchableOpacity onPress={() => setViewerHd((value) => !value)} style={{ paddingHorizontal: 12, paddingVertical: 7 }}><Text style={styles.photoViewerSecondaryText}>{viewerHd ? 'Aperçu' : 'HD'}</Text></TouchableOpacity>
          <TouchableOpacity accessibilityRole="button" accessibilityLabel="Fermer" onPress={() => setViewerVisible(false)}><CvcIcon name="close" size={16} color={COLORS.orangeDark} strokeWidth={2.1} /></TouchableOpacity>
        </View>
        {photos[index] && <PhotoVariantImage uri={photos[index].uri} variant={photos[index].pending || viewerHd ? 'original' : 'preview'} style={styles.photoViewerImage} resizeMode="contain" />}
        {photos.length > 1 && (
          <View style={styles.photoViewerNav}>
            <TouchableOpacity style={styles.photoViewerNavBtn} onPress={() => setIndex((index - 1 + photos.length) % photos.length)}><Text style={styles.photoViewerNavText}>‹ Précédente</Text></TouchableOpacity>
            <TouchableOpacity style={styles.photoViewerNavBtn} onPress={() => setIndex((index + 1) % photos.length)}><Text style={styles.photoViewerNavText}>Suivante ›</Text></TouchableOpacity>
          </View>
        )}
        <View style={[styles.photoViewerActions, {flexWrap:'wrap',gap:8}]}>
          <TouchableOpacity style={[styles.photoViewerSecondary, { flexDirection: 'row', gap: 7 }]} onPress={demanderSuppression}><CvcIcon name="trash" size={18} color={COLORS.white} /><Text style={styles.photoViewerSecondaryText}>Supprimer</Text></TouchableOpacity>
          <TouchableOpacity style={[styles.photoViewerSecondary, { flexDirection: 'row', gap: 7 }]} onPressIn={() => { prechaufferCapture().catch(() => {}); }} onPress={()=>ajouter()}><CvcIcon name="plus" size={18} color={COLORS.white} /><Text style={styles.photoViewerSecondaryText}>Photo</Text></TouchableOpacity>
          <TouchableOpacity accessibilityRole="button" accessibilityLabel="Ajouter depuis la galerie" style={[styles.photoViewerSecondary, {flexDirection:'row',gap:7}]} onPress={()=>ouvrirGalerie()}>
            <CvcIcon name="gallery" size={18} color={COLORS.white}/><Text style={styles.photoViewerSecondaryText}>Galerie</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.photoViewerPrimary, { flexDirection: 'row', gap: 7 }]} onPressIn={() => { prewarmCameraRuntime().catch(() => {}); prewarmPhotoCaptureContext(visiteId).catch(() => {}); }} onPress={()=>reprendre()}><CvcIcon name="camera" size={18} color={COLORS.white} /><Text style={styles.photoViewerPrimaryText}>Reprendre</Text></TouchableOpacity>
          <TouchableOpacity accessibilityRole="button" accessibilityLabel="Remplacer la photo depuis la galerie"
            style={[styles.photoViewerSecondary,{flexDirection:'row',gap:7}]} onPress={()=>ouvrirGalerie({remplacerExistante:true})}>
            <CvcIcon name="gallery" size={18} color={COLORS.white}/><Text style={styles.photoViewerSecondaryText}>Remplacer · galerie</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
    <BottomSheet visible={sourceVisible} onClose={()=>setSourceVisible(false)}
      title="Ajouter une photo" subtitle="Appareil photo ou galerie" maxHeight="53%">
      <TouchableOpacity accessibilityRole="button" accessibilityLabel="Prendre une photo avec l’appareil"
        onPress={()=>actionSource('camera')} style={{minHeight:55,borderRadius:14,backgroundColor:COLORS.orangeLight,
          flexDirection:'row',alignItems:'center',gap:12,paddingHorizontal:15,marginBottom:10}}>
        <CvcIcon name="camera" size={23} color={COLORS.orangeDark}/>
        <Text style={{fontFamily:FONTS.bodyBold,fontSize:15,color:COLORS.ink}}>Appareil photo</Text>
      </TouchableOpacity>
      <TouchableOpacity accessibilityRole="button" accessibilityLabel="Choisir une photo dans la galerie"
        onPress={()=>actionSource('gallery')} style={{minHeight:55,borderRadius:14,backgroundColor:COLORS.orangeLight,
          flexDirection:'row',alignItems:'center',gap:12,paddingHorizontal:15,marginBottom:10}}>
        <CvcIcon name="gallery" size={23} color={COLORS.orangeDark}/>
        <View style={{flex:1}}>
          <Text style={{fontFamily:FONTS.bodyBold,fontSize:15,color:COLORS.ink}}>Galerie</Text>
          <Text style={{fontFamily:FONTS.bodyMedium,fontSize:11.5,color:COLORS.inkSoft}}>Choisir, renommer et compresser</Text>
        </View>
      </TouchableOpacity>
    </BottomSheet>
    <PhotoGalleryImportSheet asset={galerieAsset}
      contextLabel={label || typePhotoDepuisEntite(entiteKey)}
      busy={galerieBusy}
      onCancel={()=>{setGalerieAsset(null);setGalerieRemplacement(null);}}
      onConfirm={enregistrerGalerie}/>
  </>;
}

export { prendrePhoto, preparerPhotoNommee, enregistrerPhotoNommee, PhotoButton };
