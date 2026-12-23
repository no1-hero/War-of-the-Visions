importScripts('keys.js');
function update(state,side,data){
 const patch={};
 for(const key of new Set([...Object.keys(state),...Object.keys(data)])){
  if(!allowed(key))continue;
  const value=Object.hasOwn(data,key)?data[key]:null;
  if(value!==null&&typeof value!=='string')continue;
  const r=state[key]??={seen:{},original:{},history:[]};
  const initial=!(side in r.seen);
  const old=r.seen[side];
  if(initial)r.original[side]=value;
  r.seen[side]=value;
  if(!(1-side in r.seen))continue;
  if(!('current' in r)){
   if(r.seen[0]===r.seen[1])r.current=value;
   else r.conflict=true;
  }else if(r.conflict){
   if(r.seen[0]===r.seen[1]){r.current=value;delete r.conflict;}
   else continue;
  }else if(value!==r.current&&!initial&&old!==value){
   if(old!==r.current)r.conflict=true;
   else{r.history=[r.current,...r.history].slice(0,3);r.current=value;}
  }
  if(!r.conflict&&'current' in r&&value!==r.current)patch[key]=r.current;
 }
 return {patch};
}
function syncData(state,visited,side,data){
 if(!visited[side]){
  // First snapshot from each origin is review-only; absence is not a deletion.
  const result=update(state,side,data);
  visited[side]=true;
  return result;
 }
 if(!visited[1-side])return update(state,side,data);
 // New keys after setup may be created and mirrored automatically.
 for(const [key,value] of Object.entries(data)){
  if(allowed(key)&&typeof value==='string'&&!Object.hasOwn(state,key)){
   state[key]={seen:{[1-side]:null,[side]:value},original:{[1-side]:null,[side]:value},history:[],current:value};
  }
 }
 return update(state,side,data);
}
let queue=Promise.resolve();
chrome.runtime.onMessage.addListener((msg,sender,reply)=>{
 queue=queue.then(async()=>{
  const db=await chrome.storage.local.get([SYNC_KEY,HEALTH_KEY]);
  const {state={},visited={}}=db[SYNC_KEY]||{};
  const before=JSON.stringify({state,visited});
  const side=origins.indexOf(sender.origin);
  let result={};
  if(side===1&&sender.frameId===0&&['online','offline','unavailable'].includes(msg.health)){
   const old=db[HEALTH_KEY];
   if(old?.status!==msg.health||Date.now()-old.at>=15000){
    await chrome.storage.local.set({[HEALTH_KEY]:{status:msg.health,at:Date.now()}});
   }
  }else if(side>=0&&sender.frameId===0&&msg.data&&typeof msg.data==='object'&&!Array.isArray(msg.data)){
   if(side===1&&(db[HEALTH_KEY]?.status!=='online'||Date.now()-db[HEALTH_KEY].at>35000))throw Error('Local Workshop not verified online');
   result=syncData(state,visited,side,msg.data);
  }else if(sender.url===chrome.runtime.getURL('popup.html')&&allowed(msg.key)&&[0,1].includes(msg.side)){
   const r=state[msg.key];
   if(!r?.conflict||JSON.stringify(r.seen)!==msg.snapshot)throw Error('Refresh to review changed saves.');
   r.current=r.seen[msg.side];r.history=[r.seen[1-msg.side],...r.history].slice(0,3);delete r.conflict;
  }else throw Error('Unknown source');
  if(before!==JSON.stringify({state,visited})){
   await chrome.storage.local.set({[SYNC_KEY]:{state,visited}});
   const n=Object.values(state).filter(r=>r.conflict).length;
   await chrome.action.setBadgeText({text:n?String(n):''});
  }
  reply(result);
 }).catch(e=>reply({error:String(e)}));
 return true;
});