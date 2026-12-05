// Banc terrain 05/12 (visite RCU jouée au banc) : corrections communes à
// toutes les trames. Fonctions pures extraites du code de production.
const fs = require('fs');
const path = require('path');
const assert = require('assert');

const root = path.resolve(__dirname, '../..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8').split(String.fromCharCode(13)).join('');
let n = 0;
const ok = (cond, msg) => { assert.ok(cond, msg); n += 1; console.log(`OK ${n}: ${msg}`); };

// 1. « Suivant » du clavier : ordre de lecture, champs visibles seulement.
const suivant = read('champSuivant.js');
const pick = (src, re, label) => { const m = src.match(re); assert.ok(m, `${label} introuvable`); return m[0]; };
const fns = new Function(`${pick(suivant, /export function estVisible[\s\S]*?\n}\n/, 'estVisible')}
${pick(suivant, /export function choisirSuivant[\s\S]*?\n}\n/, 'choisirSuivant')}
return { estVisible, choisirSuivant };`.replace(/export /g, ''))();
const moi = { x: 20, y: 100 };
ok(fns.choisirSuivant(moi, [{ x: 20, y: 300 }, { x: 400, y: 104 }]).x === 400, 'same row to the right comes before the next row');
ok(fns.choisirSuivant(moi, [{ x: 20, y: 300 }, { x: 20, y: 200 }]).y === 200, 'then the closest row below');
ok(fns.choisirSuivant(moi, [{ x: 20, y: 50 }]) === null, 'last field: no target, the keyboard closes');
ok(!fns.estVisible({ x: 1300, y: 100, w: 200, h: 40 }, 1280, 800), 'a field of the next pager tab (off screen) is never targeted');
ok(fns.estVisible({ x: 20, y: 100, w: 200, h: 40 }, 1280, 800), 'a field on screen is a candidate');
ok(/CalqueContext\.Provider/.test(suivant) && /c === calque/.test(suivant), 'a sheet (Modal) is its own layer: the screen below is never targeted');

// 2. Équipements déclarés dans Informations, proposés en un toucher.
const equip = read('GuidedEquipmentPanel.js');
const decl = new Function(`${pick(equip, /const norm=v=>.*\n/, 'norm')}${pick(equip, /const eq=.*\n/, 'eq')}const RC='reseau_chaleur_v1';
${pick(equip, /const nbDeclare=[\s\S]*?\n(?=\nfunction typeCompatible)/, 'equipementsDeclares').replace('export function', 'function')}
return equipementsDeclares;`)();
const infos = [
  { section_code: 'infos.description_des_principaux_quipements', cle: 'Production primaire', valeur: 'Réseau de chaleur' },
  { section_code: 'infos.description_des_principaux_quipements', cle: "Nb d'équipements", valeur: '1' },
  { section_code: 'infos.description_des_principaux_quipements', cle: 'Production ECS', valeur: 'Échangeur à plaques' },
  { section_code: 'infos.description_des_principaux_quipements', cle: "Nb d'équipements (ECS)", valeur: '1' },
];
const E = (designation) => ({ categorie: 'Échangeur', designation });
const noms = (m) => decl(infos, m, 'reseau_chaleur_v1').map((x) => `${x.nom} x${x.qte}`).join(' | ');
ok(noms([]) === 'Échangeur primaire x1 | Échangeur ECS x1', 'sous-station: primary and ECS exchangers proposed');
ok(noms([E('Échangeur ECS')]) === 'Échangeur primaire x1', 'ECS created first: the primary is still proposed');
ok(noms([E('Échangeur primaire'), E('Échangeur ECS')]) === '', 'both created: nothing left to propose');
ok(decl(infos, [], 'reseau_chaleur_v1')[0].champs.perimetre === 'Primaire', 'RCU primary exchanger is created as Primaire');
ok(/Vase d’expansion|apostrophe/.test(equip) && /replace\(\/\[’‘`´\]\/g,"'"\)/.test(equip), 'types differing only by apostrophe are merged');

// 3. Compteurs, avancement, libellés : toutes les trames.
const generic = read('TrameGenericPanel.js');
ok(/avis === 'S\.O' \? items\.filter/.test(generic) && /\^\(Nb\|Nombre\)/.test(generic), '« Tout en S.O » sets empty counts to 0 in every trame');
ok(!/CLES_IDEM_CHAUFFAGE = \[[^\]]*'Type de distribution'/.test(generic), '« Idem chauffage » never copies Type de distribution into ECS');
ok(/Keyboard\.isVisible\?\.\(\)/.test(generic) && /keyboardDidHide/.test(generic), 'a completed section never folds while the keyboard is open');
const kit = read('VisitKit.js');
ok(/dir < 0 && start != null \? base - step : base/.test(kit), '« − » on an empty count gives 0 (ValueTile)');
const fields = read('GenericFields.js');
ok(/borner\(valeurDepart\(config, start\) - /.test(fields), '« − » on an empty count gives 0 (StepperNumerique)');
const status = read('visitTabStatusDb.js');
ok(/FROM compteurs c/.test(status) && /Index\b/.test(status), 'Relevés counts the meters actually on site, not the template Index fields');
ok(/COALESCE\(o\.etat,m\.etat\)/.test(status), 'Équipements uses the condition shown on screen');
const progress = read('visitProgressDb.js');
ok(/calculerEtatOnglets\(visiteId, trame\.id/.test(progress), 'the ring and « Terminer » read the same tab counts');
const host = read('VisiteScreen.js');
ok(/listFooter=\{suite\}/.test(host) && /CarteOngletSuivant/.test(host), '« Suivant » card at the bottom of Relevés, Régulation and Équipements');

ok((host.match(/listFooter=\{suite\}/g) || []).length >= 4, '« Suivant » card also at the bottom of Réserves');
ok(/onRequestClose=\{fermer\}/.test(suivant) && /Keyboard\.isVisible\?\.\(\)\) \{ Keyboard\.dismiss\(\); return; \}/.test(suivant), 'Android Back hides the keyboard first in every sheet (Modal)');
const memo = read('useListScrollMemory.js');
const mesurable = new Function(`${pick(memo, /export function noeudMesurable[\s\S]*?\n}\n/, 'noeudMesurable').replace('export ', '')}; return noeudMesurable;`)();
const hote = { measureInWindow() {} };
ok(mesurable({ getScrollResponder: () => ({ getNativeScrollRef: () => hote }) }) === hote, 'SectionList tabs can be measured: the field hidden by the keyboard is lifted');
ok(mesurable({ getNativeScrollRef: () => hote }) === hote, 'FlatList tabs can be measured');
ok(/const gere = cible && props\.returnKeyType == null;/.test(suivant) && /props\.onSubmitEditing\?\.\(e\); focaliserSuivant/.test(suivant), 'a field that saves on Enter saves, then goes to the next field');
const controle = read('PersistentControleGenerique.js');
ok(!/keyboardType="decimal-pad"\s*returnKeyType="done"/.test(controle), 'temperature and pH measures chain with « Suivant »');
const lignesSrc = pick(generic, /function construireLignes[\s\S]*?\n  if \(mode === 'infos'\)/, 'construireLignes').replace(/\n  if \(mode === 'infos'\)$/, '\n  return lignes;\n}');
const construire = new Function('groupeDistribution', 'LIBELLES_DISTRIBUTION', `${lignesSrc}; return construireLignes;`)(
  (cle) => ({ Aller: { key: 'org', label: 'Organes' }, Retour: { key: 'org', label: 'Organes' }, Robinetterie: { key: 'org', label: 'Organes' }, Emetteur: { key: 'emi', label: 'Émission' } })[cle] || null, {});
const champ = (cle) => ({ key: cle, field: { cle, type: 'champ' } });
const subs = construire({ sectionCode: 'd', data: ['Aller', 'Retour', 'Emetteur', 'Robinetterie'].map(champ) }, 'distrib').filter((l) => l.kind === 'sub');
ok(subs.map((s) => `${s.title}:${s.items.length}`).join(' ') === 'Organes:2 Émission:1 Organes:1', 'a group that comes back later in a section counts only its own block');
ok(new Set(subs.map((s) => s.key)).size === subs.length, 'each sub-header has its own key');
ok(/\{ flex: 1, fontSize: 14, lineHeight: 18 \}/.test(controle), 'control labels take the row width: never drawn cut');
const releves = read('OptimizedRelevesPanel.js');
ok(/etatCartesRef/.test(releves) && /keyboardDidHide/.test(releves) && /ouvertes\.close\(aFermer\)/.test(releves), 'Relevés cards fold when complete, like every other tab');
console.log(`${n} vérifications OK`);
