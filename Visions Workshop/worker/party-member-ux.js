// A shared preference stores filters, not search text, loadout, or eligibility.
const partyPickerFilterStorage='visions-workshop.formation-picker-filters.v1';
const partyPickerFilterFamily=key=>['card1','card2'].includes(key)?'cards':
  ['gear1','gear2','gear3'].includes(key)?'gear':key==='esper'?'esper':key==='unit'?'unit':'';
const partyPickerGearLocal=new Set(['category','subtype','upgrade','scope']);
function partyPickerFiltersFor(store,key,reference=''){
  const family=partyPickerFilterFamily(key);
  const rows=name=>Array.isArray(store?.[name])?store[name].filter(pair=>Array.isArray(pair)&&pair.length===2&&pair.every(value=>typeof value==='string')):[];
  if(!Object.hasOwn(store||{},family)){
    return [...new URLSearchParams(reference)].filter(([name])=>!['q','layout','tab','vc-fit'].includes(name)&&
      (family!=='gear'||!partyPickerGearLocal.has(name)));
  }
  return family==='gear'?[...rows(family),...rows(key==='gear3'?'tmr':'gearOrdinary')]:rows(family);
}
function partyPickerSaveFilters(store,key,pairs){
  const family=partyPickerFilterFamily(key);
  if(!family)return store;
  if(family!=='gear')return {...store,[family]:pairs};
  const tmr=key==='gear3';
  return {...store,gear:pairs.filter(([name])=>!partyPickerGearLocal.has(name)),
    [tmr?'tmr':'gearOrdinary']:pairs.filter(([name])=>partyPickerGearLocal.has(name)&&(!tmr||name!=='category'))};
}
function partyPickerSelectFilter(input,value,fallback=''){
  return input.tagName==='SELECT'&&input.options&&![...input.options].some(option=>option.value===value&&!option.disabled)?fallback:value;
}

/* Party member pickers enhance the native GET form; selections still use its existing live preview. */
{
  const form=document.querySelector('[data-party-form]');
  const dialog=document.querySelector('.party-pick-dialog');
  if(form&&dialog&&typeof dialog.showModal==='function'&&typeof AbortController==='function'){
    const field=(n,key)=>form.elements.namedItem(n==='1'?key:'p'+n+'-'+key);
    const query=dialog.querySelector('[data-party-pick-query]'),results=dialog.querySelector('[data-party-pick-grid]');
    const status=dialog.querySelector('[data-party-pick-status]'),prev=dialog.querySelector('[data-party-pick-prev]'),next=dialog.querySelector('[data-party-pick-next]');
    const reset=dialog.querySelector('[data-party-pick-reset]');
    const searchLabel=dialog.querySelector('[data-party-pick-search-label]');
    const equippedJump=dialog.querySelector('[data-party-pick-current]');
    const pageLabel=dialog.querySelector('[data-party-pick-page]');
    const equippedPanel=dialog.querySelector('[data-party-equipped-stats]');
    const equippedBody=equippedPanel?.querySelector('[data-party-equipped-item-body]');
    const paintEquipped=(encoded,source)=>{
      if(!equippedPanel||!equippedBody)return;
      let item=null;
      try{item=JSON.parse(encoded||'null');}catch{}
      const visible=Boolean(item?.name&&Array.isArray(item.stats));
      equippedPanel.hidden=!visible;
      dialog.toggleAttribute('data-has-equipped-stats',visible);
      equippedBody.replaceChildren();
      if(!visible)return;
      equippedPanel.querySelector('h3').textContent=item.title||'Equipped item';
      const title=document.createElement('p');title.className='party-equipped-name';title.textContent=item.name;
      if(item.art?.startsWith('/art/')){
        const image=document.createElement('img');image.src=item.art;image.alt='';image.width=52;image.height=52;title.prepend(image);
      }
      equippedBody.append(title);
      const {partyPick:key,partySlot:n}=source.dataset;
      const shortcut={
        esper:{control:'[data-party-board]',target:'.party-board-dialog',label:'Ability Board'},
        gear3:{control:'[data-party-truststones]',target:'.party-truststones-dialog',label:'Truststones'}
      }[key];
      if(shortcut){
        const editor=form.querySelector('[data-party-member="'+n+'"]')?.querySelector(shortcut.control);
        const editorDialog=document.querySelector(shortcut.target);
        if(editor&&!editor.disabled&&editorDialog){
          const open=document.createElement('button');
          open.type='button';open.className='button client-enamel party-equipped-shortcut';
          open.setAttribute('aria-haspopup','dialog');open.textContent=shortcut.label;
          open.addEventListener('click',()=>{
            if(!dialog.open||editor.disabled||editorDialog.open)return;
            const visibleSlot=()=>document.querySelector('[data-party-formation-edit="'+n+'"][data-party-formation-field="'+key+'"]');
            editorDialog.addEventListener('close',()=>requestAnimationFrame(()=>{
              const returnTo=visibleSlot();
              (returnTo?.getClientRects().length?returnTo:source)?.focus({preventScroll:true});
            }),{once:true});
            dialog.close();editor.click();
          });
          equippedBody.append(open);
        }
      }
      const reference=item.reference;
      if(reference?.label&&/^\/(?:pages|equipment|espers|vision-cards)\/[a-zA-Z0-9_-]+$/.test(reference.href||'')){
        const link=document.createElement('a');
        link.className='button client-enamel party-equipped-shortcut';
        link.href=reference.href;
        link.target='_blank';link.rel='noopener';
        link.textContent=reference.label;
        link.setAttribute('aria-label',reference.label+' for '+item.name+' (opens in a new tab)');
        equippedBody.append(link);
      }
      if(item.targetingLink?.startsWith('/equipment/')){
        const targeting=document.createElement('a');targeting.href=item.targetingLink;
        targeting.target='_blank';targeting.rel='noopener';
        targeting.textContent='Ability targeting';equippedBody.append(targeting);
      }
      if(item.variant){
        const variant=document.createElement('p');variant.className='party-equipped-variant';variant.textContent=item.variant;
        equippedBody.append(variant);
      }
      const stats=document.createElement('dl');
      for(const [label,value] of item.stats){
        const line=document.createElement('div'),name=document.createElement('dt'),amount=document.createElement('dd');
        name.textContent=label;amount.textContent=value.toLocaleString('en-US');line.append(name,amount);stats.append(line);
      }
      if(!item.stats.length){
        const none=document.createElement('p');none.textContent='No recorded stat bonuses.';equippedBody.append(none);
      }else equippedBody.append(stats);
      const targets=names=>{
        const wrap=document.createElement('div');wrap.className='party-equipped-targets';
        for(const name of names){const tag=document.createElement('span');tag.textContent=name;wrap.append(tag);}
        return wrap;
      };
      const partyGroups=entries=>{
        const groups=new Map();
        for(const row of entries){
          const jobs=[...new Set(row.jobs||[])].sort((a,b)=>a.localeCompare(b,'en'));
          const key=JSON.stringify(jobs);
          if(!groups.has(key))groups.set(key,{jobs,rows:[]});
          groups.get(key).rows.push(row);
        }
        const hasMode=entries.some(row=>row.mode);
        const fragment=document.createDocumentFragment();
        for(const {jobs,rows} of groups.values()){
          const group=document.createElement('div');group.className='party-equipped-party-group';
          if(jobs.length){
            const heading=document.createElement('h5');heading.textContent='Eligible jobs';
            const tags=targets(jobs);tags.dataset.partyAbilityJobs='';
            group.append(heading,tags);
          }else if(groups.size>1){
            const heading=document.createElement('h5');heading.textContent='No job restriction';group.append(heading);
          }
          const table=document.createElement('table');table.className='party-equipped-party-table';
          table.setAttribute('aria-label','Party ability effects');
          if(hasMode){
            const header=table.createTHead().insertRow();
            for(const [label,cls] of [['Effect',''],['Mode','party-equipped-mode']]){
              const th=document.createElement('th');th.scope='col';th.className=cls;th.textContent=label;header.append(th);
            }
          }
          const body=table.createTBody();
          for(const row of rows){
            const tr=body.insertRow(), effect=tr.insertCell();effect.textContent=row.line;
            if(row.tags?.length)effect.append(targets(row.tags));
            if(hasMode){
              const mode=tr.insertCell();mode.className='party-equipped-mode';mode.textContent=row.mode||'—';
              if(!row.mode)mode.setAttribute('aria-label','No mode restriction');
            }
          }
          group.append(table);fragment.append(group);
        }
        return fragment;
      };
      for(const [heading,entries,note] of [['Party ability',item.partyAbility,item.partyAbilityNote],['Bestowed effects',item.bestowed],['Limited bestowed effects',item.limitedBestowed]]){
        const party=heading==='Party ability';
        if(!Array.isArray(entries)||(!entries.length&&!party))continue;
        const box=document.createElement('section');box.className='party-equipped-effects';
        const title=document.createElement('h4');title.textContent=heading;box.append(title);
        if(entries.length){
          if(note){
            const context=document.createElement('small');context.textContent=note;box.append(context);
          }
          if(party)box.append(partyGroups(entries));
          else{
            const list=document.createElement('ul');
            for(const row of entries){
              const effect=document.createElement('li');effect.textContent=row.line;
              if(row.tags?.length)effect.append(targets(row.tags));
              list.append(effect);
            }
            box.append(list);
          }
        }else{
          const none=document.createElement('p');none.textContent='No party ability recorded.';box.append(none);
        }
        equippedBody.append(box);
      }
    };
    const searchLabels={unit:'Find a unit',gear1:'Find equipment',gear2:'Find equipment',gear3:'Find a TMR',esper:'Find an Esper',card1:'Find a card',card2:'Find a card'};
    let equippedResult=null,tabStop=null;
    const focusResult=button=>{
      if(!button)return;
      if(tabStop&&button!==tabStop&&button.hasAttribute('data-party-pick-result')){
        tabStop.tabIndex=-1;button.tabIndex=0;tabStop=button;
      }
      button.focus();
    };
    equippedJump?.addEventListener('click',async()=>{
      if(equippedResult){focusResult(equippedResult);return;}
      const currentPicker=origin;
      while(origin===currentPicker&&dialog.open&&equippedPage>page&&!equippedResult&&moreButton()){
        const before=page;
        await load(true);
        if(before===page)break;
      }
      if(origin===currentPicker&&dialog.open)focusResult(equippedResult);
    });
    const remembered=new Map();
    const ownEquipment=dialog.querySelector('[data-party-pick-own]');
    const ownEquipmentLabel=dialog.querySelector('[data-party-pick-own-label]');
    let ownOnly=false;
    const paintOwn=()=>{if(ownEquipment)ownEquipment.checked=ownOnly;};
    const pickerKey=button=>{
      const {partySlot:n,partyPick:key}=button.dataset;
      return n+'|'+key+'|'+(key==='unit'?'':field(n,'unit').value.trim());
    };
    const pages=dialog.querySelector('.party-pick-pages');
    const removeSelection=dialog.querySelector('[data-party-picker-remove]');
    const gearControls=dialog.querySelector('[data-party-pick-gear-controls]');
    const equipmentReference=gearControls.querySelector('[data-party-pick-equipment-reference]');
    const filters=dialog.querySelector('[data-party-equipment-filters]');
    const gearFields=[...(filters?.querySelectorAll('select[name],input[name]')||[])];
    const gearField=name=>gearFields.find(input=>input.name===name);
    const gearDetails=filters?.querySelector('details');
    const gearFilterValues=()=>Object.fromEntries(gearFields.filter(input=>!input.disabled&&input.value.trim()).map(input=>[input.name,input.value.trim()]));
    const paintGear=()=>{
      const min=gearField('min');
      if(min){min.disabled=!gearField('stat')?.value;if(min.disabled)min.value='';}
    };
    const cardFilters=dialog.querySelector('[data-party-card-filters]');
    const cardFields=[...(cardFilters?.querySelectorAll('select[name],input[name]')||[])];
    const cardDetails=cardFilters?.querySelector('.vc-more-filters:not([data-party-card-eligibility])');
    const cardEligibility=cardFilters?.querySelector('[data-party-card-eligibility]');
    const cardFitStatus=cardFilters?.querySelector('[data-vc-fit-status]');
    const cardFilterValues=()=>cardFields.filter(input=>!input.disabled&&input.value.trim()&&
      (input.type!=='checkbox'&&input.type!=='radio'||input.checked)&&input.value!==input.dataset.filterDefault)
      .map(input=>[input.name,input.value.trim()]);
    const paintCard=()=>{
      const label=cardFilters?.querySelector('[data-party-card-coverage-label]');
      if(label)label.textContent='Covers all '+(form.elements.namedItem('mode')?.value==='1'?5:3)+' units';
      const stat=cardFields.find(input=>input.name==='stat');
      const min=cardFields.find(input=>input.name==='min');
      if(min){min.disabled=!stat?.value;if(min.disabled)min.value='';}
    };
    const restoreCard=(saved=[])=>{
      const values=new URLSearchParams(saved);
      for(const input of cardFields){
        const fallback=input.dataset.filterDefault||'';
        if(input.type==='checkbox')input.checked=values.getAll(input.name).includes(input.value);
        else if(input.type==='radio')input.checked=(values.get(input.name)||fallback)===input.value;
        else input.value=partyPickerSelectFilter(input,values.get(input.name)||fallback,fallback);
      }
      paintCard();
    };
    const esperFilters=dialog.querySelector('[data-party-esper-filters]');
    const unitFilters=dialog.querySelector('[data-party-unit-filters]');
    const unitFields=[...(unitFilters?.querySelectorAll('select[name],input[name]')||[])];
    const esperFields=[...(esperFilters?.querySelectorAll('select[name],input[name]')||[])];
    const readExtraFields=fields=>fields.filter(input=>!input.disabled&&(!['checkbox','radio'].includes(input.type)||input.checked)&&input.value.trim()&&input.value!==input.dataset.filterDefault)
      .map(input=>[input.name.slice('picker-'.length),input.value.trim()]);
    const restoreExtraFields=(fields,saved=[])=>{
      const values=new URLSearchParams(saved);
      for(const input of fields){
        const fallback=input.dataset.filterDefault||'';
        const name=input.name.slice('picker-'.length);
        if(input.type==='checkbox')input.checked=values.getAll(name).some(value=>value===input.value||
          name==='jobGroup'&&(value==='Ninjablade'||value==='Dagger / Ninja Blade')&&input.value==='Ninja Blade');
        else if(input.type==='radio')input.checked=(values.get(name)||fallback)===input.value;
        else input.value=partyPickerSelectFilter(input,values.get(name)||fallback,fallback);
      }
    };
    const paintEsper=()=>{
      const min=esperFields.find(input=>input.name==='picker-min');
      if(min){min.disabled=!esperFields.find(input=>input.name==='picker-stat')?.value;if(min.disabled)min.value='';}
    };
    const esperFilterValues=()=>esperFilters?.hidden===false?readExtraFields(esperFields):[];
    const unitFilterValues=()=>unitFilters?.hidden===false?readExtraFields(unitFields):[];
    const readPickerPrefs=()=>{
      try{return JSON.parse(localStorage.getItem(partyPickerFilterStorage)||'{}')||{};}catch{return {};}
    };
    let pickerPrefs=readPickerPrefs();
    const currentPickerFilters=key=>{
      const family=partyPickerFilterFamily(key);
      return family==='gear'?Object.entries(gearFilterValues()):family==='cards'?cardFilterValues():
        family==='esper'?esperFilterValues():family==='unit'?unitFilterValues():[];
    };
    const rememberFilters=()=>{
      const key=origin?.dataset.partyPick;
      if(!key)return;
      pickerPrefs=partyPickerSaveFilters(pickerPrefs,key,currentPickerFilters(key));
      try{localStorage.setItem(partyPickerFilterStorage,JSON.stringify(pickerPrefs));}catch{}
    };
    const updateFilters=()=>{rememberFilters();search();};
    const syncReset=()=>{
      if(!reset)return;
      const activeFilters=new Set(currentPickerFilters(origin?.dataset.partyPick).map(([name])=>
        ({min:'stat',order:'sort',elementLogic:'element',jobLogic:'jobGroup','vc-feature-logic':'vc-feature'})[name]||name));
      if(ownOnly)activeFilters.add('own-equipment');
      const count=activeFilters.size;
      reset.disabled=!query.value.trim()&&!count;
      reset.textContent=count?'Reset filters ('+count+')':'Reset filters';
    };
    const resetResults=()=>{
      equippedResult=tabStop=null;equippedPage=0;
      if(equippedJump)equippedJump.hidden=true;
      if(pageLabel)pageLabel.textContent='';
      results.replaceChildren();prev.disabled=next.disabled=true;
    };
    const inspect=form.elements.namedItem('inspect');
    let origin,active,timer,page=1,sequence=0,moreObserver,equippedPage=0;
    const moreButton=()=>results.querySelector('[data-picker-load-more]');
    const stopObserving=()=>moreObserver?.disconnect();
    function registerMore(){
      stopObserving();
      const button=moreButton();if(!button||typeof IntersectionObserver!=='function')return;
      moreObserver=new IntersectionObserver(entries=>{
        if(entries.some(entry=>entry.isIntersecting)){stopObserving();load(true);}
      },{rootMargin:'300px'});
      moreObserver.observe(button);
    }

    const close=()=>{
      clearTimeout(timer);stopObserving();active?.abort();sequence++;
      if(origin){
        remembered.set(pickerKey(origin),{q:query.value,page,ownOnly,
          filterSignature:JSON.stringify(currentPickerFilters(origin.dataset.partyPick)),filtersOpen:!!gearDetails?.open,
          unitFiltersOpen:!!unitFilters?.querySelector('details')?.open,
          esperFiltersOpen:!!esperFilters?.querySelector('details')?.open,
          cardFiltersOpen:!!cardDetails?.open,cardEligibilityOpen:!!cardEligibility?.open});
        field(origin.dataset.partySlot,origin.dataset.partyPick)?.focus({preventScroll:true});
      }
    };
    dialog.addEventListener('close',close);
    function showMember(n,value){
      const member=form.querySelector('[data-party-member="'+n+'"]');
      const label=member?.querySelector('[data-party-member-name]');
      if(label)label.textContent=value?' · '+value:'';
      if(value)member.querySelector('.team-loadout').open=true;
    }
    function choose(value,defaultSupports=[],defaultCombat={},typed='',defaultReincarnation=''){
      const {partySlot:n,partyPick:key}=origin.dataset;
      selectSlot(n,key,value,defaultSupports,defaultCombat,typed,defaultReincarnation);
    }
    function selectSlot(n,key,value,defaultSupports=[],defaultCombat={},typed='',defaultReincarnation=''){
      const input=field(n,key),changed=input.value!==value;
      const typeField=field(n,key+'-type'),typeChanged=typeField&&typeField.value!==typed;
      if(typeField)typeField.value=typed;
      if(typeChanged&&typed){
        const observed=field(n,key+'-observed');
        if(observed){observed.value='';observed.dataset.observedId='';}
      }
      if(key==='unit'&&!value&&changed){
        if(dialog.open)dialog.close();
        form.querySelector('[data-team-clear="'+n+'"]')?.click();
        return;
      }
      const tier=form.elements.namedItem(input.name+'-tier');
      if(tier&&changed)tier.value='';
      input.value=value;
      if(key==='unit'){
        // Apply the new unit’s archive-backed default before the change event saves the draft.
        // Re-selecting the same unit leaves any custom stats untouched.
        if(changed){
          const growth=field(n,'reincarnation');
          if(growth)growth.value=defaultReincarnation==='max'?'max':'';
          const growthPanel=form.querySelector('[data-reincarnation-panel="'+n+'"]');
          if(growthPanel){
            // Do not allow controls for the old unit to overwrite the new unit’s growth while preview loads.
            growthPanel.dataset.reincarnationUnit='';
            growthPanel.replaceChildren();
          }
          for(const key of ['subjob','reaction']){
            const control=field(n,key),pick=defaultCombat[key];
            if(!control)continue;
            control.replaceChildren(new Option('Not set',''));
            if(pick){
              const option=new Option(pick.name,pick.id);
              if(pick.maxLevel>1)option.dataset.abilityMax='';
              control.add(option);control.value=pick.id;
            }
          }
        }
        if(changed)for(const [index,key] of ['support1','support2'].entries()){
          const support=field(n,key),pick=defaultSupports[index];
          if(!support)continue;
          support.replaceChildren(new Option('None',''));
          if(pick){
            const option=new Option(pick.name,pick.id);
            if(pick.maxLevel>1)option.dataset.abilityMax='';
            if(Number.isInteger(pick.pickerOrder))option.dataset.abilityOrder=String(pick.pickerOrder);
            support.add(option);support.value=pick.id;
          }
        }
        showMember(n,value);
      }
      if(dialog.open)dialog.close();
      if(changed){
        input.dispatchEvent(new Event('input',{bubbles:true}));
        input.dispatchEvent(new Event('change',{bubbles:true}));
      }else if(typeChanged)typeField.dispatchEvent(new Event('change',{bubbles:true}));
    }
    async function load(append=false,keyboard=false){
      syncReset();
      const {partySlot:n,partyPick:key}=origin.dataset;
      const continuous=key==='esper'||key==='card1'||key==='card2';
      const tail=append?moreButton():null;
      if(append&&(!continuous||!tail||tail.disabled))return;
      const request=++sequence;
      active?.abort();active=new AbortController();
      stopObserving();
      const params=new URLSearchParams({view:'party-picks',slot:key,'for-unit':field(n,'unit').value,
        'gear-upgrade':'6',q:query.value,page:String(append?page+1:page)});
      if(continuous){params.set('continuous','1');params.set('equipped',field(n,key).value);}
      if(ownOnly)params.set('own-equipment','1');
      for(const [name,value] of [...esperFilterValues(),...unitFilterValues()])params.append(name,value);
      if(key.startsWith('gear')){
        const mode=form.elements.namedItem('mode')?.value;
        if(mode)params.set('mode',mode);
        for(const [name,value] of Object.entries(gearFilterValues()))params.set(name,value);
      }
      const inventoryFields={gear3:['gear3'],esper:['esper'],card1:['card1','card2'],card2:['card1','card2']}[key];
      const inventoryLabel={gear3:'TMRs',esper:'Espers',card1:'Vision Cards',card2:'Vision Cards'}[key];
      if(inventoryFields){
        params.set('member',n);
        const mode=form.elements.namedItem('mode')?.value;
        if(mode)params.set('mode',mode);
        for(const slot of ['1','2','3','4','5'])for(const name of ['unit',...inventoryFields]){
          const control=field(slot,name),value=control?.dataset.workshopDraft==='true'?control.dataset.workshopCommitted:control?.value;
          if(value)params.set(slot==='1'?name:'p'+slot+'-'+name,value);
        }
      }
      if(key.startsWith('gear')){
        const queryParams=new URLSearchParams({upgrade:'6',...gearFilterValues()});
        if(query.value.trim())queryParams.set('q',query.value.trim());
        if(key==='gear3')queryParams.set('category','tmr');
        equipmentReference.href='/equipment?'+queryParams;
      }
      if(key==='card1'||key==='card2'){
        for(const [name,value] of cardFilterValues())params.append(name,value);
        const elder=form.elements.namedItem('elder-awoken')?.value;
        const subRank=field(n,'sub-rank')?.value;
        if(elder)params.set('elder-awoken',elder);
        if(subRank)params.set(n==='1'?'sub-rank':'p'+n+'-sub-rank',subRank);
      }
      results.setAttribute('aria-busy','true');
      if(!append)resetResults();
      if(tail)tail.disabled=true;
      status.textContent=append?'Loading more choices…':'Loading choices…';
      try{
        const response=await fetch(new URL(form.action+'?'+params),{signal:active.signal});
        if(!response.ok)throw Error();
        const data=await response.json();
        if(request!==sequence||!dialog.open)return;
        if(key.startsWith('gear')&&data.equipJob){
          const reference=new URL(equipmentReference.href,location.origin);
          reference.searchParams.set('equipJob',data.equipJob);
          equipmentReference.href=reference.href;
        }
        page=data.page;equippedPage=data.equippedPage||0;
        if(cardFitStatus&&data.fitMessage)cardFitStatus.textContent=data.fitMessage;
        if(pages)pages.hidden=data.paginated===false;
        const batch=document.createDocumentFragment?.()||results;
        const selected=field(n,key).value;
        for(const item of data.items){
          const profile=item.equipmentProfile;
          const types=item.equipmentTypes||[];
          let typeSelect=null,resultWrap=null;
          const isCard=key==='card1'||key==='card2';
          const recipients=isCard?(item.partyRecipients||[]):[];
          const button=resultButton(profile?item.name+' · '+profile.label:isCard?(item.name||item.value):item.value,()=>choose(item.value,item.defaultSupports,item.defaultCombat,typeSelect?.value||'',item.defaultReincarnation));
          button.dataset.partyPickResult='';
          if(key.startsWith('gear'))button.classList.add('party-pick-gear-tile');
          if(data.paginated===false){
            button.tabIndex=tabStop?-1:0;
            tabStop??=button;
          }
          let itemArt;
          if(item.art?.startsWith('/art/')){
            itemArt=document.createElement('img');itemArt.src=item.art;itemArt.width=44;itemArt.height=44;itemArt.alt='';itemArt.loading='lazy';
            if(!key.startsWith('card'))button.prepend(itemArt);
          }
          if(item.detail){const small=document.createElement('small');small.className='party-pick-item-detail';small.textContent=item.detail;button.append(small);}
          if(profile||types.length>1){
            const summary=document.createElement('small');summary.className='party-pick-gear-stats';
            const paintStats=chosen=>{summary.textContent=Object.entries(chosen.stats).map(([key,value])=>({hp:'HP',def:'DEF',mnd:'SPR',crta:'CEVA'}[key]||key.toUpperCase())+' '+value.toLocaleString('en-US')).join(' · ');};
            if(profile)paintStats(profile);
            else {
              const current=field(n,key+'-type')?.value;
              const wrap=document.createElement('div');wrap.className='equipment-type-result';resultWrap=wrap;
              const label=document.createElement('label');label.textContent='Type';
              typeSelect=document.createElement('select');typeSelect.setAttribute('aria-label',item.name+' equipment type');
              typeSelect.dataset.equipmentTypeSelect='';
              const matchingType=types.some(type=>item.id+':'+type.id===current);
              if(item.value===selected&&!matchingType){
                const placeholder=new Option('Choose type','');
                placeholder.disabled=true;typeSelect.add(placeholder);
              }
              for(const type of types){
                const value=item.id+':'+type.id;
                typeSelect.add(new Option(type.label,value));
              }
              if(matchingType)typeSelect.value=current;
              const draw=()=>{
                const type=types.find(type=>item.id+':'+type.id===typeSelect.value);
                if(type)paintStats(type);else summary.textContent='No type set';
              };
              typeSelect.addEventListener('change',()=>{
                draw();
                // Treat a type change on the equipped item as a committed edit.
                // For other items, the dropdown still only previews until picked.
                if(dialog.open&&field(n,key).value===item.value)
                  selectSlot(n,key,item.value,[],{},typeSelect.value);
              });draw();
              label.append(typeSelect);wrap.append(button,label);batch.append(wrap);
            }
            button.append(summary);
          }
          if(item.partySize||item.broadPartyCount||Number.isFinite(item.limitedPartyCount)){
            const summary=document.createElement('small');summary.className='party-pick-match-stat';
            summary.textContent=[item.partySize?'Covers '+item.partyCoverage+'/'+item.partySize:null,
              item.broadPartyCount?item.broadPartyCount+' unrestricted':null,
              Number.isFinite(item.limitedPartyCount)?item.limitedPartyCount+' limited party '+(item.limitedPartyCount===1?'ability':'abilities'):null].filter(Boolean).join(' · ');
            button.append(summary);
          }
          if(item.evocationName){
            const line=document.createElement('small');line.className='party-pick-ability';
            line.textContent='Evocation: '+item.evocationName;button.append(line);
          }
          if(item.matchStat){const stat=document.createElement('small');stat.className='party-pick-match-stat';stat.textContent='Catalog max · '+item.matchStat;button.append(stat);}
          if(key.startsWith('card')&&Array.isArray(item.mechanics)){
            const details=document.createElement('span');
            details.innerHTML=vcMechanicsMarkup(item.mechanics,{sub:key==='card2',compactPartyRecipients:recipients.length>0});
            button.append(...details.childNodes);
            if(!item.mechanics.length){const line=document.createElement('small');line.textContent='No recorded card effects';button.append(line);}
          }
          if(item.wearerMechanics?.length){
            const details=document.createElement('span');
            details.innerHTML=vcMechanicsMarkup(item.wearerMechanics);
            button.append(...details.childNodes);
          }
          // The complete scoped report already highlights all matching VC effects.
          const shownMatches=Array.isArray(item.mechanics)?[]:(item.allMatchEffects??item.matchEffects??[]);
          for(const match of item.allMatchEffects?shownMatches.slice(0,2):shownMatches){
            const effect=document.createElement('small');effect.className='gear-effect-match';effect.textContent=match;button.append(effect);
          }
          if(item.value===selected){
            button.classList.add('is-equipped');
            equippedResult=button;
            const current=document.createElement('small');current.className='party-pick-equipped';current.textContent=key==='unit'?'Current unit':'Equipped';button.append(current);
          }
          if(key.startsWith('card')){
            button.classList.add('party-pick-vc-tile','vc-choice-tile');
            const copy=document.createElement('span');copy.className='party-pick-vc-copy';copy.append(...button.childNodes);
            const heading=copy.firstElementChild;
            if(heading){heading.classList.add('party-pick-vc-name');heading.title=heading.textContent;}
            const meta=document.createElement('span');meta.className='vc-picker-identity';
            if(item.jobPointsUp){const region=document.createElement('span');region.textContent='Job Points Up';meta.append(region);}
            if(item.rarityLabel&&/^(?:N|R|SR|MR|UR)$/.test(item.rarityLabel)){
              const badge=document.createElement('img');badge.width=23;badge.height=23;badge.src='/art/'+item.rarityLabel+'_32.webp';badge.alt=item.rarityLabel;meta.append(badge);
            }
            if(Number.isFinite(item.cost)){const cost=document.createElement('span');cost.textContent='Cost '+item.cost;meta.append(cost);}
            const header=document.createElement('span');header.className='party-pick-vc-title';
            if(heading)header.append(heading);
            for(const badge of copy.querySelectorAll('.party-pick-item-detail,.party-pick-match-stat,.party-pick-equipped')){
              if(badge.textContent.startsWith('Catalog max'))continue;
              meta.append(badge);
            }
            if(meta.childNodes.length)header.append(meta);
            copy.prepend(header);
            if(itemArt||recipients.length){
              const media=document.createElement('span');media.className='party-pick-vc-media';
              if(itemArt){
                const frame=document.createElement('span');frame.className='party-pick-vc-frame';
                if(item.art.startsWith('/art/vc-ref-'))frame.classList.add('is-padded-archive-art');
                itemArt.className='party-pick-vc-art';itemArt.width=224;itemArt.height=224;
                frame.append(itemArt);media.append(frame);
              }
              if(recipients.length){
                const stack=document.createElement('span');stack.className='party-pick-vc-recipients';stack.dataset.recipientCount=String(recipients.length);
                stack.setAttribute('role','group');stack.setAttribute('aria-label','Receives party bonuses');
                for(const {slot,name,art} of recipients){
                  const label=name+' (slot '+slot+')';
                  const portrait=document.createElement(art?.startsWith('/art/')?'img':'span');portrait.title=label;
                  if(portrait.tagName==='IMG'){portrait.src=art;portrait.alt=label;portrait.loading='lazy';portrait.width=24;portrait.height=24;}
                  else {portrait.textContent=name.charAt(0);portrait.setAttribute('role','img');portrait.setAttribute('aria-label',label);}
                  stack.append(portrait);
                }
                media.append(stack);
              }
              button.append(media);
            }
            button.append(copy);
          }
          const extraMatches=item.allMatchEffects?shownMatches.slice(2):[];
          if(extraMatches.length){
            const wrap=resultWrap||document.createElement('div');
            if(!resultWrap){wrap.className='party-pick-match-result';wrap.append(button);batch.append(wrap);}
            const details=document.createElement('details');details.className='party-pick-more-effects';
            const toggle=document.createElement('summary');
            toggle.textContent='+'+extraMatches.length+' more matching '+(extraMatches.length===1?'effect':'effects');
            toggle.setAttribute('aria-label',toggle.textContent+' for '+item.name);
            const list=document.createElement('ul');
            for(const value of extraMatches){
              const line=document.createElement('li');line.className='gear-effect-match';line.textContent=value;list.append(line);
            }
            details.append(toggle,list);wrap.append(details);
          }else if(!typeSelect)batch.append(button);
        }
        const firstNew=batch!==results?batch.querySelector?.('[data-party-pick-result]'):null;
        if(tail)tail.remove();
        if(batch!==results)results.append(batch);
        if(data.continuous&&page<data.pages){
          const more=resultButton('Load more choices',()=>load(true,true));
          more.dataset.pickerLoadMore='';results.append(more);
        }
        if((keyboard||document.activeElement===tail)&&firstNew)focusResult(firstNew);
        if(data.continuous)registerMore();
        prev.disabled=page<=1;next.disabled=page>=data.pages;
        if(pages)pages.hidden=data.paginated===false||data.pages<=1;
        if(pageLabel)pageLabel.textContent=data.pages>1?'Page '+page+' of '+data.pages:'';
        if(equippedJump)equippedJump.hidden=!equippedResult&&!(data.continuous&&equippedPage>page);
        status.textContent=data.total?data.total+' '+(data.total===1?'choice':'choices')+(data.continuous&&page<data.pages?' · More as you scroll':'')+
          (data.ownOnly?' · own equipment only':data.filtered?' · fits this unit':'')+(data.sortedBy==='agility'?(query.value.trim()?' · name match, then AGI':' · highest AGI first'):'')+
          (data.excludedEquipped?' · excludes '+inventoryLabel+' already equipped in another slot':''):
          data.ownOnly?'No matching own equipment. Turn off Show Own Equipment to see other compatible gear.':
          data.excludedEquipped?'No matching available '+inventoryLabel+'. Copies equipped in another slot are hidden.':
          key.startsWith('gear')?'No matching equipment. Clear a filter or try a different search.':
          key.startsWith('card')?'No matching Vision Cards. Clear a filter or try a different search.':key==='esper'?'No matching Espers. Clear a filter or try a different search.':'No matching units. Clear a filter or try a different search.';
        if(data.coverageMissing)status.textContent='Fill all '+data.coverageRequired+' party slots to filter by coverage.';
      }catch(err){
        if(err.name==='AbortError'||request!==sequence)return;
        status.textContent='Couldn’t load choices.';
        if(tail){tail.disabled=false;tail.textContent='Retry loading more choices';}
        else results.replaceChildren(resultButton('Retry',()=>load()));
      }finally{if(request===sequence)results.removeAttribute('aria-busy');}
    }
    function resultButton(label,action){
      const button=document.createElement('button');
      button.type='button';button.className='button client-enamel party-pick-option';
      const name=document.createElement('strong');name.textContent=label;button.append(name);
      button.addEventListener('click',action);
      return button;
    }
    function search(){
      syncReset();
      clearTimeout(timer);stopObserving();page=1;active?.abort();sequence++;
      resetResults();
      status.textContent='Searching…';timer=setTimeout(load,130);
    }
    query.addEventListener('input',event=>{if(!event.isComposing)search();});
    query.addEventListener('compositionend',search);
    query.addEventListener('keydown',event=>{
      if(event.isComposing)return;
      if(event.key==='Enter'){
        const choices=results.querySelectorAll('[data-party-pick-result]');
        if(choices.length===1){event.preventDefault();choices[0].click();}
        return;
      }
      if(event.key!=='ArrowDown')return;
      const first=results.querySelector('[data-party-pick-result]');
      if(first){event.preventDefault();focusResult(first);}
    });
    results.addEventListener('keydown',event=>{
      if(event.target.matches('select'))return;
      if(!['ArrowUp','ArrowDown','Home','End'].includes(event.key)||event.altKey||event.ctrlKey||event.metaKey)return;
      const matches=[...results.querySelectorAll('button:not([disabled])')];
      const current=matches.indexOf(event.target);
      if(current<0)return;
      const index=event.key==='Home'?0:event.key==='End'?matches.length-1:current+(event.key==='ArrowUp'?-1:1);
      const next=index===-1?query:matches[index];
      if(next){event.preventDefault();if(next===query)query.focus();else focusResult(next);}
    });
    ownEquipment?.addEventListener('change',()=>{ownOnly=ownEquipment.checked;search();});
    for(const control of gearFields){
      control.addEventListener(control.tagName==='SELECT'?'change':'input',event=>{
        if(!event.isComposing){paintGear();updateFilters();}
      });
      if(control.tagName!=='SELECT')control.addEventListener('compositionend',()=>{paintGear();updateFilters();});
    }
    for(const control of cardFields){
      const usesChange=control.tagName==='SELECT'||control.type==='checkbox'||control.type==='radio';
      control.addEventListener(usesChange?'change':'input',event=>{
        if(!event.isComposing){paintCard();updateFilters();}
      });
      if(!usesChange)control.addEventListener('compositionend',()=>{paintCard();updateFilters();});
    }
    for(const control of [...esperFields,...unitFields]){
      const usesChange=control.tagName==='SELECT'||control.type==='checkbox'||control.type==='radio';
      control.addEventListener(usesChange?'change':'input',event=>{
        if(!event.isComposing){paintEsper();updateFilters();}
      });
      if(!usesChange)control.addEventListener('compositionend',updateFilters);
    }
    reset?.addEventListener('click',()=>{
      query.value='';ownOnly=false;paintOwn();
      for(const input of gearFields)input.value='';
      paintGear();restoreCard();restoreExtraFields(esperFields);restoreExtraFields(unitFields);paintEsper();query.focus();updateFilters();
    });
    prev.addEventListener('click',()=>{page--;query.focus();load();});
    next.addEventListener('click',()=>{page++;query.focus();load();});
    for(const button of form.querySelectorAll('[data-party-pick]')){
      const labelPicker=button.classList.contains('party-picker-label');
      button.hidden=!labelPicker&&button.dataset.partyPick==='unit'&&!!field(button.dataset.partySlot,'unit')?.value;
      button.tabIndex=labelPicker||button.dataset.partyPick!=='unit'?0:-1;
      button.setAttribute('aria-haspopup','dialog');
      const pickerInput=field(button.dataset.partySlot,button.dataset.partyPick);
      if(button.dataset.partyPick!=='unit')pickerInput.title='Click or type to see choices. Alt+Down opens the full picker.';
      pickerInput.setAttribute('aria-keyshortcuts','Alt+ArrowDown');
      pickerInput.addEventListener('keydown',event=>{
        if(event.altKey&&event.key==='ArrowDown'){
          event.preventDefault();event.stopImmediatePropagation();button.click();
        }
      });
      if(button.dataset.partyPick==='unit'){
        const input=field(button.dataset.partySlot,'unit');
        // A native datalist can emit provisional input while moving through suggestions.
        // Keep the current selection in the form; search happens only in the picker.
        input.readOnly=true;
        input.removeAttribute('list');
        input.placeholder='Choose a unit';
        input.setAttribute('aria-haspopup','dialog');
        input.addEventListener('click',()=>button.click());
        input.addEventListener('keydown',event=>{
          if(event.key==='Enter'||event.key===' '||event.key==='ArrowDown'){
            event.preventDefault();button.click();
          }
        });
      }
      button.addEventListener('click',()=>{
        origin=button;
        const saved=remembered.get(pickerKey(button));
        query.value=saved?.q||'';page=saved?.page||1;
        const {partyPick:key,partySlot:n}=button.dataset;
        if(key==='esper'||key==='card1'||key==='card2')page=1;
        const referencePath={cards:'/vision-cards',gear:'/equipment',esper:'/espers',unit:'/units'}[partyPickerFilterFamily(key)];
        let reference='';
        try{
          if(referencePath)reference=localStorage.getItem('visions-workshop:picker-reference-filters:v1:'+referencePath)||
            (referencePath==='/units'?localStorage.getItem('visions-workshop:roster-filters:v1:/units'):'')||'';
        }catch{}
        const inherited=partyPickerFiltersFor(pickerPrefs,key,reference);
        const defaultGearValues=new URLSearchParams(inherited);

        const canShowOwn=(key==='gear1'||key==='gear2')&&Boolean(field(n,'unit').value.trim());
        ownOnly=canShowOwn&&Boolean(saved?.ownOnly);
        if(ownEquipmentLabel)ownEquipmentLabel.hidden=!canShowOwn;
        paintOwn();
        dialog.dataset.partyPickSlot=key;
        paintEquipped(button.dataset.formationEquippedStats,button);
        if(searchLabel)searchLabel.textContent=searchLabels[key]||'Search';
        if(equippedJump)equippedJump.textContent=key==='unit'?'Go to current unit':'Go to equipped';
        if(pages)pages.hidden=key==='esper'||key==='card1'||key==='card2';
        gearControls.hidden=!key.startsWith('gear');
        if(filters)filters.hidden=gearControls.hidden;
        if(unitFilters){
          unitFilters.hidden=key!=='unit';
          unitFilters.querySelector('details').open=!!saved?.unitFiltersOpen;
          restoreExtraFields(unitFields,key==='unit'?inherited:[]);
        }
        if(esperFilters){
          esperFilters.hidden=key!=='esper';
          esperFilters.querySelector('details').open=!!saved?.esperFiltersOpen;
          restoreExtraFields(esperFields,key==='esper'?inherited:[]);paintEsper();
        }
        if(cardFilters)cardFilters.hidden=key!=='card1'&&key!=='card2';
        if(cardDetails)cardDetails.open=!!saved?.cardFiltersOpen;
        if(cardEligibility)cardEligibility.open=!!saved?.cardEligibilityOpen;
        restoreCard(key.startsWith('card')?inherited:[]);
        for(const input of gearFields){
          input.disabled=input.name==='category'&&key==='gear3';
          input.value=input.disabled||!key.startsWith('gear')?'':partyPickerSelectFilter(input,defaultGearValues.get(input.name)||'');
        }
        if(gearDetails)gearDetails.open=!!saved?.filtersOpen;
        paintGear();
        if(saved?.filterSignature!==JSON.stringify(currentPickerFilters(key)))page=1;
        dialog.querySelector('h2').textContent=button.getAttribute('aria-label').replace(/^Browse /,'Choose ');
        removeSelection.hidden=!field(n,key).value.trim();
        removeSelection.textContent=key==='unit'?'Clear unit':'Remove selection';
        removeSelection.setAttribute('aria-label',key==='unit'?'Clear unit and loadout':'Remove selected '+(searchLabels[key]||'item').replace(/^Find (?:a |an )?/,''));
        dialog.showModal();query.focus();load();
      });
    }
    removeSelection?.addEventListener('click',()=>{if(dialog.open&&origin)choose('');});
    document.addEventListener('click',event=>{
      const button=event.target.closest('[data-party-remove-slot]');
      if(!button||(!form.contains(button)&&!button.closest('.formation-grid')))return;
      const {partyRemoveSlot:n,partyRemoveField:key}=button.dataset;
      const input=field(n,key);
      if(!input?.value)return;
      selectSlot(n,key,'');
      if(form.contains(button))input.focus();
      else button.parentElement.querySelector('[data-party-formation-edit]')?.focus({preventScroll:true});
    });
    const syncInlineRemoval=()=>{
      for(const button of form.querySelectorAll('[data-party-remove-slot]')){
        const input=field(button.dataset.partyRemoveSlot,button.dataset.partyRemoveField);
        button.hidden=!String(input?.dataset.workshopDraft==='true'?input.dataset.workshopCommitted:input?.value||'').trim();
      }
    };
    form.addEventListener('input',syncInlineRemoval);
    form.addEventListener('change',syncInlineRemoval);
    syncInlineRemoval();
    function syncErrors(){
      for(const input of form.querySelectorAll('[aria-describedby^="party-error-"]')){
        const message=document.getElementById(input.getAttribute('aria-describedby'));
        if(message)message.hidden=input.getAttribute('aria-invalid')!=='true';
      }
    }
    const observe=new MutationObserver(syncErrors);
    observe.observe(form,{subtree:true,attributes:true,attributeFilter:['aria-invalid']});
    syncErrors();
    const before=new WeakMap();
    form.addEventListener('focusin',event=>{if(event.target.type==='search')before.set(event.target,event.target.value);});
    form.addEventListener('change',event=>{
      const input=event.target;
      if(input.type!=='search')return;
      const tier=form.elements.namedItem(input.name+'-tier');
      if(tier&&before.has(input)&&before.get(input)!==input.value)tier.value='';
      before.set(input,input.value);
    },true);
    for(const member of form.querySelectorAll('[data-party-member]')){
      const clear=member.querySelector('[data-team-clear]');
      if(!clear)continue;
      const info=document.createElement('span');info.className='party-member-undo';info.setAttribute('role','status');
      const undo=document.createElement('button');undo.type='button';undo.className='button client-enamel';undo.textContent='Undo clear';undo.hidden=true;
      clear.after(info,undo);
      let snapshot=null;
      let restoring=false;
      const setControl=(control,value)=>{
        control.value=value;
        if(control.hasAttribute('data-workshop-suggestions'))control.dispatchEvent(new Event('input',{bubbles:true}));
      };
      clear.addEventListener('click',event=>{
        if(event.button!==0||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
        event.preventDefault();event.stopPropagation();
        const controls=[...member.querySelectorAll('[name]')].filter(control=>control.type!=='button');
        if(!controls.some(control=>control.value))return;
        snapshot={values:controls.map(control=>({
          control,value:control.dataset.workshopDraft==='true'?control.dataset.workshopCommitted:control.value,
          disabled:control.disabled,option:control.selectedOptions?.[0]?.cloneNode(true)
        })),inspect:inspect?.value,expanded:member.querySelector('.team-loadout').open};
        restoring=true;
        controls.forEach(control=>setControl(control,''));
        restoring=false;
        member.querySelector('.team-loadout').open=false;
        info.textContent='Unit '+member.dataset.partyMember+' cleared.';undo.hidden=false;
        member.querySelector('input[type=search]')?.focus();
        form.dispatchEvent(new Event('change',{bubbles:true}));
      });
      undo.addEventListener('click',()=>{
        if(!snapshot)return;
        restoring=true;
        snapshot.values.forEach(({control,value,disabled,option})=>{
          if(option&&value&&![...control.options].some(item=>item.value===value))control.add(option);
          control.disabled=disabled;setControl(control,value);
        });
        restoring=false;
        if(inspect&&snapshot.inspect)inspect.value=snapshot.inspect;
        member.querySelector('.team-loadout').open=snapshot.expanded;
        snapshot=null;info.textContent='Unit restored.';undo.hidden=true;member.querySelector('input[type=search]')?.focus();
        form.dispatchEvent(new CustomEvent('workshop-restore-slot',{detail:Number(member.dataset.partyMember)}));
        form.dispatchEvent(new Event('change',{bubbles:true}));
      });
      member.addEventListener('input',()=>{if(snapshot&&!restoring){snapshot=null;undo.hidden=true;info.textContent='';}});
    }
  }
}
