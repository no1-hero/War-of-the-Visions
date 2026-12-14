function hollowKnightRosterRows() {
  return Object.entries(hollowKnightKits).map(([slug,kit])=>({
    kind:'unit',slug,title:kit.name,
    category:[kit.element,kit.rarity,kit.cost==null?'':'Cost '+kit.cost].filter(Boolean).join(' · '),
    summary:kit.mainJob,body:'Jobs: '+[kit.mainJob,...kit.info.filter(([label])=>/^Subjob [12]$/.test(label)).map(([,job])=>job)].join(' / ')
  }));
}
function rosterUnitFor(page,unitRows) {
  const kit=hollowKnightKits[page.slug];
  return kit?{proposalGroup:kit.weaponGroup,jobs:[{name:kit.mainJob}]}:unitRows[apiId(page.slug)];
}
const hollowKnightAbilityViews={attack:'Active Abilities',buff:'Non-Attack Abilities',reaction:'Reaction Abilities'};
const hollowKnightAbilityAnchor=name=>'ability-'+wikiSlug(name);
function hollowKnightSearchRows(kit,skills){
  return [
    ...kit.abilities.filter(item=>item.kind!=='reaction'||item.name!=='Reaction (name not specified)').map(item=>
      [item.name,hollowKnightAbilityAnchor(item.name),hollowKnightAbilityViews[item.kind],item.subjob||kit.mainJob]),
    ...(kit.inheritedJobs||[]).flatMap(({job,records})=>Object.entries(records).map(([id,kind])=>[skills[id].name,hollowKnightAbilityAnchor(skills[id].name),hollowKnightAbilityViews[kind],job])),
    ...kit.supports.flatMap(({job,items})=>items.map(([name])=>[name,hollowKnightAbilityAnchor(name),'Support Abilities',job]))
  ];
}
async function hollowKnightInheritedEntries(kit) {
  if(!kit.inheritedJobs)return [];
  const [profiles,units,skills,effects,links]=await Promise.all(
    ['unit-pages','units','abilities','effects','mastery-links'].map(tableData));
  return kit.inheritedJobs.flatMap(({job,unit,records})=>{
    const indexed=new Map((profiles[unit]?.sections||[]).flatMap(s=>s.entries||[])
      .map(entry=>[entry.raw?.abilityId,entry]));
    return Object.entries(records).map(([id,kind])=>{
      const source=indexed.get(id);
      if(!source?.ability||!skills[id])throw Error('Missing inherited ability '+id+' in '+unit);
      const entry=structuredClone(source);
      entry.ability.name=skills[id].name;
      entry.ability.anchor=hollowKnightAbilityAnchor(entry.ability.name);
      entry.ability.subjobLabel=job;
      entry.ability.details=(entry.ability.details||[]).filter(([label])=>label!=='Hit');
      entry.ability.details.push(['Source',job+' · standard job reference']);
      if(kind==='reaction'){
        const {eff_rate,eff_rate1}=skills[id].data;
        if(Number.isFinite(eff_rate1))entry.ability.details.push(['Activation chance',
          eff_rate===eff_rate1?eff_rate1+'%':eff_rate+'% to '+eff_rate1+'% at max level']);
      }
      // Use the normal dossier compiler for the inherited record, not a cloned unit.
      attachSourceEffectReport([{title:kind==='attack'?'Attack Abilities':hollowKnightAbilityViews[kind],entries:[entry]}],units[apiId(unit)],skills,effects,links,id=>skills[id]?.name);
      return {kind,entry};
    });
  });
}
async function hollowKnightDossier(page,url,owner=false) {
  const kit=hollowKnightKits[page.slug];
  const render=section=>profileSection(section,false,undefined,true);
  const main=kit.mainJob;
  const inherited=await hollowKnightInheritedEntries(kit);
  function abilityEntry(item) {
    const {name,range,rangeFields,target,cast,effects,slot,subjob,facts}=item;
    const details=[...(rangeFields||[['Range',range]]),['Target / Area',target],['Workbook slot',kit.dossierParity?null:slot]].filter(([,value])=>value!=null);
    return {ability:{name,anchor:hollowKnightAbilityAnchor(name),details,subjobLabel:subjob,
      attackFacts:{...facts,useProposalModifier:Boolean(kit.useDamageTierDefaults),...(cast?{activation:cast,activationType:1}:{})}},
      rows:[['Effects',kit.useDamageTierDefaults?proposalDamageDescription(effects):effects]]};
  }
  const supportNote=kit.supports[1].job!==new Map(kit.info).get('Subjob 1')?
    'The worksheet lists Samurai in Unit Info but records a Soldier passive in the Subjob 1 block. Its availability is not confirmed.':'';
  const sections=[{title:'Support Abilities',pilot:true,note:supportNote,jobGroups:kit.supports.map(({job,items},i)=>
    [job,items.map(([name,effects])=>abilityEntry({name,effects})),i+1])}];
  for(const [kind,title] of Object.entries(hollowKnightAbilityViews)){
    const entries=[...kit.abilities.filter(item=>item.kind===kind).map(abilityEntry),...inherited.filter(item=>item.kind===kind).map(({entry})=>entry)];
    const note=kind==='reaction'&&!entries.length?'No standalone reaction is listed in this design.':kind==='attack'?
      'Limit Break: '+kit.limitBreak.toLowerCase()+'. '+(kit.dossierParity?'AP/TP costs and uses are not specified for Princess Protector.':'Exact damage modifiers, AP and TP costs, and uses are not listed.') :
      kind==='reaction'&&kit.dossierParity?'Standard subjob reactions are listed below. No separate Princess Protector reaction is specified.':'';
    const lead=kind==='attack'&&kit.useDamageTierDefaults?
      '<p class="section-note">Princess Protector uses the <a class="wiki-link" href="/effects-guide/damage-tiers">Workshop damage tier defaults</a>. Inherited moves use their own archive values.</p>':'';
    sections.push({title,entries,attackJob:main,note,lead});
  }
  const weaponLink='<p class="section-note">Signature weapon: <a class="wiki-link" href="/equipment/'+e(kit.weapon.slug)+'">'+e(kit.weapon.name)+'</a> · '+e(kit.weapon.type)+'</p>';
  if(!kit.dossierParity)sections.push({title:'Equipment',lead:weaponLink+'<p class="section-note">Weapon artwork pending.</p>',rows:[]});
  const views=[...reportViewNames.keys()].flatMap(title=>{
    const section=sections.find(row=>row.title===title);
    return section?[{title,id:reportAnchor(title),content:render({...section,quietHeading:true})}]:[];
  });
  const info=render({title:'Unit Details',heading:'Unit Info',lead:kit.dossierParity?weaponLink:'',rows:[['Main Job',main],...(!kit.dossierParity?[['Weapon type',kit.weapon.type]]:[]),...kit.info]});
  const basic=render({title:'BASE STATS',rows:kit.stats,pilot:true,statsLink:true});
  const resistance=(title,rows)=>({title,rows,...(rows.length?{}:{lead:'<p class="section-note">Not listed in this design.</p>'})});
  const extra=new Map(kit.stats);
  const other=[['Critical Hit Rate',extra.get('CRIT RATE')],['Critical Damage',extra.get('CRIT DAMAGE')]].filter(([,v])=>v!=null);
  const advanced=render({title:'Advanced Statistics',heading:'Workbook stats',note:'Unlisted values are not assumed to be zero.',entries:[
    resistance('Type Res',kit.attackRes),
    ...(kit.dossierParity?[resistance('Elemental Res',[])]:[]),
    resistance('Status Ailment Res',kit.statusRes),
    ...(other.length?[{title:'Other Combat Stats',rows:other}]:[])
  ]});
  const master=render({title:'MASTER ABILITY & ENHANCEMENTS',heading:'Master Ability & Enhancements',
    lead:kit.dossierParity?profileAbility({name:'Master Ability'},[['Effects',kit.master.join(' ')]],'',false,true):'',rows:[
    ...(!kit.dossierParity?[['Master Ability · Allies',kit.master[0]],['Master Ability · Self',kit.master[1]]]:[]),['Dream Enhancement',kit.dream],
    ['EX Job / Ability Board Enhancements',kit.board||'Not listed']
  ]});
  return layout(page.title,`<div class="canvas unit-canvas unit-dossier status-draft wotv-report client-frame custom-unit-dossier dossier-style hk-dossier">
    <div class="client-titlebar"><a class="button client-enamel" href="${e(rosterReturn('/custom-units',url,owner))}">Custom Units Browser</a>
      ${unitIdentity(page,rosterUnitFor(page,{}))}
      <a class="button client-enamel custom-report-jump" href="#unit-abilities">Abilities</a>
    </div>
    <div class="client-columns">
      <div class="client-summary" role="region" aria-label="Unit status" tabindex="0">
        <section class="hero profile-hero profile-hero-with-info"><div class="hero-inner"><div class="profile-identity-strip"><span class="category art-labels">${kit.cost==null?'Cost not listed':'Cost '+e(kit.cost)}</span></div>${info}</div>${portrait(page,true)}</section>
        <div class="unit-overview">${basic}</div><div class="client-view">${master}</div>
      </div>
      <div class="client-inspector" role="region" aria-label="Unit abilities" tabindex="0" id="unit-abilities">
        <p class="source-note">Unofficial Hollow Knight fan proposal · Workbook baseline, not a playable server record. <a class="wiki-link" href="/hollow-knight/implementation#${e(page.slug)}">Revised gameplay proposals</a> · <a class="wiki-link" href="/hollow-knight/power-budget#${e(page.slug)}">Power budget</a>.</p>
        <div class="client-commandbar">${reportTabs(views)}</div>
        ${views.map(view=>`<div class="client-view" data-report-view="${view.id}">${view.content}</div>`).join('')}
      </div>
    </div>
    <dialog class="client-stats-dialog" id="unit-stats-dialog" aria-labelledby="client-stats-title" closedby="any">
      <div class="client-modal-title"><h2 id="client-stats-title">Stats Details</h2><form method="dialog"><button class="button client-enamel" aria-label="Close Stats Details" autofocus>Close</button></form></div>
      <div class="client-modal-body">${advanced}</div>
    </dialog>
  </div>`,'/custom-units',200,true);
}
