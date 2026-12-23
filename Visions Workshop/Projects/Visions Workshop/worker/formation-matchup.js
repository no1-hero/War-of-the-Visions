export function openMatchupMove(finishers,followRefresh){
  return followRefresh?finishers.querySelector('details[data-lab-move][open]')?.dataset?.labMove:undefined;
}
import {CT_THRESHOLD,simulateTurns,ticksToTurn} from '/turn-calculator.js';
import {writeMatchupMapHandoff,writeMapTurnSources} from '/matchup-map-handoff.v1.js';
import {accuracyForGoal, abilityStartingInputs, battleFaith, damageForecastAssumptions, damageDefenseGaps, unmatchedSpeciesBonuses, calculateWorkshopDamage, forecastTargetEffectInput, projectKitDefenses, maxChainLinks, damageStateFields, evaluateDamageState, evaluateTargetCountEffects, targetCountResDownRules, currentFormationStorageKey, currentFormationSearch, followFormationMember} from '/damage-calc.forecast-assumptions-v1.js';
export const formationTemplateKey='visions-workshop:formation-templates:v1';
export function formationSnapshots(raw){
  try{
    const list=JSON.parse(raw||'[]');
    if(!Array.isArray(list))return [];
    return list.filter(row=>typeof row?.name==='string'&&row.name.trim()&&row.name.length<=48&&typeof row.search==='string'&&row.search.startsWith('?')&&row.search.length<=16000&&
      ['unit','p2-unit','p3-unit','p4-unit','p5-unit'].some(key=>new URLSearchParams(row.search).get(key)?.trim())).slice(0,24);
  }catch{return [];}
}
// Metrics never share a scale with unlike units. Use a common zero
// within a pair; a known cap (hit chance) remains fixed across swaps.
export function swapChartPair(a,b,ceiling=null){
  if(![a,b].every(x=>Number.isFinite(x)&&x>=0))return null;
  if(ceiling!==null&&(!Number.isFinite(ceiling)||ceiling<=0||a>ceiling||b>ceiling))return null;
  return {max:ceiling??Math.max(a,b,1),values:[a,b]};
}
const swapFields={gear1:'Equipment 1',gear2:'Equipment 2',gear3:'TMR',esper:'Esper',card1:'Vision Card 1',card2:'Vision Card 2'};
const canonicalValue=value=>Array.isArray(value)?value.map(canonicalValue):value&&typeof value==='object'?
  Object.fromEntries(Object.keys(value).sort().map(key=>[key,canonicalValue(value[key])])):value;
const same=(a,b)=>JSON.stringify(canonicalValue(a))===JSON.stringify(canonicalValue(b));
const buildSettings=({members,inspect,equipmentSuggestions,...rest})=>rest;
const rawInspectKeys=new Set(['inspect','gear-upgrade','mode','style','view']);
const rawSettings=(search,slotKey,field)=>{
  const allowed=new Set([slotKey,slotKey+'-tier',...(field.startsWith('gear')?[slotKey+'-type',slotKey+'-observed']:[]),
    ...(field==='esper'?['-stage','-board','-resonance'].map(suffix=>slotKey+suffix):[])]);
  return [...new URLSearchParams(search)].filter(([key,value])=>value&&!rawInspectKeys.has(key)&&!allowed.has(key)).sort(([a],[b])=>a.localeCompare(b));
};
export function validateSingleLoadoutSwap(before,after,beforeSearch='',afterSearch=''){
  if(!Array.isArray(before?.members)||!Array.isArray(after?.members)||!same(buildSettings(before),buildSettings(after)))
    throw Error('The saved variant must use the same team and account settings.');
  const left=before.members.toSorted((a,b)=>a.slot-b.slot),right=after.members.toSorted((a,b)=>a.slot-b.slot);
  if(left.length!==right.length||left.some((row,i)=>row.slot!==right[i].slot))throw Error('Keep the same Formation slots.');
  const differences=left.flatMap((row,i)=>Object.keys(swapFields).flatMap(field=>{
    const from=row.loadout?.[field],to=right[i].loadout?.[field];
    return from===to?[]:[{slot:row.slot,field,label:swapFields[field],from,to}];
  }));
  if(differences.length!==1||!differences[0].from||!differences[0].to)
    throw Error('Replace exactly one equipped item, Esper or Vision Card. Additions, removals and multiple changes are not swaps.');
  const change=differences[0],slotKey=(change.slot===1?'':'p'+change.slot+'-')+change.field;
  const normalize=({loadout,tiers,equipmentTypes,observedEquipment,...row})=>{
    const omit=values=>Object.fromEntries(Object.entries(values||{}).filter(([key])=>row.slot!==change.slot||key!==change.field));
    if(row.slot===change.slot&&change.field==='esper')delete row.esper;
    if(row.slot===change.slot&&change.field==='card2')delete row.subRank;
    return {...row,loadout:omit(loadout),tiers:omit(tiers),equipmentTypes:omit(equipmentTypes),observedEquipment:omit(observedEquipment)};
  };
  if(!same(left.map(normalize),right.map(normalize))||!same(rawSettings(beforeSearch,slotKey,change.field),rawSettings(afterSearch,slotKey,change.field)))
    throw Error('Keep the units, supports, Truststones and other loadout slots unchanged.');
  return change;
}
export function catalogSwapSearch(baselineSearch,slot,choice){
  if(!Number.isInteger(slot)||slot<1||slot>5||!Object.hasOwn(swapFields,choice?.field)||!choice.id)
    throw Error('Choose one catalog replacement in an occupied slot.');
  const key=(slot===1?'':'p'+slot+'-')+choice.field;
  const params=new URLSearchParams(baselineSearch);
  if(!params.get(key)?.trim())throw Error('A catalog swap must replace an equipped item.');
  params.set(key,choice.id);
  for(const suffix of ['-tier',...(choice.field.startsWith('gear')?['-type','-observed']:choice.field==='esper'?['-stage','-board']:[])])params.delete(key+suffix);
  if(choice.type)params.set(key+'-type',choice.id+':'+choice.type);
  return '?'+params;
}
export function swapUsesReservedGear(build,change){
  const group=change?.field.startsWith('gear')?['gear1','gear2','gear3']:
    change?.field.startsWith('card')?['card1','card2']:['esper'];
  return (build?.members??[]).some(member=>member.slot!==change.slot&&member.loadout?.unit&&
    group.some(field=>member.loadout[field]===change.to));
}
const swapMoveKey=move=>JSON.stringify([move.id,move.mode,move.source?.kind||'',move.source?.slot||'',move.source?.id||'']);
const fixedMove=(unit,key)=>unit.moves.find(move=>swapMoveKey(move)===key);
export function compareFixedLoadoutMoves(before,after,opponent,outKey,inKey,opts){
  const out0=fixedMove(before,outKey),out1=fixedMove(after,outKey),incoming=fixedMove(opponent,inKey);
  return {
    offense:out0&&out1?[matchupMove(before,opponent,out0,opts),matchupMove(after,opponent,out1,opts)]:null,
    defense:incoming?[matchupMove(opponent,before,incoming,opts),matchupMove(opponent,after,incoming,opts)]:null
  };
}
// Only report a threshold crossing, not a swap that merely improves a number.
export function fixedSwapThreshold(before,after,goal,minimumHit){
  if(!before||!after||![before.damage,after.damage].every(Number.isFinite)||
    [before,after].some(row=>row.damageState?.missing?.length||row.hitListEffects?.some(effect=>effect.value===null)))return null;
  const hit=row=>Number.isFinite(row.hit?.value)?row.hit.value:null;
  const hp=row=>Number.isFinite(row.hp)&&row.hp>0?row.hp:null;
  const damageDelta=after.damage-before.damage;
  if(goal==='hit'){
    const a=hit(before),b=hit(after);
    return a!==null&&b!==null&&a<minimumHit&&b>=minimumHit?{margin:b-minimumHit,headline:a+'% → '+b+'% hit'}:null;
  }
  if(hp(before)===null||hp(after)===null||
    (before.survival??[]).length||(after.survival??[]).length)return null;
  if(goal==='survive'){
    const a=hp(before)-before.damage,b=hp(after)-after.damage;
    return a<=0&&b>0?{margin:b,headline:'Survives on '+b.toLocaleString()+' HP after the hit'}:null;
  }
  if(goal==='ko'){
    if(hit(before)===null||hit(after)===null||hit(after)<minimumHit||after.damage<hp(after))return null;
    return before.damage<hp(before)||hit(before)<minimumHit?
      {margin:after.damage-hp(after),headline:'KO on hit · '+hit(after)+'% hit'+(damageDelta?' · '+(damageDelta>0?'+':'')+damageDelta.toLocaleString()+' damage':'')}:null;
  }
  return null;
}
const validBattleAgi=value=>Number.isFinite(value)&&value>=1&&value<=999;
function openingTempo(agi,opponentAgi,limit,startingCt=0){
  const combatants=[agi,opponentAgi].map((value,i)=>({agi:value,start:i?0:startingCt,spend:CT_THRESHOLD,status:'normal'}));
  const events=simulateTurns({combatants,limit:limit??2*ticksToTurn(Math.min(agi,opponentAgi))});
  const yours=events.filter(row=>row.unit===0),theirs=events.filter(row=>row.unit===1);
  const a=yours[0],b=theirs[0],second=yours[1];
  const exactTie=(left,right)=>left?.tick===right?.tick&&agi===opponentAgi&&Math.abs(left.ct-right.ct)<1e-9;
  return {agi,first:a?.tick,second:second?.tick,opposingFirst:b?.tick,opposingSecond:theirs[1]?.tick,
    firstCt:a?.ct,opposingFirstCt:b?.ct,
    opens:!a?'opponent':!b?'selected':exactTie(a,b)?'tie':events[0]?.unit===0?'selected':'opponent',
    laps:!!(second&&(!b||(!exactTie(second,b)&&events.indexOf(second)<events.indexOf(b))))};
}
export function fixedSwapTempo(before,after,opponent){
  const [a,b,c]=[before,after,opponent].map(unit=>unit?.stats?.spd);
  return [a,b,c].every(validBattleAgi)?[openingTempo(a,c),openingTempo(b,c)]:null;
}
export function minimumOpeningAgi(current,opponentAgi,goal,cap=999){
  if(!validBattleAgi(current)||!validBattleAgi(opponentAgi)||!Number.isInteger(cap)||cap<1||cap>999||
    !['before','lap'].includes(goal))return null;
  const actorWins=tempo=>goal==='lap'?tempo.laps:tempo.opens==='selected';
  const horizon=ticksToTurn(opponentAgi);
  for(let agi=current;agi<=cap;agi+=1){
    const tempo=openingTempo(agi,opponentAgi,horizon);
    if(actorWins(tempo))return {agi,delta:agi-current,tick:goal==='lap'?tempo.second:tempo.first,opponentTick:tempo.opposingFirst};
  }
  return null;
}
// Return the smallest whole AGI increase that changes this opening, not a
// synthetic faster build. Share the horizon with the opponent's first turn.
export function openingBreakpointStrip(actor,opponent,startingCt=0){
  const agi=actor?.stats?.spd,rival=opponent?.stats?.spd;
  if(actor?.approximateLoadout||opponent?.approximateLoadout||!validBattleAgi(agi)||!validBattleAgi(rival))return null;
  const base=openingTempo(agi,rival);
  const horizon=Math.max(base.first,base.opposingFirst);
  let next=null;
  for(let delta=1;delta+agi<=999;delta++){
    const candidate=openingTempo(agi+delta,rival,horizon);
    const outcomes=[];
    if(base.opens!=='selected'&&candidate.opens==='selected')outcomes.push('Acts first');
    if(!base.laps&&candidate.laps)outcomes.push('Two turns before opponent');
    if(candidate.first<base.first)outcomes.push('First turn one tick earlier or better');
    if(outcomes.length){next={delta,agi:candidate.agi,tick:candidate.first,ct:candidate.firstCt,outcomes};break;}
  }
  const whatIf=Number.isFinite(startingCt)&&startingCt>0&&startingCt<=CT_THRESHOLD?
    openingTempo(agi,rival,horizon,startingCt):null;
  return {base,next,whatIf,horizon};
}
// These are independent preconditions under the fixed Lab assumptions,
// not a claim that the game executes the three events as a combo.
export function simultaneousLabGoals(tempo,incoming,outgoing,minHit){
  const usable=row=>row&&Number.isFinite(row.damage)&&row.damage>=0&&!row.damageState?.missing?.length&&
    !row.hitListEffects?.some(effect=>effect.value===null)&&!row.assumptions?.length;
  const hp=usable(incoming)&&Number.isFinite(incoming.hp)&&incoming.hp>0&&!incoming.survival?.length?
    incoming.hp-incoming.damage:null;
  const hit=usable(outgoing)&&Number.isFinite(outgoing.hit?.value)?outgoing.hit.value:null;
  const order=tempo?.opens==='selected'?true:tempo?.opens==='opponent'?false:null;
  const tests={order,survive:hp===null?null:hp>0,response:hit===null?null:hit>=minHit};
  const verdict=Object.values(tests).includes(false)?'fails':Object.values(tests).includes(null)?'unresolved':'passes';
  return {verdict,tests,hp,hit,response:hit===null?null:outgoing.damage};
}
const n=(v)=>Number.isFinite(v)?v:0;
const rowKit=(unit)=>Object.values(unit.kit?.defender??{}).flatMap(group=>group.flatMap(skill=>skill.rows));
const field=(unit,key)=>unit.stats?.[key];
const unitKey=(side,u)=>side+':'+u.slot;
export function matchupMove(a,d,move,opts){
  if(!move.formulaKnown||!move.mode)return null;
  const report={...d.stats,pdr:d.stats.pdr??d.stats['physical-dr'],mdr:d.stats.mdr??d.stats['magic-dr']};
  const target={id:'formation:'+d.id,element:d.element,species:d.species,rawBaseStats:d.rawBaseStats,basicStats:d.basicStats,tiers:[report]};
  const base=abilityStartingInputs(a,move,target);
  if(![base.base,base.modifier].every(Number.isFinite))return null;
  const kit=opts.defenses?projectKitDefenses(rowKit(d),move.mode,null,move.kitRemovals??[]):{stats:{},flags:{},barrier:null,wide:0};
  const stat=key=>n(report[key])+n(kit.stats[key]);
  const b=opts.skipBarrier?null:kit.barrier;
  const conditionValues=opts.conditionValues??{};
  const damageState=evaluateDamageState(move,conditionValues);
  const hitListEffects=evaluateTargetCountEffects(move,conditionValues);
  const input={...base,modifier:base.modifier+damageState.bonus,
    def:stat(base.targetDef),type:stat(base.targetType),element:stat(base.targetElement),size:stat(base.targetSize),
    damageReduction:stat(move.mode==='magical'?'mdr':'pdr'),wideguard:move.size==='area'?kit.wide:0,
    typeLinks:opts.typeLinks||0,elementLinks:opts.elementLinks||0,
    ...kit.flags,targetBarrier:!!b,barrierRate:b?.value??0,barrierHits:b?.hits??0,barrierScope:b?.scope??'all',
    targetReraise:!opts.skipReraise&&kit.flags.targetReraise,targetCourage:!opts.skipCourage&&kit.flags.targetCourage,
    typeChainRes:n(d.offense?.['Type Chain Res']??d.offense?.['Type Chain Resistance']??d.stats?.['type-chain-res']),
    elementChainRes:n(d.offense?.['Elemental Chain Res']??d.offense?.['Elemental Chain Resistance']??d.stats?.['element-chain-res']),
    attackRules:[...(move.removals??[]),...(move.seals??[]),...(move.crushes??[]),...targetCountResDownRules(hitListEffects)]};
  input.targetEffects=forecastTargetEffectInput(input,move,input.attackRules);
  const result=calculateWorkshopDamage(input);
  const hit=accuracyForGoal({dex:field(a,'dex'),luck:field(a,'luk'),accuracy:field(a,'hit')??0,
    targetAgi:field(d,'spd'),targetLuck:field(d,'luk'),evasion:stat('avd'),facing:opts.facing,
    bonus:move.accuracyBonus??0,guaranteed:move.guaranteedHit,nullified:kit.flags.nullifyGuaranteed},opts.hit);
  const flags=input.targetEffects.resolution.beforeHit;
  const assumptions=damageForecastAssumptions(move,{faith:battleFaith(a,target,d.stats),shares:input.shares,
    attackerApproximate:a.approximateLoadout,targetApproximate:d.approximateLoadout,unknownProtection:input.targetEffects.unknownProtection,
    damageState,defenseGaps:damageDefenseGaps(report,input),speciesUnknown:unmatchedSpeciesBonuses(a,target)});
  if(hitListEffects.some(effect=>effect.value===null)&&!damageState.missing.some(label=>label.includes('hit list')))
    assumptions.push('Set the hit-list count for target-count effects.');
  return {move,input,hit,assumptions,damageState,hitListEffects,damage:result.total,cap:result.hits.some(x=>x.beforeCap>=input.damageCap&&input.damageCap>0),
    survival:[flags.courage?'Courage':null,flags.reraise?'Reraise':null].filter(Boolean),
    hp:Number.isFinite(d.stats?.hp)?d.stats.hp:null,conditional:Boolean(assumptions.length)};
}
export function minimumChainSetup(row,goal){
  if(row.damage>=goal)return null;
  const {input}=row;
  if(input.damageCap>0&&input.damageCap*input.hits<goal)return null;
  const limits=[input.typeChains?maxChainLinks:0,input.elementChains?maxChainLinks:0];
  if(calculateWorkshopDamage({...input,typeLinks:limits[0],elementLinks:limits[1]}).total<goal)return null;
  const starts=[input.typeChains?input.typeLinks:0,input.elementChains?input.elementLinks:0];
  for(let sum=starts[0]+starts[1]+1;sum<=limits[0]+limits[1];sum++){
    for(let t=Math.max(starts[0],sum-limits[1]);t<=Math.min(limits[0],sum-starts[1]);t++){
      const e=sum-t,damage=calculateWorkshopDamage({...input,typeLinks:t,elementLinks:e}).total;
      if(damage>=goal)return {type:t,element:e,damage};
    }
  }
  return null;
}
const emptyFinisherSetup=Object.freeze({typeLinks:0,elementLinks:0,skipBarrier:false,skipReraise:false,skipCourage:false});
const finisherChainFields=['typeLinks','elementLinks'];
const finisherDefenseFields=['skipBarrier','skipReraise','skipCourage'];
export function createFinisherSetups(){
  let scope=null;
  const targets=new Map(), conditions=new Map();
  return {
    usePair(pair,mode){
      const next=JSON.stringify([mode,...pair.map(row=>[row.name,row.search])]);
      if(next===scope)return false;
      scope=next;targets.clear();conditions.clear();return true;
    },
    read(key){return {...(targets.get(key)??emptyFinisherSetup)};},
    save(key,setup){
      if(scope===null||!/^[ab]:[1-5]$/.test(key))return false;
      if(!finisherChainFields.every(field=>Number.isInteger(setup[field])&&setup[field]>=0&&setup[field]<=maxChainLinks)||
        !finisherDefenseFields.every(field=>typeof setup[field]==='boolean'))return false;
      targets.set(key,{...setup});return true;
    },
    readConditions(targetKey,moveKey){
      return {...conditions.get(targetKey)?.get(moveKey)};
    },
    saveCondition(targetKey,moveKey,field,value){
      if(scope===null||!/^[ab]:[1-5]$/.test(targetKey)||typeof moveKey!=='string'||typeof field!=='string')return false;
      if(!conditions.has(targetKey))conditions.set(targetKey,new Map());
      const moves=conditions.get(targetKey);
      moves.set(moveKey,{...moves.get(moveKey),[field]:value});
      return true;
    },
    clear(key){targets.delete(key);conditions.delete(key);}
  };
}
export function expectedMatchupDamage(row){
  return Number.isFinite(row.hit?.value)?row.damage*row.hit.value/100:null;
}
export function compareMatchupMoves(a,b,opts={}){
  const chance=row=>Number.isFinite(row.hit?.value)?row.hit.value:-1;
  const expectation=row=>expectedMatchupDamage(row)??-1;
  const clears=row=>Number(chance(row)>=(opts.hit??100));
  const priority=opts.rank==='reliable'?clears(b)-clears(a)||(!clears(a)?chance(b)-chance(a):0):
    opts.rank==='expected'?expectation(b)-expectation(a):0;
  return priority||b.damage-a.damage||chance(b)-chance(a)||a.move.name.localeCompare(b.move.name);
}
// Max HP, user-entered damage, and hit requirements are independent checks.
export function matchupGoalState(row,opts){
  const chance=Number.isFinite(row.hit?.value)?row.hit.value:null;
  const hp=Number.isFinite(row.hp)&&row.hp>0?row.hp:null;
  const damageGap=Math.max(0,Math.ceil(opts.damage-row.damage));
  const hpGap=hp===null?null:Math.max(0,Math.ceil(hp-row.damage));
  const survival=row.survival??[];
  const possibleHit=chance!==null&&chance>0;
  return {chance,damageGap,hpGap,survival,possibleHit,
    meetsBoth:possibleHit&&damageGap===0&&chance>=opts.hit,
    koOnHit:possibleHit&&hpGap===0&&!survival.length,
    accuracyGap:chance!==null&&chance>=opts.hit?0:(row.hit?.extra??null)};
}
export function rankMatchupGoal(a,b,opts,kind='goal'){
  const aa=matchupGoalState(a,opts),bb=matchupGoalState(b,opts);
  const category=s=>kind==='threat'?
    (s.koOnHit?4:s.meetsBoth?3:s.possibleHit?2:s.chance===null?1:0):
    (s.meetsBoth?3:s.possibleHit?2:s.chance===null?1:0);
  return category(bb)-category(aa)||
    (kind==='threat'&&aa.koOnHit&&bb.koOnHit?bb.chance-aa.chance:0)||
    (kind==='goal'&&aa.meetsBoth&&bb.meetsBoth?Number(bb.koOnHit)-Number(aa.koOnHit):0)||
    (kind==='goal'&&!aa.meetsBoth&&!bb.meetsBoth?
      Number((bb.chance??-1)>=opts.hit)-Number((aa.chance??-1)>=opts.hit) ||
      (aa.damageGap-bb.damageGap) || ((aa.accuracyGap??Infinity)-(bb.accuracyGap??Infinity)):0)||
    Number(Boolean(a.assumptions?.length))-Number(Boolean(b.assumptions?.length))||
    compareMatchupMoves(a,b,{...opts,rank:'expected'});
}
// Keep the native select as the only value source so existing load, saved
// targets and comparison logic use the same canonical IDs.
export function installMatchupCombatPicker(select){
  const container=select?.closest('[data-lab-combat-picker]');
  if(!container)return ()=>{};
  const host=container.querySelector('[data-lab-combat-choices]');
  const label=select.getAttribute('aria-label');
  const searchable=container.hasAttribute('data-lab-combat-search');
  const create=(name,text)=>{const el=document.createElement(name);if(text!=null)el.textContent=text;return el;};
  const query=create('input'),rows=create('div'),note=create('p');
  query.type='search';query.autocomplete='off';query.placeholder='Find an attack';
  query.setAttribute('aria-label','Search '+label.toLowerCase());
  rows.className='lab-combat-options';rows.setAttribute('role','group');rows.setAttribute('aria-label',label);
  note.className='lab-combat-status';note.setAttribute('role','status');
  host.append(query,rows,note);select.hidden=true;host.hidden=false;
  let signatures='';
  function sync(){
    for(const button of rows.querySelectorAll('button'))button.setAttribute('aria-pressed',String(button.value===select.value));
  }
  function paint(){
    const all=[...select.options],valid=all.filter(o=>o.value&&!o.disabled);
    const next=JSON.stringify(valid.map(o=>[o.value,o.textContent,o.parentElement.label??'']));
    if(next!==signatures){query.value='';signatures=next;}
    query.hidden=!searchable||valid.length<=5||select.disabled;
    const needle=query.hidden?'':query.value.trim().toLocaleLowerCase();
    const matches=select.disabled?[]:valid.filter(o=>o.textContent.toLocaleLowerCase().includes(needle));
    rows.classList.toggle('lab-combat-options-scroll',!query.hidden);
    rows.replaceChildren();
    let group=null,groupLabel=null;
    for(const option of matches){
      const nextLabel=option.parentElement.tagName==='OPTGROUP'?option.parentElement.label:'';
      if(!group||groupLabel!==nextLabel){
        groupLabel=nextLabel;group=create('div');group.className='lab-choice-buttons';
        if(groupLabel){
          group.setAttribute('role','group');group.setAttribute('aria-label',groupLabel);
          const heading=create('span',groupLabel);heading.className='lab-combat-group-name';group.append(heading);
        }
        rows.append(group);
      }
      const button=create('button',option.textContent);
      button.type='button';button.value=option.value;
      button.addEventListener('click',()=>{
        if(select.value===button.value)return;
        select.value=button.value;
        select.dispatchEvent(new Event('change',{bubbles:true}));
      });
      group.append(button);
    }
    sync();
    note.hidden=matches.length>0;
    note.textContent=needle?'No attacks match.':all.find(o=>!o.value)?.textContent||'No choices available.';
  }
  query.addEventListener('input',paint);
  query.addEventListener('keydown',event=>{
    if(event.key==='Enter'){
      event.preventDefault();const buttons=rows.querySelectorAll('button');
      if(buttons.length===1){buttons[0].click();buttons[0].focus();}
    }else if(event.key==='ArrowDown'&&rows.querySelector('button')){
      event.preventDefault();rows.querySelector('button').focus();
    }
  });
  select.addEventListener('change',sync);
  paint();
  return paint;
}
const page=typeof document==='undefined'?null:document.querySelector('[data-formation-matchup]');
if(page)init(page);
function init(form){
  if(location.hash.startsWith('#matchup=')){location.replace(location.pathname+'?view=single'+location.hash);return;}
  const el=s=>form.querySelector(s), field=k=>form.elements.namedItem(k);
  const combatPickers=new Map([...form.querySelectorAll('[data-lab-combat-picker] select')].map(control=>[control,installMatchupCombatPicker(control)]));
  const repaintCombatPicker=control=>combatPickers.get(control)?.();
  const agiPick=el('[data-lab-agi-unit]'),agiResults=el('[data-lab-agi-results]'),agiStart=el('[data-lab-agi-start]');
  const status=el('[data-lab-status]'),board=el('[data-lab-board]'),matchups=el('[data-lab-matchups]'),finishers=el('[data-lab-finishers]');
  const a=el('[data-lab-side=a]'),b=el('[data-lab-side=b]'),target=field('target');
  const format=new Intl.NumberFormat('en-US'),dom=(tag,value,cls)=>{const x=document.createElement(tag);if(value!=null)x.textContent=value;if(cls)x.className=cls;return x};
  const append=(p,...nodes)=>{p.append(...nodes);return p};
  const preferredKey='visions-workshop:formation-lab-pair:v1';
  const mapButton=el('[data-lab-open-map]'),resetSetup=el('[data-lab-reset-setup]');
  const matrix=el('[data-lab-matrix]'),threats=el('[data-lab-threats]'),brief=el('[data-lab-focus-brief]');
  let pairRows=[];
  const setupTitle=el('[data-lab-setup-title]'), setups=createFinisherSetups();
  let saved=[],values=null,loadedPair=null,inflight,token=0;
  const liveValue='live',liveName='Follow Current Formation';
  const pairPick=select=>select.value===liveValue?{live:true}:saved[Number(select.value)-1];
  const pinKey=row=>row?.live?{live:true}:row?.name??'';
  let lastRequest='';
  const savedChoices=new Map();
  const dialog=el('[data-lab-save-dialog]'),saveQuery=el('[data-lab-save-search]');
  const resultList=el('[data-lab-save-results]'),choiceCount=el('[data-lab-save-count]');
  let activeSaveInput=null;
  const pickerFor=input=>input.closest('[data-lab-saved-picker]');
  const pickerLabel=picker=>picker.firstElementChild.textContent;
  function repaintSaved(input){
    const picker=pickerFor(input),trigger=picker.querySelector('[data-lab-open-saves]');
    const selected=savedChoices.get(input)?.find(row=>row.value===input.value);
    const label=selected?.name||picker.dataset.labEmptyLabel;
    input.dataset.choiceLabel=selected?.name||'';
    trigger.textContent=label;
    trigger.setAttribute('aria-label',pickerLabel(picker)+': '+label);
    picker.querySelector('[data-lab-follow-button]')?.setAttribute('aria-pressed',String(input.value===liveValue));
  }
  function setSavedChoices(input,rows,keep=''){
    savedChoices.set(input,rows);
    input.value=rows.some(row=>row.value===keep)?keep:'';
    repaintSaved(input);
    if(dialog.open&&activeSaveInput===input)paintSavedResults();
  }
  function changeChoice(input,next){
    if(input.value===next)return;
    input.value=next;repaintSaved(input);
    input.dispatchEvent(new Event('change',{bubbles:true}));
  }
  function paintSavedResults(){
    const input=activeSaveInput;if(!input)return;
    const needle=saveQuery.value.trim().toLocaleLowerCase();
    const rows=(savedChoices.get(input)||[]).filter(row=>row.name.toLocaleLowerCase().includes(needle));
    resultList.replaceChildren(...rows.map(row=>{
      const button=dom('button',row.name);button.type='button';
      button.dataset.labSavedValue=row.value;
      button.setAttribute('aria-pressed',String(input.value===row.value));
      return append(dom('li'),button);
    }));
    choiceCount.textContent=rows.length?rows.length+' saved '+(rows.length===1?'formation':'formations'):needle?'No saved formations match that search.':'No saved formations available.';
    el('[data-lab-save-clear]').disabled=!input.value;
  }
  form.addEventListener('click',event=>{
    const pressed=event.target.closest('[data-lab-value]');
    if(pressed){
      const group=pressed.closest('[data-lab-choice-group]'),input=group.querySelector('input');
      if(input.value===pressed.dataset.labValue)return;
      input.value=pressed.dataset.labValue;input.dataset.choiceLabel=pressed.textContent;
      for(const button of group.querySelectorAll('[data-lab-value]'))button.setAttribute('aria-pressed',String(button===pressed));
      input.dispatchEvent(new Event('change',{bubbles:true}));
      return;
    }
    const follow=event.target.closest('[data-lab-follow-button]');
    if(follow){changeChoice(pickerFor(follow).querySelector('input'),liveValue);return;}
    const trigger=event.target.closest('[data-lab-open-saves]');
    if(trigger){
      const picker=pickerFor(trigger);activeSaveInput=picker.querySelector('input');saveQuery.value='';
      el('#lab-save-dialog-title').textContent=pickerLabel(picker);paintSavedResults();
      dialog.showModal();saveQuery.focus();return;
    }
    const savedButton=event.target.closest('[data-lab-saved-value]'),clear=event.target.closest('[data-lab-save-clear]');
    if((savedButton||clear)&&activeSaveInput){
      const input=activeSaveInput;dialog.close();
      changeChoice(input,savedButton?.dataset.labSavedValue||'');
    }else if(event.target.closest('[data-lab-save-close]'))dialog.close();
  });
  saveQuery.addEventListener('input',paintSavedResults);
  saveQuery.addEventListener('keydown',event=>{
    if(event.key==='Enter'&&resultList.children.length===1){
      event.preventDefault();resultList.querySelector('button').click();
    }else if(event.key==='ArrowDown'&&resultList.children.length){
      event.preventDefault();resultList.querySelector('button').focus();
    }
  });
  dialog.addEventListener('close',()=>{
    if(dialog.open)return;
    if(activeSaveInput)pickerFor(activeSaveInput).querySelector('[data-lab-open-saves]').focus();
    activeSaveInput=null;
  });
  const checked=k=>field(k).checked;
  const value=k=>Math.min(Number(field(k).max),Math.max(Number(field(k).min),Number(field(k).value)||0));
  function options(extra=false){
    return {hit:value('hit'),damage:value('damage'),facing:field('facing').value,rank:field('rank').value,defenses:checked('defenses'),
      ...(extra?{typeLinks:value('typeLinks'),elementLinks:value('elementLinks'),skipBarrier:checked('skipBarrier'),skipReraise:checked('skipReraise'),skipCourage:checked('skipCourage')}:{})};
  }
  function showTargetSetup(){
    const key=target.value,[side,slot]=key.split(':');
    const unit=values?.[side]?.find(unit=>String(unit.slot)===slot);
    setupTitle.textContent=unit?'Win condition vs. '+unit.name:'Win condition';
    const settings=setups.read(key);
    for(const name of finisherChainFields)field(name).value=String(settings[name]);
    for(const name of finisherDefenseFields)field(name).checked=settings[name];
    paintSetupSummary(settings);fillAgiCheck();
  }
  let agiPair='';
  function paintAgiCheck(){
    const [side,slot]=target.value.split(':');
    const opposition=values?.[side]?.find(unit=>String(unit.slot)===slot);
    const unit=values?.[side==='a'?'b':'a']?.find(row=>String(row.slot)===agiPick.value);
    const pair=target.value+':'+(unit?.id??'')+':'+agiPick.value+':'+(opposition?.id??'');
    if(pair!==agiPair){agiStart.value='0';agiPair=pair;}
    const input=agiStart.valueAsNumber;
    const timing=openingBreakpointStrip(unit,opposition,input);
    if(!timing){agiResults.textContent='Exact build AGI is unavailable for this pair.';return;}
    const {base,next,whatIf,horizon}=timing;
    const outcome=report=>{
      if(report.opens==='tie')return 'Opening tie: same tick, CT and AGI.';
      const name=report.opens==='selected'?unit.name:opposition.name;
      if(report.first!==report.opposingFirst)return name+' acts first.';
      return name+' acts first on the same tick ('+
        (Math.abs(report.firstCt-report.opposingFirstCt)>1e-9?'higher CT':'higher AGI at equal CT')+').';
    };
    const stripe=dom('div',null,'lab-opening-strip');
    const axis=dom('div',null,'lab-opening-axis');
    axis.setAttribute('aria-hidden','true');
    axis.append(append(dom('span',null,'lab-opening-axis-scale'),dom('span','Tick 0'),dom('span','Tick '+format.format(horizon))));
    const lane=(u,tick,ct,kind)=>{
      const row=dom('div',null,'lab-opening-lane');
      const track=dom('div',null,'lab-opening-track');
      track.setAttribute('aria-hidden','true');
      const marker=dom('span',null,'lab-opening-marker lab-opening-'+kind);
      marker.style.insetInlineStart=(100*tick/horizon)+'%';
      track.append(marker);
      row.append(dom('span',u.name+' · '+format.format(u.stats.spd)+' AGI'),track,
        dom('strong','Tick '+format.format(tick)+' · '+format.format(ct)+' CT'));
      return row;
    };
    stripe.append(axis,lane(unit,base.first,base.firstCt,'actor'),lane(opposition,base.opposingFirst,base.opposingFirstCt,'opponent'));
    if(next)stripe.append(lane({name:unit.name+' (breakpoint)',stats:{spd:next.agi}},next.tick,next.ct,'breakpoint'));
    if(whatIf)stripe.append(lane({name:unit.name+' (starting CT)',stats:unit.stats},whatIf.first,whatIf.firstCt,'alternate'));
    const explanation=next?'+'+format.format(next.delta)+' AGI → '+format.format(next.agi)+' AGI at tick '+format.format(next.tick)+
      ' · '+next.outcomes.join(' · '):'No higher opening breakpoint through 999 AGI.';
    agiResults.replaceChildren(dom('p',outcome(base),'lab-opening-verdict'),stripe,
      append(dom('p'),dom('strong','Next AGI breakpoint: '),dom('span',explanation)),
      ...(whatIf?[dom('p','What if '+unit.name+' starts with '+format.format(input)+' CT? '+outcome(whatIf),'formation-matchup-note')]:[]));
  }
  agiStart.addEventListener('input',paintAgiCheck);
  function fillAgiCheck(){
    const side=target.value.split(':')[0],old=agiPick.value;
    const picks=(values?.[side==='a'?'b':'a']??[]).map(unit=>new Option(unit.name+' · slot '+unit.slot,String(unit.slot)));
    agiPick.replaceChildren(...picks);
    if(picks.some(row=>row.value===old))agiPick.value=old;
    repaintCombatPicker(agiPick);
    paintAgiCheck();
  }
  agiPick.addEventListener('change',paintAgiCheck);
  function paintSetupSummary(settings){
    const tags=[settings.typeLinks&&settings.typeLinks+' type',settings.elementLinks&&settings.elementLinks+' element',settings.skipBarrier&&'barrier broken',settings.skipReraise&&'Reraise removed',settings.skipCourage&&'Courage removed'].filter(Boolean);
    el('[data-lab-setup-summary]').textContent='Starting chains and defenses · '+(tags.join(', ')||'unchanged');
  }
  function rememberTargetSetup(){
    if(!finisherChainFields.every(name=>field(name).validity.valid))return;
    setups.save(target.value,Object.fromEntries([
      ...finisherChainFields.map(name=>[name,value(name)]),
      ...finisherDefenseFields.map(name=>[name,checked(name)])
    ]));
  }
  function getSaved(){
    try{return formationSnapshots(localStorage.getItem(formationTemplateKey));}catch{return [];}
  }
  function fill(){
    const last=[a,b].map(x=>pinKey(pairPick(x)));
    try{if(!last[0]&&!last[1]){const p=JSON.parse(sessionStorage.getItem(preferredKey)||'[]');if(Array.isArray(p))for(let i=0;i<2;i++)last[i]=p[i]||'';}}catch{}
    saved=getSaved();
    const choices=saved.map((row,index)=>({name:row.name,value:String(index+1)}));
    for(const [i,input] of [a,b].entries()){
      const idx=saved.findIndex(row=>row.name===last[i]);
      if(last[i]?.live){
        setSavedChoices(input,choices);
        input.value=liveValue;repaintSaved(input);
      }else setSavedChoices(input,choices,idx<0?'':String(idx+1));
    }
  }
  function name(unit){
    const label=dom('span',unit.name);if(!unit.portrait)return label;
    const img=dom('img');img.src=unit.portrait;img.alt='';img.width=36;img.height=36;
    return append(dom('span',null,'formation-matchup-name'),img,label);
  }
  function stats(unit){
    return ['hp','hit','avd','spd'].flatMap((k,i)=>Number.isFinite(unit.stats[k])?[format.format(unit.stats[k])+' '+['HP','Accuracy','Evasion','AGI'][i]]:[]).join(' · ');
  }
  function hitLabel(hit){
    if(!hit)return 'Hit chance unavailable';
    if(hit.kind==='guaranteed')return 'Guaranteed Hit';
    return '≈'+hit.value+'% hit · '+(hit.extra===null?'goal unavailable':hit.extra?'+'+format.format(hit.extra)+' Accuracy needed':'Accuracy goal met');
  }
  function strongest(list,opts){return list.toSorted((p,q)=>compareMatchupMoves(p,q,opts))[0];}
  const conditionMoveKey=(unit,move)=>JSON.stringify([unit.slot,unit.id,swapMoveKey(move)]);
  const listMoves=(unit,opponent,opts,focus='')=>unit.moves.map(move=>matchupMove(unit,opponent,move,focus?
    {...opts,conditionValues:setups.readConditions(focus,conditionMoveKey(unit,move))}:opts)).filter(Boolean);
  function metrics(row){
    const expected=expectedMatchupDamage(row);
    const entries=[['Damage on hit',format.format(row.damage)],['Hit chance',row.hit?.kind==='guaranteed'?'Guaranteed':Number.isFinite(row.hit?.value)?'≈'+row.hit.value+'%':'—'],
      ['Hit-adjusted damage (no Crit)',expected===null?'—':format.format(Math.round(expected))]];
    return append(dom('dl',null,'formation-matchup-metrics'),...entries.map(([label,val])=>append(dom('div'),dom('dt',label),dom('dd',val))));
  }
  function signals(row,opts){
    const items=[];
    if(row.assumptions.length)items.push(['Forecast has assumptions','caution']);
    if(row.cap)items.push(['Capped hit','']);
    if(row.hp!==null&&row.damage>=row.hp)items.push([row.survival.length?'Max HP reached · '+row.survival.join(' / ')+' may prevent KO':'Reaches max HP on hit',row.survival.length?'caution':'met']);
    else if(row.survival.length)items.push([row.survival.join(' / ')+' active','caution']);
    if(row.damage>=opts.damage)items.push([row.assumptions.length?'Estimated to meet damage goal':'Damage goal met','met']);
    if(!Number.isFinite(row.hit?.value))items.push(['Hit chance unavailable','caution']);
    else if(row.hit.value<opts.hit)items.push([row.hit.extra===null?'Hit goal unavailable':row.hit.extra?'+'+format.format(row.hit.extra)+' Accuracy needed':'Below hit goal','caution']);
    else items.push(['Hit goal met','met']);
    return append(dom('div',null,'formation-matchup-signals'),...items.map(([label,tone])=>dom('span',label,tone)));
  }
  const pairName=key=>loadedPair?.pair[key==='a'?0:1].name??'Formation '+key.toUpperCase();
  function focusDefender(side,unit){
    target.value=unitKey(side,unit);repaintCombatPicker(target);showTargetSetup();renderFinishers();
    setupTitle.focus({preventScroll:true});setupTitle.closest('section').scrollIntoView({block:'start'});
  }
  function briefCard(title,row,opts,{showTarget=false}={}){
    const card=append(dom('article',null,'lab-decision'),dom('h3',title));
    if(!row)return append(card,dom('p','No modeled damage for this comparison.'));
    const g=matchupGoalState(row,opts);
    card.append(dom('strong',row.attacker.name+' · '+row.move.name),
      ...(showTarget?[dom('p','vs. '+row.defender.name)]:[]));
    const parts=[format.format(row.damage)+' on hit',g.chance===null?'hit chance unknown':row.hit?.kind==='guaranteed'?'Guaranteed Hit':'≈'+g.chance+'% hit'];
    card.append(dom('p',parts.join(' · ')));
    const blockers=[];
    if(g.damageGap)blockers.push(format.format(g.damageGap)+' short of '+format.format(opts.damage)+' damage goal');
    if(g.accuracyGap>0)blockers.push('+'+format.format(g.accuracyGap)+' Accuracy for '+opts.hit+'% hit');
    else if(g.chance===null)blockers.push('Cannot check '+opts.hit+'% hit goal');
    else if(g.chance<opts.hit)blockers.push('Below '+opts.hit+'% hit goal');
    if(g.meetsBoth)blockers.push('Meets both set goals in the model');
    if(g.koOnHit)blockers.push('Reaches target max HP on hit');
    else if(g.hpGap===0&&g.survival.length)blockers.push(g.survival.join(' / ')+' may prevent a KO');
    else if(g.hpGap>0)blockers.push(format.format(g.hpGap)+' below target max HP');
    else if(g.hpGap===null)blockers.push('Target max HP unknown');
    if(g.chance===0)blockers.push('No hit at current Accuracy');
    if(row.assumptions?.length)blockers.push('Forecast has assumptions');
    card.append(append(dom('ul'),...blockers.map(text=>dom('li',text))));
    return card;
  }
  function allPairs(opts){
    pairRows=[];threats.replaceChildren();
    for(const [from,to] of [['a','b'],['b','a']]){
      const direction=[];
      for(const attacker of values[from])for(const defender of values[to]){
        const rows=listMoves(attacker,defender,opts).map(row=>({...row,attacker,defender}));
        direction.push({attacker,defender,rows});
      }
      pairRows.push({from,to,direction});
      const top=direction.flatMap(x=>x.rows).sort((p,q)=>rankMatchupGoal(p,q,opts,'threat'))[0];
      const card=briefCard(pairName(from)+' → '+pairName(to),top,opts,{showTarget:true});
      if(top){
        const control=dom('button','Inspect '+top.defender.name);control.type='button';
        control.addEventListener('click',()=>focusDefender(to,top.defender));card.append(control);
      }
      threats.append(card);
    }
    if(matrix.open)paintMatrix(opts);else matchups.replaceChildren();
  }
  function paintMatrix(opts){
    matchups.replaceChildren();
    for(const {from,to,direction} of pairRows){
      const group=append(dom('section'),dom('h3',pairName(from)+' → '+pairName(to)));
      for(const attacker of values[from]){
        const card=append(dom('article',null,'formation-matchup-unit'),append(dom('h4'),name(attacker)));
        for(const {defender,rows} of direction.filter(pair=>pair.attacker===attacker)){
          const best=strongest(rows,opts);
          const controls=dom('button','Inspect target','formation-matchup-compare');controls.type='button';
          controls.setAttribute('aria-label','Inspect target '+defender.name);
          controls.addEventListener('click',()=>focusDefender(to,defender));
          const row=append(dom('div',null,'formation-matchup-line'),append(dom('div',null,'formation-matchup-linehead'),name(defender),controls));
          if(best)row.append(dom('strong',best.move.name,'formation-matchup-move'),metrics(best),signals(best,opts));
          else row.append(dom('p','No modeled damaging action'));
          card.append(row);
        }
        group.append(card);
      }
      matchups.append(group);
    }
  }
  matrix.addEventListener('toggle',()=>{if(matrix.open&&values&&pairRows.length)paintMatrix(options());});
  function paintFocus(rows,opts){
    const sorted=rows.filter(row=>Number.isFinite(row.damage)&&Number.isFinite(row.hit?.value)&&row.hit.value>0&&
      !row.damageState?.missing?.length).toSorted((a,b)=>rankMatchupGoal(a,b,opts));
    const first=sorted[0];
    const next=first&&!matchupGoalState(first,opts).meetsBoth?
      sorted.find(row=>row!==first&&matchupGoalState(row,opts).possibleHit&&row.damage>=opts.damage):null;
    if(!first&&rows.length){
      brief.replaceChildren(append(dom('article',null,'lab-decision'),dom('h3','No reliable recommendation'),
        dom('p','See the full comparison for actions with unknown hit chance, unresolved conditions, or no chance to hit.')));
      return;
    }
    brief.replaceChildren(briefCard(first&&matchupGoalState(first,opts).meetsBoth?'Meets both modeled goals':'Closest modeled option',first,opts));
    if(next)brief.append(briefCard('Damage meets goal, Accuracy still needed',next,opts));
  }
  function renderOpeners(units,defender,opts){
    const parent=el('[data-lab-openers]');
    const removals=new Map([['barrier','Barrier Break'],['reraise','Remove Reraise'],['courage','Remove Courage'],['dispel','Dispel All Buffs']]);
    const rows=[];
    for(const unit of units)for(const move of unit.moves){
      const effects=[...new Set((move.removals??[]).filter(r=>r.operation!=='seal'&&removals.has(r.effect)).map(r=>removals.get(r.effect)+(r.conditional?' (conditional)':'')))];
      if(!effects.length)continue;
      const chance=matchupMove(unit,defender,move,opts)?.hit;
      rows.push(append(dom('li'),dom('strong',unit.name+' · '+move.name),dom('span',effects.join(' · ')+(chance?' · '+hitLabel(chance):''))));
    }
    if(rows.length)parent.replaceChildren(append(dom('details'),dom('summary','Setup attacks found in this formation'),append(dom('ul'),...rows),dom('p','These are candidates, not a simulated sequence. Check scope, hit requirements and timing before marking a defense removed. Follow-ups are not applied automatically.')));
    else parent.replaceChildren();
  }
  function renderFinishers(){
    if(!values||!form.checkValidity())return;
    const [to,slot]=target.value.split(':'),from=to==='a'?'b':'a';
    const defender=values[to]?.find(u=>String(u.slot)===slot);
    if(!defender)return;
    const opts=options(true),focus=target.value;finishers.replaceChildren();
    paintSetupSummary(opts);
    const targetStats=stats(defender);
    if(targetStats)finishers.append(dom('p',defender.name+' · '+targetStats,'formation-matchup-note'));
    renderOpeners(values[from],defender,opts);
    const reports=values[from].map(attacker=>[attacker,listMoves(attacker,defender,opts,focus).map(row=>({...row,attacker,defender}))]);
    const focusedRows=reports.flatMap(([,rows])=>rows);
    paintFocus(focusedRows,opts);
    for(const [attacker,rows] of reports){
      rows.sort((a,b)=>compareMatchupMoves(a,b,opts));
      const box=append(dom('section',null,'formation-matchup-unit'),append(dom('h3'),name(attacker)));
      if(!rows.length){box.append(dom('p','No supported equipped attack found.'));finishers.append(box);continue;}
      const more=rows.length>3?append(dom('details',null,'formation-matchup-more'),dom('summary','Show '+(rows.length-3)+' more attacks')):null;
      for(const [i,initial] of rows.entries()){
        const moveKey=conditionMoveKey(attacker,initial.move);
        const summary=append(dom('summary'),dom('strong',initial.move.name));
        const changes=dom('div',null,'formation-matchup-forecast-details');
        const line=append(dom('details',null,'formation-matchup-attack'),summary);
        line.dataset.labMove=moveKey;
        const rules=[...new Map(damageStateFields(initial.move).filter(r=>r.op!=='unverified').map(r=>[r.key,r])).values()];
        const current=()=>setups.readConditions(focus,moveKey);
        let row=initial;
        function paintForecast(){
          summary.replaceChildren(dom('strong',row.move.name),metrics(row),signals(row,opts));
          const primary=row.hp!==null&&row.damage>=row.hp
            ? row.survival.length?'At least max HP on hit, but '+row.survival.join(' and ')+' may prevent the KO.':'Reaches projected max HP on hit. Positioning, reactions, and unmodeled effects can change the outcome.'
            : row.hp!==null?format.format(row.hp-row.damage)+' projected HP remains before survival effects.':'Target max HP unavailable.';
          changes.replaceChildren(dom('p',primary),dom('p',hitLabel(row.hit)));
          if(rules.length){
            const picked=Object.values(current()).some(v=>v!=='');
            changes.append(dom('p',picked?'Conditional skill power: '+(row.damageState.bonus>=0?'+':'')+row.damageState.bonus+' points.':
              'Conditions unset. This forecast excludes their bonuses.'));
            for(const effect of row.hitListEffects){
              if(effect.value===null)continue;
              const resist=targetCountResDownRules([effect]).length>0;
              changes.append(dom('p',effect.label+': '+effect.value+(effect.dst===8?'%':'')+(resist?' (applied before damage).':' (reference only).')));
            }
          }
          if(row.assumptions.length)changes.append(dom('p','Forecast assumptions: '+row.assumptions.join(' '),'formation-matchup-note'));
          if(!line.open||row.damage>=opts.damage)return;
          const route=minimumChainSetup(row,opts.damage);
          changes.append(dom('p',route?'One modeled route: start this attack at '+route.type+' type / '+route.element+' element chains for '+format.format(route.damage)+' damage on hit. This is a required setup, not a claim the team can reach it before the target acts.':
            'The goal is out of reach for this attack with the current defenses and chain limits. Try a different finisher or change the setup.'));
        }
        if(rules.length){
          const controls=append(dom('fieldset'),dom('legend','Ability conditions'));
          const layout=dom('div',null,'formation-matchup-goals');
          for(const rule of rules){
            const label=append(dom('label'),dom('span',rule.label)),control=dom(rule.options?'select':'input');
            if(rule.options){
              control.append(new Option('Not set',''),new Option('None of these','none'));
              for(const item of rule.options)control.append(new Option(
                (rule.options.every(other=>other.side===item.side)?'':item.side==='caster'?'Caster: ':'Enemy: ')+item.label,item.id));
            }else{
              control.type='number';control.min=String(rule.minimum??0);control.max=String(rule.max);
              control.step=rule.op==='percent'?'any':'1';control.inputMode=rule.op==='percent'?'decimal':'numeric';
              control.placeholder='Not set';
            }
            control.value=current()[rule.key]??'';
            control.addEventListener('change',event=>{
              event.stopPropagation();
              if(!control.checkValidity())control.value='';
              setups.saveCondition(focus,moveKey,rule.key,control.value);
              row=matchupMove(attacker,defender,initial.move,{...opts,conditionValues:current()});
              const idx=focusedRows.findIndex(r=>r.attacker===attacker&&conditionMoveKey(attacker,r.move)===moveKey);
              if(idx>=0)focusedRows[idx]={...row,attacker,defender};
              paintForecast();paintFocus(focusedRows,opts);
            });
            label.append(control);
            if(rule.help)label.append(dom('small',rule.help));
            layout.append(label);
          }
          controls.append(layout);line.append(controls);
        }
        line.append(changes);
        paintForecast();
        line.addEventListener('toggle',()=>{if(line.open)paintForecast();});
        (i<3?box:more).append(line);
      }
      if(more)box.append(more);
      finishers.append(box);
    }
  }
  const swap=Object.fromEntries(['side','variant','load','status','picks','target','offense','defense','report','search-slot','search-target','search-goal','search-move','search-incoming','search-load','search-status','search-result','search-source','search-query','search-page','search-reserve','search-field'].map(key=>[key,el('[data-lab-swap-'+key+']')]));
  let swapRun=null, swapReady=null, searchRun=null, searchCandidates=null, sweepRun=null, sweepRows=null;
  const sweep={picks:[...form.querySelectorAll('[data-lab-sweep-slot]')],run:el('[data-lab-sweep-run]'),
    status:el('[data-lab-sweep-status]'),results:el('[data-lab-sweep-results]')};
  const swapLocks=()=>[...document.querySelectorAll('[data-lab-swap-lock]:checked')].map(input=>input.value);
  const catalogPool=()=>swap['search-source'].value==='catalog';
  const updateSwapPool=()=>{
    el('[data-lab-swap-catalog-controls]').hidden=!catalogPool();
    el('[data-lab-swap-catalog-note]').hidden=!catalogPool();
    clearSearch();
  };
  const swapRequest=(savedBuild,view,mode,signal,extra={})=>{
    const params=new URLSearchParams(savedBuild.search);
    params.delete('style');params.set('view',view);params.set('mode',mode);
    for(const [key,value] of Object.entries(extra))params.set(key,String(value));
    return fetch('/party-formation?'+params,{signal}).then(async response=>{
      const data=await response.json();
      if(!response.ok)throw Error(data.details?.[0]||data.error||'The Formation could not be validated.');
      return data;
    });
  };
  function resetSwap(){
    clearSweep();
    swapRun?.abort();swapRun=null;swapReady=null;swap.picks.hidden=true;swap.report.replaceChildren();
    swap.status.textContent='';
    swap.load.disabled=!loadedPair||!swap.variant.value;
  }
  function fillSwap(){
    const old=swap.variant.dataset.choiceLabel;
    const baseline=loadedPair?.pair[swap.side.value==='a'?0:1];
    const choices=saved.flatMap((row,i)=>row.name!==baseline?.name?[{name:row.name,value:String(i+1)}]:[]);
    setSavedChoices(swap.variant,choices,choices.find(choice=>choice.name===old)?.value);
    resetSwap();fillSearch();fillSweep();
  }
  function paintSwap(){
    if(!swapReady)return;
    const {before,after,opponents}=swapReady,opponent=opponents.find(unit=>String(unit.slot)===swap.target.value);
    if(!opponent)return;
    const {offense,defense}=compareFixedLoadoutMoves(before,after,opponent,swap.offense.value,swap.defense.value,options());
    const print=n=>n==null?'—':format.format(n);
    const percent=n=>n==null?'—':format.format(n)+'%';
    const box=(label,rows)=>{
      const section=append(dom('section',null,'lab-swap-result'),dom('h3',label));
      if(!rows?.every(Boolean)||!rows){section.append(dom('p','No shared supported forecast for this direction.'));return section;}
      const [base,variant]=rows;
      const table=dom('table');
      table.append(append(dom('thead'),append(dom('tr'),...['Metric','Baseline','Variant','Change'].map(value=>{
        const th=dom('th',value);th.scope='col';return th;
      }))));
      const entries=[['Damage on hit',base.damage,variant.damage,print,''],
        ['Hit chance',base.hit?.value,variant.hit?.value,percent,' pp'],
        ['Hit-adjusted damage (no Crit)',expectedMatchupDamage(base),expectedMatchupDamage(variant),print,''],
        ...(label.startsWith('Incoming')?[['Target max HP',base.hp,variant.hp,print,'']]:[])];
      const chart=dom('figure',null,'workshop-paired-chart');
      chart.append(dom('figcaption','Baseline vs. variant'));
      const bars=dom('ul',null,'workshop-chart-rows');
      for(const [name,a,b,fmt,suffix] of entries){
        const pair=swapChartPair(a,b,suffix===' pp'?100:null);
        if(!pair)continue;
        const group=append(dom('li',null,'workshop-chart-category'),dom('h4',name));
        for(const [i,value] of pair.values.entries()){
          const line=dom('div',null,'workshop-chart-series');
          line.dataset.chartSeries=i?'current':'baseline';
          const meter=dom('meter');
          meter.min=0;meter.max=pair.max;meter.value=value;meter.setAttribute('aria-hidden','true');
          line.append(dom('span',i?'Variant':'Baseline'),meter,dom('strong',fmt(value)));
          group.append(line);
        }
        bars.append(group);
      }
      if(bars.childElementCount){chart.append(bars);section.append(chart);}
      table.append(append(dom('tbody'),...entries.map(([name,a,b,fmt,suffix])=>{
        const diff=Number.isFinite(a)&&Number.isFinite(b)?b-a:null;
        const th=dom('th',name);th.scope='row';
        return append(dom('tr'),th,dom('td',fmt(a)),dom('td',fmt(b)),dom('td',diff==null?'—':(diff>0?'+':'')+format.format(diff)+suffix));
      })));
      section.append(table);
      const notes=[...new Set([...base.assumptions,...variant.assumptions])];
      if(notes.length)section.append(dom('p',notes.join(' · '),'formation-matchup-note'));
      if(base.survival.length||variant.survival.length)section.append(dom('p','Survival effects on the target: '+(base.survival.join(', ')||'None modeled')+' → '+(variant.survival.join(', ')||'None modeled')+'.','formation-matchup-note'));
      return section;
    };
    const tempo=fixedSwapTempo(before,after,opponent);
    const tempoCard=dom('section',null,'lab-swap-result lab-swap-tempo');
    if(tempo){
      const [base,variant]=tempo, tick=n=>n==null?'—':'tick '+format.format(n);
      const shift=variant.first-base.first, second=variant.second-base.second;
      const opening=variant.opens==='tie'?'Opening is tied':variant.opens==='selected'?before.name+' opens first':opponent.name+' opens first';
      tempoCard.append(dom('h3','Opening pace · '+base.agi+' → '+variant.agi+' AGI'),
        dom('p',opening+' · '+(shift?Math.abs(shift)+' '+(Math.abs(shift)===1?'tick':'ticks')+' '+(shift<0?'earlier':'later')+' to first turn':'same first-turn tick')+
          ' · '+(second?Math.abs(second)+' '+(Math.abs(second)===1?'tick':'ticks')+' '+(second<0?'earlier':'later')+' to second turn':'same second-turn tick')+(variant.laps?' · Two turns before their first':'')));
      tempoCard.append(append(dom('details'),dom('summary','Timing detail'),dom('p',
        before.name+': '+tick(base.first)+' / '+tick(base.second)+' → '+tick(variant.first)+' / '+tick(variant.second)+
        ' · '+opponent.name+': '+tick(variant.opposingFirst)+' / '+tick(variant.opposingSecond)+'.'),
        dom('p','Two-unit CT projection from 0 CT. Both spend 100 CT each turn; no status, casts, AP, buffs, positioning or other units modeled.','formation-matchup-note')));
      const goalLine=(goal,label)=>{
        const threshold=minimumOpeningAgi(variant.agi,opponent.stats.spd,goal);
        return dom('p',label+' · '+(threshold?threshold.delta?'+'+format.format(threshold.delta)+' AGI → '+format.format(threshold.agi)+
          ' total ('+tick(threshold.tick)+')':'Already met at '+format.format(variant.agi)+' AGI':'Not reachable by raising AGI to 999.'));
      };
      tempoCard.append(goalLine('before','Act before '+opponent.name),goalLine('lap','Act twice before '+opponent.name));
    }
    swap.report.replaceChildren(...(tempo?[tempoCard]:[]),box('Outgoing · '+before.name+' → '+opponent.name,offense),box('Incoming · '+opponent.name+' → '+before.name,defense));
  }
  function fillSwapMoves(){
    const state=swapReady;
    if(!state)return;
    const opponent=state.opponents.find(unit=>String(unit.slot)===swap.target.value);
    const opts=options(),fillMoves=(select,moves,fallback)=>{
      const old=select.value;
      select.replaceChildren(...(moves.length?moves.map(move=>new Option(move.name,swapMoveKey(move))):[new Option(fallback,'')]));
      if([...select.options].some(row=>row.value===old))select.value=old;
      select.disabled=!moves.length;
      repaintCombatPicker(select);
    };
    fillMoves(swap.offense,state.before.moves.filter(move=>{
      const other=fixedMove(state.after,swapMoveKey(move));
      return other&&matchupMove(state.before,opponent,move,opts)&&matchupMove(state.after,opponent,other,opts);
    }),'No shared attacks');
    fillMoves(swap.defense,opponent.moves.filter(move=>matchupMove(opponent,state.before,move,opts)&&matchupMove(opponent,state.after,move,opts)),'No supported attacks');
    paintSwap();clearSweep();
  }
  swap.side.addEventListener('change',fillSwap);
  swap.variant.addEventListener('change',resetSwap);
  swap.target.addEventListener('change',fillSwapMoves);
  for(const select of [swap.offense,swap.defense])select.addEventListener('change',()=>{paintSwap();clearSweep();});
  swap.load.addEventListener('click',async()=>{
    if(!loadedPair||!values)return;
    const side=swap.side.value,candidate=saved[Number(swap.variant.value)-1],baseline=loadedPair.pair[side==='a'?0:1];
    if(!candidate||baseline===candidate)return;
    resetSwap();
    const run=new AbortController();swapRun=run;swap.load.disabled=true;
    const {signal}=run,{mode}=loadedPair;
    try{
      swap.status.textContent='Validating both saved loadouts…';
      const [left,right]=await Promise.all([baseline,candidate].map(row=>swapRequest(row,'party-export',mode,signal)));
      const change=validateSingleLoadoutSwap(left,right,baseline.search,candidate.search);
      const validation={inspect:change.slot,'trial-field':change.field};
      const [baseCheck,variantCheck,report]=await Promise.all([
        swapRequest(baseline,'catalog-trial',mode,signal,validation),
        swapRequest(candidate,'catalog-trial',mode,signal,validation),
        swapRequest(candidate,'damage-inputs',mode,signal)
      ]);
      if(swapRun!==run)return;
      const problem=[...baseCheck.errors,...variantCheck.errors][0];if(problem)throw Error(problem);
      const before=values[side].find(unit=>unit.slot===change.slot),after=report.attackers?.find(unit=>unit.slot===change.slot);
      const from=baseCheck.slots.find(unit=>unit.number===change.slot)?.items[change.field];
      const to=variantCheck.slots.find(unit=>unit.number===change.slot)?.items[change.field];
      if(!before||!after||before.id!==after.id||!from||!to||before.approximateLoadout||after.approximateLoadout)
        throw Error('The replacement slot could not be resolved by Formation Builder.');
      const opponents=values[side==='a'?'b':'a'];
      swapReady={before,after,opponents};
      swap.target.replaceChildren(...opponents.map(unit=>new Option(unit.name+' · slot '+unit.slot,String(unit.slot))));
      repaintCombatPicker(swap.target);
      swap.status.textContent='Validated '+before.name+' · '+change.label+': '+from+' → '+to+'.';
      swap.picks.hidden=false;fillSwapMoves();
    }catch(error){
      if(swapRun===run&&error.name!=='AbortError')swap.status.textContent=error.message;
    }finally{if(swapRun===run){swapRun=null;swap.load.disabled=false;}}
  });
  function clearSearch(){
    searchRun?.abort();searchRun=null;searchCandidates=null;
    swap['search-status'].textContent='';swap['search-result'].replaceChildren();
    swap['search-load'].disabled=!loadedPair||!swap['search-move'].value||
      (swap['search-goal'].value==='sequence'&&!swap['search-incoming'].value)||(!catalogPool()&&saved.length<2)||swapLocks().length===Object.keys(swapFields).length;
  }
  function fillSearchMoves(){
    const side=swap.side.value,defense=swap['search-goal'].value==='survive';
    const unit=values?.[side]?.find(row=>String(row.slot)===swap['search-slot'].value);
    const opponent=values?.[side==='a'?'b':'a']?.find(row=>String(row.slot)===swap['search-target'].value);
    const source=defense?opponent:unit,opts=options(),old=swap['search-move'].value;
    const choices=unit&&opponent?source.moves.filter(move=>matchupMove(source,defense?unit:opponent,move,opts))
      .map(move=>new Option(move.name,swapMoveKey(move))):[];
    swap['search-move'].replaceChildren(...(choices.length?choices:[new Option('No modeled attack','')]));
    if(choices.some(choice=>choice.value===old))swap['search-move'].value=old;
    repaintCombatPicker(swap['search-move']);
    const incoming=swap['search-incoming'],oldIncoming=incoming.value;
    incoming.closest('[data-lab-combat-picker]').hidden=swap['search-goal'].value!=='sequence';
    const incomingChoices=unit&&opponent?opponent.moves.filter(move=>matchupMove(opponent,unit,move,opts))
      .map(move=>new Option(move.name,swapMoveKey(move))):[];
    incoming.replaceChildren(...(incomingChoices.length?incomingChoices:[new Option('No modeled attack','')]));
    if(incomingChoices.some(choice=>choice.value===oldIncoming))incoming.value=oldIncoming;
    repaintCombatPicker(incoming);
    clearSearch();
  }
  function fillSearch(){
    const side=swap.side.value;
    for(const [s,rows] of [[swap['search-slot'],values?.[side]],[swap['search-target'],values?.[side==='a'?'b':'a']]]){
      const old=s.value;
      s.replaceChildren(...(rows??[]).map(unit=>new Option(unit.name+' · slot '+unit.slot,String(unit.slot))));
      if([...s.options].some(row=>row.value===old))s.value=old;
      repaintCombatPicker(s);
    }
    fillSearchMoves();
  }
  function paintSearch(){
    if(!searchCandidates)return;
    const {before,opponent,goal,move,incoming,rows,rejected,failed,catalog}=searchCandidates,opts=options(),defense=goal==='survive';
    if(goal==='sequence'){
      paintSequenceSearch(before,opponent,move,incoming,rows,{rejected,failed,catalog},opts);
      return;
    }
    const base=defense?matchupMove(opponent,before,move,opts):matchupMove(before,opponent,move,opts);
    const matches=rows.flatMap(({candidate,from,to,field,after})=>{
      const otherMove=defense?move:fixedMove(after,swapMoveKey(move));
      const variant=otherMove&&(defense?matchupMove(opponent,after,move,opts):matchupMove(after,opponent,otherMove,opts));
      const result=fixedSwapThreshold(base,variant,goal,opts.hit);
      return result?[{candidate,from,to,field,result,base,variant}]:[];
    }).sort((a,b)=>b.result.margin-a.result.margin||a.to.localeCompare(b.to));
    const cannotCompare=rows.filter(({after})=>!defense&&!fixedMove(after,swapMoveKey(move))).length;
    const scope=catalog?'Catalog page '+catalog.page+'/'+catalog.pages+' · '+catalog.items.length+' of '+catalog.total+' candidates this page'+
      (catalog.reservedCount?' · '+catalog.reservedCount+' reserved placements excluded':'')+' · ':'';
    swap['search-status'].textContent=scope+rows.length+' valid one-slot swaps · '+matches.length+' cross the threshold'+
      (cannotCompare?' · '+cannotCompare+' lose the fixed move':'')+(rejected?' · '+rejected+' not comparable or invalid':'')+
      (failed?' · '+failed+' could not load':'')+(failed?'. Results incomplete.':'.');
    if(!matches.length){
      swap['search-result'].replaceChildren(dom('p',!rows.length?(catalog?'No comparable replacements on this catalog page. Check the filter or slot locks.':'Save a copy with one unlocked equipment, Esper or Vision Card replacement to search.'):
        'No swap in this search crosses the threshold for the fixed attack.','formation-matchup-note'));
      return;
    }
    const list=dom('ul',null,'lab-swap-hits');
    for(const {candidate,from,to,field,result,base,variant} of matches){
      const notes=[...new Set([...base.assumptions,...variant.assumptions])];
      const detail=append(dom('details'),dom('summary','Forecast details'),dom('p',
        candidate.name+' · '+format.format(base.damage)+' → '+format.format(variant.damage)+' damage on hit'+
        (notes.length?' · '+notes.join(' · '):'')+'.'));
      list.append(append(dom('li'),dom('strong',field+': '+from+' → '+to),dom('span',result.headline),detail));
    }
    swap['search-result'].replaceChildren(list);
  }
  function scenarioFor(unit,opponent,outgoing,incoming,opts){
    if(unit.approximateLoadout||opponent.approximateLoadout)return simultaneousLabGoals(null,null,null,opts.hit);
    const tempo=fixedSwapTempo(unit,unit,opponent)?.[0];
    const out=outgoing&&matchupMove(unit,opponent,outgoing,opts),inc=incoming&&matchupMove(opponent,unit,incoming,opts);
    return simultaneousLabGoals(tempo,inc,out,opts.hit);
  }
  function selectedSweepSaves(){
    const indices=[...new Set(sweep.picks.map(pick=>Number(pick.value)).filter(Number.isInteger))].filter(index=>index>0);
    const unique=new Map();
    for(const index of indices){
      const row=saved[index-1];
      if(row&&!unique.has(row.search))unique.set(row.search,row);
    }
    return [...unique.values()];
  }
  function clearSweep(){
    sweepRun?.abort();sweepRun=null;sweepRows=null;
    sweep.status.textContent='';sweep.results.replaceChildren();
    sweep.run.disabled=!swapReady||!swap.offense.value||!swap.defense.value||!selectedSweepSaves().length;
  }
  function fillSweep(){
    const side=swap.side.value,baseline=loadedPair?.pair[side==='a'?0:1];
    for(const pick of sweep.picks){
      const choices=saved.flatMap((row,i)=>row.search===baseline?.search?[]:[{name:row.name,value:String(i+1)}]);
      setSavedChoices(pick,choices);
    }
    clearSweep();
  }
  for(const pick of sweep.picks)pick.addEventListener('change',clearSweep);
  sweep.run.addEventListener('click',async()=>{
    if(!swapReady||!loadedPair)return;
    const requested=selectedSweepSaves(),{before,after,opponents}=swapReady,selected=opponents.find(unit=>String(unit.slot)===swap.target.value),
      outgoing=swap.offense.value,incoming=swap.defense.value;
    if(!requested.length||!selected||!outgoing||!incoming)return;
    clearSweep();
    const run=new AbortController();sweepRun=run;sweep.run.disabled=true;
    sweep.status.textContent='Loading saved matchups…';
    const rows=await Promise.all(requested.map(async record=>{
      try{
        const report=await swapRequest(record,'damage-inputs',loadedPair.mode,run.signal);
        const matches=(report.attackers??[]).filter(unit=>unit.id===selected.id);
        if(matches.length!==1)return {record,issue:matches.length?'More than one copy of '+selected.name:'No '+selected.name+' in this formation'};
        const opponent=matches[0],move=fixedMove(opponent,incoming);
        if(!move)return {record,issue:'The saved '+selected.name+' cannot use the selected incoming attack'};
        return {record,opponent,move,before,after,outgoing};
      }catch{return {record,issue:'Formation could not load'};}
    }));
    if(sweepRun!==run)return;
    sweepRun=null;sweepRows=rows;sweep.run.disabled=false;paintSweep();
  });
  function paintSweep(){
    if(!sweepRows)return;
    const opts=options();
    const rows=sweepRows.map(row=>{
      if(row.issue)return {...row,verdict:'unresolved'};
      const base=scenarioFor(row.before,row.opponent,fixedMove(row.before,row.outgoing),row.move,opts),
        outcome=scenarioFor(row.after,row.opponent,fixedMove(row.after,row.outgoing),row.move,opts);
      return {...row,verdict:outcome.verdict,base,outcome};
    });
    const counts=['fails','unresolved','passes'].map(verdict=>rows.filter(row=>row.verdict===verdict).length);
    sweep.status.textContent=counts[0]+' fail · '+counts[1]+' unresolved · '+counts[2]+' pass. No averages.';
    const list=dom('ul',null,'lab-swap-hits');
    const labels={fails:'Fails',unresolved:'Unresolved',passes:'Passes'};
    for(const row of rows.toSorted((a,b)=>Object.keys(labels).indexOf(a.verdict)-Object.keys(labels).indexOf(b.verdict))){
      const verdict=row.outcome?.tests,misses=verdict&&Object.entries(verdict).flatMap(([key,value])=>value===false?[{
        order:'acts after the opponent',survive:'is KO’d by the hit',response:'response misses the hit chance goal'}[key]]:[]);
      const label=row.issue?row.issue:misses.length?misses.join('; '):describeGoalResult(row.outcome,row.opponent);
      const details=row.base?append(dom('details'),dom('summary','Before / after'),
        dom('p','Baseline: '+describeGoalResult(row.base,row.opponent)+'.'),
        dom('p','Swap: '+describeGoalResult(row.outcome,row.opponent)+'.')):null;
      list.append(append(dom('li'),dom('strong',row.record.name+' · '+labels[row.verdict]),dom('p',label+'.'),...(details?[details]:[])));
    }
    sweep.results.replaceChildren(list);
  }
  function describeGoalResult(result,opponent){
    const before=result.tests.order===null?'Turn order unverified':result.tests.order?'Acts before '+opponent.name:'Acts after '+opponent.name;
    const survives=result.hp===null?'HP after hit unverified':result.hp<=0?'KO’d by the hit':format.format(result.hp)+' HP left';
    const response=result.hit===null?'Response unverified':format.format(result.response)+' damage · '+format.format(result.hit)+'% hit';
    return before+' · '+survives+' · '+response;
  }
  function paintSequenceSearch(before,opponent,move,incoming,rows,{rejected,failed,catalog},opts){
    const base=scenarioFor(before,opponent,move,incoming,opts);
    const evaluated=rows.map(row=>({...row,outcome:scenarioFor(row.after,opponent,
      fixedMove(row.after,swapMoveKey(move)),incoming,opts)}));
    const winners=evaluated.filter(row=>row.outcome.verdict==='passes')
      .sort((a,b)=>b.outcome.response-a.outcome.response||b.outcome.hp-a.outcome.hp||b.outcome.hit-a.outcome.hit||a.to.localeCompare(b.to));
    const none=evaluated.filter(row=>row.outcome.verdict==='unresolved').length;
    const counts=[catalog?'Catalog page '+catalog.page+'/'+catalog.pages+' · '+catalog.items.length+' of '+catalog.total+' candidates':null,winners.length+' meet all three',none?none+' unresolved':null,rejected?rejected+' not comparable or invalid':null,
      failed?failed+' could not load':null].filter(Boolean).join(' · ');
    swap['search-status'].textContent=counts+'.';
    const list=dom('ul',null,'lab-swap-hits');
    for(const row of winners.slice(0,3)){
      const tradeoffs=base.response===null?'':(' · '+(row.outcome.response-base.response>=0?'+':'')+
        format.format(row.outcome.response-base.response)+' response damage vs baseline');
      list.append(append(dom('li'),dom('strong',row.field+': '+row.from+' → '+row.to),
        dom('p',describeGoalResult(row.outcome,opponent)+tradeoffs)));
    }
    swap['search-result'].replaceChildren(dom('p','Baseline: '+describeGoalResult(base,opponent)+'.'),
      ...(winners.length?[list]:[dom('p','No checked replacement is verified to meet all three goals.')]),
      dom('p','Uses opening CT, HP after a landed hit and the fixed response at your hit goal. These are separate forecasts, not an executed sequence.','formation-matchup-note'));
  }
  for(const k of ['search-slot','search-target','search-goal'])swap[k].addEventListener('change',fillSearchMoves);
  for(const k of ['search-move','search-incoming'])swap[k].addEventListener('change',clearSearch);
  swap['search-source'].addEventListener('change',updateSwapPool);
  swap['search-query'].addEventListener('input',()=>{swap['search-page'].value='1';clearSearch();});
  swap['search-page'].addEventListener('change',clearSearch);
  swap['search-field'].addEventListener('change',()=>{swap['search-page'].value='1';clearSearch();});
  swap['search-reserve'].addEventListener('change',()=>{swap['search-page'].value='1';clearSearch();});
  for(const input of document.querySelectorAll('[data-lab-swap-lock]'))input.addEventListener('change',()=>{swap['search-page'].value='1';clearSearch();});
  swap['search-load'].addEventListener('click',async()=>{
    if(!loadedPair||!values)return;
    const side=swap.side.value,baseline=loadedPair.pair[side==='a'?0:1],{mode}=loadedPair;
    const goal=swap['search-goal'].value,before=values[side].find(unit=>String(unit.slot)===swap['search-slot'].value),
      opponent=values[side==='a'?'b':'a'].find(unit=>String(unit.slot)===swap['search-target'].value);
    if(!before||!opponent)return;
    const move=fixedMove(goal==='survive'?opponent:before,swap['search-move'].value);
    const incoming=goal==='sequence'?fixedMove(opponent,swap['search-incoming'].value):null;
    if(!move||(goal==='sequence'&&!incoming))return;
    clearSearch();
    const run=new AbortController();searchRun=run;swap['search-load'].disabled=true;
    const {signal}=run, rows=[];
    let rejected=0,failed=0,catalog=null;
    try{
      const locks=swapLocks(),reserve=swap['search-reserve'].checked;
      swap['search-status'].textContent=catalogPool()?'Finding eligible catalog records…':'Checking saved variants…';
      const left=await swapRequest(baseline,'party-export',mode,signal);
      let candidates=saved.filter(row=>row.search!==baseline.search);
      if(catalogPool()){
        catalog=await swapRequest(baseline,'trial-candidates',mode,signal,{inspect:before.slot,
          'locked-slots':locks.join(','),'reserve-teammates':reserve?'1':'0','trial-field':swap['search-field'].value,
          page:swap['search-page'].value||1,q:swap['search-query'].value});
        swap['search-page'].value=String(catalog.page);
        swap['search-page'].max=String(catalog.pages);
        candidates=catalog.items.map(choice=>({name:choice.name+(choice.profile?' · '+choice.profile:''),choice,
          search:catalogSwapSearch(baseline.search,before.slot,choice)}));
        swap['search-status'].textContent='Checking '+candidates.length+' catalog replacements…';
      }
      const baseChecks=new Map();
      const validate=async candidate=>{
        try{
          const right=await swapRequest(candidate,'party-export',mode,signal);
          let change;
          try{change=validateSingleLoadoutSwap(left,right,baseline.search,candidate.search);}catch{rejected++;return;}
          if(change.slot!==before.slot||locks.includes(change.field)||reserve&&swapUsesReservedGear(left,change)){rejected++;return;}
          const args={inspect:change.slot,'trial-field':change.field};
          if(!baseChecks.has(change.field))baseChecks.set(change.field,swapRequest(baseline,'catalog-trial',mode,signal,args));
          const [baseCheck,trial,forecast]=await Promise.all([baseChecks.get(change.field),
            swapRequest(candidate,'catalog-trial',mode,signal,args),swapRequest(candidate,'damage-inputs',mode,signal)]);
          const after=forecast.attackers?.find(unit=>unit.slot===change.slot);
          const from=baseCheck.slots.find(unit=>unit.number===change.slot)?.items[change.field];
          const to=trial.slots.find(unit=>unit.number===change.slot)?.items[change.field];
          if(!after||after.id!==before.id||after.approximateLoadout||before.approximateLoadout||
            baseCheck.errors.length||trial.errors.length||!from||!to){rejected++;return;}
          rows.push({candidate,from,to:to+(candidate.choice?.profile?' · '+candidate.choice.profile:''),field:change.label,after});
        }catch(error){if(error.name!=='AbortError')failed++;}
      };
      for(let i=0;i<candidates.length&&!signal.aborted;i+=3)await Promise.all(candidates.slice(i,i+3).map(validate));
      if(searchRun!==run)return;
      searchCandidates={before,opponent,goal,move,incoming,rows,rejected,failed,catalog};paintSearch();
    }catch(error){
      if(searchRun===run&&error.name!=='AbortError')swap['search-status'].textContent=error.message;
    }finally{
      if(searchRun===run){searchRun=null;swap['search-load'].disabled=false;}
    }
  });
  function paint(){
    const opts=options();
    el('[data-lab-settings-summary]').textContent=field('mode').dataset.choiceLabel+' · '+field('facing').dataset.choiceLabel+' attack · '+(opts.defenses?'Kit defenses assumed active':'Kit defenses off')+' · Goals: '+format.format(opts.damage)+' damage / '+opts.hit+'% hit · Ranked by '+field('rank').dataset.choiceLabel.toLowerCase();
    const omissions=[...new Set([...values.a,...values.b].flatMap(row=>row.forecastOmissions??[]))];
    const context=el('[data-lab-forecast-omissions]');
    context.hidden=!omissions.length;
    context.textContent=omissions.length?'Excluded from the forecast and Map Browser simulation · '+omissions.join(' · '):'';
    allPairs(opts);renderFinishers();paintSwap();paintSearch();paintSweep();
  }
  async function load(followRefresh=false){
    let liveSearch=null;try{liveSearch=currentFormationSearch(localStorage);}catch{}
    const picks=[a,b].map(pairPick);
    const pair=picks.map(row=>row?.live?(liveSearch?{name:'Current Formation',search:liveSearch,live:true}:null):row);
    const mode=field('mode').value;
    const request=JSON.stringify([mode,...picks.map((row,i)=>[pinKey(row),pair[i]?.search])]);
    if(followRefresh&&request===lastRequest)return;
    const selectedTarget=target.value,[targetSide,targetSlot]=selectedTarget.split(':');
    const oldTargetUnit=values?.[targetSide]?.find(row=>String(row.slot)===targetSlot);
    const openMove=openMatchupMove(finishers,followRefresh);
    const oldMoveIdentity=openMove?JSON.parse(openMove):null;
    const attackerSide=targetSide==='a'?'b':'a';
    const oldMoveAttacker=oldMoveIdentity&&values?.[attackerSide]?.find(row=>row.id===oldMoveIdentity[1]&&row.slot===oldMoveIdentity[0]);
    const index=++token;inflight?.abort();lastRequest=request;
    if(!followRefresh||!values){
      values=null;loadedPair=null;board.hidden=true;
      el('[data-lab-members=a]').replaceChildren();el('[data-lab-members=b]').replaceChildren();
    }
    resetSwap();clearSearch();
    if(mapButton)mapButton.disabled=true;
    try{sessionStorage.setItem(preferredKey,JSON.stringify(picks.map(pinKey)));}catch{}
    if(!pair.every(Boolean)){
      status.textContent=picks.some((row,i)=>row?.live&&!pair[i])?'No current Formation. Build a team in Formation Builder to resume.':'Choose a formation on each side.';
      values=null;loadedPair=null;board.hidden=true;
      el('[data-lab-members=a]').replaceChildren();el('[data-lab-members=b]').replaceChildren();
      return;
    }
    status.textContent='Loading both formations…';inflight=new AbortController();
    try{
      const reports=await Promise.all(pair.map(async(row)=>{
        const params=new URLSearchParams(row.search);params.set('view','damage-inputs');params.set('mode',mode);params.delete('style');
        const r=await fetch('/party-formation?'+params,{signal:inflight.signal});if(!r.ok)throw Error('Formation could not load');
        return r.json();
      }));
      if(index!==token)return;
      values=Object.fromEntries(['a','b'].map((key,i)=>[key,reports[i].attackers??[]]));
      if(!values.a.length||!values.b.length){status.textContent='At least one slot must resolve on each side in this battle mode.';values=null;loadedPair=null;board.hidden=true;return;}
      for(const key of ['a','b']){
        const box=el('[data-lab-members='+key+']');box.replaceChildren();
        for(const u of values[key])box.append(append(dom('p'),name(u),dom('small',stats(u))));
      }
      target.replaceChildren(...['b','a'].map(key=>{
        const g=dom('optgroup');g.label=key.toUpperCase()+' · '+pair[key==='a'?0:1].name;
        g.append(...values[key].map(u=>new Option(u.name+(Number.isFinite(u.stats.hp)?' · '+format.format(u.stats.hp)+' HP':''),unitKey(key,u))));
        return g;
      }));
      const newPair=setups.usePair(pair,mode);
      const followedTarget=followRefresh&&targetSide&&followFormationMember(oldTargetUnit,values[targetSide]??[]);
      if(followedTarget)target.value=unitKey(targetSide,followedTarget);
      else if(!newPair&&[...target.options].some(o=>o.value===selectedTarget))target.value=selectedTarget;
      repaintCombatPicker(target);
      showTargetSetup();
      const unavailable=reports.flatMap((r,i)=>(r.unresolvedSlots??[]).map(n=>['A','B'][i]+' slot '+n));
      status.textContent=unavailable.length?'Unavailable slots: '+unavailable.join(', ')+'.':pair.some(row=>row.live)?'Following Current Formation. Saved teams are unchanged.':'Using all occupied slots from the two saved formations.';
      loadedPair={pair,mode};fillSwap();
      if(mapButton)mapButton.disabled=false;
      board.hidden=false;if(form.checkValidity())paint();
      const nextMoveAttacker=oldMoveAttacker&&followFormationMember(oldMoveAttacker,values[attackerSide]??[]);
      if(followedTarget&&nextMoveAttacker){
        const nextMoveKey=JSON.stringify([nextMoveAttacker.slot,nextMoveAttacker.id,oldMoveIdentity[2]]);
        const line=[...finishers.querySelectorAll('details[data-lab-move]')].find(row=>row.dataset.labMove===nextMoveKey);
        if(line){line.open=true;if(line.parentElement.tagName==='DETAILS')line.parentElement.open=true;}
      }
    }catch(err){if(index===token&&err.name!=='AbortError'){lastRequest='';if(mapButton&&loadedPair)mapButton.disabled=false;status.textContent='Couldn’t load those formations. Try selecting them again.';}}
  }
  mapButton?.addEventListener('click',()=>{
    if(!values||!loadedPair)return;
    let sent=false;
    try{
      sent=writeMatchupMapHandoff(sessionStorage,loadedPair.pair,values,loadedPair.mode);
      if(sent)writeMapTurnSources(sessionStorage,loadedPair.pair,loadedPair.mode);
    }catch{}
    if(!sent){status.textContent='Couldn’t send formations to the map in this browser. Your saves are unchanged.';return;}
    location.assign('/map-browser');
  });
  form.addEventListener('submit',e=>e.preventDefault());
  resetSetup?.addEventListener('click',()=>{
    if(!values)return;
    setups.clear(target.value);showTargetSetup();renderFinishers();
  });
  form.addEventListener('change',e=>{
    if(e.target===saveQuery)return;
    if(e.target===a||e.target===b||e.target===field('mode'))load();
    else if(values){
      if(e.target===target){showTargetSetup();renderFinishers();}
      else if([...finisherChainFields,...finisherDefenseFields].includes(e.target.name)){
        rememberTargetSetup();renderFinishers();
      }else if(form.checkValidity())paint();
    }
  });
  const followsCurrent=()=>a.value===liveValue||b.value===liveValue;
  window.addEventListener('storage',e=>{
    if(e.key===formationTemplateKey||e.key===null){fill();void load();}
    else if(e.key===currentFormationStorageKey&&followsCurrent())void load(true);
  });
  window.addEventListener('pageshow',()=>{if(followsCurrent())void load(true);});
  fill();load();
}
