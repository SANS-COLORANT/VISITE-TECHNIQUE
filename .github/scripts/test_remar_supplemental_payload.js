/**
 * Real wire-level integration fixture for the REMAR optional-reading incident
 * (Épicéa: primary supply/return and general cold-water meter). Only Symfony
 * transport is mocked; this exercises the production payload builder and
 * note serialization, not just the internal buildCriteria function.
 */
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'../..');
const read=file=>fs.readFileSync(path.join(root,file),'utf8');
function load(file,deps,names){
  const code=read(file)
    .replace(/^import\s+[\s\S]*?from\s+['"][^'"]+['"];?\s*$/gm,'')
    .replace(/export\s*\{[^}]+\};?/g,'')
    .replace(/export\s+(?=(?:async\s+)?(?:function|const|let|class)\s)/g,'');
  return new Function(...Object.keys(deps),code+'\nreturn {'+names.join(',')+'};')
    (...Object.values(deps));
}
const trame=JSON.parse(read('remarTrame.js')
  .match(/const definition = (\{[\s\S]*?\});\s*definition\.excel/)[1]);
const remoteCategoryName=panel=>panel==='p-infos'
  ?'INFORMATION GÉNÉRALE CHAUFFERIE':panel==='p-remar-froid'
    ?'INFORMATION GÉNÉRALE PRODUCTION FROID':trame.ui.labels?.[panel]||panel;
let catId=20,subId=100,criterionId=500;
const remote={
  id:92,nom:'TRAME REMAR CLASSIQUE',
  categories:Object.entries(trame.ui.panels).map(([panel,sections])=>({
    id:catId++,nom:remoteCategoryName(panel),
    sousCategories:Object.entries(sections).map(([section,fields])=>({
      id:subId++,nom:section,
      criteres:fields.map(f=>({id:criterionId++,nom:f.cle,avisApplicable:f.type==='controle'})),
    })),
  })),
};
const source={
  sourceType:'preparation_visite',trame:remote,materiels:[],
  site:{id:41,nom:'Épicéa'},derniereVisite:{id:800,date:'2026-11-01'},
};
const visit={id:'epicea',site_id:'site1',installation_id:'local1',
  trame_id:'remar_v1',statut:'terminee',date_visite:'2026-11-16',
  api_remote_local_id:'110',api_remote_client_id:'40',api_remote_trame_id:'92',
  api_source_remote_visit_id:'800',client_id:'c1'};
const tempDetail=(id,name,value,avis='',commentaire='')=>[
  'chaufferie','','',name,id,'temperature_chaufferie',
  'p-remar-releves','temperature_chaufferie','Valeur',
  value,avis,commentaire,'','Visite courante','°C',
];
let projection={
  hasDynamic:true,familyCounts:{cta:0,vmc:0,froid:0},temperaturesCount:2,
  replacements:new Map(),ambiguous:[],unsupported:[],
  details:[
    tempDetail('temp-in','Primaire aller','70'),
    tempDetail('temp-out','Primaire retour','58','N.R','Mesure à reprendre'),
  ],
};
let meters=[{id:'water-1',label:'Compteur eau froide générale',unite:'m³',
  valeur:'125',destination:'supplementaire'}];
let materialItems=[];
let visitFields=[];
let visitControls=[];
const db={
  getFirstAsync:async sql=>{
    if(sql.includes('FROM visites v JOIN sites'))return visit;
    if(sql.includes('FROM notes'))return {contenu:'Observation terrain conservée'};
    return null;
  },
  getAllAsync:async sql=>{
    if(sql.includes('FROM provenances')&&sql.includes('JOIN reseaux'))return [];
    if(sql.includes('FROM provenances'))
      return [{details_json:JSON.stringify(source),reference_externe:'110',importe_le:'2026-11-16'}];
    if(sql.includes('FROM compteurs'))return meters;
    if(sql.includes('FROM materiel m'))return materialItems;
    if(sql.includes('FROM champs_visite'))return visitFields;
    if(sql.includes('FROM controles_visite'))return visitControls;
    if(sql.includes('FROM champs_visite')||sql.includes('FROM controles_visite')||
       sql.includes('FROM reseaux')||sql.includes('FROM materiel')||
       sql.includes('FROM remarques')||sql.includes('FROM points_mesure_visite'))
      return [];
    throw new Error('Unhandled SQL '+sql);
  },
};
const aliases=load('intranetStorageAliases.js',{},['candidateSectionCodes','resolveAliasValue']);
const mapping=load('remarSymfonyCompleteContract.js',{},
  ['remarMappingsForRemote','isRemarCompleteTrame']);
const exportTools=load('remarDynamicExportDb.js',{},['remarDynamicOwnsMapping']);
const multiline=load('releveMultiligne.js',{pictoTemperature:()=>({})},
  ['formaterReleves','formaterTemperatureGroupee']);
const serializer=load('intranetVisitPayload.js',{
  getDb:async()=>db,obtenirTrame:()=>trame,
  construireRemarDynamiquePourRapport:async()=>projection,
  remarDynamicOwnsMapping:exportTools.remarDynamicOwnsMapping,
  remarMappingsForRemote:mapping.remarMappingsForRemote,
  isRemarCompleteTrame:mapping.isRemarCompleteTrame,
  formaterReleves:multiline.formaterReleves,
  formaterTemperatureGroupee:multiline.formaterTemperatureGroupee,
  candidateStorageCodes:aliases.candidateSectionCodes,
  candidateStoredValue:aliases.resolveAliasValue,
},['buildIntranetVisitPayload','inspectIntranetVisitWirePayload']);
const envoi='c1b4a9e8-21b7-40a5-83b7-1e12b2ce7619';
(async()=>{
  const output=await serializer.buildIntranetVisitPayload('epicea',envoi);
  const wire=serializer.inspectIntranetVisitWirePayload(output.serialized).parsed.visites[0];
  assert.equal(wire.criteres.length,141,'all official criteria must remain');
  assert.equal(wire.notes.length,4,'one user note plus three distinct extra readings');
  assert.equal(wire.notes[0].contenu,'Observation terrain conservée');
  assert.equal(output.summary.remarSupplementalReadingsInNotes,3);
  assert.equal(output.summary.freeTextInVisitNotes,3);
  for(const [id,name,value,unit] of [
    ['temp-in','Primaire aller','70','°C'],
    ['temp-out','Primaire retour','58','°C'],
    ['water-1','Compteur eau froide générale','125','m³'],
  ]){
    const found=wire.notes.find(n=>n.contenu.includes('ID METRA : '+id));
    assert.ok(found,'separate note with METRA identity '+id);
    assert.ok(found.contenu.includes('Nom : '+name),'measure name '+name);
    assert.ok(found.contenu.includes('Valeur : '+value),'unaltered value '+value);
    assert.ok(found.contenu.includes('Unité : '+unit),'unaltered unit '+unit);
    assert.ok(found.contenu.includes('hors critère Symfony officiel'),
      'source clearly marked as complementary');
  }
  assert.ok(wire.notes.find(n=>n.contenu.includes('temp-out')).contenu.includes('Avis : N.R'));
  assert.ok(wire.notes.find(n=>n.contenu.includes('temp-out')).contenu.includes('Mesure à reprendre'));
  assert.ok(wire.notes.every(note=>note.contenu.length<=1000),'note size bound respected');
  assert.ok(wire.criteres.every(c=>!/(^|\n)(70 °C|58 °C|125 m³)/.test(c.commentaire)),
    'no false wiring into heating, ECS or other official criterion');
  const replay=await serializer.buildIntranetVisitPayload('epicea',envoi);
  assert.equal(replay.serialized,output.serialized,'identical payload on preview and replay');
  // No current observation must not generate a fictitious note.
  projection={...projection,details:projection.details.map(row=>
    [...row.slice(0,9),'','','',...row.slice(12)])};
  meters=[{...meters[0],valeur:''}];
  const blank=await serializer.buildIntranetVisitPayload('epicea',envoi);
  assert.equal(blank.summary.remarSupplementalReadingsInNotes,0);
  assert.equal(blank.payload.visites[0].notes.length,1);
  assert.ok(!blank.serialized.includes('Heure de visite'),
    'an older visit without a stored hour never gains the current clock time');

  // Extra visit metadata uses the existing notes contract when Symfony has
  // no official hour criterion. Assert the serialized wire, not a projection.
  const hourField={section_code:'infos.informations_g_n_rales',cle:'Heure de visite',valeur:'09:35'};
  visitFields=[hourField];
  const timed=await serializer.buildIntranetVisitPayload('epicea',envoi);
  const timedWire=serializer.inspectIntranetVisitWirePayload(timed.serialized).parsed.visites[0];
  assert.equal(timedWire.date,visit.date_visite,'hour metadata never rewrites the server visit date');
  assert.equal(timedWire.criteres.length,141,'no invented criterion ID');
  assert.equal(timedWire.notes.length,2,'one personal note and one explicitly labelled hour');
  assert.equal(timedWire.notes[0].contenu,'Observation terrain conservée');
  assert.match(timedWire.notes[1].contenu,/Heure de visite \(information METRA\)/);
  assert.ok(timedWire.notes[1].contenu.endsWith('\n09:35'));
  assert.equal((timed.serialized.match(/09:35/g)||[]).length,1,'hour is carried only once');
  assert.equal((await serializer.buildIntranetVisitPayload('epicea',envoi)).serialized,timed.serialized,
    'a repeated preview/send creates no duplicate notes');
  visitFields=[{...hourField,valeur:''}];
  const clearedTime=await serializer.buildIntranetVisitPayload('epicea',envoi);
  assert.deepEqual(clearedTime.payload.visites[0].notes,blank.payload.visites[0].notes,
    'explicitly cleared hour does not reuse an earlier value');

  // A published, matched hour criterion takes precedence over the note.
  // These IDs belong to this explicit frozen Symfony fixture.
  const infoFields=trame.ui.panels['p-infos']['Informations générales'];
  const infoRemote=remote.categories.find(category=>category.nom==='INFORMATION GÉNÉRALE CHAUFFERIE')
    .sousCategories.find(section=>section.nom==='Informations générales');
  infoFields.push({cle:'Heure de visite',type:'champ'});
  const officialHour={id:99991,nom:'Heure de visite',avisApplicable:false};
  infoRemote.criteres.push(officialHour);
  visitFields=[hourField];
  const officialTime=await serializer.buildIntranetVisitPayload('epicea',envoi);
  const officialWire=serializer.inspectIntranetVisitWirePayload(officialTime.serialized).parsed.visites[0];
  assert.equal(officialWire.criteres.find(row=>row.critereId===99991).commentaire,'09:35');
  assert.deepEqual(officialWire.notes,blank.payload.visites[0].notes,'official criterion prevents a duplicate hour note');
  assert.equal((officialTime.serialized.match(/09:35/g)||[]).length,1);
  officialHour.avisApplicable=true;
  visitFields=[{...hourField,section_code:'infos.ancien_alias',valeur:'11:01'}, {...hourField,valeur:''}];
  visitControls=[{...hourField,avis:'N.R',commentaire:'12:15'}];
  const clearedOfficial=await serializer.buildIntranetVisitPayload('epicea',envoi);
  const clearedCriterion=clearedOfficial.payload.visites[0].criteres.find(row=>row.critereId===99991);
  assert.equal(clearedCriterion.commentaire,'/','empty authoritative hour ignores an old alias and control comment');
  assert.equal(clearedCriterion.avis,'N.R','existing control opinion remains independent');
  assert.deepEqual(clearedOfficial.payload.visites[0].notes,blank.payload.visites[0].notes);
  visitFields=[];
  const oldOfficial=await serializer.buildIntranetVisitPayload('epicea',envoi);
  assert.equal(oldOfficial.payload.visites[0].criteres.find(row=>row.critereId===99991).commentaire,'/',
    'absence of a stored hour does not reuse the historical control value');
  infoFields.pop();
  infoRemote.criteres.pop();
  visitControls=[];
  // "Matériel 15 / désignation": a linked, active physical equipment from
  // THIS visit's installation supplies an authoritative missing designation.
  materialItems=[{
    id:'mat-15',equipement_id:'same-installation-equip',
    categorie:'CTA',nombre:'1',designation:'',linked_equipment_designation:'CTA soufflage',
    etat:'Bon',intranet_reference_state:null,
  }];
  const repaired=await serializer.buildIntranetVisitPayload('epicea',envoi);
  assert.equal(repaired.payload.visites[0].materiels[0].designation,'CTA soufflage');
  assert.equal(materialItems[0].designation,'','export repair does not mutate visit snapshot');
  // An orphaned line still blocks rather than creating a fictitious
  // equipment identity or deleting the line from Symfony.
  materialItems=[{...materialItems[0],linked_equipment_designation:''}];
  await assert.rejects(()=>serializer.buildIntranetVisitPayload('epicea',envoi),
    error=>/Matériel 1 \/ désignation : valeur obligatoire/.test(
      Array.isArray(error.issues)?error.issues.join(' | '):String(error)));
  console.log('PASS complete REMAR V1 wire notes, visit time with/without an official criterion, 3 supplemental readings, no false destinations, replay, material identity and empty semantics');
})().catch(e=>{console.error(e);process.exitCode=1;});
