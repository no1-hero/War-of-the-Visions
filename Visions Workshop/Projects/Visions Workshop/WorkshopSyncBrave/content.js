if(origins.includes(location.origin)&&window===top){
 const local=location.origin===LOCAL_ORIGIN;
 let busy=false,last={},first=true,dirty=false,health='unavailable',checked=0;
 function read(){
  const data={};
  for(let i=0;i<localStorage.length;i++){
   const k=localStorage.key(i);
   if(allowed(k))data[k]=localStorage.getItem(k);
  }
  return data;
 }
 async function probe(){
  try{
   const response=await fetch('/_offline/status',{cache:'no-store',redirect:'error',signal:AbortSignal.timeout(2500)});
   if(!response.ok)return 'unavailable';
   const info=await response.json();
   if(info.state==='offline'&&Number.isInteger(info.revision))return 'offline';
   return info.state==='online'&&info.build==='ready'&&Number.isInteger(info.revision)?'online':'unavailable';
  }catch{return 'unavailable';}
 }
 async function sync(){
  if(busy)return;
  busy=true;
  try{
   if(local&&Date.now()-checked>=4000){
    const next=await probe();
    const result=await chrome.runtime.sendMessage({health:next});
    if(result.error)throw Error(result.error);
    if(health!==next)dirty=true;
    health=next;checked=Date.now();
   }
   if(local&&health!=='online')return;
   const data=read();
   if(!first&&!dirty&&JSON.stringify(last)===JSON.stringify(data))return;
   dirty=false;
   const result=await chrome.runtime.sendMessage({data});
   if(result.error)throw Error(result.error);
   last={...data};first=false;
   for(const [key,value] of Object.entries(result.patch)){
    if(!allowed(key)||localStorage.getItem(key)!==(data[key]??null))continue;
    dirty=true;if(value===null){localStorage.removeItem(key);delete last[key];}
    else{localStorage.setItem(key,value);last[key]=value;}
   }
  }catch(e){dirty=true;console.warn('Workshop sync',e);}
  finally{busy=false;}
 }
 chrome.storage.onChanged.addListener(changes=>{if(SYNC_KEY in changes){dirty=true;sync();}});
 addEventListener('pagehide',sync);
 addEventListener('visibilitychange',sync);
 setInterval(sync,1200);sync();
}