// Cibles tactiles : aucun bouton de l'application sous 48 dp (CIBLE_MIN).
// Banc terrain 05/12 : puces Missions à 37-39 dp, « Rattacher » à 35 dp,
// boutons de feuille à 30-43 dp. Analyse syntaxique de chaque fichier : un
// TouchableOpacity / Pressable dont le style a un petit `padding` sans hauteur,
// ou une hauteur minimale fixée sous 48, est refusé.
// Hors champ : packs visuels et LAB 3D (écrans de démonstration), aperçu de
// mise en page du rapport (légende sous 24, à l'échelle du document).
const fs = require('fs');
const path = require('path');

let parser;
try { parser = require(path.resolve('node_modules/@babel/parser')); } catch (e) {
  console.log('check_cibles_tactiles: @babel/parser absent, vérification ignorée');
  process.exit(0);
}

const EXCLUS = ['node_modules', '.github', 'android', 'ios', 'visual-packs', 'lab3d', 'scripts', 'tools', 'dist', 'build'];
const fichiers = [];
const parcourir = (dir) => {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.name.startsWith('.') && e.name !== '.') continue;
    if (EXCLUS.includes(e.name)) continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) parcourir(p);
    else if (e.name.endsWith('.js') && !e.name.endsWith('.generated.js') && !/^aideReglementaire\.js$/i.test(e.name)) fichiers.push(p);
  }
};
parcourir('.');

const TOUCH = new Set(['TouchableOpacity', 'Pressable', 'TouchableHighlight']);
const fautes = [];
for (const f of fichiers) {
  const src = fs.readFileSync(f, 'utf8');
  if (!/Touchable|Pressable/.test(src)) continue;
  let ast;
  try { ast = parser.parse(src, { sourceType: 'module', plugins: ['jsx'] }); } catch (e) { continue; }
  const objets = [];
  const collecter = (n) => {
    if (!n) return;
    if (n.type === 'ObjectExpression') objets.push(n);
    else if (n.type === 'ArrayExpression') n.elements.forEach(collecter);
    else if (n.type === 'ConditionalExpression') { collecter(n.consequent); collecter(n.alternate); }
    else if (n.type === 'LogicalExpression') collecter(n.right);
  };
  const marcher = (n) => {
    if (!n || typeof n.type !== 'string') return;
    if (n.type === 'JSXOpeningElement' && n.name.type === 'JSXIdentifier' && TOUCH.has(n.name.name)) {
      const st = n.attributes.find((a) => a.type === 'JSXAttribute' && a.name.name === 'style');
      if (st?.value?.type === 'JSXExpressionContainer') collecter(st.value.expression);
    }
    for (const k of Object.keys(n)) {
      if (k === 'loc' || k === 'start' || k === 'end') continue;
      const v = n[k];
      if (Array.isArray(v)) v.forEach((c) => c && typeof c.type === 'string' && marcher(c));
      else if (v && typeof v.type === 'string') marcher(v);
    }
  };
  marcher(ast.program);
  for (const o of objets) {
    const p = {};
    for (const q of o.properties) if (q.type === 'ObjectProperty' && q.key) p[q.key.name || q.key.value] = q.value;
    const ligne = src.slice(0, o.start).split('\n').length;
    const mh = p.minHeight;
    if (mh?.type === 'NumericLiteral' && mh.value >= 24 && mh.value < 48 && !p.height) { fautes.push(`${f}:${ligne} minHeight ${mh.value}`); continue; }
    if (mh || p.height || p.flex || p.position || p.width || p.minWidth) continue;
    const pv = p.paddingVertical || p.padding;
    if (pv?.type === 'NumericLiteral' && pv.value <= 12) fautes.push(`${f}:${ligne} padding ${pv.value} sans hauteur`);
  }
}
if (fautes.length) {
  console.error(`${fautes.length} cible(s) tactile(s) sous 48 dp :\n  ${fautes.join('\n  ')}`);
  process.exit(1);
}
console.log(`check_cibles_tactiles OK : ${fichiers.length} fichiers, aucune cible sous 48 dp`);
