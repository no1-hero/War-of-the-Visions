import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const htmlSource=await readFile('dist/server/index.js','utf8');
const {default:w,sourceAbilityReport,abilityDescriptionBlock}=await import('data:text/javascript;base64,'+
 Buffer.from(htmlSource+'\nexport {sourceAbilityReport,abilityDescriptionBlock};').toString('base64'));
const DB={prepare(){return{bind(){return this},async first(){return null}}},async batch(rows){return rows.map(()=>({results:[]}))}};
const get=async path=>{const res=await w.fetch(new Request('https://workshop.test'+path),{DB}); assert.equal(res.status,200,path);return res.text();};
const page='/rework-tracker?system=map-job-coverage';
const listing=await get(page);
assert.match(listing,/Map Browser Action Coverage/);
assert.match(listing,/3,345 distinct actions/);
assert.match(listing,/scope"[\s\S]*?All actions[\s\S]*?Shared jobs/);
assert.match(listing,/Unique|unique main jobs/);
assert.match(await get('/rework-tracker'),/system=map-job-coverage/);
const irvine=await get(page+'&q=hyper%20shot');
assert.match(irvine,/Hyper Shot/);
assert.match(irvine,/Irvine/);
assert.match(await get(page+'&families=all'),/Cleared in this audit/);
assert.doesNotMatch(irvine,/>SK_(?:LB|LW|FF)/);
const publicDossier=await get('/pages/un-lw-p-minu');
assert.match(publicDossier,/Ability description/);
assert.match(publicDossier,/Ability Effects/);
assert.match(publicDossier,/Rites of the Flame/);
assert.match(publicDossier,/Attack Ability Activation Time/);
assert.match(publicDossier,/Debuff Resistance/);
assert.match(publicDossier,/Additional archive details/);
const record={id:'fixture',description:'Original localized prose.',data:{eff_type:4,target:10},effectIds:{self:['f1','missing'],target:['f2']}};
const report=sourceAbilityReport(record,{},{
 f1:{data:{type1:183,calc1:1,val11:-300,type2:184,calc2:1,val21:-300,turn:4,timing:2,chktiming:1}},
 f2:{data:{type1:200,calc1:1,val11:30,type2:363,calc2:1,val21:50,turn:3,timing:2,chktiming:1}}
},{});
assert.ok(report.archiveValues.some(r=>r.label==='Attack Ability Activation Time'&&r.turns===4));
assert.ok(report.archiveValues.some(r=>r.label==='Debuff Resistance'&&r.value==='+30%'));
assert.ok(report.archiveValues.some(r=>r.label==='Debuff Weakening'&&r.value==='+50%'));
const description=abilityDescriptionBlock(report);
assert.match(description,/Original localized prose/);
assert.match(description,/Additional archive details/);
assert.match(description,/Effect description unavailable/);
assert.doesNotMatch(description,/type200|f1|f2/);
console.log('Coverage is linked from Rework Tracker, defaults to all 3,345 actions, searches unique jobs, discloses cleared families and preserves readable archive details on skills.');
