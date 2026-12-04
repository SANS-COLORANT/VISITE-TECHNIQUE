import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const src = readFileSync(new URL('../ClientDocumentsScreen.js', import.meta.url), 'utf8');
const card = src.slice(src.indexOf('function ActionCard('), src.indexOf('export function ClientDocumentsScreen'));

test('a documents card opens its action wherever it is tapped, title included', () => {
  // One touchable wraps title, text and the button-styled label.
  assert.equal((card.match(/<TouchableOpacity/g) || []).length, 1);
  assert.match(card, /^function ActionCard[^]*?return <TouchableOpacity disabled=\{disabled\} onPress=\{action\}/);
  assert.ok(card.trimEnd().endsWith('</TouchableOpacity>;\n}'));
  assert.match(card, /accessibilityRole="button" accessibilityLabel=\{title\} accessibilityHint=\{text\}/);
  assert.match(card, /accessibilityState=\{\{ disabled \}\}/);
  // Same look: the label keeps the primary/secondary button style.
  assert.match(card, /<View style=\{\[secondary \? styles\.btnSecondary : styles\.btnPrimary/);
});

test('the report card still opens the report screen of this client', () => {
  assert.match(src, /title="Créer un rapport PDF \/ Word"[^>]*action=\{ouvrirRapports\}/);
  assert.match(src, /navigation\.navigate\('Report', \{ clientId \}\)/);
});
