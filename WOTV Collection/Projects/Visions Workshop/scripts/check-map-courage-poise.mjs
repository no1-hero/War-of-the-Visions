import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

const url=source=>'data:text/javascript;base64,'+Buffer.from(source).toString('base64');
const bundle=await readFile('dist/server/index.js','utf8');
const {default:worker,tableData,workshopHealingAction,mapBattleAbilityMeta,mapBattleSupport,mapDirectEffectPlan}=await import(url(bundle+
  '\nexport {tableData,workshopHealingAction,mapBattleAbilityMeta,mapBattleSupport,mapDirectEffectPlan};'));
const [skills,effects]=await Promise.all(['abilities','effects'].map(tableData));
const build=await readFile('worker/build.mjs','utf8');
const paths=build.match(/'\/(map-turn-actions\.v\d+\.js)'/);
const fetchText=async path=>(await worker.fetch(new Request('https://workshop.test/'+path),{})).text();
const hp=url((await fetchText('battle-calculators.js')).replace("'./calculator-inputs.js'",JSON.stringify(url(await fetchText('calculator-inputs.js')))));
const {previewMapAction,resolveMapAction,resolvePendingMapCast,effectiveReport}=await import(url(
  (await fetchText(paths[1])).replace("'./battle-calculators.js'",JSON.stringify(hp)).replace("'./damage-calc.map-parity-v4.js'",JSON.stringify(url(await fetchText('damage-calc.map-parity-v4.js'))))));
function compile(id){
  const r=skills[id],d=r.data,meta=mapBattleAbilityMeta(d,d.eff_type===4?'buff':null);
  const support=mapBattleSupport(r,d,effects,meta,skills);
  return {id,name:r.name,record:r,model:support,battle:{...meta,...support},
    targeting:{range:{shape:d.range_s??0,radius:d.range_l??0,height:d.range_h??0,minimum:d.range_m??0},
      area:{shape:d.eff_s??0,radius:d.eff_l??0,height:d.eff_h??0},maxTargets:d.selectable_target_num??null}};
}

const terrain=Array.from({length:49},(_,i)=>({x:i%7,y:Math.floor(i/7),z:0}));

const body=(key,side,x,y,m,res=0)=>({key,side,x,y,z:0,hp:800,maxHp:800,ct:100,tp:100,maxTp:100,
 ap:40,maxAp:100,status:{},report:{basicStats:{atk:100,mag:100},stats:{fai:97,cdo:res,atk:100,mag:100,mov:3},moves:m?[m]:[]}});
const patch=(r,k)=>r.changes.find(x=>x.key===k)?.patch;
for(const id of ['SK_FMAM_BRDL_S_2','SK_FMAM_BRDL_S_2_B']){
 const move=compile(id),a=body('a','a',2,2,move),b=body('b','a',2,3);
 const state={units:[a,b],terrain,activeKey:'a',phase:'action',casting:[]};
 const choice={moveId:id,targetKey:'a'};
 assert.equal(move.battle.effectsFullyModeled,false,id);
 assert.ok(move.battle.effectsPlan.some(x=>x.effect?.status==='courage'),id);
 assert.ok(move.battle.effectsPlan.some(x=>x.gate==='courage'&&x.effect?.key==='physical-boost'&&x.effect.amount===20),id);
 if(id.endsWith('_B')){
  assert.ok(move.battle.unmodeledEffects.some(x=>/Damage-threshold/.test(x)));
  assert.ok(move.battle.unmodeledEffects.some(x=>/distance-based/.test(x)));
 }
 const r=resolveMapAction(state,choice);
 assert.ok(r.used,r.error);
 const p=patch(r,'a');
 assert.equal(p.tp,71);
 assert.equal(p.uses[id],1);
 assert.equal(p.ap,64); // 40 start + 14 from TP action + 10 flat.
 assert.ok(p.status.courage);
 const boost=status=>effectiveReport({...a,status},state).offense['Physical Damage Boost']??0;
 assert.equal(boost(p.status),20);
 assert.equal(boost({...p.status,courage:false}),0);
 assert.equal(patch(r,'b'),undefined);
 assert.ok(!resolveMapAction(state,{...choice,targetKey:'b'}).used);
}
console.log('Poise: both command records; pool and use payment, +10 AP, self-target and gated +20% physical damage. Upgrade gaps remain explicit.');
