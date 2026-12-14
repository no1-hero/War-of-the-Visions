const vcDisplayKey=row=>[row.scope?.[0],row.conditionId,row.effectType,row.calculation,row.name,row.value,row.trigger].join('|');
// Pure renderer shared by the catalog, card details and both equip pickers.
// All data is escaped, and icon sources are restricted to bundled Workshop art.
const vcReportEscape=value=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
function vcMechanicsMarkup(rows,{sub=false,className='',compactPartyRecipients=false}={}){
  const safe=vcReportEscape;
  const scopes=[['party',sub?'Sub Card party abilities':'Party abilities'],['bestowed','Bestowed on wearer'],['active','Granted abilities']];
  const sections=scopes.map(([scope,title])=>{
    const groups=new Map(), scoped=rows.filter(row=>row.scope===scope);
    for(const row of scoped){
      const key=JSON.stringify([row.conditionId,row.audience,row.modeLabel,row.recipients,row.status,row.trigger,row.triggerLabel]);
      if(!groups.has(key))groups.set(key,[]);
      const group=groups.get(key);
      if(!group.some(other=>other.name===row.name&&other.amount===row.amount&&other.note===row.note))group.push(row);
    }
    if(!groups.size)return '';
    const renderedRestrictions=new Set();
    return '<span class="vc-mechanics-section" data-vc-effect-scope="'+scope+'"><strong class="vc-mechanics-title">'+title+'</strong>'+
      [...groups.values()].sort((a,b)=>Number(!!a[0].muted)-Number(!!b[0].muted)||
        Number(b.some(r=>r.featured))-Number(a.some(r=>r.featured))).map(group=>{
      const {audience,modeLabel,icons,recipients,status,trigger,triggerLabel,muted}=group[0];
      const restrictionKey=JSON.stringify([group[0].conditionId,audience,modeLabel,icons,recipients,status,Boolean(muted)]);
      const alreadyShown=renderedRestrictions.has(restrictionKey);
      renderedRestrictions.add(restrictionKey);
      const iconHTML=(alreadyShown?[]:icons||[]).filter(icon=>/^\/art\/[a-z0-9_-]+\.webp$/i.test(icon.src)).map(icon=>
        '<img src="'+safe(icon.src)+'" alt="'+safe(icon.label)+'" title="'+safe(icon.label)+'" width="19" height="19" loading="lazy" decoding="async">').join('');
      const recipientCaption=!alreadyShown&&recipients?.length?'For '+recipients.join(', '):'';
      const compactCaption=scope==='party'&&compactPartyRecipients?recipientCaption:'';
      const decorations=[!alreadyShown&&audience,!alreadyShown&&modeLabel,triggerLabel||(trigger?'In battle · conditional':''),!compactCaption&&recipientCaption,!alreadyShown&&status].filter(Boolean);
      const notes=[...new Set(group.map(row=>row.note).filter(Boolean))];
      return '<span class="vc-mechanics-group'+(muted?' is-muted':'')+'"'+(compactCaption?' title="'+safe(compactCaption)+'"':'')+'>'+
        (compactCaption?'<span class="vc-mechanics-sr-only">'+safe(compactCaption)+'</span>':'')+
        (iconHTML||decorations.length?'<span class="vc-mechanics-context">'+
          (iconHTML?'<span class="vc-mechanics-icons">'+iconHTML+'</span>':'')+
          (decorations.length?'<span>'+safe(decorations.join(' · '))+'</span>':'')+'</span>':'')+
        '<span class="vc-mechanics-rows">'+group.map(row=>'<span class="vc-mechanics-row'+(row.featured?' is-match':'')+'"><span>'+safe(row.name)+'</span>'+
          (row.amount?'<strong'+(row.amount.startsWith('-')?' class="vc-mechanics-negative"':'')+'>'+safe(row.amount)+(row.note?'*':'')+'</strong>':'')+'</span>').join('')+'</span>'+
          notes.map(note=>'<small class="vc-mechanics-note">* '+safe(note)+'</small>').join('')+'</span>';
    }).join('')+'</span>';
  }).join('');
  return sections?'<span class="vc-mechanics '+safe(className)+'">'+sections+'</span>':'';
}
