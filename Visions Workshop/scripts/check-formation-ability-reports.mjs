import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

const source=await readFile(new URL('../dist/server/index.js',import.meta.url),'utf8');
const harness=source+'\nexport {formationAbilityRows,formationDossierReports,listApiUnits,tableData};';
const {default:worker,formationAbilityRows,formationDossierReports,listApiUnits,tableData}=
  await import('data:text/javascript;base64,'+Buffer.from(harness).toString('base64'));
const db={
  prepare(){return {bind(){return this;},async first(){return null;}};},
  async batch(statements){return statements.map(()=>({results:[]}));}
};
async function get(path){
  const response=await worker.fetch(new Request(new URL(path,'https://workshop.test')),{DB:db});
  assert.equal(response.status,200,path);
  return response;
}
const reports=html=>[...html.matchAll(/data-party-ability="([^"]+)"[^>]*>[^<]+<\/button><template data-party-ability-description>([\s\S]*?)<\/template>(?=<button type="button" data-party-ability|<\/dd>)/g)];
const fixture=new URLSearchParams({unit:'UN_LW_P_STRN_10','p2-unit':'UN_LW_P_BELL','p3-unit':'UN_LW_P_JEDN_04'});
const live=await (await get('/party-formation?view=party-stats&'+fixture)).json();
const expectations=[
  ['un-lw-p-strn-10',['Hidden Art: Kurobara','Hidden Art: Shishi','Western Art: Shokuzai','Forbidden Art: Kokushin']],
  ['un-lw-p-bell',['Belle&#39;s Special Full Course','Mysterious Charm','Gently, Like a Caress','Medicine from Sensei']],
  ['un-lw-p-jedn-04',['Flame Guard Command','Indomitable Pursuit','Breaking Rainbow Blade','Bushido: Flame Vein']]
];
async function verify(card,slug,names){
  const dossier=await (await get('/pages/'+slug)).text();
  assert.deepEqual(reports(card).map(match=>match[1]),names,slug);
  for(const [,name,markup] of reports(card)){
    assert.match(markup,/class="ability-description"/,name);
    assert.match(markup,/ability-description-joined/);
    assert.doesNotMatch(markup,/mastery-effect-grid|data-full-ability-description/);
    if(name==='Flame Guard Command')assert.match(markup,/before attacking[\s\S]*on Critical Hit[\s\S]*seals target/);
    assert.ok(dossier.includes(markup),slug+' → '+name+' must reuse the exact public unit report');
  }
}
for(const [i,[slug,names]] of expectations.entries())await verify(live.formationCards[i],slug,names);
const full=await (await get('/party-formation?'+fixture)).text();
assert.deepEqual(reports(full).map(match=>match[1]),expectations.flatMap(([,names])=>names));
for(const [slug,name] of [['un-prs5-p-jokr','Full Power!'],['un-prs5-p-jokt','Full Power! Enhanced']]){
  const preview=await (await get('/party-formation?view=party-stats&unit='+slug)).json();
  await verify(preview.formationCards[0],slug,['We Have to Survive!',name,'Eigaon','Riot Gun']);
}

let total=0;
const [units,skills]=await Promise.all([listApiUnits(db),tableData('abilities')]);
for(const unit of units){
  const dossier=await formationDossierReports(unit);
  for(const [label,rows] of formationAbilityRows(unit,skills)){
    for(const row of rows){
      assert.ok(dossier.has(row.id)||dossier.has(row.original),unit.name+' → '+label+' → '+row.name);
      total++;
    }
  }
}
assert.ok(total>1200);
console.log('Exact unit dossier markup verified for Formation samples and regular/TEST variants; '+total+' Formation abilities matched across the roster.');
