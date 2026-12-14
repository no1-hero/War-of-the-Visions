import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const src=await readFile(new URL('../dist/server/index.js',import.meta.url));
const {default:worker}=await import('data:text/javascript;base64,'+src.toString('base64'));
const db={prepare(){return{bind(){return this;},async first(){return null;}}},async batch(a){return a.map(()=>({results:[]}));}};
const get=path=>worker.fetch(new Request('https://workshop.test'+path),{DB:db});
const path='/hollow-knight/implementation';
const page=await get(path);
assert.equal(page.status,200);
const html=await page.text();
const res=await get(path+'?format=json');
assert.equal(res.status,200);
assert.match(res.headers.get('content-type'),/application\/json/);
assert.match(res.headers.get('content-disposition'),/attachment.*hollow-knight-balance-v1/);
const spec=await res.json();
const baseline=JSON.parse(await readFile(new URL('../worker/hollow-knight-kits.json',import.meta.url)));
assert.deepEqual(Object.keys(spec.units),Object.keys(baseline));
const published=JSON.parse(await readFile(new URL('../worker/hollow-knight-balance.json',import.meta.url)));
assert.deepEqual(spec,published);
for(const [slug,u] of Object.entries(spec.units)){
  assert.ok(html.includes('id="'+slug+'"'));
  assert.ok(u.abilities.length>=9);
  assert.ok(u.passives.length>=4);
  assert.equal(new Set(u.abilities.map(a=>a.name)).size,u.abilities.length);
  for(const a of u.abilities){
    for(const f of ['name','slot','aim','effects'])assert.ok(a[f],a.name+' '+f);
    assert.ok(Number.isInteger(a.ap)&&Number.isInteger(a.tp)&&a.ap>=0&&a.tp>=0);
    if(a.slot==='Basic'){assert.equal(a.uses,null);assert.equal(a.ap+a.tp,0);}
    else{assert.ok(Number.isInteger(a.uses)&&a.uses>0);assert.equal(Number(a.ap>0)+Number(a.tp>0),1);}
    if(a.modifier===null){assert.equal(a.hits,null);assert.equal(a.damage,null);}
    else{assert.ok(a.modifier>0&&a.hits>0&&a.damage);}
  }
  const linked=await (await get('/pages/'+slug)).text();
  assert.ok(linked.includes(path+'#'+slug));
  assert.ok(linked.includes('Workbook baseline'));
  const weapon=await (await get('/equipment/'+baseline[slug].weapon.slug)).text();
  assert.ok(weapon.includes(path+'#'+slug));
}
const abilities=Object.values(spec.units).flatMap(u=>u.abilities);
const a=n=>abilities.find(x=>x.name===n);
assert.deepEqual([a('Thread Storm').modifier,a('Thread Storm').hits,a('Thread Storm').uses],[200,4,2]);
assert.match(a('Balestra').effects,/\+40 modifier points/);
assert.match(a('Frenzied Fray').effects,/no extra reaction/);
assert.equal(a('Great Slash').cast,280);
assert.equal(a('Dream Nail').modifier,null);
assert.match(a('Dream Nail').effects,/capped at 20 AP total/);
assert.match(html,/No direct damage/);
assert.doesNotMatch(html,/Server checks before release|Playtest checks/);
const power = '/hollow-knight/power-budget';
const report = await get(power);
assert.equal(report.status,200);
const reportHtml = await report.text();
const budget = await (await get(power+'?format=json')).json();
assert.equal(budget.target,1800);
assert.equal(budget.scale,1.2);
assert.deepEqual(Object.keys(budget.units),Object.keys(spec.units));
const expected=[[1750,1783],[2067,1821],[1992,1825]];
const sum=rows=>rows.flatMap(r=>r.components).reduce((n,c)=>n+c.points,0);
for(const [i,[slug,u]] of Object.entries(budget.units).entries()){
  const before=Math.round(sum(u.before)/budget.scale);
  const after=Math.round(sum(u.after)/budget.scale);
  assert.deepEqual([before,after],expected[i]);
  assert.ok(Math.abs(after-budget.target)<=25);
  assert.ok(reportHtml.includes('id="'+slug+'"'));
  assert.ok(reportHtml.includes('/hollow-knight/implementation#'+slug));
  assert.deepEqual(u.before.map(r=>r.label),u.after.map(r=>r.label));
  assert.equal(u.after.filter(a=>a.group==='Commands').length,spec.units[slug].abilities.length-1);
}
assert.ok(html.includes(power));
assert.match(a('Delight in Battle').effects,/Self only: native Guaranteed Hit nullification/);
assert.equal(a('Delight in Battle').uses,1);
assert.match(a('Savior of Pharloom').effects,/up to 4 times per cast/);
assert.match(a('Descending Dark').effects,/Remove Shell and Boost/);
assert.doesNotMatch(a('Descending Dark').effects,/Dmg Limit|Remove all/);
console.log('Three revised balance specs, ability completeness, core tunings, and original dossier/weapon backlinks verified.');
