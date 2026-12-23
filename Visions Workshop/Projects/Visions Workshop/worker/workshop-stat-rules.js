// Bounded, data-only comparison grammar. Never executes a query as JavaScript.
const workshopStatRuleLength=320;
const workshopStatAliases={agi:'spd',agility:'spd',luck:'luk',evasion:'avd',evade:'avd',accuracy:'hit',acc:'hit',aim:'hit',
  spirit:'mnd',spr:'mnd',tp:'mp',crit:'crt',critevasion:'crta',move:'mov',jump:'jmp'};
function workshopStatRules(source,fields){
  const input=String(source??'').trim().toLowerCase();
  if(!input)return {error:'',match:()=>true,comparisons:[]};
  const invalid=message=>({error:message,match:()=>false,comparisons:[]});
  if(input.length>workshopStatRuleLength)return invalid('Stat rule is too long.');
  const scan=/\s*([a-z][a-z0-9-]*|[+-]?\d{1,6}(?:\.\d{1,4})?|>=|<=|!=|==|[<>=()&|!])/gy;
  const tokens=[];
  while(scan.lastIndex<input.length){
    const result=scan.exec(input);
    if(!result)return invalid('Use stat comparisons, AND, OR, NOT, or parentheses.');
    tokens.push(result[1]);
  }
  let i=0;
  const comparisons=[];
  const take=(...expected)=>expected.includes(tokens[i])?(i++,true):false;
  const one=()=>{
    if(take('(')){
      const nested=or();
      if(!take(')'))throw Error('Close the open parenthesis.');
      return nested;
    }
    const name=tokens[i++];
    const key=fields.includes(name)?name:Object.hasOwn(workshopStatAliases,name)?workshopStatAliases[name]:'';
    if(!fields.includes(key))throw Error(name?'Unknown stat: '+name+'.':'Enter a stat comparison.');
    if(take('missing'))return row=>!Number.isFinite(row[key]);
    const op=tokens[i++];
    if(!['>=','<=','>','<','=','==','!='].includes(op))throw Error('Choose a comparator after '+name+'.');
    const value=tokens[i++];
    if(!/^[+-]?\d{1,6}(?:\.\d{1,4})?$/.test(value??''))throw Error('Enter a numeric value after '+op+'.');
    const wanted=Number(value);
    comparisons.push({key,op,value:wanted});
    return row=>{
      const actual=row[key];
      if(!Number.isFinite(actual))return false;
      return ({'>=':actual>=wanted,'<=':actual<=wanted,'>':actual>wanted,'<':actual<wanted,
        '=':actual===wanted,'==':actual===wanted,'!=':actual!==wanted})[op];
    };
  };
  const unary=()=>{if(take('not','!')){const inner=unary();return row=>!inner(row);}return one();};
  const and=()=>{const parts=[unary()];while(take('and','&'))parts.push(unary());return row=>parts.every(test=>test(row));};
  const or=()=>{const parts=[and()];while(take('or','|'))parts.push(and());return row=>parts.some(test=>test(row));};
  try{
    const evaluate=or();
    if(i!==tokens.length)throw Error('Join comparisons with AND or OR.');
    return {error:'',match:row=>evaluate(row||{}),comparisons};
  }catch(e){return invalid(e.message);}
}
function workshopAppendStatRequirement(existing,key,op,value,fields){
  const number=String(value??'').trim();
  if(!fields.includes(key)||!['>=','<=','>','<','=','!='].includes(op)||!/^[+-]?\d{1,6}(?:\.\d{1,4})?$/.test(number))
    return {error:'Choose a stat, an operator, and a numeric value.'};
  const field=({spd:'AGI',luk:'Luck',hit:'Accuracy',avd:'Evasion',mnd:'SPR',mp:'TP'})[key]||key;
  const term=field+' '+op+' '+number, current=String(existing??'').trim();
  const rule=current?'('+current+') AND '+term:term;
  const {error}=workshopStatRules(rule,fields);
  return error?{error}:{rule,error:''};
}
function workshopStatRuleInput(value,facets,basis,{showFields=true,exampleRule,label='Stat rule'}={}){
  if(!facets.length)return '';
  const keys=facets.map(([key])=>key);
  const example=exampleRule??(keys.includes('spd')&&keys.includes('luk')?'AGI >= 5 AND Luck >= 10':facets[0][0].toUpperCase()+' >= 10');
  const error=workshopStatRules(value,keys).error;
  return '<div class="workshop-stat-rule-control"><label>'+e(label)+' <input type="text" name="stat-rule" data-workshop-stat-rule="'+e(keys.join(','))+
    '" maxlength="'+workshopStatRuleLength+'" placeholder="'+e(example)+'" value="'+e(value||'')+'"'+(error?' aria-invalid="true"':'')+'></label>'+
    '<p class="gear-filter-note">Use '+e(example)+', NOT, OR, or parentheses. '+e(basis)+
    (showFields?' Fields: '+e(facets.map(([key,label])=>(workshopStatAliases[label.toLowerCase()]===key?label:key.toUpperCase())).join(', '))+'.':'')+'</p>'+
    '<p data-stat-rule-feedback role="status"'+(error?'':' hidden')+'>'+e(error)+'</p></div>';
}
function workshopSyncStatRule(field){
  const feedback=field?.closest('.workshop-stat-rule-control')?.querySelector('[data-stat-rule-feedback]');
  if(!feedback)return;
  const {error}=workshopStatRules(field.value,field.dataset.workshopStatRule.split(','));
  feedback.hidden=!error;
  if(feedback.textContent!==error)feedback.textContent=error;
  if(error)field.setAttribute('aria-invalid','true');else field.removeAttribute('aria-invalid');
}
