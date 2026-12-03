import * as ImagePicker from 'expo-image-picker';
import { Alert, Linking } from 'react-native';

let permissionState = null;
let permissionPromise = null;
let launchPromise = null;
let lastCheckAt = 0;

function now() { return Date.now(); }

async function readPermission() {
  try {
    const current = await ImagePicker.getCameraPermissionsAsync();
    permissionState = current?.granted ? 'granted' : (current?.canAskAgain === false ? 'blocked' : 'denied');
    lastCheckAt = now();
    return current;
  } catch {
    permissionState = null;
    return null;
  }
}

export async function prewarmCameraRuntime() {
  if (permissionState === 'granted' && now() - lastCheckAt < 120000) return { granted: true };
  if (permissionPromise) return permissionPromise;
  permissionPromise = readPermission().finally(() => { permissionPromise = null; });
  return permissionPromise;
}

export async function ensureCameraPermission() {
  // Une permission « cette fois seulement » est retirée par Android quand
  // l'appli passe en arrière-plan : un « granted » en cache ne vaut que 2 min.
  if (permissionState === 'granted' && now() - lastCheckAt < 120000) return true;

  const current = await readPermission();
  if (current?.granted) return true;

  // On redemande même si `canAskAgain` est faux : après une autorisation
  // « cette fois seulement », Android peut encore afficher la demande.
  // Si elle est vraiment refusée définitivement, l'appel revient tout de suite.
  try {
    const requested = await ImagePicker.requestCameraPermissionsAsync();
    permissionState = requested?.granted ? 'granted' : (requested?.canAskAgain === false ? 'blocked' : 'denied');
    lastCheckAt = now();
    return Boolean(requested?.granted);
  } catch {
    return false;
  }
}

// Message unique quand l'appareil photo est refusé : il mène directement
// aux autorisations de METRA au lieu de laisser le technicien chercher.
export function alerterAccesCameraRefuse() {
  Alert.alert(
    'Appareil photo bloqué',
    'METRA n’a pas l’autorisation d’utiliser l’appareil photo. Ouvre les réglages, puis Autorisations › Appareil photo › « Toujours autoriser pendant l’utilisation ».',
    [
      { text: 'Annuler', style: 'cancel' },
      { text: 'Ouvrir les réglages', onPress: () => { Linking.openSettings().catch(() => {}); } },
    ],
  );
}

export async function launchMetraCamera({
  quality = 0.5,
  allowsEditing = false,
} = {}) {
  // Un double tap ne doit jamais ouvrir deux activités caméra Android.
  if (launchPromise) return launchPromise;

  launchPromise = (async () => {
    const granted = await ensureCameraPermission();
    if (!granted) return { status: 'permission', uri: null };

    let result;
    try {
      result = await ImagePicker.launchCameraAsync({
        quality,
        allowsEditing,
        base64: false,
        exif: false,
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
      });
    } catch (e) {
      // Permission retirée entre la vérification et l'ouverture.
      permissionState = null;
      const again = await readPermission();
      if (!again?.granted) return { status: 'permission', uri: null };
      throw e;
    }
    if (result?.canceled || !result?.assets?.[0]?.uri) return { status: 'cancelled', uri: null };
    return { status: 'captured', uri: result.assets[0].uri, asset: result.assets[0] };
  })().finally(() => { launchPromise = null; });

  return launchPromise;
}

export function cameraRuntimeStatus() {
  return {
    permission: permissionState,
    checkingPermission: Boolean(permissionPromise),
    cameraOpen: Boolean(launchPromise),
    lastCheckAt,
  };
}
