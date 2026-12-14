// Pure selection logic used by the reference, Formation, and dossier pickers.
const esperStatOrder=['hp','mp','ap','atk','mag','dex','spd','luk'];
const esperCriterionFields=[...esperStatOrder,'element','recorded-board','recorded-evocation'];
const esperCriterionOperators=[['gte','At least (≥)'],['lte','At most (≤)'],['gt','Greater than (>)'],['lt','Less than (<)'],['eq','Equals / is'],['ne','Does not equal / is not'],['blank','Not recorded']];
const esperCriterionKeys=['esper-join',...['1','2'].flatMap(n=>['esper-field','esper-op','esper-value'].map(key=>key+n))];
const esperCriterionElements=['fire','ice','wind','earth','lightning','water','light','dark','non elemental'];

function esperCriterionSettings(params,n){
  const field=params.get('esper-field'+n),op=params.get('esper-op'+n)||'';
  if(!esperCriterionFields.includes(field))return {field:'',op:'',value:'',ready:false};
  const numeric=esperStatOrder.includes(field);
  const allowed=numeric?esperCriterionOperators.map(([id])=>id):['eq','ne','blank'];
  const value=(params.get('esper-value'+n)||'').trim().slice(0,32);
  if(!allowed.includes(op))return {field,op:'',value,ready:false};
  return {field,op,value,ready:op==='blank'||value!==''};
}
function esperFilterSettings(params,defaultSort='spd'){
  const q=(params.get('q')||'').trim().slice(0,100);
  const statKeys=['name',...esperStatOrder];
  const sort=statKeys.includes(params.get('sort'))?params.get('sort'):defaultSort;
  const stat=esperStatOrder.includes(params.get('stat'))?params.get('stat'):'';
  const order=['asc','desc'].includes(params.get('order'))?params.get('order'):'';
  const minRaw=(params.get('min')||'').trim();
  return {q,sort,stat,order,min:stat&&/^\d{1,6}$/.test(minRaw)?Number(minRaw):null,
    element:(params.get('element')||'').slice(0,30),board:(params.get('board')||'').slice(0,120),evocation:(params.get('evocation')||'').slice(0,30),
    criteria:[esperCriterionSettings(params,1),esperCriterionSettings(params,2)],criterionJoin:params.get('esper-join')==='or'?'or':'and'};
}
function matchEsperCriterion(row,criterion){
  const {field,op,value}=criterion;
  const numeric=esperStatOrder.includes(field);
  if(numeric){
    const recorded=row.statValues?.[field];
    if(op==='blank')return !Number.isFinite(recorded);
    if(!Number.isFinite(recorded)||!/^[+-]?\d{1,6}(?:\.\d{1,2})?$/.test(value))return false;
    const target=Number(value);
    return ({gte:recorded>=target,lte:recorded<=target,gt:recorded>target,lt:recorded<target,eq:recorded===target,ne:recorded!==target})[op]===true;
  }
  if(field==='element'){
    const recorded=(row.elements||[]).map(lookupText).filter(value=>esperCriterionElements.includes(value));
    if(op==='blank')return recorded.length===0;
    const target=lookupText(value);
    if(!recorded.length||!esperCriterionElements.includes(target))return false;
    return op==='eq'?recorded.includes(target):!recorded.includes(target);
  }
  const recorded=field==='recorded-board'?row.boardRecorded:field==='recorded-evocation'?row.evocationRecorded:null;
  if(op==='blank')return typeof recorded!=='boolean';
  const target=value.toLowerCase();
  if(typeof recorded!=='boolean'||!['yes','no'].includes(target))return false;
  return (recorded===(target==='yes'))===(op==='eq');
}
function filterEspers(rows,filters){
  const {q,sort,stat,order,min,element,board,evocation,criteria=[],criterionJoin}=filters;
  const active=criteria.filter(criterion=>criterion.ready);
  const words=lookupText(q).split(' ').filter(Boolean);
  const direction=(order||(sort==='name'?'asc':'desc'))==='asc'?1:-1;
  const byName=(a,b)=>a.name.localeCompare(b.name,'en')||a.id.localeCompare(b.id,'en');
  return rows.filter(row=>words.every(word=>lookupText(row.name+' '+(row.evocationName||'')+' '+row.id).includes(word))&&
    (!element||row.elements.includes(element))&&(!stat||(row.statValues[stat]??-Infinity)>=(min??1))&&
    (!board||Object.hasOwn(row.boardBonuses,board))&&(!evocation||row.evocationFacets.includes(evocation))&&
    (!active.length||(criterionJoin==='or'?active.some(c=>matchEsperCriterion(row,c)):active.every(c=>matchEsperCriterion(row,c)))))
    .sort((a,b)=>{
      if(sort==='name')return direction*byName(a,b);
      const av=a.statValues[sort],bv=b.statValues[sort],hasA=Number.isFinite(av),hasB=Number.isFinite(bv);
      return Number(hasB)-Number(hasA)||(hasA&&hasB?direction*(av-bv):0)||byName(a,b);
    });
}
