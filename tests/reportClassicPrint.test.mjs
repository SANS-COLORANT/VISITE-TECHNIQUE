import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const source=readFileSync(new URL('../reportEditorExporter.js',import.meta.url),'utf8');
const helpers=source.slice(source.indexOf('function checkReportCancelled('),source.indexOf('async function sauvegarderPdfBinaire('));
const pipeline=source.slice(source.indexOf('async function imprimerPdfParFragments('),source.indexOf('// Heavy previews are complete temporary files;'));

function fixture({printErrorAt=0,nativeError=true,cancelAt=0,emptyAt=0,copyErrorAt=0,internalRetryAt=0,splitLot=false}={}){
  const datas=['A','B'].map(id=>({visite:{id,nom_local:id}}));
  const fragments=datas.map((data,i)=>({data,premierLocal:true,photosConfig:[{id:'p'+i,visiteId:data.visite.id}]}));
  const lots=splitLot?[fragments]:fragments.map(f=>[f]);
  const calls=[],deleted=[],logs=[],checkedPhotos=[],copies=[];
  let cancelled=false,copyCalls=0;
  const final={pages:[],getPageCount(){return this.pages.length;},
    async copyPages(chunk,indices){
      copyCalls++;
      if(copyCalls===copyErrorAt)throw Error('copy failed');
      copies.push(chunk.tag);
      return indices.map(i=>({tag:chunk.tag,index:i}));
    },addPage(page){this.pages.push(page);}};
  const deps={
    console:{info(message){logs.push(JSON.parse(message.slice('METRA_REPORT_PROGRESS '.length)));}},
    reportPhotoCacheStats:()=>({hits:0,encoded:0}),
    NativeModules:{MetraPdf:{reportMemoryProfile:async()=>({})}},
    choisirBudgetPdf:()=>8,
    planifierLotsPdf:()=>lots,
    construireHtmlEdite:async(rows,config,photos)=>{
      photos.forEach(()=>config.onPhotoPrepared?.());
      return {html:'<html><body>'+(config.__enteteSeulement?'COVER':rows.map(r=>r.visite.id).join(',')+photos.map(p=>' data-photo-id="'+p.id+'"').join(''))+'</body></html>'};
    },
    extraireEnteteRapport:()=>'<div class="intro">COVER</div>',
    composerHtmlLot:rendered=>rendered.map(r=>r.html).join(''),
    assertReportPhotoIds:(html,ids)=>{
      checkedPhotos.push(ids);
      for(const id of ids)assert.ok(html.includes('data-photo-id="'+id+'"'));
    },
    A4_REPORT_POINTS:{width:595,height:842},ensureReportA4:()=>{},
    lireOctetsFichier:async uri=>new Uint8Array([Number(uri.split('-').at(-1))]),
    FileSystem:{deleteAsync:async uri=>{deleted.push(uri);}},
    PDFDocument:{
      create:async()=>final,
      load:async bytes=>({tag:bytes[0],getPageCount:()=>bytes[0]===emptyAt?0:1,
        getPages:()=>[{}],getPageIndices:()=>[0]}),
    },
    printClassicHtmlToFile:async(options,controls)=>{
      const n=calls.length+1;
      calls.push(options);
      controls.onAttempt({event:'start',attempt:1,elapsedMs:0});
      if(n===cancelAt){cancelled=true;throw Object.assign(Error('cancelled'),{code:'METRA_REPORT_CANCELLED',metraNativePrint:true});}
      if(n===printErrorAt)throw Object.assign(Error('native deadline'),nativeError?{
        code:'METRA_REPORT_PRINT_TIMEOUT',metraNativePrint:true,nativePrintSettled:true,retryExhausted:true,
      }:{});
      if(n===internalRetryAt){
        controls.onAttempt({event:'retry',attempt:1,elapsedMs:120000,code:'METRA_REPORT_PRINT_TIMEOUT'});
        controls.onAttempt({event:'start',attempt:2,elapsedMs:0});
      }
      controls.onAttempt({event:'finish',attempt:n===internalRetryAt?2:1,elapsedMs:10});
      return {uri:'file://part-'+n,numberOfPages:1};
    },
  };
  const run=new Function(...Object.keys(deps),helpers+'\n'+pipeline+'\nreturn imprimerPdfParFragments;')(...Object.values(deps));
  return {calls,deleted,logs,checkedPhotos,copies,final,
    run:()=>run({datas,photosConfig:fragments.flatMap(f=>f.photosConfig),config:{shouldCancel:()=>cancelled}})};
}

test('production classic pipeline uses owned printer for cover and every lot; recovered print appends pages once',async()=>{
  const f=fixture({internalRetryAt:2});
  const result=await f.run();
  assert.equal(f.calls.length,3);
  assert.ok(f.calls[0].html.includes('COVER'));
  assert.ok(f.calls.every(c=>c.width===595&&c.height===842&&c.base64===false));
  assert.deepEqual(f.final.pages.map(p=>p.tag),[1,2,3]);
  assert.deepEqual(result.navigationBatches.flatMap(b=>b.locals.map(l=>l.id)),['A','B']);
  assert.deepEqual(f.checkedPhotos,[['p0'],['p1']]);
  assert.equal(result.metrics.nativePrintCalls,4);
  assert.equal(result.metrics.nativePrintRetries,1);
  assert.equal(result.metrics.printJobs,2);
  assert.deepEqual(f.deleted,['file://part-1','file://part-2','file://part-3']);
  assert.ok(f.logs.some(l=>l.phase==='lot-read-start'));
  assert.ok(f.logs.some(l=>l.phase==='lot-appended'));
  assert.ok(f.logs.every(l=>!JSON.stringify(l).includes('data-photo-id')));
});

test('an exhausted native attempt never falls through to split-lot retries',async()=>{
  const f=fixture({printErrorAt:2,splitLot:true});
  await assert.rejects(f.run(),error=>error.code==='METRA_REPORT_PRINT_TIMEOUT'
    &&error.metraNativePrint&&error.nativePrintSettled&&error.retryExhausted);
  assert.equal(f.calls.length,2,'cover then one bounded lot operation');
  assert.deepEqual(f.final.pages.map(p=>p.tag),[1]);
  assert.deepEqual(f.deleted,['file://part-1']);
});

test('cancel during a native print neither retries nor appends any incomplete pages',async()=>{
  const f=fixture({cancelAt:2,splitLot:true});
  await assert.rejects(f.run(),error=>error.code==='METRA_REPORT_CANCELLED');
  assert.equal(f.calls.length,2);
  assert.deepEqual(f.final.pages.map(p=>p.tag),[1]);
});

test('an empty printed PDF is rejected and removed without reprinting',async()=>{
  const f=fixture({emptyAt:2,splitLot:true});
  await assert.rejects(f.run(),/Impression PDF vide/);
  assert.equal(f.calls.length,2);
  assert.deepEqual(f.final.pages.map(p=>p.tag),[1]);
  assert.deepEqual(f.deleted,['file://part-1','file://part-2']);
});

test('a PDF copy error cannot replay a print or duplicate previously appended pages',async()=>{
  const f=fixture({copyErrorAt:3});
  await assert.rejects(f.run(),/copy failed/);
  assert.equal(f.calls.length,3);
  assert.deepEqual(f.final.pages.map(p=>p.tag),[1,2]);
  assert.deepEqual(f.deleted,['file://part-1','file://part-2','file://part-3']);
});

test('non-Android rejected prints retain the previous split-lot fallback',async()=>{
  const f=fixture({printErrorAt:2,nativeError:false,splitLot:true});
  const result=await f.run();
  assert.equal(f.calls.length,4,'cover, rejected lot, then two individual fragments');
  assert.equal(result.metrics.retriedLots,1);
  assert.deepEqual(f.final.pages.map(p=>p.tag),[1,3,4]);
  assert.deepEqual(result.navigationBatches.flatMap(b=>b.locals.map(l=>l.id)),['A','B']);
});
