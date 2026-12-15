import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const src = readFileSync(new URL('../PersistentControleGenerique.js', import.meta.url), 'utf8');

test('on a tablet the five avis are on the control row (one tap, DESIGN_SYSTEM.md)', () => {
  assert.match(src, /const LARGEUR_CINQ_AVIS = 700;/);
  assert.match(src, /const cinqAvis = largeurFenetre >= LARGEUR_CINQ_AVIS;/);
  assert.match(src, /\{cinqAvis \? AVIS_SECONDAIRES\.map\(\(opt\) => boutonAvis\(opt, \{ width: 46 \}\)\) : <TouchableOpacity/);
  assert.match(src, /\{autresAvis && !cinqAvis \? <View/);
});

test('the five values stay distinct and nothing is chosen automatically', () => {
  assert.match(src, /const AVIS_OPTIONS = \['S', 'N\.S', 'N\.R', 'S\.O', 'N\.V'\];/);
  assert.match(src, /const AVIS_SECONDAIRES = \['N\.R', 'S\.O', 'N\.V'\];/);
  // Every row button still goes through the explicit tap handler.
  assert.match(src, /onPress=\{onPress \|\| \(\(\) => choisirAvisRapide\(opt\)\)\}/);
});

test('one explicit S tap saves its positive comment and still reports failed writes (rule 5)', () => {
  const rapide = src.slice(src.indexOf('const choisirAvisRapide = useCallback'), src.indexOf('const causeAffichee'));
  const choisir = src.slice(src.indexOf('const choisirAvis = useCallback'), src.indexOf('const patchReserve'));
  assert.ok(choisir.includes('commentairePourAvisS({ field, sectionCode, avis: avisPrecedent, commentaire: commentairePrecedent })'));
  assert.ok(choisir.includes('{ avis: val, commentaire: texte }'));
  assert.ok(choisir.includes('await Promise.all([flushLibre(), flushCommentaireSimple()]);'));
  assert.ok(choisir.includes('adopterLibre(texte);'));
  assert.ok(choisir.includes('adopterCommentaireSimple(texte);'));
  // The text is persisted with the explicit avis; there is no second required tap.
  assert.doesNotMatch(src, /suggestionLigne|setSuggestionLigne/);
  assert.ok(rapide.includes('Promise.resolve(choisirAvis(val)).catch(signalerEchec)'));
  assert.ok(rapide.includes("feedback('Avis non enregistré, choisis-le à nouveau', { tone: 'error' });"));
  // Rollback shows what SQLite holds, only for the latest tap; an N.S sheet closes.
  assert.ok(rapide.includes('const gen = ++avisGenRef.current;'));
  assert.equal((rapide.match(/if \(gen !== avisGenRef\.current\) return;/g) || []).length, 2);
  assert.ok(rapide.includes("if (val === 'N.S') setFiche(false);"));
  assert.ok(rapide.includes('SELECT avis,commentaire FROM controles_visite WHERE visite_id=? AND section_code=? AND cle=?'));
  assert.ok(rapide.includes('avisRef.current = enregistre?.avis || null;'));
  assert.doesNotMatch(rapide, /catch\(\(\) => \{\}\)/);
  // Alternative wording and manual edits remain available inside the detail.
  assert.match(src, /onPress=\{\(\) => appliquerSuggestion\(texte\)\}/);
  assert.doesNotMatch(rapide, /appliquerSuggestion/);
  assert.deepEqual(rapide.match(/setCommentaire\([^)]*\)/g), ["setCommentaire(enregistre?.commentaire || '')"]);
});
