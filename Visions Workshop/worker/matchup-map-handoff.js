// Same-tab link: send only the resolved roster identity needed by Map Browser.
export const matchupMapHandoffKey='visions-workshop:matchup-map-handoff:v1';
const sides=['a','b'];
export const mapTurnReferenceKey='visions-workshop:map-turn-sources:v1';
export const mapTurnFingerprint=s=>{let h=2166136261;for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619);return (h>>>0).toString(36);};
export const mapTurnSourceOk=row=>label(row?.name,48)&&typeof row?.search==='string'&&row.search.startsWith('?')&&row.search.length<=16000;
// Reference the exact saved snapshots within this browser, never copy build data to the map token.
export function writeMapTurnSources(storage,pair,mode){
  if(!['1','4'].includes(mode)||!Array.isArray(pair)||pair.length!==2||!pair.every(mapTurnSourceOk))return false;
  try{storage.setItem(mapTurnReferenceKey,JSON.stringify({mode,pair:pair.map(({name,search})=>({name,version:mapTurnFingerprint(search)}))}));return true;}catch{return false;}
}
const label=(value,max)=>typeof value==='string'&&value.trim()&&value.length<=max?value.trim():null;
function portraitPath(value){
  if(typeof value!=='string'||!value.startsWith('/art/')||value.length>220)return null;
  let leaf;
  try{leaf=decodeURIComponent(value.slice(5));}catch{return null;}
  if(!/^[a-z0-9_-][a-z0-9_.-]*\.(?:png|webp|jpe?g|avif)$/i.test(leaf))return null;
  return '/art/'+encodeURIComponent(leaf);
}
export function normalizeMatchupMapHandoff(data){
  if(data?.v!==1||!['1','4'].includes(data.mode))return null;
  const limit=data.mode==='1'?5:3;
  const clean={v:1,mode:data.mode,sides:{}};
  for(const side of sides){
    const entry=data.sides?.[side], name=label(entry?.name,48);
    if(!name||!Array.isArray(entry.units)||!entry.units.length||entry.units.length>limit)return null;
    const used=new Set(),units=[];
    for(const row of entry.units){
      const slot=row?.slot,id=row?.id,name=label(row?.name,128);
      if(!Number.isInteger(slot)||slot<1||slot>limit||used.has(slot)||!name||
        typeof id!=='string'||!/^[a-z0-9][a-z0-9_-]{0,95}$/i.test(id))return null;
      const portrait=portraitPath(row.portrait);
      used.add(slot);units.push({id,name,slot,...(portrait?{portrait}:{})});
    }
    clean.sides[side]={name,units:units.sort((a,b)=>a.slot-b.slot)};
  }
  return clean;
}
export function writeMatchupMapHandoff(storage,pair,units,mode){
  const payload=normalizeMatchupMapHandoff({v:1,mode,sides:{
    a:{name:pair?.[0]?.name,units:units?.a},
    b:{name:pair?.[1]?.name,units:units?.b}
  }});
  if(!payload)return false;
  try{storage.setItem(matchupMapHandoffKey,JSON.stringify(payload));return true;}catch{return false;}
}
export function readMatchupMapHandoff(storage){
  try{
    const raw=storage.getItem(matchupMapHandoffKey);
    if(typeof raw!=='string'||raw.length>8192)return null;
    return normalizeMatchupMapHandoff(JSON.parse(raw));
  }catch{return null;}
}
export function clearMatchupMapHandoff(storage){
  try{storage.removeItem(matchupMapHandoffKey);storage.removeItem(mapTurnReferenceKey);return true;}catch{return false;}
}
