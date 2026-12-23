function damageUnitPortrait(unit) {
  const slug=unit.workshop?.slug;
  const filename=slug&&rosterPortraitFor({slug});
  return filename?'/art/'+filename:null;
}
// Read direct hostile status applications from the resolved max-rank ability.
const damageAilments={...permanentAilments,111:['insta','Instant Death'],502:['frz','Frostbite']};
const kitDefenseRemovalTypes={364:'distance:physical',365:'distance:magical',527:'stat:pdr',528:'stat:mdr',532:'wide:physical',533:'wide:magical'};
// Unlike the calculator's editable resistance toggles, these remove only
// live timed map statuses, never innate/gear stats or distinct layers.
const mapTypedRemovalLanes={83:'ap-auto-restore',364:'distance:physical',365:'distance:magical',
  527:'stat:pdr',528:'stat:mdr',532:'wide:physical',533:'wide:magical',509:'attack-grants',559:'boost'};
function mapTypedRemovalLane(row,b){
  const lane=mapTypedRemovalLanes[row.type];
  if(!lane||!b||![1,2].includes(b.timing)||![1,2].includes(b.chktiming)||
    b.turn||b.chktgt||b.continues?.length||b.rate!=null&&b.rate!==100||
    row.conditions.length||row.tags.length||row.linkedId||
    !(row.calc===31||[364,365].includes(row.type)&&row.calc===32))return null;
  return lane;
}
function mapTypedAttackRemovals(record,effects){
  return [...new Set(record.effectIds?.target??[])].flatMap(sourceId=>{
    const buff=effects[sourceId];
    if(!buff||buff.conditions)return [];
    return sourceEffectFields(buff).flatMap(row=>{
      const effect=mapTypedRemovalLane(row,buff.data);
      return effect?[{effect,timing:buff.data.timing===1?'before':'after',sourceId,archiveType:row.type}]:[];
    });
  });
}
function damageKitRemovalKeys(record,effects) {
  const found=new Set();
  for(const id of record.effectIds?.target??[]){
    const buff=effects[id],d=buff?.data;
    if(!d||d.timing!==1||d.conds?.length||d.chktgt||d.rate>0&&d.rate<100)continue;
    for(const row of sourceEffectFields(buff)){
      const key=kitDefenseRemovalTypes[row.type];
      if(key&&[31,32].includes(row.calc)&&!row.conditions.length&&!row.tags.length)found.add(key);
    }
  }
  return [...found];
}
function damageMoveStatuses(record,effects){
  const data=record.data;
  const chanceVariant=data.strength?.some(row=>row.dst===8||row.dst===21&&row.exc);
  return [...new Set(record.effectIds?.target??[])].flatMap(id=>{
    const buff=effects[id], d=buff?.data;
    if(!d)return [];
    return sourceEffectFields(buff).flatMap(row=>{
      const ailment=damageAilments[row.type];
      if(!ailment||![21,30].includes(row.calc)||row.linkedId)return [];
      const [key,name]=ailment;
      // Stop uses the battle clock; the raw turn=30 is not 30 unit turns.
      // Doom has a KO countdown, not an ordinary timed status duration.
      const turns=[97,102,111].includes(row.type)?null:row.turns;
      const requiresCritical=d.timing===4;
      const conditional=Boolean(row.conditions.length||row.tags.length||d.chktgt||
        d.continues?.length||data.invtag?.length||record.conditions||
        data.strength?.some(item=>item.dst===21&&item.exc)||![1,2,4].includes(d.timing));
      return [{key,name,rate:Number.isFinite(d.rate)?d.rate:null,turns,
        timing:d.timing===1?'Before damage':requiresCritical?'On critical hit':d.timing===2?'On hit':'Conditional timing',
        requiresCritical,conditional,variableRate:Boolean(chanceVariant),id}];
    });
  });
}
// Only the high-impact effects authorized for picker chips. Keep actual
// timing/scope separate from the short labels used to scan the picker.
const damageRemovalTypes={95:'haste',104:'reraise',105:'protect',106:'shell',113:'courage',142:'dispel'};
function damageMoveRemovals(record,effects){
  const breakScope=({1:'all',2:'physical',3:'magical'})[record.data.bbrk];
  const rows=breakScope?[{effect:'barrier',timing:'before',scope:breakScope}]:[];
  for(const id of new Set(record.effectIds?.target??[])){
    const buff=effects[id],data=buff?.data;
    if(!data)continue;
    for(const row of sourceEffectFields(buff)){
      const boost=row.calc===31?({517:'physical-boost',518:'magic-boost'})[row.type]:null;
      const effect=boost??damageRemovalTypes[row.type];
      if(!effect||row.linkedId||row.calc!==(effect==='dispel'?32:31)||![1,2].includes(data.timing))continue;
      const timing=data.timing===1?'before':'after';
      const conditional=Boolean(row.conditions.length||row.tags.length||data.chktgt||data.rate>0&&data.rate<100);
      if(!rows.some(rule=>rule.effect===effect&&rule.timing===timing&&Boolean(rule.conditional)===conditional))
        rows.push({effect,timing,conditional});
    }
  }
  return rows;
}
// Verified direct attack seals from the Dec 8 archive. Broad Remove All
// Buffs uses 539 plus companion flags; report its one named seal only.
const moveSealTypes={531:'barrierBreak',538:'debuffs',539:'dispel',540:'courage',541:'reraise',
  542:'protect',543:'shell',544:'haste',553:'followUp',557:'spikeBreak',567:'hpAbsorption'};
function damageMoveSeals(record,effects){
  const seals=[];
  for(const id of new Set(record.effectIds?.target??[])){
    const buff=effects[id],data=buff?.data;
    if(!data||![1,2].includes(data.timing))continue;
    const rows=sourceEffectFields(buff), broad=rows.some(row=>row.type===539&&row.calc===30);
    for(const row of rows){
      const effect=moveSealTypes[row.type];
      if(!effect||row.linkedId||row.calc!==30||!row.turns||row.type===544&&broad)continue;
      const timing=data.timing===1?'before':'after';
      const conditional=Boolean(row.conditions.length||row.tags.length||data.chktgt||data.rate>0&&data.rate<100);
      if(!seals.some(rule=>rule.effect===effect&&rule.timing===timing&&rule.turns===row.turns&&rule.conditional===conditional))
        seals.push({operation:'seal',effect,timing,turns:row.turns,conditional});
    }
  }
  return seals;
}
// Archive calc 50 is Crush. These three stat IDs are verified in Buff;
// gate unresolved conditions rather than treating them as guaranteed hits.
const moveCrushTypes={22:'def',310:'uar',311:'aar'};
function damageMoveCrushes(record,effects){
  return [...new Set(record.effectIds?.target??[])].flatMap(id=>{
    const buff=effects[id],data=buff?.data;
    if(!data||![1,2].includes(data.timing))return [];
    return sourceEffectFields(buff).flatMap(row=>{
      const effect=moveCrushTypes[row.type];
      if(!effect||row.calc!==50||row.linkedId||!Number.isFinite(row.value)||row.value<0||row.value>100)return [];
      const conditional=Boolean(row.conditions.length||row.tags.length||data.chktgt||
        data.continues?.length||data.rate!=null&&data.rate!==100);
      return [{operation:'crush',effect,timing:data.timing===1?'before':'after',amount:row.value,conditional}];
    });
  });
}
// Resolve direct max-rank piercing applied to the caster before the damage.
function damageMoveSelfPiercing(record,effects){
  const piercing={};
  for(const id of new Set(record.effectIds?.self??[])){
    const buff=effects[id],d=buff?.data;
    if(!d||d.timing!==1||d.chktgt||d.continues?.length||d.rate!=null&&d.rate!==100)continue;
    for(const row of sourceEffectFields(buff)){
      const lane=permanentCombat[row.type];
      if(!lane?.[0].endsWith('-pen')||row.calc!==lane[1]||row.linkedId||row.conditions.length||row.tags.length||!(row.value>0))continue;
      piercing[lane[0]]=Math.max(piercing[lane[0]]??0,row.value);
    }
  }
  return piercing;
}
// Archive-linked, explicitly timed self-grants on connecting attacks.
// Keep other grants out until their application order is verified.
const timedAttackPiercingSources=new Map([
  ['SK_VC_LW_THLA_02_PVA',new Set(['BUFF_VC_LW_THLA_02_PVA_S_1'])],
  ['SK_LB_LW_HYOO',new Set(['BUFF_LB_LW_HYOO'])],
  ['SK_LB_LW_HYOO_B',new Set(['BUFF_LB_LW_HYOO','BUFF_LB_LW_HYOO_B'])],
  ['SK_LB_NIER_N9TS',new Set(['BUFF_LB_NIER_N9TS'])],
  ['SK_LB_NIER_N9TS_B',new Set(['BUFF_LB_NIER_N9TS'])]
]);
function mapTimedAttackPiercing(record,effects){
  const verified=timedAttackPiercingSources.get(record.id);
  const text=record.description??'',damageAt=text.search(/\bdeals?\b/i);
  const setup=damageAt>0?text.slice(0,damageAt):'';
  const generic=!record.conditions&&!record.liveBalance?.confirmedEffects?.length&&
    /\b(?:raises?|increases?) (?:own )?[^&.]{0,120}\bPiercing Rate\b[^&.]*\bfor [1-6] turns?\b/i.test(setup)&&
    !/\b(?:chance|when|if|upon|depending|based on|on hit|critically|only)\b/i.test(setup);
  if(!generic&&!verified)return [];
  return [...new Set(record.effectIds?.self??[])].flatMap(id=>{
    const buff=effects[id],d=buff?.data;
    const legacy=verified?.has(id);
    if(!(legacy||generic)||!d||d.timing!==1||d.chktgt||d.chktiming!==2||buff.conditions||
      !Number.isInteger(d.turn)||d.turn<1||d.turn>6||d.continues?.length||d.rate!=null&&d.rate!==100)return [];
    return sourceEffectFields(buff).flatMap(row=>{
      const lane=permanentCombat[row.type];
      if(!lane?.[0].endsWith('-pen')||row.calc!==lane[1]||row.linkedId||
        row.conditions.length||row.tags.length||!Number.isInteger(row.value)||row.value<1||row.value>100||
        (!generic&&(row.value!==40||d.turn!==3)))return [];
      return [{status:'stat',key:lane[0],name:lane[2],amount:row.value,turns:row.turns,sourceId:id,...(generic&&!legacy?{persistOnMiss:true}:{})}];
    });
  });
}
// Use the same equipped command set for the move picker and kit report.
function* formationDamageActions(member,skills,visionActions=[]) {
  const unit=member.items.unit;
  const command=member.combat?.subjob?.id||unit.jobs?.[0]?.id;
  const subIndex=(unit.jobs?.findIndex(job=>job.id===command)??-1)+1;
  const main=new Set(unit.formationAbilityIds?.mainActives||[]),limit=unit.formationAbilityIds?.limit;
  const ids=new Set([...(unit.archive?.abilityIds||unit.abilityIds||[]),...main,limit].filter(Boolean));
  const seen=new Set();
  for(const original of ids){
    const id=unit.resolvedAbilityIds?.[original]||original;
    const record=skills[id]||skills[original],d=record?.data,base=skills[original]?.data||d;
    const job=unit.abilityJobIndices?.[original];
    if(!d||seen.has(record.id))continue;
    if(base.type!==0&&!(base.type===1&&(base.slot===6||original===limit||
      base.slot===1&&(job===1||main.has(original))||base.slot===2&&subIndex&&job===subIndex)))continue;
    seen.add(record.id);
    const name=abilityNames[record.id]||(record.name&&record.name!==record.id?record.name:(base.type===0?'Normal attack':record.id));
    yield {record,d,name,isLimitBreak:base.slot===6||original===limit};
  }
  for(const {id,name,source} of visionActions){
    const record=skills[id],d=record?.data;
    const granted=source?.kind==='esper'?d?.type===1&&d.slot===5:source?.kind==='equipment'?d?.type===1:[7,8].includes(d?.type);
    if(!granted||seen.has(record.id))continue;
    seen.add(record.id);
    yield {record,d,name,isLimitBreak:false,source};
  }
}
const kitDefenseStatus=new Set([104,105,106,113,114,115,522,563]);
const kitOffenseStats={21:'atk',23:'mag',25:'dex',26:'spd',27:'luk',155:'hit',312:'dmax'};
const kitTargetStats={22:'def',24:'mnd',310:'uar',311:'aar',...permanentResistanceFields};
function damageAttackerKitSetup(row,data,where,hostile,depth,record){
  const {type,calc,value,turns,linkedId,conditions,tags}=row;
  if(depth||linkedId||conditions.length||tags.length||data?.chktgt||data?.continues?.length||
    data?.rate!=null&&data.rate!==100||where.includes('Conditional')||where.includes('On critical hit')||
    where.includes('Another ally')||where==='Affected allies'&&record.data.selfsel!==1||![1,2].includes(data?.timing))return null;
  if(!hostile){
    if(!(Number.isFinite(value)&&value>0))return null;
    const stat=kitOffenseStats[type],pen=permanentCombatKey(type,calc);
    const key=stat||((pen?.endsWith('-pen')||type>=42&&type<=49&&calc===1||type>=61&&type<=65&&calc===1)?
      pen||permanentAttackModifiers[type]?.[0]:null);
    const autoMove=where.startsWith('Before damage')?record.id:null;
    if(!turns&&!autoMove)return null;
    if([517,518].includes(type)&&calc===30)return {kind:'boost',mode:type===517?'physical':'magical',value,autoMove,turns};
    if(!key||stat&&![1,2].includes(calc)||calc===2&&![21,23,25,26,27].includes(type))return null;
    return {kind:calc===2?'percent':'stat',key,value,autoMove,turns};
  }
  const target=kitTargetStats[type];
  if(target&&turns&&value<0&&calc===([22,24,310,311].includes(type)?1:3))
    return {kind:'rule',rule:{operation:'reduce',effect:target,amount:-value,timing:'before'},carryover:true};
  if(moveCrushTypes[type]&&calc===50&&turns&&Number.isFinite(value)&&value>=0&&value<=100)
    return {kind:'rule',rule:{operation:'crush',effect:moveCrushTypes[type],amount:value,timing:'before'},carryover:true};
  const removal=damageRemovalTypes[type];
  if(removal&&calc===(removal==='dispel'?32:31))
    return {kind:'rule',rule:{operation:'remove',effect:removal,timing:'before'},carryover:true};
  if(moveSealTypes[type]&&calc===30&&turns)
    return {kind:'rule',rule:{operation:'seal',effect:moveSealTypes[type],turns,timing:'before'},carryover:true};
  return null;
}

function formationDamageKit(member,skills,effects,links,visionActions=[]){
  const attacker={party:[],self:[],attacks:[]}, defender={party:[],self:[],attacks:[]};
  for(const {record,d,name} of formationDamageActions(member,skills,visionActions)){
    const attacking=abilityDamageModifier(d)>0&&!d.eff_dst&&d.target!==0;
    if(!attacking&&d.eff_type!==4)continue;
    const party=[2,10].includes(d.target);
    const moves={party:new Map(),self:new Map(),attacks:new Map()};
    const add=(group,label,scope,defensive=false,setup=null,attackSetup=null)=>{
      if(!label)return;
      const key=scope+'|'+label;
      if(!moves[group].has(key))moves[group].set(key,{label,scope,defensive,setup,attackSetup});
    };
    function fields(group,rows,id,scope,hostile=false,depth=0,inheritedTurns=null,chance=null,data=null){
      for(const raw of rows){
        const row={...raw,turns:raw.turns??inheritedTurns}, {type,calc,value,linkedId}=row;
        const conditional=(row.conditions.length||row.tags.length)&&!scope.includes('Conditional')?' · Conditional':'';
        const where=scope+conditional, duration=row.turns?' · '+row.turns+(row.turns===1?' turn':' turns'):'';
        const defensive=!hostile&&((kitDefenseStatus.has(type)&&[1,11,30].includes(calc))||
          calc===40&&Boolean(permanentAilments[type])||
          value>0&&(([1,22,24,156,159,200,310,311,364,365,527,528,532,533].includes(type)&&(type!==1||[1,2].includes(calc)))||calc===3&&
          (Boolean(permanentResistanceFields[type])||[50,70].includes(type)||Boolean(permanentAilments[type]))));
        if(depth<2&&linkedId){
          if([509,514,515,559,564].includes(type)&&calc===30){
            const linked=effects[linkedId];
            const triggerSkill=skills[linkedId];
            const liveChildren=triggerSkill&&[...(triggerSkill.effectIds?.self??[]),...(triggerSkill.effectIds?.target??[])]
              .map(child=>effects[child]?.data).filter(Boolean);
            const children=linked?[linked.data]:triggerSkill?(liveChildren??[]):links?.triggered?.[linkedId]??[];
            const next=type===509?'Granted on-hit effect':type===515?'After reviving':
              type===514?'Conditional trigger':type===564?'At start of own turn'+duration:where;
            for(const child of children)fields(type===509?'attacks':group,sourceEffectFields({data:child}),child.iname??linkedId,next,type===509||hostile,depth+1,type===559?row.turns:null,chance);
            continue;
          }
          if(type===512&&calc===30&&skills[linkedId]){
            add(group,'Bestows follow-up'+duration,where);
            const follow=skills[linkedId];
            for(const eid of follow.effectIds?.target??[]){
              const data=effects[eid]?.data;
              fields('attacks',sourceEffectFields(effects[eid]),eid,
                data?.timing===1?'Follow-up · Before damage':'Follow-up · On hit',true,depth+1,null,data?.rate);
            }
            continue;
          }
        }
        const ailment=damageAilments[type]?.[1];
        const moveSeal=moveSealTypes[type];
        const label=hostile&&moveSeal&&calc===30&&!row.turns?null:
          hostile&&calc===50&&moveCrushTypes[type]&&Number.isFinite(value)?
          'Crushes '+({def:'DEF',uar:'Unit Attack Res',aar:'Area Attack Res'})[moveCrushTypes[type]]+' by '+value+'%'+duration:
          hostile&&moveSeal&&calc===30&&row.turns&&!linkedId?
          'Seals '+({barrierBreak:'Barrier Break',debuffs:'debuffs',dispel:'Remove All Buffs',courage:'Courage',reraise:'Reraise',protect:'Protect',shell:'Shell',haste:'Haste',followUp:'follow-up',spikeBreak:'Spikes removal',hpAbsorption:'HP Absorption'})[moveSeal]+duration:
          hostile&&damageRemovalTypes[type]&&calc===(type===142?32:31)&&!linkedId?
          (type===142?'Removes all buffs':'Removes '+spellStatusNames[type]):
          hostile&&ailment&&[21,30].includes(calc)&&!linkedId?ailment+(Number.isFinite(chance)&&chance<100?' · '+chance+'% base chance':'')+
            ([97,102,111].includes(type)?'':duration):
          type===114||type===115?(!hostile&&calc===30?'Perfect '+(type===114?'physical':'magic')+' evasion'+duration:null):
          (type===364||type===365)?(calc===1&&value>0?recordSpellEffect(row,id,links)?.text:null):
          recordSpellEffect(row,id,links)?.text;
        let setup=null;
        const eligible=defensive&&!where.includes('Another ally')&&!where.includes('Conditional')&&
          !where.includes('After reviving')&&!where.includes('On critical hit')&&
          (!where.startsWith('Affected allies')||d.selfsel===1);
        if(eligible){
          const toggle={104:'targetReraise',105:'targetProtect',106:'targetShell',113:'targetCourage',563:'targetDispelGuard'}[type];
          const field={105:'protectRate',106:'shellRate',563:'dispelGuardCharges'}[type];
          if(toggle&&(!field||value>0&&value<1000))setup={kind:'flag',toggle,field,value};
          const stat=({22:'def',24:'mnd',156:'avd',310:'uar',311:'aar',527:'pdr',528:'mdr'})[type]||
            (calc===3?permanentResistanceFields[type]:null);
          if(stat&&value>0&&([22,24,156,310,311].includes(type)?calc===1:[527,528].includes(type)?calc===30:calc===3))
            setup={kind:'stat',stats:[stat],value};
          if(calc===3&&[50,70].includes(type)&&value>0){
            const keys=Object.entries(permanentResistanceFields).filter(([id])=>type===50?Number(id)<61:Number(id)>=61).map(([,key])=>key);
            setup={kind:'stat',stats:keys,value};
          }
          const range=links?.distance?.[linkedId];
          if(range&&calc===1&&value>0&&(type===364||type===365))setup={kind:'distance',lane:type===364?'physical':'magical',
            start:range.reduce_dmg_dist_min,full:range.reduce_dmg_dist_max,rate:value};
          if([532,533].includes(type)&&calc===30&&value>0)setup={kind:'wide',lane:type===532?'physical':'magical',value};
          if(type===522&&calc===30)setup={kind:'flag',toggle:'nullifyGuaranteed'};
        }
        const display=label&&[105,106].includes(type)&&value>0?label.replace(/^(Protect|Shell)/,'$1 ('+value+'% reduction)'):label;
        add(group,display,where,defensive,setup,damageAttackerKitSetup(row,data,where,hostile,depth,record));
      }
    }
    for(const recipient of ['self','target']){
      const hostile=attacking&&recipient==='target',self=recipient==='self'||d.target===0;
      const group=attacking?'attacks':self?'self':party?'party':null;
      if(!group)continue;
      for(const id of record.effectIds?.[recipient]??[]){
        const buff=effects[id], timing=buff?.data?.timing;
        const scope=attacking?(timing===1?'Before damage':timing===2?'On hit':timing===4?'On critical hit':'Conditional timing')+
          (self?' · Self':' · Target'):self?'Self':d.target===2&&d.selfsel===0?'Another ally':'Affected allies';
        fields(group,sourceEffectFields(buff),id,scope,hostile,0,null,buff?.data?.rate,buff?.data);
      }
    }
    if(record.id==='SK_LW_STRN_10_S_4'&&record.description?.includes('raises Area Attack Res (25) and MAG (30%)')){
      add('party','Area Attack Res (+25) · 4 turns','Affected allies',true,{kind:'stat',stats:['aar'],value:25});
      add('party','MAG (+30%) · 4 turns','Affected allies',false,null,{kind:'percent',key:'mag',value:30,turns:4});
      if(record.description.includes("lowers target's Area Attack Res by 60%")){
        add('attacks','Crushes Area Attack Res by 60% · 3 turns','Granted on-hit effect');
        add('attacks','Raises Magic Dmg Taken by Area (+20%) · 3 turns','Granted on-hit effect');
        add('attacks','Seals Reraise removal · 3 turns','Granted on-hit effect');
      }
    }
    const barrier=d.barrier;
    if(Number.isFinite(barrier?.val)&&barrier.val>0&&[barrier.scut,barrier.ecut].some(rate=>rate>0)){
      const rates=barrier.scut===barrier.ecut?barrier.scut+'% reduction':
        [barrier.scut>0?barrier.scut+'% physical':null,barrier.ecut>0?barrier.ecut+'% magic':null].filter(Boolean).join(' / ');
      add(attacking?'attacks':party&&!barrier.self?'party':'self','Barrier · '+rates+' · '+barrier.val+(barrier.val===1?' hit':' hits'),
        attacking?'Self':party&&!barrier.self?'Affected allies':'Self',true,
        !party||barrier.self||d.selfsel===1?{kind:'barrier',physical:barrier.scut??0,magical:barrier.ecut??0,hits:barrier.val}:null);
    }
    for(const row of damageMoveRemovals(record,effects)){
      if(row.effect!=='barrier')continue;
      add('attacks','Breaks '+(row.scope==='all'?'':row.scope+' ')+'barriers','Before damage',false,null,{kind:'rule',rule:{operation:'remove',effect:'barrier',scope:row.scope,timing:'before'},carryover:true});
    }
    for(const effect of record.liveBalance?.confirmedEffects??[])
      if(effect.trigger==='on-attack'&&effect.stat==='areaAttackRes')
        add('attacks','Lowers target’s Area Attack Res by '+Math.abs(effect.change)+' · Granted for '+effect.durationTurns+' turns','Granted on-hit effect · Before damage');
    for(const [group,map] of Object.entries(moves)){
      const rows=[...map.values()];
      const normalize=({label,scope})=>({label:normalizeWorkshopCombatWording(label),scope});
      if(rows.length)attacker[group].push({id:record.id,name,rows:rows.map(row=>({...normalize(row),
        id:record.id+':'+group+':'+row.scope+'|'+row.label,...(row.attackSetup?{attackSetup:row.attackSetup}:{})}))});
      const defensive=rows.filter(row=>row.defensive);
      if(defensive.length)defender[group].push({name,rows:defensive.map((row,i)=>({...normalize(row),id:record.id+':'+group+':'+i,...(row.setup?{setup:row.setup}:{})}))});
    }
  }
  for(const side of [attacker,defender])for(const rows of Object.values(side))rows.sort((a,b)=>a.name.localeCompare(b.name,'en'));
  return {attacker,defender};
}
// The Map Browser uses these verified December 11 TEST records. Keep the
// older catalog projection intact and pass the same records to the runtime
// compiler and its per-effect coverage proof.
function mapVerifiedAileenRecords(unit,skills,effects){
  if(unit.id!=='UN_LW_P_AILT')return {skills,effects};
  const soilId='SK_LW_AILT_M_2', subsidenceId='SK_LW_AILT_M_4', soilEffectId='BUFF_LW_AILT_M_2_T';
  const soil=skills[soilId],subsidence=skills[subsidenceId],effect=effects[soilEffectId];
  if(effect?.data?.type2===159&&effect.data.calc2===1&&effect.data.val21===-25&&
      soil?.effectIds?.target?.length===1&&soil.effectIds.target[0]===soilEffectId){
    effects={...effects,[soilEffectId]:{...effect,data:{...effect.data,type2:22}}};
    skills={...skills,[soilId]:{...soil,description:'Lowers Earth Res (20) and DEF (25) for 3 turns, then deals Earth Pierce Dmg (M) around the selected panel and knocks landed targets back 1 panel.'}};
  }
  if(subsidence?.effectIds?.self?.length===1&&subsidence.effectIds.self[0]==='BUFF_LW_AILT_M_4_S'){
    skills={...skills,[subsidenceId]:{...subsidence,
      description:'Removes Physical Dmg Reduction for Wider Attack Area from targets on the selected line, then deals Earth Pierce Dmg (L).',
      effectIds:{...subsidence.effectIds,self:[]}}};
  }
  const limitId='SK_LW_AILT_M_3', limit=skills[limitId], d=limit?.data, sourceId='BUFF_LW_AILT_M_3_T';
  // The raw resource destination and Pierce flag do not express the owner-
  // verified compound command: selected unit, normal HP hit, flat AP loss.
  // The December 11 skill no longer links the older crit AP refund.
  const removal=effects[sourceId]?.data;
  if(d?.eff_dst===2&&d.eff_type===2&&d.target===12&&d.pierce===1&&d.bbrk===2&&d.cost_ap===20&&d.count===5&&
    d.range_s===0&&d.range_l===5&&d.range_h===3&&d.eff_val1===65&&d.atk_det===2&&!d.line&&!d.eff_l&&
    limit.effectIds?.target?.length===1&&limit.effectIds.target[0]===sourceId&&
    (limit.effectIds?.self??[]).every(id=>id==='BUFF_LW_AILT_M_3_S')&&
    removal?.type1===364&&removal.calc1===31&&removal.timing===1){
    skills={...skills,[limitId]:{...limit,data:{...d,pierce:0,eff_dst:undefined},
      confirmedMapResourceHit:{pool:'ap',amount:20},
      description:'Removes Physical Proximity-Based Resistance and breaks physical barriers on the selected target before dealing Earth Pierce damage. On hit, reduces the target’s AP by 20.',
      effectIds:{...limit.effectIds,self:[]}}};
  }
  return {skills,effects};
}
// Move records resolved against the equipped command sets, not the whole skill catalog.
function mapBattleAbilityMeta(d,kind,description,abilityId){
  const n=v=>Number.isFinite(v)&&v>=0?v:null;
  const ap=n(d.cost_ap??0),tp=n(d.cost_mp??0);
  const speed=d.ct_spd1??d.ct_spd??0;
  const charge=Number.isFinite(speed)&&speed>=0?speed:null;
  const normal=d.type===0;
  const excludesFloat=kind==='damage'&&d.invtag?.includes(301)&&/does not affect targets with Float status/i.test(description??'');
  // Archived own-HP costs are a Max HP percentage, not damage. Only the
  // observed immediate command form is classified; never guess a cast phase.
  const hpCostPercent=charge===0&&d.type===1&&Number.isInteger(d.hp_cost)&&d.hp_cost>0&&d.hp_cost<=100&&
    /^Consumes (?:significant amount of )?own HP\b/i.test(description??'')?d.hp_cost:null;
  const hpDrainPercent=directHpAbsorbPercent(d,description);
  const displacement=d.kback, motionText=description??'';
  const approachThenPush=d.move?.ismov===1&&d.move.type===2&&d.move.flock===2&&
    [11,12].includes(d.target)&&d.range_s===1&&!d.eff_dst&&!d.eff_l&&!d.pierce&&!d.range_w&&
    d.selfsel!==1&&!(d.selectable_target_num>1)&&displacement?.dir===0&&displacement.val===1&&
    /after movement to target panel[^.]*1[- ]panel knockback/i.test(motionText);
  const targetMotion=kind==='damage'&&d.eff_type===2&&d.timing===0&&charge===0&&(!d.move?.ismov||approachThenPush)&&
    displacement?.rate===100&&[0,1].includes(displacement.ds)&&(
      displacement.dir===1&&displacement.val===1&&d.eff_l>0&&/\b(?:draws? targets? 1 panel inwards|pulls? (?:them|targets?) 1 (?:tile|panel|square))\b/i.test(motionText)||
      displacement.dir===0&&[1,2].includes(displacement.val)&&(!d.eff_l||
        displacement.val===1&&d.target===11&&!d.range_l&&d.eff_s===0&&/targets within area around self/i.test(motionText))&&
        /\b(?:knockback|knocks? back)\b/i.test(motionText)
    )?{kind:displacement.dir===1?'pull':'push',panels:displacement.val}:null;
  // Owner-confirmed Aileen TEST shapes disambiguate the identical raw
  // pierce flag: Soil Works uses the chosen center, Subsidence ends there.
  const selectedTileLine=abilityId==='SK_LW_AILT_M_4'&&kind==='damage'&&d.target===12&&
    d.range_s===0&&d.range_l===4&&d.range_h===1&&d.pierce===1&&d.eff_s===0&&d.eff_l===1&&d.eff_h===2&&
    d.eff_type===2&&d.type===1&&d.timing===0&&charge===0&&!displacement&&!d.move;
  const selectedTileSplash=abilityId==='SK_LW_AILT_M_2'&&kind==='damage'&&d.target===12&&
    d.range_s===0&&d.range_l===3&&d.range_h===1&&d.pierce===1&&d.eff_s===0&&d.eff_l===1&&d.eff_h===1&&
    d.eff_type===2&&d.type===1&&d.timing===0&&charge===0&&!d.move&&
    displacement?.dir===0&&displacement.rate===100&&displacement.val===1&&displacement.ds===0;
  // WotV-Calc's formatRange grid uses a forward lane for range shape 10:
  // lateral offsets are strictly less than range_w, bounded by range_l.
  const piercingAp=kind==='damage'&&mapPiercingPhysicalApDamage(d,description);
  const directionReady=kind==='damage'&&[2,3].includes(d.eff_type)&&[11,12].includes(d.target)&&
    (!d.eff_dst||piercingAp)&&d.selfsel!==1&&!d.eff_l&&(!d.kback||targetMotion?.kind==='push')&&!(d.selectable_target_num>1)&&
    Number.isInteger(d.range_l)&&d.range_l>0&&Number.isInteger(d.range_h??0)&&(d.range_h??0)>=0;
  const sweep=directionReady&&d.range_s===10&&[undefined,0,1,2,3].includes(d.range_w);
  const fan=directionReady&&[11,13].includes(d.range_s)&&!d.line&&!d.pierce&&
    [undefined,0,1].includes(d.range_w)&&d.range_m==null&&/\b(?:targets|enemies) within range\b/i.test(description??'');
  // The archived T is one panel wide on the stem and three at the far end.
  // Only the documented range/width combination is verified.
  const directionalT=directionReady&&d.range_s===14&&d.range_l===3&&d.range_w===2&&
    !d.line&&!d.pierce&&!d.range_m&&!d.kback&&/\b(?:targets|enemies) within range\b/i.test(description??'');
  const through=directionReady&&d.pierce===1&&d.line===1&&[0,1].includes(d.range_s)&&!d.range_w;
  const selectedPiercing=kind==='damage'&&d.eff_type===2&&[11,12].includes(d.target)&&!d.eff_dst&&
    d.pierce===1&&d.line===1&&d.selectable_target_num===2&&!d.selfsel&&!d.eff_l&&!d.range_w&&
    !d.move?.ismov&&(!d.kback||targetMotion?.kind==='push')&&charge===0&&[0,1].includes(d.range_s)&&
    Number.isInteger(d.range_l)&&d.range_l>0&&Number.isInteger(d.range_h)&&d.range_h>=0&&
    /\bup to (?:2|two) (?:targets|enemies)\b/i.test(description??'');
  // Movement type 2 / recipient mode 2 is the single-target approach.
  // Empty-panel leaps, movement buffs, compound hits, and knockback stay guarded.
  const approachAttack=kind==='damage'&&d.eff_type===2&&d.move?.ismov===1&&d.move.type===2&&d.move.flock===2&&
    Number.isInteger(d.move.height)&&d.move.height>=0&&[11,12].includes(d.target)&&d.timing===0&&charge===0&&
    !d.eff_dst&&!d.eff_l&&(!d.kback||approachThenPush&&targetMotion?.kind==='push')&&!d.pierce&&!d.range_w&&
    !(d.selectable_target_num>1)&&d.selfsel!==1;
  // Empty-panel movement is independent of the payload. Type 3 / flock 3
  // is a verified exact-tile self-buff, not an occupied-unit approach.
  const exactSelfLanding=d.move?.ismov===1&&d.move.type===3&&d.move.flock===3&&
    d.eff_type===4&&d.target===0&&!d.eff_l&&!d.line&&!d.kback&&!d.pierce&&d.timing===0&&charge===0&&
    d.range_s===1&&Number.isInteger(d.range_l)&&d.range_l>0&&Number.isInteger(d.range_h)&&
    Number.isInteger(d.move.height)&&d.move.height>=0&&/after movement to target panel/i.test(description??'')
    ?{height:d.move.height,landOnly:true}:null;
  // Hero approved the ally-only fix for Love Tap. Its raw any-unit selector
  // is intentionally not used here; unrelated relocation buffs keep their own rules.
  const allyApproach=kind==='buff'&&abilityId==='SK_FFX2_P_LBLN_4'&&d.eff_type===4&&d.target===12&&
    d.move?.ismov===1&&d.move.type===2&&d.move.flock===2&&d.move.height===1&&
    d.timing===0&&charge===0&&d.range_s===1&&d.range_l===3&&d.range_h===2&&
    !d.eff_l&&!d.line&&!d.kback&&!d.pierce?{height:1,targetOnly:true}:null;
  // Verified approach strikes use the selected panel as the footprint anchor,
  // independently of the adjacent panel occupied by the caster at impact.
  const panelApproach=kind==='damage'&&['SK_FF7_TIFA_M_3','SK_FF7_EC_TIFA_C_01B'].includes(abilityId)&&
    d.eff_type===2&&d.target===1&&d.move?.ismov===1&&d.move.type===2&&d.move.flock===2&&
    d.move.height===1&&d.timing===0&&charge===0&&d.range_s===1&&d.range_l===4&&d.range_h===1&&
    [0,2].includes(d.eff_s)&&d.eff_l===1&&d.eff_h===1&&!d.kback&&!d.pierce&&!d.line
    ?{height:d.move.height,approachTile:true}:null;
  // Confirmed exact empty-panel landing, distinct from flock 2 (unit
  // approach) and flock 3. The recipient roll is compiled separately.
  const exactAllyAreaLanding=kind==='buff'&&abilityId==='SK_LW_YSTL_S_2'&&d.type===1&&d.eff_type===4&&d.target===10&&
    d.move?.ismov===1&&d.move.type===2&&d.move.flock===1&&d.move.height===2&&d.line===1&&
    d.range_s===1&&d.range_l===4&&d.range_h===2&&d.eff_s===0&&d.eff_l===1&&d.eff_h===1&&
    d.timing===0&&charge===0&&!d.kback&&!d.pierce&&!d.selfsel&&!d.selectable_target_num&&
    /allies within range after movement to target panel/i.test(description??'')?{height:2,landOnly:true}:null;
  const landingSupport=exactSelfLanding||exactAllyAreaLanding||allyApproach||panelApproach||(d.move?.ismov===1&&d.move.type===2&&d.move.flock===3&&
    ((d.eff_type===0&&d.target===90&&!d.eff_l)||(d.eff_type===4&&d.target===10&&d.eff_l>0))&&
    [0,1].includes(d.range_s??0)&&Number.isInteger(d.range_l)&&d.range_l>0&&Number.isInteger(d.range_h)&&
    Number.isInteger(d.move.height)&&d.move.height>=0&&charge===0&&d.timing===0&&!d.kback&&!d.pierce&&
    /after movement to target panel/i.test(description??'')?{height:d.move.height,landOnly:d.target===90}:null);
  // Destination-centered attacks relocate first, then strike the archived
  // footprint around the landing. The documented empty-panel aim must not
  // borrow the separate, occupied-target approach rule of movement flock 2.
  const landingAttack=kind==='damage'&&d.type===1&&d.eff_type===2&&!d.eff_dst&&d.move?.ismov===1&&
    d.move.type===2&&d.move.flock===3&&[1,11].includes(d.target)&&d.timing===0&&charge===0&&
    [0,1].includes(d.range_s)&&Number.isInteger(d.range_l)&&d.range_l>0&&Number.isInteger(d.range_h)&&d.range_h>=0&&
    Number.isInteger(d.move.height)&&d.move.height>=0&&[0,1,2,5].includes(d.eff_s)&&Number.isInteger(d.eff_l)&&
    d.eff_l>0&&Number.isInteger(d.eff_h)&&d.eff_h>=0&&!d.kback&&!d.pierce&&!d.range_w&&!d.invtag?.length&&
    !(d.selectable_target_num>1)&&/\b(?:mov(?:es?|ing) to (?:the )?target(?:['’]s square| panel)|movement to target panel)\b/i.test(description??'')
    ?{height:d.move.height,landOnly:true}:null;
  const unsupported=d.move?.ismov&&!approachAttack&&!landingSupport&&!landingAttack?'This ability moves the caster during resolution.':
    displacement&&!targetMotion&&!selectedTileSplash?'This move’s forced target movement is not verified.':
    d.pierce===1&&!sweep&&!through&&!selectedPiercing&&!selectedTileLine&&!selectedTileSplash?'Through-target attacks require a separate line-resolution rule.':
    d.hp_cost!=null&&d.hp_cost!==0&&hpCostPercent===null?'The move’s HP cost or payment timing has not been verified.':
    d.range_w>1&&!sweep&&!directionalT?'Wide line targeting is not yet modeled.':
    d.eff_type===3&&d.eff_dst===1?'TP absorption is not modeled.':
    d.eff_type===3&&d.eff_dst===2?'AP absorption is not modeled.':
    d.eff_type===3&&hpDrainPercent===null&&!fixedRecoveryNotHpAbsorb(abilityId,d,description)?'This HP absorption rate is not modeled.':null;
  return {ap,tp,...(hpCostPercent!==null?{hpCostPercent}:{}),uses:normal?null:n(d.count),normal,kind,
    ...(approachAttack?{approachAttack:{height:d.move.height}}:{}),...(landingSupport||landingAttack?{landingSupport:landingSupport??landingAttack}:{}),...(targetMotion?{targetMotion,...(targetMotion.kind==='pull'&&d.target===12?{tileAim:true}:{})}:{}),
    cast:charge>0?'pending':charge===0?'instant':null,castSpeed:charge,
    targetSide:kind==='damage'&&!d.eff_dst&&[11,12].includes(d.target)?(d.target===12?'any':'enemy'):d.target===0&&kind!=='damage'?'self':d.target===10&&kind==='buff'?'ally':null,
    ...(kind==='damage'&&[11,12].includes(d.target)&&!d.eff_dst?{affectedSide:d.target===12?'any':'enemy',allowAffectSelf:d.target===12&&d.selfsel===1}:{}),
    ...(landingAttack||panelApproach?{targetSide:d.target===11?'enemy':'any',affectedSide:d.target===11?'enemy':'any',allowAffectSelf:false}:{}),
    baseTpAp:tp>0?Math.floor(tp/2):0,requiresLineCheck:d.line===1&&!through&&!selectedPiercing,
    ...(d.range_buff===1&&d.range_bns>0?{rangeBoostApplies:true}:{}),
    ...(kind==='damage'&&hpDrainPercent!==null?{hpDrainPercent}:{}),
    excludeSelf:d.selfsel===2,...(excludesFloat?{excludesFloat:true}:{}),
    ...(sweep||fan||directionalT||through||selectedPiercing?{directionalLine:true,...(through||selectedPiercing?{throughTarget:true}:{}),...(selectedPiercing?{selectedPiercing:true,multiTargetVerified:true}:{})}:{}),
    ...(selectedTileLine?{directionalLine:true,throughTarget:true,selectedLineEnd:true}:{}),
    ...(selectedTileSplash?{tileAim:true,selectedTileSplash:true,targetMotion:{kind:'push',panels:1}}:{}),
    ...(piercingAp&&through?{resourcePiercingLine:true}:{}),...(unsupported?{unsupported}:{})};
}
// Independent selection is a targeting family, not splash damage. Require
// agreement between the archive's footprint/count and English targeting text.
function mapIndependentSelection(d,battle,description){
  const limit=d.selectable_target_num;
  const damage=battle.kind==='damage'&&[2,3].includes(d.eff_type)&&[11,12].includes(d.target)&&!d.selfsel;
  const support=['heal','buff'].includes(battle.kind)&&battle.targetSide==='ally'&&[2,10].includes(d.target)&&[4,10].includes(d.eff_type);
  // The JP ability text says allies where the English archive says targets.
  // Limit this reconciliation to the mixed-language Regen pair signature.
  const pairedRegen=support&&d.target===10&&d.selfsel===1&&d.eff_type===4&&limit===2&&
    d.strength?.length===1&&d.strength[0].exc==='SKE_LW_BFM_M_3'&&
    /^Bestows Regen on up to 2 targets for 3 turns & additional effect: raises Physical\/Magic Dmg while Regen is in effect\.$/i.test(description??'');
  const status=battle.kind==='status'&&battle.manualAilments?.length===1&&battle.manualAilments[0].key==='toad'&&
    battle.targetSide==='any'&&d.eff_type===5&&d.target===12&&d.reftar===1&&limit===2;
  const charged=battle.cast==='pending'&&d.ct_type===1&&[1,2].includes(d.ct_lock);
  if(![2,3,4,5].includes(limit)||battle.unsupported||battle.cast!=='instant'&&!charged||
    (!damage&&!support&&!status)||d.timing!==0||d.eff_dst||
    ![0,1].includes(d.range_s)||!Number.isInteger(d.range_l)||d.range_l<1||
    !Number.isInteger(d.range_h)||d.range_h<0||d.eff_l||d.range_w||![undefined,0,1,2].includes(d.line)||d.pierce||
    d.kback&&!battle.targetMotion||d.move||![undefined,0,1].includes(d.reftar))return false;
  const evidence=String(description??'').match(/\bup to (2|3|4|5|two|three|four|five) (targets|allies|enemies)\b/i);
  if(!evidence||!(damage||status?['targets',...(battle.targetSide==='enemy'?['enemies']:[])]:pairedRegen?['targets','allies']:['allies']).includes(evidence[2].toLowerCase()))return false;
  const count=evidence[1].toLowerCase();
  return (Number(count)||({two:2,three:3,four:4,five:5})[count])===limit;
}
function mapEvocationMeta(d,base){
  return {...base,ap:0,tp:0,baseTpAp:0,evocation:true,
    ...(d.wth?{weatherOmitted:true}:{}),
    ...(d.atk_rev?{specialScaling:true}:{})};
}
function mapBattleTargeting(d,abilityId){
  const height=abilityId==='SK_LB_LW_MACR_C'&&d.range_s===0&&d.range_l===1&&d.range_h==null?1:d.range_h;
  return {...abilityTrajectoryData(d),range:{shape:d.range_s??0,radius:d.range_l??0,height:height??(d.range_l&&![2,10,11,13,14].includes(d.range_s)&&!(d.range_s===0&&d.line===1&&d.pierce===1)?null:0),minimum:d.range_m??0,...(d.range_w>1?{width:d.range_w}:{})},
    area:{shape:d.eff_s??0,radius:d.eff_l??0,height:d.eff_h??(d.eff_l?null:0),...(d.eff_w>0?{width:d.eff_w}:{})},maxTargets:d.selectable_target_num??null};
}
// Match immediate, direct HP rows from the archive; do not approximate regen,
// drains, revivals, conditional triggers or ambiguous combinations.
function workshopHealingAction(record,d,effects){
  if(![1,7,8].includes(d.type)||d.timing!==0)return null;
  const hpRows=[];
  let riders=Boolean(d.barrier||d.strength?.length||record.liveBalance?.confirmedEffects?.length),unknown=false;
  for(const kind of ['target','self']){
    for(const id of new Set(record.effectIds?.[kind]??[])){
      const buff=effects[id], b=buff?.data;
      if(!b){unknown=true;continue;}
      for(const row of sourceEffectFields(buff)){
        if(row.type!==1||![10,11,12].includes(row.calc)){riders=true;continue;}
        hpRows.push({row,b,kind,id});
      }
    }
  }
  const healLabel=/\b(?:restores?|recovers?)\b[^.]{0,50}\bHP\b|\bheal(?:s|ing)?\b/i.test(record.description??'');
  if(!hpRows.length&&!(d.eff_type===10&&healLabel))return null;
  const scope=d.target===0?'self':[2,10,12].includes(d.target)?'ally':null;
  const allowSelf=!(d.target===2&&d.selfsel!==1)&&d.selfsel!==2;
  const unsupported=text=>({target:scope,unsupported:text});
  if(!scope||d.eff_dst||![4,10].includes(d.eff_type))return unsupported('This move restores HP conditionally or uses a different targeting rule. Its healing is not calculated.');
  if(hpRows.length!==1||unknown)return unsupported('There is no single verified HP recovery amount for this move.');
  const {row,b,kind,id}=hpRows[0];
  if((scope==='ally'&&kind==='self')||b.timing!==2||b.chktgt||b.turn||b.continues?.length||
    b.rate!=null&&b.rate!==100||row.conditions.length||row.tags.length||row.linkedId||!Number.isInteger(row.value)||row.value<=0)
    return unsupported('This HP recovery depends on a trigger, condition or other archive rule that is not modeled.');
  // The Paladin main/sub records share this exact archived HP recovery row.
  // Confirmed in-game: it uses ordinary MAG/Faith healing despite atk_type 1.
  const confirmedPaladinHeal=id==='BUFF_LW_PLD_M_1_S'&&scope==='self'&&kind==='target'&&
    d.type===1&&d.eff_type===10&&d.atk_type===1&&d.selfsel===1&&
    !(d.range_l||d.eff_l||d.ct_type||d.strength?.length||riders)&&
    b.chktiming===1&&b.val1===90&&b.val11===120&&row.value===120;
  if(row.calc===10||row.calc===12&&d.atk_type!==2&&!confirmedPaladinHeal||row.calc===11&&row.value>100)
    return unsupported('This move uses a healing formula that is not modeled.');
  return {target:scope,allowSelf,kind:row.calc===12?'mag':'maxhp',value:row.value,riders,sourceId:id,area:d.eff_l>0,maxTargets:d.selectable_target_num??null};
}
function mapTripleReaperKoCt(record,skills,effects){
  if(record.id!=='SK_VC_LW_THLA_02_PVA')return null;
  const id='BUFF_VC_LW_THLA_02_PVA_S_2',trigger=record.effectIds?.self?.includes(id)&&effects[id]?.data;
  if(!trigger||trigger.type1!==516||trigger.calc1!==30||trigger.val11!==1||trigger.timing!==2||trigger.rate!==200)return null;
  const linked=skills[trigger.id1];
  const row=linked?.data?.strength?.[0];
  const effectId=linked?.effectIds?.target?.[0]??linked?.effectIds?.self?.[0];
  const effect=effects[effectId]?.data;
  if(!row||row.type!==101||row.formula!==40||row.dst!==7||row.calc!==0||row.val1!==2||row.rate1!==200||
    effect?.type1!==4||effect.calc1!==10||effect.val11!==0||effect.conds?.length!==1||effect.conds[0]!==24)return null;
  return {perEnemy:row.rate1/10,maxEnemies:row.val1};
}
// Verified KO-count curve from Triple Reaper, shared by linked self cash-outs.
function mapKoRecovery(record,skills,effects){
  if(!/\b(?:when (?:an? )?enem(?:y|ies) (?:is|are) KO(?:'d|’d|ed)?|when defeating (?:an? )?enemy)\b/i.test(record.description??''))return [];
  return [...new Set(record.effectIds?.self??[])].flatMap(sourceId=>{
    const parent=effects[sourceId], b=parent?.data, fields=sourceEffectFields(parent);
    if(!fields.length||parent.conditions||b.rate!==200||b.timing!==2||b.chktiming!==2||
      b.chktgt||b.continues?.length)return [];
    return fields.flatMap(link=>{
    if(link.type!==516||link.calc!==30||link.value!==1||link.turns||
      !link.linkedId||link.conditions.length||link.tags.length)return [];
    const child=skills[link.linkedId], d=child?.data, ids=[...(child?.effectIds?.target??[]),...(child?.effectIds?.self??[])];
    if(!d||d.type!==1||d.timing!==0||d.eff_type!==10||d.target!==0||d.selfsel!==1||
      d.eff_l||d.ct_spd||d.ct_spd1||d.cost_ap||d.cost_mp||d.barrier||d.move||d.kback||
      d.strength?.length!==1||ids.length!==1||child.conditions)return [];
    const curve=d.strength[0], payload=effects[ids[0]], data=payload?.data, rows=sourceEffectFields(payload), [value]=rows;
    if(curve.type!==101||curve.formula!==40||curve.dst!==7||curve.calc!==0||
      !Number.isInteger(curve.val1)||curve.val1<1||curve.val1>10||!Number.isInteger(curve.rate1)||curve.rate1<1||
      rows.length!==1||data.timing!==2||data.chktiming!==1||data.chktgt||data.turn||data.continues?.length||
      data.rate!=null&&data.rate!==100||payload.conditions||value.value!==0||value.linkedId||value.tags.length||
      value.conditions.length!==1||value.conditions[0]!==24)return [];
    const base={sourceId,linkedId:child.id,maxEnemies:curve.val1,recipient:'caster',timing:'on-resolve'};
    if(value.type===4&&value.calc===10&&curve.rate1*curve.val1<=1000)return [{...base,op:'raise-ct',perEnemy:curve.rate1/10}];
    if([2,3].includes(value.type)&&value.calc===10)return [{...base,op:'restore-resource',pool:value.type===3?'ap':'tp',perEnemy:curve.rate1}];
    if(value.type===1&&((value.calc===11&&curve.rate1*curve.val1<=100)||value.calc===12))
      return [{...base,op:'restore-hp',unit:value.calc===11?'maxhp':'mag',perEnemy:curve.rate1}];
    return [];
    });
  });
}
function archiveMapBarrier(barrier,description,recipient='self',implicitSelf=false){
  const scope=({1:'all',2:'physical',3:'magical'})[barrier?.tar];
  const text=String(description??'').replace(/\b(Phys|Mag)\.\s+Dmg\b/ig,'$1 Dmg');
  const matched=text.split(/&|\.(?=\s|$)/).find(clause=>/\bbarrier\b/i.test(clause)&&
    (recipient==='ally'?/\ball(?:y|ies)\b/i.test(clause):/\b(?:on self|self a)\b/i.test(clause)||
      implicitSelf&&/^\s*bestows (?:a|an) barrier that (?:reduces|negates)\b/i.test(clause)&&!/\ball(?:y|ies)\b/i.test(clause))&&
    !/\b(?:destroy|remov|seal|nullif|chance|when|if|while)\w*\b/i.test(clause));
  if(scope&&matched&&barrier.type===2&&Number.isSafeInteger(barrier.slife)&&barrier.slife>0&&
     Number.isSafeInteger(barrier.elife)&&barrier.elife>=barrier.slife&&
     /(?:until|taking|takes|receive)[^&.;]*?dmg|(?:certain|fixed|set|amount)[^&.;]*?dmg|dmg[^&.;]*?(?:amount|threshold|limit)/i.test(matched)){
    const typed=/\bphys(?:ical)?\s+(?:dmg|damage)\b/i.test(matched)?'physical':
      /\b(?:mag|magic|magical)\s+(?:dmg|damage)\b/i.test(matched)?'magical':'all';
    if(typed===scope)return {op:'grant-barrier',timing:'on-resolve',scope,capacity:barrier.elife};
  }
  if(!scope||!matched||![3,5].includes(barrier.type)||!Number.isInteger(barrier.val)||barrier.val<1||barrier.val>10||
    !Number.isInteger(barrier.scut)||!Number.isInteger(barrier.ecut)||barrier.scut<1||barrier.ecut<barrier.scut||barrier.ecut>100)return null;
  const physical=/\bphys(?:ical)?(?:\s+(?:dmg|damage|barrier))/i.test(matched);
  const magical=/\b(?:mag|magic|magical)(?:\s+(?:dmg|damage|barrier))/i.test(matched);
  if(scope==='all'&&(physical||magical)||scope==='physical'&&!physical||scope==='magical'&&!magical)return null;
  if(barrier.type===5&&Number(matched.match(/\bfor (\d+) turns?\b/i)?.[1])!==barrier.val)return null;
  return {op:'grant-barrier',timing:'on-resolve',scope,reduction:barrier.ecut,...(barrier.type===5?{turns:barrier.val}:{hits:barrier.val})};
}
// Keep shield recipients tied to archive targeting rather than the recipients
// of neighboring buffs. The barrier compiler rejects conditional and spike lanes.
function mapSupportBarrier(d,description){
  const barrier=d.barrier;
  if(!barrier||d.target===0&&(d.selfsel!==1||!(d.eff_type===1||d.eff_type===4&&!d.eff_l&&!d.range_l)))return null;
  const self=d.target===0;
  const allied=[2,10].includes(d.target)&&(d.target===2?d.selfsel!==1||/\b(?:excluding|other than) self\b/i.test(description??''):d.selfsel===1)&&
    [1,4,10].includes(d.eff_type)&&(d.range_l>0||d.eff_l>0);
  if(!self&&!allied||!self&&barrier.self!=null&&barrier.self!==1)return null;
  const caster=self||barrier.self===1;
  const implicitSelf=self&&d.eff_type===1&&!d.range_l&&!d.eff_l&&[2,3].includes(barrier.type);
  const step=archiveMapBarrier(barrier,description,caster?'self':'ally',implicitSelf);
  return step?{...step,recipient:!self&&caster?'caster':'affected'}:null;
}
// Spikes have a separate status and return packet. Only their explicit
// direct mitigation grant is enabled until the return basis is verified.
function mapSupportSpikes(d,description){
  const b=d.barrier, scope=({1:'all',2:'physical',3:'magical'})[b?.tar];
  if(!scope||![9,11].includes(b.type)||!Number.isInteger(b.val)||b.val<1||b.val>10||
    !Number.isInteger(b.ecut)||b.ecut<1||b.ecut>=100||!Number.isInteger(b.eref)||b.eref<1||b.eref>100||
    ![1,4].includes(d.eff_type)||d.selfsel!==1||d.target!==0&&!(d.target===10&&b.self===1)||
    !/bestows(?:(?![.&]).){0,28}spikes/i.test(description??''))return null;
  const match=(description??'').match(/(?:((?:Physical|Magic|Magical)) )?Spikes(?: \((\d+) times?\))?/i);
  const described=match?.[1]?.toLowerCase();
  if(!match||scope!==(described==='physical'?'physical':described?'magical':'all')||
    b.type===9&&Number(match[2])!==b.val||b.type===11&&!new RegExp('for '+b.val+' turns','i').test(description??''))return null;
  return {op:'grant-spikes',timing:'on-resolve',recipient:'caster',scope,reduction:b.ecut,returnRate:b.eref,
    ...(b.type===9?{hits:b.val}:{turns:b.val})};
}
// Poison’s tick potency is separate from its displayed chance to land.
const mapLinkedStatuses={81:'regen',83:'map-ap-auto-restore',84:'poison',85:'blind',86:'sleep',87:'silence',
  88:'paralysis',89:'confusion',90:'charm',95:'haste',96:'slow',97:'stop',98:'stun',99:'immobilize',100:'disable',
  101:'berserk',102:'doom',104:'reraise',105:'protect',106:'shell',110:'float',113:'courage',92:'toad',502:'frostbite',549:'curse'};
function mapStatusLinkedPlan(d,effects,record){
  const plan=[],sources=new Set(),consumed=new Set(),missing=new Set();
  for(const strength of d.strength??[]){
    if(strength.dst!==21||strength.type!==100||strength.formula!==5||strength.calc!==0||strength.rate1!==100)continue;
    const [condition,ids]=(typeof mapStatusLinkedIndex==='undefined'?{}:mapStatusLinkedIndex)[strength.exc]??[];
    const gate=mapLinkedStatuses[condition];
    if(!gate||!ids?.length)continue;
    const steps=[];
    let complete=true, apLane=false;
    const omissions=[];
    for(const id of ids){
      const effect=effects[id],b=effect?.data,rows=sourceEffectFields(effect);
      if(!b||b.turn||b.chktiming||b.chktgt||b.continues?.length||b.rate!=null&&b.rate!==100&&b.rate!==200||!rows.length){
        complete=false;break;
      }
      // SkillExc confirms the gate; the parent reference confirms the
      // recipient. An enemy status's sibling is never a caster buff.
      const self=record?.effectIds?.self?.includes(id), target=record?.effectIds?.target?.includes(id);
      const bladeLink=gate==='reraise'&&d.target===0&&Boolean(target)&&!self&&b.timing===2&&b.rate===200&&
        ['BUFF_LW_SWD_M_2_2','BUFF_LW_SWD_C_01B_1'].includes(id)&&
        /DEF Piercing Rate.*Debuff Reduction Rate Down.*while Reraise is in effect/i.test(record?.description??'');
      const attritionLink=gate==='protect'&&d.target===0&&Boolean(target)&&!self&&b.timing===2&&
        id==='BUFF_LW_MHA_S_2_S'&&strength.exc==='SKE_LW_MHA_S_2_INIT'&&rows.length===1&&
        /DEF Debuff Res while Protect is in effect/i.test(record?.description??'');
      const apGroup=rows.some(row=>row.type===316)&&['courage','reraise','haste','regen','blind','charm'].includes(gate)&&self!==target&&Boolean(self||target);
      // This untimed pair is driven by the archive Courage predicate, not
      // an ordinary turn timer. Both playable variants share the same child.
      const courageAccuracy=gate==='courage'&&d.target===0&&d.selfsel===1&&target&&!self&&b.timing===2&&
        rows.length===2&&rows.some(row=>row.type===155)&&rows.some(row=>row.type===159)&&
        /raises Accuracy Rate\/Critical Evasion Rate while Courage is in effect/i.test(record?.description??'');
      const couragePhysical=strength.exc==='SKE_FMAM_BRDL_S_2'&&gate==='courage'&&d.target===0&&d.selfsel===1&&target&&!self&&
        b.timing===2&&b.rate===200&&rows.length===1&&
        /(?:raises Phys Dmg while Courage is in effect|Physical Dmg Boost while under Courage)/i.test(record?.description??'')&&
        rows[0].type===517&&rows[0].calc===30&&rows[0].value===20;
      const recipient=bladeLink||apGroup&&(self||d.target===0)?'caster':'affected';
      for(const row of rows){
        const attached={...row,turns:1};
        const ctBlock=row.type===534&&row.calc===40&&row.value==null&&!row.linkedId&&!row.conditions.length&&!row.tags.length;
        // Positive archive value reduces cost. Increases use a separate
        // rule and are not promoted by this pass.
        const ap=apGroup&&recipient==='caster'&&row.type===316&&row.calc===1&&
          !row.linkedId&&!row.conditions.length&&!row.tags.length&&Number.isInteger(row.value)&&row.value>0&&row.value<100
          ?{status:'stat',key:'ap-cost-reduction',amount:row.value,percent:false,probability:100,name:'AP Consumption Down'}:null;
        const immune=gate==='courage'&&d.target===0&&Boolean(target)&&!self&&b.timing===2&&
          [88,89].includes(row.type)&&row.calc===40&&row.value==null&&!row.linkedId&&!row.conditions.length&&!row.tags.length&&
          /nullifies Paralysis\/Confusion while Courage is in effect/i.test(record?.description??'');
        const linkedCrit=gate==='protect'&&strength.exc==='SKE_LW_DRG_M_3_S_3'&&d.target===0&&
          Boolean(target)&&!self&&b.timing===2&&row.type===158&&row.calc===1&&row.value===25&&
          !row.linkedId&&!row.conditions.length&&!row.tags.length&&
          /Critical Hit Rate & significantly raises Reaction Block Rate while Protect is in effect/i.test(record?.description??'')
          ?{status:'stat',key:'crt',amount:row.value,percent:false,probability:100,name:'Critical Hit Rate'}:null;
        if(bladeLink&&row.type===509&&row.calc===30&&row.value===1&&
          row.linkedId==='BUFF_LW_SWD_M_2_2_EN'&&!row.conditions.length&&!row.tags.length){
          // Full archive: type 363/calc 1, max -30; timing 1 is
          // SkillBefore, chktiming 6 is SkillAfter, not a recipient turn.
          steps.push({op:'apply-status-linked',recipient:'caster',timing:'on-resolve',gate,
            effect:{status:'attack-local-weakening',amount:-30,turns:null,name:'Debuff Reduction Rate Down'},
            sourceId:id,sourceType:row.type,sourceCalc:row.calc,sourceValue:row.value,linkedId:row.linkedId});
          continue;
        }
        const linkedDefRes=attritionLink&&row.type===203&&row.calc===1&&row.value===50&&
          !row.linkedId&&!row.conditions.length&&!row.tags.length
          ?{status:'stat',key:'def-debuff-res',amount:row.value,percent:false,probability:100,name:'DEF Debuff Res'}:null;
        const survivalStat=courageAccuracy&&[155,159].includes(row.type)&&row.calc===1&&row.value===30&&
          !row.linkedId&&!row.conditions.length&&!row.tags.length
          ?{status:'stat',key:row.type===155?'hit':'crta',name:row.type===155?'Accuracy Rate':'Critical Evasion Rate',
            amount:row.value,percent:false,probability:100}:null;
        const stat=ap??linkedCrit??linkedDefRes??survivalStat??(ctBlock?{status:'ct-up-block'}:
          immune?{status:'linked-ailment-immunity',key:permanentAilments[row.type][0],name:permanentAilments[row.type][1]+' immunity'}:
          apGroup&&[316,350].includes(row.type)?null:mapFinalDamageDebuff(attached,b,true)??mapSimpleTimedBuffRow(attached,b));
        if(!['stat','ct-up-block','linked-ailment-immunity'].includes(stat?.status)){
          if(apGroup&&recipient==='caster'){omissions.push(mapSupportGapLabel(row));continue;}
          complete=false;break;
        }
        apLane||=Boolean(ap);
        steps.push({op:'apply-status-linked',recipient,timing:'on-resolve',
          gate,effect:{...stat,turns:null},sourceId:id,sourceType:row.type,sourceCalc:row.calc,sourceValue:row.value,
          ...(survivalStat||couragePhysical?{requiresNewStatus:true,verifyPriorSurvival:true}:{})});
      }
      if(!complete)break;
    }
    const bladePen=steps.some(step=>step.gate==='reraise'&&step.recipient==='caster'&&step.effect.key==='def-pen'&&
      step.sourceType===314&&step.sourceCalc===1&&step.sourceValue===30&&
      ['BUFF_LW_SWD_M_2_2','BUFF_LW_SWD_C_01B_1'].includes(step.sourceId));
    if(complete&&steps.length&&(!omissions.length||apLane||bladePen)){
      const needsOwnStatus=apLane||bladePen||steps.some(step=>['ct-up-block','linked-ailment-immunity'].includes(step.effect.status));
      plan.push(...steps.map(step=>needsOwnStatus?{...step,requiresNewStatus:true}:step));for(const id of ids)sources.add(id);consumed.add(strength);
      for(const reason of omissions)missing.add(reason);
    }
  }
  return {plan,sources,consumed,missing:[...missing]};
}
function mapDamagePoison(record,d,effects,battle,hits,linked){
  if(d.type!==1||d.eff_type!==2||d.timing!==0||battle.unsupported||hits!==1||
    !['instant','pending'].includes(battle.cast)||(d.strength??[]).some(row=>!linked?.consumed.has(row))||d.move||d.kback||d.pierce||
    d.invtag?.length||record.conditions||record.effectIds?.self?.length||
    !/chance of inflicting Poison for 3 turns/i.test(record.description??''))return null;
  const ids=(record.effectIds?.target??[]).filter(id=>!linked?.sources.has(id));
  if(ids.length!==1)return null;
  const buff=effects[ids[0]],b=buff?.data,rows=sourceEffectFields(buff),r=rows[0];
  if(rows.length!==1||b?.timing!==2||b.chktiming!==2||b.chktgt||b.continues?.length||
    !Number.isInteger(b.rate)||b.rate<1||b.rate>100||r.type!==84||r.calc!==21||
    r.turns!==3||!Number.isInteger(r.value)||r.value<1||r.value>100||r.conditions.length||r.tags.length||r.linkedId)return null;
  return {key:'poison',name:'Poison',turns:r.turns,potency:r.value,sourceId:ids[0]};
}
// Only exact on-hit, single-hit status grants with no other archive rider.
function mapAfterHitManualAilment(record,d,effects,battle,hits){
  const ids=record.effectIds?.target??[];
  const buff=ids.length===1?effects[ids[0]]:null, data=buff?.data, rows=sourceEffectFields(buff), [row]=rows;
  if(d.type!==1||d.eff_type!==2||d.timing!==0||
    battle.cast!=='instant'&&!(battle.cast==='pending'&&row?.type===98)||battle.unsupported||
    hits!==1||d.strength?.length||d.move||d.kback||d.pierce||d.range_w||d.selectable_target_num>1||
    d.barrier||d.invtag?.length&&!battle.excludesFloat||record.conditions||record.liveBalance?.confirmedEffects?.length||
    record.effectIds?.self?.length||ids.length!==1)return null;
  if(data?.timing!==2||data.chktgt||data.continues?.length||
    !Number.isInteger(data.rate)||data.rate<1||data.rate>100||
    rows.length!==1||![89,96,98,99,100].includes(row.type)||row.calc!==30||row.conditions.length||row.tags.length||row.linkedId||
    !Number.isInteger(row.turns)||row.turns<1||row.turns>4)return null;
  // At max skill level, standard Slow reduces CT gain by 50%. Its start-check
  // is distinct from the effect's on-hit application timing (timing: 2).
  if(row.type===96?(data.chktiming!==1||data.val11!==50):data.chktiming!==2)return null;
  const [,name]=damageAilments[row.type],key=({89:'confusion',96:'slow',98:'stun',99:'immobilize',100:'disable'})[row.type];
  const described=String(record.description??'').match(/\bchance of inflicting (Confusion|Slow|Stun|Immobilize|Disable) for (\d+) turns?\b/i);
  if(!described||described[1].toLowerCase()!==name.toLowerCase()||Number(described[2])!==row.turns||
    /\badditional effect\b/i.test(record.description))return null;
  return {key,name,turns:row.turns,sourceId:ids[0]};
}
// Ordinary damage actions use the same per-target ailment resolver as
// status actions. Compile only archive signatures with modeled turn behavior.
// Separate the two tracks. A retained track still breaks on a later
// incompatible hit; this only suppresses the target's usual turn-start reset.
function mapChainRetention(record,d,effects,battle){
  if(battle.unsupported||battle.resourceDrain||d.invtag?.length||record.conditions||record.liveBalance?.confirmedEffects?.length)return [];
  return [...new Set(record.effectIds?.target??[])].flatMap(sourceId=>{
    const buff=effects[sourceId],b=buff?.data;
    if(!b||buff.conditions||b.timing!==2||b.chktiming!==2||b.chktgt||b.continues?.length||
      b.rate!==100||!Number.isInteger(b.turn)||b.turn<1||b.turn>3)return [];
    return sourceEffectFields(buff).flatMap(row=>{
      const track=({519:'type',520:'element'})[row.type];
      if(!track||row.calc!==30||row.value||row.linkedId||row.tags.length||row.conditions.length)return [];
      return [{track,turns:b.turn,sourceId,sourceType:row.type,sourceCalc:row.calc}];
    });
  });
}
function mapImpactAilments(record,d,effects,battle,targetCountEffects=[],allowCritical=false,statusLinked=null){
  if(battle.unsupported||battle.resourceDrain||d.invtag?.length||record.conditions||record.liveBalance?.confirmedEffects?.length)return [];
  const chanceCurves=d.strength?.filter(row=>row.dst===8)??[];
  if(chanceCurves.length>1||chanceCurves.length&&!targetCountEffects.some(row=>row.dst===8)||
    d.strength?.some(row=>row.dst===21&&row.exc&&!statusLinked?.consumed.has(row)))return [];
  const rows=[];
  const possible=new Set([84,86,96,97,98,99,100,102,502,549]);
  const seen=new Set(), duplicates=new Set();
  for(const sourceId of new Set(record.effectIds?.target??[])){
    const buff=effects[sourceId],b=buff?.data;
    if(!b||b.timing!==2&&!(allowCritical&&b.timing===4)||b.chktgt||b.continues?.length||buff.conditions||!Number.isInteger(b.rate)||b.rate<1||b.rate>100)continue;
    for(const row of sourceEffectFields(buff)){
      if(!possible.has(row.type)||row.calc!==([84,502].includes(row.type)?21:30)||row.conditions.length||row.tags.length||row.linkedId||
        b.chktiming!==(row.type===97?10:[96,102].includes(row.type)?1:2)||
        row.type===97&&(b.timing!==2||b.turn!==30)||
        row.type===96&&row.value!==50||
        row.type===502&&(b.timing!==2||row.value!==10||![2,3].includes(b.turn))||
        row.type===84&&(!Number.isInteger(row.value)||row.value<1||row.value>100))continue;
      const key=mapLinkedStatuses[row.type], name=damageAilments[row.type]?.[1];
      const turns=row.type===102?row.value:row.turns;
      if(!name||!key||!Number.isInteger(turns)||turns<1||turns>(row.type===97?30:5)||
        (row.type===102&&b.turn!==turns+1))continue;
      if(seen.has(key)){duplicates.add(key);continue;}
      seen.add(key);
      rows.push({key,name,turns,sourceId,sourceType:row.type,sourceCalc:row.calc,...(row.type===97?{clock:'ticks'}:{}),...(b.timing===4?{criticalOnly:true}:{}),...([84,502].includes(row.type)?{potency:row.value}:{})});
    }
  }
  return rows.filter(row=>!duplicates.has(row.key));
}
function mapNeutralMaxHp(d,description,battle){
  return d.eff_type===3&&d.eff_dst===0&&d.atk_base===52&&d.atk_type==null&&d.atk_det===0&&
    d.elem?.length===1&&d.elem[0]===0&&d.crt_hit===-100&&d.timing===0&&battle?.cast==='instant'&&
    !d.eff_l&&!d.combo_num&&!d.strength?.length&&!d.move?.ismov&&!d.kback&&d.target===12&&
    /\bbased on own Max HP\b/i.test(description??'')&&battle.hpDrainPercent===100;
}
function mapResolveCasterResources(record,d,effects,battle){
  const description=record.description??'';
  const fixedLegacy=fixedRecoveryNotHpAbsorb(record.id,d,description);
  if(battle.unsupported||battle.resourceDrain||d.eff_type!==2&&!fixedLegacy||d.timing!==0||
    !['instant','pending'].includes(battle.cast)||record.conditions||
    record.liveBalance?.confirmedEffects?.length&&!fixedLegacy||
    d.strength?.some(row=>row.dst===8||row.dst===21||row.dst===22))return [];
  const out=[];
  for(const pool of ['ap','tp']){
    const text=pool.toUpperCase(), pattern=new RegExp('^(?:also )?(?:recovers?|restores?) (?:the )?(?:own|caster[’\']s|user[’\']s) '+text+'(?: *\\([^)]*\\))?$', 'i');
    // Only a standalone unconditional self-recovery clause. A KO, hit,
    // critical, drain or per-target rider is a different trigger.
    if(!description.split(/&|[.;]/).some(clause=>pattern.test(clause.trim())))continue;
    const rows=[];
    let ambiguous=false;
    for(const id of new Set(record.effectIds?.self??[])){
      const buff=effects[id],b=buff?.data;
      for(const row of sourceEffectFields(buff)){
        if(row.type!==(pool==='ap'?3:2))continue;
        if(b.timing!==2||b.chktiming!==1||b.chktgt||b.turn||b.continues?.length||buff.conditions||
          b.rate!=null&&b.rate!==100||row.conditions.length||row.tags.length||row.linkedId||
          ![10,11].includes(row.calc)||!Number.isInteger(row.value)||row.value<=0||(row.calc===11?row.value>100:row.value>999)){
          ambiguous=true;continue;
        }
        rows.push({op:'restore-resource',pool,amount:row.value,percent:row.calc===11,recipient:'caster',timing:'on-resolve',sourceId:id});
      }
    }
    if(!ambiguous&&rows.length===1)out.push(rows[0]);
  }
  const hpText=/^\s*(?:also )?(?:recovers?|restores?) (?:a set percentage of )?own HP(?: *\([^)]*\)| by \d+%)?\s*$/i;
  if(fixedLegacy||description.split(/&|[.;]/).some(clause=>hpText.test(clause))){
    const rows=[];
    for(const id of new Set(record.effectIds?.self??[])){
      const buff=effects[id],b=buff?.data;
      if(!b||b.timing!==2||b.chktiming!==1||b.chktgt||b.turn||b.continues?.length||
        b.rate!=null&&b.rate!==100||buff.conditions)continue;
      for(const row of sourceEffectFields(buff)){
        if(row.type!==1||row.calc!==11||row.conditions.length||row.tags.length||row.linkedId||
          !Number.isInteger(row.value)||row.value<1||row.value>100)continue;
        rows.push({op:'restore-hp',unit:'maxhp',amount:row.value,recipient:'caster',timing:'on-resolve',sourceId:id,sourceType:1,sourceCalc:11,sourceValue:row.value});
      }
    }
    if(rows.length===1)out.push(rows[0]);
  }
  return out;
}

function mapOrdinarySurvival(row,b,description,oneUse=false){
  if(!b||b.timing!==2||b.chktgt||b.continues?.length||
    row.conditions.length||row.tags.length||row.linkedId||b.turn&&!row.turns)return null;
  const existing=b.rate===200&&!b.chktiming;
  const timed=[undefined,null,100,200].includes(b.rate)&&b.chktiming===1&&
    Number.isInteger(row.turns)&&row.turns>=1&&row.turns<=6;
  if(!existing&&!timed)return null;
  if(row.type===113&&row.calc===30&&row.value==null)
    return {status:'courage',turns:row.turns,probability:100};
  if(row.type===104&&row.calc===11&&Number.isInteger(row.value)&&row.value>0&&row.value<=100&&
    /\breraise\b/i.test(description??'')&&(!row.turns||row.turns<=6))
    return {status:'reraise',rate:row.value,turns:row.turns,probability:100,...(oneUse?{oncePerBattle:true}:{})};
  return null;
}
function mapPreDamageCasterAccuracy(record,d,effects,battle){
  if(battle.unsupported||battle.resourceDrain||d.timing!==0||record.conditions||
    record.liveBalance?.confirmedEffects?.length||d.invtag?.length)return [];
  const prose=record.description??'', split=prose.search(/\bdeals?\b/i);
  if(split<1)return [];
  const setup=prose.slice(0,split).split(/&|\.(?=\s|$)/).filter(clause=>
    /^\s*(?:significantly )?raises? own\b/i.test(clause)&&/\bAccuracy(?: Rate)?\b/i.test(clause)&&
    /\bfor [1-6] turns?\b/i.test(clause)&&!/\b(?:chance|when|while|if|on hit)\b/i.test(clause));
  if(!setup.length)return [];
  return [...new Set(record.effectIds?.self??[])].flatMap(sourceId=>{
    const buff=effects[sourceId],b=buff?.data;
    if(!b||buff.conditions||b.timing!==1||b.chktgt||b.chktiming!==2||
      b.continues?.length||b.rate!=null&&b.rate!==100)return [];
    return sourceEffectFields(buff).flatMap(row=>
      row.type===155&&row.calc===1&&Number.isSafeInteger(row.value)&&row.value>0&&row.value<=100&&
      row.turns&&row.turns<=6&&!row.linkedId&&!row.conditions.length&&!row.tags.length?
      [{status:'stat',key:'hit',name:'Accuracy',amount:row.value,turns:row.turns,
        sourceId,sourceType:row.type,sourceCalc:row.calc}]:[]);
  });
}
// Ordinary caster buffs whose archive timing and prose place them before damage.
// Match an explicit pre-damage clause and the archive timing. Preserve
// separately verified legacy piercing and exclude conditional grants.
const mapOpeningDirectBoosts={517:['physical-boost',/\bbestows? Physical Dmg Boost on self\b/i],
  518:['magic-boost',/\bbestows? Magic Dmg Boost on self\b/i]};
const mapOpeningCasterStats={347:['healing-power',1,/\bHealing Power\b/i],21:['atk',2,/\bATK\b/i],23:['mag',2,/\bMAG\b/i],
  27:['luk',2,/\bLuck\b/i],157:['crit-dmg',1,/\bCritical (?:Dmg|Damage)\b(?! Res)/i],61:['atk-type-1',1,/\bSlash (?:ATK|Attack)\b/i]};
function mapPreDamageCasterStats(record,d,effects,battle){
  if(battle.unsupported||battle.resourceDrain||d.timing!==0||record.conditions||
    record.liveBalance?.confirmedEffects?.length||d.invtag?.length)return [];
  const prose=record.description??'',split=prose.search(/\bdeals?\b/i);
  if(split<1)return [];
  const phases=prose.slice(0,split).split(/&|\.(?=\s|$)/).filter(clause=>
    /^\s*(?:\[Chain \d+\]\s*)?(?:(?:significantly )?raises? own\b|bestows? (?:Physical|Magic) Dmg Boost on self\b)/i.test(clause)&&
    !/\b(?:chance|when|while|if|on hit)\b/i.test(clause));
  if(!phases.length)return [];
  return [...new Set(record.effectIds?.self??[])].flatMap(sourceId=>{
    const buff=effects[sourceId],b=buff?.data;
    if(!b||buff.conditions||b.timing!==1||b.chktgt||b.chktiming!==2||
      b.continues?.length||b.rate!=null&&b.rate!==100&&b.rate!==200)return [];
    return sourceEffectFields(buff).flatMap(row=>{
      const boost=mapOpeningDirectBoosts[row.type];
      if(b.rate===200&&!(boost&&row.calc===30))return [];
      const lane=permanentCombat[row.type],legacy=timedAttackPiercingSources.get(record.id)?.has(sourceId);
      const piercing=!legacy&&lane?.[0].endsWith('-pen')?lane:null;
      const piercingText=piercing?.[2].replace(/Attack Res/g,'(?:(?:Attack|Atk) )?Res').replace(/Damage Reduction/g,'(?:Damage|Dmg) Reduction');
      const spec=boost?[boost[0],30,boost[1]]:piercing?
        [piercing[0],piercing[1],new RegExp('\\b'+piercingText+'\\b','i')]:mapOpeningCasterStats[row.type];
      if(!spec||row.calc!==spec[1]||!Number.isSafeInteger(row.value)||row.value<=0||row.value>100||
        row.linkedId||row.conditions.length||row.tags.length)return [];
      const signal=phases.filter(clause=>spec[2].test(clause));
      if(row.type===157&&row.turns===null&&b.turn==null&&signal.some(clause=>!(/\b(?:for|until)\b/i.test(clause)))){
        // An opening grant with no duration is part of this damage window only.
        return [{status:'stat',key:'crit-dmg',name:'Critical Damage',amount:row.value,percent:false,
          turns:null,damageWindowOnly:true,sourceId,sourceType:row.type,sourceCalc:row.calc}];
      }
      if(!row.turns||row.turns>6||!signal.some(clause=>new RegExp('\\bfor '+row.turns+' turns?\\b','i').test(clause)))return [];
      const compiled=mapSimpleTimedBuffRow(row,b);
      if(compiled?.status!=='stat'||compiled.key!==spec[0])return [];
      return [{...compiled,sourceId,sourceType:row.type,sourceCalc:row.calc}];
    });
  });
}
function mapDamageCasterGrants(record,d,effects,battle){
  if(battle.unsupported||battle.resourceDrain||d.timing!==0||record.conditions||
    record.liveBalance?.confirmedEffects?.length||d.invtag?.length)return [];
  const description=record.description??'';
  const damageAt=description.search(/\bdeals?\b/i);
  const text=damageAt<0?'':description.slice(damageAt);
  const phases=text.split(/&|\.(?=\s|$)/).filter(clause=>
    !/\b(?:upon|on a hit|on hit|when|while|if|additional effect|chance|critical|removed after|until)\b/i.test(clause));
  const safeCourage=phases.some(clause=>/\b(?:bestows? .*\bCourage\b|will survive fatal Dmg to self)\b/i.test(clause)&&!/\b(?:targets?|enemies|allies)\b[^,]*\bCourage\b/i.test(clause));
  const safeReraise=phases.some(clause=>/\bbestows? .*\bReraise\b.*\bon self\b/i.test(clause));
  const signal={
     spd:/\b(?:AGI|Agility)\b/i,atk:/\bATK\b/i,mag:/\bMAG\b/i,def:/\bDEF\b(?! Piercing)/i,
     mnd:/\bSPR\b(?! Piercing)/i,uar:/\bUnit Attack Res\b(?! Piercing)/i,aar:/\bArea Attack Res\b(?! Piercing)/i,
     hit:/\bAccuracy\b/i,avd:/(?<!Critical )\bEvasion\b/i,
     range:/\bRange\b/i,crt:/\bCritical Hit Rate\b/i,crta:/\bCritical Evasion Rate\b/i,'crit-dmg':/\bCritical (?:Dmg|Damage)\b(?! Res)/i,
     'physical-boost':/\bPhys(?:ical)? Dmg\b(?! Reduction)/i,'magic-boost':/\bMagic Dmg\b(?! Reduction)/i,
     'def-pen':/\bDEF Piercing Rate\b/i,'spr-pen':/\bSPR Piercing Rate\b/i,
     'slash-pen':/\bSlash Attack Res Piercing Rate\b/i,'pierce-pen':/\bPierce Attack Res Piercing Rate\b/i,
     'unit-pen':/\bUnit Attack Res Piercing Rate\b/i,'area-pen':/\bArea Attack Res Piercing Rate\b/i,'physical-dr':/\bPhys(?:ical)? Dmg Reduction\b(?! Piercing| for Wider)/i,
     'magic-dr':/\bMagic Dmg Reduction\b(?! Piercing| for Wider)/i
  };
  const out=[];
  for(const id of new Set(record.effectIds?.self??[])){
    const buff=effects[id],b=buff?.data;
    if(!b||b.timing!==2||b.chktgt||b.continues?.length||buff.conditions||![null,undefined,100,200].includes(b.rate))continue;
    for(const row of sourceEffectFields(buff)){
      const survival=(safeCourage&&row.type===113||safeReraise&&row.type===104)?mapOrdinarySurvival(row,b,description,d.count===1):null;
      const stat=[1,2].includes(b.chktiming)&&row.turns&&row.turns<=6&&
        (b.rate!==200&&row.value>0||row.type===522)?mapSimpleTimedBuffRow(row,b):null;
      const protection=stat?.status==='nullifyGuaranteed'&&phases.some(clause=>
        /\bnullifies Guaranteed Hit against self\b/i.test(clause));
      const accepted=stat?.status==='stat'&&signal[stat.key]&&phases.some(clause=>
        /^\s*(?:also )?(?:significantly )?raises?\s/i.test(clause)&&
        !/\b(?:targets?|all(?:y|ies)|enemies|enemy|behind)\b/i.test(clause)&&
        (!/\bCritical\b/i.test(clause)||['crt','crta','crit-dmg'].includes(stat.key))&&signal[stat.key].test(clause));
      const stance=stat&&['haste','protect','shell','regen'].includes(stat.status)&&phases.some(clause=>{
        if(!/^\s*(?:for \d+ turns?,? )?(?:also )?bestows?\b/i.test(clause))return false;
        const keyword=stat.status==='haste'?/\bHaste\b/i:stat.status==='protect'?/\bProtect\b/i:stat.status==='regen'?/\bRegen\b/i:/\bShell\b/i;
        return keyword.test(clause)&&!/\b(?:target|all(?:y|ies)|enemies|enemy)\b/i.test(clause);
      });
      const lowersCost=stat?.key==='ap-cost-reduction'&&b.chktiming===2&&phases.some(clause=>
        /^\s*(?:also )?lowers? own AP Consumption for \d+ turns?\s*$/i.test(clause));
      const maxHp=!battle.hpDrainPercent&&phases.some(clause=>/\braises? (?:own )?[^.;]{0,75}\bMax HP\b/i.test(clause)&&
        !/\b(?:target|all(?:y|ies)|enemy|enemies)\b/i.test(clause))?mapMatchedMaxHp(row,b,text):null;
      const effect=mapChargeDispelGuard(row,b,description)??survival??maxHp??(accepted||stance||protection||lowersCost?stat:null);
      if(effect)out.push({op:'apply-timed',recipient:'caster',timing:'on-resolve',sourceId:id,
        sourceType:row.type,sourceCalc:row.calc,sourceValue:row.value,effect});
    }
  }
  return out;
}
function mapDirectRearCritical(record,d,effects,battle,hits){
  if(battle.unsupported||battle.cast!=='instant'||d.eff_type!==2||d.atk_det!==1||d.eff_l||hits!==1||d.strength?.length||d.barrier||d.move||d.kback||d.invtag?.length||record.conditions||
    !/when attacking from behind: lowers Slash Res(?:\/DEF)? before dealing Dmg & Guaranteed Critical Hit\.$/i.test(record.description??''))return null;
  const self=record.effectIds?.self??[],target=record.effectIds?.target??[];
  if(self.length!==1||target.length!==1)return null;
  const sameGate=row=>row.conditions.length===1&&row.conditions[0]===19&&!row.tags.length&&!row.linkedId;
  const flags=sourceEffectFields(effects[self[0]]);
  if(flags.length!==2||flags.map(row=>row.type).sort().join(',')!=='116,117'||!flags.every(row=>sameGate(row)&&row.timing===1&&row.calc===30))return null;
  const rows=sourceEffectFields(effects[target[0]]);
  if(!rows.length||rows.length>2||!rows.every(row=>sameGate(row)&&row.timing===1&&row.turns===1&&
    (row.type===61&&row.calc===3||row.type===22&&row.calc===1)&&Number.isInteger(row.value)&&row.value<0))return null;
  return rows.map(row=>({status:'stat',key:row.type===61?'asl':'def',amount:row.value,turns:row.turns,
    name:row.type===61?'Slash Res':'DEF',probability:100}));
}
// This archive form changes the AP pool along a straight Pierce ray. The
// linked records for a generic AP hit still have to be compiled independently.
function mapPiercingPhysicalApDamage(d,description){
  return d.eff_type===2&&d.eff_dst===2&&d.target===12&&d.atk_base===1&&d.atk_type===1&&d.atk_det===2&&
    d.atk_formula===0&&[d.atk_formula_t1,d.atk_formula_t2,d.atk_formula_t3].every(Number.isFinite)&&d.atk_formula_t4==null&&
    d.elem_pri===1&&!d.elem?.length&&d.timing===0&&(d.ct_spd1??d.ct_spd??0)===0&&
    [0,1].includes(d.range_s)&&d.line===1&&d.pierce===1&&Number.isInteger(d.range_l)&&d.range_l>0&&
    Number.isInteger(d.range_h)&&!d.range_w&&!d.eff_l&&!d.selfsel&&!(d.selectable_target_num>1)&&
    !d.combo_num&&!d.move?.ismov&&!d.kback&&!d.barrier&&!d.bbrk&&!d.invtag?.length&&!d.strength?.length&&
    /^Reduces target.s AP & Piercing\.?$/i.test(description??'');
}
function mapPhysicalApDamage(record,d,battle){
  const absorbs=d.eff_type===3, prose=record.description??'';
  if(!record.conditions&&battle?.cast==='instant'&&mapPiercingPhysicalApDamage(d,prose))return true;
  return [2,3].includes(d.eff_type)&&d.eff_dst===2&&d.atk_base===1&&d.atk_type===1&&d.atk_det===1&&
    d.atk_formula===1&&Number.isFinite(d.atk_formula_t1)&&d.elem?.length===1&&d.elem[0]===0&&
    d.timing===0&&battle?.cast==='instant'&&!d.eff_l&&!d.combo_num&&!d.move?.ismov&&!d.kback&&
    !d.barrier&&!d.invtag?.length&&d.target===12&&!record.conditions&&
    /^Reduces target.s AP/i.test(prose)&&
    (absorbs?/absorbs portion of Dmg dealt/i.test(prose):!d.strength?.length);
}
// Same physical resource operator as AP Break, sent to the TP pool.
// The only linked payload is a separate deterministic current-CT reduction.
function mapPhysicalTpBreak(record,d,battle){
  return d.type===1&&d.eff_type===2&&d.eff_dst===1&&d.target===12&&d.atk_base===1&&d.atk_type===1&&d.atk_det===1&&
    d.atk_formula===1&&Number.isFinite(d.atk_formula_t1)&&d.elem?.length===1&&d.elem[0]===0&&d.timing===0&&
    battle?.cast==='instant'&&!d.eff_l&&!d.combo_num&&!d.move&&!d.kback&&!d.barrier&&!d.invtag?.length&&!d.strength?.length&&
    !d.line&&!d.pierce&&!d.selectable_target_num&&!record.conditions&&!record.effectIds?.self?.length&&
    record.effectIds?.target?.length===1&&/^Reduces target.s TP & lowers CT \(M\)\.$/i.test(record.description??'');
}
// Non-elemental, target-locked magical TP absorption. Match the complete
// archive shape, not the English name or the TP destination alone.
function mapMagicalTpDrain(record,d,battle){
  return d.type===1&&d.eff_type===3&&d.eff_dst===1&&d.atk_base===3&&d.atk_type===2&&d.atk_det===5&&
    d.atk_formula===0&&[d.atk_formula_t1,d.atk_formula_t2,d.atk_formula_t3].every(Number.isFinite)&&d.atk_formula_t4==null&&
    d.elem?.length===1&&d.elem[0]===0&&!d.elem_pri&&d.timing===0&&battle?.cast==='pending'&&d.ct_type===1&&d.ct_lock===1&&
    [0,1].includes(d.range_s)&&Number.isInteger(d.range_l)&&d.range_l>0&&Number.isInteger(d.range_h)&&d.range_h>=0&&
    !d.eff_l&&!d.combo_num&&!d.strength?.length&&!d.move?.ismov&&!d.kback&&!d.hp_cost&&!d.barrier&&!d.bbrk&&
    !d.line&&!d.pierce&&!d.range_w&&!d.selfsel&&!(d.selectable_target_num>1)&&!d.invtag?.length&&!d.cost_mp&&
    d.target===12&&/^Absorbs target.s TP\.$/i.test(record.description??'')&&
    !record.effectIds?.target?.length&&!record.effectIds?.self?.length&&!record.conditions;
}
function mapNeutralMaxAp(record,d,battle){
  return d.eff_type===3&&d.eff_dst===2&&d.atk_base===60&&d.atk_type==null&&d.atk_det==null&&
    d.elem?.length===1&&d.elem[0]===0&&d.crt_hit===-100&&d.timing===0&&battle?.cast==='instant'&&
    !d.eff_l&&!d.combo_num&&!d.strength?.length&&!d.move?.ismov&&!d.kback&&!d.hp_cost&&!d.barrier&&
    d.target===12&&/^Absorbs target.s AP\.$/i.test(record.description??'')&&
    !record.effectIds?.target?.length&&!record.effectIds?.self?.length&&!record.conditions;
}
function mapNeutralMaxTp(record,d,battle){
  return d.eff_type===3&&d.eff_dst===1&&d.atk_base===56&&d.atk_type==null&&[undefined,0].includes(d.atk_det)&&
    d.elem?.length===1&&d.elem[0]===0&&d.timing===0&&battle?.cast==='instant'&&
    !d.eff_l&&!d.combo_num&&!d.strength?.length&&!d.move?.ismov&&!d.kback&&!d.hp_cost&&!d.barrier&&
    !d.cost_mp&&d.target===12&&/^Absorbs target.s TP\.$/i.test(record.description??'')&&
    !record.effectIds?.target?.length&&!record.effectIds?.self?.length&&!record.conditions;
}
// Deterministic stat rows with verified live consumers. A lane's compiled
// store is shared by support buffs, pre-hit riders, and after-hit riders.
const mapDamageDefenseStatTypes={366:['crit-dmg-res',1],50:['all-element-res',3],356:['type-chain-res',1],357:['element-chain-res',1],22:['def',1],24:['mnd',1],310:['uar',1],311:['aar',1],
  ...Object.fromEntries(Object.entries(permanentResistanceFields).map(([type,key])=>[type,[key,3]]))};
const mapAfterHitStatDebuffTypes={...mapDamageDefenseStatTypes,
  21:['atk',2],23:['mag',2],25:['dex',2],26:['spd',2],27:['luk',2],
  155:['hit',1],156:['avd',1],192:['brv',1],193:['fai',1],157:['crit-dmg',1],158:['crt',1],159:['crta',1],152:['range',1],
  ...Object.fromEntries(Object.entries(permanentCombat).filter(([,a])=>a[0].endsWith('-pen')).map(([type,a])=>[type,[a[0],a[1]]])),
  347:['healing-power',1],356:['type-chain-res',1],357:['element-chain-res',1],28:['mov',1],29:['jmp',1]};
// These are outgoing/incoming final-damage debuffs, not stat resistance or DR.
function mapFinalDamageDebuff(row,b,statusLinked=false){
  const spec=({536:['physical-damage-down','Physical Dmg Down',-1,2],
    537:['magic-damage-down','Magic Dmg Down',-1,2],
    565:['physical-taken-up','Physical Dmg Taken Up',1,1],
    566:['magic-taken-up','Magic Dmg Taken Up',1,1]})[row.type];
  if(!spec||row.calc!==30||row.conditions.length||row.tags.length||row.linkedId||
    !Number.isInteger(row.value)||row.value<1||row.value>100||!Number.isInteger(row.turns)||row.turns<1||
    b.rate!==200||b.chktgt||b.continues?.length||
    (statusLinked?Boolean(b.chktiming)||b.timing!==2:
      b.chktiming!==spec[3]||!(spec[2]<0?b.timing===2:[1,2].includes(b.timing))))return null;
  return {status:'stat',key:spec[0],name:spec[1],amount:row.value*spec[2],archiveAmount:row.value,
    percent:false,turns:row.turns,probability:100};
}
function mapTimedDamageDebuffs(record,effects,timing){
  if(record.conditions||record.liveBalance?.confirmedEffects?.length)return [];
  const lanes=timing===1?mapDamageDefenseStatTypes:mapAfterHitStatDebuffTypes;
  const out=[];
  for(const sourceId of new Set(record.effectIds?.target??[])){
    const buff=effects[sourceId],b=buff?.data;
    if(!b||b.timing!==timing||!(timing===1?[1]:[1,2]).includes(b.chktiming)||b.chktgt||b.continues?.length||buff.conditions||
      ![undefined,null,100,200].includes(b.rate))continue;
    for(const row of sourceEffectFields(buff)){
      if([1,2].includes(timing)&&row.type===363&&row.calc===1&&b.chktiming===1&&b.rate!==200&&
        Number.isInteger(row.value)&&row.value<0&&row.value>=-100&&
        Number.isInteger(row.turns)&&row.turns>=1&&row.turns<=4&&
        !row.conditions.length&&!row.tags.length&&!row.linkedId){
        out.push({status:'stat',key:'debuff-weakening',name:'Debuff Weakening Down',amount:row.value,percent:false,
          turns:row.turns,probability:100,sourceId,sourceType:row.type,sourceCalc:row.calc});
        continue;
      }
      // The cap reduction uses its own live HP transaction, but still
      // participates in ordinary post-hit stat-debuff resistance and cleanse.
      if(timing===2&&row.type===1&&row.calc===2&&b.chktiming===1&&
        Number.isInteger(row.value)&&row.value<0&&row.value>-100&&
        Number.isInteger(row.turns)&&row.turns>=1&&row.turns<=4&&
        !row.conditions.length&&!row.tags.length&&!row.linkedId){
        out.push({status:'stat',key:'max-hp',name:'Max HP Down',amount:row.value,percent:true,
          turns:row.turns,probability:100,sourceId,sourceType:row.type,sourceCalc:row.calc});
        continue;
      }
      const finalDebuff=mapFinalDamageDebuff(row,b);
      if(finalDebuff){
        out.push({...finalDebuff,sourceId,sourceType:row.type,sourceCalc:row.calc});
        continue;
      }
      if(timing===1&&b.rate===200)continue;
      const spec=timing===2&&row.calc===1&&permanentAttackModifiers[row.type]?
        [permanentAttackModifiers[row.type][0],1]:lanes[row.type];
      if(!spec||row.calc!==spec[1]||!Number.isInteger(row.value)||row.value>=0||row.value<-100)continue;
      // Resistance source and attack-type source share archive type numbers.
      // The calculation tag above is authoritative; keep the resistance lane.
      const compiled=mapSimpleTimedBuffRow(row,timing===4?{...b,timing:2}:b);
      if(!compiled||compiled.turns>4)continue;
      const resistance=row.calc===3?permanentResistanceFields[row.type]:null;
      out.push({...compiled,key:spec[0],...(resistance?{name:(permanentResLabels[resistance]??compiled.name)+' Down'}:{}),
        sourceId,sourceType:row.type,sourceCalc:row.calc,...(timing===4?{criticalOnly:true}:{})});
    }
  }
  return out;
}
function mapPostHitStatDebuffs(record,d,effects,battle){
  return battle.unsupported||battle.resourceDrain||d.invtag?.length?[]:mapTimedDamageDebuffs(record,effects,2);
}
// Compile the linked command, rather than borrowing parameters from the parent.
function mapFollowUpCommand(child, effects) {
  const d=child?.data, weights=[d?.atk_formula_t1,d?.atk_formula_t2,d?.atk_formula_t3];
  if(!d||d.type!==1||d.timing!==0||d.eff_type!==2||d.eff_dst||d.target!==12||
    !(d.elem?.length===1&&d.elem[0]===0)||![1,2].includes(d.atk_type)||
    ![0,1,2,3,4,5].includes(d.atk_det)||![1,3].includes(d.atk_base)||
    d.cost_ap||d.cost_mp||d.eff_l||d.combo_num||d.ct_spd||d.ct_spd1||d.bbrk||d.barrier||
    d.strength?.length||d.move||d.kback||d.hp_cost||d.pierce||d.selectable_target_num>1||
    d.atk_formula!==0||d.atk_formula_t4!=null||!weights.every(Number.isFinite)||child.conditions||
    !(abilityDamageModifier(d)>0))return null;
  const preHitElementDebuffs=mapTimedDamageDebuffs(child,effects,1),down={};
  for(const id of child.effectIds?.target??[]){
    const fields=sourceEffectFields(effects[id]);
    if(!fields.length||!fields.every(row=>row.type===310&&row.calc===1&&preHitElementDebuffs.some(compiled=>
      compiled.sourceId===id&&compiled.sourceType===row.type&&compiled.amount===row.value)))return null;
    for(const row of fields)down.uarDown=Math.max(down.uarDown??0,-row.value);
  }
  const selfPiercing={};let drain=0;
  for(const id of child.effectIds?.self??[]){
    const effect=effects[id], b=effect?.data,fields=sourceEffectFields(effect);
    if(!fields.length||b.timing!==1||b.chktiming!==2||b.chktgt||b.turn||b.continues?.length||effect.conditions||
      ![null,undefined,100,200].includes(b.rate))return null;
    for(const row of fields){
      if(row.conditions.length||row.tags.length||row.linkedId||!Number.isInteger(row.value)||row.value<=0||row.value>100)return null;
      if(row.type===368&&row.calc===1&&!selfPiercing['unit-pen'])selfPiercing['unit-pen']=row.value;
      else if(row.type===501&&row.calc===30&&!drain)drain=row.value;
      else return null;
    }
  }
  return {id:child.id,name:/^(?:SK|BUFF)_/.test(child.name??'')?'Follow-up':child.name||'Follow-up',
    mode:d.atk_type===1?'physical':'magical',attackType:0,element:0,size:'unit',hits:1,
    modifier:abilityDamageModifier(d),baseStat:d.atk_base===1?'atk':'mag',weights,formulaKnown:true,down,selfPiercing,
    battle:{kind:'damage',ap:0,tp:0,cast:'instant',targetSide:'enemy',ignoresChains:true,ignoresAttackTypeBonus:true,
      ...(preHitElementDebuffs.length?{preHitElementDebuffs}:{}),...(drain?{hpDrainPercent:drain}:{})}};
}
function mapFollowUpStep(row,b,skills,effects,description){
  if(row.calc!==30||!row.linkedId||row.conditions.length||row.tags.length||
    b.rate!==200||b.timing!==2||b.chktiming!==2||b.chktgt||b.continues?.length)return null;
  const child=skills[row.linkedId];
  if(row.type===512&&row.value==null&&row.turns>0&&
    /additional Dmg effect when using an attack ability/i.test(description)&&/does not affect chains/i.test(description)){
    const command=mapFollowUpCommand(child,effects);
    if(command)return {op:'grant-follow-up',lane:'personal',turns:row.turns,command};
  }
  const d=child?.data, ids=child?.effectIds?.target??[];
  if(row.type!==516||row.value!==1||row.turns||
    !/triggers a follow-up .+ when allies excluding self within area around self/i.test(description)||
    !/\(1 time\)/i.test(description)||!d||d.type!==1||d.timing!==0||d.eff_type!==4||
    d.target!==2||d.eff_s!==1||d.range_l||d.cost_ap||d.cost_mp||d.strength?.length||d.barrier||
    child.conditions||child.effectIds?.self?.length||ids.length!==1||
    !Number.isInteger(d.eff_l)||d.eff_l<1||!Number.isInteger(d.eff_h)||d.eff_h<0)return null;
  const payload=effects[ids[0]],p=payload?.data,fields=sourceEffectFields(payload),grant=fields[0];
  if(fields.length!==1||p.rate!==200||p.timing!==2||p.chktiming!==2||p.chktgt||p.continues?.length||payload.conditions||
    grant.type!==552||grant.calc!==30||grant.value!==1||!grant.turns||grant.conditions.length||grant.tags.length)return null;
  const command=mapFollowUpCommand(skills[grant.linkedId],effects);
  return command?{op:'grant-follow-up',lane:'ally',turns:grant.turns,area:{shape:1,radius:d.eff_l,height:d.eff_h},command}:null;
}
// Own CT is a fixed amount on the 0–1000 archive gauge, not a
// percentage of current CT and not a separate grant for each target.
function mapOnHitCasterCt(record,d,effects,battle){
  if(battle.unsupported||battle.cast!=='instant'||d.timing!==0||d.eff_dst||d.strength?.length||
    d.invtag?.length||record.conditions||record.liveBalance?.confirmedEffects?.length||
    !/\braises? (?:own|user.s|caster.s) CT\b/i.test(record.description??'')||
    /\b(?:CT[^.;]{0,40}on (?:a )?critical|upon Critical Hit|if (?:an |the )?enemy (?:is )?KO)/i.test(record.description??''))return null;
  const lanes=[];
  for(const sourceId of new Set(record.effectIds?.self??[])){
    const buff=effects[sourceId],b=buff?.data;
    for(const row of sourceEffectFields(buff)){
      if(row.type!==4)continue;
      if(!b||b.timing!==2||b.chktiming!==1||b.chktgt||b.turn||b.continues?.length||
        b.rate!=null&&b.rate!==100||buff.conditions||row.conditions.length||row.tags.length||row.linkedId||
        row.calc!==10||!Number.isInteger(row.value)||row.value<=0||row.value>1000)return null;
      lanes.push({op:'raise-ct',recipient:'caster',timing:'on-resolve',amount:row.value/10,sourceId});
    }
  }
  return lanes.length===1?lanes[0]:null;
}
// Archive calc 22 reduces the recipient's current CT by max-rank percent.
function mapPreHitElementDebuffs(record,effects){
  return mapTimedDamageDebuffs(record,effects,1);
}
function mapActionLocalDefenseBreaks(record,effects,battle){
  if(battle.unsupported||battle.resourceDrain||record.conditions||record.liveBalance?.confirmedEffects?.length)return [];
  const text=record.description??'',split=text.search(/\bthen deals?\b/i);
  if(split<1)return [];
  const opening=text.slice(0,split);
  if(/\b(?:if|when|chance|on hit|for \d+ turns?)\b/i.test(opening))return [];
  return [...new Set(record.effectIds?.target??[])].flatMap(sourceId=>{
    const buff=effects[sourceId],b=buff?.data;
    if(!b||buff.conditions||b.timing!==1||b.chktiming!==6||b.chktgt||b.turn||
      ![undefined,null,100].includes(b.rate)||b.continues?.length)return [];
    return sourceEffectFields(buff).flatMap(row=>{
      const lane={22:['defDown','DEF'],24:['sprDown','SPR']}[row.type];
      if(!lane||row.calc!==1||row.linkedId||row.conditions.length||row.tags.length||
        !Number.isInteger(row.value)||row.value>=0||row.value< -100||
        !new RegExp("\\blowers? (?:the )?targets?['’]s? "+lane[1]+"\\b",'i').test(opening))return [];
      return [{sourceId,sourceType:row.type,sourceCalc:row.calc,amount:-row.value,key:lane[0]}];
    });
  });
}
function mapProofForDamageRiders(record,d,effects,battle,grants,targetCountEffects=[],damageState,statusLinked=null){
  const countStrength=d.strength??[];
  const verifiedStatusLink=step=>!step.requiresNewStatus||battle.impactAilments?.some(ailment=>ailment.key===step.gate);
  const provedStrength=countStrength.every(row=>{
    if(row.type===103&&Object.keys(row).length===2&&row.exc===mapSequenceIndex.active[record.id]?.[0]?.verifiedSerialDispatchRef)
      return mapSequenceForAction(record.id)?.every(step=>step.executable&&!step.plan?.unmodeled?.length)===true;
    if(row.type===99&&row.formula===50&&row.dst===9&&row.calc===1&&Object.keys(row).length===5)
      return d.eff_type===3&&!d.eff_dst&&Number.isInteger(row.rate1)&&row.rate1<0&&row.rate1>-100&&
        battle.hpDrainPercent===100+row.rate1;
    if(statusLinked?.consumed.has(row))return battle.postHitStatusLinked?.length&&battle.postHitStatusLinked.every(verifiedStatusLink);
    if([51,71].includes(row.type)&&row.dst===0&&row.formula===0&&row.calc===0)
      return damageState?.rules.some(rule=>rule.key===(row.type===51?'hitsTaken':'enemyHitsTaken')&&rule.max===row.val1&&rule.value===row.rate1)&&!damageState.unresolved.length;
    if(row.type===78&&row.dst===8)return targetCountEffects.some(step=>step.input==='debuffs'&&step.conditionRef===row.exc&&
      battle.impactAilments?.some(ailment=>ailment.sourceId===step.id));
    if(verifiedMapHitListRamp(record,row))
      return battle.casterAttackArea===true&&battle.affectedSide==='enemy'&&
        damageState?.rules.some(rule=>rule.key==='targets'&&rule.op==='beyond'&&
          rule.start===row.val1-1&&rule.max===row.val2&&rule.value===row.rate1)&&!damageState.unresolved.length;
    if((battle.affectedSide??battle.targetSide)!=='enemy'||row.type!==75||row.calc!==0)return false;
    if(row.dst===0)return damageState?.rules.some(rule=>rule.key==='targets'&&rule.curve?.formula===row.formula&&
      rule.curve?.breakpoint===row.val1&&rule.curve?.rate===row.rate1)&&!damageState.unresolved.length;
    if(row.dst===7)return targetCountEffects.some(step=>step.dst===7&&
      (step.lane&&battle.preHitElementDebuffs?.some(r=>r.sourceId===step.id)||
        step.label==='Healing Power'&&battle.postHitPowerDebuffs?.some(r=>r.sourceId===step.id)));
    return false;
  });
  if(battle.unsupported||battle.resourceDrain||(d.barrier&&!battle.postHitBarrier)||d.kback&&!(battle.targetMotion&&(battle.selectedTileSplash||battle.casterAttackArea&&battle.targetMotion.kind==='push'&&countStrength.some(row=>verifiedMapHitListRamp(record,row))))||d.move?.ismov&&!battle.approachAttack&&!battle.landingSupport?.approachTile||!provedStrength||
    d.invtag?.length||record.conditions||record.liveBalance?.confirmedEffects?.length)return false;
  const rows=[...(battle.preHitElementDebuffs??[]),...(battle.postHitPowerDebuffs??[])];
  const self=record.effectIds?.self??[],target=record.effectIds?.target??[];
  if(!self.length&&!target.length&&!battle.postHitBarrier&&!countStrength.length)return false;
  if(self.some(id=>{
    const buff=effects[id],data=buff?.data,fields=sourceEffectFields(buff);
    if(!data||!fields.length||data.chktgt||data.continues?.length||buff.conditions||
      data.rate!=null&&data.rate!==100&&data.rate!==200)return true;
    return fields.some(row=>{
      if(row.conditions.length||row.tags.length)return true;
      if(row.linkedId)return !battle.preDamageBoosts?.some(step=>step.sourceId===id&&step.linkedId===row.linkedId)&&!battle.koRecovery?.some(step=>step.sourceId===id&&step.linkedId===row.linkedId)&&!battle.postEventPlan?.some(step=>step.sourceId===id&&step.linkedId===row.linkedId&&(step.op.startsWith('grant-attack-')||step.op==='grant-on-hit-seal'||step.op==='grant-follow-up'||step.op==='grant-post-event'||step.op==='apply-timed'&&step.effect?.layer==='boost'));
      if([...(battle.preDamageCasterAccuracy??[]),...(battle.preDamageCasterStats??[])].some(step=>step.sourceId===id&&step.sourceType===row.type&&step.sourceCalc===row.calc&&step.amount===row.value))return false;
      if(battle.postEventPlan?.some(step=>step.sourceId===id&&step.sourceType===522&&row.type===522&&
        step.effect?.status==='nullifyGuaranteed'&&step.effect.turns===row.turns))return false;
      if(row.type===563&&battle.postEventPlan?.some(step=>step.sourceId===id&&step.sourceType===563&&step.effect?.charges===row.value))return false;
      if(data.rate===200)return true;
      if(grants.some(g=>g.sourceId===id&&g.key===permanentCombat[row.type]?.[0]&&g.amount===row.value))return false;
      if(battle.casterCleanses?.some(step=>step.sourceId===id&&step.fields.some(([type,calc])=>type===row.type&&calc===row.calc)))return false;
      if(battle.postHitCasterCt?.sourceId===id&&row.type===4&&row.calc===10&&
        battle.postHitCasterCt.amount===row.value/10)return false;
      if(battle.postEventPlan?.some(step=>step.sourceId===id&&step.sourceType===row.type&&step.sourceCalc===row.calc&&step.sourceValue===row.value))return false;
      if(battle.casterResourcesOnResolve?.some(step=>step.sourceId===id&&(
        step.op==='restore-hp'?row.type===step.sourceType&&row.calc===step.sourceCalc&&row.value===step.sourceValue:
        row.type===(step.pool==='ap'?3:2)&&row.calc===(step.percent?11:10)&&row.value===step.amount)))return false;
      const lane=permanentCombat[row.type];
      // An action-local increase is already passed to the shared damage
      // engine; a multi-turn self grant is a separate state change.
      return !(data.timing===1&&!data.turn&&lane?.[0].endsWith('-pen')&&row.calc===lane[1]&&
        Number.isInteger(row.value)&&row.value>0&&row.value<=100);
    });
  }))return false;
  // Audit proof is per field, not per effect record. A partially mapped
  // multi-field record does not count as complete.
  return target.every(id=>{
    const buff=effects[id],data=buff?.data;
    const fields=sourceEffectFields(buff);
    if(!data||!fields.length||data.chktgt||data.continues?.length||buff.conditions)return false;
    return fields.every(row=>{
      if(row.conditions.length||row.tags.length||row.linkedId)return false;
      if(rows.some(step=>step.sourceId===id&&step.sourceType===row.type&&step.sourceCalc===row.calc&&(step.archiveAmount??step.amount)===row.value))return true;
      if(battle.actionLocalDefenseBreaks?.some(step=>step.sourceId===id&&step.sourceType===row.type&&
        step.sourceCalc===row.calc&&step.amount===-row.value))return true;
      if(battle.impactAilments?.some(step=>step.sourceId===id&&step.sourceType===row.type&&step.sourceCalc===row.calc)||
        battle.postHitStatusLinked?.some(step=>verifiedStatusLink(step)&&step.sourceId===id&&step.sourceType===row.type&&step.sourceCalc===row.calc&&step.sourceValue===row.value))return true;
      if(battle.chainRetention?.some(step=>step.sourceId===id&&step.sourceType===row.type&&step.sourceCalc===row.calc))return true;
      if(battle.typedAttackRemovals?.some(rule=>rule.sourceId===id&&rule.archiveType===row.type))return true;
      if(data.turn||data.chktiming!==1||data.rate!=null&&data.rate!==100)return false;
      if(battle.targetCtSource===id&&data.timing===2&&row.type===4&&row.calc===22&&
        battle.onHitCurrentCtReduction===row.value)return true;
      const lane=({95:'haste',104:'reraise',105:'protect',106:'shell',113:'courage',142:'dispel',517:'physical-boost',518:'magic-boost'})[row.type];
      if(!lane||row.calc!==(lane==='dispel'?32:31))return false;
      return data.timing===1||data.timing===2||data.timing===4&&battle.criticalRemovalRules?.includes(lane);
    });
  });
}
function mapCurrentCtReduction(record,effects){
  const text=record.description??'';
  if(record.conditions||record.liveBalance?.confirmedEffects?.length||
    !/\b(?:(?:lowers?|reduces?) (?:the )?(?:targets?['’]s? )?CT\b|halves? (?:the )?(?:targets?['’]s? )?CT\b)/i.test(text)||
    /\b(?:chance (?:of|to)|if|when|based on|per target)\b[^.&]{0,60}\b(?:lower|reduce|halve)[^.&]{0,30}\bCT\b/i.test(text))return null;
  const rows=[];
  for(const id of new Set(record.effectIds?.target??[])){
    const effect=effects[id],b=effect?.data;
    for(const row of sourceEffectFields(effect)){
      if(row.type!==4)continue;
      if(!b||b.timing!==2||b.chktiming!==1||b.chktgt||b.turn||b.continues?.length||
        b.rate!=null&&b.rate!==100||effect.conditions||row.conditions.length||row.tags.length||row.linkedId||
        row.calc!==22||!Number.isInteger(row.value)||row.value<=0||row.value>100)return null;
      rows.push({amount:row.value,sourceId:id});
    }
  }
  return rows.length===1?rows[0]:null;
}
function calculatorAttackCard(record,d,unit,skills,effects,hydration=null){
  const damageModifier=hydration?null:abilityDamageModifier(d);
  const direct=hydration?dossierDirectHealRows({...record,data:d},effects):[];
  const heal=direct[0];
  const directHeal=heal&&[11,12].includes(heal.calc)&&direct.every(row=>row.calc===heal.calc&&row.value===heal.value)?heal:null;
  const attack=archiveAttackCardFacts(d,record.description,unit,Number.isFinite(damageModifier));
  const tags=attackTagSpecs({attackFacts:attack,gameEffects:{damageModifier,directHeal}})
    .filter(({style})=>style!=='piercing'&&style!=='type');
  const sequence=mapSequenceForAction(record.id);
  if(sequence?.length)tags.push({style:'scaling',label:'Sequence',detail:'Linked steps: '+sequence.map(row=>row.name).join(' → ')});
  else if(mapSequenceIndex.wrappers[record.id]?.length)tags.push({style:'scaling',label:'Sequence upgrade',detail:'This upgrade affects a sequenced ability.'});
  const effectsShown=archiveAbilityValues({...record,data:d},skills,effects,null,false)
    .filter(row=>row.kind!=='unresolved')
    .map(row=>{
      const duration=row.turns?row.turns+(row.turns===1?' turn':' turns'):'';
      const amount=[row.label,row.value].filter(Boolean).join(' ');
      return {key:'effect:'+row.label,facetLabel:row.label,label:[amount,duration].filter(Boolean).join(' · '),
        detail:[row.scope,amount,duration].filter(Boolean).join(' · '),style:'effect'};
    });
  return {isNormalAttack:d.type===0,cardTags:tags,cardEffects:effectsShown};
}

function formationDamageMoves(member,skills,effects,visionActions=[],mapBattle=false,onlyIds=null) {
  const unit=member.items.unit;
  const moves=new Map();
  for(const {record,d:archived,name,isLimitBreak,source} of formationDamageActions(member,skills,visionActions)){
    if(onlyIds&&!onlyIds.has(record.id))continue;
    // User-approved Workshop TEST targeting override. Damage, scaling, cost,
    // accuracy and status effects continue to use the TEST record.
    const piercerSingle=mapBattle&&record.id==='SK_FF15_PRMT_M_1';
    const d=piercerSingle?{...archived,pierce:0,selectable_target_num:undefined}:archived;
    if(source?.kind==='equipment'||abilityDamageModifier(d)<=0||![2,3].includes(d.eff_type)||d.eff_dst&&!(mapBattle&&[mapNeutralMaxAp,mapNeutralMaxTp,mapPhysicalApDamage,mapPhysicalTpBreak,mapMagicalTpDrain].some(classify=>classify(record,d,{cast:(d.ct_spd1??d.ct_spd??0)===0?'instant':'pending'})))){
      const heal=!mapBattle&&workshopHealingAction(record,d,effects);
      if(heal)moves.set(record.id,{id:record.id,name,isLimitBreak,heal,...calculatorAttackCard(record,d,unit,skills,effects,heal),
        description:cleanReportText(record.description??''),targeting:mapBattleTargeting(d,record.id),...(source?{source}:{})});
      continue;
    }
    const weights=[d.atk_formula_t1,d.atk_formula_t2,d.atk_formula_t3];
    const hybrid=mapBattle&&d.atk_type===3&&([1,3].includes(d.atk_base))&&
      (/Kotetsu/i.test(name)||member.items.unit?.id==='UN_PRS5_P_QUNT');
    let baseStat=({1:'atk',3:'mag'})[d.atk_base];
    const usableWeights=d.atk_formula===0&&weights.every(Number.isFinite)&&d.atk_formula_t4==null;
    const baseBonus=d.atk_formula===1&&Number.isFinite(weights[0])?weights[0]:0;
    let formulaKnown=Boolean(baseStat&&(usableWeights||d.atk_formula===1&&Number.isFinite(weights[0])||d.atk_formula==null&&weights.every(v=>v==null)));
    const hits=Number.isInteger(d.combo_num)&&d.combo_num>1?d.combo_num:1;
    const elements=d.elem_pri===1?unit.elementIds:d.elem;
    const knownElement=elements?.length===1&&Number.isInteger(elements[0])&&elements[0]>=0&&elements[0]<=8?elements[0]:!elements?.length&&d.elem_pri!==1?0:null;
    const down={};
    const combatDown={22:'defDown',24:'sprDown',61:'aslDown',62:'apiDown',63:'ablDown',64:'ashDown',65:'amaDown',
      42:'efiDown',43:'eicDown',44:'ewiDown',45:'eeaDown',46:'ethDown',47:'ewaDown',48:'eshDown',49:'edaDown',310:'uarDown',311:'aarDown'};
    for(const buffId of record.effectIds?.target??[]){
      const buff=effects[buffId]?.data;
      if(!buff||buff.timing!==1||buff.conds?.length||buff.rate!=null&&buff.rate!==100)continue;
      for(const row of sourceEffectFields({data:buff})){
        const key=combatDown[row.type], expected=row.type===22||row.type===24||row.type===310||row.type===311?1:3;
        if(key&&row.calc===expected&&Number.isFinite(row.value)&&row.value<0&&!row.linkedId&&!row.tags.length)
          down[key]=Math.max(down[key]??0,-row.value);
      }
    }
    const damageState=damageStateRules({...record,data:d},damageSkillConditions,mapBattle);
    const conditional=Boolean(damageState.rules.length||damageState.unresolved.length);
    const targetCountEffects=[...compileTargetCountEffects({...record,data:d},effects),
      ...compileDebuffCountEffects({...record,data:d},effects,mapDebuffCountLinks)];
    const statusLinked=mapBattle?mapStatusLinkedPlan(d,effects,record):null;
    const battle=mapBattle?mapBattleAbilityMeta(d,'damage',record.description,record.id):null;
    if(battle&&!battle.unsupported&&record.confirmedMapResourceHit)battle.resourceHit=record.confirmedMapResourceHit;
    const neutralHp=mapNeutralMaxHp(d,record.description,battle), neutralAp=mapNeutralMaxAp(record,d,battle);
    const neutralTp=mapNeutralMaxTp(record,d,battle),neutral=neutralHp||neutralAp||neutralTp;
    if(mapPhysicalApDamage(record,d,battle)){
      Object.assign(battle,{unsupported:null,targetSide:'any',affectedSide:'any',
        resourceDrain:'ap',physicalApDamage:true,restoresResource:d.eff_type===3,manualCritical:true});
      const ids=record.effectIds?.target??[], b=ids.length===1?effects[ids[0]]:null, rows=sourceEffectFields(b);
      const row=rows.length===1?rows[0]:null;
      if(b?.data?.timing===2&&b.data.chktiming===2&&!b.data.chktgt&&!b.data.continues?.length&&
        (b.data.rate==null||b.data.rate===100)&&row?.type===190&&row.calc===2&&row.turns===3&&row.value===-50&&
        !row.conditions.length&&!row.tags.length&&!row.linkedId)
        battle.apAcquiredDebuff={status:'stat',key:'acquired-ap',amount:row.value,percent:false,turns:row.turns,probability:100,name:'Acquired AP Down'};
    }
    const physicalTpBreak=mapBattle&&mapPhysicalTpBreak(record,d,battle);
    if(physicalTpBreak){
      const ct=mapCurrentCtReduction(record,effects);
      if(ct?.amount===25&&sourceEffectFields(effects[ct.sourceId]).length===1)Object.assign(battle,{
        unsupported:null,targetSide:'any',affectedSide:'any',allowSelf:false,
        resourceDrain:'tp',formulaResourceDamage:'physical',restoresResource:false,manualCritical:true,
        onHitCurrentCtReduction:ct.amount,targetCtSource:ct.sourceId,effectsFullyModeled:true});
    }
    if(mapBattle&&mapMagicalTpDrain(record,d,battle))Object.assign(battle,{unsupported:null,targetSide:'any',affectedSide:'any',allowSelf:false,
      resourceDrain:'tp',formulaResourceDamage:'magical',restoresResource:true,manualCritical:true,followLockedUnits:true,effectsFullyModeled:true});
    if(neutral){baseStat=neutralHp?'hp':neutralTp?'tp':'ap';formulaKnown=true;}
    if(neutralAp||neutralTp)Object.assign(battle,{unsupported:null,targetSide:'any',affectedSide:'any',resourceDrain:neutralTp?'tp':'ap',
      ...(neutralTp?{manualCritical:true}:{})});
    if(battle){
      if(source?.kind!=='esper'&&mapIndependentSelection(d,battle,record.description)){
        battle.multiTargetVerified=true;
      }
      // A damage command must explicitly target its caster with a fixed
      // barrier. Leave miss/overwrite behavior and unrelated riders out.
      const description=record.description??'';
      // A zero-range enemy-only diamond uses the caster as its center, not
      // as a damage recipient. Do not infer friendly fire from target code 1.
      if(!battle.unsupported&&battle.cast==='instant'&&d.timing===0&&d.target===11&&d.selfsel===1&&
        !(d.range_l>0)&&!d.pierce&&!d.line&&!d.selectable_target_num&&
        (d.eff_s===1&&!d.kback&&/\benemies within area around self\b/i.test(description)||
          d.eff_s===0&&battle.targetMotion?.kind==='push'&&/\btargets within area around self\b/i.test(description))&&
        Number.isInteger(d.eff_l)&&d.eff_l>0&&Number.isInteger(d.eff_h)&&d.eff_h>=0&&!/\bfloat\b/i.test(description)){
        Object.assign(battle,{targetSide:'self',affectedSide:'enemy',casterAttackArea:true});
      }
      // The self selection is the aim origin; the cast hits other eligible
      // units, ally or enemy, as established by the target record and prose.
      if(!battle.unsupported&&battle.cast==='instant'&&d.timing===0&&d.target===1&&d.selfsel===1&&
        !(d.range_l>0)&&!d.pierce&&!d.line&&!d.kback&&!d.selectable_target_num&&
        [0,1,2,5].includes(d.eff_s)&&Number.isInteger(d.eff_l)&&d.eff_l>0&&Number.isInteger(d.eff_h)&&d.eff_h>=0&&
        /\btargets within (?:area around self|range)\b/i.test(description)&&(!/\bfloat\b/i.test(description)||battle.excludesFloat)){
        Object.assign(battle,{targetSide:'self',affectedSide:'any',allowAffectSelf:false,casterAttackArea:true});
      }
      if(!battle.unsupported&&battle.cast==='instant'&&d.timing===0&&/\bbestows AP Auto-Restore\b/i.test(description)&&!(/upon (?:a )?hit|on (?:successful )?hit/i.test(description))){
        const restore=(record.effectIds?.self??[]).flatMap(id=>{
          const buff=effects[id],b=buff?.data;
          if(!b||b.continues?.length)return [];
          return sourceEffectFields(buff).filter(row=>row.type===83).flatMap(row=>{
            const effect=mapSimpleTimedBuffRow(row,b);
            return effect?[effect]:[];
          });
        });
        if(restore.length===1)battle.casterApAutoRestore=restore[0];
      }
      const criticalRow=[...(record.effectIds?.self??[]),...(record.effectIds?.target??[])].some(id=>effects[id]?.data?.timing===4);
      // The chosen normal/critical outcome is available only for an ordinary
      // single hit, not auto-critical records or crit-gated riders.
      if(hits===1&&!neutral&&!d.crt_hit&&!d.crit_hit&&!criticalRow&&!/critical (?:hit|dmg|damage)\b(?!\s+res\b)|on crit/i.test(description)&&
        source?.kind!=='esper')battle.manualCritical=true;
      // Start with archived plain multi-hit attacks, not critical riders,
      // nested attacks, or skills with special guaranteed-critical behavior.
      if(hits>1&&!battle.unsupported&&!neutral&&!hybrid&&[1,2].includes(d.atk_type)&&battle.cast==='instant'&&
        !d.crt_hit&&!d.crit_hit&&!d.strength?.length&&!d.invtag?.length&&!d.kback&&!d.barrier&&
        !conditional&&!targetCountEffects.length&&!record.conditions&&!record.liveBalance?.confirmedEffects?.length&&
        ![...(record.effectIds?.self??[]),...(record.effectIds?.target??[])].length&&
        !/critical|follow.up|sequence|additional (?:strike|attack)/i.test(description)&&source?.kind!=='esper')
        battle.manualMultiHitCritical=true;
      const postHit=mapPostHitStatDebuffs(record,d,effects,battle);
      if(postHit.length){
        battle.postHitPowerDebuffs=postHit;
        const ids=record.effectIds?.target??[];
        if(!d.barrier&&!d.strength?.length&&!record.effectIds?.self?.length&&!d.kback&&ids.length&&
          ids.every(id=>sourceEffectFields(effects[id]).length===postHit.filter(row=>row.sourceId===id).length))battle.effectsFullyModeled=true;
      }
      const criticalRemovalRules=(record.effectIds?.target??[]).flatMap(id=>{
        const buff=effects[id],data=buff?.data;
        if(data?.timing!==4||data.chktiming!==1||data.chktgt||data.turn||data.rate!=null&&data.rate<100)return [];
        return sourceEffectFields(buff).flatMap(row=>{
          const effect=({95:'haste',142:'dispel',517:'physical-boost',518:'magic-boost'})[row.type];
          return effect&&row.calc===(effect==='dispel'?32:31)&&!row.conditions.length&&!row.tags.length&&!row.linkedId?[effect]:[];
        });
      });
      if(criticalRemovalRules.length&&hits===1&&!d.crt_hit&&!d.crit_hit&&!neutral&&source?.kind!=='esper'){
        battle.manualCritical=true;
        battle.criticalDispel=criticalRemovalRules.includes('dispel');
        battle.criticalRemovalRules=[...new Set(criticalRemovalRules)];
      }
      const rear=mapDirectRearCritical(record,d,effects,battle,hits);
      if(rear){battle.directRearCritical=rear;battle.effectsFullyModeled=true;}
      if(!battle.unsupported&&!battle.resourceDrain&&d.eff_type===2&&!record.conditions&&!record.liveBalance?.confirmedEffects?.length){
        const grants=[...new Set(record.effectIds?.self??[])].flatMap(id=>{
          const buff=effects[id];
          if(!buff?.data||buff.conditions)return [];
          return sourceEffectFields(buff).flatMap(row=>{
            const step=mapGrantedAttackStep(row,buff.data)??mapFollowUpStep(row,buff.data,skills,effects,description)??
              (row.type===514&&mapPostEventStep(row,buff.data,skills,effects,description));
            return step?[{...step,linkedId:row.linkedId,sourceId:id,recipient:'caster',timing:'on-resolve'}]:[];
          });
        });
        if(grants.length)battle.postEventPlan=[...(battle.postEventPlan??[]),...grants];
      }
      const casterBoosts=mapDamageCasterBoosts(record,effects);
      if(casterBoosts.length){
        battle.preDamageBoosts=casterBoosts.filter(step=>step.timing==='before-resolution');
        battle.postEventPlan=[...(battle.postEventPlan??[]),...casterBoosts.filter(step=>step.timing==='on-resolve')];
      }
      const casterCleanses=mapDamageCasterCleanses(record,effects);
      if(casterCleanses.length){
        battle.casterCleanses=casterCleanses;
        battle.postEventPlan=[...(battle.postEventPlan??[]),...casterCleanses.filter(row=>row.timing==='on-resolve')];
      }
      const openingAccuracy=mapPreDamageCasterAccuracy(record,d,effects,battle);
      if(openingAccuracy.length)battle.preDamageCasterAccuracy=openingAccuracy;
      const openingStats=mapPreDamageCasterStats(record,d,effects,battle);
      if(openingStats.length)battle.preDamageCasterStats=openingStats;
      // An exact unconditional opening Critical Damage bonus does not itself
      // force a critical or introduce an unmodeled critical-triggered rider.
      if(openingStats.some(row=>row.key==='crit-dmg')&&hits===1&&!neutral&&!d.crt_hit&&!d.crit_hit&&!criticalRow&&
        source?.kind!=='esper'&&!/critical hit|on crit|upon crit|when crit|guaranteed crit/i.test(description))
        battle.manualCritical=true;
      const casterGrants=mapDamageCasterGrants(record,d,effects,battle);
      const linkedCaster=statusLinked.plan.filter(step=>step.recipient==='caster');
      if(casterGrants.length||linkedCaster.length)battle.postEventPlan=[...(battle.postEventPlan??[]),...casterGrants,...linkedCaster];
      if(statusLinked.missing.length){
        battle.unmodeledEffects=[...(battle.unmodeledEffects??[]),...statusLinked.missing];
        battle.effectsFullyModeled=false;
      }
      const typedAttackRemovals=mapTypedAttackRemovals(record,effects);
      if(typedAttackRemovals.length)battle.typedAttackRemovals=typedAttackRemovals;
      const casterResources=mapResolveCasterResources(record,d,effects,battle);
      if(casterResources.length)battle.casterResourcesOnResolve=casterResources;
      const manualStatus=mapAfterHitManualAilment(record,d,effects,battle,hits)??mapDamagePoison(record,d,effects,battle,hits,statusLinked);
      if(manualStatus){
        battle.manualStatus=manualStatus;
        battle.effectsFullyModeled=manualStatus.key!=='confusion';
        if(manualStatus.key==='confusion')battle.unmodeledEffects=['automatic actions on a Confused turn'];
      }
      const ordinaryManualCritical=hits===1&&!neutral&&!d.crt_hit&&!d.crit_hit&&source?.kind!=='esper';
      const impactAilments=mapImpactAilments(record,d,effects,battle,targetCountEffects,ordinaryManualCritical,statusLinked);
      const chainRetention=mapChainRetention(record,d,effects,battle);
      if(chainRetention.length)battle.chainRetention=chainRetention;
      const criticalTimed=ordinaryManualCritical&&!battle.unsupported&&!battle.resourceDrain&&!d.invtag?.length?
        mapTimedDamageDebuffs(record,effects,4):[];
      if(criticalTimed.length){
        battle.postHitPowerDebuffs=[...(battle.postHitPowerDebuffs??[]),...criticalTimed];
        battle.manualCritical=true;
      }
      if(impactAilments.some(row=>row.criticalOnly))battle.manualCritical=true;
      if(impactAilments.length&&(!manualStatus||impactAilments.length>1)){
        battle.impactAilments=impactAilments;
        battle.manualAilments=impactAilments;
        battle.manualStatus=impactAilments[0];
        // Opaque or unmapped siblings still remain partial.
        battle.effectsFullyModeled=false;
        if(impactAilments.some(row=>row.key==='frostbite'))
          battle.unmodeledEffects=[...(battle.unmodeledEffects??[]),'Frostbite reapplication and special AP transfer interactions'];
        if(impactAilments.some(row=>row.key==='stop'))
          battle.unmodeledEffects=[...(battle.unmodeledEffects??[]),'Stop reapplication and direct CT effects during Stop'];
      }
      const linkedOnHit=statusLinked.plan.filter(step=>step.recipient==='affected');
      if(linkedOnHit.length)battle.postHitStatusLinked=linkedOnHit;
      const damageText=description.search(/\bdeals?\b/i);
      const barrierText=description.search(/\b(?:bestows?|grants?)\b[^&.;]{0,85}\bbarrier\b[^&.;]{0,85}\bon self\b|\b(?:bestows?|grants?) on self a barrier\b/i);
      const barrier=d.timing===0&&d.barrier?.self===1&&damageText>=0&&barrierText>damageText?
        archiveMapBarrier(d.barrier,description):null;
      if(barrier){
        battle.postHitBarrier={...barrier,recipient:'caster'};
        const clause=description.slice(barrierText).split(/[&.]/,1)[0];
        if(!/\b(?:on (?:a |successful )?hit|upon (?:a |successful )?hit|if|when)\b/i.test(clause))
          battle.casterBarrierOnResolve=true;
      }
      const grants=mapTimedAttackPiercing(record,effects).filter(grant=>!openingStats.some(row=>row.sourceId===grant.sourceId&&row.key===grant.key));
      if(grants.length){
        battle.timedSelfPiercing=grants;
        battle.effectsFullyModeled=!d.barrier&&!d.strength?.length&&!record.effectIds?.target?.length&&
          (record.effectIds?.self??[]).every(id=>sourceEffectFields(effects[id]).length>0&&sourceEffectFields(effects[id]).length===grants.filter(grant=>grant.sourceId===id).length);
      }
      const casterCt=source?.kind==='esper'?null:mapOnHitCasterCt(record,d,effects,battle);
      if(casterCt)battle.postHitCasterCt=casterCt;
      if(!battle.unsupported&&battle.cast==='instant'&&targetCountEffects.some(row=>row.label==='Caster CT'&&row.timing===2))
        battle.targetCountCasterCt=true;
      const targetCt=battle.kind==='damage'&&!battle.resourceDrain?mapCurrentCtReduction(record,effects):null;
      if(targetCt){battle.onHitCurrentCtReduction=targetCt.amount;battle.targetCtSource=targetCt.sourceId;}
      const preElements=battle.kind==='damage'&&!battle.resourceDrain&&!d.invtag?.length?mapPreHitElementDebuffs(record,effects):[];
      if(preElements.length)battle.preHitElementDebuffs=preElements;
      const localBreaks=mapActionLocalDefenseBreaks(record,effects,battle);
      if(localBreaks.length){
        battle.actionLocalDefenseBreaks=localBreaks;
        for(const row of localBreaks)down[row.key]=Math.max(down[row.key]??0,row.amount);
      }
      const koRecovery=mapKoRecovery(record,skills,effects);
      if(koRecovery.length)battle.koRecovery=koRecovery;
      if(!impactAilments.some(row=>row.key==='frostbite')&&!statusLinked.missing.length&&mapProofForDamageRiders(record,d,effects,battle,grants,targetCountEffects,damageState,statusLinked))battle.effectsFullyModeled=true;
      const koCt=mapTripleReaperKoCt(record,skills,effects);
      if(koCt)battle.koCt=koCt;
      if(record.id==='SK_VC_LW_THLA_02_PVA'&&battle.hpDrainPercent===50&&koCt&&grants.length===1&&
        (record.effectIds?.target??[]).every(id=>id==='BUFF_VC_LW_THLA_02_PVA_T')){
        battle.effectsFullyModeled=true;
        battle.tileAim=true;
      }
    }
    // Explicit archive 0 means no attack-type lane; missing or unknown values still fail closed.
    moves.set(record.id,{id:record.id,name,mode:neutral?'skip':hybrid?'mixed':({1:'physical',2:'magical'})[d.atk_type]||null,attackType:neutralAp||neutralTp?0:d.atk_det===0||spellAttackNames[d.atk_det]?d.atk_det:null,
      isLimitBreak,
      ...(!mapBattle?calculatorAttackCard(record,d,unit,skills,effects):{}),
      ...(source?{source,targeting:mapBattleTargeting(d,record.id)}:{}),
      ...(mapBattle?{description:cleanReportText(piercerSingle?
        (record.description??'').replace(' & Piercing',''):
        record.description??''),targeting:{...mapBattleTargeting(d,record.id),
          ...(battle.selectedLineEnd?{trajectory:'straight',piercing:true,area:{shape:0,radius:0,height:0}}:{}),
          ...(battle.selectedTileSplash?{trajectory:null,piercing:false}:{})},battle:source?.kind==='esper'?mapEvocationMeta(d,battle):battle}:{}),
      element:knownElement,size:d.eff_l>0||d.range_s===10||mapBattle&&battle?.directionalLine&&[11,13,14].includes(d.range_s)?'area':'unit',hits,modifier:abilityDamageModifier(d),
      accuracyBonus:d.hit===100?0:Number.isFinite(d.hit)?d.hit:0,guaranteedHit:d.hit===100, baseStat,baseBonus,formulaKnown,weights:usableWeights?weights:formulaKnown?[0,0,0]:null,
      hitRate:hits>1&&d.combo_rate>0&&d.combo_rate<100?100-d.combo_rate:null,
      ...(mapPreHitElementDebuffs(record,effects).some(row=>row.key==='crit-dmg-res')?
        {criticalDamageResDown:Math.max(0,...mapPreHitElementDebuffs(record,effects).filter(row=>row.key==='crit-dmg-res').map(row=>-row.amount))}:{}),
      down,conditional,...(targetCountEffects.length?{targetCountEffects}:{}),...(conditional?{damageState}:{}),kitRemovals:damageKitRemovalKeys(record,effects),selfPiercing:damageMoveSelfPiercing(record,effects),removals:damageMoveRemovals(record,effects),seals:damageMoveSeals(record,effects),crushes:damageMoveCrushes(record,effects),statuses:damageMoveStatuses(statusLinked?.consumed.size?{...record,data:{...d,strength:d.strength.filter(row=>!statusLinked.consumed.has(row))}}:record,effects),hasEffects:Boolean(record.effectIds?.self?.length||record.effectIds?.target?.length),
      bypassBarrier:Boolean(d.bbrk),specialHits:hits>1,
    });
  }
  return [...moves.values()].sort((a,b)=>a.name.localeCompare(b.name,'en'));
}
// Model a whole command only when its effect shape is understood. Active
// direct healing below is selected by archive structure, not by skill name.
const mapFlatBuffStats={22:'def',24:'mnd',26:'spd',28:'mov',29:'jmp',155:'hit',156:'avd',310:'uar',311:'aar',
  356:'type-chain-res',357:'element-chain-res',517:'physical-boost',518:'magic-boost',347:'healing-power'};
const mapBasicBuffStats={21:'atk',23:'mag',25:'dex',26:'spd',27:'luk'};
// Each linked effect is bound to its verified parent archive record.
function mapFlowerBlessing(record,d,effects,meta){
  const enhanced=record.id==='SK_LW_EC_ALIA_01_C_02B';
  if(!enhanced&&record.id!=='SK_LW_ALIA_01_M_2')return null;
  const areaId=enhanced?'BUFF_LW_EC_ALIA_01_C_02B_T':'BUFF_LW_ALIA_01_M_2_T_1';
  const base='BUFF_LW_ALIA_01_M_2_';
  const targetIds=record.effectIds?.target??[], selfIds=record.effectIds?.self??[];
  if(meta.unsupported||meta.cast!=='instant'||meta.tp!==30||meta.ap!==0||meta.uses!==(enhanced?3:2)||
    d.target!==10||d.selfsel!==1||d.range_l||d.eff_s!==0||d.eff_l!==1||d.eff_h!==1||
    d.strength?.length!==1||d.strength[0].exc!=='SKE_LW_ALIA_01_M_2'||targetIds.length!==2||selfIds.length!==3||
    ![areaId,base+'T_2'].every(id=>targetIds.includes(id))||
    !['S_1','S_2','S_3'].every(id=>selfIds.includes(base+id)))return null;
  const area=effects[areaId]?.data, removal=effects[base+'T_2']?.data, courage=effects[base+'S_1']?.data,
    physical=effects[base+'S_2']?.data, hate=effects[base+'S_3']?.data;
  if(area?.type1!==311||area.turn!==3||(area.val11??area.val1)!==(enhanced?30:20)||
    (enhanced&&(area.type2!==61||(area.val21??area.val2)!==20))||
    removal?.type1!==509||removal.turn!==3||removal.id1!==base+'T_2_EN'||
    courage?.type1!==113||physical?.type1!==517||(physical.val11??physical.val1)!==20||
    hate?.type1!==514||hate.id1!=='SK_LW_ALIA_01_M_2_B')return null;
  return {kind:'buff',targetSide:'ally',allowSelf:true,casterArea:true,effectsFullyModeled:true,effects:[
    {status:'stat',key:'aar',amount:enhanced?30:20,turns:3,probability:100,name:'Area Attack Res'},
    ...(enhanced?[{status:'stat',key:'asl',amount:20,turns:3,probability:100,name:'Slash Res'}]:[]),
    {status:'pre-reraise-removal',turns:3,probability:100},
    {status:'courage',turns:null,probability:100,recipient:'caster'},
    {status:'stat',key:'physical-boost',amount:20,turns:null,requiresCourage:true,probability:100,recipient:'caster',name:'Physical Damage Boost'},
    {status:'flower-hate-trigger',turns:null,probability:100,recipient:'caster'}
  ]};
}
// A non-damaging hostile TP command can still spend TP, affect opponents and
// change subsequent forecasts. Admit only complete, unconditional stat rows.
function mapHostileTpStats(record,d,effects,meta){
  if(meta.unsupported||!['instant','pending'].includes(meta.cast)||meta.ap!==0||!(meta.tp>0)||
    ![11,12].includes(d.target)||d.eff_type!==5||d.type!==1||d.timing!==0||d.eff_dst||
    d.barrier||d.strength?.length||record.liveBalance?.confirmedEffects?.length||d.selectable_target_num>1||
    record.effectIds?.self?.length||!record.effectIds?.target?.length)return null;
  const rows=[];
  for(const id of new Set(record.effectIds.target)){
    const buff=effects[id], b=buff?.data;
    if(b?.timing!==2||!Number.isInteger(b.turn)||b.turn<1||b.chktgt||b.continues?.length||
      b.rate!=null&&b.rate!==100&&b.rate!==200)return null;
    const entries=sourceEffectFields(buff);
    if(!entries.length)return null;
    for(const row of entries){
      const {type,calc,value}=row;
      const percent=calc===2&&Object.hasOwn(mapBasicBuffStats,type);
      // Break Runes lower one elemental resistance without dealing damage.
      // Keep the archive's target selection and reject non-elemental calc 3.
      const elemental=calc===3&&type>=42&&type<=49&&b.chktiming===1&&
        (b.rate==null||b.rate===100)&&!buff.conditions?permanentResistanceFields[type]:null;
      const key=percent?mapBasicBuffStats[type]:calc===1?mapFlatBuffStats[type]:elemental;
      if(!key||row.linkedId||row.conditions.length||row.tags.length||!Number.isInteger(value)||value>=0)return null;
      rows.push({status:'stat',key,amount:value,percent,turns:b.turn,probability:100,sourceId:id,
        name:(elemental?permanentResLabels[elemental]:spellEffectName(type,calc))??(key==='mnd'?'SPR':key.toUpperCase())});
    }
  }
  return {kind:'buff',targetSide:d.target===11?'enemy':'any',effectsFullyModeled:true,effects:rows};
}
// The live Special Spellcasting buff accelerates only attack spells.
function mapActivationEffect(record,id,row){
  return record.id==='SK_FF9_VIVI_S_2'&&id==='BUFF_FF9_VIVI_S_2_1'&&row.type===184?{...row,type:183}:row;
}
// Archive nullification is a timed prevention, not resistance or cleansing.
function mapTimedAilmentImmunity(row,b,recipient){
  const [key,label]=(row.type===502?damageAilments[row.type]:permanentAilments[row.type])??[];
  if(!key||row.calc!==40||row.value!=null||!Number.isInteger(row.turns)||row.turns<1||row.turns>6||
    b.timing!==2||b.chktiming!==1||b.chktgt||b.continues?.length||![null,undefined,100].includes(b.rate)||
    row.conditions.length||row.tags.length||row.linkedId)return null;
  return {status:'ailment-immunity',key,name:label+' immunity',turns:row.turns,probability:100,...(recipient?{recipient}:{})};
}
function mapSimpleTimedBuffRow(row,b,recipient){
  const {type,calc,value,turns}=row;
  const immunity=mapTimedAilmentImmunity(row,b,recipient);
  if(immunity)return immunity;
  const finalDebuff=mapFinalDamageDebuff(row,b);
  if(finalDebuff)return {...finalDebuff,...(recipient?{recipient}:{})};
  if(row.conditions.length||row.tags.length||row.linkedId||!Number.isInteger(turns)||turns<1)return null;
  const scope=recipient?{recipient}:{};
  const ailmentRes=permanentAilments[type];
  if(ailmentRes&&calc===3&&b.timing===2&&b.chktiming===1&&!b.chktgt&&!b.continues?.length&&
    (b.rate==null||b.rate===100)&&Number.isSafeInteger(value)&&value>0&&value<=100&&turns<=6)
    return {status:'stat',key:ailmentRes[0],name:ailmentRes[1]+' Res',amount:value,percent:false,turns,probability:100,...scope};
  if(type===316&&calc===1&&b.timing===2&&[1,2].includes(b.chktiming)&&!b.chktgt&&!b.continues?.length&&
    (b.rate==null||b.rate===100)&&Number.isInteger(value)&&value>0&&value<100&&turns<=6)
    return {status:'stat',key:'ap-cost-reduction',amount:value,percent:false,turns,probability:100,name:'AP Consumption Down',...scope};
  if([183,184].includes(type)&&calc===1&&b.timing===2&&b.chktiming===1&&!b.chktgt&&
    (b.rate==null||b.rate===100)&&Number.isSafeInteger(value)&&value!==0)
    return {status:'stat',key:type===183?'attack-cast-time':'support-cast-time',amount:value,
      percent:false,turns,probability:100,name:type===183?'Attack Cast Time':'Non-Attack Cast Time',...scope};
  if(archiveBraveFaithPoints(type,calc)&&b.timing===2&&[1,2].includes(b.chktiming)&&!b.chktgt&&!b.continues?.length&&
    (b.rate==null||b.rate===100||b.rate===200&&value<0)&&Number.isSafeInteger(value)&&value!==0)
    return {status:'stat',key:type===192?'brv':'fai',amount:value,percent:false,turns,probability:100,name:spellEffectName(type,calc),...scope};
  // Scope these to ordinary timed archive modifiers. Their values are
  // consumed by the targeting and damage forecasts, not just the status UI.
  const combatLane={152:['range','Range'],157:['crit-dmg','Critical Damage'],158:['crt','Critical Hit Rate'],159:['crta','Critical Evasion Rate']}[type];
  if(combatLane&&calc===1&&b.timing===2&&[1,2].includes(b.chktiming)&&!b.chktgt&&!b.continues?.length&&
    (b.rate==null||b.rate===100||b.rate===200&&value<0)&&Number.isSafeInteger(value)&&value!==0)
    return {status:'stat',key:combatLane[0],amount:value,percent:false,turns,probability:100,name:combatLane[1],...scope};
  if(type===350&&calc===1&&b.timing===2&&!b.chktgt&&Number.isInteger(value)&&value>0&&value<=100)
    return {status:'stat',key:'reaction-block',amount:value,percent:false,turns,probability:100,name:'Reaction Block Rate',...scope};
  // The ordinary Regen family uses the recipient's Max HP and End
  // timing (e.g. Veritas of the Earth's Chakra). Conditioned variants
  // still need their own activation gate.
  if(type===522&&calc===30&&value==null&&b.timing===2&&b.chktiming===1&&
    !b.chktgt&&!b.continues?.length&&[100,200].includes(b.rate)&&turns<=6)
    return {status:'nullifyGuaranteed',turns,probability:100,...scope};
  if(type===81&&calc===11&&b.timing===2&&b.chktiming===2&&!b.chktgt&&!b.continues?.length&&
    [null,undefined,100,200].includes(b.rate)&&Number.isInteger(value)&&value>0&&value<=100&&turns<=6)
    return {status:'regen',rate:value,turns,probability:100,...scope};
  if(type===83&&calc===11&&b.timing===2&&b.chktiming===2&&!b.chktgt&&
    (b.rate==null||b.rate===100)&&Number.isInteger(value)&&value>0&&value<=100&&turns<=4)
    return {status:'map-ap-auto-restore',rate:value,turns,probability:100,...scope};
  if(type===70&&calc===3&&b.timing===2&&b.chktiming===1&&!b.chktgt&&Number.isInteger(value)&&value>0&&value<=100&&turns<=6)
    return {status:'stat',key:'all-attack-res',amount:value,percent:false,turns,probability:100,name:'All Attack Res',...scope};
  if(type===50&&calc===3&&([1,2].includes(b.timing))&&b.chktiming===1&&!b.chktgt&&Number.isInteger(value)&&value!==0&&Math.abs(value)<=100&&turns<=4)
    return {status:'stat',key:'all-element-res',amount:value,percent:false,turns,probability:100,name:'All Element Res',...scope};
  if(type===110&&calc===30&&b.timing===2&&b.chktiming===1&&!b.chktgt&&(b.rate==null||b.rate===100)&&turns<=4)
    return {status:'float',turns,probability:100,...scope};
  if(type===95&&calc===30&&turns===3&&(b.rate==null||b.rate===100))
    return {status:'haste',turns,probability:100,...scope};
  if([105,106].includes(type)&&calc===30&&Number.isInteger(value)&&value>0&&value<=100)
    return {status:type===105?'protect':'shell',rate:value,turns,probability:100,...scope};
  if([532,533].includes(type)&&calc===30&&b.timing===2&&b.chktiming===1&&!b.chktgt&&Number.isInteger(value)&&value>0&&value<=100)
    return {status:'stat',key:type===532?'physical-wide':'magical-wide',amount:value,percent:false,turns,probability:100,
      name:(type===532?'Physical':'Magic')+' Dmg Reduction for Wider Attack Area',...scope};
  const percent=calc===2&&Object.hasOwn(mapBasicBuffStats,type);
  const fixed=calc===1&&((type!==517&&type!==518)&&mapFlatBuffStats[type]||permanentCombatKey(type,calc)||permanentAttackModifiers[type]?.[0]);
  const key=percent?mapBasicBuffStats[type]:fixed||(calc===3?permanentResistanceFields[type]:null)||
    (calc===30?[517,518].includes(type)?mapFlatBuffStats[type]:permanentCombatKey(type,calc):null);
  if(!key||!Number.isFinite(value)||!value)return null;
  return {status:'stat',key,amount:value,percent,turns,probability:100,
    name:spellEffectName(type,calc)??permanentCombatLabels[key]??(key==='physical-boost'?'Physical Damage Boost':key==='magic-boost'?'Magic Damage Boost':key.toUpperCase()),...scope};
}
// Only the untimed, charge-limited direct grant. Conditional, timed and
// opening/passive records have different lifetimes and stay out of this lane.
function mapChargeDispelGuard(row,b,description=''){
  const charges=row.value;
  if(row.type!==563||row.calc!==30||![1,2].includes(charges)||row.linkedId||
    row.conditions.length||row.tags.length||b.timing!==2||b.chktiming!==1||b.rate!==200||
    b.turn!==9999||b.chktgt||b.continues?.length)return null;
  const text=new RegExp('(?:Nullify Remove All Buffs|nullifies Buff removal)\\s*\\('+charges+' times?\\)','i');
  return text.test(description)?{status:'dispelGuard',charges,turns:null,probability:100}:null;
}
function mapSupportGapLabel(row){
  if(row.type===563&&row.calc===30)return 'Nullify Remove All Buffs';
  const immunity=row.calc===40&&damageAilments[row.type]?.[1];
  return immunity?immunity+' immunity':row.linkedId?
    (({509:'Granted attack effect',512:'Follow-up',514:'Conditional trigger',526:'Aura',559:'Boost',560:'KO trigger'})[row.type]??
      spellEffectName(row.type,row.calc)??'Linked support effect'):
    spellEffectName(row.type,row.calc)??'Unrecognized support effect';
}
function mapMatchedMaxHp(row,b,description){
  // These ordinary positive rows add the HP gained, including Steelpaw
  // Stance, whose verified behavior does not depend on a separate heal clause.
  // Keep threshold, HP-cost, signed debuff and linked passive rows separate.
  if(row.type!==1||row.calc!==2||b.timing!==2||b.chktiming!==1||b.chktgt||b.continues?.length||
    ![null,undefined,100].includes(b.rate)||!Number.isInteger(row.turns)||row.turns<1||row.turns>6||
    row.conditions.length||row.tags.length||row.linkedId||!Number.isInteger(row.value)||row.value<1||row.value>100)return null;
  const prose=description??'';
  const explicit=/raises? (?:own |allies[’']? |target[’']s )?max hp[^.]*?recovers? the amount of hp raised/i.test(prose);
  const direct=prose.replace(/ & (?=Max HP\b)/gi,'/').split(/[&.]|\bthen\b/i).some(clause=>{
    if(!/\braises?\b[^,;.]{0,95}\bMax HP\b/i.test(clause)||
      /\b(?:if|when|while|upon|after|unless|depending|based on|on hit|chance|consum(?:e|es|ing)|lowers?|enemy|enemies)\b/i.test(clause)||
      /(?:\d+%|of own|of target.?)\s+(?:of\s+)?Max HP\b/i.test(clause))return false;
    const duration=clause.match(/\bfor (\d+) turns?\b/i);
    // Explicit healing can supply the semantic verification even when
    // localized prose omits the duration; the archive still governs it.
    return duration?Number(duration[1])===row.turns:/recovers? the amount of hp raised/i.test(prose);
  });
  return explicit||direct?{status:'map-max-hp',percent:row.value,turns:row.turns,probability:100}:null;
}
function mapImmediateSupportResource(row,b){
  const pool={2:'tp',3:'ap'}[row.type], percent=row.calc===11;
  return pool&&b.timing===2&&b.chktiming===1&&!b.turn&&b.rate!==200&&[10,11].includes(row.calc)&&
    !row.conditions.length&&!row.tags.length&&!row.linkedId&&Number.isInteger(row.value)&&row.value>0&&row.value<=(percent?100:999)
    ?{op:'restore-resource',pool,amount:row.value,percent}:null;
}
function mapHasDirectFrostbiteWard(record,effects){
  return (record.effectIds?.target??[]).some(id=>{
    const buff=effects[id];
    return buff?.data&&!buff.conditions&&sourceEffectFields(buff).some(row=>row.type===502&&mapTimedAilmentImmunity(row,buff.data));
  });
}
function mapBattleStatBuff(record,d,effects,meta,skills){
  // The upgraded party buff has a verified Courage grant and a separate, unverified linked Stop bonus.
  const partialEnferWall=record.id==='SK_LW_FINA_01_M_2B'&&
    d.strength?.length===1&&d.strength[0].exc==='SKE_LW_FINA_01_M_2B';
  if(d.eff_type!==4||meta.unsupported||!['instant','pending'].includes(meta.cast)||![1,7,8].includes(d.type)||
    d.timing!==0||![0,10].includes(d.target)||d.selfsel!==1||!meta.tp||meta.ap!==0||
    d.strength?.length&&!partialEnferWall||d.eff_dst)return null;
  const serpent=record.id==='SK_LW_EC_FINA_01_A_01';
  const gaps=new Set();
  if(d.strength?.length)gaps.add(partialEnferWall?'conditional Stop infliction bonus':'Conditional strength');
  const archivedAllyWard=meta.cast==='pending'&&d.ct_lock===1&&d.target===10&&d.selfsel===1&&d.range_s===1&&d.range_l>0&&
    mapHasDirectFrostbiteWard(record,effects);
  const barrier=(meta.cast==='instant'||archivedAllyWard)&&!d.hp_cost&&!d.strength?.length&&!d.move&&!d.kback&&
    !d.invtag?.length&&!record.conditions&&!record.liveBalance?.confirmedEffects?.length&&!(d.selectable_target_num>1)
    ?mapSupportBarrier(d,record.description):null;
  if(d.barrier&&!barrier)gaps.add('Barrier');
  if(archivedAllyWard&&barrier)gaps.add('Charge target moves outside the original cast range');
  if(record.liveBalance?.confirmedEffects?.length)gaps.add('Additional balance effects');
  const rows=[],postEventPlan=barrier?[barrier]:[];
  for(const side of ['self','target'])for(const id of new Set(record.effectIds?.[side]??[])){
    const buff=effects[id], b=buff?.data;
    const conditionalArea=serpent&&side==='target'&&id==='BUFF_LW_EC_FINA_01_A_01_2'&&b?.continues?.length===1&&b.continues[0]===177;
    if(!b||b.timing!==2||b.chktgt||b.continues?.length&&!conditionalArea||
      b.rate!=null&&b.rate!==100&&b.rate!==200){
      const fields=sourceEffectFields(buff);
      if(fields.length)for(const field of fields)gaps.add(mapSupportGapLabel(field)+' with unverified timing or conditions');
      else gaps.add('Unrecognized support effect');
      continue;
    }
    for(const row of sourceEffectFields(buff)){
      const {type,calc,value,turns}=row;
      const guard=mapChargeDispelGuard(row,b,record.description);
      if(guard){rows.push({...guard,...(side==='self'&&d.target!==0?{recipient:'caster'}:{}),sourceId:id,sourceType:type,sourceCalc:calc,sourceValue:value});continue;}
      const maxHp=mapMatchedMaxHp(row,b,record.description);
      if(maxHp){rows.push({...maxHp,...(side==='self'&&d.target!==0?{recipient:'caster'}:{}),sourceId:id,sourceType:type,sourceCalc:calc,sourceValue:value});continue;}
      const exact=mapRepeatedDamageTrigger(row,b,skills,effects,record.description)??mapImmediateSupportResource(row,b);
      if(exact){postEventPlan.push({...exact,recipient:side==='self'?'caster':'affected',sourceId:id,timing:'on-resolve'});continue;}
      const attackGrant=mapGrantedAttackStep(row,b);
      if(attackGrant){postEventPlan.push({...attackGrant,recipient:side==='self'?'caster':'affected',sourceId:id,timing:'on-resolve'});continue;}
      const boost=/\bBoost\b/i.test(record.description??'')?
        mapBoostStep(row,b,effects,side==='self'?'caster':'affected'):null;
      if(boost){postEventPlan.push({...boost,sourceId:id});continue;}
      // A self-centered aura is owned by the recipient, not copied to the
      // allies in its current footprint. Retain only fully parsed children.
      const aura=d.target===0&&!d.eff_l&&!d.range_l?mapAuraStep(row,b,skills,effects):null;
      if(aura){postEventPlan.push({...aura,recipient:'caster',timing:'on-resolve',sourceId:id});continue;}
      const simple=!row.conditions.length&&!row.tags.length&&!row.linkedId;
      if(simple&&partialEnferWall&&side==='self'&&id==='BUFF_LW_FINA_01_M_2B_S_2'&&type===113&&calc===30&&b.rate===200&&!b.turn){
        rows.push({status:'courage',turns:null,probability:100,recipient:'caster'});continue;
      }
      if(simple&&serpent&&side==='target'&&id==='BUFF_LW_EC_FINA_01_A_01_1'&&type===104&&calc===11&&b.rate===200&&!b.turn&&Number.isInteger(value)&&value>0&&value<=100){
        rows.push({status:'reraise',rate:value,turns:null,probability:100,oncePerBattle:true});continue;
      }
      if(simple&&conditionalArea&&type===311&&calc===1&&turns===3&&Number.isInteger(value)&&value>0){
        rows.push({status:'stat',key:'aar',amount:value,percent:false,turns,minHpPercent:70,probability:100,name:'Area Attack Res'});continue;
      }
      const survival=mapOrdinarySurvival(row,b,record.description,d.count===1);
      if(survival){
        rows.push({...survival,...(side==='self'&&d.target!==0?{recipient:'caster'}:{}),
          sourceId:id,sourceType:type,sourceCalc:calc,sourceValue:value});
        continue;
      }
      if(conditionalArea||row.conditions.length||row.tags.length||row.linkedId||!Number.isInteger(turns)||turns<1){
        gaps.add(mapSupportGapLabel(row));continue;
      }
      const timed=mapSimpleTimedBuffRow(mapActivationEffect(record,id,row),b,side==='self'&&d.target!==0?'caster':undefined);
      if(timed)rows.push({...timed,sourceId:id,sourceType:type,sourceCalc:calc,sourceValue:value});
      else gaps.add(mapSupportGapLabel(row));
    }
  }
  return rows.length?{kind:'buff',targetSide:d.target===0?'self':'ally',allowSelf:true,
    casterArea:d.target===10&&!(d.range_l>0)&&d.eff_l>0,effects:rows,
    ...(postEventPlan.length?{postEventPlan}:{}),
    effectsFullyModeled:!gaps.size,
    ...(gaps.size?{unmodeledEffects:[...gaps]}:{})}:null;
}
function mapSlimeEmergencyHeal(record,d,effects,skills,meta){
  if(record.id!=='SK_DQTC_SLIM_M_2'||d.eff_type!==4||d.target!==0||d.selfsel!==1||meta.cast!=='instant'||meta.unsupported)return null;
  const refs=record.effectIds?.target??[];
  const trigger=refs.length===1&&effects[refs[0]]?.data;
  if(!trigger||trigger.type1!==514||trigger.calc1!==30||trigger.val11!==1||trigger.rate!==200||
    trigger.turn!==9999||trigger.timing!==2||trigger.chktiming!==1)return null;
  const linked=skills[trigger.id1];
  const heals=linked?.effectIds?.target??[];
  const heal=heals.length===1&&effects[heals[0]]?.data;
  if(!heal||linked.data?.target!==0||heal.type1!==1||heal.calc1!==11||heal.timing!==2||
    heal.conds?.length!==1||heal.conds[0]!==205||!Number.isInteger(heal.val11)||heal.val11<1||heal.val11>100)return null;
  return {kind:'buff',targetSide:'self',effectsFullyModeled:true,
    effects:[{status:'after-hit-heal',rate:heal.val11,threshold:50,probability:100,turns:null}]};
}
function mapDirectRevive(record,d,effects,meta){
  // Monk Revive is instant and ally-only, with the same revival operator as
  // Raise. Its ordinary success coefficient is separate from restored HP.
  const instantAllyRevive=d.target===20&&meta.cast==='instant'&&!d.atk_type&&d.range_s===0&&
    d.range_l===1&&d.range_h===1&&d.type===1&&!d.move&&!d.invtag?.length&&!record.conditions&&
    /^Chance of recovering ally from KO status and recovering HP \(L\)\.$/i.test(record.description??'');
  if(d.eff_type!==20||d.target!==22&&!instantAllyRevive||d.timing!==0||meta.unsupported||d.eff_l||d.strength?.length||
    d.barrier||record.effectIds?.self?.length||record.effectIds?.target?.length!==1)return null;
  const buff=effects[record.effectIds.target[0]],b=buff?.data,rows=sourceEffectFields(buff);
  const [row]=rows;
  if(!b||b.timing!==2||b.chktgt||b.turn||b.continues?.length||rows.length!==1||row.type!==103||row.calc!==11||
    row.conditions.length||row.tags.length||row.linkedId||!Number.isInteger(row.value)||row.value<1||row.value>100||
    !Number.isInteger(b.rate)||b.rate<1||b.rate>100||instantAllyRevive&&(b.chktiming!==0||b.rate!==50||row.value!==50))return null;
  return {kind:'revive',targetSide:'ko-ally',reviveHpPercent:row.value,reviveBaseRate:b.rate,effectsFullyModeled:true};
}
// The archive uses either one removal per ailment or its standard Esuna bundle.
const mapCleansableStates={
  84:['poison','Poison'],85:['blind','Blind'],86:['sleep','Sleep'],87:['silence','Silence','mute'],
  88:['paralysis','Paralysis'],89:['confusion','Confusion'],90:['charm','Charm'],91:['petrify','Petrify'],
  92:['toad','Toad'],96:['slow','Slow'],97:['stop','Stop'],98:['stun','Stun'],99:['immobilize','Immobilize'],
  100:['disable','Disable'],101:['berserk','Berserk'],102:['doom','Doom'],
  148:['gradualPetrify','Gradual Petrify'],502:['frostbite','Frostbite'],549:['curse','Curse']
};
const mapEsunaStatuses=[84,549,502,85,86,87,88,89,91,148,92,99,100,101,98];
function mapStatusRemovalOperation(row,b){
  if(row.calc!==31||b.turn||b.rate===200)return null;
  return row.type===140?mapEsunaStatuses.map(type=>mapCleansableStates[type]):
    Object.hasOwn(mapCleansableStates,row.type)?[mapCleansableStates[row.type]]:null;
}
// Compile direct commands from archive operators instead of skill IDs. The
// plan carries the recipient, timing, and source for each effect. Unknown
// rows fail the entire plan; a known heal never silently drops an unknown rider.
// Known linked aura stat grants use a live centered footprint. Parse every
// child field, rather than treating the parent grant as a one-off party buff.
function mapAuraStep(row,b,skills,effects){
  if(row.type!==526||row.calc!==30||!row.linkedId||row.conditions.length||row.tags.length||
    b.rate!==200||b.timing!==2||![1,2].includes(b.chktiming)||!row.turns)return null;
  const child=skills[row.linkedId], d=child?.data;
  if(!d||d.type!==1||d.timing!==0||d.eff_type!==4||d.range_l||d.eff_s!==1||
    !Number.isInteger(d.eff_l)||d.eff_l<1||!Number.isInteger(d.eff_h)||d.eff_h<0||
    ![2,10,11].includes(d.target)||d.selectable_target_num>1||d.strength?.length||d.move||
    d.eff_dst||d.barrier||d.cost_ap||d.cost_mp||
    child.conditions||child.effectIds?.self?.length||!child.effectIds?.target?.length)return null;
  const grants=[];
  for(const id of child.effectIds.target){
    const buff=effects[id], data=buff?.data;
    if(!data||data.timing!==20||data.chktgt||data.chktiming||data.turn||data.continues?.length||
      ![null,undefined,100,200].includes(data.rate))return null;
    const fields=sourceEffectFields(buff);
    if(!fields.length)return null;
    for(const field of fields){
      const names={155:['hit','Accuracy',1],527:['physical-dr','Physical DR',30],528:['magic-dr','Magic DR',30]};
      const [key,name,calc]=names[field.type]??[];
      if(!key||field.calc!==calc||field.conditions.length||field.tags.length||field.linkedId||
        !Number.isInteger(field.value)||field.value===0||Math.abs(field.value)>100||
        (d.target===11?field.value>0:field.value<0)||grants.some(grant=>grant.key===key))return null;
      grants.push({key,name,amount:field.value});
    }
  }
  return {op:'grant-aura',turns:row.turns,side:d.target===11?'enemy':'ally',allowSelf:d.target===10&&d.selfsel!==2,
    area:{shape:1,radius:d.eff_l,height:d.eff_h},grants,linkedId:row.linkedId};
}
function mapBoundedAfterHitHeal(row,b,skills,effects,description){
  if(row.type!==514||row.calc!==30||row.value!==1||!row.linkedId||
    row.conditions.length||row.tags.length||b.rate!==200||b.timing!==2||b.chktgt||b.continues?.length)return null;
  const hp=archiveDamageThreshold(description);
  const lasting=row.turns>0&&b.chktiming===1;
  const singleUntimed=!b.turn&&b.chktiming===0&&hp&&/\(1 time(?:\(s\))?\)/i.test(description);
  if(!lasting&&!singleUntimed)return null;
  const child=skills[row.linkedId], d=child?.data;
  const ids=child?.effectIds?.target??[];
  if(d?.target!==0||d.selfsel!==1||d.timing!==0||d.eff_l||d.range_l||d.strength?.length||
    d.barrier||child.conditions||child.effectIds?.self?.length||ids.length!==1)return null;
  const data=effects[ids[0]]?.data, fields=sourceEffectFields(effects[ids[0]]), [heal]=fields;
  if(data?.timing!==2||data.chktgt||data.turn||data.continues?.length||
    data.rate!=null&&data.rate!==100||fields.length!==1||heal.type!==1||heal.calc!==11||
    heal.conditions.length!==1||heal.tags.length||heal.linkedId||
    !Number.isInteger(heal.value)||heal.value<1||heal.value>100)return null;
  const text=String(description??''),threshold=hp?.amount??50;
  const inclusive=hp?.inclusive??/falls to 50% or below/i.test(text);
  if(threshold<10||threshold>90||heal.conditions[0]!==200+threshold/10||
    !hp&&!inclusive&&!/falls below 50%/i.test(text))return null;
  return {status:'after-hit-heal',rate:heal.value,threshold,inclusive,probability:100,turns:row.turns};
}
// Two archive lanes share the Calculator's panel ramp. Require the parent
// description to corroborate its linked start and full-strength panels.
function mapDistanceStep(row,b,links,description){
  const lane={364:'physical',365:'magical'}[row.type];
  if(!lane||row.calc!==1||!row.turns||row.conditions.length||row.tags.length||!row.linkedId||
    b.timing!==2||b.chktiming!==1||!Number.isInteger(row.value)||row.value<1||row.value>100)return null;
  const record=links?.distance?.[row.linkedId];
  const start=record?.reduce_dmg_dist_min,full=record?.reduce_dmg_dist_max;
  if(!Number.isInteger(start)||!Number.isInteger(full)||start<=0||full<start||
    (full-start+1)*row.value>100)return null;
  const prose=String(description??'').replace(/[–−]/g,'-');
  const span=prose.match(/from (\d+) (?:panels?|squares?) away and beyond; max(?:imum)? effect at (\d+) (?:panels?|squares?)/i)||
    prose.match(/(?:Dmg|Damage) reduction by distance \((\d+)\s*-\s*(\d+) (?:panels?|squares?)\)/i);
  if(!span||Number(span[1])!==start||Number(span[2])!==full)return null;
  return {op:'grant-distance-dr',lane,turns:row.turns,rule:{lane,start,full,rate:row.value,direction:'far'}};
}
// Verified paired, separately removable distance-DR Boost wrapper.
function mapDistanceBoostSteps(row,b,links,description){
  if(row.type!==559||row.calc!==30||row.value!=null||!row.linkedId||
    row.conditions.length||row.tags.length||b.timing!==2||b.chktiming!==1||b.chktgt||
    b.rate!==200||!Number.isInteger(row.turns)||row.turns<1||row.turns>6)return null;
  const span=String(description??'').replace(/[–−]/g,'-')
    .match(/\bBoost for (\d+) turns? \(Dmg Reduction by Distance \((\d+)\s*-\s*(\d+) (?:squares?|panels?)\)\)/i);
  const wrapped=links?.linkedBuffs?.[row.linkedId],d=wrapped?.data;
  if(!span||Number(span[1])!==row.turns||!d||wrapped.conditions||d.chktgt||d.continues?.length||
    d.rate!=null&&d.rate!==100||d.turn!==row.turns)return null;
  const fields=sourceEffectFields(wrapped);
  if(fields.length!==2||!fields.some(f=>f.type===364)||!fields.some(f=>f.type===365)||
    fields[0].linkedId!==fields[1].linkedId)return null;
  const steps=fields.map(field=>mapDistanceStep(field,d,links,description));
  if(steps.some(step=>!step||step.rule.start!==Number(span[2])||step.rule.full!==Number(span[3])))return null;
  return steps.map(step=>({...step,layer:'boost',linkedId:row.linkedId,
    sourceType:row.type,sourceCalc:row.calc,sourceValue:row.value}));
}
// The parent installs a one-shot listener; the linked record supplies its
// condition, recipients and payload. Unknown children must remain unmodeled.
// Bounded attack-damage listeners must run in the damage transaction, not
// in the action-end reducer (a follow-up is already a second damage instance).
function mapRepeatedDamageTrigger(row,b,skills,effects,description=''){
  const threshold=archiveDamageThreshold(description), charges=row.value;
  if(row.type!==514||row.calc!==30||!row.linkedId||row.conditions.length||row.tags.length||
    ![0,2].includes(b.timing)||b.rate!==200||b.chktiming!==1||b.turn!==9999||!threshold||
    !Number.isInteger(charges)||charges<2||charges>8||
    !description.slice(description.indexOf(threshold.text)+threshold.text.length).trimStart().startsWith('('+charges+' time'))return null;
  const child=skills[row.linkedId], d=child?.data, ids=child?.effectIds?.target??[];
  if(!d||d.target!==0||d.timing!==0||d.range_l||d.eff_l||d.cost_ap||d.cost_mp||d.barrier||d.move||
    d.strength?.length||child.conditions||child.effectIds?.self?.length||ids.length!==1)return null;
  const buff=effects[ids[0]],data=buff?.data,fields=sourceEffectFields(buff), f=fields[0];
  if(!data||fields.length!==1||data.timing!==2||data.turn||data.chktgt||data.continues?.length||
    f.conditions.length!==1||(f.conditions[0]-200)*10!==threshold.amount||f.tags.length||f.linkedId)return null;
  let payload;
  if(f.type===113&&f.calc===30&&data.rate===200&&data.chktiming===0)payload={kind:'courage'};
  if(data.chktiming===1&&[undefined,null,100].includes(data.rate)&&Number.isInteger(f.value)&&f.value>0){
    if(f.type===1&&f.calc===11&&f.value<=100)payload={kind:'heal-percent',amount:f.value};
    if(f.type===3&&f.calc===10&&f.value<=999)payload={kind:'ap',amount:f.value};
    if(f.type===4&&f.calc===10&&f.value<=1000)payload={kind:'ct',amount:f.value/10};
  }
  return payload?{op:'grant-post-event',linkedId:row.linkedId,sourceType:row.type,sourceCalc:row.calc,sourceValue:row.value,
    trigger:{event:'damage-low-hp',threshold:threshold.amount,inclusive:threshold.inclusive,key:row.linkedId,charges,payload}}:null;
}
function mapStartingDamageTriggers(member,skills,effects){
  return (member.supports??[]).flatMap(support=>{
    const skill=skills[support?.id];
    if(skill?.data?.type!==3)return [];
    return (skill.effectIds?.self??[]).flatMap(id=>{
      const row=effects[id],b=row?.data;
      if(b?.timing!==0||b.chktgt||b.continues?.length||row.conditions)return [];
      return sourceEffectFields(row).flatMap(field=>{
        const step=mapRepeatedDamageTrigger(field,b,skills,effects,skill.description);
        return step?[{...step.trigger,source:skill.name}]:[];
      });
    });
  });
}
// 243/244 check damage taken as a share of Max HP, not remaining HP.
function mapImpactDamageHeal(row,b,skills,effects,description){
  const text=String(description??'');
  const match=text.match(/when taking (?:Dmg|damage) of (30|40)% or more of Max HP/i);
  if(!match||row.type!==551||row.calc!==30||!row.linkedId||row.conditions.length||row.tags.length||
    b.timing!==2||b.rate!==200||b.turn!==9999||b.chktiming!==1||b.chktgt||b.continues?.length||
    ![2,3].includes(row.value)||!text.slice(match.index+match[0].length).includes('('+row.value+' time'))return null;
  const child=skills[row.linkedId],d=child?.data,ids=child?.effectIds?.target??[];
  if(!d||d.target!==0||d.selfsel!==1||d.timing!==0||d.eff_type!==4||d.range_l||d.eff_l||
    d.cost_ap||d.cost_mp||d.barrier||d.move||d.strength?.length||child.conditions||child.effectIds?.self?.length||ids.length!==1)return null;
  const buff=effects[ids[0]],data=buff?.data,fields=sourceEffectFields(buff),[heal]=fields;
  const threshold=Number(match[1]);
  if(!data||buff.conditions||data.timing!==2||data.chktiming!==1||data.turn||data.chktgt||data.continues?.length||
    ![undefined,null,100].includes(data.rate)||fields.length!==1||heal.type!==1||heal.calc!==11||
    heal.conditions.length!==1||heal.conditions[0]!==240+threshold/10||heal.tags.length||heal.linkedId||
    !Number.isInteger(heal.value)||heal.value<1||heal.value>100)return null;
  return {op:'grant-post-event',linkedId:row.linkedId,sourceType:row.type,sourceCalc:row.calc,sourceValue:row.value,
    trigger:{event:'damage-max-hp-share',threshold,inclusive:true,key:row.linkedId,charges:row.value,
      payload:{kind:'heal-percent',amount:heal.value}}};
}
function mapPostEventStep(row,b,skills,effects,description=''){
  if(![514,560].includes(row.type)||row.calc!==30||!row.linkedId||
    row.conditions.length||row.tags.length||b.rate!==200||b.timing!==2)return null;
  const repeated=mapRepeatedDamageTrigger(row,b,skills,effects,description);
  if(repeated)return repeated;
  const child=skills[row.linkedId], d=child?.data, ko=row.type===560;
  const ids=child?.effectIds?.target??[];
  const side=d?.target===0?'self':d?.eff_s===100&&d.target===10?'ally':d?.eff_s===100&&d.target===11?'enemy':null;
  if(!side||!ko&&side!=='self'||!d||d.timing!==0||d.range_l||d.cost_ap||d.cost_mp||d.barrier||
    d.strength?.length||d.move||child.conditions||child.effectIds?.self?.length||!ids.length)return null;
  if(ko?(b.chktiming!==0||![1,9999].includes(row.value)):(row.value!==1||b.chktiming!==1))return null;
  const mutations=[], hpThreshold=archiveDamageThreshold(description);
  // The archive uses 9999 for a listener held until it fires, e.g.
  // Emergency Meditation. Require the explicit single damage-triggered use.
  const untilTriggered=!ko&&b.turn===9999&&hpThreshold&&/\(1 time(?:\(s\))?\)/i.test(description);
  let threshold=null;
  for(const id of ids){
    const buff=effects[id],data=buff?.data, fields=sourceEffectFields(buff);
    if(!data||data.timing!==2||data.chktgt||data.continues?.length||!fields.length)return null;
    for(const field of fields){
      const {type,calc,value,conditions,tags,linkedId,turns}=field;
      if(tags.length||linkedId||(ko?conditions.length!==0:conditions.length!==1))return null;
      if(!ko){
        const numericThreshold=(conditions[0]-200)*10;
        if(!Number.isInteger(numericThreshold)||numericThreshold<10||numericThreshold>90||
          (threshold!==null&&threshold!==numericThreshold)||
          (hpThreshold?hpThreshold.amount!==numericThreshold:numericThreshold!==10))return null;
        threshold=numericThreshold;
      }
      if(type===1&&calc===11&&!turns&&Number.isInteger(value)&&value>=1&&value<=100){
        mutations.push({kind:'heal-percent',value});continue;
      }
      if(type===4&&calc===10&&!turns&&Number.isInteger(value)&&value>=1&&value<=1000){
        mutations.push({kind:'ct',value:value/10});continue;
      }
      if([2,3].includes(type)&&[10,11].includes(calc)&&!turns&&Number.isInteger(value)&&value>=1&&
        value<=(calc===11?100:999)){mutations.push({kind:'resource-restore',pool:type===2?'tp':'ap',value,percent:calc===11});continue;}
      if(type===112&&calc===30&&!turns){mutations.push({kind:'quicken'});continue;}
      if(type===113&&calc===30&&!turns){mutations.push({kind:'courage'});continue;}
      // A global allied KO child grants an ordinary one-use Reraise to
      // living allies. A same-hit revival of the provider is a separate
      // unresolved event boundary, not a committed KO.
      if(ko&&side==='ally'&&type===104&&calc===11&&!data.turn&&data.rate===200&&data.chktiming===0&&
        Number.isInteger(value)&&value>=1&&value<=100){mutations.push({kind:'reraise',value});continue;}
      const timed=mapSimpleTimedBuffRow({...field,conditions:[]},data);
      if(timed?.status==='stat'&&!timed.percent){mutations.push({kind:'stat',key:timed.key,value:timed.amount,turns:timed.turns,name:timed.name});continue;}
      return null;
    }
  }
  // Leave the existing immediate one-shot heal handlers intact. This wider
  // threshold path covers resource/CT payloads (and their supported siblings).
  const oneShotHealth=untilTriggered&&ids.length===1&&mutations.length===1&&
    mutations[0].kind==='heal-percent';
  if(!ko&&threshold!==10&&!oneShotHealth&&!mutations.some(step=>step.kind==='resource-restore'||step.kind==='ct'))return null;
  return {op:'grant-post-event',trigger:{event:ko?'ko':'low-hp',threshold,inclusive:hpThreshold?.inclusive??true,
    ...(hpThreshold&&!ko?{hpLossEvent:true}:{}),key:row.linkedId,side,mutations,turns:oneShotHealth?null:row.turns}};
}
// Battle Bravery is a resource, not a timed debuff. The archive and
// firsthand tests agree on the loss, but disagree on the roll formula.
function mapDirectBraveryLoss(record,d,effects,meta){
  if(meta.unsupported||meta.cast!=='instant'||d.type!==1||d.timing!==0||d.eff_type!==5||d.target!==12||
    d.range_s!==1||d.range_l!==3||d.range_h!==1||d.eff_s!==0||d.eff_l!==1||d.eff_h!==0||
    d.strength?.length||record.conditions||d.selfsel||d.invtag?.length||d.move||d.kback||d.pierce||d.barrier||d.reftar||
    record.effectIds?.self?.length||record.effectIds?.target?.length!==1||
    !/^Chance of lowering Bravery of targets within range\.$/i.test(record.description??''))return null;
  const [sourceId]=record.effectIds.target,buff=effects[sourceId],b=buff?.data,rows=sourceEffectFields(buff),[row]=rows;
  if(!b||buff.conditions||b.timing!==2||b.chktiming!==0||b.chktgt||b.continues?.length||b.turn||b.rate!==25||
    rows.length!==1||row.type!==181||row.calc!==1||row.value!==-43||row.conditions.length||row.tags.length||row.linkedId)return null;
  return {kind:'status',targetSide:'any',affectedSide:'any',allowSelf:false,allowAffectSelf:false,tileAim:true,
    manualStatus:{key:'bravery-loss',name:'Bravery loss'},effectsFullyModeled:false,
    unmodeledEffects:['Whether the Bravery-loss roll is flat or Faith-scaled','Chicken turn behavior after dropping below 10 Bravery'],
    effectsPlan:[{op:'lower-bravery',recipient:'affected',timing:'on-resolve',amount:row.value,sourceId,sourceType:row.type,sourceCalc:row.calc,sourceValue:row.value}]};
}
// Direct non-damaging applications use a status outcome, never an attack roll.
function mapDirectLinkedAilment(record,d,effects,meta){
  const line=d.pierce===1&&d.line===1&&[0,1].includes(d.range_s)&&!d.range_w&&!d.eff_l;
  const prose=record.description??'';
  // The owner confirmed selected-panel aim for the archive's height Disable
  // footprint, not the localized around-self wording.
  const [strength]=d.strength??[], modulus=prose.match(/inflicting Disable[^.]*Height is a multiple of (2|3)\./i);
  const heightDisable=d.strength?.length===1&&strength.type===72&&strength.formula===22&&strength.dst===8&&strength.calc===0&&
    strength.rate1===20&&strength.rate2===0&&!strength.exc&&modulus&&strength.val1===Number(modulus[1])&&
    d.range_s===1&&d.range_l===4&&d.range_h===5&&d.eff_s===1&&d.eff_l===2&&d.eff_h===1&&d.target===12
    ?{mode:'multiple',by:strength.val1,bonus:strength.rate1}:null;
  const centeredConfusion=d.target===1&&d.selfsel===1&&!d.range_l&&d.eff_s===0&&d.eff_l===1&&
    !d.strength?.length&&/^Chance of inflicting Confusion to targets within area around self for 3 turns\.$/i.test(prose);
  // Poison Mist resolves from the origin, then uses a separately aimed
  // exact panel. Its displayed move effect does not spend the movement lane.
  const originPoison=meta.cast==='instant'&&d.target===1&&d.selfsel===1&&d.timing===0&&
    d.move?.type===3&&d.move.flock===1&&!d.move.ismov&&d.range_s===1&&d.range_l===4&&d.range_h===1&&
    d.eff_s===1&&d.eff_l===2&&d.eff_h===1&&!d.strength?.length&&!d.reftar&&
    /^Chance of inflicting Poison on targets within area around self for 3 turns, then moves user to target panel\.$/i.test(prose);
  // The archive proves the Sleep payload but public observations do not
  // reconcile with the precise action-count coefficients. Keep that roll
  // manual, as for other variable status rates without an exact formula.
  const actionCountSleep=meta.cast==='instant'&&d.target===1&&d.selfsel!==1&&d.timing===0&&d.reftar===1&&
    d.range_s===1&&d.range_l===4&&d.range_h===2&&d.eff_s===0&&d.eff_l===1&&d.eff_h===0&&
    d.strength?.length===1&&strength.type===50&&strength.formula===1&&strength.dst===8&&strength.calc===0&&
    strength.val1===6&&strength.rate1===24&&!strength.exc&&
    /^Chance of inflicting Sleep on targets within range excluding self for 3 turns & increased chance of effect for fewer actions taken in battle\.$/i.test(prose);
  const twoToad=d.selectable_target_num===2&&d.target===12&&d.eff_type===5&&d.reftar===1&&
    d.ct_lock===1&&d.ct_type===1&&meta.cast==='pending'&&d.range_s===1&&d.range_l===4&&d.range_h===2&&!d.eff_l&&
    /^Chance of inflicting Toad on up to 2 targets for 3 turns\.$/i.test(prose);
  // Countdown has one independent caster grant, plus two target stat
  // children attached to the newly inflicted Doom.
  const [selfId]=record.effectIds?.self??[], selfBuff=effects[selfId], selfData=selfBuff?.data;
  const selfRows=sourceEffectFields(selfBuff), [selfRow]=selfRows;
  const countdown=['SK_LW_MNK_S_4','SK_LW_MNK_S_4_SUB'].includes(record.id)&&d.target===12&&
    meta.cast==='instant'&&!d.eff_l&&d.range_l===1&&d.range_h===1&&record.effectIds?.self?.length===1&&
    selfId==='BUFF_LW_MNK_S_4_S'&&selfRows.length===1&&!selfBuff?.conditions&&selfData.timing===2&&
    selfData.chktiming===2&&!selfData.chktgt&&selfData.rate==null&&!selfData.continues?.length&&
    selfRow.type===28&&selfRow.calc===1&&selfRow.value===1&&selfRow.turns===3
    ?mapSimpleTimedBuffRow(selfRow,selfData,'caster'):null;
  if(meta.unsupported&&!(line&&meta.unsupported==='Through-target attacks require a separate line-resolution rule.')||
    !(meta.cast==='instant'||meta.cast==='pending'&&d.ct_lock===1)||d.eff_type!==5||!([11,12].includes(d.target)||centeredConfusion||originPoison||actionCountSleep)||
    d.selectable_target_num>1&&!twoToad||d.move&&!originPoison||d.kback||d.pierce&&!line||d.barrier||d.invtag?.length||record.conditions||record.effectIds?.self?.length&&!countdown)return null;
  const linked=mapStatusLinkedPlan(d,effects,record);
  if(countdown&&(linked.plan.length!==2||![21,23].every(type=>linked.plan.some(step=>
    step.gate==='doom'&&step.sourceType===type&&step.sourceCalc===2&&step.sourceValue===-60))))return null;
  if(!heightDisable&&!actionCountSleep&&(d.strength??[]).some(row=>!linked.consumed.has(row)))return null;
  const linkedStop=d.target===12&&d.ct_type===1&&d.ct_lock===1&&meta.cast==='pending'&&
    !d.eff_l&&d.reftar===1&&linked.plan.length===1&&linked.plan[0].gate==='stop'&&
    linked.plan[0].sourceType===311&&linked.plan[0].sourceCalc===1&&linked.plan[0].sourceValue===-20&&
    /^Chance of inflicting Stop on target & additional effect: lowers Area Attack Res while stopped\.$/i.test(prose);
  const ids=[...new Set((record.effectIds?.target??[]).filter(id=>!linked.sources.has(id)))];
  const ailments=[];
  if(countdown&&(ids.length!==1||ids[0]!=='BUFF_LW_MNK_S_4_T'))return null;
  for(const id of ids){
    const buff=effects[id],b=buff?.data,fields=sourceEffectFields(buff);
    if(!b||b.timing!==2||b.chktgt||b.continues?.length||!(b.rate>0&&b.rate<=100)||!fields.length)return null;
    for(const row of fields){
      const directParalysis=row.type===88&&fields.length===1&&ids.length===1&&d.target===12&&
        b.rate===25&&b.chktiming===2&&row.turns===3&&row.value===80&&
        /^Chance of inflicting Paralysis on targets?(?: within range)? for 3 turns\.$/i.test(prose);
      const directStop=linkedStop&&row.type===97&&fields.length===1&&ids.length===1&&b.rate===25&&b.chktiming===10&&b.turn===30;
      if(countdown&&(fields.length!==1||row.type!==102||row.value!==4||b.rate!==50||b.turn!==5||b.chktiming!==1))return null;
      const directPoison=originPoison&&row.type===84&&fields.length===1&&ids.length===1&&
        row.calc===21&&row.value===15&&row.turns===3&&b.rate===50&&b.chktiming===2;
      if(originPoison&&!directPoison)return null;
      if(actionCountSleep&&(fields.length!==1||ids.length!==1||row.type!==86||b.rate!==25||b.chktiming!==2||row.turns!==3))return null;
      if(!directPoison&&(!directStop&&!directParalysis&&![85,86,87,89,90,92,96,98,99,100,102].includes(row.type)||row.calc!==30)||row.conditions.length||row.tags.length||row.linkedId||
        heightDisable&&(row.type!==100||b.rate!==15||b.chktiming!==2||fields.length!==1||ids.length!==1)||twoToad&&(row.type!==92||b.rate!==25||b.chktiming!==2||fields.length!==1||ids.length!==1)||centeredConfusion&&row.type!==89)return null;
      const key=mapLinkedStatuses[row.type],name=damageAilments[row.type]?.[1];
      if(!key||!name)return null;
      const turns=row.type===102?row.value:row.turns;
      if(!Number.isInteger(turns)||turns<1||turns>(directStop?30:10)||ailments.some(a=>a.key===key))return null;
      ailments.push({key,name,turns,...(directStop?{clock:'ticks'}:{}),...(directParalysis||directPoison?{potency:row.value}:{})});
    }
  }
  if(!ailments.length||linked.plan.some(step=>!ailments.some(a=>a.key===step.gate)))return null;
  const partial=[...ailments.flatMap(a=>({charm:['Charmed turn allegiance and AI'],
    confusion:['Confused-unit automatic actions'],paralysis:['Paralysis movement/action roll and timing'],toad:['Whether Frog Lick changes weapon range or attack type'],blind:['Blind-specific accuracy scaling'],silence:['Silence command restrictions']})[a.key]??[]),
    ...((heightDisable||centeredConfusion||twoToad||linkedStop)&&d.reftar===1?['Reflect on this status spell']:[]),
    ...(linkedStop?['Stop reapplication','Charge target moves outside the original cast range']:[]),
    ...(actionCountSleep?['Exact Sleep chance by caster action count','Reflect on this status spell']:[]),
    ...(twoToad?['Charged target eligibility after KO and revival','Toad applied to a target already in Toad']:[])];
  return {kind:'status',targetSide:centeredConfusion?'self':d.target===11?'enemy':'any',allowSelf:!centeredConfusion&&d.selfsel===1,allowAffectSelf:!centeredConfusion&&d.selfsel===1,
    ...(centeredConfusion?{affectedSide:'any',casterAttackArea:true}:{}),
    ...(twoToad?{followLockedUnits:true}:{}),
    ...(actionCountSleep?{tileAim:true,affectedSide:'any',allowAffectSelf:false}:{}),
    ...(originPoison?{affectedSide:'any',allowSelf:false,allowAffectSelf:false,landingSupport:{landOnly:true,height:d.range_h,effectBeforeLanding:true,allowsImmobilized:true}}:{}),...(heightDisable?{tileAim:true,heightStatusCurve:heightDisable}:{}),
    ...(line?{unsupported:null,directionalLine:true,throughTarget:true,requiresLineCheck:false}:{}),
    manualStatus:ailments[0],manualAilments:ailments,effectsFullyModeled:!partial.length,...(partial.length?{unmodeledEffects:partial}:{}),
    effectsPlan:[...ailments.map(ailment=>({op:'apply-ailment',recipient:'affected',timing:'on-resolve',ailment,linked:linked.plan.filter(step=>step.gate===ailment.key)})),
      ...(countdown?[{op:'apply-timed',recipient:'caster',timing:'on-resolve',effect:countdown,sourceId:selfId,sourceType:28,sourceCalc:1,sourceValue:1}]:[])]};
}
function mapGrantedOnHitSeal(row,b){
  const [lane,sealTurns]=mapGrantedSealIndex[row.linkedId]??[];
  if(row.type!==509||row.calc!==30||row.value!==1||b.timing!==2||b.chktiming!==2||b.rate!==200||
    row.conditions.length||row.tags.length||!row.turns||!lane||!sealTurns)return null;
  return {op:'grant-on-hit-seal',lane,turns:row.turns,sealTurns};
}
function mapGrantedRemovalStep(row,b){
  if(row.type!==509||row.calc!==30||row.value!==1||b.timing!==2||b.chktiming!==2||b.rate!==200||
    row.conditions.length||row.tags.length||!row.turns)return null;
  const [timing,lanes]=mapGrantedRemovalIndex[row.linkedId]??[];
  return lanes?.length?{op:'grant-attack-removals',removalTiming:timing,lanes,turns:row.turns}:null;
}
function mapGrantedDebuffStep(row,b){
  const child=mapGrantedDebuffIndex[row.linkedId];
  if(row.type!==509||row.calc!==30||row.value!==1||b.timing!==2||b.chktiming!==2||b.rate!==200||
    b.chktgt||b.continues?.length||row.conditions.length||row.tags.length||!row.turns||!child?.length)return null;
  return {op:'grant-attack-debuff',linkedId:row.linkedId,turns:row.turns,rows:child};
}
function mapCriticalResourceStep(row,b){
  const child=mapCriticalResourceIndex[row.linkedId];
  if(row.type!==509||row.calc!==30||row.value!==1||b.timing!==2||b.chktiming!==2||b.rate!==200||
    b.chktgt||b.continues?.length||row.conditions.length||row.tags.length||![3,4].includes(row.turns)||!child)return null;
  const [pool,amount]=child;
  return {op:'grant-attack-critical-resource',linkedId:row.linkedId,turns:row.turns,pool,amount};
}
function mapGrantedAttackStep(row,b){
  if(!b||b.chktgt||b.continues?.length)return null;
  return mapGrantedOnHitSeal(row,b)??mapGrantedRemovalStep(row,b)??mapGrantedDebuffStep(row,b)??mapCriticalResourceStep(row,b);
}
const mapDebuffCleanseTypes=new Set([536,537,565,566]);
function mapDebuffCleanseField(row,b,fields){
  if(!b||![1,2].includes(b.timing)||![1,2].includes(b.chktiming)||b.chktgt||b.turn||
    b.continues?.length||![null,undefined,100].includes(b.rate)||row.conditions.length||row.tags.length||row.linkedId)return false;
  return row.type===142&&row.calc===33||
    mapDebuffCleanseTypes.has(row.type)&&row.calc===31&&fields.some(other=>other.type===142&&other.calc===33);
}
function mapDamageCasterCleanses(record,effects){
  const description=record.description??'';
  if(record.conditions||record.liveBalance?.confirmedEffects?.length||
    !/\bremoves? all debuffs(?: from self)?(?=\s*(?:[&,.]|$))/i.test(description)||
    /\b(?:chance (?:of|to)|when|while|if|upon)[^.&]{0,50}\bremov\w* all debuffs\b/i.test(description))return [];
  return [...new Set(record.effectIds?.self??[])].flatMap(sourceId=>{
    const buff=effects[sourceId], b=buff?.data, fields=sourceEffectFields(buff);
    if(!b||buff.conditions||!fields.some(row=>row.type===142&&mapDebuffCleanseField(row,b,fields)))return [];
    return [{op:'clear-buff-layer',layer:'debuffs',recipient:'caster',
      timing:b.timing===1?'before-resolution':'on-resolve',sourceId,
      fields:fields.filter(row=>mapDebuffCleanseField(row,b,fields)).map(row=>[row.type,row.calc])}];
  });
}
// The wrapper controls duration and phase; its linked row holds the
// numerical effect. Do not turn a conditional or nested child into a flat buff.
const supportedTimedSupportLanes=new Set(['range','crit-dmg','crit-dmg-res','crt','crta','brv','fai']);
const supportedMapBoostLanes=new Set(['atk','mag','spd','dex','luk','hit','avd','def','mnd','uar','aar',
  'pdr','mdr','physical-dr','magic-dr','physical-boost','magic-boost','physical-wide','magical-wide',
  'type-chain-res','element-chain-res',
  ...Object.values(permanentResistanceFields),...Object.values(permanentAttackModifiers).map(row=>row[0]),
  ...Object.values(permanentCombat).map(row=>row[0]).filter(key=>key.endsWith('-pen'))]);
function mapBoostStep(row,b,effects,recipient){
  if(row.type!==559||row.calc!==30||!row.linkedId||!row.turns||row.turns>6||
    row.conditions.length||row.tags.length||b.rate!==200||![1,2].includes(b.timing)||
    ![1,2].includes(b.chktiming)||b.chktgt||b.continues?.length)return null;
  const linked=effects[row.linkedId]??(typeof mapBoostIndex==='undefined'?null:{data:mapBoostIndex[row.linkedId]});
  const data=linked?.data, rows=sourceEffectFields(linked);
  if(!data||linked.conditions||data.turn!==row.turns||![1,2].includes(data.timing)||data.chktgt||
    ![1,2].includes(data.chktiming)||data.continues?.length||![undefined,null,100,200].includes(data.rate)||rows.length!==1)return null;
  const field=rows[0];
  if(!Number.isInteger(field.value)||field.value<=0||field.value>100)return null;
  // The child timing is local to the wrapper; keep the actual phase on the step.
  let effect=mapSimpleTimedBuffRow(field,{...data,timing:2});
  if([532,533].includes(field.type)&&field.calc===30&&!field.linkedId&&!field.conditions.length&&!field.tags.length)
    effect={status:'stat',key:field.type===532?'physical-wide':'magical-wide',amount:field.value,turns:field.turns,
      percent:false,probability:100,name:(field.type===532?'Physical':'Magic')+' Wider-Area Damage Reduction'};
  if(effect?.status!=='stat'||!supportedMapBoostLanes.has(effect.key))return null;
  return {op:'apply-timed',effect:{...effect,layer:'boost',boostSource:row.linkedId},
    recipient,timing:b.timing===1?'before-resolution':'on-resolve',linkedId:row.linkedId};
}
function mapDamageCasterBoosts(record,effects){
  if(record.conditions||record.liveBalance?.confirmedEffects?.length||!/\bBoost\b/i.test(record.description??''))return [];
  return [...new Set(record.effectIds?.self??[])].flatMap(sourceId=>{
    const buff=effects[sourceId], b=buff?.data;
    if(!b||buff.conditions)return [];
    return sourceEffectFields(buff).flatMap(row=>{
      const step=mapBoostStep(row,b,effects,'caster');
      return step?[{...step,sourceId}]:[];
    });
  });
}
function mapDirectRemovalLayer(row,b,fields=[]){
  if(mapDebuffCleanseField(row,b,fields))return "debuffs";
  const typed=mapTypedRemovalLane(row,b);
  if(typed)return typed;
  if(b.turn||b.chktiming!==1||b.rate===200)return null;
  if(row.type===142&&row.calc===32)return 'dispel';
  if(row.calc!==31)return null;
  return ({95:'haste',104:'reraise',105:'protect',106:'shell',113:'courage',517:'physical-boost',518:'magic-boost'})[row.type]??null;
}
// Known formula-51 ramp, restricted to the exact HP recovery child
// identified by SkillExc. It never scales the sibling AP grant.
function mapDistanceHealingCurve(record,d,heal){
  if(heal?.kind!=='mag'||d.strength?.length!==1)return null;
  const [r]=d.strength,index=typeof mapHealDistanceIndex==='undefined'?{}:mapHealDistanceIndex;
  if(r.type!==76||r.formula!==51||r.dst!==7||r.calc!==0||index[r.exc]!==heal.sourceId||
    !Number.isSafeInteger(r.val1)||!Number.isSafeInteger(r.val2)||r.val1<0||r.val2<=r.val1||
    !Number.isSafeInteger(r.rate1)||r.rate1<=0||
    !/\b(?:healing|recovers?|recovery)\b[^.]*\b(?:beyond distance|based on distance|f[au]rther away)\b/i.test(record.description??''))return null;
  return {start:r.val1,end:r.val2,perPanel:r.rate1};
}
// Type 72 has separate destinations. This is exactly the confirmed HP
// recovery lane; the same numeric field on resist buffs is not healing.
function mapHeightHealingCurve(record,d,heal){
  if(heal?.kind!=='mag'||d.eff_type!==10||d.target!==10||d.strength?.length!==1)return null;
  const [r]=d.strength, prose=record.description??'';
  if(r.type!==72||r.dst!==7||r.calc!==0||r.exc)return null;
  const modulus=prose.match(/increases effect on targets whose Height is a multiple of (2|3)\./i);
  if(r.formula===22&&modulus&&Number(modulus[1])===r.val1&&r.rate1===90&&r.rate2===0)
    return {mode:'multiple',by:r.val1,bonus:r.rate1};
  if(r.formula===1&&r.val1===15&&r.rate1===-120&&/^Recovers ally[’']s HP \(S\) & increases effect based on target[’']s Height\.$/i.test(prose))
    return {mode:'linear',perHeight:r.val1};
  return null;
}
// Type 515 wraps several unrelated triggered families. Only compile named
// self-targeted children whose effects and post-Reraise timing are explicit.
function mapAfterReraisePayload(row,b,skills,effects,description){
  if(row.type!==515||row.calc!==30||row.value!==1||row.turns||row.conditions.length||row.tags.length||
    b.rate!==200||b.timing!==2||b.chktiming||b.chktgt||b.turn)return null;
  const child=skills[row.linkedId], d=child?.data, prose=description??'';
  const direct=child?.name==='CT Up after Reraise'&&
    /(?:\braises? (?:own )?CT\b[^&.]*\bafter reviving (?:with|via|by|from) Reraise\b|\bafter reviving (?:with|via|by|from) Reraise\b[^&.]*\braises? (?:own )?CT\b)/i.test(prose)?'ct':
    child?.name==='AP Recovery after Reraise'&&/\brecovers? (?:own )?AP\b[^&.]*\bafter reviving (?:with|via|by|from) Reraise\b/i.test(prose)?'ap':null;
  const patterns={
    'Protect after Reraise':[/\bProtect\b/i,[[105,30,1]]],
    'Shell after Reraise':[/\bShell\b/i,[[106,30,1]]],
    'Haste after Reraise':[/\bHaste\b/i,[[95,30,1]]],
    'MAG Significantly Up after Reraise':[/\bMAG\b/i,[[23,2,2]]],
    'AGI/Accuracy Rate Up after Reraise':[/\bAGI\/Accuracy Rate\b/i,[[26,2,1],[155,1,2]]],
    'Guaranteed Hit Nullify after Reraise':[/\bnullifies Guaranteed Hit\b/i,[[522,30,1]]],
  };
  const timed=!direct&&Object.hasOwn(patterns,child?.name)?patterns[child.name]:null;
  // Match the named effect in the same sentence/clause as Reraise timing,
  // rather than accepting a matching word elsewhere in the parent kit.
  const confirms=timed&&prose.split(/[.!;]|&(?=\s*(?:bestows|raises|lowers|recovers)\b)/i).some(clause=>
    /\bafter reviving (?:with|via|by|from) Reraise\b/i.test(clause)&&timed[0].test(clause)&&/\bfor [1-6] turns?\b/i.test(clause));
  if(!direct&&!confirms||!d||d.timing!==0||d.target!==0||d.selfsel!==1||d.type!==1||d.eff_type!==4||
    d.range_l||d.eff_l||d.cost_mp||d.ct_type||d.strength?.length||child.conditions||child.effectIds?.self?.length||
    child.effectIds?.target?.length!==(direct?1:timed[1].length))return null;
  const result=[];
  for(const id of child.effectIds.target){
    const buff=effects[id], data=buff?.data, fields=sourceEffectFields(buff);
    if(!data||fields.length!==1||buff.conditions||data.timing!==2||data.chktgt||
      data.rate!=null&&data.rate!==100&&!(timed&&data.rate===200)||data.continues?.length)return null;
    const el=fields[0];
    if(el.conditions.length||el.tags.length||el.linkedId)return null;
    if(direct){
      if(data.chktiming!==1||data.turn||el.type!==(direct==='ct'?4:3)||el.calc!==10||el.turns||
        !Number.isInteger(el.value)||el.value<1||el.value>(direct==='ct'?1000:100))return null;
      return {kind:direct,amount:direct==='ct'?el.value/10:el.value};
    }
    if(!timed[1].some(([type,calc,check])=>el.type===type&&el.calc===calc&&data.chktiming===check)||
      !Number.isInteger(el.turns)||el.turns<1||el.turns>6)return null;
    const effect=mapSimpleTimedBuffRow(el,data);
    if(!effect||effect.status==='stat'&&!['mag','spd','hit'].includes(effect.key))return null;
    result.push({kind:'timed:'+(effect.key??effect.status),effect});
  }
  if(!result.length||new Set(result.map(x=>x.kind)).size!==result.length)return null;
  return {kind:'timed',entries:result};
}
function mapRevivalPayloadFields(entries){
  const rows=entries.flatMap(entry=>entry.kind==='timed'?entry.entries:[entry]);
  if(!rows.length||new Set(rows.map(entry=>entry.kind)).size!==rows.length)return null;
  const timed=rows.filter(x=>x.effect).map(x=>x.effect);
  return {...Object.fromEntries(rows.filter(x=>!x.effect).map(({kind,amount})=>[kind==='ct'?'afterReraiseCt':'afterReraiseAp',amount])),
    ...(timed.length?{afterReraiseTimed:timed}:{})};
}
const mapHateGaps=['Hate decay for area, reaction and additional damage','Full Auto Hate priority across move and target choices'];
function mapSignedHateRow(row,b,description){
  if(row.type!==180||row.calc!==1||!Number.isSafeInteger(row.value)||!row.value||Math.abs(row.value)>100||
    b.timing!==2||b.chktiming||b.chktgt||b.turn||b.continues?.length||![null,undefined,100,200].includes(b.rate)||
    row.turns||row.conditions.length||row.tags.length||row.linkedId)return null;
  const indicated=row.value<0?/lower[s]? (?:own )?Hate|decreas\w* [^.]*chance of being targeted/i:
    /rais\w* (?:own )?Hate|increas\w* [^.]*being targeted/i;
  return indicated.test(description??'')?{op:'adjust-hate',amount:row.value,sourceType:row.type,sourceCalc:row.calc,sourceValue:row.value}:null;
}
// Gate the packets, not the command: the cast pays even when the initial
// HP is above half. Both archives attach condition 205 to every payload.
function mapThresholdCompoundRecovery(record,d,effects,meta){
  if(meta.unsupported||meta.cast!=='instant'||meta.ap!==0||meta.tp!==24||d.eff_type!==10||
    d.type!==1||d.timing!==0||d.target!==0||d.selfsel!==1||d.eff_l||d.range_l||d.barrier||
    d.hp_cost||d.move||d.kback||d.invtag?.length||d.strength?.length||
    record.conditions||record.liveBalance?.confirmedEffects?.length||record.effectIds?.self?.length)return null;
  const text=record.description??'';
  const rest=/^When own HP is 50% or below, removes all Debuffs, then recovers a set percentage of HP \(L\) & raises CT \(M\)[.]$/i.test(text);
  const mantle=/^When own HP is at 50% or below: recovers a set percentage of own HP \(L\) & increases chance of being targeted & significantly raises DEF\/Critical Evasion Rate for 3 turns & raises Area Attack Res for 3 turns[.]$/i.test(text);
  if(!rest&&!mantle)return null;
  const steps=[],seen=new Set(),expected=rest?new Map([[1,50],[4,300],[142,null],[536,null],[537,null],[565,null],[566,null]]) :
    new Map([[1,50],[180,12],[22,40],[159,50],[311,25]]);
  for(const sourceId of new Set(record.effectIds?.target??[])){
    const buff=effects[sourceId],b=buff?.data,fields=sourceEffectFields(buff);
    if(!b||b.chktgt||b.continues?.length||buff.conditions||!fields.length||b.rate!=null&&b.rate!==100)return null;
    for(const f of fields){
      const {type,calc,value,turns}=f;
      if(f.conditions.length!==1||f.conditions[0]!==205||f.linkedId||f.tags.length||
        !expected.has(type)||expected.get(type)!==(value??null)||seen.has(type))return null;
      seen.add(type);
      const packet={sourceId,recipient:'affected',timing:b.timing===1?'before-resolution':'on-resolve',
        maxInitialHpPercent:50,sourceType:type,sourceCalc:calc,sourceValue:value};
      if(type===1&&calc===11&&b.timing===2&&b.chktiming===1&&!turns){steps.push({...packet,op:'restore-hp',unit:'maxhp',amount:value});continue;}
      if(type===4&&calc===10&&b.timing===1&&b.chktiming===1&&!turns){steps.push({...packet,op:'raise-ct',amount:value/10});continue;}
      if(type===180&&b.timing===1){
        const step=mapSignedHateRow({...f,conditions:[]},{...b,timing:2},text);if(!step)return null;
        steps.push({...packet,...step});continue;
      }
      if(rest&&(type===142||mapDebuffCleanseTypes.has(type))&&mapDebuffCleanseField({...f,conditions:[]},b,fields)){
        if(type===142)steps.push({...packet,op:'clear-buff-layer',layer:'debuffs'});
        continue;
      }
      if(mantle&&b.timing===1&&b.chktiming===1&&turns===3){
        const effect=mapSimpleTimedBuffRow({...f,conditions:[]},{...b,timing:2});
        if(effect&&['def','crta','aar'].includes(effect.key)){steps.push({...packet,op:'apply-timed',effect});continue;}
      }
      return null;
    }
  }
  if(seen.size!==expected.size||steps.length!==(rest?3:5))return null;
  steps.sort((a,b)=>Number(a.timing==='on-resolve')-Number(b.timing==='on-resolve'));
  return {kind:'heal',targetSide:'self',allowSelf:true,healMaxHpPercent:50,effects:[],
    effectsPlan:steps,effectsFullyModeled:true,healPacketMaxInitialHpPercent:50};
}
// Normalize exact archive recovery packets and reuse the standard execution
// plan for payment, MAG/Faith healing, cleanse, resource restoration and CT.
function mapCompoundRecovery(record,d,effects,meta){
  if(meta.unsupported||d.eff_type!==10||d.timing!==0||d.type!==1||d.move||
    d.kback||d.strength?.length||d.invtag?.length||record.conditions||record.liveBalance?.confirmedEffects?.length)return null;
  const text=record.description??'';
  const cast=meta.cast;
  const chant=cast==='instant'&&d.target===10&&d.selfsel==null&&d.hp_cost===10&&d.hp_cost_rate===100&&
    d.range_l===1&&d.range_h===2&&!d.eff_l&&d.atk_base===3&&/^Consumes own HP to restore ally's HP \(M\)[.]$/i.test(text);
  const aura=cast==='pending'&&d.target===10&&d.selfsel===1&&d.ct_lock===2&&!d.range_l&&d.eff_s===0&&d.eff_l===1&&d.eff_h===1&&
    /^Recovers HP \(S\) of allies within area around self[.]$/i.test(text);
  const pact=cast==='pending'&&d.target===10&&d.selfsel==null&&d.ct_lock===2&&d.range_s===1&&d.range_l===4&&d.range_h===2&&!d.eff_l&&
    /^Recovers own and ally's HP \(M\) & recovers AP[.]$/i.test(text);
  const miracle=cast==='instant'&&d.target===2&&d.selfsel===1&&!d.range_l&&d.eff_s===1&&d.eff_l===2&&d.eff_h===1&&meta.ap===58&&
    /^Recovers HP \(L\) of allies within area around self & recovers AP of allies excluding self[.]$/i.test(text);
  const potage=cast==='instant'&&d.target===2&&d.selfsel!==1&&d.range_s===1&&d.range_l===5&&d.range_h===2&&!d.eff_l&&
    /^Recovers a set percentage of HP \(M\) and AP of an ally other than self & bestows Quicken[.]$/i.test(text);
  const soul=cast==='instant'&&d.target===0&&d.selfsel===1&&!d.range_l&&!d.eff_l&&
    /^Recovers a set percentage of own HP \(L\) & removes Poison\/Frostbite\/Blind\/Slow & raises CT \(M\) if HP was 30% or below before recovery[.]$/i.test(text);
  const prayer=cast==='pending'&&d.target===10&&d.selfsel===1&&d.ct_lock===1&&d.range_s===1&&d.range_l===3&&d.range_h===2&&d.eff_s===0&&d.eff_l===1&&d.eff_h===1&&
    /^Raises own MAG for 3 turns, then recovers HP \(M\) of allies within range[.]$/i.test(text);
  const summerWard=cast==='instant'&&d.target===10&&d.selfsel===1&&d.range_s===1&&d.range_l===4&&d.range_h===2&&
    d.eff_s===1&&d.eff_l===2&&d.eff_h===1&&d.barrier?.type===3&&d.barrier.tar===3&&d.barrier.val===2&&d.barrier.ecut===50&&
    /^Recovers HP \(M\) of allies within range & bestows a barrier that reduces Magic Dmg \(2 times\)[.]$/i.test(text);
  const chaos=cast==='instant'&&d.target===0&&d.selfsel===1&&!d.range_l&&!d.eff_l&&
    /^Decreases own chance of being targeted & recovers HP \(M\) & raises CT \(M\) if HP is below 30% prior to HP recovery[.]$/i.test(text);
  if(![chant,aura,pact,miracle,potage,soul,prayer,summerWard,chaos].some(Boolean)||d.barrier&&!summerWard)return null;
  const steps=[],gaps=[];
  for(const side of ['target','self'])for(const sourceId of new Set(record.effectIds?.[side]??[])){
    const buff=effects[sourceId],data=buff?.data,fields=sourceEffectFields(buff),recipient=side==='self'?'caster':'affected';
    if(!data||!fields.length||data.chktgt||data.continues?.length||buff.conditions)return null;
    for(const field of fields){
      const {type,calc,value,turns}=field;
      const packet={sourceId,recipient,timing:data.timing===1?'before-resolution':'on-resolve',sourceType:type,sourceCalc:calc,sourceValue:value};
      if(field.linkedId||field.tags.length)return null;
      if(chaos&&type===180){
        const hate=mapSignedHateRow(field,data,text);
        if(!hate||hate.amount!==-3)return null;
        steps.push({...packet,...hate});continue;
      }
      if((soul||chaos)&&data.timing===2&&data.chktiming===1&&!data.turn&&type===4&&calc===10&&value===300&&
        field.conditions.length===1&&field.conditions[0]===203){
        steps.push({...packet,op:'raise-ct',amount:30,maxInitialHpPercent:30});continue;
      }
      if(field.conditions.length)return null;
      if(prayer&&side==='self'&&data.timing===1&&data.chktiming===2&&type===23&&calc===2&&value===40&&turns===3){
        steps.push({...packet,op:'apply-timed',effect:{status:'stat',key:'mag',name:'MAG',amount:40,percent:true,turns:3,probability:100}});continue;
      }
      if(data.timing!==2)return null;
      if(potage&&type===112&&calc===30&&value==null&&data.chktiming===2&&data.rate===200&&turns===1){
        steps.push({...packet,op:'quicken'});continue;
      }
      if(data.chktiming!==1||data.rate!=null&&data.rate!==100||data.turn&&!(aura&&data.turn===1))return null;
      if(soul&&[84,502,85,96].includes(type)&&calc===31){
        steps.push({...packet,op:'clear-status',states:[mapCleansableStates[type]]});continue;
      }
      if(type===1&&[11,12].includes(calc)&&Number.isInteger(value)&&value>0&&(calc===12||value<=100)){
        if(miracle&&side==='self')continue; // already covered by the caster-centered HP area
        steps.push({...packet,op:'restore-hp',unit:calc===12?'mag':'maxhp',amount:value});continue;
      }
      if([pact,miracle,potage].some(Boolean)&&type===3&&calc===10&&Number.isInteger(value)&&value>0&&value<=100){
        steps.push({...packet,op:'restore-resource',pool:'ap',amount:value,percent:false,...(miracle?{excludeCaster:true}:{})});continue;
      }
      return null;
    }
  }
  const heals=steps.filter(s=>s.op==='restore-hp');
  if(heals.length!==(pact?2:1)||steps.length!==(soul?6:pact?4:potage||chaos?3:prayer||miracle?2:1))return null;
  if(summerWard){
    const barrier=mapSupportBarrier(d,text.replace('bestows a barrier','bestows on those allies a barrier'));
    if(!barrier||heals[0].unit!=='mag'||heals[0].amount!==210)return null;
    steps.push(barrier);
    gaps.push('Replacement when the new magical barrier is equally strong or stronger');
  }
  if(chant)gaps.push('Fractional HP-cost rounding');
  if(pact)gaps.push('Caster’s independent recovery if the locked ally is KO’d before release');
  if(prayer)gaps.push('Charged target moves beyond the initial range and optional archive stat weights');
  steps.sort((a,b)=>Number(a.timing==='on-resolve')-Number(b.timing==='on-resolve'));
  return {kind:'heal',targetSide:soul||miracle||aura||chaos?'self':'ally',allowSelf:soul||aura||miracle||prayer||summerWard||chaos,
    allowAffectSelf:miracle||aura||prayer||summerWard||chaos,...(miracle||aura?{casterAttackArea:true,affectedSide:'ally'}:{}),
    ...(potage?{quicken:true}:{}),...(pact?{followLockedUnits:true}:{}),
    ...(chant?{rejectLethalHpCost:true}:{}),
    ...(heals[0].unit==='mag'?{healMagModifier:heals[0].amount}:{healMaxHpPercent:heals[0].amount}),
    effectsPlan:steps,effects:[],effectsFullyModeled:!gaps.length,...(gaps.length?{unmodeledEffects:gaps}:{})};
}
function mapDirectEffectPlan(record,d,effects,meta,skills={},links,{allowPartial=false}={}) {
  const barrier=d.barrier,description=record.description;
  const metaCastPending=meta.cast==='pending';
  const independent=mapIndependentSelection(d,{...meta,kind:'heal',targetSide:'ally'},description);
  // Require the written recipient to agree with the archive flag. A self
  // barrier on a party buff is not copied to all affected allies.
  const statusLinked=mapStatusLinkedPlan(d,effects,record);
  const heal=workshopHealingAction(record,d,effects), distanceCurve=mapDistanceHealingCurve(record,d,heal), heightCurve=mapHeightHealingCurve(record,d,heal);
  const explicitOther=d.target===2&&/\b(?:excluding|other than) self\b/i.test(description??'');
  // Live-confirmed recipient for this archived barrier whose prose omits it.
  const landingBarrier=meta.landingSupport&&record.id==='SK_FF15_NCTT_M_3'&&
    barrier?.type===3&&barrier.tar===1&&barrier.val===4&&barrier.scut===50&&barrier.ecut===50
    ?{op:'grant-barrier',timing:'on-resolve',scope:'all',reduction:barrier.ecut,hits:barrier.val}:null;
  const directCtHalve=d.eff_type===5&&d.target===12&&!d.eff_l&&meta.cast==='instant'&&
    /^Halves target.s CT & raises own AGI for 3 turns\.$/i.test(description??'');
  const fixedBarrier=landingBarrier?{...landingBarrier,recipient:'caster'}:mapSupportBarrier(d,description);
  const spikes=mapSupportSpikes(d,description),fixedDefense=fixedBarrier??spikes;
  const areaErase=d.eff_type===13&&d.target===12&&d.selfsel===1&&d.ct_lock===1&&meta.cast==='pending'&&
    d.range_s===1&&d.range_l===4&&d.range_h===2&&d.eff_s===0&&d.eff_l===1&&d.eff_h===1&&
    record.effectIds?.target?.length===1&&record.effectIds?.self?.length===1&&
    /^Removes all Debuffs from targets within range & raises own CT \(M\)\.$/i.test(description??'');
  if(meta.unsupported||!['instant','pending'].includes(meta.cast)||![1,7,8].includes(d.type)||
    d.timing!==0||(!fixedDefense&&(![4,10,11,13].includes(d.eff_type)&&!directCtHalve||barrier))||![0,2,10,12].includes(d.target)||d.eff_dst||
    (!distanceCurve&&!heightCurve&&(d.strength??[]).some(row=>!statusLinked.consumed.has(row)))||d.invtag?.length||record.conditions||
    record.liveBalance?.confirmedEffects?.length||d.selectable_target_num>1&&!independent||d.target===2&&d.selfsel===1&&!explicitOther)return null;
  const structuredSelf=d.target===0&&d.selfsel===1&&d.eff_type===4&&!d.eff_l&&!d.range_l;
  if(heal?.unsupported&&!structuredSelf)return null;
  const target={0:'self',2:'ally',10:'ally',12:'any'}[d.target];
  const allowSelf=target==='self'||d.target!==2&&d.selfsel!==2&&d.selfsel===1;
  // Partial execution is a last resort for reversible, ordinary unit buffs.
  // Never reserve a heal, movement, reaction, targeted debuff or unknown cost
  // by relying on a subset of its mechanics.
  const bladeReraise=structuredSelf&&statusLinked.plan.some(step=>step.gate==='reraise'&&step.effect.key==='def-pen'&&
    ['BUFF_LW_SWD_M_2_2','BUFF_LW_SWD_C_01B_1'].includes(step.sourceId));
  const linkedDefRes=structuredSelf&&statusLinked.plan.some(step=>step.effect.key==='def-debuff-res'&&step.gate==='protect'&&
    step.sourceId==='BUFF_LW_MHA_S_2_S');
  const linkedCouragePhysical=structuredSelf&&statusLinked.plan.some(step=>step.gate==='courage'&&
    step.effect.key==='physical-boost'&&step.verifyPriorSurvival);
  const hateRows=new Map();
  for(const id of new Set([...(record.effectIds?.target??[]),...(record.effectIds?.self??[])])){
    const buff=effects[id];
    if(buff?.data&&!buff.conditions){
      const rows=sourceEffectFields(buff).filter(row=>row.type===180);
      const step=rows.length===1?mapSignedHateRow(rows[0],buff.data,description):null;
      if(step)hateRows.set(id,step);
    }
  }
  const knownHateStacking=hateRows.size===1&&[2,3].includes(d.dupli)&&!/stacks? up to|stackable/i.test(description??'');
  const allyHateBarrier=knownHateStacking&&d.target===2&&!d.eff_l&&d.range_l>0&&
    fixedBarrier?.recipient==='affected'&&/\bbarrier on an? ally excluding self\b/i.test(description??'');
  const partialSupportKind=meta.kind==='buff'||fixedDefense&&(d.target===0||allyHateBarrier)&&d.eff_type===1&&meta.kind==null;


  if(allowPartial&&(![0,2,10].includes(d.target)||!fixedDefense&&d.eff_type!==4||!partialSupportKind||meta.cast!=='instant'||
    meta.ap!==0||!(meta.tp>0)||d.hp_cost||d.move||d.kback||barrier&&!fixedDefense||heal||d.dupli>1&&!knownHateStacking||
    d.strength?.length&&(!bladeReraise&&!linkedDefRes&&!linkedCouragePhysical&&!statusLinked.plan.some(step=>step.effect?.key==='ap-cost-reduction')||
      d.strength.some(row=>!statusLinked.consumed.has(row)))||d.selectable_target_num>1))return null;
  const effectsPlan=[], gaps=new Set(statusLinked.missing), afterRevival=[];
  const omit=(fields,label)=>{
    if(!allowPartial)return false;
    const names=fields.map(mapSupportGapLabel);
    if(names.length)for(const name of names)gaps.add(name+label);
    else gaps.add(label.trim()||'Unrecognized support effect');
    return true;
  };
  for(const side of ['target','self'])for(const id of new Set(record.effectIds?.[side]??[])){
    if(statusLinked.sources.has(id))continue;
    const buff=effects[id], b=buff?.data;
    const fields=sourceEffectFields(buff);
    if(!b||![1,2].includes(b.timing)||b.chktgt||b.continues?.length||
      b.rate!=null&&b.rate!==100&&b.rate!==200||!fields.length){
      if(omit(fields,' with unverified timing or conditions'))continue;
      return null;
    }
    const recipient=side==='self'&&target!=='self'?'caster':'affected';
    for(const row of fields){
      const timing=b.timing===1?'before-resolution':'on-resolve',meta={recipient,timing,sourceId:id};
      if(row.type===180&&hateRows.has(id)&&!(d.dupli>1&&!knownHateStacking)){
        effectsPlan.push({...meta,...hateRows.get(id)});
        for(const gap of mapHateGaps)gaps.add(gap);
        if(metaCastPending)gaps.add('Charge target moves outside the original cast range');
        continue;
      }

      const impactHeal=target!=='any'&&(structuredSelf||recipient==='caster')&&mapImpactDamageHeal(row,b,skills,effects,description);
      if(impactHeal){
        effectsPlan.push({...meta,...impactHeal});
        gaps.add('Damage-threshold healing: indirect damage and provisional Reraise ordering');
        continue;
      }
      const guard=target!=='any'&&mapChargeDispelGuard(row,b,description);
      if(guard){effectsPlan.push({...meta,op:'apply-timed',effect:guard,sourceType:row.type,sourceCalc:row.calc,sourceValue:row.value});continue;}
      const revive=target!=='any'&&mapAfterReraisePayload(row,b,skills,effects,description);
      if(revive){afterRevival.push({...meta,...revive});continue;}
      const healAfterHit=target!=='any'&&mapBoundedAfterHitHeal(row,b,skills,effects,description);
      if(healAfterHit&&!effectsPlan.some(step=>step.effect?.status==='after-hit-heal'&&step.recipient===recipient)){
        effectsPlan.push({...meta,op:'apply-timed',effect:healAfterHit,sourceType:row.type,sourceCalc:row.calc,sourceValue:row.value,linkedId:row.linkedId});
        continue;
      }
      const boost=/\bBoost\b/i.test(description??'')?mapBoostStep(row,b,effects,recipient):null;
      if(boost){effectsPlan.push({...meta,...boost});continue;}
      const aura=structuredSelf?mapAuraStep(row,b,skills,effects):null;
      if(aura){effectsPlan.push({...meta,...aura});continue;}
      if(row.type===363&&row.calc===1&&b.timing===2&&b.chktiming===1&&b.rate!==200&&
        !row.linkedId&&!row.conditions.length&&!row.tags.length&&
        Number.isInteger(row.value)&&row.value>0&&row.value<=100&&Number.isInteger(row.turns)&&row.turns>=1&&row.turns<=6){
        effectsPlan.push({...meta,op:'apply-timed',sourceType:row.type,sourceCalc:row.calc,sourceValue:row.value,
          effect:{status:'stat',key:'debuff-weakening',name:'Debuff Weakening',amount:row.value,percent:false,turns:row.turns,probability:100}});
        gaps.add('Debuff Weakening cap and unverified effect lanes');
        continue;
      }
      const maxHp=mapMatchedMaxHp(row,b,description);
      if(maxHp){
        effectsPlan.push({...meta,op:'apply-timed',effect:maxHp,sourceType:row.type,sourceCalc:row.calc,sourceValue:row.value});
        continue;
      }
      const distanceBoost=structuredSelf?mapDistanceBoostSteps(row,b,links,description):null;
      if(distanceBoost){
        effectsPlan.push(...distanceBoost.map(step=>({...meta,...step})));
        gaps.add('Distance-based Boost for unverified attack geometry or overlapping layers');
        continue;
      }
      // The upgraded Poise adds separately sourced packets. Execute only the
      // verified core if those packets cannot be compiled end to end.
      if(linkedCouragePhysical&&record.id==='SK_FMAM_BRDL_S_2_B'&&row.calc===30&&
        !row.conditions.length&&!row.tags.length&&b.timing===2&&b.chktiming===1&&b.rate===200){
        if(row.type===559&&row.value==null&&row.turns===4&&row.linkedId==='BUFF_FMAM_BRDL_S_2_B_2_AD'){
          if(omit([],'Four-turn distance-based damage reduction, at 3–6 panels'))continue;
          return null;
        }
      }
      if(allowPartial){
        // An independently verified immediate resource restore is safe even
        // when another rider of this action is still partial.
        const restore=mapImmediateSupportResource(row,b);
        if(restore){effectsPlan.push({...restore,...meta});continue;}
        // Each indexed grant already has its own targeting and attack phase.
        // Preserve those rules even when a different rider is not executable.
        const attackGrant=mapGrantedAttackStep(row,b);
        if(attackGrant){effectsPlan.push({...meta,...attackGrant});continue;}
        // The full archive's type 3/calc 20 child is absent from the
        // compact export: Attritional Protection grants a flat 20 AP loss.
        if(id==='BUFF_LW_MHA_S_2_T'&&row.linkedId==='BUFF_LW_MHA_S_2_T_EN'&&row.type===509&&row.calc===30&&row.value===1&&row.turns===3&&
          !row.conditions.length&&!row.tags.length&&b.timing===2&&!b.chktgt&&!b.continues?.length&&
          /Bestows AP reduction to own successful attacks for 3 turns/i.test(description??'')){
          effectsPlan.push({...meta,op:'grant-on-hit-ap-loss',linkedId:row.linkedId,amount:20,turns:3,sourceType:row.type,sourceCalc:row.calc,sourceValue:row.value});
          continue;
        }
        const trigger=row.type===514&&mapPostEventStep(row,b,skills,effects,description);
        if(trigger){
          if(trigger.trigger.mutations?.some(step=>step.kind==='reraise')&&
            !omit([row],' when the provider immediately revives'))return null;
          effectsPlan.push({...meta,...trigger});continue;
        }
        const immune=allyHateBarrier&&/nullifies Charm\/Frostbite/i.test(description??'')&&[90,502].includes(row.type)&&
          mapTimedAilmentImmunity(row,b);
        if(immune){
          effectsPlan.push({...meta,op:'apply-timed',effect:immune,sourceType:row.type,sourceCalc:row.calc,sourceValue:row.value});
          if(row.type===502)gaps.add('Frostbite immunity against unmodeled Frostbite application paths');
          continue;
        }
        const survival=mapOrdinarySurvival(row,b,description,d.count===1);
        if(survival){
          effectsPlan.push({...meta,op:'apply-timed',effect:survival,sourceType:row.type,sourceCalc:row.calc,sourceValue:row.value});
          continue;
        }
        const step=b.timing===2&&row.turns<=6&&
          (row.type===522||row.value>0&&(b.chktiming===1&&b.rate!==200||row.type===81&&b.chktiming===2))?
          mapSimpleTimedBuffRow(mapActivationEffect(record,id,row),b):null;
        // These ordinary defenses already apply in the turn engine. An
        // unrelated unmodeled rider must not suppress the verified grant.
        const ordinaryDefense=b.chktiming===1&&(b.rate==null||b.rate===100)&&(
          [105,106].includes(row.type)&&['protect','shell'].includes(step?.status)||
          [356,357].includes(row.type)&&step?.status==='stat'&&['type-chain-res','element-chain-res'].includes(step.key));
        if(ordinaryDefense||['regen','nullifyGuaranteed'].includes(step?.status)||step?.status==='stat'&&(supportedMapBoostLanes.has(step.key)||supportedTimedSupportLanes.has(step.key))){
          effectsPlan.push({...meta,op:'apply-timed',effect:step,sourceType:row.type,sourceCalc:row.calc,sourceValue:row.value});
          continue;
        }
        omit([row],'');
        continue;
      }
      if(recipient==='caster'||target==='self'||target==='ally'&&row.type===514){
        const trigger=mapPostEventStep(row,b,skills,effects,description);
        if(trigger){
          if(trigger.trigger.mutations?.some(step=>step.kind==='reraise')&&
            !omit([row],' when the provider immediately revives'))return null;
          effectsPlan.push({...meta,...trigger});continue;
        }
      }
      if(structuredSelf&&(row.type===526||row.type===514)){
        const trigger=mapBoundedAfterHitHeal(row,b,skills,effects,description);
        if(!trigger||effectsPlan.some(step=>step.effect?.status==='after-hit-heal'))return null;
        effectsPlan.push({...meta,op:'apply-timed',effect:trigger});continue;
      }
      if(structuredSelf&&[364,365].includes(row.type)){
        const step=mapDistanceStep(row,b,links,description);
        if(!step||effectsPlan.some(prior=>prior.op===step.op&&prior.lane===step.lane))return null;
        effectsPlan.push({...meta,...step});continue;
      }
      const onHitSeal=mapGrantedAttackStep(row,b)??
        ((target==='self'||recipient==='caster')?mapFollowUpStep(row,b,skills,effects,description):null);
      if(onHitSeal){effectsPlan.push({...meta,...onHitSeal});continue;}
      if(row.conditions.length||row.tags.length||row.linkedId)return null;
      const removed=mapDirectRemovalLayer(row,b,fields);
      if(removed){
        if(!effectsPlan.some(step=>step.op==='clear-buff-layer'&&step.layer===removed&&step.recipient===recipient&&step.timing===timing))
          effectsPlan.push({op:'clear-buff-layer',layer:removed,...meta});
        continue;
      }
      const cleared=mapStatusRemovalOperation(row,b);
      if(cleared){
        const last=effectsPlan.at(-1);
        if(last?.op==='clear-status'&&last.recipient===recipient&&last.timing===timing){
          for(const state of cleared)if(!last.states.some(current=>current[0]===state[0]))last.states.push(state);
          if(!last.sourceIds.includes(id))last.sourceIds.push(id);
        }else effectsPlan.push({op:'clear-status',states:[...cleared],sourceIds:[id],...meta});
        continue;
      }
      if(b.timing!==2){
        const before=heal&&!heal.unsupported&&b.chktiming===1&&b.rate!==200&&row.turns&&row.turns<=6&&row.value>0?
          mapSimpleTimedBuffRow(row,b):null;
        if(before?.status!=='stat'||!['spd','type-chain-res','element-chain-res'].includes(before.key))return null;
        effectsPlan.push({...meta,op:'apply-timed',effect:before});
        continue;
      }
      if(row.type===112&&row.calc===30&&b.rate===200&&row.turns===1&&b.chktiming===2&&
        target==='ally'&&/\bBestows Quicken on (?:an? )?ally\b/i.test(description??'')){
        effectsPlan.push({op:'quicken',...meta});continue;
      }
      if(heal&&id===heal.sourceId&&row.type===1&&[11,12].includes(row.calc)){
        effectsPlan.push({op:'restore-hp',unit:heal.kind,amount:heal.value,...(distanceCurve?{distanceCurve}:{}),...(heightCurve?{heightCurve}:{}),...meta});
        continue;
      }
      if(directCtHalve&&recipient==='affected'&&row.type===4&&row.calc===22&&b.chktiming===1&&!b.turn&&row.value===50){
        effectsPlan.push({op:'halve-ct',...meta});continue;
      }
      // Immediate CT Up uses the archive's 0..1000 gauge. Quicken,
      // CT Down, probability gates and turn triggers use different rules.
      if((target!=='any'||areaErase&&recipient==='caster')&&row.type===4&&row.calc===10&&b.chktiming===1&&!b.turn&&b.rate!==200&&
        Number.isInteger(row.value)&&row.value>0&&row.value<=1000){
        effectsPlan.push({op:'raise-ct',amount:row.value/10,...meta});
        continue;
      }
      // Type 181 is a battle-only Bravery change, not a timed stat buff.
      // Only the positive, guaranteed, direct form is verified here.
      if(d.eff_type===4&&target!=='any'&&row.type===181&&row.calc===1&&!b.chktiming&&!b.turn&&
        b.rate!==200&&!row.turns&&Number.isInteger(row.value)&&row.value>0&&row.value<=100){
        effectsPlan.push({op:'raise-bravery',amount:row.value,sourceType:row.type,sourceCalc:row.calc,sourceValue:row.value,...meta});
        continue;
      }
      // calc 10 is a flat amount; calc 11 is a portion of the maximum.
      const pool={2:'tp',3:'ap'}[row.type],percent=row.calc===11;
      if(pool&&!b.turn&&b.rate!==200&&[10,11].includes(row.calc)&&Number.isInteger(row.value)&&row.value>0&&
        (!percent||row.value<=100)){
        effectsPlan.push({op:'restore-resource',pool,amount:row.value,percent,...meta});
        continue;
      }
      // A one-use command can grant the archive's undated, single-use Reraise.
      // Reapplying Reraise from repeatable abilities and duration-based variants
      // are separate rules; do not infer them from this record.
      const bladeOnce=bladeReraise&&id==='BUFF_LW_SWD_M_2_1'&&d.count===2&&row.value===20&&
        /automatically recover from KO status once per battle/i.test(description??'');
      const reraise=row.type===104&&row.calc===11&&b.rate===200&&!b.turn&&(d.count===1||bladeOnce)&&
        Number.isInteger(row.value)&&row.value>0&&row.value<=100;
      const timedReraise=landingBarrier&&recipient==='caster'&&row.type===104&&row.calc===11&&b.turn===3&&row.value===25;
      const courage=row.type===113&&row.calc===30&&b.rate===200&&!b.turn&&!b.chktiming&&row.value==null&&target!=='any';
      const ordinarySurvival=mapOrdinarySurvival(row,b,description,d.count===1);
      const timed=timedReraise?{status:'reraise',rate:row.value,turns:b.turn,probability:100}:courage?{status:'courage',turns:null,probability:100}:reraise?{status:'reraise',rate:row.value,turns:null,probability:100,oncePerBattle:true,...(bladeOnce?{grantKey:id}:{})}:
        ordinarySurvival??mapSimpleTimedBuffRow(mapActivationEffect(record,id,row),b,recipient==='caster'?'caster':undefined);
      if(!timed)return null;
      effectsPlan.push({op:'apply-timed',effect:timed,sourceType:row.type,sourceCalc:row.calc,sourceValue:row.value,...meta});
    }
  }
  for(const recipient of new Set(afterRevival.map(x=>x.recipient))){
    const grant=effectsPlan.filter(step=>step.recipient===recipient&&step.effect?.status==='reraise');
    const payload=mapRevivalPayloadFields(afterRevival.filter(x=>x.recipient===recipient));
    if(grant.length!==1||!payload){
      if(!omit([],'After-Reraise effect has an unmatched grant'))return null;
      continue;
    }
    grant[0].effect={...grant[0].effect,...payload,
      ...(/once per battle/i.test(description??'')?{oncePerBattle:true}:{})};
  }
  for(const linked of statusLinked.plan){
    if(linked.recipient==='caster'&&!effectsPlan.some(step=>step.effect?.status===linked.gate&&
      (step.recipient==='caster'||target==='self'))){
      if(!allowPartial)return null;
      gaps.add(linked.effect.name??'Linked status effect');
      continue;
    }
    effectsPlan.push(linked);
    if(linked.effect.key==='reaction-block')gaps.add('Reaction Block during counter resolution');
    if(linked.effect.key==='def-debuff-res')gaps.add('Protect-linked DEF Debuff Res in the stat-down roll');
    if(bladeReraise&&linked.effect.key==='def-pen')gaps.add('Applying the Reraise-linked effects over an existing Reraise grant');
    if(linked.verifyPriorSurvival){
      if(!effectsPlan.some(step=>step.recipient===linked.recipient&&step.effect?.status===linked.gate))return null;
      gaps.add('Whether this linked stat bonus attaches to a pre-existing or replacement Courage grant');
    }
    if(linked.effect.status==='linked-ailment-immunity'){
      gaps.add('Ailment timing on the hit that consumes Courage');
      gaps.add('Casting while a different Courage grant is active');
    }
  }
  if(fixedBarrier){
    effectsPlan.push(fixedBarrier);
    if(metaCastPending&&mapHasDirectFrostbiteWard(record,effects))gaps.add('Charge target moves outside the original cast range');
  }
  if(spikes){
    effectsPlan.push(spikes);
    gaps.add('Spike return that would KO the attacker or faces competing protection');
    gaps.add('Spike stacking, destruction and area/reaction/follow-up interactions');
  }

  if(bladeReraise&&!effectsPlan.some(step=>step.effect?.status==='reraise'&&step.effect.grantKey==='BUFF_LW_SWD_M_2_1')||
     linkedDefRes&&!effectsPlan.some(step=>step.effect?.status==='protect'&&step.sourceId==='BUFF_LW_MHA_S_2'))return null;
  if(directCtHalve&&(effectsPlan.length!==2||!effectsPlan.some(step=>step.op==='halve-ct')||!effectsPlan.some(step=>step.recipient==='caster'&&step.effect?.key==='spd')))return null;
  if(effectsPlan.some(step=>step.op==='adjust-hate')&&!effectsPlan.some(step=>step.op!=='adjust-hate'))return null;
  if(!effectsPlan.length||heal&&!effectsPlan.some(step=>step.op==='restore-hp')||
    areaErase&&(effectsPlan.length!==2||!effectsPlan.some(step=>step.op==='clear-buff-layer'&&step.layer==='debuffs'&&step.recipient==='affected')||
      !effectsPlan.some(step=>step.op==='raise-ct'&&step.recipient==='caster'&&step.amount===40)))return null;
  effectsPlan.sort((a,b)=>Number(a.timing==='on-resolve')-Number(b.timing==='on-resolve'));
  const quicken=effectsPlan.some(step=>step.op==='quicken');
  // Area buffs with an explicit caster packet and an excluding-self ally
  // packet anchor on the caster, but never apply the ally packet to them.
  const splitCasterArea=target==='ally'&&explicitOther&&!d.range_l&&d.eff_l>0&&
    effectsPlan.some(step=>step.op==='adjust-hate'&&step.recipient==='affected')&&effectsPlan.some(step=>step.recipient==='caster');
  const allowCasterOnlyArea=splitCasterArea&&d.target===2&&/^Increases chance of allies within area around self \(excluding self\) being targeted & raises SPR\/Area Attack Res of allies within area around self for 3 turns[.]$/i.test(description??'');
  if(splitCasterArea&&!allowCasterOnlyArea)gaps.add('Caster-only use when no other ally is in range');
  if(allowCasterOnlyArea)for(const step of effectsPlan)if(step.recipient==='affected')step.excludeCaster=true;

  return {kind:heal?'heal':'buff',targetSide:splitCasterArea?'self':target,allowSelf,allowAffectSelf:allowSelf,
    ...(splitCasterArea?{casterAttackArea:true,affectedSide:'ally',allowCasterOnlyArea}:{}),...(quicken?{quicken:true}:{}),
    ...(areaErase?{tileAim:true,followLockedArea:true}:{}),
    casterArea:!splitCasterArea&&target==='ally'&&!(d.range_l>0)&&d.eff_l>0,
    ...(heal?(heal.kind==='mag'?{healMagModifier:heal.value}:{healMaxHpPercent:heal.value}):{}),
    ...(heal?{healSourceId:heal.sourceId}:{}),effectsPlan,
    effects:effectsPlan.flatMap(step=>step.op==='apply-timed'?[heal?{...step.effect,sourceId:step.sourceId}:step.effect]:[]),
    effectsFullyModeled:!gaps.size,...(gaps.size?{unmodeledEffects:[...gaps]}:{})};
}
function mapLandingDebuffRes(record,d,effects,meta){
  if(!meta.landingSupport?.landOnly||d.move?.type!==3||d.target!==0||
    (record.effectIds?.self??[]).length!==1||record.effectIds?.target?.length)return null;
  const sourceId=record.effectIds.self[0], buff=effects[sourceId], b=buff?.data, rows=sourceEffectFields(buff), r=rows[0];
  if(rows.length!==1||!b||b.timing!==2||b.chktiming!==1||b.chktgt||b.continues?.length||
    ![null,undefined,100].includes(b.rate)||r.type!==200||r.calc!==1||r.linkedId||r.conditions.length||r.tags.length||
    !Number.isInteger(r.turns)||r.turns<1||r.turns>6||!Number.isInteger(r.value)||r.value<1||r.value>100)return null;
  const effect={status:'stat',key:'debuff-res',name:'Debuff Resistance',amount:r.value,turns:r.turns,probability:100,percent:false};
  return {kind:'buff',targetSide:'self',allowSelf:true,effects:[effect],effectsFullyModeled:false,
    unmodeledEffects:['Debuff Resistance coverage for other effect paths'],
    effectsPlan:[{op:'apply-timed',effect,recipient:'caster',timing:'on-resolve',sourceId}]};
}
function mapLandingCtBuff(record,d,effects,meta){
  if(!meta.landingSupport?.landOnly||!/^Raises own CT/i.test(record.description??'')||
    (record.effectIds?.self??[]).length!==1||record.effectIds?.target?.length)return null;
  const id=record.effectIds.self[0],effect=effects[id],b=effect?.data,rows=sourceEffectFields(effect),r=rows[0];
  if(rows.length!==1||b.timing!==2||b.chktgt||b.chktiming!==1||b.rate!=null&&b.rate!==100||b.continues?.length||
    r.type!==4||r.calc!==10||r.conditions.length||r.tags.length||r.linkedId||!Number.isInteger(r.value)||r.value<1||r.value>1000)return null;
  return {kind:'buff',targetSide:'ally',allowSelf:true,effects:[],effectsFullyModeled:true,
    effectsPlan:[{op:'raise-ct',recipient:'caster',timing:'on-resolve',amount:r.value/10,sourceId:id}]};
}
// Devout family: a unit-locked support cast, with separate caster and ally fields.
function mapDevoutTeachings(record,d,effects,meta){
  if(meta.unsupported||meta.kind!=='buff'||meta.cast!=='pending'||d.ct_type!==1||d.ct_lock!==1||
    d.eff_type!==4||d.type!==1||d.timing!==0||d.target!==10||d.selfsel||d.eff_l||d.eff_dst||
    d.range_s!==1||d.range_l<1||d.range_h!==1||meta.tp!==30||meta.ap!==0||
    d.hp_cost||d.move||d.kback||d.line||d.pierce||d.barrier||d.strength?.length||
    d.invtag?.length||d.selectable_target_num>1||record.conditions||record.liveBalance?.confirmedEffects?.length)return null;
  const sides=Object.fromEntries(['self','target'].map(side=>[side,
    (record.effectIds?.[side]??[]).flatMap(id=>sourceEffectFields(effects[id]).map(field=>({id,field,data:effects[id].data})))]));
  const safe=({field:r,data:b})=>r.calc===1&&!r.conditions.length&&!r.tags.length&&!r.linkedId&&
    b.timing===2&&!b.chktgt&&!b.continues?.length&&(b.rate==null||b.rate===100);
  if(sides.self.length!==2||new Set(sides.self.map(x=>x.field.type)).size!==2||
    !sides.self.every(x=>safe(x)&&[183,184].includes(x.field.type)&&
      (x.data.chktiming===1&&x.field.turns===4||x.data.chktiming===2&&x.field.turns===3)&&x.field.value<0)||
    new Set(sides.self.map(x=>x.data.chktiming)).size!==1)return null;
  if(!sides.target.every(x=>safe(x)&&x.field.turns===3&&x.field.value>0&&
    ([200,310].includes(x.field.type)&&[1,2].includes(x.data.chktiming)||
      x.data.chktiming===2&&([42,43,44,45,46,47,48,49,316].includes(x.field.type)))))return null;
  if(sides.target.filter(x=>x.field.type===200&&x.data.chktiming===1).length!==1||
     sides.target.filter(x=>x.field.type>=42&&x.field.type<=49).length!==1)return null;
  const plan=[];
  for(const [side,fields] of Object.entries(sides))for(const {id,field,data} of fields){
    const effect=field.type===200?{status:'stat',key:'debuff-res',name:'Debuff Resistance',amount:field.value,
      turns:field.turns,probability:100,percent:false}:side==='self'&&data.chktiming===2?{status:'stat',
      key:field.type===183?'attack-cast-time':'support-cast-time',amount:field.value,turns:field.turns,
      percent:false,probability:100,name:field.type===183?'Attack Cast Time':'Non-Attack Cast Time'}:mapSimpleTimedBuffRow(field,data);
    if(!effect)return null;
    plan.push({op:'apply-timed',recipient:side==='self'?'caster':'affected',timing:'on-resolve',
      sourceId:id,sourceType:field.type,sourceCalc:field.calc,sourceValue:field.value,
      effect:side==='self'&&data.chktiming===1?{...effect,expiryPhase:'start'}:effect});
  }
  return {kind:'buff',targetSide:'ally',allowSelf:false,allowAffectSelf:false,followLockedUnits:true,
    effectsPlan:plan,effects:plan.map(step=>step.effect),effectsFullyModeled:false,
    unmodeledEffects:['Debuff Resistance coverage for other effect paths']};
}
// Untimed signed Hate uses a battle counter, not a timed stat buff.
function mapDirectHide(record,d,effects,meta){
  if(meta.unsupported||meta.cast!=='instant'||meta.ap!==0||meta.tp!==24||d.count!==2||
    d.type!==1||d.timing!==0||d.eff_type!==4||d.target!==0||d.selfsel!==1||d.dupli!==2||
    d.range_l||d.eff_l||d.move||d.kback||d.barrier||d.strength?.length||d.invtag?.length||
    record.conditions||record.effectIds?.self?.length||record.effectIds?.target?.length!==1||
    !/^Decreases chance of being targeted\.$/i.test(record.description??''))return null;
  const [sourceId]=record.effectIds.target,buff=effects[sourceId],b=buff?.data,rows=sourceEffectFields(buff),[row]=rows;
  if(!b||buff.conditions||b.timing!==2||b.chktiming||b.chktgt||b.rate!=null||b.turn||b.continues?.length||
    rows.length!==1||row.type!==180||row.calc!==1||row.value!==-8||row.linkedId||row.conditions.length||row.tags.length)return null;
  return {kind:'buff',targetSide:'self',allowSelf:true,effectsFullyModeled:false,
    unmodeledEffects:mapHateGaps,
    effectsPlan:[{...mapSignedHateRow(row,b,record.description),recipient:'caster',timing:'on-resolve',sourceId}]};
}
// A charged selection's ally packets and caster barrier have distinct
// recipients. Accept only the direct piercing/absorb/after-hit grant tuple.
function mapPairedAttackGrantSupport(record,d,effects,meta){
  const description=record.description??'';
  if(meta.kind!=='buff'||meta.cast!=='pending'||d.eff_type!==4||d.target!==10||d.selfsel!=null||
    d.ct_lock!==1||d.selectable_target_num!==2||meta.ap!==0||meta.tp<=0||record.conditions||
    record.liveBalance?.confirmedEffects?.length||d.strength?.length||record.effectIds?.self?.length||
    !/raises DEF Piercing Rate\/SPR Piercing Rate of up to 2 allies other than self and bestows HP Absorption and an effect on hit that removes target's Haste/i.test(description)||
    !mapIndependentSelection(d,{...meta,targetSide:'ally'},description))return null;
  const barrier=d.barrier?.self===1?archiveMapBarrier(d.barrier,description,'self'):null;
  const ids=record.effectIds?.target??[];
  const sourceId=ids[0],buff=effects[sourceId],b=buff?.data,rows=sourceEffectFields(buff);
  if(!barrier||barrier.scope!=='all'||barrier.reduction!==100||barrier.hits!==1||ids.length!==1||
    !b||buff.conditions||b.timing!==2||b.chktiming!==2||b.rate!==200||b.chktgt||b.continues?.length||
    b.turn!==4||rows.length!==4)return null;
  const effectsPlan=[],ordinary=[];
  for(const row of rows){
    if(row.tags.length||row.conditions.length)return null;
    const packet={sourceId,sourceType:row.type,sourceCalc:row.calc,sourceValue:row.value,recipient:'affected',timing:'on-resolve'};
    if((row.type===314||row.type===319)&&row.calc===1&&row.value===50&&!row.linkedId){
      const effect=mapSimpleTimedBuffRow(row,b);
      if(!effect||!['def-pen','spr-pen'].includes(effect.key)||ordinary.some(x=>x.key===effect.key))return null;
      ordinary.push(effect);effectsPlan.push({...packet,op:'apply-timed',effect});
    }else if(row.type===501&&row.calc===30&&row.value===30&&!row.linkedId){
      effectsPlan.push({...packet,op:'grant-hp-absorb',amount:row.value,turns:row.turns,verifyPrior:true});
    }else{
      const grant=mapGrantedRemovalStep(row,b);
      if(!grant||grant.removalTiming!=='after'||grant.lanes.length!==1||grant.lanes[0]!=='haste')return null;
      effectsPlan.push({...packet,...grant});
    }
  }
  if(ordinary.length!==2||!effectsPlan.some(x=>x.op==='grant-hp-absorb')||!effectsPlan.some(x=>x.op==='grant-attack-removals'))return null;
  effectsPlan.push({...barrier,recipient:'caster',verifyPrior:true});
  return {kind:'buff',targetSide:'ally',allowSelf:false,allowAffectSelf:false,effectsPlan,effects:ordinary,
    effectsFullyModeled:false,unmodeledEffects:['Charged selection moves or changes eligibility before release','Replacing an active caster barrier','Overlapping HP Absorption grants']};
}
function mapBattleSupport(record,d,effects,meta,skills,links){
  const hide=mapDirectHide(record,d,effects,meta);
  if(hide)return hide;
  // CT averaging is a group operation, not an ordinary CT Up grant.
  if(d.ctave===1&&d.type===1&&d.eff_type===4&&d.target===1&&d.selfsel===1&&
    d.timing===0&&meta.cast==='instant'&&!meta.unsupported&&d.range_s===1&&d.range_l===4&&d.range_h===5&&
    d.eff_s===1&&d.eff_l===2&&d.eff_h===1&&!d.strength?.length&&!d.move&&!d.barrier&&!d.invtag?.length&&
    !d.eff_dst&&!record.conditions&&!record.liveBalance?.confirmedEffects?.length&&
    !record.effectIds?.target?.length&&!record.effectIds?.self?.length&&
    /^Averages CT of targets within range, excluding self\.$/i.test(record.description??''))
    return {kind:'buff',targetSide:'any',affectedSide:'any',allowAffectSelf:false,tileAim:true,averageCt:true,
      effectsFullyModeled:true,effects:[],effectsPlan:[{op:'average-ct',recipient:'affected',timing:'on-resolve'}]};
  if(record.id==='SK_LW_YSTL_S_2'&&meta.landingSupport?.landOnly&&!meta.unsupported&&
    meta.tp===28&&meta.uses===3&&!d.strength?.length&&!d.barrier&&!record.conditions&&
    !record.effectIds?.self?.length&&record.effectIds?.target?.length===1){
    const id=record.effectIds.target[0],buff=effects[id],b=buff?.data,rows=sourceEffectFields(buff),row=rows[0];
    if(rows.length===1&&b.timing===2&&b.chktiming===1&&!b.chktgt&&!buff.conditions&&!b.continues?.length&&
      b.rate===50&&row.type===4&&row.calc===10&&row.value===250&&!row.linkedId&&!row.conditions.length&&!row.tags.length)
      return {kind:'buff',targetSide:'ally',allowSelf:true,allowAffectSelf:true,effects:[],effectsFullyModeled:true,
        sharedCtRoll:{chance:b.rate},
        effectsPlan:[{op:'raise-ct',recipient:'affected',timing:'on-resolve',amount:row.value/10,sourceId:id}]};
  }
  const teachings=mapDevoutTeachings(record,d,effects,meta);
  if(teachings)return teachings;
  if(!meta.unsupported&&d.chang===1&&d.target===12&&d.eff_type===0&&d.timing===0&&d.type===1&&
    meta.cast==='pending'&&d.ct_lock===1&&d.range_l>0&&!d.eff_l&&!d.strength?.length&&!d.move&&!d.barrier&&
    !record.conditions&&!record.effectIds?.target?.length&&!record.effectIds?.self?.length&&
    /^Switches own location with target\.$/i.test(record.description??''))
    return {kind:'buff',targetSide:'any',allowSelf:false,swapPositions:true,followLockedUnits:true,effectsFullyModeled:false,
      unmodeledEffects:['Swapping while Immobilized'],
      effectsPlan:[{op:'swap-positions',recipient:'affected',timing:'on-resolve'}]};
  const directBraveryLoss=mapDirectBraveryLoss(record,d,effects,meta);
  if(directBraveryLoss)return directBraveryLoss;
  const directAilment=mapDirectLinkedAilment(record,d,effects,meta);
  if(directAilment)return directAilment;
  const directRevive=mapDirectRevive(record,d,effects,meta);
  if(directRevive)return directRevive;
  const allyApproach=meta.landingSupport?.targetOnly;
  if(allyApproach){
    const sourceId=record.effectIds?.target?.[0],buff=effects[sourceId],b=buff?.data;
    const fields=sourceEffectFields(buff),row=fields[0];
    if(record.effectIds?.target?.length!==1||record.effectIds?.self?.length||record.conditions||
      d.barrier||d.strength?.length||d.invtag?.length||d.selectable_target_num>1||
      fields.length!==1||!b||b.timing!==2||b.chktiming!==1||b.chktgt||buff.conditions||b.continues?.length||
      b.rate!=null&&b.rate!==100||row.type!==95||row.calc!==30||row.turns!==3||
      row.conditions.length||row.tags.length||row.linkedId)return null;
    const effect={status:'haste',probability:100,turns:row.turns};
    return {kind:'buff',targetSide:'ally',allowSelf:false,effects:[effect],effectsFullyModeled:true,
      effectsPlan:[{op:'apply-timed',effect,recipient:'affected',timing:'on-resolve',sourceId}]};
  }
  const paired=mapPairedAttackGrantSupport(record,d,effects,meta);
  if(paired)return paired;
  const landing=mapLandingCtBuff(record,d,effects,meta)??mapLandingDebuffRes(record,d,effects,meta);
  if(landing)return landing;
  const recovery=mapThresholdCompoundRecovery(record,d,effects,meta)??mapCompoundRecovery(record,d,effects,meta);
  if(recovery)return recovery;
  const plan=mapDirectEffectPlan(record,d,effects,meta,skills,links);
  if(plan)return meta.landingSupport?{...plan,allowSelf:true,allowAffectSelf:true}:plan;
  const buffs=mapSlimeEmergencyHeal(record,d,effects,skills,meta)||mapFlowerBlessing(record,d,effects,meta)||mapHostileTpStats(record,d,effects,meta)||mapBattleStatBuff(record,d,effects,meta,skills);
  if(buffs){
    // Keep a separately verified caster trigger on an already executable
    // partial buff; the other missing effects must still be reported.
    const reviveGroups=['self','target'].map(side=>{
      const ids=record.effectIds?.[side]??[];
      const links=ids.flatMap(id=>{
        const buff=effects[id];
        return buff?.data?sourceEffectFields(buff).map(row=>
          mapAfterReraisePayload(row,buff.data,skills,effects,record.description)).filter(Boolean):[];
      });
      return {ids,links};
    });
    const reviveEffects=(buffs.effects??[]).map(effect=>{
      if(effect.status!=='reraise'||!effect.sourceId)return effect;
      const matching=reviveGroups.filter(group=>group.ids.includes(effect.sourceId));
      const payload=matching.length===1?mapRevivalPayloadFields(matching[0].links):null;
      if(!payload||
        buffs.effects.filter(row=>row.status==='reraise'&&matching[0].ids.includes(row.sourceId)).length!==1)return effect;
      return {...effect,...payload,
        ...(/once per battle/i.test(record.description??'')?{oncePerBattle:true}:{})};
    });
    if(reviveEffects.some(effect=>effect.afterReraiseCt!=null||effect.afterReraiseAp!=null||effect.afterReraiseTimed?.length))buffs.effects=reviveEffects;
    const triggerRefs=[...(record.effectIds?.self??[]),...(buffs.targetSide==='self'?record.effectIds?.target??[]:[])];
    const triggers=[...new Set(triggerRefs)].flatMap(id=>{
      const buff=effects[id];
      return sourceEffectFields(buff).flatMap(row=>{
        const step=mapPostEventStep(row,buff.data,skills,effects,record.description)??mapFollowUpStep(row,buff.data,skills,effects,record.description??'');
        return step&&!buffs.postEventPlan?.some(prior=>prior.sourceId===id&&prior.trigger?.key&&prior.trigger.key===step.trigger?.key)
          ?[{...step,recipient:'caster',sourceId:id,timing:'on-resolve'}]:[];
      });
    });
    return triggers.length?{...buffs,postEventPlan:[...(buffs.postEventPlan??[]),...triggers]}:buffs;
  }
  if(!meta.evocation&&!mapSequenceIndex.active[record.id]?.length)
    return mapDirectEffectPlan(record,d,effects,meta,skills,links,{allowPartial:true});
  return null;
}
// Linked sequence children have independent targeting. Do not borrow the
// parent's footprint, turn, or costs for them, and do not imply execution.
function mapSequenceForAction(id){
  const stages=mapSequenceIndex.active[id];
  if(!stages?.length)return null;
  return stages.map(row=>({kind:row.kind,
    name:/^(?:SK_|SKE_|BUFF_)/.test(row.name??'')?'Linked action':row.name||'Linked action',
    recipient:({0:'self',2:'ally',10:'ally',11:'enemy',12:'any'})[row.targeting.target]??null,
    targeting:mapBattleTargeting(row.targeting),quicken:row.isQuicken===true,...(row.id==='SK_LB_FF13_FANG_AD'?{reactionWindow:'first-step-only'}:{}),
    executable:stages.length===1&&Boolean(row.plan?.effects?.length||row.plan?.aim==='primary-impact-area'),...(row.plan?{plan:row.plan}:{})}));
}
function mapBattleFormationMoves(member,skills,effects,visionActions,damage,links,traceCoverage=false){
  const hold=new Set(damage.map(move=>move.id));
  const extras=[];
  for(const {record,d,name,source,isLimitBreak} of formationDamageActions(member,skills,visionActions)){
    if(hold.has(record.id))continue;
    const ordinaryMeta=mapBattleAbilityMeta(d,d.eff_type===4?'buff':null,record.description,record.id);
    const meta=source?.kind==='esper'?mapEvocationMeta(d,ordinaryMeta):ordinaryMeta;
    // Equipment changes which commands are available, not how they resolve.
    // Require a complete shared plan; do not enable partial-buff fallbacks,
    // explicit stacking or unverified equipment targeting.
    const equipment=source?.kind==='equipment';
    const equipmentBlocked=equipment&&(d.dupli>1?'This equipment ability stacks; its stacking rule is not yet modeled.':
      ![0,2,10].includes(d.target)?'This equipment ability’s targeting is not yet verified.':null);
    const support=equipment?(equipmentBlocked?null:mapDirectEffectPlan(record,d,effects,meta,skills,links)):
      mapBattleSupport(record,d,effects,meta,skills,links);
    const independent=Boolean(support&&source?.kind!=='esper'&&mapIndependentSelection(d,{...meta,...support},record.description));
    // Cure-style unit-lock recovery follows the selected living ally.
    // Preserve the established Twin Healing match; no inference for AoE,
    // support buffs, offensive magic, or other multi-select lock signatures.
    const plainUnitHeal=d.ct_lock===1&&d.eff_type===10&&[10,12].includes(d.target)&&d.selfsel===1&&
      d.range_s===1&&d.timing===0&&!d.line&&!d.pierce&&!d.move&&!d.selectable_target_num&&
      /^Recovers? (?:target|ally)['’]s HP \([A-Za-z]+\)\.?$/i.test(record.description??'');
    const followLockedUnits=support?.kind==='heal'&&meta.cast==='pending'&&d.ct_type===1&&d.range_l>0&&!d.eff_l&&
      (plainUnitHeal||(record.id==='SK_LW_KSHE_M_1'&&d.ct_lock===2&&independent));
    const statuses=record.id==='SK_LW_FINA_01_S_3'&&d.eff_type===5&&d.target===12&&d.selfsel!==1&&meta.cast==='instant'?
      damageMoveStatuses({...record,data:d},effects):[];
    const statusPreview=statuses.length===2&&statuses.some(row=>row.key==='cpa'&&row.rate===25&&row.turns===3)&&
      statuses.some(row=>row.key==='cpe'&&row.rate===10&&row.turns===1);
    if(statusPreview){
      extras.push({id:record.id,name,isLimitBreak,description:cleanReportText(record.description??''),
        targeting:mapBattleTargeting(d,record.id),statuses,battle:{...meta,kind:'status',targetSide:'any',previewOnly:true,
          unmodeledEffects:['combined status resolution and their effects on turns']}});
      continue;
    }
    // Unverified action structure still blocks payment. Known partial effects are disclosed before resolution.
    extras.push({id:record.id,name,isLimitBreak,description:meta.landingSupport?.targetOnly?'Moves next to a selected ally and bestows Haste for 3 turns.':cleanReportText(record.description??''),...(source?{source}:{}),targeting:mapBattleTargeting(d,record.id),...(support?.manualStatus?{statuses:damageMoveStatuses({...record,data:{...d,strength:(d.strength??[]).filter(row=>!mapStatusLinkedPlan(d,effects,record).consumed.has(row))}},effects).filter(row=>(support.manualAilments??[support.manualStatus]).some(a=>row.name===a.name))}:{}),battle:{...meta,
      ...(support||{unsupported:meta.unsupported||equipmentBlocked||'The simulator can’t yet apply all of this action’s effects.'}),
      ...(independent?{multiTargetVerified:true}:{}),...(followLockedUnits?{followLockedUnits:true}:{})}});
  }
  const byId=new Map([...damage,...extras].map(move=>{
    const b=move.battle;
    const sequence=mapSequenceForAction(move.id);
    if(!sequence?.length)return [move.id,move];
    const wholeSequence=sequence.every(step=>step.executable&&!step.plan?.unmodeled?.length);
    const source=skills[move.id],dispatch=source?.data?.strength;
    const proof=mapSequenceIndex.active[move.id]?.[0]?.serialOnlyPrimaryRef;
    const simpleSerialPrimary=Boolean(proof&&b.kind==='damage'&&b.cast==='instant'&&!b.unsupported&&!move.hasEffects&&
      !b.unmodeledEffects?.length&&b.effectsFullyModeled!==false&&!move.conditional&&!source?.conditions&&!source?.liveBalance&&
      !move.statuses?.length&&!move.removals?.length&&!move.seals?.length&&move.hits===1&&move.formulaKnown===true&&
      dispatch?.length===1&&dispatch[0].type===103&&dispatch[0].exc===proof&&Object.keys(dispatch[0]).length===2);
    const wholePrimary=b.effectsFullyModeled===true||simpleSerialPrimary;
    const dispatchRef=mapSequenceIndex.active[move.id]?.[0]?.verifiedSerialDispatchRef;
    const verifiedDispatch=sequence.every(step=>step.executable)&&dispatchRef&&dispatch?.some(row=>row.type===103&&row.exc===dispatchRef&&Object.keys(row).length===2);
    const battle={...move.battle,sequence,...(verifiedDispatch?{verifiedSerialDispatch:dispatchRef}:{}),
      effectsFullyModeled:wholeSequence&&wholePrimary,
      unmodeledEffects:[...new Set([...(move.battle?.unmodeledEffects??[]),
        ...(!wholeSequence?['linked Sequence actions']:!wholePrimary?['other effects on the primary action']:[]),
        ...sequence.flatMap(step=>step.plan?.unmodeled??[])])]};
    return [move.id,{...move,battle}];
  }));
  return [...formationDamageActions(member,skills,visionActions)].flatMap(({record})=>{
    const move=byId.get(record.id);
    if(!move)return [];
    if(traceCoverage==='components')return [{...move,components:mapEffectCoverage(move,record,skills,effects,links)}];
    if(traceCoverage==='gaps'&&(move.battle?.unsupported||move.battle?.effectsFullyModeled!==true&&(move.hasEffects||move.battle?.unmodeledEffects?.length))){
      const missing=mapEffectCoverage(move,record,skills,effects,links).filter(row=>row.coverage!=='modeled'&&row.effect!=='Primary blocker');
      if(missing.length)return [{...move,components:missing}];
    }
    return [move];
  });
}
