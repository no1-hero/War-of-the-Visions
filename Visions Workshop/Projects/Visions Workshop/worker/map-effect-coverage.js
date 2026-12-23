// Archive-aware coverage trace. Reporting never changes legality or spends a
// resource. Unknown effects stay explicit even when the first blocker is cost
// or targeting. Existing complete handlers attest to their own primary plan.
function mapEffectCoverage(move,record,skills,effects,links){
  const b=move.battle??{},d=record?.data??{},rows=[];
  const ordered=['payment','targeting','cast','passive','condition','before-damage','accuracy','damage','on-hit','on-critical','on-resolve','movement','aura','linked','sequence','runtime'];
  const labels={563:'Nullify Remove All Buffs',562:'Magic Damage Taken Up for Wider Attack Area',519:'Type Chain continues through target turn',520:'Element Chain continues through target turn',509:'Effect granted to later attacks',512:'Follow-up attack',514:'Conditional trigger',515:'On revival',
    516:'On KO',526:'Aura',534:'Nullifies CT Up',559:'Timed effect grant',564:'Start-of-turn or action trigger',142:'Buff or debuff removal'};
  const annotated=b.unmodeledEffects??[];
  const seen=new Set(), unprovedPhases={};
  const append=(phase,recipient,effect,coverage,reason)=>rows.push({phase,recipient,effect,coverage,...(reason?{reason}:{})});
  const proof=b.effectsFullyModeled===true&&!b.unsupported?'modeled':'unverified';
  const flag=(phase,effect,reason)=>append(phase,'Action',effect,reason?'unsupported':proof,reason);
  if(!Number.isInteger(b.ap)||!Number.isInteger(b.tp)||d.hp_cost&&b.hpCostPercent==null)
    flag('payment','AP, TP or HP cost','Cost is not modeled');
  else if(b.ap||b.tp||b.hpCostPercent)append('payment','Caster','AP, TP or HP cost','modeled');
  if(!b.targetSide||b.unsupported&&/target|height|line|panel|caster during resolution/i.test(b.unsupported))
    flag('targeting','Range, area and eligible recipients',b.unsupported&&/target|height|line|panel|caster during resolution/i.test(b.unsupported)?b.unsupported:'Target selection is not verified');
  else append('targeting','Action','Range, area and eligible recipients','modeled');
  if(b.cast==='pending')append('cast','Caster','Queue the charged action','modeled');
  if(b.kind==='damage'||[2,3].includes(d.eff_type)&&!d.eff_dst){
    append('accuracy','Each eligible target',b.tp>0?'TP ability: no attack roll':'Attack accuracy',b.kind==='damage'?'modeled':'unverified');
    append('damage','Each hit target','Damage, barriers and survival',move.formulaKnown&&b.kind==='damage'?'modeled':'unverified');
  }
  if(b.resourceHit)append('on-hit','Selected target','Flat '+b.resourceHit.amount+' '+b.resourceHit.pool.toUpperCase()+' damage separate from HP','modeled');
  if([9,11].includes(d.barrier?.type)){
    append('on-resolve','Archived recipient','Spike mitigation grant',b.effectsPlan?.some(s=>s.op==='grant-spikes')?'modeled':proof);
    append('after-hit','Attacker','Spike damage return',proof);
  }else if(d.barrier)append('on-resolve','Archived recipient','Barrier',b.effectsPlan?.some(s=>s.op==='grant-barrier')||b.postEventPlan?.some(s=>s.op==='grant-barrier')||b.postHitBarrier?'modeled':proof);
  if(d.move?.ismov||d.kback?.val)append('movement','Archived recipient',d.move?.ismov?'Caster movement':'Forced target movement',
    b.landingSupport||b.approachAttack||b.targetMotion?'modeled':'unsupported','');
  for(const condition of d.strength??[]){
    if(!(condition.exc||condition.type))continue;
    if(condition.type===103&&condition.exc===b.verifiedSerialDispatch)continue; // Already counted in Sequence, not a separate damage condition.
    const known=proof==='modeled'||condition.type===75&&move.targetCountEffects?.length||move.targetCountEffects?.some(step=>step.conditionRef===condition.exc&&condition.exc);
    append('condition','Archived recipient',condition.type===75?'Target count':'Conditional effect strength',known?'modeled':'unverified');
    if(!known&&condition.exc&&damageSkillConditions[condition.exc]===undefined)unprovedPhases.condition=true;
  }
  const trace=(ref,recipient,depth,parentProof=null)=>{
    if(!ref)return;
    const path=recipient+':'+ref;
    if(seen.has(path))return;
    seen.add(path);
    if(!depth){append('linked','Archived recipient','Nested effect','unverified','Trace depth limit');return;}
    const buff=effects[ref],skill=skills[ref], children=links?.triggered?.[ref];
    if(skill&&!buff){
      append('linked',recipient,skill.name&&!/^(?:SK_|SKE_|BUFF_)/.test(skill.name)?skill.name:'Linked command',parentProof??'unverified');
      for(const child of [...(skill.effectIds?.target??[]),...(skill.effectIds?.self??[])])
        trace(child,recipient,depth-1,parentProof);
      return;
    }
    const exact=proof==='modeled'&&b.effectsPlan?.some(step=>step.sourceId===ref||step.sourceIds?.includes(ref));
    const rowProof=parentProof??(exact?'modeled':proof);
    const criticalResource=mapCriticalResourceIndex[ref];
    if(criticalResource){
      const [pool,amount]=criticalResource;
      append('on-critical','Holder of the grant','Restore '+amount+' '+pool.toUpperCase()+' once per attack when a supported single-hit crit lands',parentProof??'unverified');
      return;
    }
    const debuffs=mapGrantedDebuffIndex[ref];
    if(!buff&&!children&&debuffs){
      for(const [,name,,,phase] of debuffs)append(phase==='before'?'before-damage':'on-hit','Later attack target',name+' Down',rowProof);
      return;
    }
    const payload=mapGrantedRemovalIndex[ref],seal=mapGrantedSealIndex[ref];
    if(!buff&&!children&&(payload||seal)){
      const lanes=payload?payload[1]:[seal[0]];
      for(const lane of lanes)append(payload?.[0]==='before'?'before-damage':'on-hit',recipient,
        (seal?'Seal ':'Remove ')+({dispel:'normal buffs',haste:'Haste',protect:'Protect',shell:'Shell',barrier:'Barrier Destruction',courage:'Courage',reraise:'Reraise','physical-boost':'Physical Damage Boost','magic-boost':'Magic Damage Boost','ap-auto-restore':'AP Auto-Restore','stat:pdr':'Physical Damage Reduction','stat:mdr':'Magic Damage Reduction','wide:physical':'Physical Damage Reduction for Wider Attack Area','wide:magical':'Magic Damage Reduction for Wider Attack Area','distance:physical':'Physical Damage Reduction by Distance','distance:magical':'Magic Damage Reduction by Distance','attack-grants':'granted attack effects'}[lane]??'buff'),rowProof);
      return;
    }
    const boostChild=typeof mapBoostIndex!=='undefined'?mapBoostIndex[ref]:null;
    const nodes=buff?[buff]:Array.isArray(children)?children.map(x=>({data:x.data??x})):boostChild?[{data:boostChild}]:[];
    if(!nodes.length){append('linked',recipient,'Child effect','unverified','Child is not available to the Workshop runtime');return;}
    for(const node of nodes)for(const row of sourceEffectFields(node)){
      const phase=({0:'passive',1:'before-damage',2:b.kind==='damage'?'on-hit':'on-resolve',4:'on-critical',20:'aura'})[row.timing]??'linked';
      const immunity=row.calc===40&&damageAilments[row.type]?.[1];
      const name=(immunity?immunity+' immunity':null)??labels[row.type]??(row.calc===3&&damageAilments[row.type]?.[1]?damageAilments[row.type][1]+' Res':damageAilments[row.type]?.[1])??spellEffectName(row.type,row.calc)??'Unclassified archive effect';
      const conditioned=row.conditions.length||row.tags.length;
      const display=[31,32,33].includes(row.calc)&&row.type!==142&&!labels[row.type]?'Remove '+name:name;
      const timed=b.kind==='damage'&&recipient==='Affected target'&&
        (row.timing===1?b.preHitElementDebuffs:[2,4].includes(row.timing)?b.postHitPowerDebuffs:[])?.some(
          step=>step.sourceId===ref&&step.sourceType===row.type&&step.sourceCalc===row.calc&&(step.archiveAmount??step.amount)===row.value);
      const supportRow=[...(b.effectsPlan??[]),...(b.effects??[]),...(b.postHitStatusLinked??[])].some(step=>step.sourceId===ref&&step.sourceType===row.type&&step.sourceCalc===row.calc&&step.sourceValue===row.value);
      const ailment=b.kind==='damage'&&recipient==='Affected target'&&[2,4].includes(row.timing)&&b.impactAilments?.some(
        step=>step.sourceId===ref&&step.sourceType===row.type&&step.sourceCalc===row.calc);
      const ct=b.kind==='damage'&&row.type===4&&row.timing===2&&(recipient==='Caster'&&row.calc===10&&
        b.postHitCasterCt?.sourceId===ref&&b.postHitCasterCt.amount===row.value/10||
        recipient==='Affected target'&&row.calc===22&&b.targetCtSource===ref&&b.onHitCurrentCtReduction===row.value);
      const recovery=b.kind==='damage'&&recipient==='Caster'&&row.timing===2&&b.casterResourcesOnResolve?.some(
        step=>step.sourceId===ref&&(step.op==='restore-hp'?row.type===1&&row.calc===11&&row.value===step.amount:
          row.type===(step.pool==='ap'?3:2)&&row.calc===(step.percent?11:10)&&row.value===step.amount));
      const casterGrant=b.kind==='damage'&&recipient==='Caster'&&row.timing===2&&b.postEventPlan?.some(
        step=>step.sourceId===ref&&step.sourceType===row.type&&step.sourceCalc===row.calc&&step.sourceValue===row.value);
      const chainKeep=recipient==='Affected target'&&b.chainRetention?.some(step=>step.sourceId===ref&&step.sourceType===row.type&&step.sourceCalc===row.calc);
      const typed=recipient==='Affected target'&&b.typedAttackRemovals?.some(rule=>rule.sourceId===ref&&rule.archiveType===row.type);
      const granted=row.type===509&&row.linkedId&&[...(b.effectsPlan??[]),...(b.postEventPlan??[])].some(step=>step.sourceId===ref&&step.linkedId===row.linkedId&&(step.op.startsWith('grant-attack-')||step.op==='grant-on-hit-seal'));
      const openingAccuracy=recipient==='Caster'&&[...(b.preDamageCasterAccuracy??[]),...(b.preDamageCasterStats??[])].some(step=>
        step.sourceId===ref&&step.sourceType===row.type&&step.sourceCalc===row.calc&&step.amount===row.value);
      const koRecovery=row.type===516&&row.linkedId&&b.koRecovery?.some(step=>step.sourceId===ref&&step.linkedId===row.linkedId);
      const boost=row.type===559&&row.linkedId&&[...(b.preDamageBoosts??[]),...(b.postEventPlan??[]),...(b.effectsPlan??[])]
        .some(step=>step.sourceId===ref&&step.linkedId===row.linkedId&&step.effect?.layer==='boost');
      const thresholdHeal=row.type===514&&row.linkedId&&(b.effectsPlan??[]).some(step=>
        step.sourceId===ref&&step.linkedId===row.linkedId&&step.effect?.status==='after-hit-heal');
      const hitSizeHeal=row.type===551&&supportRow&&b.effectsPlan?.some(step=>
        step.sourceId===ref&&step.linkedId===row.linkedId&&step.trigger?.event==='damage-max-hp-share');
      const localDefense=recipient==='Affected target'&&b.actionLocalDefenseBreaks?.some(step=>
        step.sourceId===ref&&step.sourceType===row.type&&step.sourceCalc===row.calc&&step.amount===-row.value&&move.down?.[step.key]>=step.amount);
      const implemented=!b.unsupported&&!conditioned&&(thresholdHeal||hitSizeHeal||localDefense||granted||koRecovery||openingAccuracy||boost||!row.linkedId&&(timed||supportRow||ailment||ct||recovery||casterGrant||typed||chainKeep));
      const valid=rowProof==='modeled'||implemented?'modeled':conditioned?'unverified':name==='Unclassified archive effect'?'unsupported':'unverified';
      append(recovery||casterGrant||ct&&recipient==='Caster'?'on-resolve':phase,recipient,recovery?'Restore '+({1:'HP',2:'TP',3:'AP'}[row.type]??'resource'):display,valid,valid==='modeled'?null:conditioned?'Conditional application is not verified':name==='Unclassified archive effect'?'No shared handler identified':null);
      if(row.linkedId)trace(row.linkedId,recipient,depth-1,(row.type===509&&(exact||granted)||koRecovery||boost||thresholdHeal||hitSizeHeal)&&!b.unsupported?'modeled':null);
    }
  };
  for(const [side,ids] of Object.entries(record?.effectIds??{}))for(const ref of ids??[])trace(ref,side==='self'?'Caster':'Affected target',12);
  for(const step of b.sequence??[])append('sequence','Linked recipient',step.name,step.executable?'modeled':'unsupported');
  if(unprovedPhases.condition&&proof!=='modeled')append('condition','Archived recipient','Linked condition definition','unverified','Condition is not available to the Workshop runtime');
  if(annotated.length)for(const reason of annotated)append('runtime','Action',reason,'unsupported');
  if(b.unsupported)append('runtime','Action','Primary blocker','unsupported',b.unsupported);
  return rows.sort((a,b)=>ordered.indexOf(a.phase)-ordered.indexOf(b.phase));
}
