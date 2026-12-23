import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const code=await readFile(new URL('../dist/server/index.js',import.meta.url),'utf8');
const {default:worker}=await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'));
const DB={prepare(){return{bind(){return this},async first(){return null},async all(){return{results:[]}}}},async batch(rows){return rows.map(()=>({results:[]}))}};
const owner='workshop-owner@example.test';
const cardPanel=html=>html.split('data-party-card-filters hidden>')[1]?.split('party-pick-results-head')[0];
const get=async(path,params={})=>{
 const response=await worker.fetch(new Request('https://workshop.test'+path+'?'+new URLSearchParams(params),{headers:{'oai-authenticated-user-email':owner}}),{DB,WORKSHOP_OWNER_EMAIL:owner});
 assert.equal(response.status,200,path);return response;
};
const form={mode:'4',unit:'UN_PRS5_P_QUEN','p2-unit':'UN_LW_P_IBRA','p3-unit':'UN_LW_P_PHBE'};
for(const path of ['/party-formation','/wbel/formation','/unit-builder']){
 const panel=cardPanel(await (await get(path,form)).text());
 assert.ok(panel,path);
 assert.doesNotMatch(panel,/<select\b/,'no native dropdown within shared card picker');
 assert.match(panel,/<details class="vc-more-filters party-vc-advanced"><summary>More filters/);
 const first=panel.split('<details class="vc-more-filters')[0];
 assert.match(first,/Fits my team/);
 assert.match(first,/Sort by: <strong data-party-vc-choice-current>Rarity/);
 assert.match(first,/name="order" value="desc"/);
 for(const key of ['agi','attack','magic','hp','accuracy','area'])assert.match(first,new RegExp('name="vc-feature" value="'+key+'"'));
 const advanced=panel.slice(first.length);
 for(const key of ['grants-action','jobGroup','element','stat-rule','vc-feature-logic','effect','scope','cost','card-mode'])
   assert.ok(advanced.includes('name="'+key+'"'),key);
 assert.match(panel,/aria-label="Rarity: UR"><span><img src="\/art\/UR_32.webp"/);
 assert.equal([...panel.matchAll(/name="vc-feature" value="([^"]+)"/g)].length,new Set([...panel.matchAll(/name="vc-feature" value="([^"]+)"/g)].map(x=>x[1])).size);
}
const pick=async(path,slot,extra={})=>(await get(path,{view:'party-picks',slot,member:'1','for-unit':form.unit,...form,...extra})).json();
const cases=[{},{'vc-fit':'team'},{'vc-feature':'accuracy',sort:'name',order:'desc'},{'grants-action':'1'}];
for(const slot of ['card1','card2']){
 for(const query of cases){
  const [normal,wbel]=await Promise.all([pick('/party-formation',slot,query),pick('/wbel/formation',slot,query)]);
  assert.equal(normal.total,wbel.total,slot+' '+JSON.stringify(query));
  assert.deepEqual(wbel.items,normal.items,slot+' '+JSON.stringify(query));
 }
}
const [main,sub]=await Promise.all(['/party-formation','/wbel/formation'].map((path,i)=>pick(path,i?'card2':'card1',{q:'Mad Flames of Gun and Axe',unit:'UN_FFT_P_GFGR','for-unit':'UN_FFT_P_GFGR'})));
for(const result of [main,sub]){
 const item=result.items.find(x=>x.id==='VC_LW_GVR2');
 assert.ok(item,'Gaffgarion exact browse still sees this legal card');
 assert.ok(item.mechanics.some(x=>x.scope==='bestowed'&&/area.*piercing/i.test(x.name)),'factual rider remains available');
}
const client=await readFile(new URL('../worker/party-member-ux.js',import.meta.url),'utf8');
const css=await readFile(new URL('../worker/vc-mechanics.css',import.meta.url),'utf8');
assert.match(client,/workshopMountRadioPickerChoices\(cardFilters\)/);
const choices=await readFile(new URL('../worker/workshop-filter-state.js',import.meta.url),'utf8');
assert.match(choices,/key==='Enter'&&matches\.length===1/);
assert.match(choices,/matches\[0\]\?\.focus\(\)/);
assert.match(client,/input\.name==='stat'&&\(input\.type!=='radio'\|\|input\.checked\)/);
assert.match(css,/\.party-vc-choice-list label input:focus-visible/);
assert.match(css,/@container \(max-width:34rem\)[^]*\.party-vc-advanced :is\(\.gear-filter-grid,\.vc-facet-grid\)/);
console.log('Dropdown-free primary and precision Vision Card filters: exact markup on three entry points; normal/WBEL Main and Sub exact result parity across 4 queries; Gaffgarion lookup preserved; keyboard/compact contracts inspected.');
