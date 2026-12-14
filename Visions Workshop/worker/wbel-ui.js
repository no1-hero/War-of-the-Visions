import {checkWbelLineup} from './wbel-rules.v1.js';
function mountWbel(){
  const root=document.querySelector('[data-wbel-check]'),form=document.querySelector('[data-party-form]');
  if(!root||!form)return;
  const get=sel=>root.querySelector(sel), roster=JSON.parse(get('[data-wbel-data]').textContent);
  const key='visions-workshop:wbel-core:v1';
  const read=()=>{try{return JSON.parse(localStorage.getItem(key)||'{}')??{}}catch{return {}}};
  const old=read(), valid=id=>Object.hasOwn(roster,id)&&roster[id].eligible===true;
  const state={core:Array.from({length:6},(_,i)=>valid(old.core?.[i])?old.core[i]:''),burned:Array.isArray(old.burned)?old.burned.filter(valid):[],
    cap:Number.isInteger(old.cap)&&old.cap>0&&old.cap<=9999?old.cap:null};
  const choices=Object.entries(roster).filter(([,r])=>r.eligible===true).sort((a,b)=>a[1].name.localeCompare(b[1].name));
  const create=(tag,text)=>Object.assign(document.createElement(tag),{textContent:text||''});
  const write=()=>{try{localStorage.setItem(key,JSON.stringify(state));}catch{}};
  const inputs=state.core.map((id,i)=>{
    const label=create('label','Core '+(i+1)),select=create('select');
    select.append(new Option('Choose a unit',''),...choices.map(([id,r])=>new Option(r.name+' · T'+r.tier,id)));
    select.value=id;label.append(select);get('[data-wbel-core]').append(label);
    select.addEventListener('change',()=>{state.core[i]=select.value;write();paint();});
    return select;
  });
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
    get('[data-wbel-core-status]').textContent=state.core.filter(Boolean).length+'/6';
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
    for(let i=0;i<inputs.length;i++)for(const option of inputs[i].options)
      option.disabled=Boolean(option.value&&state.core.some((id,j)=>i!==j&&id===option.value)&&inputs[i].value!==option.value);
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
