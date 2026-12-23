import { CT_THRESHOLD, HASTE_RATE, affinityAgility, tickGain } from './turn-calculator.js';

const EPS = 1e-9;
const STANCE = new Set(['normal','haste','slow']);
const ACTION = {'100':'Move + Act','80':'Move or Act','60':'Wait'};
const EVENT = {quicken:'Quicken',ct:'CT change',haste:'Haste',slow:'Slow',stop:'Stop'};
const validAgi = value => Number.isFinite(value) && value >= 1 && value <= 999;
const inRange = (value,min,max) => Number.isFinite(value) && value >= min && value <= max;
const fmt = value => Number(value.toFixed(2)).toString();
// Count completed 100-CT turns, not free Quicken turns. Same-tick
// readiness is not a lap, even when the engine resolves a tiebreak first.
export function summarizeDamageLaps(turns, limit) {
  const ticks=[0,1].map(unit=>[...new Set(turns.filter(t=>t.unit===unit&&t.reachedThreshold!==false).map(t=>t.tick))]);
  return ticks.map((own,unit)=>{
    const other=ticks[1-unit], firstOpponentTick=other[0]??null;
    const beforeOpponentFirst=own.filter(t=>firstOpponentTick===null||t<firstOpponentTick).length;
    const laps=[],near=[];
    let boundary=-1;
    for(const answer of [...other,limit+1]){
      const inWindow=own.filter(t=>t>boundary&&t<answer);
      for(const tick of inWindow.slice(1))laps.push({tick,opponentTick:answer<=limit?answer:null});
      if(inWindow.length===1&&answer<=limit){
        const tick=own.find(t=>t>=answer);
        if(tick!==undefined&&tick-answer<=1)near.push({tick,opponentTick:answer,margin:tick-answer});
      }
      boundary=answer;
    }
    return {beforeOpponentFirst,firstOpponentTick,laps,near};
  });
}

// A two-unit what-if, not Map Browser. Events occur after the specified
// completed turn; no AP, hit, target, cast, AI, or movement is inferred.
export function forecastDamageTempo(units, events=[], { limit=40, carry=true }={}) {
  if(!Array.isArray(units)||units.length!==2||!Number.isInteger(limit)||limit<1||limit>200||
    units.some(u=>!validAgi(u.agi)||!STANCE.has(u.status)||!inRange(u.start,0,100)||!(u.spend in ACTION)))return null;
  if(!Array.isArray(events)||events.length>12||events.some(e=>
    !Object.hasOwn(EVENT,e.kind)||![0,1].includes(e.actor)||![0,1].includes(e.target)||!Number.isInteger(e.turn)||!inRange(e.turn,1,9)||
    e.kind==='ct'&&(!inRange(e.amount,-100,100)||!e.amount)||
    ['haste','slow','stop'].includes(e.kind)&&(!Number.isInteger(e.duration)||!inRange(e.duration,1,e.kind==='stop'?100:10))))return null;
  const state=units.map((u,index)=>({...u,index,ct:u.start,turns:0,last:-1,stopUntil:0,quicken:0,statusTurns:u.statusTurns??null}));
  const turns=[],trace=[],curves=state.map(()=>[]);
  let order=0;
  const statusRows=(tick)=>state.map(u=>({
    ct:u.ct, status:u.status, stopped:tick<u.stopUntil, quicken:Boolean(u.quicken),
  }));
  const note=(tick,u,kind,detail)=>trace.push({tick,unit:u.index,kind,detail});
  function apply(e,tick){
    const u=state[e.target], label=EVENT[e.kind];
    if(e.kind==='stop'){
      u.stopUntil=Math.max(u.stopUntil,tick+e.duration+1); // exactly duration subsequent clock ticks.
      u.quicken=0;
      note(tick,u,label,'CT frozen for '+e.duration+' ticks');
    }else if(e.kind==='ct'||e.kind==='quicken'){
      if(tick<u.stopUntil){note(tick,u,label,'Blocked by Stop');return;}
      if(e.kind==='quicken'){
        if(!u.quicken)u.quicken=++order;
        note(tick,u,label,'Next turn');
      }else{
        const before=u.ct;u.ct=Math.max(0,u.ct+e.amount);
        note(tick,u,label,fmt(before)+' → '+fmt(u.ct)+' CT');
      }
    }else{
      u.status=e.kind;u.statusTurns=e.duration;
      note(tick,u,label,e.duration+' recipient turns');
    }
  }
  let exactOpeningTie=false;
  for(let tick=0;tick<=limit;tick++){
    if(tick>0)for(const u of state)if(tick>=u.stopUntil)u.ct+=tickGain(u.agi,u.status,HASTE_RATE);
    const before=statusRows(tick);
    // Each unit can act naturally once per tick. Quicken is a separate
    // queued turn; do not silently convert a direct CT grant into Quicken.
    for(let n=0;n<events.length+2;n++){
      const ready=state.filter(u=>tick>=u.stopUntil&&(u.quicken||u.last!==tick&&u.ct>=CT_THRESHOLD-EPS))
        .sort((a,b)=>Number(Boolean(b.quicken))-Number(Boolean(a.quicken))||
          (a.quicken&&b.quicken?a.quicken-b.quicken:0)||
          (Math.abs(a.ct-b.ct)>EPS?b.ct-a.ct:b.agi-a.agi||a.index-b.index));
      if(!ready.length)break;
      if(!turns.length&&ready.length===2&&!ready[0].quicken&&!ready[1].quicken&&
        Math.abs(ready[0].ct-ready[1].ct)<=EPS&&ready[0].agi===ready[1].agi)exactOpeningTie=true;
      const u=ready[0],quicken=!!u.quicken,reachedThreshold=u.ct>=CT_THRESHOLD-EPS;
      if(quicken){u.quicken=0;u.ct=Math.max(CT_THRESHOLD,u.ct);}
      const ct=u.ct;u.ct=Math.max(0,(carry?ct:CT_THRESHOLD)-u.spend);
      u.turns++;u.last=tick;turns.push({unit:u.index,tick,turn:u.turns,ct,after:u.ct,quicken,reachedThreshold});
      if(u.statusTurns!==null&&u.statusTurns>0&&!--u.statusTurns){note(tick,u,u.status==='haste'?'Haste':'Slow','Expired');u.status='normal';}
      for(const e of events)if(e.actor===u.index&&e.turn===u.turns)apply(e,tick);
    }
    const after=statusRows(tick);
    for(const [i,u] of state.entries())curves[i].push({tick,ready:before[i].ct,after:after[i].ct});
  }
  const lapCounts=summarizeDamageLaps(turns,limit);
  const lap=lapCounts.map(row=>row.beforeOpponentFirst>1);
  return {turns,trace,curves,lap,lapCounts,exactOpeningTie,limit};
}
const node=(tag,text,attrs={})=>{
  const e=document.createElement(tag);if(text!=null)e.textContent=text;
  for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);
  return e;
};
const select=(pairs,selected)=>{const x=node('select');for(const [value,label] of pairs)x.append(node('option',label,{value}));x.value=selected;return x;};
const input=(value,min,max,step=1)=>{const x=node('input',null,{type:'number',min,max,step});x.value=value??'';return x;};
const label=(title,control)=>{const l=node('label');l.append(node('span',title),control);return l;};
const svg=(tag,attrs={})=>{const e=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);return e;};
function chart(result,names){
  const out=svg('svg',{viewBox:'0 0 460 140',role:'img','aria-label':'Charge time climbs toward 100 and drops after each action for '+names.join(' and ')});
  const horizon=Math.max(5, Math.min(40, Math.max(...[0,1].map(i=>result.turns.find(t=>t.unit===i&&t.turn===2)?.tick??40))+1));
  const curves=result.curves.map(c=>c.slice(0,horizon+1));
  const top=Math.max(115,...result.turns.filter(t=>t.tick<=horizon).map(t=>t.ct),...curves.flatMap(c=>c.map(p=>Math.max(p.ready,p.after))));
  const x=t=>48+390*t/horizon,y=v=>112-95*v/top;
  const cap=svg('path',{d:'M48 '+y(100)+'H438',class:'tempo-threshold'});out.append(cap);
  for(const [v,l] of [[0,'0 CT'],[100,'100 CT']]){const t=svg('text',{x:4,y:y(v)+3,class:'tempo-axis'});t.textContent=l;out.append(t);}
  for(const tick of [...new Set([0,Math.round(horizon/2),horizon])]){const t=svg('text',{x:x(tick),y:133,'text-anchor':'middle',class:'tempo-axis'});t.textContent='Tick '+tick;out.append(t);}
  for(const [i,c] of curves.entries()){
    const d=c.map(({tick,ready,after},index)=>index?'H'+x(tick)+'V'+y(ready)+'V'+y(after):'M'+x(tick)+' '+y(ready)+'V'+y(after)).join('');
    out.append(svg('path',{d,class:'tempo-line tempo-line-'+i}));
    for(const turn of result.turns.filter(t=>t.unit===i&&t.tick<=horizon).slice(0,8)){
      const p=svg('circle',{cx:x(turn.tick),cy:y(turn.ct),r:3.5,class:'tempo-mark tempo-line-'+i});
      const title=svg('title');title.textContent=names[i]+' · turn '+turn.turn+' · tick '+turn.tick; p.append(title);out.append(p);
    }
  }
  return out;
}
export function mountDamageTempo(root){
  const output=root.querySelector('[data-tempo-output]'), unitFields=root.querySelector('[data-tempo-units]'), eventFields=root.querySelector('[data-tempo-events]');
  const eventAdd=root.querySelector('[data-tempo-add]');
  const pairs=()=>[['0',matchup?.units[0].name??'Attacker'],['1',matchup?.units[1].name??'Target']];
  let matchup,fields=[],rows=[];
  const clearEvents=()=>{rows=[];eventFields.replaceChildren();eventAdd.disabled=false;};
  function addEvent(){
    if(rows.length>=12)return;
    const box=node('div',null,{class:'tempo-event'});
    const r={box,actor:select(pairs(),'0'),turn:input(1,1,9),target:select(pairs(),'0'),kind:select(Object.entries(EVENT),'quicken'),
      amount:input(20,-100,100,.1),duration:input(3,1,10)};
    const amt=label('CT points (+/−)',r.amount),dur=label('Duration',r.duration);
    const remove=node('button','Remove event',{type:'button',class:'button client-enamel'});
    const visibility=()=>{
      amt.hidden=r.kind.value!=='ct';dur.hidden=!['haste','slow','stop'].includes(r.kind.value);
      r.duration.max=r.kind.value==='stop'?'100':'10';if(r.kind.value==='stop')r.duration.value=30;
      dur.firstChild.textContent=r.kind.value==='stop'?'Clock ticks':'Recipient turns';
    };
    r.kind.addEventListener('change',visibility);visibility();
    remove.addEventListener('click',()=>{rows=rows.filter(d=>d!==r);box.remove();eventAdd.disabled=false;draw();});
    box.append(label('After this unit acts',r.actor),label('Turn number',r.turn),label('Effect',r.kind),label('Recipient',r.target),amt,dur,remove);
    eventFields.append(box);rows.push(r);eventAdd.disabled=rows.length>=12;r.actor.focus();draw();
  }
  function readUnit(row,i){
    const f=fields[i];const raw=f.agi.value===''?row.agi:f.agi.valueAsNumber;
    const affinity=f.affinity.valueAsNumber;
    if(affinity>0&&!validAgi(row.basic)&&!validAgi(f.basic.valueAsNumber))return {error:'Enter '+row.name+'’s Basic AGI to model affinity.'};
    const inputs=[f.agi,f.start,f.affinity,f.basic];
    if(inputs.some(c=>!c.validity.valid)||!validAgi(raw))return {error:'Enter '+row.name+'’s Battle AGI or load a build that includes it.'};
    return {agi:affinityAgility(raw,f.basic.value===''?row.basic??0:f.basic.valueAsNumber,affinity),
      start:f.start.valueAsNumber,spend:Number(f.spend.value),status:f.status.value};
  }
  function draw(){
    if(!matchup)return;
    const names=matchup.units.map(u=>u.name);
    const units=matchup.units.map(readUnit);
    const invalid=units.find(u=>u.error);
    if(invalid){output.replaceChildren(node('p',invalid.error,{role:'status',class:'source-note'}));return;}
    if(rows.some(r=>!r.turn.validity.valid||(!r.amount.closest('label').hidden&&!r.amount.validity.valid)||
      (!r.duration.closest('label').hidden&&!r.duration.validity.valid))){
      output.replaceChildren(node('p','Check the timing event values.',{role:'status'}));return;
    }
    const events=rows.map(r=>({actor:Number(r.actor.value),turn:r.turn.valueAsNumber,target:Number(r.target.value),kind:r.kind.value,amount:r.amount.valueAsNumber,duration:r.duration.valueAsNumber}));
    const carry=root.querySelector('[data-tempo-carry]').checked;
    const result=forecastDamageTempo(units,events,{carry});
    if(!result){output.replaceChildren(node('p','Check the entered speed and timing values.',{role:'status'}));return;}
    const first=result.turns[0];
    const title=result.exactOpeningTie?'Opening tie in this forecast':first?names[first.unit]+' acts first · tick '+first.tick:'Neither unit acts within 40 ticks';
    const header=node('div',null,{class:'tempo-head',role:'status'});header.append(node('strong',title));
    if(result.exactOpeningTie)header.append(node('p','Exact opening tie: input order is only a preview tiebreak.'));
    const lapGrid=node('div',null,{class:'tempo-lap-grid'});
    const lapList=node('ul',null,{class:'tempo-events-list','aria-label':'Lap and near-lap ticks'});
    for(const [i,name] of names.entries()){
      const {beforeOpponentFirst,firstOpponentTick,laps,near}=result.lapCounts[i];
      const unit=node('div',null,{class:'tempo-lap-unit'});
      const other=names[1-i];
      unit.append(node('strong',name,{class:'tempo-series-'+i}));
      unit.append(node('p',beforeOpponentFirst+' at 100 CT'+(firstOpponentTick===null?' · no opposing 100 CT in window':' before '+other+'’s first (tick '+firstOpponentTick+')')));
      const second=result.turns.find(t=>t.unit===i&&t.turn===2);
      if(second)unit.append(node('p','Second turn: tick '+second.tick+(second.quicken?' (Quicken)':'')));
      unit.append(node('p',laps.length+' '+(laps.length===1?'lap':'laps')+' · '+near.length+' '+(near.length===1?'near-lap':'near-laps')));
      if(near.length){
        const firstNear=near[0];
        unit.append(node('p','First near-lap: tick '+firstNear.tick+(firstNear.margin===0?' · same tick':' · 1 tick after '+other)));
      }
      for(const row of laps)lapList.append(node('li',name+' lap at tick '+row.tick+(row.opponentTick===null?' · no answer in window':' · '+other+' answers at '+row.opponentTick)));
      for(const row of near)lapList.append(node('li',name+' near-lap at tick '+row.tick+' · '+other+' reaches 100 at tick '+row.opponentTick));
      lapGrid.append(unit);
    }
    header.append(lapGrid,node('p','Through tick '+result.limit+': each extra 100-CT turn before the other answers is a lap. Same tick or one tick late is a near-lap. Free Quicken turns don’t count.',{class:'source-note'}));
    const legend=node('div',null,{class:'tempo-legend'});names.forEach((n,i)=>legend.append(node('span',n+' · '+fmt(units[i].agi)+' effective AGI',{class:'tempo-series-'+i})));
    const list=node('ol',null,{class:'tempo-timing-list','aria-label':'Opening turn timeline'});
    for(const t of result.turns.slice(0,10))list.append(node('li','Tick '+t.tick+' · '+names[t.unit]+' '+t.turn+(t.quicken?' (Quicken)':'')+
      ' · '+fmt(t.ct)+' → '+fmt(t.after)+' CT',{class:'tempo-series-'+t.unit}));
    const eventsList=node('ul',null,{class:'tempo-events-list'});
    for(const e of result.trace)eventsList.append(node('li','Tick '+e.tick+' · '+names[e.unit]+' · '+e.kind+' · '+e.detail));
    const data=node('details');data.append(node('summary','Timing details and event log'),list);
    if(result.trace.length)data.append(eventsList);
    if(lapList.children.length)data.append(lapList);
    if(events.length&&!result.trace.length)data.append(node('p','No entered event triggered within the forecast.'));
    const limits=node('p',(events.length?'What-if: events fire only where you placed them. ':'Baseline: no triggered abilities. ')+
      'Stats-only, 40 ticks. Damage buffs are not imported as timing events. Opening Haste/Slow stay active until changed; entered events have the specified duration. No movement, hit, or cast outcomes are assumed.',{class:'source-note'});
    output.replaceChildren(header,legend,chart(result,names),limits,data);
  }
  function load(){
    const next=root.workshopMatchup;if(!next)return;
    const key=JSON.stringify(next);
    if(load.key===key)return;
    const reset=matchup&&JSON.stringify(matchup.units.map(u=>[u.key,u.name,u.source]))!==JSON.stringify(next.units.map(u=>[u.key,u.name,u.source]))||matchup?.mode!==next.mode;
    load.key=key;matchup=next;
    if(reset||!fields.length){
      clearEvents();unitFields.replaceChildren();
      fields=next.units.map(u=>{
        const box=node('fieldset'); const f={box,agi:input('',1,999,'any'),basic:input('',1,999,'any'),
          start:input(0,0,100,.1),affinity:input(0,0,100,'any'),status:select(Object.entries({normal:'Normal',haste:'Haste ×1.42',slow:'Slow ×0.50'}),'normal'),
          spend:select(Object.entries(ACTION),'100')};
        f.agi.placeholder=u.agi??'Not loaded';f.basic.placeholder=u.basic??'Not loaded';
        box.append(node('legend',u.name),node('p',u.source+(u.estimated?' · approximate build':''),{class:'source-note'}),
          label('Battle AGI override',f.agi),label('Basic AGI override',f.basic),label('Starting CT',f.start),label('Affinity bonus (%)',f.affinity),
          label('Opening speed status',f.status),label('CT spent each turn',f.spend));
        unitFields.append(box);return f;
      });
    }
    root.querySelector('[data-tempo-context]').textContent=next.mode+' · uses the selected build snapshots, not Formation defaults';
    draw();
  }
  root.addEventListener('workshop-tempo-matchup',load);
  for(const type of ['input','change'])root.addEventListener(type,e=>{e.stopPropagation();draw();});
  eventAdd.addEventListener('click',addEvent);
  load();
}
const panel=globalThis.document?.querySelector('[data-damage-tempo]');
if(panel)mountDamageTempo(panel);
