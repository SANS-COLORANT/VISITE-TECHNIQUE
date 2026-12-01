import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { PDFDocument, PDFName, PDFString, PDFArray, PDFDict } from 'pdf-lib';
import { genererRapportPremiumAndroid } from '../reportPremium/premiumAndroidPipeline.js';
import { MARKER_PREFIX, TOC_LINK_PREFIX } from '../reportPremium/premiumTemplate.js';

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
