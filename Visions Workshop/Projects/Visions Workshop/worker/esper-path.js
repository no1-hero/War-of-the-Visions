// Find the least additional SP route from the board center through already active nodes.
function planEsperPath(board, selected, stage, target, includeRoute=false) {
  const nodes=new Map(board.nodes.map(node=>[node.id,node]));
  const next=new Map([[0,[]],...board.nodes.map(node=>[node.id,[]])]);
  for(const [a,b] of board.edges) {
    next.get(a)?.push(b);
    next.get(b)?.push(a);
  }
  if(!nodes.has(target)||!board.budgets[stage-1])return {available:false,reason:'Node unavailable'};
  const budget=board.budgets[stage-1].sp;
  const spent=[...selected].reduce((sum,id)=>sum+(nodes.get(id)?.sp||0),0);
  const best=new Map([[0,{cost:0,added:[],id:0,route:[]}]]);
  const settled=new Set();
  while(true) {
    const candidate=[...best.values()].filter(p=>!settled.has(p.id))
      .sort((a,b)=>a.cost-b.cost||a.added.length-b.added.length||a.id-b.id)[0];
    if(!candidate)break;
    if(candidate.id===target) {
      const within=spent+candidate.cost<=budget;
      return {available:within,reason:within?'':'Not enough SP for the full path',added:candidate.added,cost:candidate.cost,...(includeRoute?{route:candidate.route}:{})};
    }
    settled.add(candidate.id);
    for(const id of next.get(candidate.id)||[]) {
      const node=nodes.get(id);
      if(settled.has(id)||!node||node.awake>stage)continue;
      const added=selected.has(id)?candidate.added:[...candidate.added,id];
      const cost=candidate.cost+(selected.has(id)?0:node.sp);
      const prior=best.get(id);
      if(!prior||cost<prior.cost||cost===prior.cost&&added.length<prior.added.length)best.set(id,{cost,added,id,route:[...candidate.route,id]});
    }
  }
  return {available:false,reason:nodes.get(target).awake>stage?'Requires '+nodes.get(target).awake+'★':'Path is locked at this awakening'};
}

// Tighten only long on-tile captions. The underlying game name stays in the title and focus text.
function esperTileCaption(name) {
  if (name.length<=22) return name;
  return name
    .replace(/Phys Dmg Reduction for Wider Attack Area\b/gi,'Wide Area Phys DR')
    .replace(/Magic Dmg Reduction for Wider Attack Area\b/gi,'Wide Area Magic DR')
    .replace(/Non-Attack Ability Activation Time Reduction\b/gi,'Non-Attack Cast Down')
    .replace(/Attack Ability Activation Time Reduction\b/gi,'Attack Cast Time Down')
    .replace(/(?:Damage|Dmg) Reduction\b/gi,'DR')
    .replace(/Attack Res Piercing Rate\b/gi,'Res Pierce')
    .replace(/Piercing Rate\b/gi,'Pierce')
    .replace(/Evocation Gauge Acquisition\b/gi,'Evocation Gauge')
    .replace(/AP Acquisition Modifier\b/gi,'AP Acquisition')
    .replace(/Critical Evasion Rate\b/gi,'Crit Evasion')
    .replace(/Debuff Reduction Rate\b/gi,'Debuff Reduction');
}

function esperComparisonRoute(board,selected,stage,target){
  const plan=planEsperPath(board,selected,stage,target,true);
  const budget=board.budgets[stage-1]?.sp, byId=new Map(board.nodes.map(node=>[node.id,node]));
  const spent=[...selected].reduce((sum,id)=>sum+(byId.get(id)?.sp||0),0);
  if(!plan.route)return {...plan,budget,spent};
  return {...plan,budget,spent,remaining:budget-spent-plan.cost,
    route:plan.route.map(id=>{
      const node=byId.get(id);
      return {id,label:node.label,sp:node.sp,purchased:selected.has(id),
        unmodeled:!node.effects?.length||node.effects.some(([,calc,value,linked])=>linked||![1,2,3].includes(calc)||!Number.isFinite(value))};
    })};
}
