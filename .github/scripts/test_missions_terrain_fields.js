// Trames Missions, lots 2 et 3 (05/12) : nouveaux types de champs branchés
// dans le constructeur et la saisie, sans nouvelle permission Android.
// Le comportement (valeurs, reprise, export, levée) est testé par
// tests/missionFormTerrain.test.mjs ; ici, le câblage des écrans.
const fs = require('fs');

const read = (p) => fs.readFileSync(p, 'utf8');
let n = 0;
const need = (text, token, label) => { n += 1; if (!text.includes(token)) throw new Error(`[missions-terrain] ${label} : manque ${token}`); };
const forbid = (text, token, label) => { n += 1; if (text.includes(token)) throw new Error(`[missions-terrain] ${label} : interdit ${token}`); };

const engine = read('missionFormEngine.js');
const fill = read('MissionFormFillScreen.js');
const builder = read('MissionFormBuilderScreen.js');
const inputs = read('MissionFormTerrainInputs.js');
const queries = read('missionFormsQueries.js');
const starters = read('missionFormStarters.js');
const app = JSON.parse(read('app.json'));

for (const type of ['time', 'percent', 'company', 'barcode', 'file', 'signature']) {
  need(engine, `key: '${type}'`, 'type déclaré');
  need(fill, `case '${type}':`, 'type saisissable');
}
// Signature : cadre dans le pied de la feuille (hors défilement), jamais reprise.
need(inputs, 'footer={(', 'cadre de signature hors ScrollView');
need(inputs, 'onPanResponderTerminationRequest: () => false', 'le tracé ne cède pas le geste');
need(inputs, 'pointerEvents="none"', 'le tracé ne capte pas le toucher');
need(inputs, "Alert.alert('Effacer la signature ?'", 'effacer une signature demande confirmation');
need(engine, "l'heure, les photos, les pièces jointes, les signatures et les avis", 'signature jamais reprise');
// Code-barres : caméra existante (expo-camera), saisie à la main toujours possible.
need(inputs, 'barcodeScannerSettings', 'lecture de codes');
need(inputs, 'Saisir à la main', 'repli sans caméra');
// Pièce jointe : rangée dans les documents de la Mission, retrait confirmé.
need(inputs, 'choisirEtAjouterDocumentMission', 'pièce jointe dans les documents de la Mission');
need(inputs, 'Le fichier reste dans les documents de la Mission.', 'retrait de pièce jointe confirmé');
// Entreprise : annuaire de la Mission.
need(fill, 'ajouterEntrepriseMission', 'entreprise saisie ajoutée à l’annuaire');
need(queries, 'export async function queryMissionCompanies', 'annuaire');
// Levée de réserves : lignes des réserves ouvertes, statut mis à jour en terminant.
need(queries, 'export async function queryOpenReserves', 'réserves ouvertes');
need(queries, "STATUT_LEVEE = { 'levée': 'closed', 'partiellement levée': 'in_progress' }", 'levée → statut');
need(builder, 'Réserves ouvertes de la Mission', 'choix des lignes de départ');
need(fill, 'réserve(s) clôturée(s)', 'bilan de levée affiché');
// Modèles du lot 3.
for (const key of ['plan_prevention', 'reception_travaux', 'levee_reserves', 'etat_des_lieux', 'maintenance']) need(starters, `key: '${key}'`, 'modèle');
// Pas de GPS : la permission de localisation reste bloquée dans la version Play.
const blocked = app.expo?.android?.blockedPermissions || [];
n += 1;
if (!blocked.includes('android.permission.ACCESS_FINE_LOCATION')) throw new Error('[missions-terrain] la localisation doit rester bloquée');
for (const file of ['MissionFormTerrainInputs.js', 'MissionFormFillScreen.js', 'missionFormEngine.js']) forbid(read(file), 'expo-location', 'pas de GPS dans les trames');

console.log(`[missions-terrain] ${n} vérifications OK`);
