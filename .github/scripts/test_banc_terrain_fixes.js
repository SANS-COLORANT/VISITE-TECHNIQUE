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
const comptes = new Function(`${pick(generic, /export function compteParDefaut[\s\S]*?\n}\n/, 'compteParDefaut')}${pick(generic, /export function estCompteParDefaut[\s\S]*?\n}\n/, 'estCompteParDefaut')} return { compteParDefaut, estCompteParDefaut };`.replace(/export /g, ''))();
ok(comptes.compteParDefaut('S.O') === '0' && comptes.estCompteParDefaut('Nb', 'S.O') && comptes.estCompteParDefaut('Nombre de logements desservis', 'S.O'), '« Tout en S.O » sets empty counts to 0 in every trame');
ok(/estCompteParDefaut\(item\.field\.cle, avis\)/.test(generic), 'the bulk action uses the shared count rule');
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
ok(/useCartesAutomatiques\(/.test(releves) && /keyboardDidHide/.test(kit) && /ouvertes\.close\(aFermer\)/.test(kit), 'Relevés cards fold when complete, like every other tab');
// 4. Deuxième passage RCU : constats corrigés pour toutes les trames.
ok(/if \(visibleSelonFiltre\(item, 'todo'\)\) aFaire \+= 1;/.test(generic), '« À faire » counts empty fields too, like « éléments encore à renseigner »');
const photo = read('ControlPhotoAction.js');
const enLigne = new Function(`const AVIS_PHOTO = new Set(['S', 'N.S', 'S.O', 'N.R', 'N.V']); const LARGEUR_EN_LIGNE = 600;
${pick(photo, /export function photoEnLigne[\s\S]*?\n}\n/, 'photoEnLigne').replace('export ', '')} return photoEnLigne;`)();
ok(enLigne('S', 1200) && !enLigne('N.S', 1200) && !enLigne('S', 390), 'tablet: photo icon in the row outside N.S; N.S and phones keep the block');
ok(/if \(!isNs && !detail\) return/.test(photo) && /avis=\{avis\} detail \/>/.test(controle), 'lists never show the « Facultative » block outside N.S; the detail sheet does');
ok(/Périmètre \$\{p\}/.test(controle) && /modifierRemarqueVisite\(remarque\.id, \{ perimetre: p \}\)/.test(controle), 'the perimeter of a control reserve can be changed in one touch');
ok(/cle:'ecs'[^\n]*perimetre:'Secondaire'/.test(equip), 'declared ECS exchanger is created Secondaire in a sous-station');
const regulation = read('OptimizedRegulationPanel.js');
ok(/useCartesAutomatiques\(/.test(regulation) && /useCartesAutomatiques\(/.test(releves) && /export function useCartesAutomatiques/.test(kit), 'Relevés and Régulation share the card rules: first incomplete opens, complete folds');
ok(/commentaireAvecMesure\(commentaire, mesure, ''\)/.test(controle), 'the measured value is not repeated in the comment line');
// 5. Saisie des réserves (« Oui, les 3 ») : toutes les trames.
ok(comptes.compteParDefaut('S') === '1' && comptes.compteParDefaut('N.S') === '1' && comptes.compteParDefaut('N.R') === null, '« Tout en S » / « N.S » set the empty equipment count to 1');
ok(comptes.estCompteParDefaut('Nb', 'S') && !comptes.estCompteParDefaut('Nombre de logements desservis', 'S') && !comptes.estCompteParDefaut("Nb d'équipements", 'S'), 'only the equipment « Nb » is set to 1, other counts are never guessed');
ok(/Nb mis à 1, à corriger/.test(generic), 'the toast says Nb was set to 1');
const regles = new Function(read('reserveSaisieRegles.js').replace(/export /g, '') + '; return { nombreSaisi, prixDepuisQuantite, prixUnitaireDeduit, composerPhrase, ORGANES_RESERVE, UNITES_RESERVE };')();
ok(regles.prixDepuisQuantite('3', '45') === 135 && regles.prixDepuisQuantite('2,5', '12,4') === 31, 'price = quantity × unit price, decimal comma accepted');
ok(regles.prixDepuisQuantite('3', '') === null && regles.prixDepuisQuantite('', '45') === null, 'no unit price: the price is never invented');
ok(regles.prixUnitaireDeduit(135, 3) === 45 && regles.prixUnitaireDeduit(8500, null) === null, 'the unit price is read back from a reserve priced by quantity');
const organe = (nom) => regles.ORGANES_RESERVE.find((o) => o.nom === nom);
ok(regles.composerPhrase('fuite', organe('vanne')) === 'Reprendre la fuite sur la vanne', 'organ + finding: « Reprendre la fuite sur la vanne »');
ok(regles.composerPhrase('fonctionnement', organe('circulateur')) === 'Vérifier le fonctionnement du circulateur'
  && regles.composerPhrase('remplacer', organe('échangeur')) === "Remplacer l'échangeur"
  && regles.composerPhrase('absent', organe('soupape de sécurité')) === 'Mettre en place une soupape de sécurité', 'articles and contractions are right');
const remarkDb = read('remarkDb.js');
ok(/'quantite', 'unite'/.test(remarkDb) && /UNITES_RESERVE\.includes\(value\)/.test(remarkDb), 'quantity and unit are saved on the reserve');
ok(/colonnesReserveManquantes/.test(read('database/migrations/058_reserve_quantite.js')) && /migration058/.test(read('database/migrations/index.js')) && /DATABASE_SCHEMA_VERSION = 58;/.test(read('database/constants.js')), 'migration 058 adds quantity and unit');
{
  const m58 = new Function(read('database/migrations/058_reserve_quantite.js').replace(/export /g, '') + '; return { colonnesReserveManquantes, migration058, VOCABULAIRE_MISSIONS_SQL };')();
  ok(m58.colonnesReserveManquantes([{ name: 'id' }]).map((c) => c[0]).join() === 'quantite,unite', 'a tablet that never had the columns gets both');
  ok(m58.colonnesReserveManquantes([{ name: 'quantite' }, { name: 'unite' }]).length === 0, 'a tablet of the field lineage (old 054) gets no duplicate column');
  ok(/CREATE TABLE IF NOT EXISTS mission_vocabulary/.test(m58.VOCABULAIRE_MISSIONS_SQL), 'a tablet of the field lineage gets the Missions vocabulary it skipped');
  ok(/typeof migration\.run === 'function'/.test(read('database/migrate.js')), 'the runner runs code migrations');
}
ok(/\[row\.quantite \?\? null, row\.unite \?\? null\]/.test(read('visitCarryForwardDb.js')), 'quantity and unit follow the reserve to the next visit');
const saisie = read('ReserveSaisie.js');
ok(/WHERE id<>\? AND quantite>0 AND estimatif>0/.test(saisie), 'the learned unit price comes only from reserves already priced by quantity');
for (const f of ['OptimizedRemarksPanel.js', 'PersistentControleGenerique.js']) ok(/<QuantitePrix /.test(read(f)), `${f}: price by quantity in the reserve sheet`);
for (const f of ['OptimizedRemarksPanel.js', 'PersistentControleGenerique.js', 'PresetControleGenerique.js', 'VmcControleGenerique.js', 'PreAllumageCompactControl.js', 'VisiteScreen.js', 'RemarDynamicPanel.js']) ok(/<PhrasesReserve /.test(read(f)), `${f}: organ phrases where a reserve is typed`);
// 6. Moins de gestes (« Les 1, 2 et 3 ») : toutes les trames.
const generic2 = read('TrameGenericPanel.js');
const contexte = new Function(`${pick(generic2, /export function productionSansCombustion[\s\S]*?\n}\n/, 'productionSansCombustion')}${pick(generic2, /const RE_RUBRIQUE_COMBUSTION = .*\n/, 'RE')}${pick(generic2, /export function avisPropose[\s\S]*?\n}\n/, 'avisPropose')} return { productionSansCombustion, avisPropose };`.replace(/export /g, ''))();
const prod = (v) => ({ 'infos.description_des_principaux_quipements||Production primaire': v });
ok(contexte.productionSansCombustion(prod('Réseau de chaleur'), false) && contexte.productionSansCombustion({}, true), 'sous-station (réseau de chaleur, or RCU trame without production): no combustion');
ok(!contexte.productionSansCombustion(prod('Chaudière gaz'), true) && !contexte.productionSansCombustion({}, false), 'a gas boiler or an unknown ICPE production is never « sans combustion »');
ok(['Ligne alimentation gaz', 'Coupure extérieure combustible', 'Conduits de fumées'].every((t) => contexte.avisPropose(t, true) === 'S.O')
  && contexte.avisPropose('Coupure extérieure électrique', true) === 'S' && contexte.avisPropose('Ligne alimentation gaz', false) === 'S', 'tab-wide: gas, fuel and flue groups in S.O only without combustion');
ok(/Tout l'onglet en S/.test(generic2) && /toutLOnglet\(\)/.test(generic2) && /annulerAvisMasse\(resultats\)/.test(generic2), 'one « Tout l\'onglet en S » button, undoable in one touch');
const suivant2 = read('champSuivant.js');
const sous = new Function(`${pick(suivant2, /export function estSousEcran[\s\S]*?\n}\n/, 'estSousEcran').replace('export ', '')} return estSousEcran;`)();
ok(sous({ x: 20, y: 900, w: 200, h: 40 }, 1280, 800) && !sous({ x: 1300, y: 900, w: 200, h: 40 }, 1280, 800) && !sous({ x: 20, y: 500, w: 200, h: 40 }, 1280, 800), '« Suivant » past the bottom: the field below on the same page is a candidate, not the next pager tab');
ok(/dessous: true/.test(suivant2) && /!dessous && y > ly \+ lh/.test(read('useListScrollMemory.js')), 'the list scrolls the field below the screen into view, then it gets the focus');
const eqr = new Function(read('equipementSaisieRegles.js').replace(/export /g, '') + '; return { fusionnerModelesAppris, perimetreAppris, anneesProposees, suivantDeSerie };')();
const cat = eqr.fusionnerModelesAppris([{ categorie: 'Échangeur', marque: 'Alfa Laval', nom: 'M10' }], [{ categorie: 'Échangeur', marque: 'Alfa Laval', modele: 'CB112' }, { categorie: 'Echangeur', marque: 'alfa laval', modele: 'm10' }, { categorie: 'X', marque: '' }]);
ok(cat.length === 2 && cat[1].appris && cat[1].modele === 'CB112', 'models typed by hand become searchable, without duplicates');
ok(eqr.perimetreAppris([{ perimetre: 'Secondaire', n: 3 }]) === 'Secondaire' && eqr.perimetreAppris([{ perimetre: 'Secondaire', n: 1 }]) === null && eqr.perimetreAppris([{ perimetre: 'Secondaire', n: 3 }, { perimetre: 'Primaire', n: 2 }]) === null, 'perimeter taken only when chosen 2 times or more, at 75 %');
ok(eqr.anneesProposees([{ id: 1, annee: '2015' }, { id: 2, annee: '2019' }, { id: 3, annee: 'x' }, { id: 4, annee: '2015' }], 9).join() === '2019,2015' && eqr.anneesProposees([{ id: 2, annee: '2019' }], 2).length === 0, 'years already typed in the visit, most recent first');
ok(eqr.suivantDeSerie(['a', 'b', 'c'], 'a') === 'b' && eqr.suivantDeSerie(['a', 'b'], 'b') === null, '« + Équipement suivant » opens the next sheet of the series');
const equip2 = read('GuidedEquipmentPanel.js');
ok(/fusionnerModelesAppris\(r\|\|\[\],saisis/.test(equip2) && /perimetreAppris\(/.test(equip2) && /annees=\{anneesProposees/.test(equip2) && /suivantDeSerie\(serieSuiteRef\.current,fiche\.id\)/.test(equip2), 'equipment sheet uses learned models, perimeter, years and series');
ok(!/etat/.test(read('equipementSaisieRegles.js').replace(/L'état constaté n'est jamais repris[^\n]*/, '').replace(/\/\*\*[\s\S]*?\*\//, '')), 'the observed condition is never prefilled');
// 7. Relecture avant le banc.
ok(/quantite=CASE WHEN estimatif IS \? THEN quantite ELSE NULL END/.test(read('remarkDb.js')) && /\[estimatif, estimatif, poste/.test(read('remarkDb.js')), 'a new cause (new price) drops the old quantity; the same price keeps it');
ok(/quantite: null, unite: null/.test(controle) || /quantite: null, unite: null/.test(read('PersistentControleGenerique.js')), 'the control sheet forgets the old quantity with the new cause');
ok(/<QuantitePrix key=\{`\$\{remarque\.id\}\|\$\{remarque\.origine/.test(read('PersistentControleGenerique.js')), 'price-by-quantity block restarts with the new cause');
ok(/!\/à préciser\\.\?\$\/\.test\(remarque\.prestation\)/.test(read('PreAllumageCompactControl.js')), 'pré-allumage: the typed text replaces « à préciser »');
ok(eqr.fusionnerModelesAppris([], [{ marque: 'NC' }, { marque: 'Inconnu' }, { marque: '-' }, { marque: 'Grundfos', modele: 'Magna3' }]).length === 1, 'placeholder brands (NC, Inconnu, -) are never proposed');
ok(/Passer \$\{nS\} contrôle\$\{nS > 1 \? 's' : ''\} en S\$\{nSO \?/.test(generic2) && /text: 'Valider', onPress: \(\) => \{ toutLOnglet\(\)/.test(generic2), 'the tab-wide action asks once before setting the whole tab');
ok(/useHauteurClavier\(\)/.test(read('CarteOngletSuivant.js')) && /if \(!nextPanel \|\| !onNextPanel\) return espace;/.test(read('CarteOngletSuivant.js')) && /const suite = <CarteOngletSuivant/.test(read('VisiteScreen.js')), 'every tab leaves room under its list for the keyboard: the last field can be lifted');
ok(read('champSuivant.js').includes("Original.State?.currentlyFocusedInput?.()?.blur?.()") && read('champSuivant.js').includes("Keyboard.addListener('keyboardDidHide'"), 'closing the keyboard (Back) ends the input: a value saved on blur is never lost');
ok(read('VisiteScreen.js').includes('titre="Ou plus précis · organe puis constat"'), 'the quick anomaly sheet tells its organ phrases apart from the tab motifs (Fuite, Corrosion twice)');
// Cibles tactiles : 48 dp au moins (norme Android), une seule constante.
ok(/export const CIBLE_MIN = 48;/.test(read('styles.js')), 'one shared minimum touch target, 48 dp');
for (const [f, motif] of [
  ['VisitChrome.js', /chip: \{[^}]*minHeight: CIBLE_MIN/], ['VisitChrome.js', /size = CIBLE_MIN/], ['VisitChrome.js', /act: \{[^}]*minHeight: CIBLE_MIN/],
  ['VisitKit.js', /seg: \{[^}]*minHeight: CIBLE_MIN/], ['VisitKit.js', /smallBtn: \{[^}]*minHeight: CIBLE_MIN/], ['VisitKit.js', /tileBtn: \{ width: CIBLE_MIN, height: CIBLE_MIN/],
  ['TrameGenericPanel.js', /massePetit: \{[^}]*minHeight: CIBLE_MIN/], ['PersistentControleGenerique.js', /boutonAvis\('S', \{ width: CIBLE_MIN \}\)/],
  ['ControlPhotoAction.js', /height: CIBLE_MIN, minHeight: CIBLE_MIN/], ['GuidedEquipmentPanel.js', /typeChip:\{[^}]*minHeight:CIBLE_MIN/],
  ['ReserveSaisie.js', /minHeight: CIBLE_MIN, paddingVertical: 6 \}, pris/], ['BottomTabBar.js', /width: CIBLE_MIN, height: CIBLE_MIN/],
  ['VisiteScreen.js', /const headerBtn = appareilTablette \? CIBLE_MIN : 44;/],
]) ok(motif.test(read(f)), `${f}: touch target at least 48 dp (${motif.source.slice(0, 40)})`);
ok(read('styles.js').includes('chipOpt: { minHeight: CIBLE_MIN,') && read('styles.js').includes('avisChip: { flex: 1, minHeight: CIBLE_MIN,'), 'shared chips and avis buttons are 48 dp everywhere');

// Recherche : la carte du champ trouvé s'ouvre aussi dans Relevés et Régulation.
const rc = new Function(read('rechercheCarte.js').replace(/export /g, '') + '; return { carteRecherche };')();
ok(rc.carteRecherche('p-releves', 'Températures et pH', 'EAU CHAUDE SANITAIRE: T° stockage (°C)') === 'temperatures', 'searching T° stockage opens the Températures et pH card');
ok(rc.carteRecherche('p-releves', 'Relevés des compteurs et manomètres', 'Index compteur eau') === 'compteurs' && rc.carteRecherche('p-releves', 'Relevés des compteurs et manomètres', 'Pression chauffage') === 'pressions', 'meters and pressures open their own card');
ok(rc.carteRecherche('p-regulation', 'Réseau ECS', 'x') === 'ecs' && rc.carteRecherche('p-regulation', 'Cascade chaudières', 'x') === 'cascade' && rc.carteRecherche('p-equip', 'x', 'y') === null, 'regulation cards open, other tabs untouched');
ok(/OptimizedRelevesPanel[^\n]*searchTarget=\{searchTarget\}/.test(read('VisiteScreen.js')) && /OptimizedRegulationPanel[^\n]*searchTarget=\{searchTarget\}/.test(read('VisiteScreen.js')), 'the search target reaches the card tabs');
ok(/carteRecherche\(searchTarget\?\.pid/.test(read('OptimizedRelevesPanel.js')) && /carteRecherche\(searchTarget\?\.pid/.test(read('OptimizedRegulationPanel.js')), 'Relevés and Régulation open the searched card');
ok(/chevronBtn: \{ width: CIBLE_MIN, minHeight: CIBLE_MIN/.test(read('VisitKit.js')) && /filterItem: \{[^}]*minHeight: CIBLE_MIN/.test(read('VisitKit.js')) && /bannerAction: \{ minHeight: CIBLE_MIN/.test(read('VisitKit.js')), 'card chevrons, filter segments and card actions are 48 dp');
ok(/tileHead: \{[^}]*minHeight: CIBLE_MIN/.test(read('VisitKit.js')) && /tileValue: \{[^}]*minHeight: CIBLE_MIN/.test(read('VisitKit.js')) && /!onPressText && \{ minHeight: CIBLE_MIN \}/.test(read('VisitKit.js')), 'reading tiles: value, label rename and clear are 48 dp');
ok(/photoBtn: \{ minHeight: CIBLE_MIN/.test(read('styles.js')) && /addBtn: \{[^}]*minHeight: CIBLE_MIN/.test(read('OptimizedPhotoPanel.js')) && /iconBtn:\{width:CIBLE_MIN,height:CIBLE_MIN/.test(read('GuidedEquipmentPanel.js')), 'photo buttons and equipment search are 48 dp');
// Missions au banc 05/12 : feuilles au-dessus de la barre des tâches, statuts traduits, mesures en une touche.
ok(/export const BAS_SYSTEME = Math\.max\(0, Math\.round\(initialWindowMetrics\?\.insets\?\.bottom/.test(read('styles.js')) && read('styles.js').includes('paddingHorizontal: 10, paddingBottom: 12 + BAS_SYSTEME }'), 'every bottom sheet (modalOverlay) stays above the Android navigation or task bar');
ok(/export function KeyboardOverlay\(\{ children, style \}\)/.test(read('keyboardInset.js')) && read('keyboardInset.js').includes('const repos = { paddingBottom: Math.max(12, bottom + 12) };') && read('keyboardInset.js').includes('overlap ? { paddingBottom: 12 + overlap }'), 'keyboard-aware sheets keep the system bottom inset by default, without doubling it over the keyboard');
ok(/missionLabel\('pointStatus', row\.status\)/.test(read('missionVisitAutofillDb.js')) && /missionLabel\('actionStatus', row\.status\)/.test(read('missionVisitAutofillDb.js')), 'mission known-values summary shows statuses in French (no raw « open »)');
const mp = new Function(read('missionMesuresProposees.js').replace(/export /g, '') + '; return { mesuresProposees, MESURES_COURANTES };')();
const props = mp.mesuresProposees({ saisies: [{ type: 'Temperature depart', unit: 'C' }, { type: 'Pression', unit: 'bar' }], metier: [{ type: 'Débit air', unit: 'm³/h' }] });
ok(props[0].type === 'Temperature depart' && props[1].type === 'Pression' && props[2].type === 'Débit air', 'measure types already taken in the visit come first, then the trade list');
ok(!props.some((m) => m.type === 'Température départ') && props.every((m) => !('value' in m)), 'no duplicate type (accents ignored) and never a value');
ok(mp.mesuresProposees({}).length === mp.MESURES_COURANTES.length && mp.mesuresProposees({ max: 2 }).length === 2, 'common measures when nothing is known, capped');
ok(read('MissionVisitScreen.js').includes('mesuresEnUneTouche.map((m)') && read('MissionVisitScreen.js').includes('returnKeyType="done" onSubmitEditing={addMeasure}'), 'measure sheet: type and unit in one tap, OK on the last field saves');
ok(read('MissionQuickStartScreen.js').includes('placeholder="Client (facultatif)" returnKeyType="done"'), 'new mission: the last field closes the keyboard instead of « Suivant »');
ok(read('MissionReceptionBoardScreen.js').includes("navigation.navigate('MissionEquipment', { missionId })"), 'empty OPR board offers to add equipment');
ok(/accessibilityLabel=\{`Rattacher \$\{v\.nom_site\} à un client`\}[^\n]*minHeight: CIBLE_MIN/.test(read('HomeScreen.js')), 'visits home: « Rattacher » is 48 dp');
ok(!read('App.js').includes('<GlobalHomeButton') && (read('App.js').match(/onHome=\{goMissionsHome\}/g) || []).length >= 40 && read('App.js').includes('accessibilityLabel="Tableau de bord Missions"'), 'Missions: the home shortcut lives in the header, no floating button over the bottom actions');
ok(read('HomeScreen.js').includes('size={CIBLE_MIN}><CvcIcon name="document"') && read('HomeScreen.js').includes('accessibilityLabel="Ajouter un client" onPress={() => setModalVisible(true)} style={{ minHeight: CIBLE_MIN'), 'visits home: Excel import and Ajouter un client are 48 dp');
// Suivi de travaux au banc 05/12 : clavier, constructeur, reprise.
const ki = read('keyboardInset.js');
const kov = new Function(pick(ki, /export function keyboardOverlap[\s\S]*?\n}\n/, 'keyboardOverlap').replace('export ', '') + '; return keyboardOverlap;')();
ok(kov(1303, 921) === 382 && kov(1303, 921, 30) === 412 && kov(500, 921, 30) === 0, 'keyboard overlap adds the status bar: measureInWindow starts below it, screenY at the top of the screen');
ok(ki.includes('keyboardOverlap(y + h, keyboardTop, StatusBar.currentHeight)'), 'every keyboard-aware view (root, sheets) uses the same reference as the keyboard');
ok((read('champSuivant.js').match(/hautClavierFenetre\(/g) || []).length >= 3, 'hidden-field detection compares the keyboard in the measure reference');
const fb = read('MissionFormBuilderScreen.js');
ok(fb.includes('libelleValeurCondition(parent, field.showIf.value)') && fb.includes("VERDICTS.find((x) => x.key === v)?.label || v"), 'builder: a condition reads « Non conforme », never the key « nok »');
ok(fb.includes('`minimum ${field.min}`') && !fb.includes("seuils ${field.min ?? '…'}"), 'builder: a single bound reads « minimum 0 », not « seuils 0 – … »');
ok(fb.includes("${fields.filter((f) => f.type !== 'section').length} champ(s).`"), 'saved trame: the same field count as the library (sections not counted)');
const ff = read('MissionFormFillScreen.js');
ok(ff.includes('reprisVisibles.length ? <StatusPill') && ff.includes("placeholder={field.reserveOnNok ? 'Constat (repris dans la réserve)' : 'Constat'}"), 'form: « à revoir » counts shown fields only; the note mentions a reserve only when one is created');
ok(ff.includes("if (!remplie) { retirer(); return; }") && ff.includes("{ text: 'Retirer', style: 'destructive', onPress: retirer }"), 'table: a filled row asks before being removed, an empty one goes at once');
console.log(`${n} vérifications OK`);
