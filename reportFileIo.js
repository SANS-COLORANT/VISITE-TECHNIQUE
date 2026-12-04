// Binary file I/O for large report PDFs.
//
// A 450-photo report is about 50 MB. Passing it through the legacy API as one
// base64 string asks Java for one ~70 MB allocation and fails with
// OutOfMemoryError on a 192 MB heap. Here the bytes move in 1 MB blocks, so
// the native side never holds more than one block.
//
// The File class comes from the current expo-file-system API. The legacy
// entry point has no File export: importing it from there gives undefined.
import * as FileSystem from 'expo-file-system/legacy';
import { File } from 'expo-file-system';

export const TAILLE_BLOC_PDF = 1024 * 1024;

export function fichiersBinairesDisponibles() {
  return typeof File === 'function' && typeof File.prototype?.open === 'function';
}

// Returns a Uint8Array, or a base64 string on a runtime without the File API.
// pdf-lib accepts both.
export async function lireOctetsFichier(uri) {
  if (!fichiersBinairesDisponibles()) {
    return FileSystem.readAsStringAsync(uri, { encoding: FileSystem.EncodingType.Base64 });
  }
  const fichier = new File(uri);
  const taille = Number(fichier.size) || 0;
  if (taille <= 0) throw new Error('PDF temporaire vide ou illisible.');
  const octets = new Uint8Array(taille);
  const lecteur = fichier.open();
  let position = 0;
  try {
    while (position < taille) {
      const bloc = lecteur.readBytes(Math.min(TAILLE_BLOC_PDF, taille - position));
      if (!bloc?.length) break;
      octets.set(bloc, position);
      position += bloc.length;
    }
  } finally { lecteur.close(); }
  if (position !== taille) throw new Error('Lecture du PDF incomplète.');
  return octets;
}

// Writes a pdf-lib document to a new cache file and checks its size.
export async function ecrirePdfFichier(uri, pdf) {
  if (!fichiersBinairesDisponibles()) {
    const base64 = await pdf.saveAsBase64({ dataUri: false });
    await FileSystem.writeAsStringAsync(uri, base64, { encoding: FileSystem.EncodingType.Base64 });
    const info = await FileSystem.getInfoAsync(uri, { size: true });
    if (!info.exists || !info.size) throw new Error('PDF temporaire vide.');
    return uri;
  }
  return ecrireOctetsFichier(uri, await pdf.save());
}

export async function ecrireOctetsFichier(uri, octets) {
  const fichier = new File(uri);
  fichier.create({ overwrite: true });
  const ecrivain = fichier.open();
  try {
    for (let position = 0; position < octets.length; position += TAILLE_BLOC_PDF) {
      // slice copies the block: the native side gets a 1 MB buffer at offset 0.
      ecrivain.writeBytes(octets.slice(position, Math.min(position + TAILLE_BLOC_PDF, octets.length)));
    }
  } finally { ecrivain.close(); }
  const info = await FileSystem.getInfoAsync(uri, { size: true });
  if (!info.exists || info.size !== octets.length) throw new Error('PDF temporaire incomplet.');
  return uri;
}
