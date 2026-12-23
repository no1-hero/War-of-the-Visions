async function render(){
 const db=await chrome.storage.local.get([SYNC_KEY,HEALTH_KEY,'state','visited']);
 const entries=Object.entries(db[SYNC_KEY]?.state||{});
 const conflicts=entries.filter(([,r])=>r.conflict);
 const live=db[SYNC_KEY]?.visited?.[0]?'visited':'awaiting visit';
 const health=db[HEALTH_KEY];
 const local=health&&Date.now()-health.at<=35000?health.status:'awaiting fresh check';
 document.querySelector('#status').textContent='Live: '+live+' | 127.0.0.1:4200: '+local+' | '+entries.length+' items, '+conflicts.length+' conflicts';
 document.querySelector('#backup').onclick=()=>{
  const link=document.createElement('a');
  link.href=URL.createObjectURL(new Blob([JSON.stringify(db,null,2)],{type:'application/json'}));
  link.download='Workshop-saves-'+Date.now()+'.json';link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href),5000);
 };
 const main=document.querySelector('main');main.replaceChildren();
 for(const [key,r] of conflicts){
  const section=document.createElement('section');main.append(section);
  section.textContent=key;
  for(const side of [0,1]){
   const b=document.createElement('button'),preview=document.createElement('pre');
   b.textContent=side?'Use offline':'Use live';
   preview.textContent=r.seen[side]??'(no value)';
   b.onclick=async()=>{
    if(!confirm('Apply '+b.textContent.slice(4)+' value on both sites for '+key+'?'))return;
    const result=await chrome.runtime.sendMessage({key,side,snapshot:JSON.stringify(r.seen)});
    if(result.error)alert(result.error);await render();
   };
   section.append(b,preview);
  }
 }
}
chrome.storage.onChanged.addListener(render);render();
