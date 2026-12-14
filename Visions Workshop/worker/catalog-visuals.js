// Small dataset summaries use full filtered results, never the visible page.
function workshopCountBy(rows,group){
  const counts=new Map();
  for(const row of rows){const label=group(row)||'Unknown';counts.set(label,(counts.get(label)??0)+1);}
  return counts;
}
function workshopCatalogBars(title,caption,counts,total,ordered,detail=''){
  if(total<1)return '';
  const keys=ordered?[...new Set([...ordered,...counts.keys()])]:null;
  const entries=keys?keys.filter(label=>counts.has(label)).map(label=>[label,counts.get(label)]):
    [...counts].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]));
  if(!entries.length)return '';
  const first=ordered?entries:entries.slice(0,8),other=ordered?0:entries.slice(8).reduce((a,[,n])=>a+n,0);
  if(other)first.push(['Other groups',other]);
  return '<details class="workshop-data-viz" data-workshop-data-viz><summary>'+e(title)+'</summary><p>'+e(caption+' · '+total.toLocaleString('en-US')+' matching records')+'</p><ul>'+
    first.map(([label,n])=>'<li><span>'+e(label)+'</span><progress max="'+total+'" value="'+n+'" aria-label="'+e(label+': '+n+' of '+total)+'"></progress><strong>'+n.toLocaleString('en-US')+'</strong></li>') .join('')+'</ul>'+detail+'</details>';
}

// Do not bridge months missing in the source. The existing table gives exact values.
function workshopUsageLines(series, name){
  const points=series[0]?.points??[];
  const observed=series.flatMap(row=>row.points.map(p=>p.per100Teams).filter(Number.isFinite));
  if(points.length<2||observed.length<2||!Math.max(...observed))return '';
  const top=Math.ceil(Math.max(...observed)/10)*10;
  const X=i=>48+510*i/Math.max(1,points.length-1);
  const Y=v=>145-112*v/top;
  const colors=['#76ddbf','#f5c77a','#c0a8ff','#f5a5bd','#9dd5f4','#d6df8e'];
  const labels=series.map((row,i)=>name(row.id)+(row.side?' · '+row.side:''));
  const axes=[0,top/2,top].map(v=>'<path d="M48 '+Y(v)+' H558" stroke="currentColor" opacity=".2"/><text x="40" y="'+(Y(v)+4)+'" text-anchor="end">'+v+'</text>').join('');
  const lines=series.map((row,i)=>{
    let pen=false,path='';
    const nodes=row.points.map((p,j)=>{
      if(!Number.isFinite(p.per100Teams)){pen=false;return '';}
      const x=X(j).toFixed(1),y=Y(p.per100Teams).toFixed(1);
      path+=(pen?' L':' M')+x+' '+y;pen=true;
      return '<circle cx="'+x+'" cy="'+y+'" r="2.8" fill="'+colors[i%colors.length]+'"><title>'+e(p.month+' · '+labels[i]+': '+p.per100Teams.toFixed(1)+' per 100 teams')+'</title></circle>';
    }).join('');
    return '<path d="'+path+'" fill="none" stroke="'+colors[i%colors.length]+'" stroke-width="2" stroke-dasharray="'+['none','6 3','2 3','9 3 2 3'][i%4]+'"/>'+nodes;
  }).join('');
  const dates=[0,Math.floor(points.length/2),points.length-1].filter((n,i,a)=>a.indexOf(n)===i);
  return '<figure class="workshop-usage-viz"><figcaption>Appearances per 100 teams · gaps are unobserved</figcaption>'+
    '<svg viewBox="0 0 590 180" role="img" aria-label="Historical Guild War usage trend. Exact monthly values are in the table below.">'+axes+lines+
    dates.map(i=>'<text x="'+X(i)+'" y="166" text-anchor="middle">'+e(points[i].month)+'</text>').join('')+
    '</svg><ul>'+labels.map((label,i)=>'<li><svg width="24" height="8" aria-hidden="true"><path d="M0 4 H24" stroke="'+colors[i%colors.length]+'" stroke-width="2" stroke-dasharray="'+['none','6 3','2 3','9 3 2 3'][i%4]+'"/></svg> '+e(label)+'</li>').join('')+'</ul></figure>';
}
