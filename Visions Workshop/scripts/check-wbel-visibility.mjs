import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const fixtureToken='a1'.repeat(24);
const digest=createHash('sha256').update(fixtureToken).digest('hex');
const src=await readFile('dist/server/index.js','utf8');
const substituted=src.replace(/(const wbelOrganizerShareDigest=')[0-9a-f]{64}(')/,(_m,a,b)=>a+digest+b);
assert.notEqual(src,substituted,'Worker includes organizer share gate');
const worker=(await import('data:text/javascript;base64,'+Buffer.from(substituted).toString('base64'))).default;
const DB={prepare(){return{bind(){return this},async first(){return null},async all(){return {results:[]}}}},async batch(a){return a.map(()=>({results:[]}))}};
const env={DB,WORKSHOP_OWNER_EMAIL:'owner@example.test'};
const get=(path,email)=>worker.fetch(new Request('https://workshop.test'+path,{headers:email?{'oai-authenticated-user-email':email}:{}}),env);
const hidden=['/wbel/units?view=filter-results','/wbel/draft','/wbel/formation?view=damage-inputs','/wbel/organizer','/wbel/organizer?view=penetration-csv','/wbel-rules.v1.js','/wbel-draft.v1.js','/wbel-ui.v1.js'];
const hubPanel=/<div class="client-titlebar">[\s\S]*?<\/div><(?:section|div) class="wbel-content wbel-main-panel/;
assert.match(await (await get('/wbel','owner@example.test')).text(),hubPanel);
for(const who of [null,'reader@example.test']){
  for(const path of ['/wbel','/wbel/','/WBEL','/wbel?view=filter-results']){
    const page=await get(path,who);
    assert.equal(page.status,404,path);
    assert.match(page.headers.get('cache-control'),/no-store/);
    assert.match(page.headers.get('x-robots-tag'),/noindex/);
    assert.equal(await page.text(),'Page not found');
  }
  for(const path of hidden){
    const res=await get(path,who);
    assert.equal(res.status,403,path);
    assert.match(res.headers.get('cache-control'),/no-store/);
    assert.doesNotMatch(await res.text(),/data-draft-roster|data-wbel-data|UN_LW_P_HYOO|Hyoh|penetration evidence|Mock matchup/);
  }
  const chg=await get('/changelog',who);
  assert.doesNotMatch(await chg.text(),/WBEL-only scope, updated Aileen/);
  for(const path of ['/','/units','/damage-calculator','/party-formation','/rework-tracker','/pages/un-ff7r-p-zack?fromRosterTab=wbel']){
    const res=await get(path,who);
    assert.equal(res.status,200,path);
    assert.doesNotMatch(await res.text(), /(?:href|action)="\/wbel(?:["/?#])/i,path);
  }

}
const ownerHomeResponse=await get('/','owner@example.test');
assert.match(ownerHomeResponse.headers.get('cache-control'),/private.*no-store/);
assert.match(ownerHomeResponse.headers.get('vary'),/oai-authenticated-user-email/);
const ownerHome=await ownerHomeResponse.text();
assert.equal([...ownerHome.matchAll(/href="\/wbel"/g)].length,2,'owner keeps desktop and mobile WBEL navigation');
const ownerTracker=await (await get('/rework-tracker','owner@example.test')).text();
assert.match(ownerTracker,/Review organizer tools and league readiness/);
const ownerUnit=await (await get('/pages/un-ff7r-p-zack?fromRosterTab=wbel','owner@example.test')).text();
assert.match(ownerUnit,/href="\/wbel\/units"/,'owner retains WBEL roster return');
for(const [path,match] of [['/wbel',/League tools for the organizer/],['/wbel/units',/League cost is separate/],['/wbel/draft',/saved only in this browser/],['/wbel/formation',/Game cost and league cost are separate/],['/wbel/organizer',/What penetration does this unit bring/],['/wbel/organizer?view=penetration-csv',/Penetration lane/]]){
  const res=await get(path,'owner@example.test');
  assert.equal(res.status,200,path);
  assert.match(await res.text(),match,path);
}
console.log('WBEL visibility checks passed: anonymous, non-owner, and owner, including CSV, picker and draft assets');

const alias='/wbel/organizer/'+fixtureToken;
const anon=await get(alias);
assert.equal(anon.status,200);
assert.match(anon.headers.get('cache-control'),/private.*no-store/);
assert.match(anon.headers.get('x-robots-tag'),/noindex.*nofollow/);
assert.equal(anon.headers.get('referrer-policy'),'no-referrer');
const page=await anon.text();
assert.ok(page.includes('action="'+alias+'#wbel-pen"'));
assert.ok(page.includes('href="'+alias+'?'));
assert.match(page,/href="\/party-formation\?unit=/);
assert.doesNotMatch(page,/href="\/wbel\/(?:units|draft|formation)(?=["?])/);
assert.doesNotMatch(page,/href="\/wbel"/,'unlisted report does not link the owner hub');
assert.doesNotMatch(await (await get(alias,'owner@example.test')).text(),/href="\/wbel"/,'unlisted report keeps the same isolated navigation for owners');
const csv=await get(alias+'?view=penetration-csv');
assert.equal(csv.status,200);
assert.match(csv.headers.get('content-type'),/text\/csv/);
assert.equal(csv.headers.get('referrer-policy'),'no-referrer');
const sheet=await csv.text();
assert.match(sheet,/Penetration lane/);
assert.match(page,/All-passives total/);
assert.match(page,/Slash Attack Res Piercing Rate<\/th><td>80%<small[^>]*>0% before passives · Knight Lore \+40%; Merciless Heart \+40%<\/small><\/td><td>Extreme Nova \+40%/);
assert.match(sheet,/"Hyoh","Slash Attack Res Piercing Rate","0","80","","","","","120"/);
assert.match(sheet,/"Hyoh","Slash Attack Res Piercing Rate","","","Merciless Heart","40","",""/);
assert.match(sheet,/"Hyoh","Slash Attack Res Piercing Rate","","","Knight Lore","40","",""/);
assert.doesNotMatch(sheet,/Bloodthirsty Swordsman/,'resolved passive upgrade replaces the base passive; do not double-count');
const formationReport=await get('/wbel/formation?unit=UN_LW_P_HYOO&mode=4&view=damage-inputs&vision-mastery=0&support1=SK_LW_EC_HYOO_C_02B&support2=SK_LW_KNT_P_2','owner@example.test');
assert.equal(formationReport.status,200);
assert.equal((await formationReport.json()).attacker.stats['slash-pen'],80,'matches Formation with both legal penetration passives');

assert.match(sheet,/"Hyoh","Slash Attack Res Piercing Rate","","","","","Extreme Nova","40"/);
assert.match(page,/Area Attack Res Piercing Rate<\/th><td>40%<\/td><td>Extreme Nova \+40%/);
assert.match(page,/Extreme Nova \+40%<\/td><td class="wbel-pen-total">120%<\/td>/);
assert.match(page,/Area Attack Res Piercing Rate<\/th><td>40%<\/td><td>Extreme Nova \+40%<\/td><td class="wbel-pen-total">80%/);
assert.match(page,/DEF Piercing Rate<\/th><td>15%<\/td><td>—<\/td><td class="wbel-pen-total">15%/);

assert.equal((await get('/wbel/organizer/'+'00'.repeat(24))).status,403);
assert.equal((await get('/wbel/organizer?token='+fixtureToken)).status,403);
assert.equal((await get(alias+'/extra')).status,403);
assert.equal((await worker.fetch(new Request('https://workshop.test'+alias,{method:'POST'}),env)).status,403);
for(const path of ['/', '/wbel','/changelog','/sitemap.xml']){
  const res=await get(path);
  assert.ok(!(await res.text()).includes(alias),path+' never lists the share link');
}
console.log('Unlisted organizer link: only exact GET enables the report, unit filter and CSV; ordinary and prep URLs remain restricted.');
