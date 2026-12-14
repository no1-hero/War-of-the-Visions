// Shared search folding deliberately leaves the original display labels untouched.
const lookupFold=value=>String(value??'').normalize('NFKD').replace(/\p{Diacritic}/gu,'')
  .replace(/['’‘ʼʻ‚‛\uFF07]/g,'').replace(/[\u2010-\u2015\u2212]/g,'-').toLowerCase().trim();
const lookupText=value=>lookupFold(value).replace(/[^\p{L}\p{N}]+/gu,' ').trim();


// Exclude Job Points reward cards until the normalized canonical name matches.
function vcPickerCanShow(item,query){
  if(!item.jobPointsUp)return true;
  return vcPickerExactName(item,query);
}
function vcPickerExactName(item,query){
  const name=lookupText(item.canonicalName??item.name);
  return Boolean(name&&lookupText(query)===name);
}

// Type 194 is Acquired JP (Job Points), distinct from Acquired AP (190).
const vcIsJobPointEffect=effect=>effect.effectType===194;
function vcJobPointsOnly(card){
  return Boolean(card?.effects?.some(effect=>vcIsJobPointEffect(effect)&&effect.value>0)
    &&card.effects.every(vcIsJobPointEffect));
}
function vcPickerEffectView(card,query){
  const exact=vcPickerExactName(card,query);
  const view=rows=>exact?rows.map(row=>vcIsJobPointEffect(row)?{...row,name:'Acquired JP (Job Points)'}:row)
    :rows.filter(row=>!vcIsJobPointEffect(row));
  return {...card,effects:view(card.effects),...(card.mechanics?{mechanics:view(card.mechanics)}:{})};
}
