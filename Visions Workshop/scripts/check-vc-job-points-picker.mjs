import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const source=await readFile('dist/server/index.js','utf8');
const mod='data:text/javascript;base64,'+Buffer.from(source+'\nexport {tableData,cardIndex,vcPickerCanShow,vcPickerEffectView,vcJobPointsOnly,visionMasteryData};').toString('base64');
const {default:worker,tableData,cardIndex,vcPickerCanShow,vcPickerEffectView,vcJobPointsOnly,visionMasteryData}=await import(mod);
const DB={prepare(){return{bind(){return this},async first(){return null},async all(){return{results:[]}}}},async batch(rows){return rows.map(()=>({results:[]}))}};
const env={DB,WORKSHOP_OWNER_EMAIL:'owner@example.test'};
const get=(path,p={},owner=false)=>worker.fetch(new Request('https://workshop.test'+path+'?'+new URLSearchParams(p),{headers:owner?{'oai-authenticated-user-email':'owner@example.test'}:{}}),env);
async function json(path,params,owner=false){const r=await get(path,params,owner);assert.equal(r.status,200,path);return r.json();}
const lion='VC_LW_LATER',lionName='The Lion Castle Reborn',folded=' THE LION CASTLE—REBORN ';
const apCard='VC_LW_JOBCRYSTAL', regionCard='VC_LW_CHCB1_01', mixedRegionCard='VC_BLES_MV1';
const {records}=await cardIndex();
const archive=await tableData('vision-cards');
const effectRows=(card)=>card.effects.filter(row=>row.effectType===194);
assert.equal(Object.values(records).filter(row=>effectRows(row).length).length,13);
assert.deepEqual(Object.values(records).filter(vcJobPointsOnly).map(row=>row.id),[lion]);
assert.ok(Object.values(visionMasteryData.modes).flat().some(row=>row[0]===lion&&row[4].type1===194&&row[4].val1===50));
const ids=Object.values(archive).filter(c=>(c.data.status?.length||c.data.card_buffs?.length)&&c.id!==lion).map(c=>c.id).sort();
assert.equal(ids.length,329);
for(const [path,owner] of [['/party-formation',false],['/unit-builder',false],['/wbel/formation',true]]){
  for(const slot of ['card1','card2']){
    const pick=(params)=>json(path,{view:'party-picks',slot,...params},owner);
    const baseline=await pick();
    assert.deepEqual(baseline.items.map(x=>x.id).sort(),ids,path+' no longer filters by geography');
    assert.ok(baseline.items.some(x=>x.id===regionCard)&&baseline.items.some(x=>x.id===mixedRegionCard));
    assert.ok(!baseline.items.some(x=>x.mechanics.some(m=>m.effectType===194)));
    for(const q of [lionName,folded]){
      const result=(await pick({q,continuous:'1'})).items.find(x=>x.id===lion);
      assert.ok(result?.jobPointsUp,path+' flags the exact reward-only card');
      assert.ok(result.mechanics.some(row=>row.effectType===194&&row.name.includes('Job Points')));
    }
    for(const q of ['Lion Castle',lion,lionName+' Golem'])assert.ok(!(await pick({q})).items.some(x=>x.id===lion));
    const mixed=(await pick({q:'Job Crystal'})).items.find(x=>x.id===apCard);
    assert.ok(mixed&&!mixed.jobPointsUp,'mixed card is not labeled reward-only');
    assert.ok(mixed.mechanics.some(m=>m.effectType===190),'Acquired AP stays combat-relevant');
    assert.ok(mixed.mechanics.some(m=>m.effectType===194),'exact hybrid card name can reveal JP');
    const generic=(await pick({q:'Job'})).items.find(x=>x.id===apCard);
    assert.ok(generic.mechanics.some(m=>m.effectType===190)&&!generic.mechanics.some(m=>m.effectType===194));
    assert.equal((await pick({effect:'Acquired JP'})).total,0);
    const html=await (await get(path,{unit:'UN_PRS5_P_QUNT',[slot]:lion},owner)).text();
    assert.match(html,new RegExp('data-party-remove-field="'+slot+'"[^>]+title="Remove [^"]+"\\s*>'),path+' existing '+slot+' remains equipped');
  }
}
for(const slot of ['card1','card2']){
  const dossier=await json('/pages/un-prs5-p-qunt',{statsView:'choices',slot});
  const target=dossier.items.find(x=>x.id===lion),hybrid=dossier.items.find(x=>x.id===apCard);
  assert.ok(target?.jobPointsUp&&vcPickerCanShow(target,folded)&&!vcPickerCanShow(target,''));
  assert.ok(hybrid&&!hybrid.jobPointsUp&&vcPickerCanShow(hybrid,''));
  assert.ok(!vcPickerEffectView(hybrid,'Job').mechanics.some(row=>row.effectType===194));
  assert.ok(vcPickerEffectView(hybrid,'Job Crystal').mechanics.some(row=>row.effectType===194));
}
const catalog=await (await get('/vision-cards',{q:'Lion Castle'})).text();
assert.match(catalog,/The Lion Castle Reborn/,'the catalogue is unchanged');
assert.match(catalog,/Acquired JP/,'the catalogue still reports the archival reward effect');
const ui=await (await get('/import-buffs.picker-compat-v2.js')).text();
for(const check of ["vcPickerEffectView(row,search.value)","Job Points Up","vcPickerCanShow(option,query)"])assert.ok(ui.includes(check));
console.log('Job Point-only VC hidden except normalized exact search, 329 other choices restored, hybrid combat effects preserved, JP rows hidden until exact, equipped cards and catalog unchanged.');
