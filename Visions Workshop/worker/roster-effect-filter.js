// Unit Browser uses the same archive effect IDs and source unit joins as the
// Effects Guide. It intentionally never searches page prose, gear or VC data.
const rosterEffectRoles={
  target:'Applied to targets',self:'Received by the caster',ally:'Received by allies',
  resist:'Changes resistance',innate:'Innate resistance',immune:'Nullifies',remove:'Removes',
  conditional:'Conditional application'
};
const rosterEffectLabelKey=value=>String(value??'').normalize('NFKC').trim().replace(/\s+/g,' ').toLocaleLowerCase('en');
const rosterEffectKey=value=>String(value).normalize('NFKD').replace(/\p{Diacritic}/gu,'')
  .toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const rosterEffectUnitId=row=>String(row?.slug??'').replaceAll('-','_').toUpperCase();
function buildRosterEffectIndex(archive){
  const byKey=new Map(),byLabel=new Map(),byUnit=new Map();
  const add=(key,label,codes,alternatives=[])=>{
    if(!codes.length)return;
    byKey.set(key,label);
    for(const alias of [label,...alternatives]){
      const normalized=rosterEffectLabelKey(alias);
      if(!byLabel.has(normalized))byLabel.set(normalized,new Set());
      byLabel.get(normalized).add(key);
    }
    for(const code of codes){
      const unit=archive.unitIds[code];
      if(!unit)continue;
      if(!byUnit.has(unit))byUnit.set(unit,new Set());
      byUnit.get(unit).add(key);
    }
  };
  for(const [category,rows] of archive.categories){
    const categoryKey=rosterEffectKey(category);
    for(const [name,,,,,,evidence] of rows){
      // Category-qualified keys are stable and don't collapse different effect rows
      // sharing a normalized name in another group.
      const base=categoryKey+'/'+rosterEffectKey(name);
      let key=base;
      for(let n=2;byKey.has(key);n++)key=base+'-'+n;
      const units=evidence.unitIndices??[...new Set((evidence.abilities||[]).flatMap(i=>archive.abilityRefs[i]?.slice(1)||[]))];
      const isDmgLimit=name==='Damage Limit';
      const display=isDmgLimit?'Dmg Limit':name;
      add(key,display,units,[rosterEffectKey(name),...(isDmgLimit?['Damage Limit','Dmg Cap','Damage Cap']:[])]);
      for(const [role,codes] of Object.entries(evidence.roleUnitIndices||{})){
        if(!Object.hasOwn(rosterEffectRoles,role))continue;
        add(key+'/'+role,display+' — '+rosterEffectRoles[role],codes,isDmgLimit?[name+' — '+rosterEffectRoles[role]]:[]);
      }
    }
  }
  return {byKey,byLabel,byUnit,options:[...byKey].sort(([a,labelA],[b,labelB])=>labelA.localeCompare(labelB,'en',{numeric:true})||a.localeCompare(b,'en'))};
}
let rosterEffectIndex;
function rosterEffectFacet(rows,params,archive=effectsGuideArchive){
  const index=archive===effectsGuideArchive?(rosterEffectIndex??=buildRosterEffectIndex(archive)):buildRosterEffectIndex(archive);
  const {byKey,byLabel,byUnit,options}=index;
  const raw=String(params.get('effect')??'').trim().slice(0,180);
  const normalized=rosterEffectLabelKey(raw);
  const named=byLabel.get(normalized);
  const value=byKey.has(normalized)?normalized:named?.size===1?[...named][0]:raw;
  const inputValue=byKey.get(value)||raw;
  const present=new Set();
  for(const row of rows)for(const key of byUnit.get(rosterEffectUnitId(row))||[])present.add(key);
  return {key:'effect',label:'Kit effect',options:options.filter(([key])=>present.has(key)||key===value),
    value,inputValue,match:row=>[...(byUnit.get(rosterEffectUnitId(row))||[])],
    unmatched:Boolean(raw&&!byKey.has(value))};
}
