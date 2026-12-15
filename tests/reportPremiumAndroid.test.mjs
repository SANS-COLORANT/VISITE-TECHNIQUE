import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { PDFDocument, PDFName, PDFString, PDFArray, PDFDict } from 'pdf-lib';
import { genererRapportPremiumAndroid } from '../reportPremium/premiumAndroidPipeline.js';
import { MARKER_PREFIX, TOC_LINK_PREFIX, construireHtmlCorps } from '../reportPremium/premiumTemplate.js';
import { regrouperAnnexesPremium, PREMIUM_APPENDIX_LIMITS } from '../reportPremium/premiumPrintPlan.js';
import { choisirBudgetPdf } from '../reportPdfFragments.js';

const fonts = await Promise.all(['PTSans-Regular.ttf','PTSans-Bold.ttf'].map(f => readFile(new URL('../assets/report/premium/'+f, import.meta.url))));
const polices = { regular: fonts[0], bold: fonts[1] };
const data = id => ({
  visite: { id, nom_client: 'Client QA', nom_site: 'Site '+id, nom_local: 'Local '+id, date_visite: '2026-12-01' },
  trame: { id: 'icpe_v1', nom: 'ICPE' },
  sections: [{panelId:'controle',title:'Conformité',groups:[{title:'Local',rows:[{label:'Ventilation',type:'controle',avis:'S',comment:'OK'}]}]}],
  remarques: [{poste:'P2',prestation:'Réserve QA',cree_le:'2026-12-01'}],
  materiel: [{designation:'Pompe QA',nombre:'1'}],
  note: 'NOTE_PRIVEE_QA',
});
const photo = i => ({id:'p'+i, label:'QA-PHOTO-'+i, size:'medium'});
const options = (keepLinks, overrides = {}) => {
  const images = Array.from({length:11}, (_,i)=>photo(i));
  const seen = [];
  let max = 0;
  const print = async (html, { orientation }) => {
    assert.ok(!html.includes('NOTE_PRIVEE_QA'));
    max = Math.max(max, [...html.matchAll(/QA-PHOTO-\d+/g)].length);
    const pdf = await PDFDocument.create();
    const p = pdf.addPage(orientation === 'landscape' ? [842,595] : [595,842]);
    if (keepLinks) {
      const links = [...html.matchAll(/href="(https:\/\/metra\.local\/[^"]+)"/g)];
      if (links.length) {
        p.node.set(PDFName.of('Annots'), pdf.context.obj(links.map(([, uri]) => pdf.context.register(pdf.context.obj({
          Type:'Annot', Subtype:'Link', Rect:[15,740,100,760], A:{S:'URI',URI:PDFString.of(uri)},
        })))));
      }
    }
    return pdf.save();
  };
  return { seen, max:()=>max, args:{ datas:[data('a'),data('b')], config:{notes:false}, assets:{}, polices,
    photosParVisite:new Map([['a',images]]), budgetPhotos:4, imprimer:print,
    preparerPhoto:async p=>{seen.push(p.id);return 'data:image/jpeg;base64,AA==';}, ...overrides } };
};
for (const keepLinks of [true,false]) {
  test('premium Android exact pages, no photo loss, links '+keepLinks, async () => {
    const o = options(keepLinks);
    const result = await genererRapportPremiumAndroid(o.args);
    assert.deepEqual(o.seen, Array.from({length:11},(_,i)=>'p'+i));
    assert.ok(o.max() <= 4);
    assert.equal(result.photosPreparees, 11);
    assert.equal(result.modeMarqueurs,keepLinks);
    const pdf = await PDFDocument.load(result.octets);
    assert.ok(pdf.catalog.lookup(PDFName.of('Outlines')));
    for (const item of result.entrees.filter(e=>e.cle)) {
      assert.ok(result.pages[item.cle] >= 3 && result.pages[item.cle] <= pdf.getPageCount());
    }
    assert.equal(pdf.getPage(result.pages['annexe-materiel']-1).getSize().width,842);
    for (const page of pdf.getPages()) {
      const annots = page.node.lookup(PDFName.of('Annots'));
      if (!(annots instanceof PDFArray)) continue;
      for(let j=0;j<annots.size();j++) {
        const a=annots.lookup(j);
        if (!(a instanceof PDFDict)) continue;
        const action=a.lookup(PDFName.of('A'));
        const uri=action instanceof PDFDict ? action.lookup(PDFName.of('URI'))?.decodeText?.() : null;
        assert.ok(!uri?.startsWith(MARKER_PREFIX));
        assert.ok(!uri?.startsWith(TOC_LINK_PREFIX));
      }
    }
    const root=pdf.catalog.lookup(PDFName.of('Outlines'));
    let item=root.lookup(PDFName.of('First'));
    const destinations=[];
    while(item instanceof PDFDict) {
      const dest=item.lookup(PDFName.of('Dest'));
      destinations.push(pdf.getPages().findIndex(p=>String(p.ref)===String(dest.get(0)))+1);
      item=item.lookup(PDFName.of('Next'));
    }
    assert.deepEqual(destinations,[1,2,...result.entrees.filter(e=>e.cle).map(e=>result.pages[e.cle]).sort((a,b)=>a-b)]);
  });
}
test('premium does not silently omit an inaccessible photograph', async ()=>{
  const o = options(false,{preparerPhoto:async()=>null});
  await assert.rejects(genererRapportPremiumAndroid(o.args),/Photo inaccessible/);
});
test('premium cancellation prevents an output', async ()=>{
  let n=0;
  const o = options(false,{verifierAnnulation:()=>{if(++n>5)throw new Error('cancelled');}});
  await assert.rejects(genererRapportPremiumAndroid(o.args),/cancelled/);
});

test('45 visits / 450 photos use bounded jobs without removing content or changing appendix boundaries', () => {
  const datas = Array.from({ length: 45 }, (_, i) => data('site-'+i));
  const photosParVisite = new Map(datas.map((d, i) => [d.visite.id,
    Array.from({ length: 10 }, (_, j) => photo(i*10+j))]));
  const original = JSON.stringify(datas);
  const build = budgetPhotos => construireHtmlCorps({ datas, assets: {}, photosParVisite, fragmenter: true, budgetPhotos });
  const low = build(8), capable = build(16);
  const oldAppendices = low.fragments.filter(f => f.type === 'annexe');
  assert.equal(oldAppendices.length, 45);
  const grouped = regrouperAnnexesPremium(low.fragments);
  const appendices = grouped.filter(f => f.type === 'annexe');
  assert.equal(appendices.length, 8, 'six small tables can share a native print invocation');
  assert.ok(appendices.every(f => f.sourceFragments <= PREMIUM_APPENDIX_LIMITS.fragments && f.rows <= PREMIUM_APPENDIX_LIMITS.rows));
  const regroupedHtml = appendices.map(f => f.html).join('');
  for (const fragment of oldAppendices) assert.ok(regroupedHtml.includes(fragment.html), 'each exact original appendix remains present');
  assert.equal([...regroupedHtml.matchAll(/break-before:page;page-break-before:always/g)].length, 37);
  assert.equal(grouped.filter(f => f.type === 'photo').length, 90, 'unknown/low RAM retains its eight-photo boundary');
  assert.equal(regrouperAnnexesPremium(capable.fragments).filter(f => f.type === 'photo').length, 45);
  assert.deepEqual(grouped.flatMap(f => (f.photos || []).map(p => p.id)), Array.from({ length: 450 }, (_,i) => 'p'+i));
  assert.equal(JSON.stringify(datas), original, 'planning is read-only');
  assert.equal(choisirBudgetPdf({}), 8);
  assert.equal(choisirBudgetPdf({ lowRam: true, memoryClassMb: 256, availableBytes: 2**31 }), 8);
  assert.equal(choisirBudgetPdf({ memoryClassMb: 192, availableBytes: 1024**3 }), 16);
} );

test('premium image budget accounts for decoded large/full photos and retains order', () => {
  const photos = Array.from({ length: 81 }, (_, i) => ({ ...photo(i), size: ['medium','large','full'][i%3] }));
  for (const budgetPhotos of [8,16,24]) {
    const plan = construireHtmlCorps({ datas: [data('a')], assets: {}, photosParVisite: new Map([['a',photos]]), fragmenter: true, budgetPhotos });
    const chunks = plan.fragments.filter(f => f.type === 'photo');
    for (const chunk of chunks) assert.ok(chunk.photos.reduce((n,p) => n + (p.size === 'full' ? 5 : p.size === 'large' ? 3 : 1),0) <= budgetPhotos);
    assert.deepEqual(chunks.flatMap(f => f.photos.map(p => p.id)), photos.map(p => p.id));
  }
});

test('appendix batching respects a new destination, long text and row bounds', () => {
  const make = (n, rows=100, key=null) => ({ type: 'annexe', cle: key, html: `<section>${n}<table>${'<tr><td>Valeur</td></tr>'.repeat(rows)}</table></section>` });
  const source = [make(1,100,'annexe-materiel'),make(2),make(3),make(4),make(5,100,'distinct')];
  const grouped = regrouperAnnexesPremium(source);
  assert.equal(grouped.length, 3);
  assert.equal(grouped[0].sourceFragments, 3);
  assert.equal(grouped[2].cle, 'distinct');
  const big = { type: 'annexe', html: '<section>'+ 'a'.repeat(300*1024) +'</section>' };
  assert.equal(regrouperAnnexesPremium([big,big]).length, 2);
  assert.equal(source[0].html.includes('break-before'), false, 'source fragments are never mutated');
});

test('pipeline diagnostics expose measured print/parse/merge time before a long export completes', async () => {
  const diagnostics = [];
  const o = options(true, { diagnostic: m => diagnostics.push(m) });
  const result = await genererRapportPremiumAndroid(o.args);
  assert.ok(diagnostics.length > 0);
  assert.equal(diagnostics[0].impressions, 1);
  for (const key of ['printMs','parseMs','mergeMs','photoMs','finishMs','elapsedMs','maxHtmlChars']) {
    assert.ok(Number.isFinite(result.metrics[key]) && result.metrics[key] >= 0, key);
  }
  assert.ok(result.metrics.groupedFragments < result.metrics.plannedFragments);
});
