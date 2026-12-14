(() => {
  const dialog=document.getElementById('formation-active-buff-dialog');
  const report=document.querySelector('.party-stats-dialog');
  if(!dialog||!report||typeof dialog.showModal!=='function')return;
  const get=key=>dialog.querySelector('[data-active-buff-'+key+']');
  const status=get('status'), search=get('search'), list=get('options'), more=get('more');
  const selected=get('selected'), add=get('add'), panel=get('chooser'), active=get('report');
  const targets=new Map(), liveSelections=new Map();
  let catalog,loading,unit,origin,chosen=new Set(),limit=36,revision=0;
  const num=new Intl.NumberFormat('en-US',{maximumFractionDigits:2});
  const signed=value=>(value<0?'−':'+')+num.format(Math.abs(value));
  const create=(tag,content)=>{const el=document.createElement(tag);if(content!=null)el.textContent=content;return el;};
  const scenarioSearch=()=>dialog.dataset.formationBuffSearch||location.search;
  const key=context=>formationBuffStorageKey(scenarioSearch(),formationBuffUnitKey(context));
  const savedFor=context=>{
    if(liveSelections.has(key(context)))return liveSelections.get(key(context));
    try{
      const saved=JSON.parse(localStorage.getItem(key(context))||'[]');
      if(Array.isArray(saved))return new Set(saved.filter(x=>typeof x==='string').slice(0,100));
    }catch{}
    return new Set();
  };
  const ownOptions=new Map();
  const available=context=>{
    if(!catalog||!context?.unit)return [];
    const k=context.unit;
    if(!ownOptions.has(k))ownOptions.set(k,formationMainJobBuffs(catalog,context));
    return ownOptions.get(k);
  };
  const isActive=formationBuffIsActive;
  const contexts=()=>[...document.querySelectorAll('[data-formation-buff-context]')]
    .filter(el=>!el.closest('[data-party-formation-card][hidden]'))
    .map(el=>JSON.parse(el.dataset.formationBuffContext));
  const targetKey=(context,row)=>key(context)+':target:'+row.id;
  const targetFor=(context,row)=>{
    const name=targetKey(context,row);
    if(targets.has(name))return targets.get(name);
    try{const raw=localStorage.getItem(name);return raw?JSON.parse(raw):null;}catch{return null;}
  };
  function saveTarget(row,target,context=unit){
    const name=targetKey(context,row);
    targets.set(name,target);
    try{localStorage.setItem(name,JSON.stringify(target));}catch{}
  }
  const applied=(recipient,formation)=>formationBuffApplied({recipient,formation,
    options:available,selected:savedFor,targetFor});
  const projection=(context,formation)=>formationActiveBuffProjection(
    applied(context,formation).map(({row})=>row),context.basic,context.current);
  const value=(n,unit)=>num.format(n)+(unit==='%'?'%':'');
  function renderProjection(target,rows){
    if(!target)return;
    target.hidden=!rows.length;
    target.replaceChildren();
    if(!rows.length)return;
    target.append(create('h3','With active buffs'));
    const list=create('ul');
    for(const row of rows){
      const item=create('li');
      const line=Number.isFinite(row.after)
        ?value(row.before,row.unit)+' → '+value(row.after,row.unit)+' ('+signed(row.delta)+(row.unit==='%'?' pts':'')+')'
        :row.overlap?'Overlapping buffs · stacking not verified':'Base or unbuffed total unavailable';
      item.append(create('strong',row.label),create('span',line));
      list.append(item);
    }
    target.append(list);
  }
  function renderTotals(container,selector,cell,rows){
    for(const stat of container.querySelectorAll(selector)){
      const target=stat.querySelector(cell);
      if(!target)continue;
      const old=target.querySelector('.formation-active-total');
      const row=rows.get(stat.dataset.statKey||stat.dataset.statDetailRow);
      if(!row||row.delta===0){old?.remove();continue;}
      const total=old||create('span');
      total.className='formation-active-total';
      total.textContent='→ '+value(row.after,row.unit);
      total.title='With active buffs ('+signed(row.delta)+')';
      total.setAttribute('aria-label','With active buffs: '+value(row.after,row.unit));
      if(!old)target.append(total);
    }
  }
  function renderPiercingProvenance(context,formation){
    const entries=applied(context,formation);
    const standing=entries.map(({row})=>({...row,stats:row.stats.filter(formationActiveBuffIsStanding)}));
    const totals=new Map(formationActiveBuffProjection(standing,context.basic,context.current).map(row=>[row.key,row]));
    for(const el of report.querySelectorAll('[data-piercing-active]')){
      const key=el.closest('[data-stat-detail-row]').dataset.statDetailRow;
      const selected=entries.flatMap(({row,caster})=>row.stats.filter(stat=>stat.key===key)
        .map(stat=>({stat,source:caster.label+' · '+row.name})));
      el.hidden=!selected.length;el.replaceChildren();
      if(!selected.length)continue;
      const heading=create('p');heading.append(create('strong','Selected temporary sources'));
      const list=create('ul');
      for(const {stat,source} of selected){
        const item=create('li');
        item.append(create('span',source),create('b',signed(stat.amount)+'%'));
        if(!formationActiveBuffIsStanding(stat))item.append(create('small',stat.context||'Not included in standing forecast'));
        list.append(item);
      }
      el.append(heading,list);
      const total=totals.get(key);
      if(Number.isFinite(total?.after))
        el.append(create('p','With standing buffs: '+num.format(total.after)+'% raw · '+num.format(Math.min(100,Math.max(0,total.after)))+'% effective'));
      else if(total)
        el.append(create('p',total.overlap?'Standing overlap not verified; no combined total.':'Standing base unavailable; no combined total.'));
    }
  }
  function renderApplied(){
    const formation=contexts();
    if(catalog&&(!dialog.hasAttribute('data-calculator-buff-dialog')||dialog.dataset.formationBuffSearch)){
      const snapshots=formation.flatMap(context=>{
        const appliedRows=applied(context,formation);
        if(!appliedRows.length)return [];
        const entries=appliedRows.map(({row})=>row);
        const standing=entries.map(entry=>({...entry,stats:entry.stats.filter(formationActiveBuffIsStanding)}));
        const rows=formationActiveBuffProjection(standing,context.basic,context.current)
          .map(({key,label,delta})=>({key,label,delta,skills:[...new Set(standing.flatMap(entry=>
            entry.stats.some(stat=>stat.key===key)?entry.aliases||[]:[]))]}));
        const abilities=[...new Set(entries.map(row=>row.name))];
        const limited=entries.some(entry=>entry.notes.length||entry.stats.some(row=>!formationActiveBuffIsStanding(row)))||rows.some(row=>row.delta===null);
        const effects=appliedRows.flatMap(({row,caster})=>{
          const source=caster.label+' · '+row.name;
          return [...row.stats.map(stat=>({label:stat.label,key:stat.key,amount:stat.amount,
            unit:stat.unit,source,scope:stat.context||row.scope,
            applies:formationActiveBuffIsStanding(stat)})),
          ...row.notes.map(label=>({label,source,scope:row.scope,
            applies:!row.stats.some(stat=>stat.attackOnly)&&!/conditional|chance|this attack only/i.test(label)}))];
        });
        return [{unit:context.unit,slot:context.slot,rows,abilities,limited,effects}];
      });
      formationBuffScenarioSnapshot(localStorage,scenarioSearch(),snapshots);
      document.dispatchEvent(new CustomEvent('formation-buffs-projected',{detail:{search:scenarioSearch()}}));
    }
    const button=report.querySelector('[data-formation-active-buffs]');
    const summary=report.querySelector('[data-formation-buff-summary]');
    if(button&&summary){
      const context=JSON.parse(button.dataset.formationActiveBuffs);
      const rows=projection(context,formation);
      renderProjection(summary,rows);
      renderPiercingProvenance(context,formation);
      renderTotals(report,'[data-stat-detail-row]','.stats-sheet-total',
        new Map(rows.filter(row=>Number.isFinite(row.after)).map(row=>[row.key,row])));
    }
    for(const head of document.querySelectorAll('[data-formation-buff-context]')){
      const context=JSON.parse(head.dataset.formationBuffContext);
      const card=head.closest('[data-party-formation-card]');
      if(!card)continue;
      const rows=new Map(projection(context,formation).filter(row=>Number.isFinite(row.after)).map(row=>[row.key,row]));
      renderTotals(card,'[data-stat-key]','dd',rows);
    }
  }
  function syncApplied(){
    renderApplied();
    if(!catalog&&[...document.querySelectorAll('[data-formation-buff-context]')].some(el=>
      savedFor(JSON.parse(el.dataset.formationBuffContext)).size)){
      lookup().then(renderApplied).catch(()=>{});
    }
  }
  const lookup=()=>{
    if(!loading)loading=fetch('/formation-buff-catalog.v7.json',{headers:{Accept:'application/json'}}).then(async response=>{
      if(!response.ok)throw Error('Buff catalogue unavailable');
      const rows=await response.json();
      if(!Array.isArray(rows))throw Error('Invalid buff catalogue');
      catalog=rows.filter(row=>typeof row.id==='string'&&typeof row.name==='string').map(row=>({...row,
        searchText:[row.name,row.source,row.scope,...(row.jobs||[]).map(j=>j.name),...(row.stats||[]).map(x=>x.label),...(row.notes||[])].join(' ').normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase()
      }));
      return catalog;
    }).catch(error=>{loading=null;throw error;});
    return loading;
  };
  function currentRow(entry,caster){
    const outer=create('li'),name=create('div'), words=create('div');
    words.append(create('strong',entry.name));
    const scope=[caster?'From '+caster.label+' · Unit '+caster.slot:null,entry.scope,entry.duration?entry.duration+' '+(entry.duration===1?'turn':'turns'):''].filter(Boolean);
    if(scope.length)words.append(create('small',scope.join(' · ')));
    name.className='formation-active-buff-row';name.append(words);
    outer.append(name);
    return {outer,name};
  }
  function saveSelections(context,next){
    const storageKey=key(context);
    liveSelections.set(storageKey,next);
    try{
      if(next.size)localStorage.setItem(storageKey,JSON.stringify([...next]));
      else localStorage.removeItem(storageKey);
    }catch{}
    return next;
  }
  function set(row,on){
    chosen=saveSelections(unit,formationBuffChangeSelection(chosen,[row],on));
    renderActive();renderApplied();
  }
  function renderEffects(row,context){
    const effects=create('ul');
    for(const stat of formationActiveBuffDelta(row,context?.basic||{})){
      if(!Number.isFinite(stat.amount))continue;
      let detail=stat.label+' '+signed(stat.amount)+(stat.unit==='%'?'%':'');
      if(stat.overlap)detail+=' · Overlapping effects not totaled';
      else if(stat.basis==='base-percent'&&Number.isFinite(stat.delta))detail+=' → '+signed(stat.delta)+' '+stat.label+' (Basic '+num.format(stat.base)+')';
      else if(stat.basis==='base-percent'&&context)detail+=' · Basic stat unavailable';
      if(stat.duration&&stat.duration!==row.duration)detail+=' · '+stat.duration+' '+(stat.duration===1?'turn':'turns');
      if(stat.context)detail+=' · '+stat.context;
      effects.append(create('li',detail));
    }
    for(const note of row.notes||[])effects.append(create('li',note));
    return effects.childElementCount?effects:null;
  }
  function renderActive(){
    const formation=contexts();
    const allApplied=applied(unit,formation);
    const ownKey=formationBuffUnitKey(unit);
    const incoming=allApplied.filter(({caster})=>formationBuffUnitKey(caster)!==ownKey);
    renderProjection(get('projection'),projection(unit,formation));
    const rows=available(unit).filter(row=>isActive(row,chosen));
    selected.replaceChildren();
    for(const row of rows){
      const {outer,name}=currentRow(row);
      const remove=create('button','Remove');
      remove.type='button';remove.className='button client-enamel';
      remove.setAttribute('aria-label','Remove '+row.name);
      remove.addEventListener('click',()=>{set(row,false);(selected.querySelector('button')||add).focus();});
      name.append(remove);
      let effectContext=allApplied.some(entry=>entry.row===row&&formationBuffUnitKey(entry.caster)===ownKey)?unit:null;
      if(row.singleAlly){
        const eligible=formationBuffRecipients(row,unit,formation);
        const target=formationBuffSingleTarget(row,unit,eligible,targetFor(unit,row));
        const selectedTarget=eligible.find(context=>formationBuffUnitKey(context)===target);
        const label=create('label','Recipient '), select=create('select');
        select.setAttribute('aria-label',row.name+' recipient');
        if(!selectedTarget){const none=create('option','Choose a recipient');none.value='';none.disabled=true;select.append(none);}
        for(const context of eligible){
          const option=create('option',context.label+' · Unit '+context.slot);
          option.value=formationBuffUnitKey(context);select.append(option);
        }
        select.value=selectedTarget?target:'';
        select.disabled=!eligible.length;
        select.addEventListener('change',()=>{
          saveTarget(row,select.value);renderActive();renderApplied();
          [...selected.querySelectorAll('select')].find(el=>el.getAttribute('aria-label')===row.name+' recipient')?.focus();
        });
        effectContext=selectedTarget;
        label.append(select);outer.append(label);
      }
      else if(row.scope!=='Self'){
        const eligible=formationBuffRecipients(row,unit,formation);
        const stored=targetFor(unit,row);
        const enabled=new Set(Array.isArray(stored)?stored:eligible.map(formationBuffUnitKey));
        const group=create('fieldset'), legend=create('legend','Recipients in range');
        group.append(legend);
        for(const context of eligible){
          const recipient=formationBuffUnitKey(context), text=context.label+' · Unit '+context.slot;
          const label=create('label'),input=create('input');
          input.type='checkbox';input.checked=enabled.has(recipient);
          input.addEventListener('change',()=>{
            if(input.checked)enabled.add(recipient);else enabled.delete(recipient);
            saveTarget(row,[...enabled]);renderApplied();
            renderProjection(get('projection'),projection(unit,contexts()));
          });
          label.append(input,document.createTextNode(' '+text));group.append(label);
        }
        if(!eligible.length)group.append(create('span','No eligible allies in this formation.'));
        outer.append(group);
      }
      const effects=renderEffects(row,effectContext);
      if(effects)outer.append(effects);
      selected.append(outer);
    }
    for(const {row,caster} of incoming){
      const {outer}=currentRow(row,caster);
      const effects=renderEffects(row,unit);
      if(effects)outer.append(effects);
      selected.append(outer);
    }
    const activeCount=rows.length+incoming.length;
    if(!activeCount)selected.append(create('li',catalog?'No active buffs. Choose Add buffs to turn on one of this unit’s buffs.':'Loading buff choices…'));
    add.textContent=panel.hidden?'Add buffs'+(activeCount?' ('+activeCount+' active)':''):'View active buffs'+(activeCount?' ('+activeCount+')':'');
  }
  function renderChoices(){
    const terms=search.value.trim().normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().split(/\s+/).filter(Boolean);
    const rows=available(unit).filter(row=>terms.every(term=>row.searchText.includes(term)));
    const fragment=document.createDocumentFragment();
    for(const row of rows.slice(0,limit)){
      const {outer,name}=currentRow(row);
      const button=create('button',isActive(row,chosen)?'Active':'Add');
      button.className='button client-enamel';button.type='button';
      const sync=()=>{
        const on=isActive(row,chosen);
        button.textContent=on?'Active':'Add';button.setAttribute('aria-pressed',String(on));
      };
      button.setAttribute('aria-label',row.name+' buff');
      sync();button.addEventListener('click',()=>{set(row,!isActive(row,chosen));sync();});
      name.append(button);
      const lines=(row.stats||[]).map(stat=>stat.label+' '+signed(stat.amount)+(stat.unit==='%'?'%':'')+(stat.context?' · '+stat.context:''));
      if((row.notes||[]).length)lines.push(...row.notes);
      if(lines.length)outer.append(create('p',lines.join(' · ')));
      fragment.append(outer);
    }
    if(!rows.length)fragment.append(create('li',catalog?(available(unit).length?'No effects match. Try a stat or ability name.':'No main-job or Limit Break buffs are recorded for this unit.'):'Loading buff choices…'));
    list.replaceChildren(fragment);
    more.hidden=rows.length<=limit;
    more.textContent='Show more ('+Math.min(limit,rows.length)+' of '+rows.length+')';
  }
  function choose(open){
    panel.hidden=!open;active.hidden=open;add.setAttribute('aria-expanded',String(open));
    if(open){renderChoices();search.focus();}
    else add.focus();
    renderActive();
  }
  report.addEventListener('click',async event=>{
    const button=event.target.closest('[data-formation-active-buffs]');
    if(!button)return;
    try{unit=JSON.parse(button.dataset.formationActiveBuffs);}catch{return;}
    if(!unit?.unit)return;
    origin=button;
    const expected=++revision;
    chosen=savedFor(unit);
    search.value='';limit=36;
    get('unit').textContent=unit.label+' · Unit '+unit.slot;
    status.textContent=catalog?'':'Loading buff catalogue…';
    panel.hidden=true;active.hidden=false;add.setAttribute('aria-expanded','false');
    renderActive();dialog.showModal();
    try{
      await lookup();
      if(expected!==revision||!dialog.open)return;
      status.textContent='';renderActive();renderApplied();if(!panel.hidden)renderChoices();
    }catch{
      if(expected!==revision||!dialog.open)return;
      status.textContent='Couldn’t load the buffs. Close this window and try again.';
      selected.replaceChildren();
      list.replaceChildren();
    }
  });
  add.addEventListener('click',()=>choose(panel.hidden));
  search.addEventListener('input',()=>{limit=36;renderChoices();});
  more.addEventListener('click',()=>{
    const firstNew=limit;limit+=36;renderChoices();
    (list.querySelectorAll('button')[firstNew]||search).focus();
  });
  const partyDialog=document.getElementById('formation-party-buff-dialog');
  if(partyDialog){
    const list=partyDialog.querySelector('[data-party-buff-list]');
    const count=partyDialog.querySelector('[data-party-buff-status]');
    const allOn=partyDialog.querySelector('[data-party-buff-all="on"]');
    const allOff=partyDialog.querySelector('[data-party-buff-all="off"]');
    const activatable=(row,caster,formation)=>row.scope==='Self'||formationBuffRecipients(row,caster,formation).length>0;
    const choiceLabel=context=>context.label+' · Unit '+context.slot;
    const rowKey=(caster,row)=>formationBuffUnitKey(caster)+':'+row.id;
    let opener, currentScope='', renderStatus=()=>{};
    function recipientOptions(row,caster,formation,id){
      const eligible=formationBuffRecipients(row,caster,formation);
      if(!eligible.length)return create('small','No eligible recipients in this party.');
      const stored=targetFor(caster,row);
      const detail=create('details');
      detail.dataset.partyBuffRecipient=id;
      const heading=create('summary',''), keyOf=formationBuffUnitKey;
      detail.append(heading);
      if(row.singleAlly){
        const control=create('select');
        control.setAttribute('aria-label',row.name+' recipient for '+choiceLabel(caster));
        for(const context of eligible){
          const option=create('option',choiceLabel(context));option.value=keyOf(context);control.append(option);
        }
        const chosenTarget=formationBuffSingleTarget(row,caster,eligible,stored);
        if(!eligible.some(context=>keyOf(context)===chosenTarget)){
          const blank=create('option','Choose a recipient');blank.value='';blank.disabled=true;control.prepend(blank);
        }
        control.value=eligible.some(context=>keyOf(context)===chosenTarget)?chosenTarget:'';
        const describe=()=>{heading.textContent='Recipient: '+(control.selectedOptions[0]?.textContent||'Not set');};
        control.addEventListener('change',()=>{saveTarget(row,control.value,caster);describe();renderApplied();});
        describe();detail.append(control);
      }else{
        const enabled=new Set(Array.isArray(stored)?stored:eligible.map(keyOf));
        const describe=()=>{heading.textContent='Recipients in range: '+eligible.filter(context=>enabled.has(keyOf(context))).length+'/'+eligible.length;};
        for(const context of eligible){
          const label=create('label'), input=create('input');
          input.type='checkbox';input.checked=enabled.has(keyOf(context));
          input.addEventListener('change',()=>{
            if(input.checked)enabled.add(keyOf(context));else enabled.delete(keyOf(context));
            saveTarget(row,[...enabled],caster);describe();renderApplied();
          });
          label.append(input,document.createTextNode(choiceLabel(context)));detail.append(label);
        }
        describe();
      }
      return detail;
    }
    function drawParty(){
      currentScope=formationBuffScope(scenarioSearch());
      const formation=contexts();
      list.replaceChildren();
      renderStatus=()=>{allOn.disabled=true;allOff.disabled=true;};
      renderStatus();
      if(!catalog){count.textContent='Loading buffs…';return;}
      const rows=[];
      for(const caster of formation){
        const section=create('section');
        section.className='party-buff-unit';
        section.append(create('h3',choiceLabel(caster)));
        const options=available(caster);
        for(const [title,group] of [['Party buffs',options.filter(row=>row.scope!=='Self')],['Self buffs',options.filter(row=>row.scope==='Self')]]){
          if(!group.length)continue;
          const heading=create('h4',title), items=create('ul');
          items.className='formation-active-buff-list';
          for(const row of group){
            const {outer,name}=currentRow(row);
            const id=rowKey(caster,row);
            const button=create('button','Off');
            const eligible=activatable(row,caster,formation);
            button.type='button';button.className='button client-enamel';
            button.dataset.partyBuffToggle=id;
            button.setAttribute('aria-label',row.name+' · '+row.scope+' · '+choiceLabel(caster));
            button.addEventListener('click',()=>{
              if(currentScope!==formationBuffScope(scenarioSearch())){drawParty();return;}
              const state=savedFor(caster);
              saveSelections(caster,formationBuffChangeSelection(state,[row],!isActive(row,state)));
              renderStatus();renderApplied();
            });
            name.append(button);
            const lines=[...row.stats.map(stat=>stat.label+' '+signed(stat.amount)+(stat.unit==='%'?'%':'')+
              (stat.context?' · '+stat.context:'')),...row.notes];
            if(lines.length)outer.append(create('p',lines.join(' · ')));
            if(row.scope!=='Self')outer.append(recipientOptions(row,caster,formation,id));
            rows.push({caster,row,button,eligible});items.append(outer);
          }
          section.append(heading,items);
        }
        if(!options.length)section.append(create('p','No main-job or Limit Break buffs recorded.'));
        list.append(section);
      }
      renderStatus=()=>{
        let active=0,ready=0,inactive=0;
        const selections=new Map(formation.map(caster=>[caster,savedFor(caster)]));
        for(const {caster,row,button,eligible} of rows){
          const on=isActive(row,selections.get(caster));
          active+=Number(on);ready+=Number(eligible);inactive+=Number(eligible&&!on);
          button.textContent=on?'On':'Off';
          button.setAttribute('aria-pressed',String(on));
          button.disabled=!eligible&&!on;
        }
        allOn.disabled=!inactive;allOff.disabled=!active;
        count.textContent=!formation.length?'Add a unit to see its buffs.':!rows.length?'No buffs recorded for this party.':
          active+' active · '+ready+' available'+(ready<rows.length?' · '+(rows.length-ready)+' without a recipient':'');
      };
      renderStatus();
    }
    function applyAll(on,source){
      if(currentScope!==formationBuffScope(scenarioSearch())){drawParty();return;}
      const formation=contexts();
      for(const caster of formation){
        const rows=available(caster).filter(row=>!on||activatable(row,caster,formation));
        if(rows.length)saveSelections(caster,formationBuffChangeSelection(savedFor(caster),rows,on));
      }
      renderStatus();renderApplied();
      if(source.disabled)(on?allOff:allOn).focus();
    }
    allOn.addEventListener('click',()=>applyAll(true,allOn));
    allOff.addEventListener('click',()=>applyAll(false,allOff));
    document.addEventListener('click',async event=>{
      const button=event.target.closest('[data-party-buffs-open]');
      if(!button||partyDialog.open)return;
      opener=button;
      drawParty();partyDialog.showModal();
      try{
        await lookup();
        if(partyDialog.open){drawParty();renderApplied();}
      }catch{
        if(partyDialog.open)count.textContent='Couldn’t load buffs. Close and reopen this window to retry.';
      }
    });
    partyDialog.addEventListener('close',()=>opener?.focus());
    document.addEventListener('formation-stats-rendered',()=>{if(partyDialog.open)drawParty();});
    window.addEventListener('storage',event=>{
      if(partyDialog.open&&event.key?.startsWith('visions-workshop:active-buffs:v2:')&&!event.key.endsWith('#forecast')){
        liveSelections.clear();targets.clear();drawParty();
      }
    });
  }
  document.addEventListener('formation-stats-rendered',syncApplied);
  window.addEventListener('storage',event=>{
    if(!event.key?.startsWith('visions-workshop:active-buffs:v2:')||event.key.endsWith('#forecast'))return;
    liveSelections.clear();targets.clear();
    if(dialog.open&&unit){chosen=savedFor(unit);renderActive();if(!panel.hidden)renderChoices();}
    syncApplied();
  });
  syncApplied();
  dialog.addEventListener('close',()=>{revision++;origin?.focus();});
})();
