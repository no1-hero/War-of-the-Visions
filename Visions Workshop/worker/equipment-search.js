// Shared equipment finder: the Worker checks the export; the picker filters the same projected records locally.
const gearStatNames={hp:'HP',mp:'TP',ap:'AP',atk:'ATK',mag:'MAG',def:'DEF',mnd:'SPR',spd:'AGI',dex:'DEX',luk:'Luck',
  hit:'Accuracy',avd:'Evasion',crt:'Critical Rate',crta:'Critical Evasion',mov:'Move',jmp:'Jump',dmax:'Damage Cap'};
const gearCategories={weapon:'Weapon',armor:'Armor',accessory:'Accessory',tmr:'TMR',other:'Other'};
const gearSubtypes={1:'Dagger',2:'Sword',3:'Greatsword',4:'Katana',5:'Staff',6:'Ninja Blade',7:'Bow',8:'Axe',10:'Spear',
  14:'Gun',15:'Mace',16:'Fists',17:'Shield',18:'Armor',19:'Hat',20:'Helm',21:'Clothing',22:'Accessory',23:'Gloves',24:'Book',
  25:'Boomerang',26:'4-Point Shuriken',27:'Blaster Edge',28:'Vessel'};
const gearScopes={direct:'Always-on bestowed',conditional:'Conditional bestowed',limited:'Unit / job / element limited',active:'Activated ability'};
const gearOtherEffects={81:'Regen',95:'Haste',103:'Revive',104:'Reraise',105:'Protect',106:'Shell',110:'Float',112:'Quicken',113:'Courage',
  151:'Initial AP',152:'Range',180:'Hate',194:'Acquired JP',200:'Debuff Resistance',310:'Unit Attack Res',311:'Area Attack Res',
  356:'Type Chain Res',357:'Elemental Chain Res',363:'Debuff Weakening'};
const gearNamedStatus=new Set([81,95,103,104,105,106,110,112,113]);
const gearOtherPercent=new Set([517,518,527,528,532,533]);
const gearResistance={61:'Slash',62:'Pierce',63:'Strike',64:'Missile',65:'Magic',42:'Fire',43:'Ice',44:'Wind',45:'Earth',46:'Lightning',
  47:'Water',48:'Light',49:'Dark',50:'All Elemental',84:'Poison',85:'Blind',86:'Sleep',87:'Silence',88:'Paralysis',89:'Confusion',90:'Charm',
  91:'Petrify',92:'Toad',96:'Slow',97:'Stop',98:'Stun',99:'Immobilize',100:'Disable',101:'Berserk',102:'Doom',549:'Curse'};
function gearLex(value=''){
  return lookupFold(value)
    .replace(/\b(?:staves|staffs)\b/g,'staff').replace(/\brods\b/g,'rod')
    .replace(/\b(?:a[\s.]?o[\s.]?e|aoe)\b/g,'area')
    .replace(/\b(?:dmg|damage)\s+red(?:uction)?\b/g,'damage reduction')
    .replace(/\b(?:acc|hit rate)\b/g,'accuracy').replace(/\b(?:eva|evade|evasion)\b/g,'evasion')
    .replace(/\b(?:spd|speed|agility)\b/g,'agi').replace(/\b(?:resistances?|resist)\b/g,'res')
    .replace(/\b(auto revive|auto life|re raise)\b/g,'reraise').replace(/\b(?:pen|piercing rate|piercing)\b/g,'pierce')
    .replace(/\bfollow[ -]?ups?\b/g,'follow up')
    .replace(/(?<=\p{L})-(?=\p{L})/gu,' ').replace(/[^\p{L}\p{N}+-]+/gu,' ').trim();
}
const gearTerms=value=>gearLex(value).split(/\s+/).filter(Boolean);
const gearTextMatch=(value,terms)=>terms.every(term=>gearLex(value).includes(term));
const gearEffectSearchMatch=(row,terms)=>gearTextMatch([row.name,row.value??'',row.trigger,...(row.searchAliases||[])].join(' '),terms);
const gearDescending=(sort)=> sort!=='name'&&sort!=='subtype';
const equipmentJobKey=name=>lookupFold(name).replace(/[^\p{L}\p{N}]+/gu,'-').replace(/^-|-$/g,'');
let equipmentJobFamiliesPromise;
function equipmentJobFamilies(){
  if(!equipmentJobFamiliesPromise)equipmentJobFamiliesPromise=Promise.all([designCatalog('jobs'),tableData('units')]).then(([jobs,units])=>{
    const playable=Object.values(units).filter(unit=>unit.id.includes('_P_')&&unit.jobs?.[0]?.id);
    const membersByJob=Object.create(null);
    for(const unit of playable)(membersByJob[unit.jobs[0].id]??=[]).push(unit);
    const mainIds=Object.keys(membersByJob);
    const names=new Map();
    for(const id of mainIds){
      const job=jobs[id],key=equipmentJobKey(job?.name??'');
      if(!key||job.name===id||!job.equipmentCategoryIds?.length)continue;
      const group=names.get(key);
      const types=new Set(job.equipmentCategoryIds);
      if(group){
        for(const known of group.types)if(!types.has(known))group.types.delete(known);
        group.members.push(...membersByJob[id]);
      } else names.set(key,{label:job.name,types,members:[...membersByJob[id]]});
    }
    return names;
  }).catch(err=>{equipmentJobFamiliesPromise=null;throw err;});
  return equipmentJobFamiliesPromise;
}
const equipmentTypesFit=(types,categories)=>Array.isArray(categories)&&categories.some(code=>Array.isArray(types)?types.includes(code):types?.has(code));
const ordinaryEquipmentRules=new Set(['AEC_ACCE','AEC_SWORD','AEC_ROD','AEC_LANCE','AEC_BSWORD','AEC_GUN','AEC_KATANA','AEC_CLOTH',
  'AEC_BOW','AEC_HAND','AEC_DAGGER','AEC_MACE','AEC_ARM','AEC_GLOVE','AEC_AXE','AEC_BOOK','AEC_HELM','AEC_HAT',
  'AEC_NINJA','AEC_SIELD','AEC_GUNBLADE','AEC_BOOM','AEC_BLAST']);
// Owner-confirmed private-server restriction for this exact equip-rule record.
const workshopConfirmedEquipRules={AEC_FF5_ROD_001:{unit:'UN_FF5_P_EXDT',label:'Exdeath only'}};
const equipmentConfirmedRule=item=>workshopConfirmedEquipRules[item?.data?.equip]??null;
const equipmentHasExtraRule=item=>Boolean(item?.data?.equip&&!ordinaryEquipmentRules.has(item.data.equip));
function equipmentJobFacet(groups){
  return [...groups].sort((a,b)=>a[1].label.localeCompare(b[1].label,'en')).map(([key,{label}])=>[key,label]);
}
function gearFind(rows,params={}) {
  const words=gearTerms(params.q);
  const jobGroups=Array.isArray(params.jobGroups)?params.jobGroups:[];
  const elementIds=Array.isArray(params.elementIds)?params.elementIds:params.element?[Number(params.element)]:[];
  const effectQuery=lookupFold(params.effect);
  const amount=effectQuery.match(/(?:^|\s)([+-]\d+(?:\.\d+)?|\d+(?:\.\d+)?(?=%))(%?)$/);
  const effects=gearTerms(amount?effectQuery.slice(0,amount.index):effectQuery);
  const filterStat=Object.hasOwn(gearStatNames,params.stat)?params.stat:null;
  const minText=String(params.min??'').trim();
  const min=filterStat&&/^[+-]?\d{1,6}(?:\.\d{1,4})?$/.test(minText)?Number(minText):null;
  const quickEffects=params.effectFeatures??(params.effectFeature?[params.effectFeature]:[]);
  let items=rows.flatMap(item=>{
    const stats=item.statValues||{};
    const staffRequest=Array.isArray(item.equipCategories)&&words.length===1&&['staff','rod'].includes(words[0]);
    const nameMatches=staffRequest?item.equipCategories.includes(5):!words.length||gearTextMatch([item.name,item.id,item.searchText,...(item.abilityNames||[])].join(' '),words);
    if(!nameMatches&&(staffRequest||!item.category))return [];
    if(params.category&&item.category!==params.category)return [];
    if(params.equipTypes&&(!equipmentTypesFit(params.equipTypes,item.equipCategories)||item.extraEquipRule))return [];
    if(params.subtype&&!item.subtypes?.includes(params.subtype))return [];
    if(params.rarity!==undefined&&params.rarity!==''&&String(item.rarity)!==String(params.rarity))return [];
    if(params.upgrade!==undefined&&params.upgrade!==''){
      const browse=Object.hasOwn(item,'preferredUpgrade');
      if(!(browse&&params.upgrade==='all')){
        const matches=browse&&params.upgrade==='6'?item.preferredUpgrade:String(item.upgrade)===(params.upgrade==='exact6'?'6':params.upgrade);
        if(!matches)return [];
      }
    }
    if(filterStat&&(!Number.isFinite(stats[filterStat]) || (min===null ? stats[filterStat]===0 : stats[filterStat]<min)))return [];
    if(params.cost&&String(item.cost)!==params.cost)return [];
    if(params.mastery==='yes'&&!item.mastery||params.mastery==='no'&&item.mastery)return [];
    const allowedRow=row=>{
      if(params.scope&&!row.scope.includes(params.scope))return false;
      if(effects.length&&!gearEffectSearchMatch(row,effects))return false;
      if(!nameMatches&&!gearEffectSearchMatch(row,words))return false;
      if(amount&&(row.value!==Number(amount[1])||amount[2]&&!row.percent))return false;
      if(elementIds.length&&!(params.elementLogic==='or'?elementIds.some(id=>row.elementIds?.includes(id)):
        elementIds.every(id=>row.elementIds?.includes(id))))return false;
      if(params.job&&(!row.mainJobs?.includes(params.job)&&(params.mainOnly==='1'||!row.jobs?.includes(params.job))))return false;
      if(params.mainOnly==='1'&&!row.mainJobs?.length)return false;
      if(jobGroups.length){
        const groups=params.mainOnly==='1'?row.mainJobGroups||[]:row.jobGroups||[];
        const matched=params.jobLogic==='or'?jobGroups.some(group=>matchesJobGroup(groups,group)):jobGroups.every(group=>matchesJobGroup(groups,group));
        if(!matched)return false;
      }
      if(params.mode&&row.mode!==Number(params.mode))return false;
      if(params.applies==='1'&&!row.eligible?.includes(Number(params.mode||2)))return false;
      return true;
    };
    const eligible=(item.effects||[]).filter(allowedRow);
    const hasFeature=key=>eligible.some(row=>vcFeaturedEffect(key,row));
    if(quickEffects.length&&!(params.featureLogic==='or'?quickEffects.some(hasFeature):quickEffects.every(hasFeature)))return [];
    const links=quickEffects.length?eligible.filter(row=>quickEffects.some(key=>vcFeaturedEffect(key,row))):eligible;
    const byEffect=!!(params.showBestowed||!nameMatches||effects.length||amount||params.scope||quickEffects.length||elementIds.length||params.job||jobGroups.length||params.mainOnly||params.mode||params.applies);
    if(byEffect&&!links.length)return [];
    return [{...item,matchEffects:byEffect?links:params.previewBestowed?eligible.filter(row=>!row.scope.includes('active')):[]}];
  });
  const sort=params.sort||'name';
  const dir=params.order==='asc'?1:params.order==='desc'?-1:gearDescending(sort)?-1:1;
  const numeric=item=>sort==='rarity'?item.rarity:sort==='upgrade'?item.upgrade:sort==='cost'?item.cost:sort==='namedTargets'?item.namedTargets:Object.hasOwn(gearStatNames,sort)?item.statValues?.[sort]:undefined;
  items.sort((a,b)=>{
    const av=numeric(a),bv=numeric(b);
    if(sort==='category')return Object.keys(gearCategories).indexOf(a.category)-Object.keys(gearCategories).indexOf(b.category)
      ||(params.order==='asc'?1:-1)*((a.rarity??-1)-(b.rarity??-1))||a.name.localeCompare(b.name,'en',{numeric:true});
    if(sort==='subtype')return dir*(a.subtypes?.[0]||'').localeCompare(b.subtypes?.[0]||'','en')||a.name.localeCompare(b.name,'en')||a.id.localeCompare(b.id);
    const compared=Number.isFinite(av)||Number.isFinite(bv)
      ? Number.isFinite(av)&&Number.isFinite(bv)?dir*(av-bv):Number.isFinite(av)?-1:1 : 0;
    return compared||(sort==='name'?dir:1)*a.name.localeCompare(b.name,'en')||a.id.localeCompare(b.id,'en',{numeric:true});
  });
  return items;
}
function gearFacets(rows,{equipmentBrowse=false}={}) {
  const order=(names,keys)=>Object.keys(names).filter(key=>keys.has(key)).map(key=>[key,names[key]]);
  const effects=new Set();
  const scopes=new Set();
  for(const item of rows)for(const row of item.effects||[]) {
    if(row.name)effects.add(row.name);
    row.scope.forEach(s=>scopes.add(s));
  }
  return {equipmentBrowse,stats:order(gearStatNames,new Set(rows.flatMap(row=>Object.keys(row.statValues||{})))),
    categories:order(gearCategories,new Set(rows.map(row=>row.category))),
    subtypes:[...new Set(rows.flatMap(row=>row.subtypes||[]))].sort((a,b)=>a.localeCompare(b,'en')).map(s=>[s,s]),
    rarities:[...new Set(rows.map(row=>row.rarity).filter(Number.isFinite))].sort((a,b)=>b-a).map(r=>[String(r),['N','R','SR','MR','UR'][r]||String(r)]),
    upgrades:[...new Set(rows.map(row=>row.upgrade).filter(Number.isFinite))].sort((a,b)=>b-a).map(r=>[String(r),r?'+'+r:'Base / unnumbered']),
    scopes:order(gearScopes,scopes),
    effects:[...effects].sort((a,b)=>a.localeCompare(b,'en'))};
}
function gearParams(params) {
  return Object.fromEntries(['q','sort','order','category','subtype','rarity','stat','min','effect','scope','upgrade','cost','mastery','element','job','mainOnly','mode','applies','equipJob'].map(key=>[key,(params.get(key)||'').slice(0,120)]));
}
let equipmentIndexPromise;
function gearVerifiedLocalizedEffects(ability){
  // An omitted linked buff can still be searchable when the source text names the mechanic.
  const follow=(ability?.description||'').match(/\bseals? (?:the )?target['’]s follow[- ]?up(?: attacks?)? for (\d+) turns? on hit\b/i);
  return follow?[{name:'Seals Follow-up Attacks',trigger:'On hit · '+follow[1]+' '+(follow[1]==='1'?'turn':'turns'),
    aliases:['nullify follow up','nullifies follow up','block follow up','follow up sealing']}]:[];
}
async function equipmentIndex() {
  if(equipmentIndexPromise)return equipmentIndexPromise;
  equipmentIndexPromise=Promise.all([tableData('equipment'),tableData('team-rules'),tableData('abilities'),tableData('effects')])
    .then(([gear,rules,abilities,buffs])=>{
    const indexes=Object.create(null);
    for(const item of Object.values(gear)) {
      if(!isBuildEquipment(item))continue;
      const d=item.data;
      const statValues=Object.fromEntries(Object.entries(d.status?.at(-1)||{}).filter(([k,v])=>Object.hasOwn(gearStatNames,k)&&Number.isFinite(v)&&v!==0));
      const category=d.trust?'tmr':d.type===0?'weapon':d.type===1?'armor':d.type===2?'accessory':'other';
      const subtypes=(d.cat||[]).filter(id=>Object.hasOwn(gearSubtypes,id)).map(id=>gearSubtypes[id]);
      const suffix=item.name.match(/\s\+(\d+)(?:\s+\([^)]*\))?$/);
      const idSuffix=item.id.match(/_(\d)$/);
      const upgrade=suffix?Number(suffix[1]):idSuffix&&gear[item.id.slice(0,-2)]?.data.rtype===d.rtype?Number(idSuffix[1]):0;
      const effectRows=[];
      const abilityNames=new Set();
      const seen=new Set();
      const push=(name,value,scopes,calc,trigger,conditionId,searchAliases)=>{
        const label=cleanReportText(name||'').replace(/\s+/g,' ').trim().slice(0,100);
        if(!label||/^(?:SK|BUFF)_|^(?:Raises Stats|Bestows Ability)\b/i.test(label))return;
        const row={name:label,value,scope:scopes,...(trigger?{trigger}:{}),...(conditionId?{conditionId}:{}),
          ...(searchAliases?.length?{searchAliases}:{})};
        if(calc===2||calc===3)row.percent=true;
        const key=JSON.stringify(row);
        if(!seen.has(key)){seen.add(key);effectRows.push(row);}
      };
      (rules.gear[item.id]?.at(-1)||[]).forEach(([abilityId,rows,targetBuffs],index)=>{
        const ability=abilities[abilityId];
        // Artifact skills typed as an active ability are separate from bestowed passives.
        const active=Number.isFinite(ability?.data?.type)&&ability.data.type!==6&&ability.data.type!==3;
        const conditionId=d.passives_condition?.[index];
        const limited=!!conditionId&&Object.hasOwn(rules.gearConditions,conditionId);
        for(const [type,calc,value,conditional,id] of rows) {
          const scopes=[active?'active':conditional||targetBuffs.includes(id)?'conditional':'direct'];
          if(limited)scopes.push('limited');
          const source=buffs[id];
          let label=calc===3&&Object.hasOwn(gearResistance,type)?gearResistance[type]+' Res':null;
          if(!label&&calc===1&&type>=42&&type<=49)label=gearResistance[type]+' Attack';
          if(!label)label=gearOtherEffects[type]||teamEffectLabel(type,calc);
          if(id==='BUFF_LW_SPE_STRN_10_1'&&type===509)push('Removes Haste on hit',null,scopes,null,null,conditionId);
          if(label) {
            const numerical=[1,2,3].includes(calc)||gearOtherPercent.has(type);
            const status=gearNamedStatus.has(type);
            const titled=status&&calc===40?'Linked '+label:label;
            const trigger=gearHpThreshold(type,calc,source?.data,targetBuffs.includes(id));
            push(titled,numerical&&!status&&Number.isFinite(value)?value:null,scopes,gearOtherPercent.has(type)?2:calc,trigger,conditionId);
          }
          if(source?.name&&source.name!==source.id&&!label)push(source.name,null,scopes,null,null,conditionId);
          // Localized single named effect or linked buff; avoid copying unrelated prose into the facet options.
          const inline=source?.data && Object.keys(source.data).find(key=>/^type\d+$/.test(key)&&source.data[key]===type);
          const linked=inline?source.data['id'+inline.slice(4)]:null;
          const linkedBuff=buffs[linked];
          if(!label&&linkedBuff?.name&&linkedBuff.name!==linkedBuff.id)push(linkedBuff.name,null,scopes,null,null,conditionId);
          // Read the named low-HP CT trigger only from matching skill and
          // child effect records; a CT grade is not a percentage guess.
          if(!label&&type===514&&calc===30&&Number.isInteger(value)&&value>0){
            const command=abilities[linked];
            const child=buffs[command?.effectIds?.target?.[0]];
            const named=child?.name?.match(/^CT Up \(([SML])\) when Below (\d+)% HP$/i);
            if(named&&command.data?.target===0&&child.data?.type1===4&&child.data?.calc1===10&&child.data?.conds?.length===1)
              push('CT Up ('+named[1]+')',null,scopes,null,'Below '+named[2]+'% HP · '+(value===1?'once':'up to '+value+' times'),conditionId);
          }
        }
        if(ability?.name&&ability.name!==ability.id&&(!rows.length||active)){
          if(category!=='tmr')push(ability.name,null,limited?['active','limited']:['active'],null,null,conditionId);
          else abilityNames.add(ability.name);
        }
        if(active&&category==='tmr')
          for(const effect of gearVerifiedLocalizedEffects(ability))
            push(effect.name,null,limited?['active','limited']:['active'],null,effect.trigger,conditionId,effect.aliases);
      });
      const name=teamName(item);
      indexes[item.id]={id:item.id,name:name==='Unlocalized record'?item.id:name,category,subtypes,rarity:d.rare??null,upgrade,statValues,
        abilityNames:[...abilityNames],equipCategories:d.cat??[],extraEquipRule:equipmentHasExtraRule(item),equipRestriction:equipmentConfirmedRule(item)?.label??null,
        searchText:[gearCategories[category],...subtypes,...(d.cat?.includes(5)?['Staff','Rod']:[])].join(' '),
        stats:Object.entries(statValues).map(([key,value])=>[gearStatNames[key],value]),equipmentTypes:equipmentTypeOptions(item),effects:effectRows,
        icon:catalogIcon('equipment',item.id)};
    }
    return indexes;
  });
  equipmentIndexPromise.catch(()=>{equipmentIndexPromise=null;});
  return equipmentIndexPromise;
}

// This is only a presentation policy: keep every exact record in the API and in existing loadouts.
const preferredEquipmentCache=new WeakMap();
function preferredEquipmentIds(equipment) {
  if(preferredEquipmentCache.has(equipment))return preferredEquipmentCache.get(equipment);
  const numbered=new Set();
  const families=new Map();
  for(const item of Object.values(equipment)){
    const match=item.id.match(/^(.+)_([1-6])(?:_[A-Z])?$/);
    if(!match)continue;
    const [,family,level]=match;
    if(!isBuildEquipment(item))continue;
    const base=equipment[family];
    if(!base)continue;
    const named=item.name?.match(/\s\+(\d+)(?:\s+\([^)]*\))?$/)?.[1]===level;
    const untranslated=item.name===item.id&&item.data.rtype&&item.data.rtype===base.data.rtype;
    if(!named&&!untranslated)continue;
    numbered.add(item.id);
    if(!families.has(family))families.set(family,new Map());
    const versions=families.get(family);
    const current=versions.get(level);
    if(!current||item.id===family+'_'+level||(current!==family+'_'+level&&item.id<current))
      versions.set(level,item.id);
  }
  const ids=new Set(Object.keys(equipment).filter(id=>isBuildEquipment(equipment[id])&&!numbered.has(id)&&!families.has(id)));
  for(const versions of families.values()){
    for(let level=6;level>0;level--){
      const record=versions.get(String(level));
      if(record){ids.add(record);break;}
    }
  }
  preferredEquipmentCache.set(equipment,ids);
  return ids;
}

function gearControls(facets,params={},uid='gear',isPicker=false) {
  const partyEquipment=isPicker==='party-equipment';
  const partyCard=isPicker==='party-card',dossierCard=isPicker==='dossier-card';
  const option=(key,label,values,first)=>referenceSelect(key,label,params[key]??'',
    [...(first?[['',first]]:[]),...values],facets.filterDefaults?.[key]);
  const sorts=[...(facets.catalogEquipment||partyEquipment?[['category','Category, then rarity']]:[]),...(facets.scrollCard?[['rarity','Rarity'],['release','Release order']]:[]),['name','Name'],...facets.stats,...(!facets.scrollCard&&facets.rarities.length?[['rarity','Rarity']]:[]),
    ...(facets.subtypes.length?[['subtype','Equipment type']]:[]),...(!partyEquipment&&facets.upgrades.some(([k])=>k!=='0')?[['upgrade','Upgrade']]:[]),
    ...(facets.costs?.length?[['cost','Cost']]:[]),...(facets.hasNamedTargets?[['namedTargets','Named party targets']]:[])];
  const open=facets.filtersOpen||['category','subtype','rarity','stat','effect','scope','cost','mastery','element','job','mainOnly','mode','applies','equipJob'].some(k=>params[k]);
  const upgrades=!partyEquipment&&facets.equipmentBrowse?option('upgrade','Upgrade',[['6','Highest available upgrade'],...((facets.catalogEquipment||partyEquipment)?[['exact6','Exactly +6']]:[]),['all','All'],...facets.upgrades.filter(([value])=>value!=='6')],partyEquipment?'Builder default':null):'';
  const sortControls=option('sort','Sort by',sorts,partyEquipment?'Picker default':null)+option('order','Order',[['desc','Descending'],['asc','Ascending']],'Auto');
  const cardControls=option('rarity','Rarity',facets.rarities,'All rarities')+sortControls;
  const select=(key,label,values,first)=>values.length?option(key,label,values,first):'';
  const statControls=facets.stats.length?option('stat','Has stat',facets.stats,'Any')+
    '<label>Minimum stat<input type="number" name="min" data-stat-minimum step="1" value="'+e(params.stat?params.min||'':'')+'"'+
    (params.stat?'':' disabled')+' placeholder="Choose a stat first"></label>':'';
  const effectControl=(label='Effect or resistance')=>facets.effects.length?
    '<label>'+label+'<input type="search" name="effect" list="'+uid+'-effects" placeholder="e.g. Slow Res" maxlength="120" value="'+
    e(params.effect||'')+'"><datalist id="'+uid+'-effects">'+facets.effects.map(name=>'<option value="'+e(name)+'"></option>').join('')+'</datalist></label>':'';
  const masteryControl=facets.hasMastery?option('mastery','Holo Mastery',[['yes','Has mastery'],['no','No mastery']],'Either'):'';
  const jobRules=facets.jobs?.length?option('mainOnly','Job rules',[['1','Main job only']],'Main or subjob'):'';
  if(facets.scrollCard&&(!isPicker||partyCard||dossierCard)){
    const advanced=['stat','scope','cost','mastery','job','mainOnly','mode'].some(key=>params[key]);
    const restrictions='<div class="vc-facet-grid">'+vcElementControls(facets.elements,params,true)+vcJobGroupControls(params,true)+'</div><p class="vc-facet-note">Element filters match explicit restrictions. Bonus and restriction filters match the same effect.</p>';
    return '<div class="vc-filter-layout"><div class="vc-quick-filters">'+
      (!partyCard&&!dossierCard?'<label>Card name<input type="search" name="q" maxlength="100" placeholder="e.g. Black Rose" value="'+e(params.q||'')+'"></label>':'')+
      effectControl('Bonus or resistance')+cardControls+'</div>'+
      ((partyCard||dossierCard)?'<details class="vc-more-filters" data-party-card-eligibility><summary>Element and job filters</summary>'+restrictions+'</details>':restrictions)+
      '<details class="vc-more-filters"'+(advanced?' open':'')+'><summary>More filters</summary><div class="gear-filter-grid">'+
      statControls+select('scope','Effect source',facets.scopes,'Any')+select('cost','Cost',facets.costs,'All')+
      masteryControl+select('job','Specific job',facets.jobs,'Any')+jobRules+select(partyCard?'card-mode':'mode','Mode-specific bonus',facets.modes,'Any')+
      (dossierCard?option('applies','Applies to this unit',[['1','Applies in preview']],'Any record'):'')+
      '</div><p class="gear-filter-note">Stats are max main-card values, before sub-slot scaling.</p></details></div>';
  }
  const line1=facets.scrollCard?'<div class="vc-main-controls"><label>Search cards<input type="search" name="q" maxlength="100" placeholder="Name, e.g. Black Rose" value="'+e(params.q||'')+'"></label>'+
    cardControls+'</div>':
    facets.catalogEquipment?'<div class="vc-main-controls reference-equipment-controls"><label>Search equipment<input type="search" name="q" maxlength="100" placeholder="Name or upgrade, e.g. Armor +6" value="'+e(params.q||'')+'"></label>'+
      option('category','Category',facets.categories,'All categories')+select('equipJob','Bestowed effects by main job',facets.equipJobs??[],'Any main job')+sortControls+upgrades+'</div>':
    '<div class="gear-sort-row'+(upgrades?' gear-sort-upgrades':'')+'">'+sortControls+upgrades+'</div>';
  return (partyEquipment||partyCard?'':line1)+'<details class="gear-filters"'+(open?' open':'')+'><summary>'+(partyEquipment?'Equipment filters':partyCard?'Vision Card filters':'Filters')+'</summary><div class="gear-filter-grid">'+
    (partyEquipment?sortControls+upgrades:partyCard?cardControls:'')+
    (!facets.catalogEquipment?select('category','Category',facets.categories,'All'):'')+select('subtype','Equipment type',facets.subtypes,'All')+
    (!facets.scrollCard?select('rarity','Rarity',facets.rarities,'All'):'')+(!facets.equipmentBrowse?select('upgrade','Upgrade',facets.upgrades,'All'):'')+
    statControls+effectControl()+
    select('scope','Effect source',facets.scopes,'Any')+
    (facets.card?select('cost','Cost',facets.costs,'All')+masteryControl+
      (!facets.scrollCard?select('element','Element restriction',facets.elements,'Any'):'')+select('job',facets.scrollCard?'Specific job':'Job restriction',facets.jobs,'Any')+
      jobRules+
      select(partyCard?'card-mode':'mode','Mode-specific bonus',facets.modes,'Any')+(isPicker&&!partyCard?option('applies','Applies to this unit',[['1','Applies in preview']],'Any record'):''):'')+
    '</div>'+(facets.scrollCard?vcElementControls(facets.elements,params)+vcJobGroupControls(params):'')+'<p class="gear-filter-note">'+(partyEquipment?'Shows the highest available upgrade for gear that fits this slot. Choose a gear type to see its stats.':facets.card?'Effect, scope and eligibility filters must match the same row. An element restriction finds effects expressly limited to that element, not unrestricted effects. Values are recorded max main-card bonuses, before sub-slot scaling.':'The default shows the highest recorded upgrade for each item, including unnumbered gear. Choose Exactly +6 for actual +6 records only, or All for every version. Stats use the highest recorded tier of each item shown.')+'</p></details>';
}
function vcIconFacet({title,options,name,logicName,selected,mode,note,compact=false,defaultLogic='and'}) {
  const current=new Set(selected);
  const logic=mode==='or'?'or':'and';
  const toggle=compact?'<fieldset class="vc-job-logic"><legend class="vc-filter-sr">'+title+' matching</legend>':
    '<fieldset class="vc-job-logic"><legend>Match</legend>';
  const matching=toggle+[['and',compact?'All selected':'AND · All selected'],['or',compact?'Any selected':'OR · Any selected']].map(([value,label])=>
      '<label><input type="radio" name="'+logicName+'" value="'+value+'" data-filter-default="'+defaultLogic+'"'+(compact?' aria-label="'+e(title+': '+label)+'"':'')+(logic===value?' checked':'')+'><span>'+label+'</span></label>').join('')+'</fieldset>';
  return '<fieldset class="vc-job-group-filter'+(compact?' vc-icon-facet':'')+'"><legend>'+title+'</legend>'+
    (compact?matching:'')+'<div class="vc-job-options">'+options.map(([value,label,icon])=>
    '<label title="'+e(label)+'"><input type="checkbox" name="'+name+'" value="'+e(value)+'" aria-label="'+e(label)+'"'+(current.has(value)?' checked':'')+'>'+icon+
    (compact?'<span class="vc-filter-sr">'+e(label)+'</span>':'')+'</label>').join('')+
    '</div>'+(compact?'':matching+'<p class="gear-filter-note">'+note+'</p>')+'</fieldset>';
}
function vcElementControls(elements,params,compact=false) {
  return vcIconFacet({title:'Element restrictions',name:'element',logicName:'elementLogic',compact,
    options:elements.map(([id,label])=>[id,label,'<img class="vc-filter-element" alt="" src="/art/'+label.toLowerCase()+'_32.webp" width="26" height="26">']),
    selected:(params.elementIds||[]).map(String),mode:params.elementLogic,
    note:'AND finds one effect explicitly restricted to all selected elements. OR matches any selected element.'});
}
function vcJobGroupControls(params,compact=false) {
  return vcIconFacet({title:'Job groups',name:'jobGroup',logicName:'jobLogic',compact,
    options:rosterJobGroupLabels().map(name=>[name,name,jobGroupIcon(name,true)]),selected:params.jobGroups||[],mode:params.jobLogic,
    note:'AND finds one effect shared by every selected group. OR finds an effect that matches any selected group.'});
}
// The game reports the card's scaled contribution as a whole number.
const cardDisplayValue=value=>Number.isFinite(value)?Math.ceil(value):value;
const cardEffectDisplay=row=>gearEffectDisplay({...row,value:cardDisplayValue(row.value)});
function gearEffectDisplay(row) {
  return row.name+(row.value==null?'':' '+(row.value>0?'+':'')+row.value+(row.percent?'%':''));
}
const gearSearchEffectDisplay=row=>[gearEffectDisplay(row),row.trigger].filter(Boolean).join(' · ');
function vcReleaseCompare(a,b,oldestFirst=false) {
  const ar=vcReleaseOrder.ranks[a.id],br=vcReleaseOrder.ranks[b.id];
  if(ar==null||br==null) {
    if(ar!=null)return -1;
    if(br!=null)return 1;
  }
  return (oldestFirst?-1:1)*((ar??0)-(br??0))||a.name.localeCompare(b.name,'en')||a.id.localeCompare(b.id,'en');
}
const catalogMatchEffect=row=>'<p class="gear-effect-match">'+e(gearSearchEffectDisplay(row))+
  ' <small class="reference-effect-scope">'+e([gearScopes[row.scope[0]],row.wearerLabel].filter(Boolean).join(' · '))+'</small></p>';
function catalogEffectOverflow(rows,itemName) {
  const count=rows.length-2;
  if(count<=0)return '';
  const label='+'+count+' more matching '+(count===1?'effect':'effects');
  return '<details class="equipment-matched-effects"><summary aria-label="'+e(label+' for '+itemName)+'">'+label+
    '</summary><div class="equipment-matched-rows">'+rows.slice(2).map(catalogMatchEffect).join('')+'</div></details>';
}
// One model keeps archive scope, restrictions and rounding consistent across all card surfaces.
function vcMechanicRow(row,conditions,units,override={}){
  const condition=row.conditionId?conditions?.[row.conditionId]:null;
  const icons=[
    ...(row.elementIds||[]).flatMap(id=>elements[id-1]?[{src:'/art/'+elements[id-1].toLowerCase()+'_32.webp',label:elements[id-1]}]:[]),
    ...(row.jobGroups||[]).flatMap(label=>Object.keys(workshopJobGroups.labels).filter(code=>weaponGroupLabel(code)===label)
      .map(code=>({src:'/art/job-group-'+code.toLowerCase()+'.webp',label})))
  ];
  const unitsNamed=(condition?.units||[]).map(id=>units?.[id]?.name).filter(Boolean);
  const onlyMain=row.mainJobGroups?.length&&!row.jobs?.length;
  const audience=[
    unitsNamed.join(' / '),
    onlyMain?'Main job groups':!row.jobGroups?.length&&(row.jobs?.length||row.mainJobs?.length)?'Specific jobs':'',
    row.conditionId&&!icons.length&&!unitsNamed.length&&!row.jobs?.length&&!row.mainJobs?.length&&!row.mode?
      describeCardRestriction({...row,trigger:false},condition,units||{}):''
  ].filter(Boolean).join(' · ');
  const value=cardDisplayValue(Object.hasOwn(override,'value')?override.value:row.value);
  return {scope:row.scope?.[0],key:vcDisplayKey(row),conditionId:row.conditionId,effectType:row.effectType,name:row.name,
    amount:Number.isFinite(value)?(value>0?'+':'')+value+(row.percent?'%':''):'',icons,audience,
    modeLabel:row.mode?partyModeName(row.mode):'',trigger:Boolean(row.trigger),triggerLabel:row.triggerLabel||'',...override};
}
const vcFeatures={
  agi:['Agility',[26],null],unit:['Unit Res',[310],null],area:['Area Res',[311],null],
  'element-res':['Element Res',[42,43,44,45,46,47,48,49,50],3],
  resistance:['Attack Type Res',[61,62,63,64,65],3],
  attack:['ATK',[21],null],magic:['MAG',[23],null],
  dr:['General',[527,528],30],wide:['Wideguard',[532,533],30],proximity:['Proximity',[364,365],1]
};
function vcFeaturedEffect(key,row){
  const choice=vcFeatures[key];
  return Boolean(choice&&choice[1].includes(row.effectType)&&
    (choice[2]===null?[1,2,3].includes(row.calculation):choice[2]===row.calculation));
}
function vcFeaturedControls(current=[],logic='and'){
  const checked=new Set(current);
  const button=key=>'<label class="vc-feature-choice"><input type="checkbox" name="vc-feature" value="'+key+'" data-vc-feature="'+key+'"'+
    (checked.has(key)?' checked':'')+'><span class="button client-enamel">'+e(vcFeatures[key][0])+'</span></label>';
  return '<div class="vc-featured">'+
    '<div class="vc-featured-group" role="group" aria-label="Quick effect filters"><strong>Quick effects</strong>'+
    ['agi','unit','area','element-res','resistance','attack','magic'].map(button).join('')+'</div>'+
    '<div class="vc-featured-group" role="group" aria-label="Damage reduction"><strong>Damage reduction</strong>'+
    ['dr','wide','proximity'].map(button).join('')+'</div>'+
    '<fieldset class="vc-effect-logic" aria-label="Quick effect matching"><legend>Match effects</legend>'+
    [['and','AND · All selected'],['or','OR · Any selected']].map(([key,label])=>
      '<label><input type="radio" name="vc-feature-logic" value="'+key+'" data-filter-default="and"'+(logic===key?' checked':'')+'><span>'+label+'</span></label>').join('')+'</fieldset></div>';
}
function vcDiscoveryControls(mode,message){
  return '<fieldset class="vc-discovery"><legend>Find cards</legend><div class="vc-discovery-options">'+
    [['all','All cards'],['team','Fits my team'],['general','Broad use']].map(([key,label])=>
      '<label><input type="radio" name="vc-fit" value="'+key+'" data-filter-default="all"'+(key===mode?' checked':'')+'><span>'+label+'</span></label>').join('')+
    '</div><p data-vc-fit-status role="status">'+e(message)+'</p></fieldset>';
}
function vcResultEffects(item,q){
  const selected=new Set((item.matchEffects||[]).map(vcDisplayKey));
  const rows=(item.effects||[]).filter(row=>row.name).map(row=>vcMechanicRow(row,q.conditions,q.units,{
    featured:selected.has(vcDisplayKey(row)),
    recipients:item.teamCoverage?.recipientRows.get([row.scope?.[0],row.conditionId,row.name,row.value,row.trigger].join('|'))||[]
  }));
  const lead=item.teamCoverage?'<p class="vc-result-coverage">'+e(item.teamCoverage.covered+'/'+item.teamCoverage.total+' units get a party bonus')+'</p>':'';
  return lead+vcMechanicsMarkup(rows);
}
const vcBroadPartyBonus=row=>row.scope?.[0]==='party'&&!row.conditionId&&!row.trigger&&Number.isFinite(row.value)&&row.value!==0;
function vcCatalogTile(item,q,returnQuery) {
  const rarity=itemRarities[item.rarity]||'';
  const key=Object.hasOwn(gearStatNames,q.sort)?q.sort:q.stat;
  const stat=Number.isFinite(item.statValues[key])?'<span class="vc-ranked-stat">'+e(gearStatNames[key]+' '+item.statValues[key])+'</span>':'';
  const referenceArt=catalogIcon('vision-card-reference',item.id)||item.icon;
  const art=referenceArt?catalogThumbnail(referenceArt,126):'<span class="vc-art-missing" aria-label="Artwork unavailable">▣</span>';
  return '<article class="catalog-compare-row vc-catalog-row"><a class="card workshop-item vc-catalog-tile" href="'+e(catalogItemPath('vision-cards',item,returnQuery))+'"><div class="vc-tile-art">'+art+'<span class="vc-tile-badges">'+
    (rarity?'<span class="vc-tile-rarity vc-rarity-'+e(rarity)+'"><img width="23" height="23" src="/art/'+e(rarity)+'_32.webp" alt="'+e(rarity)+'"></span>':'')+
    (Number.isFinite(item.cost)?'<span class="vc-tile-cost">Cost '+e(item.cost)+'</span>':'')+
    '</span></div><div class="vc-tile-copy"><h3 class="vc-tile-name" aria-label="'+e(item.name)+'" title="'+e(item.name)+'">'+e(item.name)+'</h3>'+(item.mastery?'<span class="vc-holo-marker">Holo Mastery</span>':'')+stat+catalogCompactStats(item.statValues,key)+
    '</div></a>'+renderCatalogPin(gearCompareSnapshot('vision-cards',item))+'<div class="vc-result-detail">'+vcResultEffects(item,q)+'</div></article>';
}
function vcCatalogResults(result,q,returnQuery) {
  if(!result.length)return referenceEmptyResults('/vision-cards',q.fit==='team'&&!q.teamReady?'No Formation loaded in this browser.':'No Vision Cards match these filters.',
    q.fit==='team'&&!q.teamReady?'Add your units in Party Formation, then come back to see which cards help them.':'Clear a filter or switch to All cards for a wider search.');
  const grid=items=>'<div class="grid vc-catalog-grid">'+items.map(item=>vcCatalogTile(item,q,returnQuery)).join('')+'</div>';
  if(q.sort!=='rarity'||q.fit!=='all')return grid(result);
  const groups=[...new Set(result.map(item=>item.rarity))].map(rarity=>({title:itemRarities[rarity]||'Unrated',
    items:result.filter(item=>item.rarity===rarity)}));
  return (groups.length>1?'<nav class="vc-rarity-jump" aria-label="Jump to rarity">'+
    groups.map(({title,items})=>'<a href="#vc-rarity-'+e(title)+'">'+e(title)+' <span>'+items.length+'</span></a>').join('')+'</nav>':'')+
    groups.map(({title,items})=>'<section class="vc-rarity-section reference-result-group" id="vc-rarity-'+e(title)+'" aria-label="'+e(title+' Vision Cards')+'"><h2>'+e(title)+
      ' <span>'+items.length+'</span></h2>'+grid(items)+'</section>').join('');
}
function vcFilterParams(params) {
  const q=gearParams(params);
  q.sort=q.sort||'rarity';
  const allowed=new Set(rosterJobGroupLabels().concat(legacyNinjaJobGroup));
  const groups=params.getAll('jobGroup').flatMap(value=>value.split(',')).map(value=>value.trim())
    .map(value=>value==='Ninjablade'?'Ninja Blade':value);
  q.jobGroups=[...new Set(groups.filter(group=>allowed.has(group)))];
  q.jobLogic=params.get('jobLogic')==='or'?'or':'and';
  q.elementIds=[...new Set(params.getAll('element').flatMap(value=>value.split(',')).map(value=>value.trim())
    .filter(value=>Object.hasOwn(vcElements,value)).map(Number))];
  q.elementLogic=params.get('elementLogic')==='or'?'or':'and';
  q.effectFeatures=[...new Set(params.getAll('vc-feature').filter(key=>Object.hasOwn(vcFeatures,key)))];
  q.featureLogic=params.get('vc-feature-logic')==='or'?'or':'and';
  return q;
}
function vcFind(cards,q) {
  const result=gearFind(cards,q);
  if(q.sort==='rarity')result.sort((a,b)=>{
    const am=!Number.isFinite(a.rarity),bm=!Number.isFinite(b.rarity);
    return Number(am)-Number(bm)||(q.order==='asc'?-1:1)*((b.rarity??-1)-(a.rarity??-1))||vcReleaseCompare(a,b);
  });
  else if(q.sort==='release')result.sort((a,b)=>vcReleaseCompare(a,b,q.order==='asc'));
  return result;
}
function vcTeamCoverage(card,team,rules,battleModes,q){
  const key=row=>[row.scope?.[0],row.conditionId,row.name,row.value,row.trigger].join('|');
  const party=card.effects.filter(row=>row.scope?.[0]==='party'&&!row.trigger&&Number.isFinite(row.value)&&row.value!==0&&
    (!row.conditionId||rules.cardConditions[row.conditionId]));
  const narrow=Boolean((q.effect||q.effectFeatures.length)&&(!q.scope||q.scope==='party'));
  const matches=new Set((card.matchEffects||[]).map(key));
  const candidates=narrow?party.filter(row=>matches.has(key(row))):party;
  const recipientRows=new Map();
  let covered=0;
  for(const unit of team){
    const receive=(row,mode)=>teamCondition(rules.cardConditions[row.conditionId],unit,rules,mode,true)===true;
    if(!battleModes.every(mode=>candidates.some(row=>receive(row,mode))))continue;
    covered++;
    for(const row of party){
      const modes=battleModes.filter(mode=>receive(row,mode));if(!modes.length)continue;
      const id=key(row),names=recipientRows.get(id)||[];
      const name=teamName(unit)+(modes.length===battleModes.length?'':' ('+partyModeName(modes[0])+')');
      if(!names.includes(name))names.push(name);
      recipientRows.set(id,names);
    }
  }
  return {covered,total:team.length,recipientRows};
}
function vcResolveFormationUnits(members,units){
  const playable=orderedRecords(units).filter(unit=>!unit.id.includes('_E_'));
  const byName=new Map(), byChoice=new Map();
  for(const unit of playable){
    const name=teamName(unit), key=lookupText(name);
    if(!key||key==='unlocalized record')continue;
    if(!byName.has(key))byName.set(key,[]);
    byName.get(key).push(unit);
  }
  for(const [key,group] of byName)group.forEach((unit,index)=>{
    const choice=group.length===1?key:key+' option '+(index+1);
    if(!byChoice.has(choice))byChoice.set(choice,unit);
    else byChoice.set(choice,null);
  });
  return members.map(value=>{
    if(!value||value.length>260)return null;
    const id=(value.match(/\[([A-Z0-9_]+)\]$/i)?.[1]||value).trim().toUpperCase().replaceAll('-','_');
    if(Object.hasOwn(units,id)&&!id.includes('_E_'))return units[id];
    // Match only a full, unambiguous Formation label; never guess a partial name.
    return byChoice.get(lookupText(value))||null;
  }).filter(Boolean);
}
// Filter and sort the whole archive, then bound expensive result markup.
function catalogResultPage(path,params,items,size){
  const pages=Math.max(1,Math.ceil(items.length/size));
  const page=Math.max(1,Math.min(pages,Math.trunc(Number(params.get('page')))||1));
  const start=(page-1)*size;
  const window=items.slice(start,start+size);
  const link=(number,label)=>{
    const next=new URLSearchParams(params);next.delete('view');next.delete('vc-unit');next.delete('vc-mode');
    if(number===1)next.delete('page');else next.set('page',String(number));
    return '<a class="button"'+(label==='Next'?' data-catalog-more':'')+' href="'+e(path+(next.size?'?'+next.toString():'')+'#catalog-results')+'">'+label+'</a>';
  };
  const nav=pages===1?'':'<nav class="catalog-pagination" aria-label="Catalog pages">'+
    (page>1?link(1,'First')+link(page-1,'Previous'):'')+'<span>Page '+page+' of '+pages+'</span>'+
    (page<pages?link(page+1,'Next')+link(pages,'Last'):'')+'</nav>';
  const display=pages===1?'':' · Showing '+(start+1)+'–'+(start+window.length);
  return {page,window,nav,display};
}
async function visionCardCatalog(url) {
  const path='/vision-cards',params=url.searchParams;
  const {records,jobs,rules,conditions}=await cardIndex();
  const cards=Object.values(records);
  const q=vcFilterParams(params);
  q.fit=['team','general'].includes(params.get('vc-fit'))?params.get('vc-fit'):'all';
  q.conditions=conditions;
  q.units=await tableData('units');
  const mode=([1,2,3,4].includes(Number(params.get('vc-mode')))?Number(params.get('vc-mode')):4);
  const members=params.getAll('vc-unit').slice(0,activePartySlots(mode));
  const team=members.length?vcResolveFormationUnits(members,q.units):[];
  q.teamReady=team.length>0;
  let result=vcFind(cards,q);
  let fitLabel='Browse every card, or narrow by team fit or unrestricted bonuses.';
  if(q.fit==='team'){
    fitLabel=q.teamReady?'Current Formation · '+partyModeName(mode)+' · '+team.map(teamName).join(', ')+
      ' · Ranked by party bonus coverage.':'Set up a team in Party Formation to see which cards work for it.';
    result=q.teamReady?result.map(card=>({...card,teamCoverage:vcTeamCoverage(card,team,rules,mode===4?[2,3]:[mode],q)}))
      .filter(card=>card.teamCoverage.covered).sort((a,b)=>b.teamCoverage.covered-a.teamCoverage.covered):[];
  }
  if(q.fit==='general'){
    fitLabel='Cards with unrestricted party bonuses. Ranked by how many, not by raw power.';
    result=result.map(card=>({...card,broadCount:card.effects.filter(vcBroadPartyBonus).length,
      broadMatches:!(q.effect||q.effectFeatures.length)||q.scope&&q.scope!=='party'||card.matchEffects.some(vcBroadPartyBonus)}))
      .filter(card=>card.broadCount&&card.broadMatches).sort((a,b)=>b.broadCount-a.broadCount);
  }
  const page=catalogResultPage(path,params,result,36);
  const returnParams=catalogFilterQuery('vision-cards',params);
  if(page.page>1)returnParams.set('page',String(page.page));
  const rarityVisual=workshopCatalogBars('Rarity spread','All cards matching these filters',workshopCountBy(result,row=>itemRarities[row.rarity]),result.length);
  const visual=rarityVisual+(q.fit==='team'&&team.length?
    workshopCatalogBars('Party coverage','All cards matching these filters; recipients per card',workshopCountBy(result,row=>row.teamCoverage.covered+' of '+team.length+' allies'),result.length,
      Array.from({length:team.length+1},(_,i)=>i+' of '+team.length+' allies')):'');
  const html=visual+vcCatalogResults(page.window,q,returnParams.toString())+page.nav;
  const summary=result.length+' '+(result.length===1?'Vision Card':'Vision Cards')+(result.length!==cards.length?' of '+cards.length:'')+page.display;
  if(params.get('view')==='results')return json({html,summary,fitLabel});
  const controls=vcDiscoveryControls(q.fit,fitLabel)+vcFeaturedControls(q.effectFeatures,q.featureLogic)+gearControls({...vcFacets(cards,jobs),scrollCard:true,filtersOpen:true,filterDefaults:{sort:'rarity'}},q,'library-vc');
  return layout('Vision Cards','<div class="canvas vc-catalog reference-catalog"><section class="listing">'+workshopReferenceHeading('/vision-cards','Vision Cards')+
    referenceCatalogBody(path,controls,html,summary,'Release order: <a href="https://wotv-calc.com/JP/cards">WOTV-Calc JP</a>. Unmatched cards appear last.',false,await sharedCatalogComparison('vision-cards',url))+
    '</section></div>',path);
}

// Match the real wearer requirements, not the item's weapon category or title.
function gearEffectFitsWearer(row,unit,rules,mode){
  if(!row.conditionId)return true;
  const condition=rules.gearConditions[row.conditionId];
  if(!condition)return false;
  const modes=mode===4?[2,3]:[mode??condition.scope];
  return modes.some(value=>teamCondition(condition,unit,rules,value)===true);
}
function gearMainJobBestowed(item,group,rules){
  return item.effects.flatMap(row=>{
    const condition=rules.gearConditions[row.conditionId];
    if(!condition||!row.scope.some(scope=>scope==='direct'||scope==='conditional'))return [];
    const recipients=group.members.filter(unit=>{
      const job=unit.jobs[0].id;
      const expresslyMatched=condition.units?.includes(unit.id)||
        [ ...(condition.mainjobs||[]), ...(condition.jobs||[]) ].some(required=>sameConditionJob(required,job));
      return expresslyMatched&&equipmentTypesFit(rules.jobs[job],item.equipCategories)&&gearEffectFitsWearer(row,unit,rules);
    });
    if(!recipients.length)return [];
    const names=[...new Set(recipients.map(teamName))].sort((a,b)=>a.localeCompare(b,'en'));
    const wearer=recipients.length===group.members.length&&!condition.units?group.label:names.join(', ');
    return [{...row,wearerLabel:[wearer,condition.scope&&partyModeName(condition.scope)].filter(Boolean).join(' · ')}];
  });
}
// A muted eligibility row is display-only. Filtered/equipped effects continue
// to use gearEffectFitsWearer; a restriction shown in the UI grants no stats.
function gearPickerWearerMechanics(item,unit,rules,groups,mode){
  const group=unit&&groups?.get(equipmentJobKey(customJobLabel(unit.jobs?.[0]?.name??'')));
  if(!group||!item)return [];
  return gearMainJobBestowed(item,group,rules).map(row=>{
    const fits=gearEffectFitsWearer(row,unit,rules,mode);
    return {scope:'bestowed',conditionId:row.conditionId,name:row.name,
      amount:Number.isFinite(row.value)?(row.value>0?'+':'')+row.value+(row.percent?'%':''):'',
      audience:'Eligible '+group.label+' wearers: '+row.wearerLabel,
      status:fits?'Applies to this wearer':'Does not apply to this wearer',muted:!fits};
  });
}
async function equipmentLibrary(url,kind='equipment') {
  if(kind==='vision-cards')return visionCardCatalog(url);
  const gear=await Promise.all([equipmentIndex(),tableData('equipment')]).then(([records,equipment])=>{
    const preferred=preferredEquipmentIds(equipment);
    return Object.values(records).map(item=>({...item,preferredUpgrade:preferred.has(item.id)}));
  });
  const path='/'+kind;
  const title=libraryNames[kind];
  const q=gearParams(url.searchParams);
  if(!q.upgrade)q.upgrade='6';
  if(!q.sort)q.sort='category';
  const equipJobs=await equipmentJobFamilies();
  const job=equipJobs.get(equipmentJobKey(q.equipJob));
  q.equipJob=job?equipmentJobKey(q.equipJob):'';
  const rules=job?await tableData('team-rules'):null;
  if(job)q.showBestowed=true;
  const candidates=job?gear.filter(item=>!item.extraEquipRule).map(item=>({...item,effects:gearMainJobBestowed(item,job,rules)})).filter(item=>item.effects.length):gear;
  const result=gearFind(candidates,q);
  const returnParams=catalogFilterQuery(kind,url.searchParams);
  const grid=rows=>'<div class="grid equipment-grid">'+rows.map(item=>{
    const statKey=Object.hasOwn(gearStatNames,q.sort)?q.sort:q.stat;
    const stat=Number.isFinite(item.statValues[statKey])?'<strong class="equipment-stat">'+e(gearStatNames[statKey]+' '+item.statValues[statKey])+'</strong>':'';
    return '<article class="catalog-compare-row"><a class="card workshop-item equipment-tile" href="'+e(catalogItemPath(kind,item,returnParams.toString()))+'"><div class="equipment-tile-art">'+
      (item.icon?catalogThumbnail(item.icon,72):'<span aria-label="Artwork unavailable" role="img">◇</span>')+'</div><div class="equipment-tile-copy"><h3>'+e(item.name)+'</h3><p class="reference-inline-groups">'+
      [itemRarities[item.rarity],gearCategories[item.category],...(item.subtypes||[]),item.equipRestriction].filter(Boolean).map(label=>'<span>'+e(label)+'</span>').join('')+'</p>'+stat+catalogCompactStats(item.statValues,statKey)+
      item.matchEffects.slice(0,2).map(catalogMatchEffect).join('')+'</div></a>'+renderCatalogPin(gearCompareSnapshot(kind,item))+
      catalogEffectOverflow(item.matchEffects,item.name)+'</article>';
  }).join('')+'</div>';
  const total=gear.filter(row=>q.upgrade==='all'||(q.upgrade==='6'?row.preferredUpgrade:String(row.upgrade)===(q.upgrade==='exact6'?'6':q.upgrade))).length;
  const format=n=>n.toLocaleString('en-US');
  const countSummary=format(result.length)+' '+(result.length===1?'item':'items')+(result.length!==total?' of '+format(total):'');
  const empty='<div class="empty equipment-empty"><p>'+(job?'No matching equipment grants a bestowed effect specific to '+e(job.label)+' or its users.':'No equipment matches these filters.')+'</p>'+
    (q.upgrade==='6'?(()=>{
      const options=new URLSearchParams(url.searchParams);
      options.delete('view');options.set('upgrade','all');
      return '<p><a class="button" href="'+path+'?'+e(options.toString())+'">Search all upgrades</a> Keeps the current filters.</p>';
    })():'')+
    referenceFilterResetLink(path)+'</div>';
  const categories=Object.keys(gearCategories);
  if(q.order==='desc')categories.reverse();
  const allGroups=categories.map(key=>[key,result.filter(item=>item.category===key).sort((a,b)=>{
    const tierA=a.rarity??-1,tierB=b.rarity??-1;
    if(tierA<0||tierB<0)return Number(tierA<0)-Number(tierB<0)||a.name.localeCompare(b.name,'en',{numeric:true});
    return (q.order==='asc'?tierA-tierB:tierB-tierA)||a.name.localeCompare(b.name,'en',{numeric:true});
  })]).filter(([,rows])=>rows.length);
  const page=catalogResultPage(path,url.searchParams,q.sort==='category'?allGroups.flatMap(([,rows])=>rows):result,48);
  if(page.page>1)returnParams.set('page',String(page.page));
  const windowIds=new Set(page.window.map(item=>item.id));
  const groups=allGroups.map(([key,rows])=>[key,rows.filter(item=>windowIds.has(item.id))]).filter(([,rows])=>rows.length);
  const listing=!result.length?empty:q.sort!=='category'?grid(page.window):
    (groups.length>1?'<nav class="vc-rarity-jump" aria-label="Equipment categories">'+groups.map(([key,rows])=>
      '<a href="#equipment-category-'+key+'">'+e(gearCategories[key])+' <span>'+rows.length+'</span></a>').join('')+'</nav>':'')+
    groups.map(([key,rows])=>'<section class="reference-result-group vc-rarity-section" id="equipment-category-'+key+'"><h2>'+
      e(gearCategories[key])+' <span>'+rows.length+'</span></h2>'+grid(rows)+'</section>').join('');
  const summary=countSummary+page.display;
  const allHref=new URLSearchParams(url.searchParams);
  allHref.delete('view');allHref.delete('page');allHref.set('upgrade','all');
  const visual=kind!=='equipment'?'':workshopCatalogBars('Equipment type spread',job?
    'Matching archive records with effects bestowed for '+job.label:'Matching equipment records at the selected upgrade filter',
    workshopCountBy(result,row=>gearCategories[row.category]),result.length);
  const html=visual+'<p class="equipment-coverage">'+format(gear.length)+' equippable records in the archive. '+
    (q.upgrade==='all'?'Showing all upgrade variants.':'<a href="'+path+'?'+e(allHref.toString())+'">Show all upgrade variants</a>')+
    ' <span>Stats use the max recorded level and awakening.</span></p>'+
    (job?'<p class="gear-filter-note">Showing bestowed effects specific to '+e(job.label)+' or its users, with eligible wearers listed when restricted. Clear the main job to browse general gear.</p>':'')+listing+page.nav;
  if(url.searchParams.get('view')==='results')return json({html,summary});
  const controls=gearControls({...gearFacets(gear,{equipmentBrowse:true}),catalogEquipment:true,filtersOpen:true,equipJobs:equipmentJobFacet(equipJobs),
    filterDefaults:{sort:'category',upgrade:'6'}},q,'library-gear');
  return layout(title,'<div class="canvas reference-catalog"><section class="listing">'+(kind==='equipment'?workshopReferenceHeading('/equipment',title):workshopHero(title))+
    (kind==='equipment'?hollowKnightWeaponArchiveSection():'')+
    referenceCatalogBody(path,controls,html,summary,'',false,await sharedCatalogComparison(kind,url))+'</section></div>',path);
}

const vcElements={1:'Fire',2:'Ice',3:'Wind',4:'Earth',5:'Lightning',6:'Water',7:'Light',8:'Dark'};
const vcModes={1:'Quest',2:'Arena',3:'Guild Battle'};
const vcScopes={party:'Party ability',bestowed:'Bestowed on wearer',active:'Granted ability'};
let cardIndexPromise;
async function cardIndex() {
  if(cardIndexPromise)return cardIndexPromise;
  cardIndexPromise=Promise.all([tableData('vision-cards'),tableData('team-rules'),tableData('abilities'),tableData('effects'),designCatalog('jobs'),tableData('mastery-links')])
    .then(([cards,rules,skills,buffs,jobs,links])=>{
      const result=Object.create(null);
      for(const item of Object.values(cards)){
        const d=item.data;
        const statValues=Object.fromEntries(Object.entries(d.status?.at(-1)||{}).filter(([key,v])=>Object.hasOwn(gearStatNames,key)&&Number.isFinite(v)&&v!==0));
        const effects=[];
        const named=new Set();
        function collect(scope,entries) {
          for(const [conditionId,rows,skillId] of entries){
            if(scope==='bestowed'&&[7,8].includes(skills[skillId]?.data?.type))continue;
            const limited=conditionId?rules.cardConditions[conditionId]||null:null;
            if(scope==='party')for(const id of limited?.units||[])named.add(id);
            // A wildcard job (e.g. Slime) can use all groups; its presence cannot
            // turn one limited Vision Card effect into support for all weapon groups.
            const groupsOf=jobs=>[...new Set(jobs.flatMap(id=>{
              const codes=workshopJobGroups.byJob[id]||[];
              return codes.length===Object.keys(workshopJobGroups.labels).length?[]:codes.map(weaponGroupLabel);
            }).filter(Boolean))];
            const groups=limited?.jobs||[],mainJobs=limited?.mainjobs||[];
            const mainJobGroups=[...new Set([...cardConditionGroups(limited).map(weaponGroupLabel),...groupsOf(mainJobs)])];
            const filters={conditionId:conditionId||null,elementIds:limited?.elem||[],jobs:groups,
              mainJobs,jobGroups:[...new Set([...mainJobGroups,...groupsOf(groups)])],mainJobGroups,mode:limited?.scope??null};
            const values=new Map();
            for(const [type,calc,value,sourceTrigger,id] of rows){
              const trigger=Boolean(sourceTrigger&&!staticElementCardEffect(limited,buffs[id],type,calc,value));
              let label=(calc===3&&Object.hasOwn(gearResistance,type)?gearResistance[type]+' Res':null)
                ||(calc===1&&type>=42&&type<=49?gearResistance[type]+' Attack':null)
                ||gearOtherEffects[type]||teamEffectLabel(type,calc)||({364:'Physical Proximity Res',365:'Magic Proximity Res',527:'Physical Dmg Reduction',528:'Magic Dmg Reduction',532:'Physical Damage Reduction for Wider Attack Area',533:'Magic Damage Reduction for Wider Attack Area'})[type];
              const source=buffs[id];
              // The JP card report identifies this exact max-level tagged record
              // as Human Killer on magic attacks. Do not generalize the tag.
              const magicHuman=id==='BUFF_VC_LW_IBRA_GSMAX_2'&&type===130&&calc===30&&
                sourceEffectFields(source).some(field=>field.type===130&&field.calc===30&&field.tags.includes(101));
              if(magicHuman)label='Human Killer';
              if(!label&&source?.name&&source.name!==source.id&&!/^(?:Raises Stats|Bestows Ability)\b/i.test(source.name))label=source.name;
              // Three rank wrappers point to the same granted on-hit debuff.
              if(scope==='bestowed'&&item.id==='VC_LW_ANIM_01'&&conditionId==='VLC_SHINE_DARK'&&
                type===509&&calc===30&&source?.data?.turn===5&&source.data.id1==='BUFF_VC_LW_ANIM_01_P_EN'){
                const child=(buffs[source.data.id1]??links.linkedBuffs?.[source.data.id1])?.data;
                if(child?.timing===2&&child.turn===1&&child.rate===200){
                  for(const [n,effectType,name] of [[1,565,'Physical Damage Taken Up'],[2,566,'Magic Damage Taken Up']]){
                    if(child['type'+n]!==effectType||child['calc'+n]!==30||child['val'+n+'1']!==10)continue;
                    values.set('dark-anima-'+effectType,{name,value:10,percent:true,scope:['bestowed'],
                      trigger:true,triggerLabel:'Main Card only · First 5 turns of battle · After a hit: 1 turn',
                      mainCardOnly:true,effectType,calculation:30,...filters});
                  }
                  continue;
                }
              }
              if(!label||value===0&&!trigger)continue;
              const number=magicHuman||[1,2,3].includes(calc)||gearOtherPercent.has(type);
              const val=Number.isFinite(value)&&number?value:null;
              const gate=trigger?JSON.stringify([source?.data?.conds,source?.data?.continues,source?.data?.turn,
                source?.data?.timing,source?.data?.chktiming,source?.data?.rate,
                sourceEffectFields(source).filter(field=>field.type===type&&field.calc===calc).map(field=>[field.tags,field.linkedId])]):'';
              const k=[type,calc,label,trigger,gate,Math.sign(val)].join('|');
              const previous=values.get(k);
              if(previous&&val!=null)previous.value=(previous.value||0)+val;
              else values.set(k,{name:label,value:val,percent:calc===2||calc===3||gearOtherPercent.has(type),
                scope:[scope],trigger,triggerLabel:magicHuman?'On magic attacks':'',effectType:type,calculation:calc,...filters});
            }
            if(skillId&&!values.size&&skills[skillId]?.name!==skillId&&skills[skillId]?.name) {
              values.set(skillId,{name:skills[skillId].name,value:null,scope:[scope],...filters});
            }
            effects.push(...values.values());
          }
        }
        collect('party',rules.cards[item.id]||[]);
        collect('bestowed',(d.self_buffs||[]).map(row=>[row.cnds_iname||row.buff_cond,
          teamLinkedEffects([row.self_buff,row.add_self_buff_awake,row.add_self_buff_lvmax].filter(Boolean),skills,buffs),row.self_buff]));
        // Vision Card actions have type 7 (VisionAction), not type 1 (unit command).
        // Scope is tied to this card's picked skill; detail supplies the complete record.
        for(const id of new Set(item.abilityIds.filter(id=>[7,8].includes(skills[id]?.data?.type)))){
          const skill=skills[id];
          const label=cleanReportText(skill.name||'');
          if(!label||label===id)continue;
          const source=(d.self_buffs||[]).find(row=>Object.values(row).includes(id));
          const conditionId=source?.cnds_iname||source?.buff_cond||null;
          const restriction=rules.cardConditions[conditionId];
          const groupsOf=jobs=>[...new Set(jobs.flatMap(id=>{
            const codes=workshopJobGroups.byJob[id]||[];
            return codes.length===Object.keys(workshopJobGroups.labels).length?[]:codes.map(weaponGroupLabel);
          }).filter(Boolean))];
          const mainJobs=restriction?.mainjobs||[], jobsList=restriction?.jobs||[];
          const mainJobGroups=[...new Set([...cardConditionGroups(restriction).map(weaponGroupLabel),...groupsOf(mainJobs)])];
          effects.push({name:label,value:null,scope:['active'],abilityId:id,verifiedGrant:Boolean(source),conditionId,elementIds:restriction?.elem||[],jobs:jobsList,mainJobs,
            jobGroups:[...new Set([...mainJobGroups,...groupsOf(jobsList)])],mainJobGroups,mode:restriction?.scope??null});
        }
        result[item.id]={id:item.id,name:teamName(item)==='Unlocalized record'?item.id:teamName(item),rarity:d.rare??null,
          icon:catalogIcon('vision-cards',item.id),cost:d.cost??null,namedTargets:named.size,mastery:d.mastery_id||null,statValues,
          stats:Object.entries(statValues).map(([key,value])=>[gearStatNames[key],value]),effects};
      }
      return {records:result,jobs,conditions:rules.cardConditions,rules};
    });
  cardIndexPromise.catch(()=>{cardIndexPromise=null;});
  return cardIndexPromise;
}
function vcFacets(rows,jobs={}) {
  const common=gearFacets(rows);
  const ids=new Set(rows.flatMap(card=>card.effects.flatMap(row=>[...row.jobs,...row.mainJobs])));
  const elements=new Set(rows.flatMap(card=>card.effects.flatMap(row=>row.elementIds)));
  const modes=new Set(rows.flatMap(card=>card.effects.map(row=>row.mode).filter(Number.isFinite)));
  const scopes=new Set(rows.flatMap(card=>card.effects.flatMap(row=>row.scope)));
  return {...common,card:true,scopes:Object.entries(vcScopes).filter(([key])=>scopes.has(key)),
    elements:Object.entries(vcElements).filter(([key])=>elements.has(Number(key))),
    jobs:[...ids].flatMap(j=>{const label=playerArchiveName(jobs[j]?.name,'');return label?[[j,label]]:[];}).sort((a,b)=>a[1].localeCompare(b[1],'en')||a[0].localeCompare(b[0],'en')),
    modes:Object.entries(vcModes).filter(([key])=>modes.has(Number(key))),
    costs:[...new Set(rows.map(row=>row.cost).filter(Number.isFinite))].sort((a,b)=>b-a).map(n=>[String(n),String(n)]),
    hasMastery:rows.some(row=>row.mastery),hasNamedTargets:rows.some(row=>row.namedTargets)};
}
function vcForUnit(card,unit,conditions,rules) {
  return {...card,effects:card.effects.map(row=>({...row,eligible:[1,2,3].filter(mode=>(
    row.conditionId&&conditions[row.conditionId]==null?false:teamCondition(conditions[row.conditionId],unit,rules,mode,true)===true
  ))}))};
}
