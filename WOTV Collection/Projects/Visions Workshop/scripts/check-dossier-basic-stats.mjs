import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {gunzipSync} from 'node:zlib';
import vm from 'node:vm';
const path=file=>new URL('../'+file,import.meta.url);
const data=JSON.parse(await readFile(path('worker/permanent-job-data.json')));
const units=JSON.parse(gunzipSync(await readFile(path('worker/api-data/units.json.gz'))));
const roster=JSON.parse(await readFile(path('worker/roster.json')));
const calc=vm.runInNewContext((await readFile(path('worker/permanent-job-baseline.js'),'utf8'))+'\npermanentJobBaseline',{permanentJobData:data});
const src=await readFile(path('dist/server/index.js'));
const {default:worker}=await import('data:text/javascript;base64,'+src.toString('base64'));
const DB={prepare(){return{bind(){return this},async first(){return null}}},async batch(a){return a.map(()=>({results:[]}))}};
const keyLabels={HP:'hp',TP:'mp',AP:'ap',ATK:'atk',MAG:'mag',AGI:'spd',DEX:'dex',Luck:'luk'};
function statRows(markup){
  const start=markup.indexOf('class="client-base-stats">');
  assert.ok(start>=0,'dossier Basic section is present');
  const html=markup.slice(start,markup.indexOf('</section>',start));
  return Object.fromEntries([...html.matchAll(/<dt>([^<]*)<\/dt><dd>([^<]*)<\/dd>/g)].map(([,key,value])=>[key,value]));
}
let checked=0;
for(const {slug} of roster){
  if(slug==='un-ff9-p-zdan-01')continue;
  const unit=units[slug.toUpperCase().replaceAll('-','_')];
  const calcResult=calc(unit);
  assert.ok(calcResult.baseline,slug);
  const response=await worker.fetch(new Request('https://workshop.test/pages/'+slug),{DB});
  assert.equal(response.status,200,slug);
  const markup=await response.text();
  assert.match(markup,/Basic includes maximum Job Lv\. Bonus/);
  const stats=statRows(markup);
  for(const [label,key] of Object.entries(keyLabels))
    assert.equal(stats[label],calcResult.baseline[key].toLocaleString('en-US'),slug+' '+label);
  if(slug==='un-ff15-p-nctt'){
    assert.equal(stats.AGI,'59');
    assert.equal(unit.statsByTier.at(-1).spd,35);
    assert.match(markup,/Raw archive stat inputs[\s\S]*?<dt>AGI<\/dt><dd>35<\/dd>/);
  }
  checked++;
}
assert.equal(checked,368);
console.log(checked+' unit pages match archive-ranked Basic core stats; Noctis TEST shows 59, with 35 restricted to raw inputs.');
