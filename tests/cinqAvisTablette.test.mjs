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

test('after a tap on S the row offers one positive comment chip, written only on tap (rule 5)', () => {
  const rapide = src.slice(src.indexOf('const choisirAvisRapide = useCallback'), src.indexOf('const causeAffichee'));
  assert.match(rapide, /const proposer = val === 'S' && avis !== 'S' && !String\(commentaire \|\| ''\)\.trim\(\);/);
  // Shown only after the avis is saved: the comment save cannot race it.
  // A failed write is visible and the chip returns to the saved avis.
  assert.ok(rapide.includes('.then(() => { if (proposer) setSuggestionLigne(true); }, signalerEchec);'));
  assert.ok(rapide.includes('Promise.resolve(choisirAvis(val)).catch(signalerEchec)'));
  assert.ok(rapide.includes("feedback('Avis non enregistré, choisis-le à nouveau', { tone: 'error' });"));
  // Rollback shows what SQLite holds, only for the latest tap; an N.S sheet closes.
  assert.ok(rapide.includes('const gen = ++avisGenRef.current;'));
  assert.equal((rapide.match(/if \(gen !== avisGenRef\.current\) return;/g) || []).length, 2);
  assert.ok(rapide.includes("if (val === 'N.S') setFiche(false);"));
  assert.ok(rapide.includes('SELECT avis,commentaire FROM controles_visite WHERE visite_id=? AND section_code=? AND cle=?'));
  assert.ok(rapide.includes('avisRef.current = enregistre?.avis || null;'));
  assert.doesNotMatch(rapide, /catch\(\(\) => \{\}\)/);
  assert.match(rapide, /setSuggestionLigne\(false\);/);
  assert.match(src, /\{suggestionLigne && avis === 'S' && !aCommentaire && suggestions\[0\] \? <TouchableOpacity/);
  assert.match(src, /onPress=\{\(\) => \{ setSuggestionLigne\(false\); appliquerSuggestion\(suggestions\[0\]\); \}\}/);
  // No automatic write: the chip state never calls the save directly. The only
  // comment change is showing the saved comment after a failed write.
  assert.doesNotMatch(rapide, /appliquerSuggestion/);
  assert.deepEqual(rapide.match(/setCommentaire\([^)]*\)/g), ["setCommentaire(enregistre?.commentaire || '')"]);
});
