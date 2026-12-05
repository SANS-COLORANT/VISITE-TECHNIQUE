/** Regression: LE CHATER-like duplicates; real SQLite, no customer data or network. */
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const {spawn}=require('node:child_process');
const readline=require('node:readline');
const root=path.resolve(__dirname,'../..');
const source=fs.readFileSync(path.join(root,'intranetStructureDb.js'),'utf8');
let ids=0;
const {selectFreshExistingLocal,reconcileFreshExistingLocal}=new Function('createId',
  source.replace(/^import\s+[\s\S]*?from\s+['"][^'"]+['"];?\s*$/gm,'').replace(/export\s+(?=(?:async\s+)?(?:function|const|let|class)\s)/g,'')+
  '\nreturn {selectFreshExistingLocal,reconcileFreshExistingLocal};')(()=> 'repair-'+(++ids));
const scope={siteId:'site',remoteClientId:'2',remoteSiteId:'2392'};
const local=(id,nom)=>({id,nom});
const entry=(id,designation,siteId='2392')=>({site:{id:siteId},local:{id,designation}});
const payload=(...visites)=>({client:{id:'2'},visites});
function open(filename){
  const child=spawn('python3',[path.join(__dirname,'photo_sqlite_harness.py'),filename],{stdio:['pipe','pipe','inherit']});
  let id=0;const pending=new Map();
  readline.createInterface({input:child.stdout}).on('line',line=>{
    const r=JSON.parse(line),p=pending.get(r.id);if(!p)return;pending.delete(r.id);
    r.error?p.reject(Error(r.error)):p.resolve(r.result);
  });
  child.on('exit',code=>{for(const p of pending.values())p.reject(Error('SQLite exited '+code));pending.clear();});
  const send=(method,sql='',params=[])=>new Promise((resolve,reject)=>{
    const seq=++id;pending.set(seq,{resolve,reject});child.stdin.write(JSON.stringify({id:seq,method,sql,params})+'\n');
  });
  const db={getAllAsync:(sql,p)=>send('all',sql,p),getFirstAsync:async(sql,p)=>(await send('all',sql,p))[0]||null,runAsync:(sql,p)=>send('run',sql,p),execAsync:sql=>send('exec',sql)};
  db.withExclusiveTransactionAsync=async fn=>{await send('run','BEGIN IMMEDIATE');try{const r=await fn(db);await send('run','COMMIT');return r;}catch(e){await send('run','ROLLBACK');throw e;}};
  return {db,send,close:()=>child.stdin.end()};
}
(async()=>{
  assert.equal(selectFreshExistingLocal(payload(entry('3001','Chaufferie B'),entry('3002','Chaufferie C')),{...scope,designation:' Chaufferie   B '}).remoteLocalId,'3001');
  for(const bad of [
    payload(entry('3001','Chaufferie B'),entry('3002','Chaufferie B')),
    payload(entry('3001','Chaufferie B','777')),
    payload(entry('3001','Chaufferie B'),entry('3001','Chaufferie C')),
    payload(entry('3001','Chaufferie B'),entry('3001','Chaufferie B','777')),
    {client:{id:'9'},visites:[entry('3001','Chaufferie B')]},
    payload(entry('3001','Chaufferie BB')),
    payload(entry('not-an-id','Chaufferie B')),
    {visites:null}
  ])assert.ok(!selectFreshExistingLocal(bad,{...scope,designation:'Chaufferie B'}).remoteLocalId);
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'metra-existing-local-'));
  const server=open(path.join(dir,'test.sqlite'));
  const db=server.db;
  try{
    await server.send('migrate','',[0,39]);
    await db.execAsync("INSERT INTO clients(id,nom) VALUES('client','Client'); INSERT INTO sites(id,client_id,nom_site) VALUES('site','client','Site'); INSERT INTO api_client_links(remote_client_id,local_client_id,nom,autorise,payload_json) VALUES('2','client','Client',1,'{}'); INSERT INTO api_site_links(remote_site_id,remote_client_id,local_site_id,nom,payload_json) VALUES('2392','2','site','Site','{}'); INSERT INTO api_client_site_links(remote_client_id,remote_site_id,local_site_id) VALUES('2','2392','site');");
    const refs=[];
    for(const [letter,n] of [...'ABCDEF'].map((l,i)=>[l,3000+i])){
      const id='local-'+letter,remote=String(n);
      await db.runAsync("INSERT INTO installations(id,site_id,type_code,nom,actif) VALUES(?,'site','chaufferie',?,1)",[id,'Chaufferie '+letter]);
      await db.runAsync("INSERT INTO visites(id,site_id,installation_id,trame_id,statut,date_visite,api_remote_local_id) VALUES(?,'site',?,'icpe_v1',?,'2026-11-17',?)",['visit-'+letter,id,letter==='A'?'terminee':'a_completer',letter==='A'?remote:null]);
      await db.runAsync("INSERT INTO controles_visite(visite_id,section_code,cle,avis,commentaire) VALUES(?,'test','Soupape','S','Saisie terrain')",['visit-'+letter]);
      await db.runAsync("INSERT INTO api_local_links(remote_local_id,remote_site_id,designation,local_installation_id,remote_present,reference_json) VALUES(?,'2392',?,?,1,?)",[remote,'Chaufferie '+letter,letter==='A'?id:null,JSON.stringify(entry(remote,'Chaufferie '+letter))]);
      refs.push(entry(remote,'Chaufferie '+letter));
    }
    const before=await db.getAllAsync('SELECT * FROM visites ORDER BY id');
    const controls=await db.getAllAsync('SELECT * FROM controles_visite ORDER BY visite_id');
    const catalog=payload(...refs);
    const namesBefore=await db.getAllAsync('SELECT id,nom FROM installations ORDER BY id');
    // Duplicate on METRA => refuse. An old identity / another owner => refuse.
    await db.runAsync("INSERT INTO installations(id,site_id,type_code,nom,actif) VALUES('duplicate','site','chaufferie','Chaufferie B',0)");
    assert.ok(!(await reconcileFreshExistingLocal(db,scope,local('local-B','Chaufferie B'),catalog)).linked);
    await db.runAsync("DELETE FROM installations WHERE id='duplicate'");
    // Migration 034 automatically renames a linked installation from the remote designation.
    // Use a separate physical site for the conflicting owner, so the negative case cannot
    // rename A or accidentally turn the positive scenario into a duplicate-name scenario.
    await db.execAsync("INSERT INTO sites(id,client_id,nom_site) VALUES('other-site','client','Other site'); INSERT INTO installations(id,site_id,type_code,nom,actif) VALUES('other-owner','other-site','chaufferie','Other owner',1);");
    await db.runAsync("UPDATE api_local_links SET local_installation_id='other-owner' WHERE remote_local_id='3002'");
    const alreadyOwned=await reconcileFreshExistingLocal(db,scope,local('local-C','Chaufferie C'),catalog);
    assert.ok(!alreadyOwned.linked);
    assert.match(alreadyOwned.reason,/déjà rattaché/);
    await db.runAsync("UPDATE api_local_links SET local_installation_id=NULL WHERE remote_local_id='3002'");
    await db.execAsync("DELETE FROM installations WHERE id='other-owner'; DELETE FROM sites WHERE id='other-site';");
    await db.runAsync("INSERT INTO provenances(id,entite_type,entite_id,origine,reference_externe,details_json) VALUES('old','installation','local-D','api_symfony','9999','{}')");
    assert.ok(!(await reconcileFreshExistingLocal(db,scope,local('local-D','Chaufferie D'),catalog)).linked);
    await db.runAsync("DELETE FROM provenances WHERE id='old'");
    await db.runAsync("UPDATE visites SET api_remote_local_id='3004' WHERE id='visit-A'");
    assert.ok(!(await reconcileFreshExistingLocal(db,scope,local('local-E','Chaufferie E'),catalog)).linked);
    await db.runAsync("UPDATE visites SET api_remote_local_id='3000' WHERE id='visit-A'");
    assert.ok(!(await reconcileFreshExistingLocal(db,{...scope,remoteSiteId:'777'},local('local-F','Chaufferie F'),catalog)).linked);
    assert.deepEqual(await db.getAllAsync('SELECT id,nom FROM installations ORDER BY id'),namesBefore,'negative fixtures must not rename A–F');
    for(const letter of 'BCDEF'){
      const result=await reconcileFreshExistingLocal(db,scope,local('local-'+letter,'Chaufferie '+letter),catalog);
      assert.equal(result.linked,true,letter+': '+JSON.stringify(result));
      assert.equal(result.remoteLocalId,String(3000+'ABCDEF'.indexOf(letter)));
    }
    // Repair is idempotent and only writes identity/provenance.
    assert.equal((await reconcileFreshExistingLocal(db,scope,local('local-B','Chaufferie B'),catalog)).linked,true);
    assert.deepEqual(await db.getAllAsync('SELECT * FROM visites ORDER BY id'),before);
    assert.deepEqual(await db.getAllAsync('SELECT * FROM controles_visite ORDER BY visite_id'),controls);
    assert.deepEqual(await db.getAllAsync('SELECT id,nom FROM installations ORDER BY id'),namesBefore,'A–F names preserved');
    assert.equal((await db.getFirstAsync("SELECT COUNT(*) AS n FROM provenances WHERE entite_type='installation' AND origine='api_symfony'")).n,5);
    assert.equal((await db.getFirstAsync("SELECT local_installation_id FROM api_local_links WHERE remote_local_id='3000'")).local_installation_id,'local-A');
    assert.equal((await db.getFirstAsync('SELECT COUNT(*) AS n FROM api_structure_outbox')).n,0);
    assert.equal((await db.getFirstAsync('SELECT COUNT(*) AS n FROM api_visit_outbox')).n,0);
    assert.deepEqual(await db.getAllAsync('PRAGMA foreign_key_check'),[]);
    const sync=fs.readFileSync(path.join(root,'IntranetVisitSync.js'),'utf8');
    assert.ok(sync.includes("['terminee', 'exportee', 'a_completer'].includes(r.statut)"));
    assert.ok(sync.includes("if(visite.statut==='a_completer')await finalizeVisitForUpload(visite.id);"));
    assert.equal((sync.match(/await ensureVisitHierarchy\(visite(?:\.id|Id)\)/g)||[]).length,2);
    console.log('PASS existing-local reconciliation: A preserved, B–F repaired, identity conflicts rejected, visits and controls unchanged; both send paths guarded.');
  }finally{server.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
