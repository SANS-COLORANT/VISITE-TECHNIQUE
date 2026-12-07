// Banc terrain 07/12 (ICPE chaufferie gaz played on the tablet): the five
// major defects. Pure functions are taken from the production code; the
// screen changes are checked on the source.
const fs = require('fs');
const path = require('path');
const assert = require('assert');

const root = path.resolve(__dirname, '../..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8').split(String.fromCharCode(13)).join('');
let n = 0;
const ok = (cond, msg) => { assert.ok(cond, msg); n += 1; console.log(`OK ${n}: ${msg}`); };
const pick = (src, re, label) => { const m = src.match(re); assert.ok(m, `${label} introuvable`); return m[0]; };

// 1. ICPE temperatures are controls with a measure and an S / N.S avis.
const mesure = new Function(read('mesureControle.js').replace(/export /g, '')
  + '\nreturn { mesureDuCommentaire, commentaireAvecMesure, uniteMesureTemperature, controleAMesure };')();
ok(mesure.commentaireAvecMesure('', '°C', '72.5') === '72,5 °C', 'a temperature is written at the head of the comment');
ok(mesure.commentaireAvecMesure('pH 7 · trouble', 'pH', '7.4') === 'pH 7,4 · trouble', 'a new measure replaces the old one and keeps the comment');
ok(mesure.mesureDuCommentaire('55 °C · ok', '°C') === '55', 'the measure is read back from the comment');
ok(mesure.uniteMesureTemperature('pH') === 'pH' && mesure.uniteMesureTemperature('CHAUFFAGE: T° départ (°C)') === '°C', 'unit follows the field');
ok(mesure.controleAMesure({ commentaire: '61 °C' }, 'PRIMAIRE: T° départ (°C)') && !mesure.controleAMesure({ commentaire: 'RAS' }, 'PRIMAIRE: T° départ (°C)'), 'a control holds a measure only when its comment starts with one');
const releves = read('OptimizedRelevesPanel.js');
ok(/const estControleTemp = \(f\) => f\.type === 'controle';/.test(releves), 'every trame: a temperature control is drawn as a control row (was Réseau de chaleur only)');
ok(/estControleTemp\(f\) \? Boolean\(controlesMap\[key\]\?\.avis\)/.test(releves), 'the Relevés count uses the avis, like the tab status and Terminer');
const exportXls = read('excelExport.js');
ok(/mesureDuControle/.test(exportXls) && /!mesureDuControle/.test(exportXls), 'the Excel export keeps the control comment when it holds the measure');

// 2. ICPE bâtiments / logements asked once.
const data = read('data.js');
const infos = pick(data, /"Informations générales": \[[\s\S]*?\n    \]/, 'Informations générales ICPE');
ok(/\{ cle: "Nbr de bât \/ lgt", type: "champ" \}/.test(infos), 'the pair of tiles stays the visible question');
ok(/cle: "Nombre de bâtiments", type: "champ", hiddenInApp: true, mirrorOf: "Nbr de bât \/ lgt", mirrorPart: "bat"/.test(infos)
  && /cle: "Nombre de logements", type: "champ", hiddenInApp: true, mirrorOf: "Nbr de bât \/ lgt", mirrorPart: "lgt"/.test(infos), 'the typed counts are hidden copies');
const durable = read('DurableChampGenerique.js');
const batLgt = new Function(`${pick(durable, /export function lireBatLgt[\s\S]*?\n}\n/, 'lireBatLgt').replace('export ', '')}return lireBatLgt;`)();
ok(batLgt('4 / 186').bat === '4' && batLgt('4 / 186').lgt === '186' && batLgt('').bat === '', 'the copies take each half of the pair');
const panel = read('TrameGenericPanel.js');
ok(/recopierChampsMiroirs\(key, cle, valeur\)/.test(panel) && /f\?\.mirrorOf === cle/.test(panel), 'saving the pair writes its copies');
ok(/field\.hiddenInApp === true && !field\.mirrorOf/.test(read('intranetVisitPayload.js')), 'a hidden copy keeps its own value in the visit payload');
ok(/'Nbr de bât \/ lgt', `\$\{counts\.batiments \|\| ''\} \/ \$\{counts\.logements \|\| ''\}`/.test(read('visitPrefillDb.js')), 'the pair starts from the counts known for the site');

// 3. The visit search brings the control on screen and tints it.
ok(/const delais = \[60, 220, 480, 850, 1400\]/.test(panel), 'the scroll is sent again while the tab settles');
ok(/line\.kind !== 'sub'/.test(panel), 'the target is the field row, not its sub-group title');
ok(/setSurligne\(`\$\{wanted\.sectionCode\}\|\|\$\{wanted\.fieldKey\}`\)/.test(panel) && /carte\.trouve/.test(panel), 'the found row is tinted');
ok(/!searchedFieldRef\.current\) restoreListScrollOffset/.test(panel), 'the remembered position never overrides a search result');

// 4. Equipment types: Brûleur, Pompe double, word search with synonyms, fixed order.
const equip = read('GuidedEquipmentPanel.js');
const rechercher = new Function(`${pick(equip, /const norm=v=>.*\n/, 'norm')}${pick(equip, /const SYNONYMES_TYPES=.*\n/, 'synonymes')}
${pick(equip, /export function rechercherTypes[\s\S]*?\n}\n/, 'rechercherTypes').replace('export ', '')}return rechercherTypes;`)();
const T = ['Brûleur', 'Chaudière', 'Circulateur', 'Pompe', 'Pompe double', 'Ballon ECS', "Vase d'expansion", 'Vanne'];
ok(/'Brûleur'/.test(pick(equip, /const TYPES=\[.*\n/, 'TYPES')) && /'Pompe double'/.test(pick(equip, /const TYPES=\[.*\n/, 'TYPES')), 'Brûleur and Pompe double are types');
ok(rechercher(T, 'bruleur')[0] === 'Brûleur', '« bruleur » typed without accent finds Brûleur');
ok(rechercher(T, 'Pompe double').join('|') === 'Pompe double|Pompe|Circulateur', '« Pompe double » finds Pompe double, then Pompe and Circulateur');
ok(rechercher(T, 'accelerateur').includes('Circulateur'), 'accélérateur is a synonym of circulateur');
ok(rechercher(T, 'preparateur')[0] === 'Ballon ECS' && rechercher(T, 'expansion')[0] === "Vase d'expansion", 'préparateur and expansion find their types');
ok(/return\[\.\.\.courants,\.\.\.uniq\(tries\.filter/.test(equip), 'common types keep a fixed order, used ones come after');

// 5. Mission visit: Mode terrain folded, smaller « Changer ».
const mission = read('MissionVisitScreen.js');
ok(/const \[terrainOuvert, setTerrainOuvert\] = useState\(false\)/.test(mission) && /\{terrainOuvert \? <View/.test(mission), 'Mode terrain is folded behind one line');
ok(/accessibilityLabel="Changer le contexte de saisie"/.test(mission) && !/btnSecondary, missionStyles\.secondaryButton\]\} onPress=\{\(\) => \{ setContextQuery/.test(mission), '« Changer » is a small text button');

console.log(`${n} checks passed`);
