// Only effects the player has selected (or the chosen move automatically gets).
// This is a report, not a second stacking engine.
function damageAttackerChipKind(label,key=''){
  const text=label.replace(/[−–]/g,'-');
  if(/\b(?:remov(?:e|es)|seal(?:s)?|nullif(?:y|ies)|dispel(?:s)?)\b/i.test(text))return 'other';
  if(/\b(?:courage|reraise|re-raise)\b/i.test(text))return 'survival';
  if(key.endsWith('-pen')||/\b(?:penetration|piercing rate|pen)\b/i.test(text))return 'penetration';
  if(['uar','aar','physical-dr','magic-dr','damage-reduction'].includes(key)||
      /\b(?:fire|ice|wind|earth|lightning|water|light|dark|slash|pierce|strike|missile|magic|unit|area|elemental|(?:all )?elements?)\s+(?:attack\s+)?res(?:istance)?\b|\b(?:physical|magic)\s+(?:dmg|damage)\s+reduction\b/i.test(text))return 'resistance';
  if(['atk','mag'].includes(key)||/\b(?:atk|mag|attack power|magic power)\b/i.test(text))return 'power';
  return 'other';
}

function damageAttackerChips({kitRows=[],scenario=null,effects=null}={}){
  const explicit=effects??scenario?.effects;
  const rows=explicit??[...(scenario?.rows??[]).map(row=>({
    key:row.key,label:row.label,amount:row.delta,unit:row.key.endsWith('-pen')?' pts':'',applies:row.delta!==null
  })),...(scenario?.notes??[])];
  const fromKit=kitRows.map(row=>({label:row.label,source:row.skillName,scope:row.scope,
    key:row.attackSetup?.key,applies:row.applies??Boolean(row.attackSetup),layer:'kit'}));
  const out=new Map();
  const normalize=label=>label.toLowerCase().replace(/[−–]/g,'-').replace(/[^a-z0-9+%.-]+/g,'');
  for(const entry of [...fromKit,...rows]){
    const row=typeof entry==='string'?{label:entry}:entry;
    if(typeof row?.label!=='string')continue;
    const raw=row.label.trim();
    if(!raw)continue;
    const first=raw.split(' · ');
    const short=first[0].replace(/\s+\(([+−-]\d+(?:\.\d+)?%?)\)$/, ' $1');
    const numeric=Number.isFinite(row.amount)&&!/[+−-]\d/.test(short)?
      ' '+(row.amount>=0?'+':'−')+Math.abs(row.amount)+(row.unit==='%'?'%':''):'';
    const label=short+numeric,kind=damageAttackerChipKind(label,row.key);
    const k=normalize(label);
    const source=[row.source,first.slice(1).join(' · '),row.scope].filter(Boolean).join(' · ');
    const extra=row.applies===false?'Selected or listed; not added to current-hit math':'';
    const known=out.get(k);
    if(known){
      if(source&&!known.sources.includes(source))known.sources.push(source);
      if(!extra)known.referenceOnly=false;
    }else out.set(k,{label,kind,sources:source?[source]:[],referenceOnly:Boolean(extra)});
  }
  const rank={power:0,penetration:1,resistance:2,survival:3,other:4};
  return [...out.values()].sort((a,b)=>rank[a.kind]-rank[b.kind]||a.label.localeCompare(b.label,'en'));
}

function renderDamageAttackerEffects(anchor,data){
  if(!anchor?.parentElement)return;
  const chips=damageAttackerChips(data);
  let report=anchor.parentElement.querySelector('[data-damage-attacker-chips]');
  if(!report&&!chips.length)return;
  const make=(tag,value)=>{const el=document.createElement(tag);if(value)el.textContent=value;return el;};
  if(!report){
    report=make('section');report.dataset.damageAttackerChips='';
    report.className='damage-attacker-chip-report';
    report.setAttribute('aria-label','Active attacker effects');
    anchor.before(report);
  }
  report.hidden=!chips.length;
  const version=JSON.stringify(chips);
  if(report.dataset.chipVersion===version)return;
  report.dataset.chipVersion=version;
  const wasOpen=report.querySelector('details')?.open??false;
  report.replaceChildren();
  if(!chips.length)return;
  const list=entries=>{
    const ul=make('ul');
    ul.className='damage-attacker-chip-list';
    for(const chip of entries){
      const li=make('li',chip.label);
      li.className='damage-attacker-chip';
      li.dataset.kind=chip.kind;
      if(chip.referenceOnly){
        const note=make('small','Not in damage math');
        li.dataset.reference='';
        li.append(note);
      }
      if(chip.sources.length)li.title=chip.sources.join(' / ');
      ul.append(li);
    }
    return ul;
  };
  report.append(make('h3','Active attacker effects'));
  const key=chips.filter(chip=>chip.kind!=='other'),extra=chips.filter(chip=>chip.kind==='other');
  if(key.length)report.append(list(key));
  if(extra.length){
    const more=make('details');more.className='damage-attacker-more';more.open=wasOpen;
    more.append(make('summary','More effects ('+extra.length+')'),list(extra));report.append(more);
  }
}
