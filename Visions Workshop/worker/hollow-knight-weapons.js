function hollowKnightWeaponArchiveSection() {
  const entries=Object.entries(hollowKnightKits);
  if (!entries.length) return '';
  return '<section class="reference-result-group" aria-labelledby="proposal-weapon-heading">'+
    '<h2 id="proposal-weapon-heading">Hollow Knight proposal weapons</h2>'+
    '<p class="prose">Workbook designs, listed separately from the equipment archive.</p>'+
    '<div class="grid">'+entries.map(([slug,{name,weapon}])=>
      '<article class="card"><h3><a href="/equipment/'+e(weapon.slug)+'">'+e(weapon.name)+'</a></h3>'+
      '<p>'+e(weapon.type)+' · <a href="/pages/'+e(slug)+'">'+e(name)+'</a></p></article>').join('')+
    '</div></section>';
}

function hollowKnightWeaponPage(slug) {
  const entry=Object.entries(hollowKnightKits).find(([,kit])=>kit.weapon.slug===slug);
  if (!entry) return null;
  const [unitSlug,{name,weapon}]=entry;
  const unitLink='<a href="/pages/'+e(unitSlug)+'">'+e(name)+'</a>';
  const effects=(title,rows,scope='')=>rows.length?
    '<section class="article"><h2>'+e(title)+'</h2>'+scope+
    '<ul>'+rows.map(row=>'<li>'+e(row)+'</li>').join('')+'</ul></section>':'';
  return layout(weapon.name,'<div class="canvas"><div class="pagebar"><a href="/equipment#proposal-weapon-heading">Equipment</a></div>'+
    workshopHero(weapon.name)+'<section class="article"><h2>Workbook proposal</h2>'+
    '<p>'+e(weapon.type)+' · Signature weapon for '+unitLink+'. <a class="wiki-link" href="/hollow-knight/implementation#'+e(unitSlug)+'">Revised weapon spec</a>.</p>'+
    '<p>Weapon artwork pending. This proposal is not part of the equipment archive or selectable in the builder.</p></section>'+
    effects('General effects',weapon.general)+
    effects('Character-exclusive effects',weapon.exclusive,'<p>Applies to '+unitLink+'.</p>')+
    '</div>','/equipment');
}
