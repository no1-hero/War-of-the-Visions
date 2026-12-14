function wbelHub(){
  return layout('WBEL','<div class="canvas client-frame wbel-page"><div class="client-titlebar"><h1>WBEL</h1><p class="workshop-page-lead">League tools for the organizer. These pages are not visible to the public.</p></div>'+
    '<div class="wbel-content wbel-main-panel"><nav class="workshop-workflow-grid" aria-label="WBEL tools">'+
    workshopAreaTile('/wbel/draft','Open draft room','Check draft picks and build a six-unit core.','workshop-wbel-draft.svg',true)+
    workshopAreaTile('/wbel/formation','Build a WBEL team','Check a three-unit lineup against the league rules.','defense-unit.svg')+
    workshopAreaTile('/wbel/organizer','Organizer tools','Review unit stats, example matchups, and pre-draft checks.','workshop-wbel-verify.svg')+'</nav>'+
    '<nav class="wbel-links workshop-subnav" aria-label="WBEL reference"><a href="/wbel/units">Browse the league pool</a></nav>'+
    '<dl class="wbel-rules"><dt>Draft six</dt><dd>At most two Tier 1; at least one Tier 2 and one Tier 3. At most one Light and one Dark unit in your core.</dd>'+
    '<dt>Field three</dt><dd>Use at least two from your core. Bring no more than one Tier 1, and pair it with a Tier 3.</dd>'+
    '<dt>Use a flex once</dt><dd>The third slot can be an unused Tier 2 or Tier 3 from the sheet. Flex usage resets for playoffs. No Commander abilities.</dd></dl>'+
    '<p class="team-footnote">Uses the supplied league cost sheet. Tournament cost is separate from game cost. Enter a cap only if your event has one. The draft room stores picks in this browser. Check official availability and rulings with the organizer.</p></div></div>','/wbel',200,true);
}
function wbelBadge(unit,pool=wbelRoster){
  const row=unit?.id&&Object.hasOwn(pool,unit.id)?pool[unit.id]:null;
  if(!row||row.eligible===null)return 'Needs confirmation';
  if(!row.eligible)return 'Banned';
  return 'T'+row.tier+' · '+row.cost+' WBEL cost';
}
function wbelCheckPanel(records,members,suppressedCommander){
  const roster=Object.fromEntries(records.flatMap(unit=>Object.hasOwn(wbelRoster,unit.id)?[[unit.id,{
    ...wbelRoster[unit.id],name:teamName(unit),element:unit.elementIds?.[0]??null
  }]]:[]));
  for(const member of members)if(member.items.unit&&!Object.hasOwn(roster,member.items.unit.id))
    roster[member.items.unit.id]={name:teamName(member.items.unit),eligible:null,element:member.items.unit.elementIds?.[0]??null};
  const data=JSON.stringify(roster).replaceAll('<','\\u003c');
  return '<section class="wbel-check" data-wbel-check aria-label="WBEL lineup check">'+
    '<div class="wbel-check-heading"><a href="/wbel">WBEL rules</a><a href="/wbel/units">League unit pool</a><strong data-wbel-verdict role="status">Checking formation…</strong></div>'+
    (suppressedCommander?'<p>Commander effects from the incoming build were removed in WBEL mode.</p>':'')+
    '<ul class="wbel-battle-units" data-wbel-battle-units aria-label="WBEL battle slots"></ul>'+
    '<p class="wbel-cost-context" data-wbel-cost></p><ul data-wbel-issues hidden></ul>'+
    '<details data-wbel-roster><summary>Drafted core and flex picks <small data-wbel-core-status></small></summary>'+
    '<div data-wbel-core class="wbel-core-slots"></div><ul data-wbel-core-issues hidden></ul>'+
    '<div class="wbel-flex-controls"><label>Event cost cap <input type="number" data-wbel-cap min="1" max="9999" step="1" inputmode="numeric" placeholder="Not set"></label>'+
    '<button type="button" class="button client-enamel" data-wbel-use-flex hidden></button>'+
    '<button type="button" class="button client-enamel" data-wbel-reset-flex hidden>Reset for playoffs</button></div>'+
    '<div data-wbel-burned></div><p><a href="/wbel/draft">Open the draft room</a></p><p class="team-footnote">Your core and flex picks are saved only in this browser. Check official availability with the organizer.</p></details>'+
    '<noscript><p>The live league check and local draft tracker need JavaScript.</p></noscript>'+
    '<script type="application/json" data-wbel-data>'+data+'</script></section>';
}

async function wbelDraftPage(){
  const records=Object.values(await tableData('units'));
  const roster=Object.fromEntries(records.flatMap(unit=>Object.hasOwn(wbelRoster,unit.id)?[[unit.id,{
    ...wbelRoster[unit.id],name:teamName(unit),element:unit.elementIds?.[0]??null
  }]]:[]));
  const data=JSON.stringify(roster).replaceAll('<','\\u003c');
  return layout('WBEL Draft Room',`<div class="canvas client-frame wbel-page"><div class="client-titlebar"><h1>WBEL Draft Room</h1><p class="workshop-page-lead">Check picks and build team rosters. Picks are saved only in this browser.</p></div>
  <div class="wbel-content wbel-draft" data-wbel-draft>
    <nav class="wbel-links" aria-label="WBEL tools"><a href="/wbel">WBEL rules</a><a href="/wbel/units">Unit pool</a><a href="/wbel/formation">Formation</a></nav>
    <p class="team-footnote">This board is not the official draft record. Use the organizer’s seat order. Nothing is shared automatically.</p><p data-draft-capacity></p>
    <div class="wbel-draft-bar"><div><strong data-draft-turn role="status">Loading draft…</strong><div data-draft-status aria-live="polite"></div></div><button type="button" data-draft-undo>Undo pick</button></div>
    <details><summary>Set the draft order or load a saved board</summary><form data-draft-setup class="wbel-draft-controls">
      <label>Seats <select name="seats"><option>8</option><option>20</option><option>32</option><option>40</option></select></label>
      <label>Pick order <select name="order"><option value="linear">Linear</option><option value="snake">Snake (practice)</option></select></label>
      <button>Start new board</button><button type="button" data-draft-save>Export board</button>
      <label>Import board <input type="file" data-draft-load accept="application/json,.json"></label>
    </form></details>
    <div class="wbel-draft-board"><section><h2>Available pool</h2><div class="wbel-draft-controls"><label>Find a unit <input type="search" data-draft-search maxlength="100" placeholder="Unit name"></label><label>Tier <select data-draft-tier><option value="">All tiers</option><option>1</option><option>2</option><option>3</option></select></label><label>Show <select data-draft-availability><option value="legal">Legal now</option><option value="all">All matching units</option><option value="drafted">Drafted</option></select></label></div><div data-draft-pool></div></section>
    <section><h2>Draft board</h2><label>Team roster <select data-draft-seat></select></label><label class="wbel-draft-seat-name">Team name <input data-draft-seat-name maxlength="40" placeholder="Optional"></label><button type="button" data-draft-follow>Follow current pick</button><ol data-draft-core></ol><div class="wbel-draft-meters" data-draft-meter></div><button type="button" data-draft-formation>Check this core in Formation</button>
    <h3>Queue for this seat</h3><p class="team-footnote">Only the first currently legal queued unit is picked, and only when you press the button.</p><ol data-draft-queue></ol><button type="button" data-draft-pick-queue>Pick next legal queued unit</button>
    <h3>Recent picks</h3><ol data-draft-log reversed></ol></section></div>
    <script type="application/json" data-draft-roster>${data}</script>
    <noscript>The draft board needs JavaScript.</noscript>
  </div></div>`,'/wbel/draft',200,true);
}
