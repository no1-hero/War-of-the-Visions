// Empty facets do not constrain a result, including in OR mode.
export function matchesDamagePickerFacets(row, elements, jobs, relation='and'){
  const elementMatch=elements.has(Number(row.element));
  const jobMatch=row.jobGroups?.some(group=>jobs.has(group))??false;
  if(elements.size&&jobs.size)return relation==='or'?elementMatch||jobMatch:elementMatch&&jobMatch;
  return elements.size?elementMatch:jobs.size?jobMatch:true;
}

// Identity is independent of the underlying job-group filter membership.
export function damagePickerJobIdentity(row,archiveRow){
  if(row.id==='UN_DQTC_P_SLIM')return {label:'All',all:true};
  return {label:row.mainJob||archiveRow?.mainJob||'',all:false};
}

export function matchesDamageAbilityFacets(row, types, effects){
  return (!types.size||types.has(Number(row.attackType)))&&
    (!effects.size||(row.chips??[]).some(chip=>effects.has(chip?.key)));
}

// Shared by the Workshop page and its regression tests.
export const maxChainLinks=20;
// The formula sheet separately caps the combined chain damage bonus at +400%.
const maxChainDamageMultiplier=5;
const chainLinks=value=>clamp(Math.trunc(Number(value)||0),0,maxChainLinks);
const reductionKeys = ['type', 'def', 'element', 'size'];
export const effectiveDefenseDisplayOrder=['type','element','def','size','damage'];
const truncDamage = n => Math.trunc(n + Number.EPSILON * Math.max(1, n) * 8);
const roundPoint = n => Math.sign(n) * Math.round(Math.abs(n) + 1e-10);
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const apply = (damage, multiplier) => truncDamage(damage * Math.max(0, multiplier));
export function effectiveResistance(base, down, pierce) {
  const net = base - down;
  const rate = clamp(pierce, 0, 100);
  return net > 0 && rate > 0 ? roundPoint(net * (1 - rate / 100)) : net;
}
// Status forecast is conditional on the selected attack connecting. This is
// not a battle simulation: periodic damage, instant KO and extra turns are separate.
export function statusLandingChance(rate,combinedFaith,resistance=0){
  if(![rate,combinedFaith,resistance].every(Number.isFinite)||rate<0)return null;
  return clamp(truncDamage((rate-resistance)*combinedFaith/100),0,100);
}
export function forecastAttackStatuses(effects,combinedFaith,resistances){
  return [...(effects??[])].sort((a,b)=>ailmentOrder.indexOf(a.key)-ailmentOrder.indexOf(b.key)).map(effect=>{
    const loadedRes=resistances?.[effect.key];
    const resistance=Number.isFinite(loadedRes)?loadedRes:0;
    const chance=effect.requiresCritical?0:effect.conditional?null:statusLandingChance(effect.rate,combinedFaith,resistance);
    return {...effect,resistance,assumedResistance:!Number.isFinite(loadedRes),chance};
  });
}
export const damageExamples = {
  altema: {base:1026, modifier:236, mode:'physical', brave:97, type:25, def:27, defDown:25},
  wolf: {base:1607, modifier:287, mode:'physical', brave:97, type:-10, typeDown:38, typePen:18, defPen:98, sizePen:3, quest:true, holo:4},
  slime: {base:1607, modifier:287, mode:'physical', brave:97, type:80, typeDown:38, typePen:18, def:4, defPen:98, element:1, size:2, sizePen:3, damageReduction:5, quest:true, holo:4},
};
export function archivedDefenses(row, selection) {
  const value = key => Number(row?.[key] ?? 0);
  return {type:value(selection.type),def:value(selection.def),element:value(selection.element),size:value(selection.size)};
}
const typePens=['slash-pen','pierce-pen','strike-pen','missile-pen','magic-pen'];
const elementKeys=['','efi','eic','ewi','eea','eth','ewa','esh','eda'];
const typeKeys=['asl','api','abl','ash','ama'];
// Left-to-right, then next row, in the in-game Stats Details screenshot.
export const clientAilmentOrder=['cpo','cur','frz','cbl','csl','cmu','cpa','ccf','cpe','cfr','cch','csw','cst','cdm','cda','cbe','cdo','stn'];
const ailmentOrder=[...clientAilmentOrder,'insta'];
const ailmentIcons={cpo:'ailment-poison.webp',cur:'ailment-curse.webp',frz:'ailment-frozen.webp',cbl:'ailment-blinded.webp',csl:'ailment-sleep.webp',cmu:'ailment-mute.webp',cpa:'ailment-paralysis.webp',ccf:'ailment-confusion.webp',cpe:'ailment-petrification.webp',cfr:'ailment-frog.webp',cch:'ailment-charm.webp',csw:'ailment-slow.webp',cst:'ailment-stop.webp',cdm:'ailment-dontmove.webp',cda:'ailment-dontaction.webp',cbe:'ailment-berserk.webp',cdo:'ailment-doom.webp',stn:'ailment-stan.webp'};
const resistanceIcons={...ailmentIcons,def:'materia-set-df.png',mnd:'materia-set-mdf.png',
  uar:'defense-unit-truststone.svg',aar:'defense-area-truststone.svg',pdr:'defense-physical-truststone.svg',mdr:'defense-magic-truststone.svg',asl:'res-slash.webp',api:'res-pierce.webp',abl:'res-blow.webp',ash:'res-shot.webp',ama:'res-magic.webp',
  efi:'fire_32.webp',eic:'ice_32.webp',ewi:'wind_32.webp',eea:'earth_32.webp',eth:'lightning_32.webp',ewa:'water_32.webp',esh:'light_32.webp',eda:'dark_32.webp'};
const loadedCoreLabels={atk:'ATK',mag:'MAG',spd:'AGI','total-accuracy':'Accuracy subtotal',brv:'Bravery',fai:'Faith',dmax:'Dmg Limit'};
const loadedPenLabels={'slash-pen':'Slash Pen','pierce-pen':'Pierce Pen','strike-pen':'Strike Pen','missile-pen':'Missile Pen','magic-pen':'Magic Pen',
  'def-pen':'DEF Pen','spr-pen':'SPR Pen','unit-pen':'Unit Pen','area-pen':'Area Pen',
  'physical-dr-pen':'Phys DR Pen','magic-dr-pen':'Magic DR Pen'};
const loadedIcons={
  atk:'materia-set-atk.png',mag:'materia-set-mgk.png',spd:'materia-set-spd.png','total-accuracy':'materia-set-hit.png',
  ...Object.fromEntries(typePens.map((key,i)=>[key,resistanceIcons[typeKeys[i]]])),
  'def-pen':resistanceIcons.def,'spr-pen':resistanceIcons.mnd,'unit-pen':resistanceIcons.uar,'area-pen':resistanceIcons.aar,
  'physical-dr-pen':resistanceIcons.pdr,'magic-dr-pen':resistanceIcons.mdr
};
// The server sends the exact Formation viewer attack lanes, including the
// selected subjob. A nonzero gear or mastery number alone isn't enough.
export function loadedAttackerGroups(attacker,move,input,attackKit){
  const stats=attacker?.stats??{},eligible=new Set(attacker?.lanes??[]),estimated=new Set(attacker?.estimated??[]);
  const lanes=move&&input?activeDamagePiercing(input):{};
  const primary=workshopPrimaryRole(attacker?.rawBaseStats,attacker?.basicStats);
  const rows=(labels,piercing)=>Object.entries(labels).flatMap(([key,label])=>{
    if(!piercing&&!showWorkshopPrimaryStat(key,primary))return [];
    const applied=piercing&&Boolean(lanes[key]), merged={...stats,...attackKit?.stats};
    const sum=key==='total-accuracy'?workshopAccuracyTotal(merged.dex,merged.luk,merged.hit??0):null;
    const value=key==='total-accuracy'&&sum!==null?Math.round(sum*10)/10:applied?input[lanes[key]]:merged[key];
    if(!Number.isFinite(value)||piercing&&(!eligible.has(key)&&!applied||!value&&!(applied&&move?.selfPiercing?.[key])))return [];
    const increase=attackKit?.bonuses?.[key];
    const note=key==='total-accuracy'?'Luck adds '+Number(workshopLuckAccuracy(merged.luk).toFixed(1))+' points. Before target, facing and move. Not hit chance.':increase?('Includes +'+increase+' from kit effects'+(applied&&move?.selfPiercing?.[key]?' and +'+move.selfPiercing[key]+' from this move':'')):
      applied?piercingApplicationNote(stats[key],value,move?.selfPiercing?.[key]):'';
    return [{key,label,value,icon:loadedIcons[key],estimated:estimated.has(key),unit:piercing?'%':'',...(note?{note}:{})}];
  });
  return [{title:'Core stats',rows:rows(loadedCoreLabels,false)},{title:move?'Piercing for selected move':'Kit piercing',rows:rows(loadedPenLabels,true)}]
    .filter(group=>group.rows.length);
}
// Old saved damage drafts predate the explicit server classification.
export const isLimitBreakMove=move=>move?.isLimitBreak??/^SK_LB_/i.test(move?.id??'');
const piercingStatByResistance={
  ...Object.fromEntries(typeKeys.map((key,i)=>[key,typePens[i]])),
  def:'def-pen',mnd:'spr-pen',uar:'unit-pen',aar:'area-pen',pdr:'physical-dr-pen',mdr:'magic-dr-pen'
};
const piercingInputByLane={type:'typePen',def:'defPen',size:'sizePen',damage:'damageReductionPen'};
function piercingLanes(input){
  const active=selectedResistanceKeys(input);
  return Object.entries(piercingInputByLane).map(([lane,field])=>[field,piercingStatByResistance[active[lane]]]);
}
function activeDamagePiercing(input){
  return Object.fromEntries(piercingLanes(input).filter(([,key])=>key).map(([field,key])=>[key,field]));
}
function startingPiercingInputs(input,stats,bonus={}){
  return Object.fromEntries(piercingLanes(input).map(([field,key])=>
    [field,key?clamp((stats[key]??0)+(bonus?.[key]??0),0,100):0]));
}
function piercingApplicationNote(loaded,value,bonus){
  const base=loaded??0;
  if(bonus&&value===clamp(base+bonus,0,100))return 'Includes +'+bonus+' from this move'+(base+bonus>100?' (capped at 100%)':'');
  if(value!==base||bonus)return 'Edited for this hit';
  return '';
}
const battleModeNames={1:'Quest',4:'Guild War / Arena'};
export function effectiveBattleMode(preference,formationMode,fallback=4){
  const normalize=value=>Number(value)===1?1:[2,3,4].includes(Number(value))?4:null;
  return normalize(preference)??normalize(formationMode)??normalize(fallback)??4;
}
const damageHighImpactLabels={barrier:'Barrier Break',courage:'Remove Courage',reraise:'Remove Reraise',dispel:'Dispel All Buffs',haste:'Remove Haste',protect:'Remove Protect',shell:'Remove Shell'};
export function highImpactMoveChips(move){
  const effects=move?.removals??(move?.bypassBarrier?[{effect:'barrier'}]:[]);
  return Object.entries(damageHighImpactLabels).flatMap(([key,label])=>{
    const matches=effects.filter(rule=>rule.effect===key);
    return matches.length?[{label,key,conditional:matches.every(rule=>rule.conditional)}]:[];
  });
}
const popupChipIcons={
  ...Object.fromEntries(['Slash','Pierce','Strike','Missile','Magic'].map((label,i)=>[label,resistanceIcons[typeKeys[i]]])),
  ...Object.fromEntries(['Fire','Ice','Wind','Earth','Lightning','Water','Light','Dark'].map((label,i)=>[label,resistanceIcons[elementKeys[i+1]]])),
  'Area attack':resistanceIcons.aar,'Unit attack':resistanceIcons.uar
};
function addAttackChips(container,tags,iconsOnly=false){
  const wrap=document.createElement('span');wrap.className='damage-ability-chips';
  for(const item of tags){
    const tag=typeof item==='string'?{label:item}:item;
    if(!tag.label)continue;
    const chip=document.createElement('span');chip.className='roster-relation';
    const icon=iconsOnly?popupChipIcons[tag.label]:null;
    if(icon){
      const image=document.createElement('img');image.src='/art/'+icon;image.alt=tag.label;image.width=20;image.height=20;
      chip.title=tag.label;chip.dataset.iconChip='';chip.append(image);
    }else chip.textContent=tag.label+(tag.conditional?' (conditional)':'');
    if(tag.style)chip.dataset.attackTag=tag.style;
    if(tag.detail)chip.title=tag.detail;
    if(tag.key)chip.dataset.impact='';
    wrap.append(chip);
  }
  container.append(wrap);
}
export function formationStartingInputs(attacker) {
  const {stats,lanes,element,quest}=attacker;
  const magic=lanes.includes('spr-pen')&&!lanes.includes('def-pen');
  const types=typePens.filter(key=>lanes.includes(key));
  const attackType=types.length===1?typePens.indexOf(types[0]):-1;
  const area=lanes.includes('area-pen')&&!lanes.includes('unit-pen');
  const targeting={mode:magic?'magical':'physical',targetType:typeKeys[attackType]??'',targetElement:elementKeys[element]??'',
    targetSize:area?'aar':'uar',targetDef:magic?'mnd':'def'};
  return {...targeting,base:stats[magic?'mag':'atk']??'',
    modifier:100+(stats['atk-elem-'+element]??0)+(attackType<0?0:stats['atk-type-'+(attackType+1)]??0),
    ...(Number.isFinite(stats.brv)?{brave:stats.brv}:{}),quest,
    ...startingPiercingInputs(targeting,stats),damageCap:stats.dmax??0};
}
const speciesKiller={1:'Man Eater',3:'Beast Killer',4:'Demon Killer',7:'Avian Killer',9:'Aquatic Killer',
  10:'Machina / Stone Killer',12:'Reaper Killer',13:'Machina / Stone Killer',201:'Airborne Killer'};
const elementEater=['','Fire Eater','Ice Eater','Wind Eater','Earth Eater','Lightning Eater','Water Eater','Light Eater','Dark Eater'];
export function targetKiller(attacker,move,target){
  const bonuses=attacker?.offense??{};
  const species=new Set((target?.species??[]).map(id=>speciesKiller[id]).filter(Boolean));
  return [...species].reduce((sum,label)=>sum+(bonuses[label]??0),0)+(bonuses[elementEater[target?.element]]??0)
    +(target?.species?.includes(1)&&['physical','magical'].includes(move.mode)?bonuses[move.mode==='magical'?'Man Eater · Magic':'Man Eater · Physical']??0:0);
}
const unitBattleDefault=97, enemyBattleDefault=50;
export function defaultUnitFaith(unit) {
  return workshopPrimaryRole(unit?.rawBaseStats,unit?.basicStats)==='physical'?50:unitBattleDefault;
}
export function battleFaith(attacker, target, row, {roleDefaults=true}={}) {
  const unitTarget=/^(?:unit|formation|preset|recent):/.test(target?.id??'');
  const attackKnown=Number.isFinite(attacker?.stats?.fai),targetKnown=Number.isFinite(row?.fai);
  const fallback=unit=>roleDefaults?defaultUnitFaith(unit):unitBattleDefault;
  const attack=attackKnown?attacker.stats.fai:fallback(attacker);
  const defense=targetKnown?row.fai:unitTarget?fallback(target):enemyBattleDefault;
  return {attack,defense,combined:attack+defense,attackKnown,targetKnown};
}
export function resolveDamageFaith(loaded,attackOverride,targetOverride){
  const attack=Number.isFinite(attackOverride)?clamp(attackOverride,0,100):loaded.attack;
  const defense=Number.isFinite(targetOverride)?clamp(targetOverride,0,100):loaded.defense;
  return {...loaded,attack,defense,combined:attack+defense,
    attackEdited:Number.isFinite(attackOverride),targetEdited:Number.isFinite(targetOverride)};
}
// A respectably conservative overlap rule for the calculator's legacy toggles:
// duplicate standing boosts don't add again; automatic move-local pen remains separate.
export function formationForecastExtraStats(scenario,kitBonuses={}){
  return Object.fromEntries((scenario?.rows??[]).flatMap(({key,delta})=>{
    if(!Number.isFinite(delta))return [];
    const duplicate=kitBonuses[key]??0;
    const applied=duplicate>0?Math.max(0,delta-duplicate):delta;
    return applied?[[key,applied]]:[];
  }));
}
export function formationForecastBuffInputs(attacker,move,target,input,source,scenario,kitBonuses={}){
  const lanes=activeDamagePiercing(input);
  const automatic={...kitBonuses};
  for(const key of Object.keys(lanes))automatic[key]=Math.max(automatic[key]??0,move.selfPiercing?.[key]??0);
  const activeStats=formationForecastExtraStats(scenario,automatic);
  const lifted={...attacker,stats:{...attacker.stats}};
  const changes=[];
  const before=abilityStartingInputs(attacker,move,target);
  for(const key of ['atk','mag','dex','spd','luk','hit','atk-type-'+move.attackType,'atk-elem-'+move.element]){
    const base=lifted.stats[key]??(key.startsWith('atk-')?0:null);
    if(Number.isFinite(base)&&Number.isFinite(activeStats[key]))lifted.stats[key]=base+activeStats[key];
  }
  const after=abilityStartingInputs(lifted,move,target);
  const result={...input};
  for(const key of ['base','modifier']){
    const delta=Number.isFinite(before[key])&&Number.isFinite(after[key])?after[key]-before[key]:0;
    if(!delta||source[key]!==String(before[key])||!Number.isFinite(input[key]))continue;
    result[key]+=delta;changes.push({key,delta});
  }
  for(const [key,lane] of Object.entries(lanes)){
    if(!Number.isFinite(activeStats[key]))continue;
    if(Number(input[lane])!==clamp((before[lane]??0)+Math.max(0,(kitBonuses[key]??0)-(move.selfPiercing?.[key]??0)),0,100))continue;
    const value=clamp(Number(input[lane])+activeStats[key],0,100);
    if(value!==input[lane])changes.push({key,delta:value-input[lane]});
    result[lane]=value;
  }
  if(Number.isFinite(activeStats.dmax)&&Number(input.damageCap)===(before.damageCap??0)+(kitBonuses.dmax??0)){
    result.damageCap+=activeStats.dmax;
    changes.push({key:'dmax',delta:activeStats.dmax});
  }
  return {input:result,activeStats,changes};
}
// Forecasts can share the same math and still expose which inputs are assumptions.
export function damageForecastAssumptions(move,{shares='',attackerApproximate=false,targetApproximate=false,unknownProtection=false,damageState,defenseGaps=[],speciesUnknown=false}={}) {
  const state=damageState??evaluateDamageState(move);
  return [
    ...state.unresolved,
    ...(defenseGaps.length?['Unknown defenses treated as 0: '+defenseGaps.join(', ')+'.'] : []),
    speciesUnknown?'Target species is unknown; species bonuses are excluded.':'',
    ...(state.missing.length?['Set conditional state: '+state.missing.join(', ')+'.']:[]),
    move?.specialHits&&!move.hitRate&&!shares?'Multi-hit damage is split evenly.':'',
    move&&move.element==null?'Attack element is unverified.':'',
    attackerApproximate?'Some attacker loadout values could not be applied.':'',
    targetApproximate?'Some target loadout values could not be applied.':'',
    unknownProtection?'Protect or Shell reduction is not included without a verified rate.':''
  ].filter(Boolean);
}
export function migrateCombinedFaith(total,loaded,oldDefault=loaded.combined) {
  if(!Number.isFinite(total)||total===oldDefault||total===loaded.combined)return {};
  const attack=clamp(total-loaded.defense,0,100),target=clamp(total-attack,0,100);
  return {...(attack===loaded.attack?{}:{attackerFaith:attack}),...(target===loaded.defense?{}:{targetFaith:target})};
}
// The matchup of the two units applies even to neutral, non-elemental actions.
export function unitElementAffinity(attacker,defender){
  if(!Number.isInteger(attacker)||attacker<0||attacker>8||!Number.isInteger(defender)||defender<0||defender>8)return null;
  if(attacker===defender||!attacker||!defender)return 1;
  if(attacker>6&&defender>6)return 1.25;
  if(attacker>6||defender>6)return 1;
  if(attacker%6+1===defender)return 1.25;
  if(defender%6+1===attacker)return .75;
  return 1;
}
export function abilityStartingInputs(attacker,move,target,faithOptions) {
  const {stats}=attacker;
  const type=move.attackType, element=move.element;
  const magic=move.mode==='magical', neutral=move.mode==='skip'&&move.baseStat==='hp';
  const typeKey=typeKeys[type-1]??'',elementKey=elementKeys[element]??'';
  const sizeKey=move.size==='area'?'aar':'uar',defKey=neutral?'':magic?'mnd':'def';
  const targeting={mode:move.mode??'physical',targetType:typeKey,targetElement:elementKey,targetDef:defKey,targetSize:sizeKey};
  const scaled=['dex','spd','luk'],main=stats[move.baseStat??(magic?'mag':'atk')];
  // Each stat contribution is truncated separately, as in the Bartz damage checks.
  const weighted=move.weights&&Number.isFinite(main)&&scaled.every((key,i)=>!move.weights[i]||Number.isFinite(stats[key]))
    ? main+truncDamage(main*(move.baseBonus??0)/100)+scaled.reduce((sum,key,i)=>sum+truncDamage((stats[key]??0)*move.weights[i]/100),0)
    : '';
  const modifier=Number.isFinite(move.modifier)
    ? move.modifier+(stats['atk-type-'+type]??0)+(stats['atk-elem-'+element]??0)+targetKiller(attacker,move,target):'';
  return {...targeting,base:weighted,modifier,quest:attacker.quest,
    brave:stats.brv??unitBattleDefault,faith:battleFaith(attacker,target,target?.tiers?.at(-1),faithOptions).combined,factor:1,
    holo:neutral?0:attacker.holo?.[magic?518:517]??0,
    attackBoost:neutral?0:(attacker.offense?.[magic?'Magic Damage Boost':'Physical Damage Boost']??0)+(!attacker.quest?attacker.holo?.[magic?518:517]??0:0),
    ...startingPiercingInputs(targeting,stats,move.selfPiercing),
    criticalDamageRes:target?.tiers?.at(-1)?.['crit-dmg-res']??target?.stats?.['crit-dmg-res']??0,
    damageCap:(stats.dmax||9999)+(typeKey?(attacker.holo?.[357+type]??0):0),
    typeDown:move.down?.[typeKey+'Down']??move.typeDown??0,defDown:move.down?.[magic?'sprDown':'defDown']??0,
    elementDown:move.down?.[elementKey+'Down']??0,sizeDown:move.down?.[sizeKey+'Down']??0,
    hits:move.hits,shares:'',hitRate:move.hitRate??'',typeChains:Boolean(typeKey),elementChains:Boolean(elementKey)};

}
// Apply temporary kit effects to a copy of the forecast only. The strongest
// competing buff wins per stat. Native before-damage piercing already lives in
// the move inputs, so never add that source twice.
export function attackerKitTogglePlan(rows,isOn,isAutomatic){
  const manual=rows.filter(row=>!isAutomatic(row));
  const active=manual.filter(isOn).length;
  const state=active===0?'false':active===manual.length?'true':'mixed';
  return {manual,active,state,enable:state!=='true'};
}

export function applyAttackerKitEffects(attacker,move,inputs,rows,target){
  const input={...inputs}, buffs={}, boosts={}, rules=[], unavailable=[], applied=[];
  if(!attacker||!move)return {input,stats:attacker?.stats,bonuses:buffs,rules,unavailable,applied};
  for(const row of rows){
    const effect=row.attackSetup;
    if(!effect||effect.autoMove&&effect.autoMove!==move.id&&!effect.turns)continue;
    if(effect.kind==='rule'){
      // The selected move already handles its own on-hit timing and counters.
      if(row.skillId!==move.id)rules.push({...effect.rule,source:row.skillName});
      continue;
    }
    if(effect.kind==='boost'){
      boosts[effect.mode]=Math.max(boosts[effect.mode]??0,effect.value);
      continue;
    }
    const base=attacker.basicStats?.[effect.key];
    if(effect.kind==='percent'&&!Number.isFinite(base)){unavailable.push(row.label);continue;}
    const value=effect.kind==='percent'?Math.floor(base*effect.value/100):effect.value;
    if(effect.autoMove===move.id&&move.selfPiercing?.[effect.key])continue;
    buffs[effect.key]=Math.max(buffs[effect.key]??0,value);
  }
  const stats={...attacker.stats};
  for(const [key,value] of Object.entries(buffs)){
    if(!value)continue;
    if(Number.isFinite(stats[key])||key.endsWith('-pen')||key.startsWith('atk-'))stats[key]=(stats[key]??0)+value;
  }
  const lanes=activeDamagePiercing(input);
  for(const [key,lane] of Object.entries(lanes)){
    const extra=Math.max(0,(buffs[key]??0)-(move.selfPiercing?.[key]??0));
    input[lane]=clamp((Number(input[lane])||0)+extra,0,100);
  }
  const base=abilityStartingInputs(attacker,move,target).base;
  const projected=abilityStartingInputs({...attacker,stats},move,target).base;
  if(Number.isFinite(base)&&Number.isFinite(projected)&&Number.isFinite(input.base))input.base+=projected-base;
  input.modifier=(Number(input.modifier)||0)+(buffs['atk-type-'+move.attackType]??0)+(buffs['atk-elem-'+move.element]??0);
  input.damageCap=(Number(input.damageCap)||0)+(buffs.dmax??0);
  input.attackBoost=(Number(input.attackBoost)||0)+(boosts[input.mode]??0);
  for(const row of rows)if(row.attackSetup&&((row.attackSetup.kind==='rule'&&row.skillId!==move.id)||
    row.attackSetup.kind==='boost'&&row.attackSetup.mode===input.mode||buffs[row.attackSetup.key]||
    row.attackSetup.autoMove===move.id))applied.push(row.label);
  return {input,stats,bonuses:buffs,rules,unavailable,applied};
}
export function damageTempoMatchup(attacker,target,tier,mode,sources={}){
  const pack=(row,stats,fallback,source,key)=>({
    key:key??row?.id??'',name:row?.name||fallback,source,estimated:Boolean(row?.approximateLoadout),
    agi:Number.isFinite(stats?.spd)&&stats.spd>=1&&stats.spd<=999?stats.spd:null,
    basic:Number.isFinite(row?.basicStats?.spd)&&row.basicStats.spd>=1&&row.basicStats.spd<=999?row.basicStats.spd:null
  });
  return {mode:battleModeNames[mode]??'Selected battle mode',units:[
    pack(attacker,attacker?.stats,'Attacker',sources.attacker||'Loaded attacker',sources.attackKey),
    pack(target,tier,'Target',sources.target||'Loaded target',sources.targetKey)
  ]};
}
const draftKey='visions-workshop:damage-calc:v1';
export const currentFormationStorageKey='visions-workshop:last-party:v1';
const partyKey=currentFormationStorageKey;
export function currentFormationSearch(storage){
  try{
    const search=storage?.getItem(partyKey);
    return typeof search==='string'&&search.startsWith('?')&&search.length<=16000
      &&['unit','p2-unit','p3-unit','p4-unit','p5-unit'].some(key=>new URLSearchParams(search).get(key)?.trim())?search:null;
  }catch{return null;}
}
export function followFormationMember(previous,rows){
  if(!previous?.id)return null;
  const matches=rows.filter(row=>row.id===previous.id);
  return matches.find(row=>String(row.slot)===String(previous.slot))??(matches.length===1?matches[0]:null);
}
export function practiceDamageStorage(storage) {
  return storage&&{getItem:key=>key===draftKey?null:storage.getItem(key),setItem:()=>{}};
}
export function readDamageDraft(storage) {
  try { const state=JSON.parse(storage.getItem(draftKey)||'null'); return state?.values&&typeof state.values==='object'?state:null; }
  catch{return null;}
}
export function saveDamageDraft(storage,state) {
  try { storage.setItem(draftKey,JSON.stringify(state));return true; }catch{return false;}
}
// One rule for both directions. The ramp starts with one step at the first
// protected panel and stops growing at the full-strength panel.
export function panelDamageReduction(rule,distance,mode) {
  if(!rule||!Number.isInteger(distance)||distance<0)return null;
  const {direction,start,full,rate,lane,cap=100}=rule;
  const near=direction==='near';
  if(!Number.isInteger(start)||start<0||!Number.isInteger(full)||full<0||
    !Number.isFinite(rate)||rate<0||rate>100||(near?full>start:full<start))return null;
  if(lane!=='both'&&lane!==mode)return 0;
  const progress=near?start-distance:distance-start;
  return clamp(rate*Math.max(0,Math.min(progress,Math.abs(full-start))+1),0,cap);
}
// Accept the game's compact range, an entire effect description, or plain "2 to 5".
export function parseDistanceReduction(text, suppliedRate, fallbackLane='both'){
  const raw=String(text??'').trim().slice(0,800).replace(/[–—−]/g,'-');
  if(!raw)return null;
  const effects=[...raw.matchAll(/(?:(phys(?:ical)?\s*(?:[&/]\s*magic(?:al)?\s*)?|magic(?:al)?)\s+)?(?:dmg|damage) reduction by distance\s*\(([^)]+)\)|distance-based (?:dmg|damage) reduction effect\s*\(([^)]+)\)/gi)];
  if(effects.length>1)return null;
  const match=effects[0],clause=match?.[2]??match?.[3]??raw;
  const prefix=match?.[1]?.toLowerCase()??'';
  const lane=prefix.startsWith('phys')&&!prefix.includes('magic')?'physical':prefix.startsWith('magic')?'magical':prefix?'both':fallbackLane;
  if(!match&&!/^\d+\s*(?:-|to)\s*\d+$/i.test(raw))return null;
  const rateAndCap=clause.match(/(\d+(?:\.\d+)?)\s*%\s*(?:per|for each)\s*(?:panel|square)s?\s*[,;]?\s*(?:max(?:imum)?\.?)(?:\s+of)?\s*(\d+(?:\.\d+)?)\s*%/i);
  if(rateAndCap){
    const [,step,max]=rateAndCap,rate=Number(step),cap=Number(max);
    if(rate<=0||rate>100||cap<=0||cap>100)return null;
    return {start:1,full:Math.ceil(cap/rate),rate,cap,direction:'far',lane};
  }
  const range=clause.match(/^\s*(\d+)\s*(?:-|to)\s*(\d+)(?:\s*(?:panels?|squares?))?\s*$/i)||
    clause.match(/(?:from|within)\s+(\d+)\s+(?:panels?|squares?)[^;]*(?:;|,)\s*(?:max(?:imum)?|full)(?:\s+strength|\s+effect)?\s+at\s+(\d+)\s+(?:panels?|squares?)/i);
  if(!range)return null;
  const start=Number(range[1]),full=Number(range[2]);
  if(start>1000||full>1000)return null;
  const rate=Number.isFinite(suppliedRate)&&suppliedRate>=0&&suppliedRate<=100?suppliedRate:null;
  return {start,full,rate,direction:full<start?'near':'far',lane};
}
// Meow's measured client model; this is a baseline estimate, not a reaction roll.
export function forecastHitChance({dex,luck,accuracy,targetAgi,targetLuck,evasion,bonus=0,facing='front',guaranteed=false,nullified=false,override}){
  if(Number.isFinite(override))return {value:clamp(override,0,100),kind:'entered'};
  if(guaranteed&&!nullified)return {value:100,kind:'guaranteed'};
  if(![dex,luck,accuracy,targetAgi,targetLuck,evasion,bonus].every(Number.isFinite)||
    [dex,luck,targetAgi,targetLuck].some(x=>x<0))return null;
  const direction=({front:0,side:15,back:30})[facing]??0;
  const rate=55*dex**.2-1.1*targetAgi**.9+.5*(luck**.96-targetLuck**.96)+accuracy-evasion+bonus+direction;
  return {value:clamp(Math.trunc(rate),0,100),kind:'estimate'};
}
export function forecastWorkshopHealing(heal,{mag,casterFaith,targetFaith,healingPower=0,maxHp,currentHp}={}){
  if(!heal||heal.unsupported)return {error:heal?.unsupported??'This healing formula is unavailable.'};
  if(!Number.isFinite(healingPower))return {error:'Enter a valid Healing Power adjustment.'};
  const knownMax=Number.isFinite(maxHp)&&maxHp>0;
  if(Number.isFinite(currentHp)&&(!knownMax||currentHp<=0||currentHp>maxHp))
    return {error:'Enter a valid living recipient HP and Max HP.'};
  if(heal.kind==='mag'&&(!Number.isFinite(mag)||mag<0||![casterFaith,targetFaith].every(v=>Number.isFinite(v)&&v>=0&&v<=100)))
    return {error:'Enter caster MAG and both Faith values.'};
  if(heal.kind==='maxhp'&&!knownMax)return {error:'Enter recipient Max HP for this move.'};
  if(!['mag','maxhp'].includes(heal.kind)||!Number.isFinite(heal.value)||heal.value<=0)return {error:'This healing formula is unavailable.'};
  const amounts=healingEstimate({mag,modifier:heal.value,caster:casterFaith,target:targetFaith,
    up:healingPower,down:0,health:maxHp,hpRate:heal.value});
  const potential=heal.kind==='mag'?amounts.mag:Math.floor(amounts.hp+1e-10);
  const capped=knownMax&&Number.isFinite(currentHp);
  const restored=capped?Math.min(potential,maxHp-currentHp):potential;
  return {potential,restored,maxHp,endingHp:capped?currentHp+restored:null,capped};
}
export function forecastCriticalChance({dex,crit,targetLuck,critEvasion}){
  if(![dex,crit,targetLuck,critEvasion].every(Number.isFinite)||dex<0||targetLuck<0)return null;
  const raw=criticalRate({dex,crit,luck:targetLuck,avoid:critEvasion});
  return {raw,value:clamp(raw,0,100)};
}
// Invert the actual baseline rather than subtracting the already-clamped display.
export function accuracyForGoal(input,goal=100){
  const hit=forecastHitChance(input);
  if(!hit||!Number.isFinite(goal))return null;
  const target=clamp(Math.ceil(goal),1,100);
  if(hit.value>=target)return {...hit,extra:0};
  if(hit.kind!=='estimate')return {...hit,extra:null};
  let low=1,high=1;
  const chance=extra=>forecastHitChance({...input,accuracy:input.accuracy+extra})?.value??0;
  while(chance(high)<target&&high<1048576)high*=2;
  if(chance(high)<target)return {...hit,extra:null};
  while(low<high){const mid=Math.floor((low+high)/2);if(chance(mid)>=target)high=mid;else low=mid+1;}
  return {...hit,extra:low};
}
// Critical rate is conditional on a landed hit. For multihits do not equate a per-hit chance with the chance that every hit crits.
export function forecastOutcomeBranches(result,{hit,critical,criticalDamage=null,endingHp,lethal=false,survivalActive=false}={}){
  if(!Number.isFinite(result?.total))return [];
  const chance=Number.isFinite(hit?.value)?clamp(hit.value,0,100):null;
  const crit=Number.isFinite(critical?.value)?clamp(critical.value,0,100):null;
  const rows=[];
  if(chance!==100)rows.push({key:'miss',damage:0,chance:chance==null?null:100-chance});
  if(chance!==0&&crit!==100)rows.push({key:'normal',damage:result.total,chance:chance==null||crit==null?null:chance*(1-crit/100),
    endingHp:lethal&&survivalActive?null:endingHp});
  if(chance!==0&&crit>0)rows.push({key:'critical',damage:Number.isFinite(criticalDamage)?criticalDamage:null,chance:chance==null?null:chance*crit/100,conditionalChance:crit});
  return rows;
}
const kitRows=kit=>Object.values(kit??{}).flatMap(group=>group.flatMap(skill=>skill.rows));
export function projectKitDefenses(rows,mode,distance,removals=[]){
  const stats={}, flags={};
  let barrier=null,wide=0,proximity=0;
  for(const row of rows){
    const r=row.setup;
    if(!r)continue;
    if(r.kind==='stat')for(const stat of r.stats)if(!removals.includes('stat:'+stat))stats[stat]=Math.max(stats[stat]??0,r.value);
    if(r.kind==='flag'){
      flags[r.toggle]=true;
      if(r.field)flags[r.field]=Math.max(flags[r.field]??0,r.value);
    }
    if(r.kind==='barrier'){
      const value=mode==='physical'?r.physical:mode==='magical'?r.magical:0;
      const scope=r.physical>0&&r.magical>0?'all':r.magical?'magical':'physical';
      if(value>0&&(!barrier||value>barrier.value||value===barrier.value&&r.hits>barrier.hits))
        barrier={value,hits:r.hits,scope};
    }
    if(r.kind==='wide'&&r.lane===mode&&!removals.includes('wide:'+mode))wide=Math.max(wide,r.value);
    if(r.kind==='distance'&&r.lane===mode&&!removals.includes('distance:'+mode))proximity=Math.max(proximity,panelDamageReduction({...r,direction:r.full<r.start?'near':'far'},distance,mode)??0);
  }
  return {stats,flags,barrier,wide,proximity};
}
const targetEffectFields={
  targetBarrier:'target-barrier-fields',targetLimitedDR:'target-limited-dr-fields',
  targetProtect:'target-protect-fields',targetShell:'target-shell-fields',targetDispelGuard:'target-dispel-guard-fields'
};
const targetEffectToggles=['targetBarrier','targetLimitedDR','targetCourage','targetReraise','targetHaste','targetProtect','targetShell','targetDispelGuard'];
const targetEffectFlags=()=>Object.fromEntries(targetEffectToggles.map(key=>[key,false]));
// Older snapshots did not distinguish the three barrier-break scopes.
export const moveAttackEffects=(move, additions=[])=>combineDamageAttackRules(move?.removals,move?.seals,move?.crushes,additions);
function savedAttackEffects(raw){
  try{
    const rows=JSON.parse(raw||'[]');
    return Array.isArray(rows)?rows.slice(0,24).map(normalizeCustomDamageAttackEffect).filter(Boolean):[];
  }catch{return [];}
}
function savedGrantTokens(raw){
  try{
    const rows=JSON.parse(raw||'[]');
    return Array.isArray(rows)?rows.filter(x=>typeof x==='string'&&x.length<160).slice(0,30):[];
  }catch{return [];}
}
export function forecastAttackReductions(input,rules){
  const fields={};
  const supported=Object.entries(selectedResistanceKeys(input)).filter(([key,target])=>key!=='damage'&&target);
  for(const row of rules??[]){
    if(row.timing!=='before'||row.conditional||!Number.isFinite(row.amount))continue;
    const match=supported.find(([,target])=>target===row.effect);
    if(!match)continue;
    if(row.operation==='reduce'&&row.amount>0){
      const key=match[0]+'Down';fields[key]=Math.max(fields[key]??0,row.amount);
    }else if(row.operation==='crush'&&row.amount>=0&&row.amount<=100){
      const key=match[0]+'Crush';fields[key]=Math.min(fields[key]??100,row.amount);
    }
  }
  return fields;
}
// Flat reduction and Crush are competing reductions in the same defense
// lane. Keep the strongest, then apply the existing piercing step.
export function damageDefenseBeforePiercing(base,down,retainedRate){
  const flat=base-down;
  if(base<=0||!Number.isFinite(retainedRate)||retainedRate>=100||retainedRate<0)
    return {value:flat,crushApplied:false};
  const crushed=truncDamage(base*retainedRate/100);
  return crushed<flat?{value:crushed,crushApplied:true}:{value:flat,crushApplied:false};
}
// Mixed actions resolve each defense and penetration source independently;
// averaging raw values or penetration first loses asymmetric builds.
export function mixedDamageMitigation(physical, magical) {
  const lanes = [physical, magical].map(lane => {
    const {defense,down=0,crush,defensePen=0,reduction=0,reductionPen=0,
      distance=0,distancePen=0,wide=0,widePen=0}=lane??{};
    if (![defense,down,defensePen,reduction,reductionPen,distance,distancePen,wide,widePen].every(Number.isFinite))
      throw new RangeError('Mixed damage needs known defense and reduction values in both lanes.');
    return {
      defense:effectiveResistance(damageDefenseBeforePiercing(defense,down,crush).value,0,defensePen),
      reduction:effectiveResistance(clamp(reduction,0,90),0,reductionPen),
      distance:effectiveResistance(clamp(distance,0,100),0,distancePen),
      wide:effectiveResistance(clamp(wide,0,100),0,widePen)
    };
  });
  return Object.fromEntries(Object.keys(lanes[0]).map(key=>[key,(lanes[0][key]+lanes[1][key])/2]));
}
export function forecastTargetEffectInput(input,move,attackRules=moveAttackEffects(move)){
  const count=Number(input.hits),hitCount=Number.isFinite(count)?clamp(Math.trunc(count),1,20):1;
  const damageClass=input.mode==='physical'||input.mode==='magical'?input.mode:move?.mode;
  const states={barrier:input.targetBarrier?{reduction:input.barrierRate,hits:input.barrierHits,turns:input.barrierTurns,capacity:input.barrierCapacity,scope:input.barrierScope}:null,
    courage:input.targetCourage,reraise:input.targetReraise,haste:input.targetHaste,protect:input.targetProtect,shell:input.targetShell,dispelGuard:input.targetDispelGuard?input.dispelGuardCharges:0};
  const resolution=resolveDamageTargetEffects(states,attackRules,{damageClass,hitCount:input.mapAttackInstance?1:hitCount});
  const limited=normalizeDamageTargetBarrier(input.targetLimitedDR?{reduction:input.limitedRate,hits:input.limitedHits,scope:input.limitedScope}:null);
  const limitedHits=limited&&(limited.scope==='all'||limited.scope===damageClass)?Math.min(hitCount,limited.hits):0;
  const protect=resolution.beforeHit.protect&&damageClass==='physical'?(input.protectRate||null):0;
  const shell=resolution.beforeHit.shell&&damageClass==='magical'?(input.shellRate||null):0;
  return {resolution,limited,limitedHits,damageClass,protectionRate:protect||shell||0,
    unknownProtection:protect===null||shell===null};
}
export function calculateWorkshopDamage(input) {
  const read = (key, fallback = 0) => Number(input[key] ?? fallback);
  const hitCount = clamp(Math.trunc(read('hits',1)),1,20);
  const shares = input.shares?.trim() ? input.shares.trim().split(/\s*[,;]\s*/).map(token => token ? Number(token) : NaN) : Array(hitCount).fill(100/hitCount);
  if (shares.length !== hitCount || shares.some(v=>!Number.isFinite(v)||v<=0) || Math.abs(shares.reduce((a,b)=>a+b,0)-100)>0.01) {
    throw new RangeError('Enter one positive damage share per hit. The shares must add up to 100%.');
  }
  const criticalIndexes=input.criticalIndexes;
  if(criticalIndexes!==undefined&&(!Array.isArray(criticalIndexes)||!Number.isFinite(input.criticalBonus)||
      criticalIndexes.some(i=>!Number.isInteger(i)||i<0||i>=hitCount)||new Set(criticalIndexes).size!==criticalIndexes.length))
    throw new RangeError('Critical hit positions must be distinct and within this attack.');
  const enteredReductions=forecastAttackReductions(input,input.attackRules);
  const defenseDebuffs=Object.fromEntries(reductionKeys.map(key=>{
    const down=Object.hasOwn(enteredReductions,key+'Down')?Math.max(read(key+'Down'),enteredReductions[key+'Down']):read(key+'Down');
    const crush=enteredReductions[key+'Crush'];
    return [key,{down,crush,...damageDefenseBeforePiercing(read(key),down,crush)}];
  }));
  const resistance=Object.fromEntries(reductionKeys.map(key=>[key,effectiveResistance(defenseDebuffs[key].value,0,read(key+'Pen'))]));
  resistance.damage = effectiveResistance(clamp(read('damageReduction'),0,90),0,read('damageReductionPen'));
  const boosts = {
    wideguard: 1-read('wideguard')/100, distanceGuard:1-read('distanceGuard')/100, holo: input.quest ? 1+read('holo')/100 : 1,
    faith: input.mode==='magical' ? read('faith',unitBattleDefault+enemyBattleDefault)/100 :
      input.mode==='skip' ? 1 : input.mode==='factor' ? read('factor',1) : (50+read('brave',97))/100,
    other:read('other',1)
  };
  const step = {type:0.2*(1-read('typeChainRes')/100),element:0.2*(1-read('elementChainRes')/100)};
  const typeEnabled = input.typeChains === true, elementEnabled = input.elementChains === true;
  const cap = read('damageCap');
  let mixedBarrierState=input.mode==='mixed'?{...input.mixedBarriers}:null;
  let capacityBarrier=input.targetEffects?.resolution.beforeHit.barrier?.capacity?input.targetEffects.resolution.beforeHit.barrier:null;
  const result = shares.map((share,i)=>{
    const typeLinks = typeEnabled ? chainLinks(chainLinks(read('typeLinks')) + i) : 0, elementLinks = elementEnabled ? chainLinks(chainLinks(read('elementLinks')) + i) : 0;
    const hitRate=!input.shares?.trim()&&input.hitRate>0?input.hitRate:share;
    const critical=input.criticalHit===true||criticalIndexes?.includes(i);
    const modifier=criticalIndexes?.includes(i)?Math.max(0,read('modifier')+input.criticalBonus):read('modifier');
    const raw = apply(read('base'),modifier*hitRate/10000);
    let value = raw;
    const stages = [{label:'Raw damage',value}];
    for (const [label,factor] of [
      ['Attack type',1-resistance.type/100],['DEF / SPR',1-resistance.def/100],['Element',1-resistance.element/100],
      ['Unit / Area',1-resistance.size/100],...(boosts.distanceGuard!==1?[['Distance reduction',boosts.distanceGuard]]:[]),['Wider area reduction',boosts.wideguard],['Physical / Magical reduction',1-resistance.damage/100],
      ['Quest Holo Mastery',boosts.holo],['Attack damage boost',1+read('attackBoost')/100],...(input.mode==='mixed'?[['Bravery',(50+read('brave',97))/100],['Faith',read('faith',147)/100]]:[['Brave / Faith',boosts.faith]]),['Other multiplier',boosts.other],
    ]) { value=apply(value,factor); stages.push({label,value}); }
    const effects=input.targetEffects;
    if(mixedBarrierState){
      const shield=resolveMixedDamageBarrierHit(value,mixedBarrierState,!input.mapAttackInstance||i===shares.length-1);
      mixedBarrierState=shield.after;
      if(shield.selected){value=shield.damage;stages.push({label:'Barrier',value});}
    }else if(effects?.resolution.beforeHit.barrier&&!effects.resolution.beforeHit.barrier.capacity){
      value=applyDamageTargetBarrier(value,effects.resolution.beforeHit.barrier,input.mapAttackInstance?0:i,effects.damageClass);
      stages.push({label:'Barrier',value});
    }
    if(effects?.limited){
      value=applyDamageTargetBarrier(value,effects.limited,input.mapAttackInstance?0:i,effects.damageClass);
      stages.push({label:'Hit-limited damage reduction',value});
    }
    if(input.mode==='mixed'&&input.mixedProtection?.length){
      for(const {label,rate} of input.mixedProtection){
        value=apply(value,1-rate/100);
        stages.push({label,value});
      }
    }else if(effects?.protectionRate){
      value=apply(value,1-effects.protectionRate/100);
      stages.push({label:effects.damageClass==='physical'?'Protect':'Shell',value});
    }
    const chain = clamp(1 + typeLinks*step.type + elementLinks*step.element,0,maxChainDamageMultiplier);
    let beforeCap=apply(value,chain);
    // Final modifiers use the already-calculated hit, after chains, and
    // are not netted against Attack Boost or Physical / Magical Reduction.
    for(const [key,label,direction] of [['finalDamageDown','Dmg Down',-1],['finalDamageTakenUp','Dmg Taken Up',1]]){
      const amount=clamp(read(key),0,100);
      if(amount){
        beforeCap=apply(beforeCap,1+direction*amount/100);
        stages.push({label,value:beforeCap});
      }
    }
    // Critical Dmg Res modifies the late damage value only on a critical.
    // It is independent of the attacker's Critical Damage modifier and cap.
    const criticalRes=critical?read('criticalDamageRes'):0;
    if(Number.isFinite(criticalRes)&&criticalRes!==0){
      beforeCap=apply(beforeCap,1-criticalRes/100);
      stages.push({label:'Critical Dmg Res',value:beforeCap});
    }
    let damage=cap>0?Math.min(cap,beforeCap):beforeCap;
    if(capacityBarrier&&(capacityBarrier.scope==='all'||capacityBarrier.scope===effects?.damageClass)){
      const absorbed=Math.min(damage,capacityBarrier.capacity), remaining=capacityBarrier.capacity-absorbed;
      capacityBarrier=remaining>0?{...capacityBarrier,capacity:remaining}:null;
      damage-=absorbed;
      stages.push({label:'Barrier',value:damage});
    }
    return {typeLinks,elementLinks,chain,beforeChain:value,beforeCap,damage,stages};
  });
  return {hits:result,total:result.reduce((sum,hit)=>sum+hit.damage,0),resistance,defenseDebuffs,capacityBarrierAfter:capacityBarrier,...(mixedBarrierState?{mixedBarriersAfter:mixedBarrierState}:{})};
}
// The standing total already includes the base bonus and the assumed cap.
export function forecastCriticalDamage(input,standingBonus){
  const modifier=Number(input.modifier);
  if(!Number.isFinite(standingBonus)||!Number.isFinite(modifier))return null;
  return calculateWorkshopDamage({...input,criticalHit:true,modifier:Math.max(0,modifier+standingBonus)});
}
// Compare the same move and ongoing build with only these three scenario inputs removed.
export function battleAdjustmentComparison(input,total=calculateWorkshopDamage(input).total) {
  if(!(input.typeChains&&input.typeLinks>0||input.elementChains&&input.elementLinks>0||(input.wideguard>0||input.distanceGuard>0)||input.targetEffects?.resolution.applied.length||input.targetEffects?.limitedHits||input.targetEffects?.protectionRate))return null;
  const baseline=calculateWorkshopDamage({...input,typeLinks:0,elementLinks:0,wideguard:0,distanceGuard:0,targetEffects:null}).total;
  return {baseline,total,delta:total-baseline};
}
export function damageDefenseGaps(record,input,overrides={}){
  if(!record)return [];
  return Object.values(selectedResistanceKeys(input)).filter(key=>key&&!Number.isFinite(overrides[key]??record[key]))
    .map(key=>({def:'DEF',mnd:'SPR',pdr:'Physical Dmg Reduction',mdr:'Magic Dmg Reduction',asl:'Slash Res',api:'Pierce Res',abl:'Strike Res',ash:'Missile Res',ama:'Magic Res',uar:'Unit Attack Res',aar:'Area Attack Res',efi:'Fire Res',eic:'Ice Res',ewi:'Wind Res',eea:'Earth Res',eth:'Lightning Res',ewa:'Water Res',esh:'Light Res',eda:'Dark Res'})[key]??key.toUpperCase());
}
export function unmatchedSpeciesBonuses(attacker,target){
  return Boolean(target&&!target.species?.length&&Object.entries(attacker?.offense??{}).some(([key,value])=>value&&/killer|man eater/i.test(key)));
}
export function selectedResistanceKeys(input) {
  return {type:input.targetType,def:input.targetDef,element:input.targetElement,size:input.targetSize,
    damage:input.mode==='magical'?'mdr':'pdr'};
}
// HP presentation is independent of the damage engine. Do not invent health for an unknown target.
export function targetHPProjection(recordedHP,currentOverride,total,maxOverride) {
  const hasRecorded=Number.isInteger(recordedHP)&&recordedHP>0;
  const hasOverride=Number.isInteger(currentOverride)&&currentOverride>=0;
  const hasMaxOverride=Number.isInteger(maxOverride)&&maxOverride>0;
  if((!hasRecorded&&!hasOverride&&!hasMaxOverride)||!Number.isFinite(total)||total<0)return null;
  const start=hasMaxOverride?maxOverride:recordedHP;
  const current=hasOverride?currentOverride:start;
  if(hasMaxOverride&&current>maxOverride)return null;
  const max=Math.max(1,current,start||0);
  const remaining=Math.max(0,current-total);
  return {current,remaining,max,knockout:current>0&&remaining===0,fromRecord:!hasOverride&&!hasMaxOverride};
}
export function damagePreviewStates(result,maxDamage,health,effects){
  const chips=[],resolution=effects?.resolution;
  if(resolution?.removed.some(row=>row.effect==='barrier'&&row.timing==='before')){
    chips.push({key:'barrier-break',label:'Barrier broken'});
  }else{
    const spent=resolution?.consumed.find(row=>row.effect==='barrier');
    if(spent)chips.push({key:'barrier-spent',label:'Barrier spent on hit '+spent.hits});
  }
  if(maxDamage>0&&result.hits.some(hit=>hit.beforeCap>=maxDamage)){
    const clipped=result.hits.reduce((total,hit)=>total+Math.max(0,hit.beforeCap-maxDamage),0);
    const amount=new Intl.NumberFormat('en-US').format(clipped);
    chips.push({key:'limit',label:clipped?'Dmg Limit · '+amount+' clipped':'Dmg Limit reached',
      ...(clipped?{detail:'The per-hit Damage Limit removed '+amount+' damage from this forecast.'}:{})});
  }
  if(health?.knockout){
    const survival=[resolution?.beforeHit.courage?'Courage':'',resolution?.beforeHit.reraise?'Reraise':''].filter(Boolean);
    chips.push(survival.length?{key:'survival',label:survival.join(' / ')+' active'}:{key:'ko',label:'KO range'});
  }
  return chips;
}
const previewStateGlyphs={
  'barrier-break':'M12 2l8 3v6c0 4.5-3.5 8-8 10-4.5-2-8-5.5-8-10V5l8-3z M13 3l-4 8h5l-3 9',
  'barrier-spent':'M12 2l8 3v6c0 4.5-3.5 8-8 10-4.5-2-8-5.5-8-10V5l8-3z M8 12h8',
  limit:'M5 4h14 M12 19V8 M7 13l5-5 5 5',
  survival:'M12 20l-8-7a5 5 0 0 1 8-6a5 5 0 0 1 8 6l-8 7z M12 8v7 M9 11.5h6',
  ko:'M12 2l2.5 6.5L21 7l-3.5 5.5 3.5 5.5-6.5-1.5L12 23l-2.5-6.5L3 18l3.5-5.5L3 7l6.5 1.5L12 2z'
};
function initDamageCalculator(form) {
  const page = form.closest('.damage-calc');
  const effective = page.querySelector('[data-effective-res]');
  const stages = page.querySelector('[data-damage-stages]');
  const hits = page.querySelector('[data-damage-hits]');
  const hitReport = page.querySelector('[data-damage-hit-report]');
  const resultDetails=[...page.querySelectorAll('[data-damage-forecast-breakdown]')];
  const error = page.querySelector('[data-damage-error]');
  const prompt = page.querySelector('[data-damage-prompt]');
  const impact=page.querySelector('[data-damage-impact]');
  const stepButtons=[...page.querySelectorAll('[data-chain-step]')];
  const scenarioReset=page.querySelector('[data-damage-reset-situation]');
  const undo=page.querySelector('[data-damage-undo]');
  let clearedDraft=null;
  const controls = form.elements;
  const resistanceNames=JSON.parse(form.dataset.resistanceNames||'{}');
  const targetStatus = page.querySelector('[data-target-status]');
  const targetControls = page.querySelector('[data-target-controls]');
  const forecastAttacker=page.querySelector('[data-forecast-attacker]');
  const forecastTarget=page.querySelector('[data-forecast-target]');
  const forecastMove=page.querySelector('[data-forecast-move]');
  const statusForecast=page.querySelector('[data-status-forecast]');
  const statusList=statusForecast.querySelector('[data-status-list]');
  const statusContext=statusForecast.querySelector('[data-status-context]');
  const forecastTotal=page.querySelector('[data-forecast-total]');
  const forecastCritTotal=page.querySelector('[data-forecast-crit-total]');
  const forecastCritLabel=page.querySelector('[data-forecast-crit-label]');
  function renderCriticalHit(input,attacker,isManual){
    const bonus=isManual?25:attacker?.criticalDamage?.effective;
    const crit=input?forecastCriticalDamage(input,bonus):null;
    const label=crit?.hits.length>1?'All hits crit':'Critical hit';
    forecastCritLabel.textContent=label;
    forecastCritTotal.textContent=crit?num.format(crit.total):'—';
    forecastCritTotal.setAttribute('aria-label',label+' damage');
    forecastCritTotal.parentElement.title=crit?'Estimate using '+(bonus>=0?'+':'')+num.format(bonus)+' standing Critical Damage; temporary and critical-only effects are not included.':
      input?'Reload the attacker’s formation to read its standing Critical Damage.':'';
    return crit;
  }
  const forecastLink=page.querySelector('[data-damage-result-link]');
  const previewStates=page.querySelector('[data-damage-preview-states]');
  const forecastTags=page.querySelector('[data-forecast-tags]');
  const abilityEffectReport=page.querySelector('[data-damage-ability-effects]');
  const abilityEffectList=abilityEffectReport.querySelector('[data-damage-ability-effect-list]');
  const forecastHealth=page.querySelector('[data-forecast-health]');
  const elementNames=['','Fire','Ice','Wind','Earth','Lightning','Water','Light','Dark'];
  const enemies = new Map();
  const distanceField=page.querySelector('[data-panel-distance]');
  const distancePreview=page.querySelector('[data-distance-preview]');
  const manualContext=page.querySelector('[data-manual-context]');
  const areaPreview=page.querySelector('[data-area-preview]');
  const activeContext=page.querySelector('[data-damage-active-context]');
  const stateBox=page.querySelector('[data-damage-state]');
  const stateFields=stateBox.querySelector('[data-damage-state-fields]');
  const stateSummary=stateBox.querySelector('[data-damage-state-summary]');
  let stateScenario=null,stateValues={};
  const renderDamageState=move=>{
    const rules=damageStateFields(move);
    const key=JSON.stringify([activeAttacker,formation?.id,move?.id,selectedEnemy?.id,controls.targetTier.value,rules]);
    const outcome=()=>{
      const result=evaluateDamageState(move,stateValues);
      const targetCountEffects=evaluateTargetCountEffects(move,stateValues);
      stateSummary.textContent=[
        'Modifier from entered state: '+(result.bonus>=0?'+':'')+result.bonus+' points.',
        result.missing.length?'Unset conditions are excluded.':'',
        ...result.unresolved,
        ...targetCountEffects.map(row=>row.label+': '+(row.value==null?(row.input==='debuffs'?'set the debuff count.':'set the hit-list count.'):
          (row.value>0&&row.dst===7?'+':'')+row.value+(row.dst===8?'% before Faith and resistance':row.turns?' for '+row.turns+' turns':'')+
          (row.curve.rate<0?' (signed rounding estimated)':'')+'.'))
      ].filter(Boolean).join(' ');
      return {...result,targetCountEffects};
    };
    stateBox.hidden=!move?.conditional&&!move?.targetCountEffects?.length;
    if(stateScenario===key)return outcome();
    stateScenario=key;stateValues=practice&&move?.id===drillAbility&&rules.some(rule=>rule.key==='debuffs')?{debuffs:'0'}:{};
    stateFields.replaceChildren(...[...new Map(rules.map(r=>[r.key,r])).values()].map(rule=>{
      const label=document.createElement('label'),caption=document.createElement('span');
      const control=document.createElement(rule.options?'select':'input');
      caption.textContent=rule.label;
      if(rule.options){
        control.add(new Option('Not set',''));
        control.add(new Option('None of these','none'));
        for(const option of rule.options)control.add(new Option((rule.options.every(o=>o.side===option.side)?'':option.side==='caster'?'Caster: ':'Enemy: ')+option.label,option.id));
      }else{
        control.type='number';control.min=String(rule.minimum??0);control.max=String(rule.max);
        control.step=rule.op==='percent'?'any':'1';control.inputMode=rule.op==='percent'?'decimal':'numeric';
        if(Object.hasOwn(stateValues,rule.key))control.value=stateValues[rule.key];
      }
      if(rule.op==='unverified')caption.textContent+=' (not calculated yet)';
      control.addEventListener(rule.options?'change':'input',event=>{
        event.stopPropagation();
        stateValues[rule.key]=control.validity.valid?control.value:'';
        render();
      });
      label.append(caption,control);
      if(rule.help){const help=document.createElement('small');help.textContent=rule.help;label.append(help);}
      return label;
    }));
    return outcome();
  };
  let selectedEnemy;
  let storage=null;
  try{storage=localStorage;}catch{}
  const labPanel=page.querySelector('[data-matchup-lab]');
  const updateMatchup=labPanel?initMatchupLab(page):null;
  const local=storage;
  if(labPanel&&local)storage={
    getItem:key=>key===draftKey?(local.getItem(draftKey+':lab')??local.getItem(draftKey)):local.getItem(key),
    setItem:(key,value)=>local.setItem(key===draftKey?draftKey+':lab':key,value)
  };
  const drillQuery=new URLSearchParams(window.location.search);
  const practice=drillQuery.get('practice')==='1'&&!labPanel;
  const drillUnit=drillQuery.get('unit')??'',drillAbility=drillQuery.get('ability')??'';
  if(practice)storage=practiceDamageStorage(storage);
  const draft=readDamageDraft(storage);
  const modeButtons=[...form.querySelectorAll('[data-damage-battle-mode]')];
  const battleModeStatus=page.querySelector('[data-damage-battle-mode-status]');
  const savedMode=()=>{try{return new URLSearchParams(storage?.getItem(partyKey)??'').get('mode');}catch{return null;}};
  let battlePreference=draft?.battlePreference??null;
  let battleMode=effectiveBattleMode(battlePreference,savedMode(),draft?.formation?.quest?1:4);
  let switchingBattleMode=false;
  const renderBattleMode=(message='')=>{
    for(const b of modeButtons){
      b.setAttribute('aria-pressed',String(Number(b.dataset.damageBattleMode)===battleMode));
      b.disabled=switchingBattleMode;
    }
    battleModeStatus.hidden=!message;
    battleModeStatus.textContent=message;
  };
  const restoredTarget=draft?.unitTarget;
  const unitTargets=new Map(restoredTarget?.id&&(restoredTarget.id.startsWith('unit:')||labPanel&&restoredTarget.id.startsWith('preset:'))?[[restoredTarget.id,restoredTarget]]:[]);
  let formation=draft?.formation??null;
  let attackers=draft?.attackers??(formation?[formation]:[]);
  let moveId=draft?.values?.ability??'';
  let sourced=draft?.sourced??{};
  let edited=Boolean(draft),faithEdited=false;
  let choice=draft?.choice??'';
  let roster=[],activeAttacker=draft?.selection??(formation?String(formation.slot):'');
  let selectionAttempt=0,attackerLoading=false;
  const settings=page.querySelector('#damage-settings');
  const settingsTitle=settings.querySelector('h2');
  const settingsDone=settings.querySelector('[data-damage-settings-close]');
  const settingsBody=settings.querySelector('.damage-settings-body');
  const settingsPanes=[...settings.querySelectorAll('[data-settings-pane]')];
  const settingsNames={'attacker-kit':'Attacker kit effects','defender-kit':'Target kit defenses',attack:'Attacker settings','attack-effects':'Custom attack effects',defense:'Target settings',hits:'Chains, hits, & dmg limit',effects:'Active target effects'};
  let settingsSection='attack',settingsOrigin=null;
  const restoreButton=page.querySelector('[data-damage-restore]');
  const adjustmentStatus=page.querySelector('[data-damage-adjust-status]');
  const adjustmentMessage=message=>{adjustmentStatus.hidden=!message;adjustmentStatus.textContent=message;};
  const openSettings=(section,origin)=>{
    if(!settings.open)settingsOrigin=origin??document.activeElement;
    if(settings.open&&section===settingsSection)return;
    settingsSection=section;
    settingsTitle.textContent=settingsNames[section];
    settingsPanes.forEach(pane=>{pane.hidden=pane.dataset.settingsPane!==section;});
    settings.querySelector('[data-damage-situation-actions]').hidden=!['hits','effects'].includes(section);
    settings.querySelector('[data-damage-situation-status]').textContent='';
    adjustmentMessage('');
    if(!settings.open)settings.showModal();
    settingsBody.scrollTop=0;
    settingsDone.focus({preventScroll:true});
  };
  const showAttackOverrides=origin=>openSettings('attack',origin);
  const showTargetOverrides=origin=>openSettings('defense',origin);
  settingsDone.addEventListener('click',()=>settings.close());
  settings.addEventListener('close',()=>{
    if(!settings.open&&settingsOrigin instanceof HTMLElement&&settingsOrigin.isConnected)settingsOrigin.focus({preventScroll:true});
  });
  let stagedTarget=draft?.values?.target??'';
  const sourceNotice=page.querySelector('[data-damage-formation]');
  const sourceDetails=page.querySelector('[data-formation-stats]');
  const abilityStatus=page.querySelector('[data-damage-ability-status]');
  const certainty=page.querySelector('[data-damage-result-certainty]');
  const loadChoices=page.querySelector('[data-damage-options-load]');
  const followToggle=page.querySelector('[data-damage-follow]');
  let followCurrent=!practice&&!labPanel&&draft?.followCurrent===true;
  if(followToggle){
    followToggle.closest('label').hidden=practice||Boolean(labPanel);
    followToggle.checked=followCurrent;
  }
  let savedParty, loadedFormationScenario=draft?.formationSearch??null, lastBuffContexts='';
  let recentBuilds=loadDamageRecentBuilds(storage),recentEpoch=0;
  const recentSource=id=>damageRecentResolve(recentBuilds,id);
  if(activeAttacker.startsWith('recent:'))formation=recentSource(activeAttacker)?.row??formation;
  const currentArchive=(search,rows,{legacy=false,mode=battleMode,pin=[],record=true,preserveExisting=false}={})=>{
    const archived=damageRecentArchive(recentBuilds,search,rows,{mode,legacy,record,preserveExisting,
      pin:[...pin,activeAttacker,controls.target.value||stagedTarget]});
    if(archived.state!==recentBuilds){
      recentBuilds=archived.state;saveDamageRecentBuilds(storage,recentBuilds);
    }
    return archived.slots;
  };
  const availableRecent=()=>damageRecentList(recentBuilds);
  const onlySelectedRecent=id=>{
    const selected=recentSource(id);
    return selected&&!availableRecent().some(item=>item.id===id)?selected:null;
  };
  const recentCaption=item=>[
    item.label?'With '+item.label:'Slot '+item.row.slot,
    battleModeNames[item.mode]??'',
    !item.search?'Snapshot only':''
  ].filter(Boolean).join(' · ');
  const recentBuffSource=id=>{
    const item=recentSource(id);
    return item?.search?{search:item.search,slot:item.row,roster:item.roster}:null;
  };
  const formationBuffContexts=page.querySelector('[data-damage-formation-buff-contexts]');
  const realStats=page.querySelector('.party-stats-dialog');
  const realStatsBody=realStats.querySelector('[data-party-stats-body]');
  const sharedBuffDialog=page.querySelector('#formation-active-buff-dialog');
  const realStatsTools=page.querySelector('[data-damage-formation-stat-tools]');
  const targetFormationSlot=()=>recentSource(controls.target.value)?.row??attackers.find(row=>'formation:'+row.slot===controls.target.value);
  const attackerFormationSlot=()=>/^\d+$/.test(activeAttacker)?formation:null;
  const attackerBuffSource=()=>{
    if(!formation)return null;
    if(activeAttacker.startsWith('recent:'))return recentBuffSource(activeAttacker);
    if(attackerFormationSlot())return loadedFormationScenario?{search:loadedFormationScenario,slot:formation,roster:attackers}:null;
    const params=activeAttacker.startsWith('unit:')?new URLSearchParams({unit:formation.id,'vision-mastery':'0'}):
      activeAttacker.startsWith('preset:')&&formation.buffQuery?new URLSearchParams(formation.buffQuery):null;
    if(!params||!formation.buffContext)return null;
    params.set('mode',battleMode);params.set('calc-scenario','attacker');
    return {search:'?'+params,slot:formation,roster:[formation]};
  };
  const targetBuffSource=()=>{
    if(controls.target.value.startsWith('recent:'))return recentBuffSource(controls.target.value);
    const slot=targetFormationSlot();
    if(slot&&loadedFormationScenario)return {search:loadedFormationScenario,slot,roster:attackers};
    const raw=unitTargets.get(controls.target.value), context=raw?.buffContext;
    if(!context)return null;
    const params=new URLSearchParams(raw.buffQuery??{unit:context.unit,'vision-mastery':'0'});
    params.set('mode',battleMode);params.set('calc-scenario','defender');
    const row={...raw,id:context.unit,slot:context.slot};
    return {search:'?'+params,slot:row,roster:[row]};
  };
  const refreshFormationBuffContexts=(source=attackerBuffSource()??targetBuffSource())=>{
    const search=source?.search||'';
    const slots=source?.roster??[];
    const signature=JSON.stringify([search,...slots.map(row=>row.buffContext)]);
    if(signature===lastBuffContexts)return;
    lastBuffContexts=signature;
    sharedBuffDialog.dataset.formationBuffSearch=search;
    formationBuffContexts.replaceChildren(...(search?slots.flatMap(({buffContext})=>{
      if(!buffContext)return [];
      const entry=document.createElement('span');
      entry.dataset.formationBuffContext=JSON.stringify(buffContext);
      return [entry];
    }):[]));
    if(search)document.dispatchEvent(new Event('formation-stats-rendered'));
  };
  let statsRequest=0;
  realStatsTools.addEventListener('click',async event=>{
    const side=event.target.closest('[data-damage-formation-inspect]')?.dataset.damageFormationInspect;
    const source=side==='attacker'?attackerBuffSource():side==='defender'?targetBuffSource():null;
    if(!source)return;
    const {search,slot}=source;
    const request=++statsRequest;
    realStatsBody.textContent='Loading Stats Details…';
    realStats.showModal();
    refreshFormationBuffContexts(source);
    try{
      const params=new URLSearchParams(search);
      params.set('view','damage-formation-stats');params.set('inspect',slot.slot);
      const response=await fetch('/party-formation?'+params);
      if(!response.ok)throw Error();
      const {html}=await response.json();
      if(request!==statsRequest||!realStats.open)return;
      realStatsBody.innerHTML=html;
      document.dispatchEvent(new Event('formation-stats-rendered'));
    }catch{
      if(request===statsRequest)realStatsBody.textContent='Could not load Stats Details. Close and retry.';
    }
  });
  page.addEventListener('click',event=>{
    const button=event.target.closest('[data-damage-what-if-buffs]');
    if(!button||sharedBuffDialog.open)return;
    const source=button.dataset.damageWhatIfBuffs==='attacker'?attackerBuffSource():targetBuffSource();
    if(!source?.slot.buffContext)return;
    refreshFormationBuffContexts(source);
    realStats.dispatchEvent(new CustomEvent('formation-what-if-open',{detail:{context:source.slot.buffContext,opener:button}}));
  });
  sharedBuffDialog.addEventListener('close',()=>{if(!realStats.open)refreshFormationBuffContexts();});
  realStats.addEventListener('close',()=>{statsRequest++;refreshFormationBuffContexts();});
  let importAttempt=0;
  const updateImportControls=()=>{loadChoices.hidden=!savedParty?.startsWith('?');};
  const num = new Intl.NumberFormat('en-US');
  const decimals = new Intl.NumberFormat('en-US',{maximumFractionDigits:3,minimumFractionDigits:2});
  const setControls = values => {
    for (const [key,value] of Object.entries(values)) {
      const field=controls.namedItem(key);
      if(!field)continue;
      if(field.type==='checkbox')field.checked=value===true;
      else field.value=key==='typeLinks'||key==='elementLinks'?chainLinks(value):value;
    }
  };
  const valuesOfForm=()=>Object.fromEntries([...form.querySelectorAll('[name]')].map(field=>[field.name,field.type==='checkbox'?field.checked:field.value]));
  let targetKitChoices=draft?.targetKitChoices??{}, attackerKitChoices=draft?.attackerKitChoices??{};
  const persist = () => {
    edited=true;
    if(!choice)choice='manual';
    updateImportControls();
    const values=valuesOfForm();
    if(stagedTarget&&!enemies.size){values.target=stagedTarget;values.targetTier=draft?.values?.targetTier??'';}
    saveDamageDraft(storage,{values,faithDefaults:3,masteryModeRevision:1,battlePreference,followCurrent,formation,attackers,formationSearch:loadedFormationScenario,sourced,choice,selection:activeAttacker,targetStatOverrides,targetKitChoices,attackerKitChoices,unitTarget:unitTargets.get(values.target)});
  };
  const renderFormationInfo=()=>{
    const historical=recentSource(activeAttacker);
    sourceNotice.hidden=!formation||!(historical||activeAttacker.startsWith('unit:')||formation.approximateLoadout);
    sourceDetails.hidden=!formation;
    const groups=[];
    if(attackers.length){
      const group=document.createElement('optgroup');group.label='Current Formation';
      group.append(...attackers.map(row=>new Option('Slot '+row.slot+' · '+row.name,String(row.slot))));
      if(group.children.length)groups.push(group);
    }
    const recent=document.createElement('optgroup');recent.label='Recently Loaded Builds';
    recent.append(...availableRecent().map(item=>new Option(item.row.name+' · '+recentCaption(item),item.id)));
    if(onlySelectedRecent(activeAttacker))groups.push(new Option(formation.name+' · Active build',activeAttacker));
    if(recent.children.length)groups.push(recent);
    const choices=document.createElement('optgroup');choices.label='Playable units · without gear';
    const units=[...roster];
    if(formation&&activeAttacker.startsWith('unit:')&&!roster.some(row=>row.id===formation.id))units.unshift(formation);
    choices.append(...units.map(row=>new Option(row.name,'unit:'+row.id)));
    if(choices.children.length)groups.push(choices);
    controls.attackerSlot.replaceChildren(new Option('Choose an attacker',''),...groups,new Option('Enter attack manually','manual'));
    controls.attackerSlot.value=activeAttacker;
    controls.ability.replaceChildren(new Option('Choose a move',''),...(formation?.moves??[]).map(row=>new Option(row.name,row.id)));
    controls.ability.value=moveId;
    controls.ability.disabled=!formation?.moves?.length;
    if(!formation)return;
    sourceNotice.textContent=[historical?'Attacker uses a recent build: '+recentCaption(historical)+'.':activeAttacker.startsWith('unit:')?'No gear loaded.':'',formation.approximateLoadout?'Some loadout choices could not be applied.':''].filter(Boolean).join(' ');
  };
  const renderLoadedAttacker=(input,attackKit)=>{
    if(!formation)return;
    const list=sourceDetails.querySelector('[data-formation-stat-list]');
    list.replaceChildren(...loadedAttackerGroups(formation,selectedMove(),input,attackKit).map(({title,rows})=>{
      const group=document.createElement('section'),heading=document.createElement('h4'),tiles=document.createElement('dl');
      group.className='damage-loaded-group';heading.textContent=title;tiles.className='damage-stat-tiles';
      for(const row of rows){
        const tile=document.createElement('div'),caption=document.createElement('dt'),box=document.createElement('dd');
        tile.className='damage-stat-tile';tile.dataset.loadedStat=row.key;
        caption.className='damage-stat-tile-name';caption.textContent=row.label;
        box.className='damage-stat-tile-box';
        if(row.icon){
          const art=document.createElement('img');art.src='/art/'+row.icon;art.alt='';art.width=24;art.height=24;box.append(art);
        }
        const value=document.createElement('span');value.className='damage-stat-tile-value';
        value.textContent=(row.estimated?'≈':'')+num.format(row.value)+row.unit;
        if(row.value<0)tile.dataset.negative='';
        box.append(value);tile.append(caption,box);
        if(row.note){
          const note=document.createElement('dd');note.className='damage-stat-tile-note';note.textContent=row.note;tile.append(note);
        }
        tiles.append(tile);
      }
      group.append(heading,tiles);return group;
    }));
  };
  const explainAbility=(damageState,defenseGaps)=>{
    const move=formation?.moves?.find(row=>row.id===moveId);
    restoreButton.hidden=!move&&!selectedEnemy;
    abilityStatus.hidden=!move;
    certainty.hidden=false;
    if(!move){
      certainty.hidden=activeAttacker!=='manual';
      certainty.textContent='Manual estimate. Check that the inputs match the active encounter.';
      return;
    }
    const record=targetEditorRecord();
    const activeFaith=resolveDamageFaith(battleFaith(formation,selectedEnemy,record),controls.attackerFaith.valueAsNumber,controls.targetFaith.valueAsNumber);
    const missingPower=controls.base.value==='';
    abilityStatus.hidden=!missingPower;
    abilityStatus.textContent=missingPower?'Set starting attack power in Attacker settings. This move’s scaling isn’t mapped.':'';
    const assumptions=damageForecastAssumptions(move,{faith:controls.target.value?activeFaith:null,shares:controls.shares?.value,
      attackerApproximate:formation?.approximateLoadout,targetApproximate:selectedEnemy?.approximateLoadout,damageState,defenseGaps});
    certainty.hidden=!assumptions.length;
    certainty.textContent=assumptions.join(' ');

  };
  const renderForecastUnit=(card,unit,fallback)=>{
    card.querySelector('[data-unit-name]').textContent=unit?.name??fallback;
    const portrait=card.querySelector('.damage-unit-art');
    const url=unit?.portrait||(unit?.icon?'/art/'+unit.icon:'');
    portrait.hidden=!url.startsWith('/art/');
    if(!portrait.hidden&&portrait.getAttribute('src')!==url)portrait.src=url;
    card.querySelector('.damage-forecast-portrait>span').hidden=!portrait.hidden;
    const element=elementNames[unit?.element];
    const badge=card.querySelector('[data-unit-element]');
    badge.hidden=!element;
    if(element){
      const path='/art/'+element.toLowerCase()+'_32.webp',icon=badge.querySelector('img');
      if(icon.getAttribute('src')!==path)icon.src=path;
      badge.querySelector('span').textContent=element;
    }
  };
  const renderForecastDetails=()=>{
    const move=formation?.moves?.find(row=>row.id===moveId);
    const attacker=formation?{...formation,portrait:formation.portrait??roster.find(row=>row.id===formation.id)?.portrait}:null;
    renderForecastUnit(forecastAttacker,attacker,activeAttacker==='manual'?'Custom attacker':'Choose attacker');
    renderForecastUnit(forecastTarget,selectedEnemy,controls.target.value==='custom'?'Custom target':'Choose target');
    const omissions=page.querySelector('[data-forecast-omissions]');
    if(omissions){
      const effects=[...new Set([...(formation?.forecastOmissions??[]),...(selectedEnemy?.forecastOmissions??[])])];
      omissions.hidden=!effects.length||battleMode===1;
      omissions.textContent=omissions.hidden?'':'Excluded from the '+battleModeNames[battleMode]+' forecast · '+effects.join(' · ');
    }
    forecastMove.textContent=move?.name??(activeAttacker==='manual'?'Custom attack':'Choose a move');
    const abilityType=controls.targetType.selectedOptions[0]?.textContent;
    const element=controls.targetElement.value?controls.targetElement.selectedOptions[0]?.textContent:'';
    const tags=[element,abilityType&&abilityType!=='None'?abilityType:'',controls.targetSize.value==='aar'?'Area attack':'Unit attack'].filter(Boolean);
    forecastTags.hidden=!move&&activeAttacker!=='manual';
    forecastTags.replaceChildren();
    addAttackChips(forecastTags,tags);
    const effects=[...highImpactMoveChips(move),...Object.entries(move?.selfPiercing??{}).map(([key,value])=>({key,label:(piercingNames[key]??loadedPenLabels[key]??key)+' +'+value+' before damage'}))];
    abilityEffectReport.hidden=!effects.length;
    abilityEffectList.replaceChildren();
    if(effects.length)addAttackChips(abilityEffectList,effects);
  };
  const renderForecastHealth=(total,effects)=>{
    const record=selectedEnemy?.tiers[Number(controls.targetTier.value)];
    const estimate=targetHPProjection(record?.hp,controls.targetHP.valueAsNumber,total,controls.targetMaxHP.valueAsNumber);
    forecastHealth.hidden=!estimate;
    if(!estimate)return null;
    const {current,remaining,max,knockout,fromRecord}=estimate;
    const survival=knockout&&(effects?.courage||effects?.reraise);
    forecastHealth.toggleAttribute('data-forecast-ko',knockout&&!survival);
    forecastHealth.querySelector('[data-forecast-hp-target]').textContent=selectedEnemy?.name??'Custom target';
    forecastHealth.querySelector('[data-forecast-hp]').textContent=num.format(current)+' → '+num.format(remaining)+' HP'+(survival?' · before survival effects':'');
    forecastHealth.querySelector('[data-hp-loss]').style.width=(current/max*100)+'%';
    forecastHealth.querySelector('[data-hp-left]').style.width=(remaining/max*100)+'%';
    const source=fromRecord?
      (/^(?:formation|recent):/.test(controls.target.value)?'Starts at the loaded build’s HP.':controls.target.value.startsWith('unit:')?'Starts at the selected unit’s HP without gear.':'Starts at the selected archive row’s HP.'):
      'Starts at entered HP.';
    forecastHealth.querySelector('[data-forecast-health-source]').textContent=source;
    forecastHealth.querySelector('.damage-hp-caption').title=source;
    return estimate;
  };
  const renderPreviewStates=states=>{
    previewStates.hidden=!states.length;
    previewStates.replaceChildren(...states.map(({key,label,detail})=>{
      const chip=document.createElement('li');chip.dataset.previewState=key;
      if(detail)chip.title=detail;
      const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
      svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');
      const path=document.createElementNS('http://www.w3.org/2000/svg','path');
      path.setAttribute('d',previewStateGlyphs[key]);svg.append(path);
      chip.append(svg,document.createTextNode(label));return chip;
    }));
  };
  const renderImpact=(input,total)=>{
    const comparison=battleAdjustmentComparison(input,total);
    impact.hidden=!comparison;
    if(!comparison)return;
    const {baseline,total:adjusted,delta}=comparison, max=Math.max(1,baseline,total);
    impact.toggleAttribute('data-lower',delta<0);
    impact.querySelector('[data-damage-impact-before]').textContent=num.format(baseline);
    impact.querySelector('[data-damage-impact-after]').textContent=num.format(adjusted);
    impact.querySelector('[data-damage-impact-delta]').textContent=delta===0?'No change':(delta>0?'+':'−')+num.format(Math.abs(delta))+' dmg';
    impact.querySelector('[data-damage-bar-before]').style.width=(baseline/max*100)+'%';
    impact.querySelector('[data-damage-bar-after]').style.width=(total/max*100)+'%';
  };
  const statsDetails=page.querySelector('[data-damage-stats-details]');
  const statsSheet=page.querySelector('[data-damage-stat-sheet]');
  const ailmentNames=JSON.parse(form.dataset.ailmentNames||'{}');
  const piercingNames=JSON.parse(form.dataset.piercingNames||'{}');
  const resistanceGroups=[['Other',['def','mnd','uar','aar','pdr','mdr']],
    ['ATK Type Res',typeKeys],['Elemental Res',elementKeys.slice(1)],['Status Ailment Res',clientAilmentOrder],['Other status resistance',['insta']]];
  const piercingIcons=Object.fromEntries(typePens.map((key,i)=>[key,resistanceIcons[typeKeys[i]]]));
  const targetEditor=page.querySelector('[data-target-stat-editor]');
  const targetTiles=new Map();
  let targetStatOverrides={...(draft?.targetStatOverrides??{})};
  const targetEditorRecord=()=>selectedEnemy?.tiers[Number(controls.targetTier.value)];
  const targetEngineFields={type:'type',def:'def',element:'element',size:'size',damage:'damageReduction'};
  const formatTargetStat=(value,unit)=>Number.isFinite(value)?num.format(value).replace(/^-/,'−')+unit:'—';
  const initTargetEditor=()=>{
    for(const [title,keys] of resistanceGroups){
      const group=document.createElement('section');
      group.className='damage-defense-group';
      const heading=document.createElement('h4');heading.textContent=title;
      const grid=document.createElement('div');grid.className='damage-defense-grid';
      for(const key of keys){
        const label=resistanceNames[key]??ailmentNames[key]??key;
        const suffix=['def','mnd'].includes(key)?'':'%';
        const tile=document.createElement('label');tile.className='damage-defense-tile';
        const title=document.createElement('span');title.className='damage-defense-name';
        const box=document.createElement('span');box.className='damage-defense-box';
        const icon=resistanceIcons[key];
        if(icon){
          const img=document.createElement('img');img.src='/art/'+icon;img.alt='';img.width=26;img.height=26;box.append(img);
        }
        title.append(document.createTextNode(label));
        const value=document.createElement('span');value.className='damage-defense-value';
        const arrow=document.createElement('span');arrow.className='damage-defense-arrow';arrow.setAttribute('aria-hidden','true');
        const input=document.createElement('input');
        input.type='number';input.min=key==='pdr'||key==='mdr'?'0':'-1000';
        input.max=key==='pdr'||key==='mdr'?'100':'1000';input.step='any';input.inputMode='decimal';
        input.placeholder='—';input.setAttribute('aria-label',label);
        input.dataset.targetStat=key;
        value.append(arrow,input);
        const mark=document.createElement('span');mark.className='damage-defense-unit';mark.textContent=suffix;mark.setAttribute('aria-hidden','true');value.append(mark);
        box.append(value);tile.append(box,title);grid.append(tile);targetTiles.set(key,{tile,input,arrow});
      }
      group.append(heading,grid);targetEditor.append(group);
      if(title==='Other status resistance')group.dataset.extraStatus='';
    }
  };
  const targetSelection=()=>selectedResistanceKeys(Object.fromEntries(
    ['targetType','targetDef','targetElement','targetSize','mode'].map(key=>[key,controls[key].value])));
  const syncTargetEditor=()=>{
    const record=targetEditorRecord(),using=targetSelection();
    const layers=Object.fromEntries(Object.entries(using).filter(([,stat])=>stat).map(([layer,stat])=>[stat,targetEngineFields[layer]]));
    for(const [layer,field] of Object.entries(targetEngineFields)){
      const stat=using[layer],value=Object.hasOwn(targetStatOverrides,stat)?targetStatOverrides[stat]:record?.[stat];
      controls[field].value=Number.isFinite(value)?value:0;
    }
    const relevantAilment=key=>Boolean(selectedMove()?.statuses?.some(effect=>effect.key===key));
    const extras=targetEditor.querySelector('[data-extra-status]');
    extras.hidden=!relevantAilment('insta')&&!Number.isFinite(targetStatOverrides.insta??record?.insta);
    for(const [key,{tile,input,arrow}] of targetTiles){
      const value=Object.hasOwn(targetStatOverrides,key)?targetStatOverrides[key]:record?.[key];
      if(document.activeElement!==input)input.value=Number.isFinite(value)?value:'';
      tile.toggleAttribute('data-active',Object.hasOwn(layers,key)||relevantAilment(key));
      tile.toggleAttribute('data-empty',!Number.isFinite(value));
      tile.toggleAttribute('data-positive',value>0);
      tile.toggleAttribute('data-negative',value<0);
      arrow.textContent=value>0?'▲':value<0?'▼':'';
    }
  };
  const migrateTargetOverrides=()=>{
    if(draft?.targetStatOverrides||!draft?.values)return;
    const record=targetEditorRecord(),using=selectedResistanceKeys(draft.values);
    for(const [layer,field] of Object.entries(targetEngineFields)){
      const stat=using[layer],value=Number(draft.values[field]);
      if(stat&&Number.isFinite(value)&&value!==(record?.[stat]??0))targetStatOverrides[stat]=value;
    }
  };
  initTargetEditor();
  const damageStatGroups=(input,result,hit,attackKit)=>{
    const target=selectedEnemy?.tiers[Number(controls.targetTier.value)];
    const isCustom=controls.target.value==='custom';
    const show=Boolean(formation||target||isCustom);
    statsDetails.hidden=!show;
    if(!show){statsSheet.replaceChildren();return;}
    const make=(tag,className,label='')=>{
      const node=document.createElement(tag);node.className=className;node.textContent=label;return node;
    };
    const heading=(label)=>make('h3','damage-stat-title',label);
    const describe=(value,suffix='%')=>Number.isFinite(value)?num.format(value).replace(/^-/,'−')+suffix:'—';
    const active=selectedResistanceKeys(input);
    const activePen=activeDamagePiercing(input);
    const renderGroup=(title,keys,read)=>{
      const group=make('section','damage-stat-group'),list=make('dl','damage-stat-tiles');
      group.append(heading(title),list);
      for(const key of keys){
        const {label,value,suffix,icon,note,applied}=read(key);
        const tile=make('div','damage-stat-tile'),term=make('dt','damage-stat-tile-name',label);
        const box=make('dd','damage-stat-tile-box');
        if(icon){const art=document.createElement('img');art.src='/art/'+icon;art.alt='';art.width=26;art.height=26;box.append(art);}
        box.append(make('span','damage-stat-tile-value',describe(value,suffix)));
        tile.append(term,box);
        if(applied)tile.dataset.active='';
        if(value<0)tile.dataset.negative='';
        if(note)tile.append(make('dd','damage-stat-tile-note',note));
        list.append(tile);
      }
      return group;
    };
    const legend=make('p','source-note','Highlighted tiles apply to this hit. A dash means the value is not listed. Ailment resistance changes the chance to inflict that ailment, not hit damage.');
    const groups=[legend];
    if(hit){
      const section=make('section','damage-hit-stat-report');
      section.dataset.damageAccuracyReport='';
      section.append(heading('Accuracy and Critical Rate'));
      const columns=make('div','damage-hit-stat-columns');
      const column=(title,rows)=>{
        const group=make('section','damage-hit-stat-side'),list=make('dl','');
        group.append(make('h4','',title),list);
        for(const [name,value,unit] of rows){
          const line=make('div','');
          line.append(make('dt','',name),make('dd','',describe(value,unit||'')));list.append(line);
        }
        return group;
      };
      const total=workshopAccuracyTotal(hit.dex,hit.luck,hit.accuracy??0);
      const avoidance=workshopAvoidanceTotal(hit.targetAgi,hit.targetLuck,hit.evasion??0);
      const rounded=value=>value===null?null:Math.round(value*10)/10;
      columns.append(column('Attacker',[['Accuracy subtotal',rounded(total),' pts'],['Luck contribution',rounded(workshopLuckAccuracy(hit.luck)),' pts'],['CRIT',hit.crit]]),
        column('Target',[['Total Avoidance',rounded(avoidance)],['CEVA',hit.critEvasion]]));
      section.append(columns);
      const angle=({front:'Front',side:'Side',back:'Back'})[hit.facing]||'Front';
      const context=[angle+' attack',hit.bonus?'Move Accuracy '+(hit.bonus>0?'+':'')+hit.bonus:'',
        hit.guaranteed?(hit.nullified?'Guaranteed Hit nullified':'Guaranteed Hit'):'',
        hit.chance?.kind==='entered'?'Using the hit chance entered from the game':''].filter(Boolean);
      if(hit.visible&&!hit.chance)context.push('Missing stats can be added in Attacker or Target settings');
      section.append(make('p','source-note',context.join(' · ')));
      groups.push(section);
    }
    if(formation||Object.values(activePen).some(key=>input[key]>0)){
      groups.push(renderGroup('Attacker piercing',Object.keys(piercingNames).filter(key=>key.endsWith('-pen')&&(
        formation?.lanes?.includes(key)&&formation.stats?.[key]||activePen[key]&&input[activePen[key]]>0)),key=>{
        const lane=activePen[key],loaded=formation?.stats?.[key];
        const value=lane&&(Number.isFinite(loaded)||input[lane]!==0||isCustom)?input[lane]:loaded;
        return {label:piercingNames[key],value,icon:piercingIcons[key],applied:Boolean(lane&&result),
          note:lane&&attackKit?.bonuses?.[key]?'Includes +'+attackKit.bonuses[key]+' from kit effects':lane?piercingApplicationNote(loaded,value,selectedMove()?.selfPiercing?.[key]):''};
      }));
    }
    if(target||isCustom){
      groups.push(make('h3','damage-stat-title','Target resistances'));
      for(const [title,keys] of resistanceGroups){
        if(title==='Other status resistance'&&targetEditor.querySelector('[data-extra-status]').hidden)continue;
        groups.push(renderGroup(title,keys,key=>{
        const lane=Object.keys(active).find(name=>active[name]===key),field=lane==='damage'?'damageReduction':lane;
        const suffix=['def','mnd'].includes(key)?'':'%';
        const raw=Object.hasOwn(targetStatOverrides,key)?targetStatOverrides[key]:target?.[key];
        const value=field&&(Number.isFinite(raw)||input[field]!==0||isCustom)?input[field]:raw;
        const effective=result?.resistance?.[lane];
        const note=lane&&result&&Number.isFinite(value)&&effective!==value?'After reductions and piercing: '+describe(effective,suffix):'';
        return {label:resistanceNames[key]??ailmentNames[key]??key,value,suffix,icon:resistanceIcons[key],note,applied:Boolean(lane&&result)};
      }));}
    }
    statsSheet.replaceChildren(...groups);
  };
  const selectedMove=()=>formation?.moves?.find(row=>row.id===moveId);
  const renderStatuses=(input,targetCountEffects)=>{
    const move=selectedMove(), record=targetEditorRecord();
    const rows=forecastAttackStatuses(applyTargetCountStatusRates(move?.statuses,targetCountEffects),input.faith,{...record,...targetStatOverrides});
    statusForecast.hidden=!rows.length;
    statusList.replaceChildren();
    if(!rows.length)return;
    const targetChosen=Boolean(record||input.target==='custom');
    for(const row of rows){
      const card=document.createElement('li'),label=document.createElement('strong'),info=document.createElement('small'),chance=document.createElement('span');
      const icon=ailmentIcons[row.key];
      if(icon){
        const img=document.createElement('img');img.src='/art/'+icon;img.alt='';img.width=24;img.height=24;label.append(img);
      }
      label.append(row.name);
      if(row.requiresCritical)chance.textContent='Requires a critical hit';
      else if(!targetChosen)chance.textContent='Choose a target';
      else if(row.conditional)chance.textContent='Conditional';
      else if(row.chance===null)chance.textContent='Rate unavailable';
      else chance.textContent=(row.variableRate?'Base forecast: ':'')+row.chance+'% chance';
      info.textContent=[row.timing,row.turns?row.turns+(row.turns===1?' turn':' turns'):'',
        Number.isFinite(row.rate)?row.rate+'% base rate':'',
        targetChosen?(row.assumedResistance?'0% Res assumed':formatTargetStat(row.resistance,'%')+' target Res'):''].filter(Boolean).join(' · ');
      card.append(label,chance,info);statusList.append(card);
    }
    statusContext.textContent=targetChosen?
      'On a successful hit · '+input.faith+' combined Faith'+
      '. Status damage and KO effects aren’t added to predicted hit damage.':
      'Select a target to use its resistance and Faith.';
  };
  const grantOffer=page.querySelector('[data-damage-formation-grants]');
  const grantButtons=page.querySelector('[data-damage-formation-grant-buttons]');
  const attackEditor=page.querySelector('[data-damage-attack-editor]');
  const attackEditorValue=attackEditor.querySelector('[data-damage-attack-value]');
  const attackEditorNote=attackEditor.querySelector('[data-damage-attack-editor-note]');
  let attackEditorOperation='remove',attackEditorTarget='courage',attackEditorTiming='after',attackEditorScope='all';
  let renderedGrantStamp='';
  const actionButton=(label,action,selected,source)=>{
    const button=document.createElement('button');button.type='button';button.className='button client-enamel';
    button.textContent=label;
    if(selected!==undefined)button.setAttribute('aria-pressed',String(selected));
    if(source)button.title=source;
    button.addEventListener('click',action);
    return button;
  };
  const grantToken=grant=>[activeAttacker,formation?.id,grant.caster,grant.id].join(':');
  const renderAttackGrants=()=>{
    const available=formationDamageGrantChoices(attackers,formation,/^\d+$/.test(activeAttacker));
    const enabled=savedGrantTokens(controls.activeFormationGrants.value);
    const stamp=JSON.stringify([available,enabled,activeAttacker,formation?.id]);
    if(renderedGrantStamp!==stamp){
      renderedGrantStamp=stamp;
      const oldFocus=document.activeElement?.dataset.grantToken;
      grantOffer.hidden=!available.length;
      grantButtons.replaceChildren(...available.map(grant=>{
        const token=grantToken(grant);
        const button=actionButton(grant.name,()=>{
          const picked=savedGrantTokens(controls.activeFormationGrants.value);
          controls.activeFormationGrants.value=JSON.stringify(picked.includes(token)?picked.filter(key=>key!==token):[...picked,token].slice(-30));
          render();persist();
        },enabled.includes(token),grant.caster+' · '+grant.description);
        button.dataset.grantToken=token;return button;
      }));
      if(oldFocus)[...grantButtons.children].find(node=>node.dataset.grantToken===oldFocus)?.focus({preventScroll:true});
    }
    return available.filter(grant=>enabled.includes(grantToken(grant))).flatMap(grant=>grant.rules);
  };
  const renderCustomAttackEditor=()=>{
    const buttonGroup=(selector,options,chosen,set)=>{
      const host=attackEditor.querySelector(selector);
      const previous=host.contains(document.activeElement)?document.activeElement.dataset.effectOption:null;
      host.replaceChildren(...Object.entries(options).map(([key,label])=>{
        const node=actionButton(label,()=>{set(key);attackEditorNote.textContent='';renderCustomAttackEditor();},key===chosen);
        node.dataset.effectOption=key;return node;
      }));
      if(previous)[...host.children].find(node=>node.dataset.effectOption===chosen)?.focus({preventScroll:true});
    };
    buttonGroup('[data-damage-attack-operation]',{seal:'Seal',remove:'Remove',reduce:'Reduce',crush:'Crush'},attackEditorOperation,op=>{
      attackEditorOperation=op;attackEditorTarget=Object.keys(damageAttackEffectChoices[op])[0];
      attackEditorValue.value=op==='seal'?'3':'';
    });
    buttonGroup('[data-damage-attack-target]',damageAttackEffectChoices[attackEditorOperation],attackEditorTarget,key=>{attackEditorTarget=key;});
    buttonGroup('[data-damage-attack-timing]',{before:'Before damage',after:'On hit · after damage'},attackEditorTiming,key=>{attackEditorTiming=key;});
    const scope=attackEditor.querySelector('[data-damage-attack-scope]');
    scope.hidden=attackEditorOperation!=='remove'||attackEditorTarget!=='barrier';
    if(!scope.hidden)buttonGroup('[data-damage-attack-scope]',{all:'Any barrier',physical:'Physical barrier',magical:'Magic barrier'},attackEditorScope,key=>{attackEditorScope=key;});
    const seal=attackEditorOperation==='seal',reduce=attackEditorOperation==='reduce',crush=attackEditorOperation==='crush';
    attackEditor.querySelector('[data-damage-attack-value-wrap]').hidden=!(seal||reduce||crush);
    attackEditor.querySelector('[data-damage-attack-value-label]').textContent=seal?'Duration in turns':crush?'Percent of defense remaining':'Effective points';
    attackEditorValue.step=seal?'1':'any';
    attackEditorValue.min=crush?'0':'1';
    attackEditorValue.max=seal?'20':crush?'100':'1000';
    const rows=savedAttackEffects(controls.customAttackEffects.value);
    attackEditor.querySelector('[data-damage-custom-attack-rows]').replaceChildren(...rows.map((rule,index)=>{
      const item=document.createElement('li');const label=document.createElement('span');
      label.textContent=damageAttackEffectLabel(rule)+' · '+(rule.timing==='before'?'Before damage':'On hit')+
        (rule.turns?' · '+rule.turns+(rule.turns===1?' turn':' turns'):'');
      const remove=actionButton('Delete',()=>{
        controls.customAttackEffects.value=JSON.stringify(rows.filter((_,i)=>i!==index));
        attackEditorNote.textContent='Effect deleted.';renderCustomAttackEditor();render();persist();
        attackEditor.querySelector('[data-damage-add-attack-effect]').focus({preventScroll:true});
      });
      remove.setAttribute('aria-label','Delete '+damageAttackEffectLabel(rule));item.append(label,remove);return item;
    }));
  };
  attackEditor.querySelector('[data-damage-add-attack-effect]').addEventListener('click',()=>{
    const next=normalizeCustomDamageAttackEffect({operation:attackEditorOperation,effect:attackEditorTarget,
      timing:attackEditorTiming,scope:attackEditorScope,turns:attackEditorValue.valueAsNumber,amount:attackEditorValue.valueAsNumber});
    if(!next){attackEditorNote.textContent='Enter a valid value or duration.';attackEditorValue.focus();return;}
    const rows=savedAttackEffects(controls.customAttackEffects.value);
    if(rows.length>=24){attackEditorNote.textContent='Delete an effect before adding another.';return;}
    controls.customAttackEffects.value=JSON.stringify(combineDamageAttackRules(rows,[next]));
    attackEditorNote.textContent='Effect added.';
    renderCustomAttackEditor();render();persist();
  });
  renderCustomAttackEditor();
  const lastKit={},kitButtons=new Map(), attackerKitButtons=new Map();
  const attackerKitKey=row=>String(activeAttacker)+':'+formation?.id+':'+row.id;
  const activeMoveKit=row=>Boolean(moveId)&&(row.attackSetup?.autoMove===moveId||row.skillId===moveId&&row.attackSetup?.kind==='rule');
  const enabledAttackerKit=row=>activeMoveKit(row)||attackerKitChoices[attackerKitKey(row)]===true;
  const quickKit=page.querySelector('[data-attacker-kit-quick]');
  const kitQuickPlan=()=>attackerKitTogglePlan([...attackerKitButtons.keys()],enabledAttackerKit,activeMoveKit);
  const refreshKitQuick=()=>{
    const {manual,active,state}=kitQuickPlan();
    quickKit.hidden=!manual.length;
    quickKit.querySelector('[data-buffs-quick-label]').textContent=attackerBuffSource()?'Calculator buffs':'Buffs active';
    quickKit.disabled=!manual.length;
    quickKit.setAttribute('aria-pressed',state);
    quickKit.querySelector('[data-kit-quick-status]').textContent=state==='mixed'?'Mixed':state==='true'?'Yes':'No';
    quickKit.title=active+' of '+manual.length+' optional attacker buffs active. The selected move’s automatic effects are unchanged.';
  };
  quickKit.addEventListener('click',()=>{
    const {manual,enable}=kitQuickPlan();
    for(const row of manual){
      const key=attackerKitKey(row);
      if(enable)attackerKitChoices[key]=true;else delete attackerKitChoices[key];
    }
    render();persist();
  });
  const enabledKitDefense=row=>targetKitChoices[row.id]??(!targetFormationSlot()&&battleMode!==1);
  const kitAccuracyModes={hitDex:['attacker','dex'],hitLuck:['attacker','luk'],hitAccuracy:['attacker','hit'],
    hitCrit:['attacker','crt'],hitTargetAgi:['target','spd'],hitTargetLuck:['target','luk'],hitTargetEvasion:['target','avd'],hitTargetCritEvasion:['target','crta']};
  const outcomePanel=page.querySelector('[data-damage-outcomes]');
  const outcomeList=page.querySelector('[data-damage-outcome-list]');
  const outcomeCaveat=page.querySelector('[data-damage-outcome-caveat]');
  const accuracyGoal=page.querySelector('[data-damage-accuracy-goal]');
  function renderOutcomeBranches(result,hit,hp,beforeHit,crit){
    const survivalActive=Boolean(beforeHit?.courage||beforeHit?.reraise);
    const rows=forecastOutcomeBranches(result,{hit:hit?.chance,critical:hit?.critical,criticalDamage:crit?.hits.length===1?crit.total:null,endingHp:hp?.remaining,
      lethal:hp?.knockout,survivalActive});
    outcomePanel.hidden=!rows.length;
    if(!rows.length)return;
    const pct=n=>num.format(Math.round(n*100)/100)+'%';
    outcomeList.replaceChildren(...rows.map(row=>{
      const name=document.createElement('dt'),report=document.createElement('dd'),wrap=document.createElement('div');
      name.textContent={miss:'Miss',normal:'Normal hit',critical:'Critical hit'}[row.key];
      const approx=(row.key==='miss'?hit?.chance?.kind==='estimate':true)?'≈':'';
      const odds=row.chance!=null?approx+pct(row.chance):row.key==='critical'?'≈'+pct(row.conditionalChance)+' if it lands':'Chance unavailable';
      report.textContent=odds+' · '+(row.damage==null?'Damage not verified':num.format(row.damage)+' damage')+
        (row.key==='miss'?' · HP unchanged':Number.isFinite(row.endingHp)?' · '+num.format(row.endingHp)+' HP left':'');
      wrap.append(name,report);return wrap;
    }));
    outcomeCaveat.hidden=!(hp?.knockout&&survivalActive);
    outcomeCaveat.textContent=outcomeCaveat.hidden?'':'A survival effect is active before damage. Final HP after Courage or Reraise is not calculated here.';
    const goal=controls.hitGoal.valueAsNumber;
    const answer=controls.hitGoal.validity.valid&&Number.isInteger(goal)&&goal>=1&&goal<=100?accuracyForGoal(hit,goal):null;
    accuracyGoal.textContent=!Number.isInteger(goal)||goal<1||goal>100?'Enter a whole-number goal from 1% to 100%.':
      !answer?'Enter missing hit chance stats in Attacker or Target settings.':
      answer.kind==='guaranteed'?'Guaranteed Hit already meets this goal.':
      answer.kind==='entered'?'Clear the entered hit chance to solve for Accuracy from stats.':
      answer.extra===0?'Current estimated hit chance already meets the '+goal+'% goal.':
      answer.extra==null?'Could not solve this goal from the current assumptions.':
      'Add '+num.format(answer.extra)+' Accuracy to reach at least '+goal+'% estimated hit chance.';
  }
  const readAccuracy=(target,move,kit,attackKit,activeStats={},targetActiveStats={})=>{
    const fields={};
    for(const [name,[side,key]] of Object.entries(kitAccuracyModes)){
      const control=controls[name], raw=side==='attacker'?formation?.stats?.[key]:target?.[key];
      const loaded=raw??(key==='avd'&&enemies.has(selectedEnemy?.id)&&Number.isFinite(target?.spd)&&Number.isFinite(target?.luk)?0:undefined);
      control.placeholder=Number.isFinite(loaded)?String(loaded):'Not loaded';
      const start=Number.isFinite(control.valueAsNumber)?control.valueAsNumber:loaded;
      const manual=Number.isFinite(control.valueAsNumber);
      const projected=manual?0:(side==='attacker'?activeStats[key]:targetActiveStats[key])??0;
      fields[name]=Number.isFinite(start)?start+(side==='attacker'?(attackKit?.bonuses?.[key]??0):0)+projected:start;
    }
    const visible=Boolean(move||activeAttacker==='manual'&&controls.base.value!=='')&&Boolean(target||controls.target.value==='custom');
    const hit={dex:fields.hitDex,luck:fields.hitLuck,accuracy:fields.hitAccuracy,
      targetAgi:fields.hitTargetAgi,targetLuck:fields.hitTargetLuck,evasion:Number.isFinite(fields.hitTargetEvasion)&&!controls.hitTargetEvasion.value?fields.hitTargetEvasion+(kit.stats.avd??0):fields.hitTargetEvasion,
      crit:fields.hitCrit,critEvasion:fields.hitTargetCritEvasion,
      facing:controls.hitFacing.value,bonus:move?.accuracyBonus??0,guaranteed:move?.guaranteedHit,
      nullified:controls.hitNullifyGuaranteed.checked||kit.flags.nullifyGuaranteed,override:controls.hitPreviewOverride.valueAsNumber};
    const chance=visible?forecastHitChance(hit):null;
    const note=page.querySelector('[data-damage-hit-chance]');
    page.querySelector('[data-damage-forecast-odds]').hidden=!visible;
    const display=chance?(chance.kind==='estimate'?'≈':'')+num.format(chance.value)+'%':'—';
    note.title=chance?.kind==='entered'?'From the in-game hit chance you entered.':chance?.kind==='guaranteed'?'Guaranteed Hit.':
      chance?'Estimated hit chance; reactions are not included.':'Add missing stats in Attacker or Target settings.';
    if(note.textContent!==display)note.textContent=display;
    note.dataset.chanceKind=chance?.kind??'unavailable';
    note.setAttribute('aria-label',chance?display+(chance.kind==='guaranteed'?' · Guaranteed hit':''):'Accuracy unavailable');
    const critical=visible?forecastCriticalChance(hit):null;
    return {...hit,chance,critical,visible};
  };
  const renderKit=(side,unit,kit)=>{
    const button=page.querySelector('[data-damage-kit-button="'+side+'"]');
    button.hidden=!kit;
    if(lastKit[side]===kit)return;
    if(side==='defender')kitButtons.clear();else attackerKitButtons.clear();
    lastKit[side]=kit;
    const container=page.querySelector('[data-damage-kit-report="'+side+'"]');
    container.replaceChildren();
    if(!kit)return;
    const unitName=document.createElement('h3');unitName.textContent=unit.name;container.append(unitName);
    const titles={party:side==='defender'?'Party buffs · defense':'Party buffs',
      self:side==='defender'?'Self buffs · defense':'Self buffs',
      attacks:side==='defender'?'Defenses from attacks':'Effects from attacks'};
    for(const [group,title] of Object.entries(titles)){
      if(!kit[group]?.length)continue;
      const section=document.createElement('section'),heading=document.createElement('h4');
      heading.textContent=title;section.append(heading);
      for(const skill of kit[group]){
        const card=document.createElement('details');card.className='damage-kit-skill';
        const summary=document.createElement('summary'),list=document.createElement('ul');
        summary.textContent=skill.name;
        for(const row of skill.rows){
          const item=document.createElement('li'),scope=document.createElement('small');
          scope.textContent=row.scope;const content=document.createElement('div');
          content.append(document.createTextNode(row.label),scope);item.append(content);
          if(side==='defender'){
            if(row.setup){
              item.className='damage-kit-toggle-row';
              const toggle=document.createElement('button');toggle.type='button';toggle.className='button client-enamel damage-kit-toggle';
              toggle.setAttribute('aria-label',row.label+' from '+skill.name);
              kitButtons.set(row,toggle);toggle.addEventListener('click',()=>{
                targetKitChoices[row.id]=!enabledKitDefense(row);render();persist();
              });
              item.append(toggle);
            }else{
              scope.textContent+=' · Reference only';
            }
          }else{
            item.className='damage-kit-toggle-row';
            const toggle=document.createElement('button');
            toggle.type='button';toggle.className='button client-enamel damage-kit-toggle';
            toggle.setAttribute('aria-label',row.label+' from '+skill.name+' ('+title+')');
            const source={...row,id:row.id??skill.name+'|'+group+'|'+row.label,skillId:skill.id,skillName:skill.name};
            attackerKitButtons.set(source,{toggle,scope});
            toggle.addEventListener('click',()=>{
              if(activeMoveKit(source))return;
              const key=attackerKitKey(source);
              if(attackerKitChoices[key])delete attackerKitChoices[key];else attackerKitChoices[key]=true;
              render();persist();
            });
            item.append(toggle);
          }
          list.append(item);
        }
        card.append(summary,list);section.append(card);
      }
      container.append(section);
    }
    if(container.children.length===1){
      const empty=document.createElement('p');empty.className='source-note';
      empty.textContent=side==='defender'?'No defensive kit effects are listed for this target.':'No kit effects are listed for this unit.';
      container.append(empty);
    }
  };
  const healingInputs=page.querySelector('[data-healing-inputs]');
  const healingNote=page.querySelector('[data-healing-forecast-note]');
  const healLabel=page.querySelector('[data-forecast-label]');
  const resultHeading=page.querySelector('[data-forecast-heading]');
  const healingFields=['healMag','healCasterFaith','healTargetFaith','healPower','healMaxHp','healCurrentHp'];
  let healingRecipient=draft?.values?.healRecipient||'self';
  const renderHeal=(move)=>{
    const heal=move?.heal;
    if(page.hasAttribute('data-healing-mode')!==Boolean(heal)){
      page.toggleAttribute('data-healing-mode',Boolean(heal));
      healingInputs.hidden=!heal;healingNote.hidden=!heal;
      forecastAttacker.querySelector('.damage-forecast-identity small').textContent=heal?'Caster':'Attacker';
      resultHeading.textContent=heal?'Healing forecast':'Damage breakdown';
      resultHeading.closest('section').setAttribute('aria-label',resultHeading.textContent);
      healLabel.textContent=heal?'Predicted healing':'Normal hit';
      forecastTotal.setAttribute('aria-label',heal?'Predicted healing':'Normal hit damage');
      forecastLink.textContent=heal?'View healing forecast':'View damage forecast';
    }
    if(!heal)return false;
    healingInputs.hidden=Boolean(heal.unsupported);
    const from=attackerBuffSource();
    const roster=from?.roster??(attackerFormationSlot()?attackers:[]);
    const allies=heal.target==='ally'?roster.filter(row=>row.slot!==formation?.slot):[];
    const choices=[...(heal.allowSelf===false?[]:[['self','Self · '+formation.name]]),...allies.map(row=>['ally:'+row.slot,row.name+' · Formation slot '+row.slot]),
      ...(heal.target==='ally'?[['custom','Custom ally']]:[])];
    const stamp=JSON.stringify(choices);
    if(controls.healRecipient.dataset.choices!==stamp){
      controls.healRecipient.replaceChildren(...choices.map(([value,label])=>new Option(label,value)));
      controls.healRecipient.dataset.choices=stamp;
    }
    controls.healRecipient.value=choices.some(([key])=>key===healingRecipient)?healingRecipient:choices[0][0];
    const chosen=controls.healRecipient.value;
    const target=chosen==='self'?formation:allies.find(row=>'ally:'+row.slot===chosen);
    controls.healRecipient.disabled=choices.length===1;
    healingInputs.querySelector('[data-healing-target-note]').textContent=heal.target==='self'?'This move only heals the caster.':
      heal.area?'Area heal · forecast is for one recipient.':heal.maxTargets>1?'Up to '+heal.maxTargets+' recipients · forecast is for one recipient.':heal.allowSelf===false?'Choose another Formation member or enter an ally’s stats.':'Choose the caster, another Formation member, or enter an ally’s stats.';
    const magFields=healingInputs.querySelector('[data-heal-mag-fields]');
    magFields.hidden=heal.kind!=='mag';
    const scenario=formationBuffReadForecast(local,from?.search,from?.slot);
    const active=formationForecastExtraStats(scenario);
    const origMag=formation.stats?.mag;
    const baseMag=Number.isFinite(origMag)?Math.max(0,origMag+(active.mag??0)):undefined;
    const defaults={healMag:baseMag,healCasterFaith:formation.stats?.fai??defaultUnitFaith(formation),healTargetFaith:target?.stats?.fai??defaultUnitFaith(target),
      healPower:(formation.offense?.['Healing Power']??0)+(active['healing-power']??0),healMaxHp:target?.stats?.hp};
    const input={};
    for(const id of healingFields){
      const control=controls[id], value=defaults[id];
      control.placeholder=Number.isFinite(value)?String(value):'Not entered';
      input[id]=control.valueAsNumber;
    }
    const selected=id=>Number.isFinite(input[id])?input[id]:defaults[id];
    const invalid=healingFields.find(id=>!(heal.kind!=='mag'&&magFields.contains(controls[id]))&&!controls[id].validity.valid);
    const healing=invalid?{error:'Check '+controls[invalid].labels[0].textContent.trim()+'.'}:forecastWorkshopHealing(heal,{
      mag:selected('healMag'),casterFaith:selected('healCasterFaith'),targetFaith:chosen==='self'&&!Number.isFinite(input.healTargetFaith)?selected('healCasterFaith'):selected('healTargetFaith'),
      healingPower:selected('healPower'),maxHp:selected('healMaxHp'),currentHp:input.healCurrentHp
    });
    error.hidden=true;prompt.hidden=true;
    page.querySelector('[data-damage-result-certainty]').hidden=true;
    forecastTotal.textContent=healing.error?'—':num.format(healing.restored)+' HP';
    forecastLink.hidden=Boolean(healing.error);
    const notes=[healing.error,
      !healing.error?'Archive amount: '+heal.value+'% '+(heal.kind==='mag'?'MAG modifier':'of recipient Max HP')+'.':'',
      healing.capped?'Recipient HP after healing: '+num.format(healing.endingHp)+' / '+num.format(healing.maxHp):!healing.error?'Potential healing · enter current HP to account for overheal.':'',
      healing.capped&&healing.restored<healing.potential?num.format(healing.potential-healing.restored)+' HP overheal.':'',
      heal.riders?'Secondary buffs or cleanses are not included in the HP forecast.':'',
    ].filter(Boolean);
    healingNote.textContent=notes.join(' ');
    forecastMove.textContent=move.name;
    forecastTags.hidden=false;forecastTags.textContent='Healing'+(heal.area?' · Area':'');
    renderForecastUnit(forecastAttacker,formation,'Choose caster');
    updateMatchup?.(null);
    return true;
  };
  controls.healRecipient.addEventListener('change',()=>{
    healingRecipient=controls.healRecipient.value;
    setControls({healCurrentHp:'',healMaxHp:'',healTargetFaith:''});render();persist();
  });
  const tempoPanel=page.querySelector('[data-damage-tempo]');
  const updateTempoPanel=(healing=false)=>{
    if(!tempoPanel)return;
    tempoPanel.hidden=healing;
    if(healing)return;
    const attackerRecent=recentSource(activeAttacker),targetRecent=recentSource(controls.target.value);
    tempoPanel.workshopMatchup=damageTempoMatchup(formation,selectedEnemy,targetEditorRecord(),battleMode,{
      attacker:attackerRecent?recentCaption(attackerRecent):null,target:targetRecent?recentCaption(targetRecent):null,
      attackKey:attackerRecent?activeAttacker:undefined,targetKey:targetRecent?controls.target.value:undefined
    });
    tempoPanel.dispatchEvent(new Event('workshop-tempo-matchup'));
  };
  const render = () => {
    if(renderHeal(selectedMove())){updateTempoPanel(true);return;}
    updateTempoPanel();
    const attackerSource=attackerBuffSource(),targetSource=targetBuffSource();
    for(const button of page.querySelectorAll('[data-damage-what-if-buffs]'))button.disabled=!(button.dataset.damageWhatIfBuffs==='attacker'?attackerSource:targetSource);
    for(const button of realStatsTools.querySelectorAll('[data-damage-formation-inspect]')){
      button.hidden=!(button.dataset.damageFormationInspect==='attacker'?attackerSource:targetSource);
    }
    if(!realStats.open&&!sharedBuffDialog.open)refreshFormationBuffContexts(attackerSource??targetSource);
    realStatsTools.hidden=[...realStatsTools.querySelectorAll('button')].every(button=>button.hidden);
    renderKit('attacker',formation,formation?.kit?.attacker);
    renderKit('defender',selectedEnemy,selectedEnemy?.kit);
    refreshKitQuick();
    syncTargetEditor();
    const input={};
    for (const control of form.querySelectorAll('[name]')) {
      const key=control.name;
      if(control.type==='number')input[key]=control.value===''?Number(control.defaultValue):control.valueAsNumber;
      else if(control.type==='checkbox')input[key]=control.checked;
      else input[key]=control.value;
    }
    const targetRecord=targetEditorRecord();
    const currentMove=selectedMove();
    const attackRows=[...attackerKitButtons.keys()].filter(enabledAttackerKit);
    const attackKit=applyAttackerKitEffects(formation,currentMove,input,attackRows,selectedEnemy);
    Object.assign(input,attackKit.input);
    const scenario=formationBuffReadForecast(local,attackerSource?.search,attackerSource?.slot);
    const targetScenario=formationBuffReadForecast(local,targetSource?.search,targetSource?.slot);
    const scenarioNotes=[];
    let activeStats={};
    if(scenario&&currentMove){
      const forecast=formationForecastBuffInputs(formation,currentMove,selectedEnemy,input,
        {base:controls.base.value,modifier:controls.modifier.value},scenario,attackKit.bonuses);
      Object.assign(input,forecast.input);
      activeStats=forecast.activeStats;
      if(scenario.limited)scenarioNotes.push('Some Formation attacker effects are reference only, move-specific, or have uncertain stacking. See Active Buffs for details.');
    }
    if(typeof renderDamageAttackerEffects==='function')renderDamageAttackerEffects(activeContext,{kitRows:attackRows,scenario,effects:scenario?.effects});
    const damageState=renderDamageState(currentMove);
    input.modifier+=damageState.bonus;
    for(const [row,{toggle,scope}] of attackerKitButtons){
      const on=enabledAttackerKit(row),auto=activeMoveKit(row);
      toggle.textContent=on?'On':'Off';
      toggle.disabled=auto;
      toggle.setAttribute('aria-pressed',String(on));
      scope.textContent=row.scope+(auto?' · Resolved by this move':row.attackSetup?.carryover?' · From an earlier attack':
        row.attackSetup?.autoMove&&!row.attackSetup.turns?' · Applies only on its own move':
        !row.attackSetup?' · Not part of current-hit math':'');
    }
    renderLoadedAttacker(input,attackKit);
    const activeKit=kitRows(selectedEnemy?.kit).filter(row=>row.setup&&enabledKitDefense(row));
    for(const [row,toggle] of kitButtons){
      const active=enabledKitDefense(row);
      toggle.textContent=active?'On':'Off';toggle.setAttribute('aria-pressed',String(active));
    }
    const panelDistance=controls.panelDistance.valueAsNumber;
    const note=page.querySelector('[data-damage-kit-distance]');
    note.hidden=Number.isInteger(panelDistance)||!activeKit.some(row=>row.setup.kind==='distance');
    const kit=projectKitDefenses(activeKit,input.mode,panelDistance,selectedMove()?.kitRemovals);
    const targetActiveStats=formationForecastExtraStats(targetScenario,{...kit.stats,
      'physical-dr':kit.stats.pdr,'magic-dr':kit.stats.mdr});
    input.criticalDamageRes=(targetRecord?.['crit-dmg-res']??0)+(targetActiveStats['crit-dmg-res']??0)-(currentMove?.criticalDamageResDown??0);
    if(targetScenario)scenarioNotes.push('Target Active Buffs: '+targetScenario.abilities.join(' · ')+'.');
    const hit=readAccuracy(targetRecord,selectedMove(),kit,attackKit,activeStats,targetActiveStats);
    const defaults=battleFaith(formation,selectedEnemy,targetRecord);
    const faith=resolveDamageFaith(defaults,controls.attackerFaith.valueAsNumber,controls.targetFaith.valueAsNumber);
    input.faith=faith.combined;
    controls.attackerFaith.placeholder=String(defaults.attack);
    controls.targetFaith.placeholder=String(defaults.defense);
    controls.targetMaxHP.placeholder=targetRecord?.hp>0?String(targetRecord.hp):'—';
    controls.targetHP.placeholder=controls.targetMaxHP.value||controls.targetMaxHP.placeholder;
    page.querySelector('[data-target-settings-source]').textContent=selectedEnemy?
      'Testing against '+selectedEnemy.name+'. Blank fields use the loaded values or the fallback shown. Changes stay in this calculator.':
      'Custom target. Enter the HP, Faith, and defenses you want to test. Blank defenses count as 0.';
    for (const row of form.querySelectorAll('[data-scale-mode]')) row.hidden=row.dataset.scaleMode!==input.mode;
    form.querySelector('[data-damage-faith]').hidden=input.mode!=='magical'&&!selectedMove()?.statuses?.length;
    renderStatuses(input,damageState.targetCountEffects);
    const defenseGaps=damageDefenseGaps(targetRecord,input,targetStatOverrides);
    explainAbility(damageState,defenseGaps);
    const activeRes=selectedResistanceKeys(input);
    for(const legend of form.querySelectorAll('[data-damage-res-label]')){
      const lane=legend.dataset.damageResLabel,key=activeRes[lane];
      const name=resistanceNames[key]??({type:'Attack Type Res',element:'Element Res'})[lane];
      const label=legend.querySelector('span'), icon=legend.querySelector('img');
      if(name&&label.textContent!==name)label.textContent=name;
      const art=resistanceIcons[key];
      icon.hidden=!art;
      if(art&&icon.getAttribute('src')!=='/art/'+art)icon.src='/art/'+art;
      for(const field of legend.parentElement.querySelectorAll('input')){
        const action=field.name.endsWith('Down')?'reduction':'piercing rate';
        field.setAttribute('aria-label',label.textContent+' '+action);
      }
    }
    renderForecastDetails();
    const distanceEnabled=input.distanceEnabled===true;
    const distance=controls.panelDistance.valueAsNumber;
    const distanceText=controls.distanceEffect.value.trim();
    const distanceRule=parseDistanceReduction(distanceText,controls.distanceRate.valueAsNumber,input.distanceLane);
    const distanceReduction=distanceEnabled?panelDamageReduction(distanceRule,distance,input.mode):null;
    distanceField.hidden=!distanceEnabled;
    distancePreview.hidden=!distanceEnabled;
    const widerAreaEnabled=input.widerAreaEnabled===true;
    const isArea=input.targetSize==='aar';
    manualContext.hidden=!widerAreaEnabled;
    areaPreview.hidden=isArea;
    if(!widerAreaEnabled||!isArea)input.wideguard=0;
    input.distanceGuard=Math.max(distanceReduction??0,kit.proximity);
    if(isArea)input.wideguard=Math.max(input.wideguard,kit.wide);
    for(const [key,amount] of Object.entries(kit.flags)){
      if(key==='nullifyGuaranteed')continue;
      input[key]=typeof amount==='boolean'?input[key]||amount:Math.max(input[key]||0,amount);
    }
    if(kit.barrier&&(!input.targetBarrier||kit.barrier.value>=input.barrierRate)){
      input.targetBarrier=true;input.barrierRate=kit.barrier.value;input.barrierHits=kit.barrier.hits;input.barrierScope=kit.barrier.scope;
    }
    for(const [layer,stat] of Object.entries(activeRes)){
      const field=layer==='damage'?'damageReduction':layer;
      const projectionKey=stat==='pdr'?'physical-dr':stat==='mdr'?'magic-dr':stat;
      const shared=Object.hasOwn(targetStatOverrides,stat)?0:targetActiveStats[projectionKey]??0;
      if(kit.stats[stat]||shared)input[field]=(Number(input[field])||0)+(kit.stats[stat]??0)+shared;
    }
    if(distanceEnabled){
      const msg=!distanceRule?'Enter the panel range (for example, 2–5) or paste one distance-reduction effect.':
        distanceRule.rate===null?'Range read. Enter the reduction per panel; the effect text does not list it.':
        !Number.isInteger(distance)?'Enter how many panels apart the attacker and target are.':
        distanceReduction===null?'Check the distance rule and its reduction value.':
        distanceRule.start+'–'+distanceRule.full+' panels · '+distanceRule.rate+'% per step. Applies '+distanceReduction+'% to this hit.';
      distancePreview.textContent=msg;
    }
    for(const [flag,id] of Object.entries(targetEffectFields))page.querySelector('#'+id).hidden=!controls[flag].checked;
    const grantRules=renderAttackGrants();
    const move=selectedMove();
    input.attackRules=moveAttackEffects(move,[...(move||activeAttacker==='manual'?savedAttackEffects(input.customAttackEffects):[]),
      ...(move?grantRules:[]),...attackKit.rules,...targetCountResDownRules(damageState.targetCountEffects)]);
    const effectActive=targetEffectToggles.some(key=>input[key]);
    input.targetEffects=effectActive||input.attackRules.length?forecastTargetEffectInput(input,move,input.attackRules):null;
    const targetEffects=input.targetEffects;
    const targetNotes=[...scenarioNotes];
    if(attackKit.unavailable.length)targetNotes.push('Missing Basic stat: '+attackKit.unavailable.join(' · '));
    const activeKitBonuses=Object.entries(activeRes).filter(([,stat])=>kit.stats[stat]).map(([,stat])=>
      (resistanceNames[stat]??stat)+' +'+kit.stats[stat]);
    if(activeKitBonuses.length)targetNotes.push('Active kit defenses: '+activeKitBonuses.join(' · '));
    if(kit.proximity>0&&kit.proximity>=(distanceReduction??0))targetNotes.push('Kit proximity reduction: '+kit.proximity+'%');

    if(targetEffects){
      const summary=targetEffects.resolution, barrier=summary.applied.find(row=>row.effect==='barrier');
      for(const row of summary.removed)targetNotes.push(row.label+(row.effect==='barrier'?' broken':' removed')+(row.timing==='before'?' before damage':' after damage'));
      if(barrier){
        const left=summary.afterHit.barrier?.hits??0;
        targetNotes.push('Barrier: '+barrier.reduction+'% on '+barrier.hits+(barrier.hits===1?' hit':' hits')+' · '+left+' left');
      }else if(summary.beforeHit.barrier)targetNotes.push('Barrier does not match this damage type');
      if(targetEffects.limited){
        const {limited,limitedHits}=targetEffects;
        targetNotes.push(limitedHits?'Hit-limited DR: '+limited.reduction+'% on '+limitedHits+(limitedHits===1?' hit':' hits')+' · '+(limited.hits-limitedHits)+' left':'Hit-limited DR does not match this damage type');
      }
      for(const block of summary.blocked??[])targetNotes.push('Nullify Remove All Buffs blocked dispel '+(block.timing==='before'?'before damage':'on hit')+' · '+block.left+' left');
      for(const row of summary.retained.filter(row=>row.effect!=='barrier'))targetNotes.push(row.label+' remains');
      if(summary.afterHit.dispelGuard>0&&!summary.blocked.length)targetNotes.push('Nullify Remove All Buffs: '+summary.afterHit.dispelGuard+' left');
      if(targetEffects.unknownProtection)targetNotes.push('Protect or Shell reduction not included without a rate');
      if(summary.beforeHit.courage||summary.beforeHit.reraise)targetNotes.push('Survival and revival HP not included');
    }
    for(const row of targetEffects?.resolution.sealed??[])targetNotes.push(row.label+' sealed'+
      (row.timing==='before'?' before damage':' on hit')+(row.turns?' for '+row.turns+(row.turns===1?' turn':' turns'):''));
    for(const rule of input.attackRules){
      if(!['reduce','crush'].includes(rule.operation))continue;
      const lane=Object.entries(activeRes).find(([key,target])=>key!=='damage'&&target===rule.effect);
      const suffix=rule.conditional?' · conditional, not included':rule.timing==='after'?' on hit · not applied to this attack':!lane?' · wrong defense for this attack':' before damage';
      targetNotes.push(damageAttackEffectLabel(rule)+suffix);
    }
    const notes=[
      input.typeChains&&input.typeLinks>0?`Type chain: ${input.typeLinks}`:'',
      input.elementChains&&input.elementLinks>0?`Element chain: ${input.elementLinks}`:'',
      distanceEnabled?distanceReduction!==null?`Distance: ${distance} panels · ${distanceReduction}% est. reduction`:'Distance rule incomplete':'',
      input.wideguard>0?`Wider area reduction: ${input.wideguard}%`:''
    ].filter(Boolean);
    activeContext.hidden=!notes.length&&!targetNotes.length;
    activeContext.textContent=[...notes,...targetNotes].join(' · ');
    const count=attackRows.filter(row=>!activeMoveKit(row)).length+notes.length+targetEffectToggles.filter(key=>input[key]).length;
    scenarioReset.disabled=count===0;
    for(const button of stepButtons){
      const value=Number(controls[button.dataset.chainKey].value)||0;
      button.disabled=Number(button.dataset.chainStep)<0?value<=0:value>=maxChainLinks;
    }
    const waiting=attackerLoading?'Loading the attacker’s abilities…':!controls.base.value||!controls.modifier.value?
      !activeAttacker?'Choose an attacker or enter one manually to see the forecast.':formation&&!moveId?'Choose an ability to see what changes the hit.':
      activeAttacker==='manual'?'Enter your attack values in Attacker settings.':'This ability needs more data. Try another ability or enter its values in Attacker settings.':
      moveId&&!controls.target.value?'Choose a target to see the result.':
      distanceEnabled&&distanceReduction===null?'Finish the distance rule to calculate this hit.':
      input.targetBarrier&&(!input.barrierRate||!input.barrierHits)?'Enter the barrier’s reduction and remaining hits.':
      input.targetLimitedDR&&(!input.limitedRate||!input.limitedHits)?'Enter the hit-limited reduction and remaining hits.':'';
    prompt.hidden=!waiting;
    prompt.textContent=waiting;
    if(waiting){
      updateMatchup?.(null);
      error.hidden=true;impact.hidden=true;forecastHealth.hidden=true;forecastTotal.textContent='—';renderCriticalHit(null);forecastLink.hidden=true;renderPreviewStates([]);renderOutcomeBranches(null);
      hitReport.hidden=true;resultDetails.forEach(panel=>panel.hidden=true);damageStatGroups(input,null,hit,attackKit);effective.replaceChildren();hits.replaceChildren();stages.replaceChildren();return;
    }
    try {
      for (const field of form.querySelectorAll('input[type=number]')) {
        if(field===attackEditorValue||field===controls.hitGoal||healingInputs.contains(field))continue;
        if (field.closest('[data-scale-mode][hidden],[data-damage-faith][hidden],[data-panel-distance][hidden],[data-manual-context][hidden],[data-target-effect-fields][hidden]')) continue;
        if (!field.validity.valid) throw new RangeError('Check '+field.labels[0].textContent.trim()+'.');
      }
      if(controls.targetMaxHP.valueAsNumber<controls.targetHP.valueAsNumber)
        throw new RangeError('Target current HP cannot exceed its Max HP.');
      const result = calculateWorkshopDamage(input);
      error.hidden=true;
      forecastTotal.textContent=num.format(result.total);forecastLink.hidden=false;
      const crit=renderCriticalHit(input,formation,activeAttacker==='manual');
      damageStatGroups(input,result,hit,attackKit);
      const hp=renderForecastHealth(result.total,input.targetEffects?.resolution.beforeHit);
      renderOutcomeBranches(result,hit,hp,input.targetEffects?.resolution.beforeHit,crit);
      const resultStates=damagePreviewStates(result,input.damageCap,hp,input.targetEffects);
      renderPreviewStates(resultStates);
      if(updateMatchup){
        const keys=['target','targetTier','targetHP','targetMaxHP','typeLinks','elementLinks','distanceEnabled','widerAreaEnabled',
          ...targetEffectToggles];
        const targetValues=[...keys.map(key=>input[key]??null),battleMode,faith.defense,hp?.current??null,hp?.max??null,
          JSON.stringify(targetStatOverrides),JSON.stringify(targetRecord??null).slice(0,1200)];
        if(input.targetBarrier)targetValues.push(input.barrierRate,input.barrierHits,input.barrierScope);
        if(input.targetLimitedDR)targetValues.push(input.limitedRate,input.limitedHits,input.limitedScope);
        if(input.targetProtect)targetValues.push(input.protectRate);
        if(input.targetShell)targetValues.push(input.shellRate);
        if(input.targetDispelGuard)targetValues.push(input.dispelGuardCharges);
        if(input.distanceEnabled)targetValues.push(input.panelDistance,input.distanceEffect,input.distanceRate,input.distanceLane);
        if(input.widerAreaEnabled)targetValues.push(Number(controls.wideguard.value)||0);
        if(!selectedEnemy)targetValues.push(...['def','type','element','size','damageReduction','typeChainRes','elementChainRes'].map(key=>input[key]));
        const assumptions=damageForecastAssumptions(move,{faith,shares:input.shares,attackerApproximate:formation?.approximateLoadout,
          targetApproximate:selectedEnemy?.approximateLoadout,unknownProtection:input.targetEffects?.unknownProtection,damageState,defenseGaps,speciesUnknown:unmatchedSpeciesBonuses(formation,selectedEnemy)});
        updateMatchup(matchupSnapshot(input,result,{attacker:formation?.name??'Custom attacker',
          move:move?.name??'Custom attack',target:selectedEnemy?.name??'Custom target',mode:battleModeNames[battleMode]??'Guild War / Arena',
          assumptions,approximate:Boolean(assumptions.length||!formation||!selectedEnemy)},targetValues,hp,resultStates));
      }
      renderImpact(input,result.total);
      const record=selectedEnemy?.tiers[Number(controls.targetTier.value)];
      const statKeys=selectedResistanceKeys(input);
      const fmt=(value,unit)=>num.format(value).replace(/^-/,'−')+unit;
      effective.replaceChildren(...effectiveDefenseDisplayOrder.flatMap(key=>{
        const value=result.resistance[key];
        const stat=statKeys[key];
        if(!stat&&!(input[key]||input[key+'Down']||input[key+'Pen']))return [];
        const wrapper=document.createElement('div'),label=document.createElement('dt'),val=document.createElement('dd');
        const unit=key==='def'?'':'%';
        label.textContent=resistanceNames[stat]??({type:'Attack Type Res',def:'DEF / SPR',element:'Element Res',size:'Unit / Area Res',damage:'Damage Reduction'})[key];
        if(resistanceIcons[stat]){
          const icon=document.createElement('img');
          icon.alt='';icon.width=26;icon.height=26;icon.src='/art/'+resistanceIcons[stat];
          label.prepend(icon);
        }
        val.textContent=fmt(value,unit);
        if(value<0)val.dataset.negative='';
        else if(value>0)val.dataset.positive='';
        wrapper.append(label,val);
        const rawKey=key==='damage'?'damageReduction':key;
        const rawValue=input[rawKey]??0,pen=input[rawKey+'Pen']??0;
        const debuff=result.defenseDebuffs[key],down=debuff?.down??0,crush=debuff?.crush;
        const debuffLabel=debuff?.crushApplied?'Crush: '+fmt(crush,'%')+' remains':down?fmt(down,' pts')+' down':'';
        const ignoredCrush=Number.isFinite(crush)&&!debuff?.crushApplied?'Crush not applied':'';
        const note=record&&stat&&!Number.isFinite(record[stat])&&!rawValue?'Not listed; 0 used':
          record&&Number.isFinite(record[stat])&&rawValue!==record[stat]?'Edited target value':'';
        if(note.startsWith('Not listed')&&value===0)val.textContent='—';
        if(down||Number.isFinite(crush)||pen||rawValue!==value||note){
          const info=document.createElement('dd');info.className='damage-res-source';
          const parts=[fmt(rawValue,unit)+' base',debuffLabel,ignoredCrush,pen?fmt(pen,'%')+' pierce'+((debuff?.value??rawValue)<=0?' (inactive)':''):''].filter(Boolean);
          info.textContent=parts.join(' · ')+(note?' · '+note:'');wrapper.append(info);
        }
        return [wrapper];
      }));
      const row=(target,items)=>{const tr=document.createElement('tr');items.forEach((item,i)=>{
        const cell=document.createElement(i===0?'th':'td');
        if(i===0)cell.scope='row';cell.textContent=item;tr.append(cell);
      });target.append(tr);};
      hitReport.hidden=result.hits.length<=1;hits.replaceChildren();
      result.hits.forEach((hit,i)=>row(hits,[i+1,hit.typeLinks,hit.elementLinks,decimals.format(hit.chain)+'×',num.format(hit.beforeChain),num.format(hit.damage)]));
      stages.replaceChildren();
      result.hits[0].stages.forEach((stage,i)=>row(stages,[stage.label,num.format(result.hits.reduce((sum,hit)=>sum+hit.stages[i].value,0))]));
      effective.closest('[data-damage-forecast-breakdown]').hidden=!effective.childElementCount;
      stages.closest('[data-damage-forecast-breakdown]').hidden=!stages.childElementCount;
    } catch (problem) {
      updateMatchup?.(null);
      error.textContent=problem.message; error.hidden=false;impact.hidden=true;forecastHealth.hidden=true; forecastTotal.textContent='—';renderCriticalHit(null);forecastLink.hidden=true; renderPreviewStates([]);renderOutcomeBranches(null); hitReport.hidden=true;resultDetails.forEach(panel=>panel.hidden=true);damageStatGroups(input,null,hit,attackKit);effective.replaceChildren();hits.replaceChildren();stages.replaceChildren();
    }
  };
  const clearInputs = () => {
    stagedTarget='';targetStatOverrides={};
    controls.target.value='';
    selectTarget(false);
    for (const control of form.querySelectorAll('input, select[name="mode"]')) {
      if (control.type==='checkbox') control.checked=false;
      else if(control.tagName==='SELECT')control.value='physical';
      else control.value=control.defaultValue;
    }
    setControls({distanceEnabled:false,widerAreaEnabled:false,distanceEffect:'',distanceLane:'both',targetType:'asl',targetDef:'def',targetElement:'',targetSize:'uar'});
    form.querySelector('[data-damage-chain-options]').open=false;
    if(enemies.size)showTargets();
  };
  const applyTarget = (all = false, field = '', keepContext = false) => {
    if(!selectedEnemy)return;
    const {targetTier}=controls;
    const selection=targetSelection();
    const row=selectedEnemy.tiers[Number(targetTier.value)]??{};
    const fields = archivedDefenses(row,selection);
    for (const [name,value] of Object.entries(fields)) if(!field||field===name)controls[name].value=value;
    if(all){
      setControls({damageReduction:row[selection.damage]??0,...(keepContext?{}:{wideguard:0,typeChainRes:row.tcr??0,elementChainRes:row.ecr??0})});
    }
    render();
  };
  const updateTargetModifier=target=>{
    const move=selectedMove();
    if(!move||controls.modifier.value!==sourced.modifier)return;
    setControls({modifier:abilityStartingInputs(formation,move,target).modifier});
    sourced.modifier=controls.modifier.value;
  };
  const defenderRow=(slot,id,buildName)=>({id,name:buildName?buildName+' · '+slot.name:slot.name,portrait:slot.portrait,element:slot.element,species:slot.species?.length?slot.species:damageUnitSpeciesById[slot.id]??null,approximateLoadout:Boolean(slot.approximateLoadout),rawBaseStats:slot.rawBaseStats,basicStats:slot.basicStats,buffQuery:slot.buffQuery,buffContext:slot.buffContext,kit:slot.kit?.defender,forecastOmissions:slot.forecastOmissions,tiers:[{...slot.stats,
    pdr:slot.stats['physical-dr'],mdr:slot.stats['magic-dr'],
    tcr:slot.offense?.['Type Chain Resistance']??slot.offense?.['Type Chain Res'],
    ecr:slot.offense?.['Elemental Chain Resistance']??slot.offense?.['Elemental Chain Res']}]});
  const formationTarget=id=>{
    const slot=recentSource(id)?.row??attackers.find(row=>'formation:'+row.slot===id);
    return slot?defenderRow(slot,id):null;
  };
  const targetRows=page.querySelector('[data-target-rows]');
  const targetProfileNotice=page.querySelector('[data-target-profile-notice]');
  const targetProfileLabel=(tier,i)=>{
    const profile=[Number.isFinite(tier.hp)?num.format(tier.hp)+' HP':'',
      Number.isFinite(tier.def)?num.format(tier.def)+' DEF':'',
      Number.isFinite(tier.mnd)?num.format(tier.mnd)+' SPR':''].filter(Boolean);
    return 'Profile '+(i+1)+(profile.length?' · '+profile.join(' · '):'');
  };
  const renderTargetRows=()=>{
    targetRows.replaceChildren();
    if(!selectedEnemy||selectedEnemy.tiers.length<2)return;
    for(const [i,tier] of selectedEnemy.tiers.entries()){
      const label=targetProfileLabel(tier,i);
      targetRows.append(pickerButton(label,String(i)===controls.targetTier.value,()=>{
        controls.targetTier.value=String(i);controls.targetTier.dispatchEvent(new Event('change'));
        targetRows.children[i]?.focus();
      }));
    }
  };
  const selectTarget = (apply = true, savedTier = null) => {
    selectedEnemy = enemies.get(controls.target.value)??formationTarget(controls.target.value)??unitTargets.get(controls.target.value);
    if(apply)updateTargetModifier(selectedEnemy);
    targetControls.hidden=!selectedEnemy;
    if(!selectedEnemy){renderTargetRows();return;}
    controls.targetTier.replaceChildren(...selectedEnemy.tiers.map((tier,i)=>new Option(targetProfileLabel(tier,i),String(i))));
    controls.targetTier.selectedIndex=savedTier!==null&&selectedEnemy.tiers[Number(savedTier)]?Number(savedTier):selectedEnemy.tiers.length-1;
    renderTargetRows();
    if(apply)controls.targetDef.value=controls.mode.value==='magical'?'mnd':'def';
    if(apply)applyTarget(true);
  };
  const showTargets = (current=controls.target.value||stagedTarget) => {
    const options=document.createDocumentFragment();
    options.append(new Option('Choose a target',''),new Option('Custom target','custom'));
    for(const row of attackers)options.append(new Option(row.name,'formation:'+row.slot));
    for(const item of availableRecent())options.append(new Option(item.row.name+' · '+recentCaption(item),item.id));
    const pinned=onlySelectedRecent(current);
    if(pinned)options.append(new Option(pinned.row.name+' · Active build',pinned.id));
    for(const enemy of enemies.values())options.append(new Option(enemy.name,enemy.id));
    for(const [id,unit] of unitTargets)options.append(new Option(unit.name,id));
    controls.target.replaceChildren(options);
    controls.target.value=current;
    const isSavedTarget=selectedEnemy?.id?.startsWith('preset:');
    const history=recentSource(current);
    targetStatus.hidden=!history&&!isSavedTarget&&!selectedEnemy?.id?.startsWith('unit:');
    targetStatus.textContent=history?'Target uses a recent build: '+recentCaption(history)+'.':isSavedTarget?'Saved defender loaded with its build, without Formation bonuses.':targetStatus.hidden?'':'Target stats loaded without gear.';
  };
  const picker=page.querySelector('#damage-picker');
  const pickerSearch=picker.querySelector('[data-damage-picker-search]');
  const pickerList=picker.querySelector('[data-damage-picker-list]');
  const pickerFormationGroup=picker.querySelector('[data-damage-picker-formation-group]');
  const pickerFormationList=picker.querySelector('[data-damage-picker-formation-list]');
  const pickerRecentGroup=picker.querySelector('[data-damage-picker-recent-group]');
  const pickerRecentList=picker.querySelector('[data-damage-picker-recent-list]');
  const clearRecentButton=picker.querySelector('[data-damage-clear-recent]');
  const recentStatus=picker.querySelector('[data-damage-recent-status]');
  const pickerBuildGroup=picker.querySelector('[data-damage-picker-saved-group]');
  const pickerBuildList=picker.querySelector('[data-damage-picker-saved-list]');
  const pickerLimitGroup=picker.querySelector('[data-damage-picker-limit-group]');
  const pickerLimitList=picker.querySelector('[data-damage-picker-limit-list]');
  const pickerAttackGroup=picker.querySelector('[data-damage-picker-attack-group]');
  const pickerAttackList=picker.querySelector('[data-damage-picker-attack-list]');
  const pickerNormalHeading=picker.querySelector('[data-damage-picker-normal-heading]');
  const pickerFilters=picker.querySelector('[data-damage-picker-filters]');
  const pickerFilterPanel=picker.querySelector('.damage-picker-filter-panel');
  const pickerFilterCount=picker.querySelector('[data-damage-picker-filter-count]');
  const compactPicker=window.matchMedia('(max-width: 600px)');
  const pickerElements=picker.querySelector('[data-damage-picker-elements]');
  const pickerJobRow=picker.querySelector('[data-damage-picker-job-row]');
  const pickerJob=picker.querySelector('[data-damage-picker-job]');
  const pickerElementRow=picker.querySelector('[data-damage-picker-element-row]');
  const pickerJobCount=picker.querySelector('[data-damage-picker-job-count]');
  const pickerRelationRow=picker.querySelector('[data-damage-picker-relation-row]');
  const pickerRelationButtons=picker.querySelector('[data-damage-picker-relation]');
  const pickerAbilityOptions=picker.querySelector('[data-damage-picker-ability-options]');
  const pickerAbilityCount=picker.querySelector('[data-damage-picker-ability-count]');
  const pickerTypeRow=picker.querySelector('[data-damage-picker-type-row]');
  const pickerTypes=picker.querySelector('[data-damage-picker-types]');
  const pickerEffectRow=picker.querySelector('[data-damage-picker-effect-row]');
  const pickerEffects=picker.querySelector('[data-damage-picker-effects]');
  const pickerSelectedElements=new Set(),pickerSelectedJobs=new Set(),noPickerFacets=new Set();
  const pickerSelectedTypes=new Set(),pickerSelectedEffects=new Set();
  let jobGroups=[],pickerRelation='and';
  const togglePickerFacet=(values,value,clear)=>{
    if(value===clear)values.clear();
    else if(values.has(value))values.delete(value);
    else values.add(value);
  };
  const pickerStatus=picker.querySelector('[data-damage-picker-status]');
  const pickerMore=picker.querySelector('[data-damage-picker-more]');
  const pickerLabel=picker.querySelector('[data-damage-picker-label]');
  const pickerNames={attacker:'Choose attacker',ability:'Choose ability',target:'Choose target'};
  const attackNames=['','Slash','Pierce','Strike','Missile','Magic'];
  let rosterFailed=false,archiveFailed=false;
  let pickerKind='attacker',pickerGroup='all',pickerLimit=48,pickerVisible=[],pickerAttempt=0,pickerOrigin=null;
  const pickerButton=(label,pressed,action,icon)=>{
    const button=document.createElement('button');
    button.type='button';button.className='button client-enamel';button.textContent=label;
    if(icon){
      const image=document.createElement('img');image.src='/art/'+icon;image.alt='';image.width=22;image.height=22;
      button.replaceChildren(image);button.setAttribute('aria-label',label);button.dataset.pickerFilterIcon=label;
    }
    button.setAttribute('aria-pressed',String(pressed));button.addEventListener('click',action);return button;
  };
  const optionRows=()=>{
    const units=roster.map(row=>({...row,key:'unit:'+row.id,group:'units',chips:[elementNames[row.element]].filter(Boolean),meta:[row.cost?'Cost '+row.cost:'','Without gear'].filter(Boolean).join(' · ')}));
    const saved=attackers.map(row=>({...row,jobGroups:row.jobGroups??roster.find(unit=>unit.id===row.id)?.jobGroups??[],key:pickerKind==='attacker'?String(row.slot):'formation:'+row.slot,group:'formation',chips:[elementNames[row.element]].filter(Boolean),meta:'Formation slot '+row.slot}));
    const recent=availableRecent().map(item=>({...item.row,key:item.id,group:'recent',
      chips:[elementNames[item.row.element]].filter(Boolean),meta:recentCaption(item)}));
    if(pickerKind==='attacker')return [...saved,...recent,{key:'manual',name:'Custom attacker',meta:'Enter your own attack values',group:'custom'},...units];
    if(pickerKind==='target'){
      const monsters=[...enemies.values()].map(row=>{
        const tier=row.tiers.at(-1);
        const stats=[Number.isFinite(tier?.hp)?'HP '+num.format(tier.hp):'',Number.isFinite(tier?.def)?'DEF '+tier.def:'',Number.isFinite(tier?.mnd)?'SPR '+tier.mnd:''];
        return {...row,key:row.id,group:'monsters',chips:[elementNames[row.element]].filter(Boolean),meta:stats.filter(Boolean).join(' · '),hint:row.id};
      });
      const builds=labPanel?savedLabBuilds().map(row=>{
        const unitId=new URLSearchParams(row.params).get('unit');
        const base=roster.find(unit=>unit.id===unitId);
        return {...base,key:'preset:'+row.id,name:row.name,group:'builds',meta:row.unit,
          chips:[elementNames[base?.element]].filter(Boolean)};
      }):[];
      return [...saved,...recent,...builds,{key:'custom',name:'Custom target',meta:'Enter your own defenses',group:'custom'},...monsters,...units];
    }
    if(activeAttacker==='manual')return [{key:'manual',name:'Custom attack',meta:'Edit the starting power and move damage modifier',group:'custom'}];
    const moves=(formation?.moves??[]).map(row=>({...row,key:row.id,group:row.heal?'heal':row.size==='area'?'area':'unit',
      isNormalAttack:row.isNormalAttack??/^Normal Attack$/i.test(row.name||''),
      isLimitBreak:isLimitBreakMove(row),icon:isLimitBreakMove(row)?'damage-limit-break.webp':undefined,
      meta:row.source?.kind==='vision-card'?'Vision Card · '+row.source.name:row.source?.kind==='equipment'?'Equipment · '+row.source.name:undefined,
      hint:row.heal?.unsupported|| (row.targeting?.maxTargets>1?'Up to '+row.targeting.maxTargets+' targets · forecast shows one target':undefined),
      chips:[...(row.heal?['Healing']:[row.element===0?'Non-elemental':elementNames[row.element],attackNames[row.attackType],row.size==='area'?'Area attack':'Unit attack']),
        ...(row.cardTags||[]),...highImpactMoveChips(row),...(row.cardEffects||[])].filter(Boolean)}));
    return [...moves.filter(row=>row.isNormalAttack),...moves.filter(row=>!row.isNormalAttack&&row.isLimitBreak),...moves.filter(row=>!row.isNormalAttack&&!row.isLimitBreak)];
  };
  const choosePickerRow=async row=>{
    const attempt=++pickerAttempt,kind=pickerKind;
    if(kind==='ability'&&row.key==='manual'){picker.close();showAttackOverrides(pickerOrigin);return;}
    if(kind==='target'&&(row.group==='builds'||row.group==='units'&&!unitTargets.has(row.key))){
      pickerStatus.textContent='Loading '+row.name+'…';
      try{
        const query=row.group==='builds'?labBuildQuery(row.key.slice(7)):new URLSearchParams({unit:row.id,'vision-mastery':'0'});
        if(!query)throw new Error();
        const data=await fetchBuild(query);
        if(attempt!==pickerAttempt||!picker.open)return;
        if(!data?.attacker)throw new Error();
        unitTargets.set(row.key,defenderRow(data.attacker,row.key,row.group==='builds'?row.name:undefined));
        showTargets();
      }catch{if(attempt===pickerAttempt&&picker.open)pickerStatus.textContent='Could not load this unit. Select it again to retry.';return;}
    }
    if(attempt!==pickerAttempt||!picker.open)return;
    const control=controls[{attacker:'attackerSlot',target:'target',ability:'ability'}[kind]];
    control.value=row.key;
    if(control.value!==row.key)return;
    picker.close();
    control.dispatchEvent(new Event('change',{bubbles:true}));
  };
  const renderPicker=()=>{
    if(!picker.open)return;
    const query=pickerSearch.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const rows=optionRows();
    const categories=pickerKind==='ability'?[['all','All'],['unit','Unit attack'],['area','Area attack'],...(rows.some(row=>row.heal)?[['heal','Healing']]:[])]:
      [['all','All'],['formation','Current Formation'],...(rows.some(row=>row.group==='recent')?[['recent','Recent builds']]:[]),...(pickerKind==='target'?[...(labPanel&&rows.some(row=>row.group==='builds')?[['builds','Saved builds']]:[]),['monsters','Monsters & bosses']]:[]),['units','Playable units'],['custom','Custom']];
    const rebuild=(host,values,selected,change,useIcons=false)=>{
      // Keep focus on the same filter when updating its pressed state.
      const nameOf=node=>node.getAttribute('aria-label')??node.textContent;
      const focus=host.contains(document.activeElement)?nameOf(document.activeElement):null;
      host.replaceChildren(...values.map(([id,label])=>pickerButton(label,typeof selected==='function'?selected(id):id===selected,()=>{change(id);pickerLimit=48;renderPicker();},useIcons?popupChipIcons[label]:null)));
      if(focus)[...host.children].find(node=>nameOf(node)===focus)?.focus();
    };
    rebuild(pickerFilters,categories,pickerGroup,id=>{pickerGroup=id;},pickerKind==='ability');
    const abilityPicker=pickerKind==='ability';
    const elementOptions=elementNames.flatMap((label,i)=>i&&(!abilityPicker||rows.some(row=>Number(row.element)===i))?[[i,label]]:[]);
    pickerElementRow.hidden=['custom','heal'].includes(pickerGroup)||!elementOptions.length;
    if(!pickerElementRow.hidden)rebuild(pickerElements,[[0,'All'],...elementOptions],
      id=>id===0?!pickerSelectedElements.size:pickerSelectedElements.has(id),id=>togglePickerFacet(pickerSelectedElements,id,0),true);
    pickerJobRow.hidden=pickerKind==='ability'||['monsters','custom'].includes(pickerGroup)||!jobGroups.length;
    if(!pickerJobRow.hidden){
      pickerJobCount.textContent=pickerSelectedJobs.size?' · '+pickerSelectedJobs.size+' selected':'';
      rebuild(pickerJob,[['','All'],...jobGroups.map(label=>[label,label])],
        id=>id===''?!pickerSelectedJobs.size:pickerSelectedJobs.has(id),id=>togglePickerFacet(pickerSelectedJobs,id,''));
    }
    pickerRelationRow.hidden=pickerElementRow.hidden||pickerJobRow.hidden;
    if(!pickerRelationRow.hidden)rebuild(pickerRelationButtons,[['and','AND'],['or','OR']],pickerRelation,id=>{pickerRelation=id;});
    const activeElements=pickerElementRow.hidden?noPickerFacets:pickerSelectedElements;
    const activeJobs=pickerJobRow.hidden?noPickerFacets:pickerSelectedJobs;
    const typeOptions=abilityPicker?attackNames.flatMap((name,i)=>i&&rows.some(row=>Number(row.attackType)===i)?[[i,name]]:[]):[];
    const availableEffects=new Map();
    if(abilityPicker)for(const row of rows)for(const chip of row.chips??[])if(chip?.key)availableEffects.set(chip.key,chip.facetLabel||chip.label);
    pickerTypeRow.hidden=pickerGroup==='heal'||!typeOptions.length;
    pickerEffectRow.hidden=pickerGroup==='heal'||!availableEffects.size;
    pickerAbilityOptions.hidden=pickerTypeRow.hidden&&pickerEffectRow.hidden;
    if(!pickerTypeRow.hidden)rebuild(pickerTypes,[[0,'All'],...typeOptions],
      id=>id===0?!pickerSelectedTypes.size:pickerSelectedTypes.has(id),id=>togglePickerFacet(pickerSelectedTypes,id,0),true);
    if(!pickerEffectRow.hidden)rebuild(pickerEffects,[['','All'],...availableEffects],
      id=>id===''?!pickerSelectedEffects.size:pickerSelectedEffects.has(id),id=>togglePickerFacet(pickerSelectedEffects,id,''));
    const activeTypes=pickerTypeRow.hidden?noPickerFacets:pickerSelectedTypes;
    const activeEffects=pickerEffectRow.hidden?noPickerFacets:pickerSelectedEffects;
    const attackFilterCount=activeTypes.size+activeEffects.size;
    pickerAbilityCount.textContent=attackFilterCount?' · '+attackFilterCount+' active':'';
    const filterCount=Number(pickerGroup!=='all')+activeElements.size+activeJobs.size+attackFilterCount;
    pickerFilterCount.textContent=filterCount?' · '+filterCount+' active':'';
    pickerVisible=rows.filter(row=>{
      if(pickerGroup!=='all'&&row.group!==pickerGroup)return false;
      if(!matchesDamagePickerFacets(row,activeElements,activeJobs,pickerRelation))return false;
      if(abilityPicker&&!matchesDamageAbilityFacets(row,activeTypes,activeEffects))return false;
      const searchable=[row.name,row.id,row.meta,row.hint,row.isLimitBreak?'Limit Break':'',...(row.jobGroups??[]),damagePickerJobIdentity(row,roster.find(unit=>unit.id===row.id)).label,...(row.chips??[]).map(c=>typeof c==='string'?c:c.label)].filter(Boolean).join(' ').toLowerCase();
      return query.every(term=>searchable.includes(term));
    });
    const current=pickerKind==='target'?controls.target.value:pickerKind==='ability'?moveId:activeAttacker;
    const cardFor=row=>{
      const card=document.createElement('button');
      card.type='button';card.className='button client-enamel party-pick-option';
      card.classList.toggle('is-equipped',row.key===current);
      if(pickerKind==='ability')card.dataset.abilityChoice='';
      if(row.isLimitBreak)card.dataset.limitBreak='';
      if(row.key===current)card.setAttribute('aria-current','true');
      const src=row.portrait??(row.icon?'/art/'+row.icon:'');
      if(src.startsWith('/art/')){
        const image=document.createElement('img');image.src=src;image.alt='';image.loading='lazy';image.width=42;image.height=42;card.append(image);
      }
      const text=document.createElement('span'),title=document.createElement('strong');
      text.className='damage-picker-card-copy';
      title.textContent=row.name;text.append(title);
      const element=elementNames[row.element];
      const job=pickerKind==='ability'?null:damagePickerJobIdentity(row,roster.find(unit=>unit.id===row.id));
      if(job&&(element||job.label)){
        const identity=document.createElement('span');identity.className='damage-picker-identity';
        if(element)addAttackChips(identity,[element],true);
        if(job.label){
          const jobLabel=document.createElement('span');
          jobLabel.textContent=job.label;
          jobLabel.className=job.all?'job-group-icon job-group-all':'damage-picker-main-job';
          if(job.all){
            jobLabel.setAttribute('role','img');jobLabel.setAttribute('aria-label','All job groups');
            jobLabel.title='All job groups';
          }
          identity.append(jobLabel);
        }
        text.append(identity);
      }
      if(pickerKind==='ability'&&row.chips?.length){
        const labels=row.chips.filter(chip=>!chip?.key),effects=row.chips.filter(chip=>chip?.key);
        if(labels.length)addAttackChips(text,labels,pickerKind==='ability');
        if(effects.length)addAttackChips(text,effects);
      }
      for(const line of [row.meta,row.hint].filter(Boolean)){
        const note=document.createElement('small');note.textContent=line;text.append(note);
      }
      card.append(text);card.addEventListener('click',()=>choosePickerRow(row));return card;
    };
    const visible=pickerVisible.slice(0,pickerLimit);
    const attacks=pickerKind==='ability'?visible.filter(row=>row.isNormalAttack):[];
    const limits=pickerKind==='ability'?visible.filter(row=>!row.isNormalAttack&&row.isLimitBreak):[];
    const saved=pickerKind==='ability'?[]:visible.filter(row=>row.group==='formation');
    const builds=pickerKind==='target'?visible.filter(row=>row.group==='builds'):[];
    const recent=pickerKind==='ability'?[]:visible.filter(row=>row.group==='recent');
    const normal=visible.filter(row=>pickerKind==='ability'?!row.isNormalAttack&&!row.isLimitBreak:!['formation','recent','builds'].includes(row.group));
    pickerRecentGroup.hidden=!recent.length;pickerRecentList.replaceChildren(...recent.map(cardFor));
    pickerBuildGroup.hidden=!builds.length;pickerBuildList.replaceChildren(...builds.map(cardFor));
    pickerFormationGroup.hidden=!saved.length;
    pickerFormationList.replaceChildren(...saved.map(cardFor));
    picker.toggleAttribute('data-command-picker',pickerKind==='ability');
    pickerAttackGroup.hidden=!attacks.length;
    pickerAttackList.replaceChildren(...attacks.map(cardFor));
    pickerLimitGroup.hidden=!limits.length;
    pickerLimitList.replaceChildren(...limits.map(cardFor));
    pickerNormalHeading.hidden=!normal.length||(pickerKind!=='ability'&&!saved.length&&!recent.length&&!builds.length);
    pickerNormalHeading.textContent=pickerKind==='ability'?'Abilities':'Other choices';
    pickerList.replaceChildren(...normal.map(cardFor));
    pickerMore.hidden=pickerVisible.length<=pickerLimit;
    const loading=pickerKind==='target'&&!enemies.size&&!archiveFailed&&['all','monsters'].includes(pickerGroup)?' Loading monsters…':
      pickerKind!=='ability'&&!roster.length&&!rosterFailed&&['all','units'].includes(pickerGroup)?' Loading playable units…':'';
    pickerStatus.textContent=(pickerVisible.length?num.format(Math.min(pickerLimit,pickerVisible.length))+' of '+num.format(pickerVisible.length)+' choices':
      pickerKind==='ability'&&attackerLoading?'Loading the attacker’s abilities…':pickerKind==='ability'&&!formation?'Choose an attacker first.':'No matches. Change the search or filters.')+loading;

  };
  form.addEventListener('submit',event=>event.preventDefault());
  clearRecentButton.addEventListener('click',()=>{
    if(!recentBuilds.recent.length)return;
    const selectedTarget=controls.target.value||stagedTarget;
    const next=clearDamageRecentBuilds(recentBuilds,loadedFormationScenario||readSavedParty(),{pin:[activeAttacker,selectedTarget]});
    recentStatus.hidden=false;
    if(!saveDamageRecentBuilds(storage,next)){
      recentStatus.textContent='Couldn’t clear recent builds in this browser.';
      return;
    }
    recentEpoch++;
    clearDamageFormationLoads(storage);
    recentBuilds=next;
    if(pickerGroup==='recent')pickerGroup='all';
    renderFormationInfo();showTargets(selectedTarget);renderPicker();persist();
    recentStatus.textContent='Recent builds cleared. Your current selections and saved formations are unchanged.';
    pickerSearch.focus({preventScroll:true});
  });
  picker.querySelector('[data-damage-picker-close]').addEventListener('click',()=>picker.close());
  picker.addEventListener('close',()=>{pickerAttempt++;if(!settings.open)pickerOrigin?.focus({preventScroll:true});});
  picker.addEventListener('click',event=>{
    if(event.target!==picker)return;
    const box=picker.getBoundingClientRect();
    if(event.clientX<box.left||event.clientX>box.right||event.clientY<box.top||event.clientY>box.bottom)picker.close();
  });
  pickerSearch.addEventListener('input',()=>{pickerLimit=48;renderPicker();});
  pickerSearch.addEventListener('keydown',event=>{
    if(event.key==='Enter'&&pickerVisible.length===1){event.preventDefault();choosePickerRow(pickerVisible[0]);}
  });
  pickerMore.addEventListener('click',()=>{
    const firstNew=pickerLimit;pickerLimit+=48;renderPicker();[...pickerFormationList.children,...pickerRecentList.children,...pickerBuildList.children,...pickerAttackList.children,...pickerLimitList.children,...pickerList.children][firstNew]?.focus();
  });
  for(const button of form.querySelectorAll('[data-forecast-pick]'))button.addEventListener('click',()=>{
    pickerKind=button.dataset.forecastPick;pickerOrigin=button;pickerGroup='all';pickerLimit=48;pickerSelectedElements.clear();pickerSelectedJobs.clear();pickerSelectedTypes.clear();pickerSelectedEffects.clear();pickerRelation='and';pickerAbilityOptions.open=false;
    pickerSearch.value='';recentStatus.hidden=true;recentStatus.textContent='';
    pickerLabel.textContent=pickerKind==='ability'?'Find an ability':pickerKind==='target'?'Find a monster or unit':'Find a unit';
    pickerSearch.placeholder=pickerKind==='target'?'Name or stat':'Search by name';
    picker.querySelector('h2').textContent=pickerNames[pickerKind];
    pickerFilterPanel.dataset.compactFilters=String(pickerKind!=='ability');
    pickerFilterPanel.open=pickerKind==='ability'||!compactPicker.matches;
    picker.showModal();renderPicker();
    // Avoid summoning the phone keyboard before the player chooses to search.
    if(compactPicker.matches)picker.querySelector('[data-damage-picker-close]').focus();
    else pickerSearch.focus();
  });
  compactPicker.addEventListener('change',()=>{
    if(picker.open)pickerFilterPanel.open=pickerKind==='ability'||!compactPicker.matches;
  });
  for(const button of stepButtons)button.addEventListener('click',()=>{
    const input=controls[button.dataset.chainKey];
    input.value=chainLinks((Number(input.value)||0)+Number(button.dataset.chainStep));
    render();persist();
  });
  form.addEventListener('input',event=>{
    if(event.target===attackEditorValue||event.target.tagName==='SELECT')return;
    if(event.target===controls.attackerFaith||event.target===controls.targetFaith)faithEdited=true;
    const stat=event.target.dataset.targetStat;
    if(stat){
      if(!event.target.validity.valid){render();return;}
      // The renderer synchronizes every engine lane from these overrides and the archive.
      if(event.target.value==='')delete targetStatOverrides[stat];
      else targetStatOverrides[stat]=event.target.valueAsNumber;
    }
    adjustmentMessage('');
    render();persist();
  });
  const resetAttack=()=>{
    const prior=formation?.moves?.find(row=>row.id===moveId);
    if(prior&&!prior.heal){
      const keys=Object.keys(abilityStartingInputs(formation,prior));
      setControls(Object.fromEntries(keys.map(key=>[key,key==='mode'?'physical':key==='targetDef'?'def':key==='targetSize'?'uar':
        controls[key]?.type==='checkbox'?false:controls[key]?.defaultValue??''])));
    }
    moveId='';sourced={};
  };
  controls.attackerSlot.addEventListener('change',async()=>{
    const selection=controls.attackerSlot.value;
    if(labBuildSelect)labBuildSelect.value='';
    const attempt=++selectionAttempt;
    attackerLoading=selection.startsWith('unit:');
    if(selection!=='manual')resetAttack();
    else {moveId='';sourced={};}
    if(selection!==activeAttacker){healingRecipient='self';setControls(Object.fromEntries(healingFields.map(id=>[id,''])));controls.hitDex.value=controls.hitLuck.value=controls.hitAccuracy.value=controls.hitCrit.value=controls.hitPreviewOverride.value='';controls.attackerFaith.value='';controls.customAttackEffects.value='';renderCustomAttackEditor();}
    activeAttacker=selection;
    formation=recentSource(selection)?.row??attackers.find(row=>String(row.slot)===selection)??null;
    if(selection==='manual'){choice='manual';showAttackOverrides(pickerOrigin);}
    else choice=selection.startsWith('unit:')?'unit':'formation';
    renderFormationInfo();render();persist();
    if(!selection.startsWith('unit:'))return;
    announceImport('Loading the unit’s moves…');
    try{
      const data=await fetchBuild(new URLSearchParams({unit:selection.slice(5),'vision-mastery':'0'}));
      if(attempt!==selectionAttempt)return;
      if(!data?.attacker)throw new Error();
      formation=data.attacker;
      announceImport('');
    }catch{if(attempt!==selectionAttempt)return;announceImport('Could not load this unit. Choose it again to retry.');}
    attackerLoading=false;renderFormationInfo();render();renderPicker();persist();
  });
  controls.distanceLane.addEventListener('change',()=>{render();persist();});
  controls.ability.addEventListener('change',()=>{
    const id=controls.ability.value;
    if(!id){resetAttack();controls.customAttackEffects.value='';renderCustomAttackEditor();render();persist();return;}
    if(id!==moveId){controls.hitPreviewOverride.value='';controls.customAttackEffects.value='';renderCustomAttackEditor();}
    moveId=id;sourced={};
    const move=formation?.moves?.find(row=>row.id===moveId);
    if(move&&!move.heal){
      setControls(abilityStartingInputs(formation,move,selectedEnemy));
      sourced={base:controls.base.value,modifier:controls.modifier.value};
      if(selectedEnemy)applyTarget(true,'',true);
    }
    render();persist();
  });
  page.querySelector('[data-damage-reset-situation]').addEventListener('click',()=>{
    attackerKitChoices={};stateScenario=null;
    setControls({...targetEffectFlags(),typeLinks:0,elementLinks:0,wideguard:0,distanceEnabled:false,widerAreaEnabled:false,distanceEffect:'',panelDistance:''});
    render();persist();
    const result=page.querySelector('[data-damage-situation-status]');
    result.textContent='Chains and manually enabled kit effects cleared.';
  });
  for(const button of form.querySelectorAll('[data-damage-settings]'))button.addEventListener('click',()=>{
    const section=button.dataset.damageSettings;
    openSettings(section,button);
    if(section==='attack-effects')renderCustomAttackEditor();
    if(section==='attack'&&!activeAttacker){
      controls.attackerSlot.value='manual';
      controls.attackerSlot.dispatchEvent(new Event('change',{bubbles:true}));
    }
    if(section==='defense'&&!controls.target.value){
      controls.target.value='custom';
      controls.target.dispatchEvent(new Event('change',{bubbles:true}));
    }
  });
  page.querySelector('[data-target-restore]').addEventListener('click',()=>{
    const row=targetEditorRecord();
    targetStatOverrides={};targetKitChoices={};
    setControls({hitTargetAgi:'',hitTargetLuck:'',hitTargetEvasion:'',hitTargetCritEvasion:'',hitPreviewOverride:'',hitNullifyGuaranteed:false});
    setControls({...targetEffectFlags(),targetHP:'',targetMaxHP:'',targetFaith:'',typeChainRes:row?.tcr??0,
      elementChainRes:row?.ecr??0,distanceEnabled:false,widerAreaEnabled:false,distanceEffect:'',panelDistance:'',wideguard:0,
      barrierRate:'',barrierHits:'',barrierScope:'all',limitedRate:'',limitedHits:'',limitedScope:'all',protectRate:'',shellRate:''});
    adjustmentMessage(selectedEnemy?'Target settings restored. Attacker and move are unchanged.':'Custom target reset. Attacker and move are unchanged.');
    render();persist();
  });
  restoreButton.addEventListener('click',()=>{
    targetStatOverrides={};
    setControls({attackerFaith:'',targetFaith:''});
    const move=selectedMove();
    if(move&&!move.heal){
      setControls({...abilityStartingInputs(formation,move,selectedEnemy),other:1});
      sourced={base:controls.base.value,modifier:controls.modifier.value};
    }
    if(selectedEnemy){
      applyTarget(true,'',true);
      const row=selectedEnemy.tiers[Number(controls.targetTier.value)]??{};
      setControls({typeChainRes:row.tcr??0,elementChainRes:row.ecr??0});
    }
    adjustmentMessage('Loaded values restored. Your selections and starting chains are unchanged.');
    render();persist();
  });
  page.querySelector('[data-damage-clear]').addEventListener('click',()=>{
    importAttempt++;selectionAttempt++;attackerLoading=false;
    clearedDraft={values:valuesOfForm(),formation,activeAttacker,moveId,sourced,choice,targetStatOverrides,targetKitChoices,attackerKitChoices,
      settingsSection,
      panels:[...form.querySelectorAll('details')].map(panel=>panel.open)};
    undo.hidden=false;
    formation=null;moveId='';healingRecipient='self';sourced={};targetKitChoices={};attackerKitChoices={};choice='manual';activeAttacker='manual';
    clearInputs();setControls({customAttackEffects:'',activeFormationGrants:''});renderCustomAttackEditor();showAttackOverrides();adjustmentMessage('All inputs cleared. Your saved Formation is unchanged.');renderFormationInfo();render();persist();
  });
  undo.addEventListener('click',()=>{
    if(!clearedDraft)return;
    const {values,panels,settingsSection:section}=clearedDraft;
    ({formation,activeAttacker,moveId,sourced,choice,targetStatOverrides,targetKitChoices,attackerKitChoices}=clearedDraft);
    clearedDraft=null;undo.hidden=true;
    renderFormationInfo();setControls(values);healingRecipient=values.healRecipient||'self';
    stagedTarget=values.target;
    if(enemies.size){showTargets();stagedTarget='';}
    selectTarget(false,values.targetTier);
    [...form.querySelectorAll('details')].forEach((panel,i)=>{panel.open=panels[i];});
    openSettings(section);adjustmentMessage('Inputs restored.');
    render();persist();
  });
  controls.target.addEventListener('change',()=>{
    stagedTarget='';targetStatOverrides={};targetKitChoices={};targetProfileNotice.hidden=true;
    setControls({hitTargetAgi:'',hitTargetLuck:'',hitTargetEvasion:'',hitTargetCritEvasion:'',hitPreviewOverride:'',hitNullifyGuaranteed:false});
    setControls({...targetEffectFlags(),targetHP:'',targetMaxHP:'',targetFaith:'',distanceEnabled:false,widerAreaEnabled:false,distanceEffect:'',panelDistance:''});
    selectTarget();showTargets();
    if(controls.target.value==='custom'){
      setControls({type:0,def:0,element:0,size:0,damageReduction:0,wideguard:0,typeChainRes:0,elementChainRes:0});
      showTargetOverrides(pickerOrigin);
    }
    render();persist();
  });
  controls.targetTier.addEventListener('change',()=>{
    const row=targetEditorRecord();
    setControls({typeChainRes:row?.tcr??0,elementChainRes:row?.ecr??0});
    applyTarget(true,'',true);
    targetProfileNotice.hidden=false;
    targetProfileNotice.textContent='Archive stats switched. Your custom HP, Faith, defenses and active effects stayed in place.';
    renderTargetRows();persist();
  });
  for(const [selector,key] of Object.entries({targetType:'type',targetDef:'def',targetElement:'element',targetSize:'size'})) {
    controls[selector].addEventListener('change',()=>{applyTarget(false,key);persist();});
  }
  controls.mode.addEventListener('change',()=>{
    controls.targetDef.value=controls.mode.value==='magical'?'mnd':'def';
    applyTarget(false,'def');
    if(!selectedEnemy)render();
    persist();
  });
  if(draft){
    const {target,targetTier,...values}=draft.values;
    // Older drafts exposed the area value without a switch.
    const widerAreaEnabled=values.widerAreaEnabled??(!values.distanceEnabled&&Number(values.wideguard)>0);
    const previousRange=values.distanceStart!==''&&values.distanceFull!==''&&values.distanceStart!=null&&values.distanceFull!=null
      ?values.distanceStart+'–'+values.distanceFull:'';
    setControls({...values,widerAreaEnabled,distanceEffect:values.distanceEffect??previousRange});
    render();
  }else render();
  if(draft?.choice==='manual'&&!draft.selection&&draft.values?.base)activeAttacker='manual';
  renderFormationInfo();
  const readSavedParty=()=>{
    savedParty=currentFormationSearch(storage);
    return savedParty;
  };
  const importResult=page.querySelector('[data-formation-import-result]');
  const announceImport=message=>{importResult.hidden=!message;importResult.textContent=message;};
  const syncImportButtons=()=>{readSavedParty();updateImportControls();};
  const fetchBuild=async (query,mode=battleMode)=>{
    query.set('view','damage-inputs');query.set('mode',String(mode));query.delete('style');
    const response=await fetch('/party-formation?'+query);
    if(!response.ok)return null;
    const data=await response.json();
    if(data?.attacker&&data.attackers?.length===1){
      // A named saved build may be edited in another tab after loading it.
      // Keep Stats Details tied to the immutable query used for these inputs.
      const resolved=new URLSearchParams(query);resolved.delete('view');
      data.attacker.buffQuery=resolved.toString();
    }
    return data;
  };
  let syncingRecentLoads=false,recentLoadResync=false;
  async function syncFormationLoadHistory(){
    if(practice)return;
    if(syncingRecentLoads){recentLoadResync=true;return;}
    const items=readDamageFormationLoads(storage);
    if(!items.length)return;
    syncingRecentLoads=true;
    const epoch=recentEpoch;
    try{
      const projections=await Promise.all(items.map(async item=>{
        const query=damageRecentQuery(item.search);
        if(!query)return null;
        const mode=Number(new URLSearchParams(query).get('mode'));
        try{return {item,query,mode,data:await fetchBuild(new URLSearchParams(query),mode)};}
        catch{return null;}
      }));
      if(epoch!==recentEpoch)return;
      const stillQueued=new Set(readDamageFormationLoads(storage).map(row=>row.id));
      for(const load of projections){
        if(!load?.data?.attackers?.length||!stillQueued.has(load.item.id))continue;
        currentArchive(load.query,load.data.attackers,{mode:load.mode});
        if(saveDamageRecentBuilds(storage,recentBuilds))removeDamageFormationLoad(storage,load.item.id);
      }
      renderFormationInfo();showTargets();renderPicker();
    }finally{
      syncingRecentLoads=false;
      if(recentLoadResync){recentLoadResync=false;void syncFormationLoadHistory();}
    }
  }
  // Use the same projection as Formation. Rebase loaded values, not custom edits.
  const rebaseForMode=(previous,oldTarget)=>{
    const current=selectedMove(),prior=previous?.moves?.find(move=>move.id===moveId);
    if(!formation||!current||!prior||current.heal||prior.heal)return;
    const currentInputs=abilityStartingInputs(formation,current,selectedEnemy);
    const oldInputs=abilityStartingInputs(previous,prior,oldTarget);
    for(const key of ['base','modifier','defPen','typePen','sizePen','damageReductionPen','damageCap']){
      if(controls[key].value===String(oldInputs[key])||controls[key].value===sourced[key])setControls({[key]:currentInputs[key]});
    }
    setControls({quest:currentInputs.quest,holo:currentInputs.holo,attackBoost:currentInputs.attackBoost});
    sourced={base:String(currentInputs.base),modifier:String(currentInputs.modifier)};
  };
  const labBuildSelect=labPanel?.querySelector('[data-matchup-build-select]');
  const labBuildStatus=labPanel?.querySelector('[data-matchup-build-status]');
  function savedLabBuilds(){try{return workshopReadUnitBuilds(local);}catch{return [];}}
  function labBuildQuery(id){
    const row=savedLabBuilds().find(row=>row.id===id);
    return row?new URLSearchParams(row.params):null;
  }
  if(labBuildSelect){
    const choices=savedLabBuilds();
    labBuildSelect.replaceChildren(new Option(choices.length?'Choose a saved unit build':'No saved unit builds in this browser',''),
      ...choices.map(row=>new Option(row.name+' · '+row.unit,row.id)));
    labBuildSelect.value=activeAttacker.startsWith('preset:')?activeAttacker.slice(7):'';
    labBuildSelect.addEventListener('change',async()=>{
      const id=labBuildSelect.value,query=labBuildQuery(id);
      if(!query)return;
      const attempt=++selectionAttempt;
      attackerLoading=true;labBuildStatus.textContent='Loading saved unit build…';render();
      try{
        const data=await fetchBuild(query);
        if(attempt!==selectionAttempt)return;
        if(!data?.attacker)throw new Error();
        resetAttack();formation=data.attacker;activeAttacker='preset:'+id;choice='unit';
        setControls({attackerFaith:'',customAttackEffects:''});renderCustomAttackEditor();
        labBuildStatus.textContent='Saved unit loaded without Formation bonuses. Choose a move below.';
      }catch{if(attempt!==selectionAttempt)return;labBuildStatus.textContent='Could not load this saved build.';}
      attackerLoading=false;renderFormationInfo();render();renderPicker();persist();
    });
  }
  const selectBattleMode=async next=>{
    if(switchingBattleMode)return;
    if(next===battleMode){battlePreference=next;persist();return;}
    readSavedParty();
    const slot=activeAttacker, target=controls.target.value;
    const defenderBuild=target.startsWith('preset:')?savedLabBuilds().find(row=>'preset:'+row.id===target):null;
    const recentAttacker=recentSource(slot),recentDefender=recentSource(target);
    if([recentAttacker,recentDefender].some(item=>item&&!item.search)){
      renderBattleMode('This older stored snapshot has no loadout URL. Choose its current Formation build to switch modes.');return;
    }
    if(next!==1&&((/^\d+$/.test(slot)&&Number(slot)>3)||Number(target.split('formation:')[1])>3||
      [recentAttacker,recentDefender].some(item=>item?.row.slot>3))){
      renderBattleMode('Choose Formation slots 1–3 for '+battleModeNames[next]+'.');return;
    }
    switchingBattleMode=true;renderBattleMode('Loading '+battleModeNames[next]+' bonuses…');
    const from=formation,oldTarget=selectedEnemy,chosenMove=moveId;
    let message='';
    try{
      const formationQuery=loadedFormationScenario||savedParty;
      const queries=new Map();
      const fromSearch=search=>{
        if(!search)return null;
        if(!queries.has(search))queries.set(search,fetchBuild(new URLSearchParams(search),next));
        return queries.get(search);
      };
      const [party,unit,foe]=await Promise.all([
        fromSearch(formationQuery),
        recentAttacker?fromSearch(recentAttacker.search):
          slot.startsWith('unit:')?fetchBuild(new URLSearchParams({unit:slot.slice(5),'vision-mastery':'0'}),next):
          slot.startsWith('preset:')&&from?.buffQuery?fromSearch(from.buffQuery):null,
        recentDefender?fromSearch(recentDefender.search):
          target.startsWith('unit:')?fetchBuild(new URLSearchParams({unit:target.slice(5)}),next):
          defenderBuild?fetchBuild(new URLSearchParams(defenderBuild.params),next):null
      ]);
      if(slot!==activeAttacker||target!==controls.target.value||chosenMove!==moveId)return;
      const nextAttacker=recentAttacker?unit?.attackers?.find(row=>row.slot===recentAttacker.row.slot):
        slot.startsWith('unit:')||slot.startsWith('preset:')?unit?.attacker:party?.attackers?.find(row=>String(row.slot)===slot);
      const nextRecentDefender=recentDefender&&foe?.attackers?.find(row=>row.slot===recentDefender.row.slot);
      if(from&&(!nextAttacker||nextAttacker.id!==from.id||chosenMove&&!nextAttacker.moves?.some(move=>move.id===chosenMove))||
        recentDefender&&nextRecentDefender?.id!==recentDefender.row.id||
        /^(?:unit|preset):/.test(target)&&!foe?.attacker||target.startsWith('formation:')&&!party?.attackers?.some(row=>'formation:'+row.slot===target)){
        throw new Error();
      }
      battleMode=next;battlePreference=next;
      importAttempt++;pendingFollowSearch=null;
      const tier=controls.targetTier.value;
      if(party?.attackers){
        attackers=party.attackers;loadedFormationScenario=damageRecentQuery(formationQuery,next);
        currentArchive(loadedFormationScenario,attackers);
      }
      if(nextAttacker)formation=nextAttacker;
      if(recentAttacker)activeAttacker=currentArchive(recentAttacker.search,unit.attackers,{mode:next})[recentAttacker.row.slot];
      const nextTarget=recentDefender?
        currentArchive(recentDefender.search,foe.attackers,{mode:next})[recentDefender.row.slot]:target;
      if(!recentDefender&&foe?.attacker)unitTargets.set(target,defenderRow(foe.attacker,target,defenderBuild?.name));
      if(nextTarget){showTargets(nextTarget);selectTarget(false,tier);}
      rebaseForMode(from,oldTarget);
      renderFormationInfo();render();renderPicker();persist();
    }catch{message='Could not load '+battleModeNames[next]+' bonuses. The previous mode is unchanged.';}
    finally{switchingBattleMode=false;loadChoices.disabled=false;renderBattleMode(message);if(!message&&followCurrent)void retrieveChoices(true,true);}
  };
  modeButtons.forEach(button=>button.addEventListener('click',()=>selectBattleMode(Number(button.dataset.damageBattleMode))));
  renderBattleMode();
  let pendingFollowSearch=null;
  const retrieveChoices=async(initial,live=false)=>{
    readSavedParty();
    if(!savedParty){
      if(live){
        importAttempt++;pendingFollowSearch=null;loadChoices.disabled=false;
        announceImport('No current Formation. Keeping this forecast unchanged.');
      }
      return;
    }
    if(live&&pendingFollowSearch===savedParty)return;
    if(live&&loadedFormationScenario===damageRecentQuery(savedParty,battleMode)&&initial)return;
    if(live)pendingFollowSearch=savedParty;
    const attempt=++importAttempt;
    const exactSearch=savedParty,historyEpoch=recentEpoch;
    loadChoices.disabled=true;
    try {
      const data=await fetchBuild(new URLSearchParams(exactSearch));
      if(attempt!==importAttempt||live&&(!followCurrent||readSavedParty()!==exactSearch))return;
      if(!data?.attacker){if(!initial||live)announceImport('No occupied Formation slots found.');return;}
      const previous=formation;
      const incoming=data.attackers?.length?data.attackers:[data.attacker];
      const oldSearch=loadedFormationScenario;
      const nextSearch=damageRecentQuery(exactSearch,battleMode);
      const sameFormation=Boolean(oldSearch&&damageRecentQuery(oldSearch)===nextSearch);
      const selectedTarget=controls.target.value||stagedTarget;
      let nextTarget=selectedTarget,followMessage='';
      const following=live&&followCurrent;
      const latestAttacker=following&&attackerFormationSlot()?followFormationMember(previous,incoming):null;
      const targetSlot=selectedTarget.match(/^formation:([1-5])$/)?.[1];
      const latestTarget=following&&targetSlot?followFormationMember(attackers.find(row=>String(row.slot)===targetSlot),incoming):null;
      const priorTarget=selectedEnemy;
      const needsPin=!following||Boolean(attackerFormationSlot()&&!latestAttacker||targetSlot&&!latestTarget);
      if(!sameFormation&&attackers.length){
        const oldSlots=needsPin?currentArchive(oldSearch,attackers,{legacy:!oldSearch,preserveExisting:following,
          mode:Number(new URLSearchParams(oldSearch??'').get('mode'))||battleMode,
          record:damageRecentQuery(oldSearch)!==recentBuilds.clearedSearch||!recentBuilds.clearedSearch}):{};
        if(latestAttacker)activeAttacker=String(latestAttacker.slot);
        else if(attackerFormationSlot()&&oldSlots[previous.slot]){
          activeAttacker=oldSlots[previous.slot];
          if(following)followMessage+=' Attacker no longer matches the Formation; kept as a recent build.';
        }
        if(latestTarget)nextTarget='formation:'+latestTarget.slot;
        else if(targetSlot&&oldSlots[targetSlot]){
          nextTarget=oldSlots[targetSlot];
          if(following)followMessage+=' Target no longer matches the Formation; kept as a recent build.';
        }
      }
      if(latestAttacker){
        if(moveId&&!latestAttacker.moves?.some(row=>row.id===moveId)){
          resetAttack();controls.customAttackEffects.value='';controls.hitPreviewOverride.value='';
          renderCustomAttackEditor();
          followMessage+=' Previous move is no longer available. Choose another move.';
        }
        formation=latestAttacker;
      }else if(sameFormation&&attackerFormationSlot()){
        const latest=incoming.find(row=>String(row.slot)===activeAttacker&&row.id===previous?.id);
        if(latest&&(!moveId||latest.moves?.some(row=>row.id===moveId))){formation=latest;rebaseForMode(previous,selectedEnemy);}
      }
      attackers=incoming;
      loadedFormationScenario=nextSearch;
      if(!following&&historyEpoch===recentEpoch&&(!initial||nextSearch!==recentBuilds.clearedSearch))currentArchive(nextSearch,incoming,{pin:[nextTarget]});
      if(!activeAttacker&&!edited){formation=data.attacker;activeAttacker=String(data.attacker.slot);}
      if(stagedTarget)stagedTarget=nextTarget;
      renderFormationInfo();
      showTargets(nextTarget);
      if(/^(?:formation|recent):/.test(nextTarget))selectTarget(false);
      if(latestAttacker){
        rebaseForMode(previous,priorTarget);
        if(selectedEnemy)updateTargetModifier(selectedEnemy);
      }
      if(latestTarget)applyTarget(true,'',true);
      render();persist();
      const unresolved=data.unresolvedSlots?.length?' Unresolved: '+data.unresolvedSlots.map(n=>'slot '+n).join(', ')+'.':'';
      renderPicker();
      if(!initial||following||unresolved||followMessage)announceImport((following?'Current Formation updated.':attackers.length+' occupied Formation '+(attackers.length===1?'slot':'slots')+' loaded.')+followMessage+unresolved);
    }catch{if(attempt===importAttempt)announceImport('Could not load the Formation. Your forecast is unchanged.');}
    finally{if(attempt===importAttempt){pendingFollowSearch=null;loadChoices.disabled=false;}}
  };
  if(activeAttacker.startsWith('unit:')&&formation){
    const selected=activeAttacker,attempt=selectionAttempt;
    fetchBuild(new URLSearchParams({unit:selected.slice(5),'vision-mastery':'0'})).then(data=>{
      if(attempt!==selectionAttempt||selected!==activeAttacker||!data?.attacker)return;
      const prior=formation;
      if(moveId&&!data.attacker.moves.some(move=>move.id===moveId))return;
      formation=data.attacker;
      rebaseForMode(prior,selectedEnemy);
      renderFormationInfo();render();persist();
    }).catch(()=>{});
  }
  const legacyTarget=draft?.values?.target;
  if(legacyTarget?.startsWith('unit:')&&unitTargets.has(legacyTarget)&&(!unitTargets.get(legacyTarget).kit||draft?.masteryModeRevision!==1)){
    fetchBuild(new URLSearchParams({unit:legacyTarget.slice(5)})).then(data=>{
      if(!data?.attacker||legacyTarget!==(controls.target.value||stagedTarget))return;
      const old=unitTargets.get(legacyTarget),fresh=defenderRow(data.attacker,legacyTarget);
      const hitStats=Object.fromEntries(['spd','luk','avd'].flatMap(key=>
        Number.isFinite(fresh.tiers[0]?.[key])?[[key,fresh.tiers[0][key]]]:[]));
      unitTargets.set(legacyTarget,draft?.masteryModeRevision!==1?fresh:{...old,kit:fresh.kit,tiers:old.tiers.map(tier=>({...tier,...hitStats}))});
      if(controls.target.value===legacyTarget){selectTarget(false,controls.targetTier.value);render();persist();}
    }).catch(()=>{});
  }
  syncImportButtons();
  if(!practice)syncFormationLoadHistory().then(()=>retrieveChoices(true,followCurrent));
  else {
    const note=document.createElement('p');
    note.className='source-note';
    note.setAttribute('role','status');
    const back=document.createElement('a');back.href='/damage-calculator';back.textContent='Return to saved Calculator';
    const strip=document.createElement('div');strip.append(note,back);
    importResult.before(strip);
    note.textContent='Loading practice matchup. Your saved Calculator will not change.';
    if(!/^UN_[A-Z0-9_]{1,60}$/.test(drillUnit)||!/^SK_[A-Z0-9_]{1,70}$/.test(drillAbility)){
      note.textContent='This practice link does not name an archived unit and ability. Your saved Calculator is unchanged.';
    }else{
      const attempt=++selectionAttempt;
      fetchBuild(new URLSearchParams({unit:drillUnit,'vision-mastery':'0'})).then(data=>{
        if(attempt!==selectionAttempt||controls.target.value&&controls.target.value!=='custom')return;
        const attacker=data?.attacker,move=attacker?.moves?.find(row=>row.id===drillAbility);
        if(!move||!damageStateFields(move).some(rule=>rule.key==='debuffs')||move.damageState?.unresolved?.length)throw new Error();
        formation=attacker;activeAttacker='unit:'+drillUnit;choice='unit';
        showTargets('custom');selectTarget(false);
        renderFormationInfo();
        controls.ability.value=move.id;
        controls.ability.dispatchEvent(new Event('change'));
        note.textContent='Practice: '+move.name+' · '+attacker.name+' without gear vs. an editable custom target. Adjust Enemy debuffs at damage time under Conditional effects. Changes stay in this tab.';
        renderPicker();
      }).catch(()=>{if(attempt===selectionAttempt)note.textContent='This archived drill could not be loaded. Your saved Calculator is unchanged.';});
    }
  }
  window.addEventListener('pageshow',()=>{syncImportButtons();void syncFormationLoadHistory();if(followCurrent)void retrieveChoices(true,true);render();});
  followToggle?.addEventListener('change',()=>{
    followCurrent=followToggle.checked;
    if(followCurrent)void retrieveChoices(false,true);
    else {
      importAttempt++;pendingFollowSearch=null;loadChoices.disabled=false;
      announceImport('Following paused. Current forecast kept.');
    }
    persist();
  });
  document.addEventListener('formation-buffs-projected',event=>{
    if([attackerBuffSource()?.search,targetBuffSource()?.search].includes(event.detail.search))render();
  });
  window.addEventListener('storage',event=>{if(event.key===partyKey||event.key===null){syncImportButtons();if(followCurrent)void retrieveChoices(true,true);}if(event.key===damageRecentLoadsKey)void syncFormationLoadHistory();if(event.key?.endsWith('#forecast'))render();});
  loadChoices.addEventListener('click',()=>retrieveChoices(false,followCurrent));
  fetch('/party-formation?view=damage-roster').then(response=>{
    if(!response.ok)throw new Error();
    return response.json();
  }).then(data=>{
    roster=data.units??[];jobGroups=data.jobGroups??[];
    renderFormationInfo();render();renderPicker();
  })
    .catch(()=>{rosterFailed=true;renderPicker();if(!attackers.length)announceImport('The playable roster did not load. Try refreshing or enter an attack manually.');});
  fetch('/damage-targets.accuracy-v1.json').then(response=>{
    if(!response.ok)throw new Error('Archive unavailable');
    return response.json();
  }).then(({enemies:records})=>{
    for(const enemy of records){
      enemies.set(enemy.id,enemy);
    }
    showTargets();
    if(stagedTarget&&(enemies.has(stagedTarget)||formationTarget(stagedTarget)||unitTargets.has(stagedTarget)||stagedTarget==='custom')){
      controls.target.value=stagedTarget;selectTarget(false,draft?.values?.targetTier??null);migrateTargetOverrides();
      // Preserve hand-entered totals from drafts created before Faith was split by side.
      const record=targetEditorRecord(),loaded=battleFaith(formation,selectedEnemy,record);
      const oldDefault=draft?.faithDefaults===2?battleFaith(formation,selectedEnemy,record,{roleDefaults:false}).combined:(formation?.stats?.fai??50)+(record?.fai??50);
      const legacy=draft?.values?.faith;
      if(draft?.faithDefaults!==3&&!faithEdited&&legacy!=null&&legacy!=='')
        setControls(migrateCombinedFaith(Number(legacy),loaded,oldDefault));
    }
    stagedTarget='';render();renderPicker();
  }).catch(()=>{
    archiveFailed=true;renderPicker();targetStatus.hidden=false;targetStatus.textContent='The archive did not load. You can still enter a custom target.';
  });
}
if(typeof document!=='undefined') {
  const form=document.querySelector('[data-damage-calc]');
  if(form)initDamageCalculator(form);
}
