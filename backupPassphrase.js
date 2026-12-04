/** Optional device-local backup passphrase; excluded from all ZIPs and SQLite. */
import * as SecureStore from 'expo-secure-store';
import { validerMotDePasseSauvegarde } from './backupPolicy.js';

const KEY = 'metra.backup.passphrase.v1';

export async function lireMotDePasseSauvegardeMemorise() {
  const saved = await SecureStore.getItemAsync(KEY);
  return saved == null ? null : validerMotDePasseSauvegarde(saved);
}
export async function motDePasseSauvegardeMemorise() {
  try { return Boolean(await lireMotDePasseSauvegardeMemorise()); } catch { return false; }
}
export async function memoriserMotDePasseSauvegarde(password) {
  await SecureStore.setItemAsync(KEY, validerMotDePasseSauvegarde(password));
}
export async function oublierMotDePasseSauvegarde() {
  await SecureStore.deleteItemAsync(KEY);
}
