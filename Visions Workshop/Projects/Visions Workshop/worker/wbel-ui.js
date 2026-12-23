import {checkWbelLineup} from './wbel-rules.v1.js';
import {wbelUnitPicker,wbelUnitTile} from './wbel-unit-picker.v1.js';
function mountWbel(){
  const root=document.querySelector('[data-wbel-check]'),form=document.querySelector('[data-party-form]');
  if(!root||!form)return;
  const get=sel=>root.querySelector(sel), roster=JSON.parse(get('[data-wbel-data]').textContent);
  const key='visions-workshop:wbel-core:v1';
  const read=()=>{try{return JSON.parse(localStorage.getItem(key)||'{}')??{}}catch{return {}}};
  const old=read(), valid=id=>Object.hasOwn(roster,id)&&roster[id].eligible===true;
  const state={core:Array.from({length:6},(_,i)=>typeof old.core?.[i]==='string'&&Object.hasOwn(roster,old.core[i])?old.core[i]:''),burned:Array.isArray(old.burned)?old.burned.filter(valid):[],
    cap:Number.isInteger(old.cap)&&old.cap>0&&old.cap<=9999?old.cap:null};
  const create=(tag,text)=>Object.assign(document.createElement(tag),{textContent:text||''});
  const write=()=>{try{localStorage.setItem(key,JSON.stringify(state));}catch{}};
  const dialog=get('#wbel-core-picker'),picker=wbelUnitPicker(dialog);
  const clearCore=dialog.querySelector('[data-wbel-core-clear]');
  let activeCore=-1,limit=24;
  const inputs=state.core.map((_,i)=>{
    const slot=create('button');slot.type='button';slot.className='button client-enamel wbel-core-slot';
    slot.setAttribute('aria-haspopup','dialog');slot.setAttribute('aria-controls',dialog.id);
    slot.addEventListener('click',()=>{
      activeCore=i;limit=24;picker.reset();
      dialog.querySelector('h2').textContent='Choose core unit '+(i+1);
      paintPicker();picker.open(slot);
    });
    get('[data-wbel-core]').append(slot);return slot;
  });
  const alreadyInOtherCoreSlot=id=>state.core.some((current,slot)=>slot!==activeCore&&current===id);
  const setCore=id=>{
    if(activeCore<0||id&&(!valid(id)||alreadyInOtherCoreSlot(id)))return;
    state.core[activeCore]=id;write();paint();picker.close();
  };
  function paintPicker(){
    const {rows,pending,error}=picker.searchRows(roster,()=>{if(dialog.open)paintPicker();});
    picker.context.textContent=state.core[activeCore]?'Current: '+roster[state.core[activeCore]].name+(valid(state.core[activeCore])?'':' · ineligible, replace or clear'):'Choose an eligible unit for this slot.';
    picker.status.textContent=error||(pending?'Searching…':rows.length?rows.length+' '+(rows.length===1?'unit':'units'):'No eligible units match these filters.');
    clearCore.hidden=!state.core[activeCore];
    const renderLimit=limit;
    picker.list.replaceChildren(...rows.slice(0,limit).map(([id,row])=>{
      const duplicate=alreadyInOtherCoreSlot(id);
      const detail=['Tier '+row.tier,Number.isInteger(row.cost)?row.cost+' WBEL cost':'',row.job,...(row.kitEvidence||[]),
        duplicate?'In another core slot':'',state.core[activeCore]===id?'Current unit':''].filter(Boolean).join(' · ');
      return wbelUnitTile(row,{label:'Choose '+row.name+', '+detail,detail,onChoose:()=>setCore(id),
        disabled:duplicate,current:state.core[activeCore]===id});
    }));
    if(rows.length>limit){
      const more=create('button','Show more units');more.type='button';more.className='button client-enamel';
      more.addEventListener('click',()=>{limit+=24;paintPicker();
        const newItems=[...picker.list.querySelectorAll('[data-wbel-pick-choice]')].slice(renderLimit);
        (newItems.find(button=>!button.disabled)||picker.input).focus({preventScroll:true});});
      picker.list.append(more);
    }
  }
  clearCore.addEventListener('click',()=>setCore(''));
  picker.onFiltersChange(()=>{limit=24;paintPicker();});
  const cap=get('[data-wbel-cap]'),use=get('[data-wbel-use-flex]'),reset=get('[data-wbel-reset-flex]');
  cap.value=state.cap??'';
  cap.addEventListener('input',()=>{if(cap.validity.valid){state.cap=Number(cap.value)||null;write();paint();}});
  const writeList=(el,rows)=>{
    el.replaceChildren(...rows.map(text=>create('li',text)));el.hidden=!rows.length;
  };
  let selectedFlex='';
  let team=Array.from(form.querySelectorAll('[data-party-member]')).slice(0,3).map(member=>member.dataset.partySelectedUnit||'');
  function paint(){
    const check=checkWbelLineup({...state,team},roster);
    get('[data-wbel-verdict]').textContent=check.valid?'Passes listed WBEL checks':check.lineupCount<3?'Build a 3-unit lineup':'Check lineup';
    get('[data-wbel-core-status]').textContent=state.core.filter(valid).length+'/6 eligible';
    get('[data-wbel-cost]').textContent=(check.cost===null?'WBEL cost unconfirmed':'WBEL cost '+check.cost)+(state.cap?' / '+state.cap:' · no event cap set')+
      ' · '+check.coreUsed+'/3 from your core';
    get('[data-wbel-battle-units]').replaceChildren(...team.map((id,i)=>{
      const r=roster[id], label=r?.eligible===true?'T'+r.tier+' · '+r.cost:r?.eligible===false?'Banned':id?'Needs confirmation':'';
      return create('li',(r?.name||(id?'Unlisted unit':'Slot '+(i+1)+' empty'))+(label?' · '+label:'')+(state.core.includes(id)&&id?' · Core':''));
    }));
    writeList(get('[data-wbel-issues]'),check.teamIssues);
    writeList(get('[data-wbel-core-issues]'),check.coreIssues);
    selectedFlex=check.valid&&check.flex.length===1?check.flex[0]:'';
    use.hidden=!selectedFlex;use.textContent=selectedFlex?'Mark '+roster[selectedFlex].name+' used as flex':'';
    reset.hidden=!state.burned.length;
    const burned=get('[data-wbel-burned]');burned.replaceChildren();
    for(const id of state.burned){
      const undo=create('button','Undo '+roster[id].name);undo.type='button';undo.className='button client-enamel';
      undo.addEventListener('click',()=>{state.burned=state.burned.filter(x=>x!==id);write();paint();});
      burned.append(undo);
    }
    inputs.forEach((button,i)=>{
      const row=roster[state.core[i]];
      const numeral=create('span',['I','II','III','IV','V','VI'][i]);numeral.className='wbel-core-numeral';
      numeral.setAttribute('aria-hidden','true');
      const legal=!row||valid(state.core[i]);
      button.toggleAttribute('data-wbel-ineligible',!legal);
      button.replaceChildren(numeral,create('strong',row?.name||'Choose a unit'));
      if(!legal)button.append(create('small',row.eligible===false?'Banned · replace':'Eligibility unconfirmed'));
      button.setAttribute('aria-label','Choose core unit '+(i+1)+(row?': '+row.name:''));
    });
  }
  use.addEventListener('click',()=>{if(selectedFlex){state.burned=[...new Set([...state.burned,selectedFlex])];write();paint();}});
  reset.addEventListener('click',()=>{if(window.confirm('Clear the used flex list for playoffs?')){state.burned=[];write();paint();}});
  document.addEventListener('wbel-team-rendered',event=>{
    team=event.detail.slice(0,3).map(unit=>{
      if(!unit)return '';
      if(!Object.hasOwn(roster,unit.id))roster[unit.id]={name:unit.name,eligible:null};
      return unit.id;
    });paint();
  });
  paint();
}
mountWbel();
