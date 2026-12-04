import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const ecran = readFileSync(new URL('../ParametresScreen.js', import.meta.url), 'utf8');
const sauvegarde = readFileSync(new URL('../secureBackup.js', import.meta.url), 'utf8');
const copie = readFileSync(new URL('../backupLocalExport.js', import.meta.url), 'utf8');

// The export checks that every ZIP entry is encrypted and that the external
// copy has the archive's exact size. It does not decrypt the archive (that
// would double export time and disk space), so it must not claim more.
test('export confirmation says exactly what was checked', () => {
  assert.doesNotMatch(ecran, /copié et vérifié|Copie ZIP vérifiée/);
  assert.ok(ecran.includes('Contrôlé : chaque fichier est chiffré et la copie a la taille exacte de l’archive.'));
  assert.ok(ecran.includes('chiffrement et taille contrôlés.'));
  assert.match(sauvegarde, /files\.some\(item => !item\.isEncrypted\)/);
  assert.match(copie, /if\(Number\(written\)!==Number\(source\.size\)\)throw Error\('Taille de la copie ZIP incorrecte\.'\);/);
});
