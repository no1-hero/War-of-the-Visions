import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const root=new URL('../',import.meta.url);
const read=name=>readFile(new URL(name,root),'utf8');
const importText=source=>import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
const {esperFilterSettings,filterEspers}=await importText(
  (await read('worker/lookup-text.js'))+'\n'+(await read('worker/esper-filters.js'))+
  '\nexport {esperFilterSettings,filterEspers};');
const sample=[
  {id:'fast',name:'Fast',statValues:{spd:20,atk:80},elements:['Fire'],boardRecorded:true,evocationRecorded:false,boardBonuses:{agi:['AGI +1']},evocationFacets:[]},
  {id:'strong',name:'Strong',statValues:{spd:10,atk:120},elements:['Earth','Non-elemental'],boardRecorded:false,evocationRecorded:true,boardBonuses:{},evocationFacets:['heal']},
  {id:'unknown',name:'Unknown',statValues:{atk:0},elements:[],boardBonuses:{},evocationFacets:[]},
];
const criteria=(f1,o1,v1, f2='',o2='',v2='',join='and')=>({'esper-field1':f1,'esper-op1':o1,'esper-value1':v1,
  'esper-field2':f2,'esper-op2':o2,'esper-value2':v2,'esper-join':join});
const apply=params=>filterEspers(sample,esperFilterSettings(new URLSearchParams(params))).map(row=>row.id);
assert.deepEqual(apply({stat:'atk',min:'90'}),['strong'],'simple minimum-stat URLs are unchanged');
const two=criteria('spd','gte','20','atk','gt','100');
assert.deepEqual(apply(two),[]);
assert.deepEqual(apply({...two,'esper-join':'or'}),['fast','strong']);
assert.deepEqual(apply({...two,'esper-join':'or',element:'Earth'}),['strong'],'advanced group is independent of the quick filters');
assert.deepEqual(apply(criteria('spd','ne','10')),['fast'],'unknown does not pass inequality');
assert.deepEqual(apply(criteria('spd','blank','')),['unknown']);
assert.deepEqual(apply(criteria('atk','eq','0')),['unknown'],'zero is a recorded value');
assert.deepEqual(apply(criteria('atk','lte','80')),['fast','unknown']);
assert.deepEqual(apply(criteria('element','eq','Non-elemental')),['strong']);
assert.deepEqual(apply(criteria('element','ne','Earth')),['fast'],'unknown is not non-Earth');
assert.deepEqual(apply(criteria('recorded-board','eq','no')),['strong']);
assert.deepEqual(apply(criteria('recorded-evocation','eq','YES')),['strong']);
assert.deepEqual(apply(criteria('recorded-evocation','blank','')),['unknown']);
assert.deepEqual(apply(criteria('atk','gt','bogus')),[]);
assert.deepEqual(apply(criteria('atk','','')),['fast','strong','unknown'],'incomplete criteria are inert');

if(process.argv.includes('--pure')){
  console.log('Combined Esper predicates: comparisons, missing and zero, conjunctions and legacy filters passed.');process.exit(0);
}
const {default:worker,tableData,esperFilterRecord,esperBoardFilters}=await importText((await read('dist/server/index.js'))+
  '\nexport {tableData,esperFilterRecord,esperBoardFilters};');
const DB={prepare(){return {bind(){return this},async first(){return null}}},async batch(a){return a.map(()=>({results:[]}))}};
const get=(path,q={})=>worker.fetch(new Request('https://workshop.test'+path+'?'+new URLSearchParams(q)),{DB});
const html=(await (await get('/espers')).text());
assert.match(html,/Combined criteria/);
assert.match(html,/name="esper-field1"/);
const query=criteria('spd','lte','17','element','eq','Earth','or');
const archive=await tableData('team-rules'),boards=await esperBoardFilters();
const parsed=esperFilterSettings(new URLSearchParams(query));
const expected=new Set(filterEspers(Object.values(archive.espers).map(item=>esperFilterRecord(item,boards)),parsed).map(row=>row.id));
assert.ok(expected.size>0&&expected.size<Object.keys(archive.espers).length,'use a selective archive query');
const found=await (await get('/espers',{...query,view:'results'})).json();
assert.equal([...found.html.matchAll(/class="card workshop-item esper-catalog-card" href="\/espers\/([A-Z0-9_]+)/g)].length,expected.size);
assert.match(found.html,/fromCatalog=.*esper-field1/);
const firstId=expected.values().next().value;
const detail=await (await get('/espers/'+firstId,{fromCatalog:new URLSearchParams(query).toString()})).text();
assert.match(detail,/href="\/espers\?[^"]*esper-field1/);
const picks=await (await get('/party-formation',{...query,view:'party-picks',slot:'esper',member:1,unit:'UN_LW_P_STRN_10'})).json();
assert.equal(picks.total,expected.size);
assert.ok(picks.items.every(item=>expected.has(item.id)));
const page=await (await get('/party-formation')).text();
assert.match(page,/name="picker-esper-field1"/);
const dossier=await (await get('/pages/un-lw-p-ailn',{statsView:'choices',slot:'esper'})).json();
assert.match(dossier.controls,/name="esper-field1"/);
assert.ok(dossier.items.some(row=>('boardRecorded' in row)&&('evocationRecorded' in row)));
console.log('Combined Esper filters passed on catalog, deep links, Formation, and dossier choice records.');
