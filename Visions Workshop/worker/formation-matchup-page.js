function workshopFormationMatchup(){
  return layout('Matchup Lab',`<div class="canvas client-frame formation-matchup"><div class="client-titlebar"><h1>Matchup Lab</h1><p class="workshop-page-lead">Compare saved teams or follow the current draft to see who can threaten whom.</p></div>
    <form data-formation-matchup>
      <div class="formation-matchup-sides">
        <section><h2>Formation A</h2><label>Formation source<select data-lab-side="a"><option value="">Choose a formation</option></select></label><div data-lab-members="a"></div></section>
        <section><h2>Formation B</h2><label>Formation source<select data-lab-side="b"><option value="">Choose a formation</option></select></label><div data-lab-members="b"></div></section>
      </div>
      <div class="lab-compare-actions" role="group" aria-label="Comparison controls"><details class="formation-matchup-controls"><summary>Comparison settings</summary><div class="formation-matchup-goals">
        <label>Battle mode<select name="mode"><option value="4">Guild War / Arena</option><option value="1">Quest</option></select></label>
        <label>Hit chance goal<input type="number" name="hit" value="100" min="1" max="100" step="1" required></label>
        <label>Damage goal<input type="number" name="damage" value="15000" min="1" max="1000000" step="1" required></label>
        <label>Rank attacks by<select name="rank"><option value="damage">Damage on hit</option><option value="reliable">Meets hit chance goal</option><option value="expected">Expected damage</option></select></label>
        <label>Attack direction<select name="facing"><option value="front">Front</option><option value="side">Side</option><option value="back">Back</option></select></label>
        <label class="formation-matchup-check"><input type="checkbox" name="defenses" checked> Assume supported kit defenses are active</label>
      </div></details>
      <button type="button" data-lab-open-map disabled>Open formations in Map Browser</button></div>
      <p data-lab-status role="status"></p>
      <div data-lab-board hidden>
        <p class="formation-matchup-note" data-lab-settings-summary></p>
        <section class="lab-threat-overview" aria-labelledby="lab-threat-title"><h2 id="lab-threat-title">Biggest threats</h2><div class="lab-threat-grid" data-lab-threats></div></section>
        <section class="formation-matchup-setup" aria-labelledby="formation-matchup-setup-title"><div class="formation-matchup-focus"><h2 id="formation-matchup-setup-title" data-lab-setup-title tabindex="-1">Win condition</h2><label>Focus target<select name="target"></select></label></div>
          <div class="lab-threat-grid lab-focus-brief" data-lab-focus-brief aria-live="polite"></div>
          <details class="formation-matchup-controls">
            <summary>How much AGI changes the opening?</summary>
            <div class="formation-matchup-goals"><label>Your unit<select data-lab-agi-unit></select></label></div>
            <p data-lab-agi-results aria-live="polite"></p>
            <p class="formation-matchup-note">Against the focused opponent. Two-unit CT only, starting at 0 CT and spending 100 each turn; no Haste, buffs or casts. A tie is not an opening win.</p>
          </details>
          <details class="formation-matchup-controls"><summary data-lab-setup-summary>Starting chains and defenses</summary><p>Enter what your team has already changed on this target. Each target keeps its own setup while these formations and battle mode stay loaded.</p><div class="formation-matchup-goals">
            <label>Starting type chain<input type="number" name="typeLinks" min="0" max="20" step="1" value="0"></label>
            <label>Starting element chain<input type="number" name="elementLinks" min="0" max="20" step="1" value="0"></label>
            <label class="formation-matchup-check"><input type="checkbox" name="skipBarrier"> Barrier already broken</label>
            <label class="formation-matchup-check"><input type="checkbox" name="skipReraise"> Reraise already removed</label>
            <label class="formation-matchup-check"><input type="checkbox" name="skipCourage"> Courage already removed</label>
            <button type="button" data-lab-reset-setup>Reset this target</button>
          </div>
          </details><div data-lab-openers></div><details class="formation-matchup-controls"><summary>All attacks against this target</summary><div data-lab-finishers></div></details>
        </section>
        <details class="formation-matchup-controls lab-swap" data-lab-matrix><summary>All formation pairings</summary>
          <p class="formation-matchup-note">Expected damage = damage on hit × estimated hit chance. This comparison does not resolve positioning, turn order, or ally follow-ups.</p>
          <div class="formation-matchup-grid" data-lab-matchups></div>
        </details>
        <details class="formation-matchup-controls lab-swap"><summary>Compare one loadout swap</summary>
          <p>Save a copy of Formation A or B with one equipment, Esper or Vision Card replaced. Compare that slot against the same opponent and moves. Your saves stay unchanged.</p>
          <div class="lab-swap-controls">
            <label>Baseline formation<select data-lab-swap-side><option value="a">Formation A</option><option value="b">Formation B</option></select></label>
            <label>Saved variant<select data-lab-swap-variant><option value="">Choose a saved variant</option></select></label>
            <button type="button" class="button client-enamel" data-lab-swap-load disabled>Check swap</button>
          </div>
          <p role="status" data-lab-swap-status></p>
          <div data-lab-swap-picks hidden><div class="lab-swap-controls">
            <label>Opposing unit<select data-lab-swap-target></select></label>
            <label>Outgoing attack<select data-lab-swap-offense></select></label>
            <label>Incoming attack<select data-lab-swap-defense></select></label>
          </div><p class="formation-matchup-note">Uses the current battle mode, direction and kit defense settings. No prior chains or finisher setup applied.</p>
          <div data-lab-swap-report></div>
          <details class="formation-matchup-controls lab-swap-sweep"><summary>Check this swap across saved matchups</summary>
            <p>Keep the same unit, incoming attack and response as above. Choose up to three saved opposing formations with that opponent. Each matchup keeps its own result.</p>
            <div class="lab-swap-controls">
              <label>Opponent formation 1<select data-lab-sweep-slot></select></label>
              <label>Opponent formation 2<select data-lab-sweep-slot></select></label>
              <label>Opponent formation 3<select data-lab-sweep-slot></select></label>
              <button type="button" data-lab-sweep-run disabled>Check matchups</button>
            </div>
            <p role="status" data-lab-sweep-status></p><div data-lab-sweep-results></div>
          </details></div>
          <details class="formation-matchup-controls"><summary>Find a swap that changes the result</summary>
            <p>Find one legal replacement against a fixed matchup. Does not certify league eligibility.</p>
            <div class="lab-swap-controls">
              <label>Source<select data-lab-swap-search-source><option value="catalog">Equipment, Esper and VC catalog</option><option value="saved">Saved variants</option></select></label>
              <label>Your unit<select data-lab-swap-search-slot></select></label>
              <label>Opposing unit<select data-lab-swap-search-target></select></label>
              <label>Goal<select data-lab-swap-search-goal><option value="survive">Survive the incoming hit</option><option value="hit">Meet the hit chance goal</option><option value="ko">KO at the hit chance goal</option><option value="sequence">Act first, survive, then respond</option></select></label>
              <label>Fixed attack or response<select data-lab-swap-search-move></select></label>
              <label class="lab-search-incoming" hidden>Incoming attack<select data-lab-swap-search-incoming></select></label>
              <button type="button" data-lab-swap-search-load disabled>Search swaps</button>
            </div>
            <details class="lab-swap-pool"><summary>Candidate pool and locks</summary>
              <div class="lab-swap-controls">
                <div data-lab-swap-catalog-controls><label>Slot<select data-lab-swap-search-field><option value="">All unlocked</option>
                ${[['gear1','Equipment 1'],['gear2','Equipment 2'],['gear3','TMR'],['esper','Esper'],['card1','Main VC'],['card2','Sub VC']].map(([key,label])=>'<option value="'+key+'">'+label+'</option>').join('')}</select></label><label>Catalog filter<input type="search" data-lab-swap-search-query maxlength="100" placeholder="Name or effect"></label>
                <label>Page<input type="number" data-lab-swap-search-page value="1" min="1" step="1" max="10000"></label></div>
              </div>
              <fieldset class="lab-swap-locks"><legend>Keep slots unchanged</legend>
                <label><input type="checkbox" data-lab-swap-lock value="gear1"> Equipment 1</label><label><input type="checkbox" data-lab-swap-lock value="gear2"> Equipment 2</label><label><input type="checkbox" data-lab-swap-lock value="gear3"> TMR</label><label><input type="checkbox" data-lab-swap-lock value="esper"> Esper</label><label><input type="checkbox" data-lab-swap-lock value="card1"> Main VC</label><label><input type="checkbox" data-lab-swap-lock value="card2"> Sub VC</label>
                <label><input type="checkbox" data-lab-swap-search-reserve checked> Reserve teammate gear</label>
              </fieldset>
              <p data-lab-swap-catalog-note>Catalog checks one page at a time. It uses recorded item types and maximum available tiers, with no carried-over Esper board.</p>
            </details>
            <p role="status" data-lab-swap-search-status></p><div data-lab-swap-search-result></div>
          </details>
        </details>
      </div>
    </form>
    <p class="formation-matchup-foot"><a href="/party-formation">Open Formation Builder</a> · <a href="/matchup-lab?view=single">Open single-hit comparison</a></p>
  </div><script type="module" src="/formation-matchup.v9.js"></script>`,'/matchup-lab',200,true);
}
