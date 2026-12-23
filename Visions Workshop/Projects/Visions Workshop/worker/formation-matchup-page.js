function matchupCombatPicker(label, attribute, search=false, hidden=false){
  return `<div class="lab-combat-picker" data-lab-combat-picker${search?' data-lab-combat-search':''}${hidden?' hidden':''}><span>${label}</span><select ${attribute} aria-label="${label}"></select><div data-lab-combat-choices hidden></div></div>`;
}
function matchupButtonChoices(label, attribute, options){
  return `<div class="lab-choice-group" role="group" aria-label="${label}" data-lab-choice-group><span>${label}</span><input type="hidden" ${attribute} value="${options[0][0]}" data-choice-label="${options[0][1]}"><div class="lab-choice-buttons">${options.map(([value,text],i)=>`<button type="button" data-lab-value="${value}" aria-pressed="${i===0}">${text}</button>`).join('')}</div></div>`;
}
function matchupSavedPicker(label, attribute, empty, follow=false){
  return `<div class="lab-saved-picker" data-lab-saved-picker data-lab-empty-label="${empty}"${follow?' data-lab-follow':''}><span>${label}</span><input type="hidden" ${attribute} value=""><div class="lab-choice-buttons">${follow?'<button type="button" data-lab-follow-button aria-pressed="false">Follow Current Formation</button>':''}<button type="button" data-lab-open-saves aria-haspopup="dialog" aria-label="${label}: ${empty}">${empty}</button></div></div>`;
}
function workshopFormationMatchup(){
  return layout('Matchup Lab',`<div class="canvas client-frame formation-matchup"><div class="client-titlebar"><h1>Matchup Lab</h1><p class="workshop-page-lead">Compare saved teams or follow the current draft to see who can threaten whom.</p></div>
    <form data-formation-matchup>
      <div class="formation-matchup-sides">
        <section><h2>Formation A</h2>${matchupSavedPicker('Formation A source','data-lab-side="a"','Choose a saved formation',true)}<div data-lab-members="a"></div></section>
        <section><h2>Formation B</h2>${matchupSavedPicker('Formation B source','data-lab-side="b"','Choose a saved formation',true)}<div data-lab-members="b"></div></section>
      </div>
      ${matchupButtonChoices('Battle mode','name="mode"',[['4','Guild War / Arena'],['1','Quest']])}
      <div class="lab-compare-actions" role="group" aria-label="Comparison controls"><details class="formation-matchup-controls"><summary>Comparison settings</summary><div class="formation-matchup-goals">

        <label>Hit chance goal<input type="number" name="hit" value="100" min="1" max="100" step="1" required></label>
        <label>Damage goal<input type="number" name="damage" value="15000" min="1" max="1000000" step="1" required></label>
        ${matchupButtonChoices('Rank attacks by','name="rank"',[['damage', 'Damage on hit'], ['reliable', 'Meets hit chance goal'], ['expected', 'Expected damage']])}
        ${matchupButtonChoices('Attack direction','name="facing"',[['front', 'Front'], ['side', 'Side'], ['back', 'Back']])}
        <label class="formation-matchup-check"><input type="checkbox" name="defenses" checked> Assume supported kit defenses are active</label>
      </div></details>
      <button type="button" data-lab-open-map disabled>Open formations in Map Browser</button></div>
      <p data-lab-status role="status"></p>
      <div data-lab-board hidden>
        <p class="formation-matchup-note" data-lab-settings-summary></p>
        <p class="formation-matchup-note" data-lab-forecast-omissions hidden></p>
        <section class="lab-threat-overview" aria-labelledby="lab-threat-title"><h2 id="lab-threat-title">Biggest threats</h2><div class="lab-threat-grid" data-lab-threats></div></section>
        <section class="formation-matchup-setup" aria-labelledby="formation-matchup-setup-title"><div class="formation-matchup-focus"><h2 id="formation-matchup-setup-title" data-lab-setup-title tabindex="-1">Win condition</h2>${matchupCombatPicker('Focus target','name="target"')}</div>
          <div class="lab-threat-grid lab-focus-brief" data-lab-focus-brief aria-live="polite"></div>
          <details class="formation-matchup-controls">
            <summary>How much AGI changes the opening?</summary>
            <div class="formation-matchup-goals">${matchupCombatPicker('Your unit','data-lab-agi-unit')}</div>
            <div data-lab-agi-results aria-live="polite"></div>
            <label class="lab-opening-assumption">What if your unit starts with CT? <input type="number" data-lab-agi-start min="0" max="100" step="any" value="0"></label>
            <p class="formation-matchup-note">Opening timing only, not a win prediction. Base builds start at 0 CT and spend 100 per turn; no Haste, other combatants, buffs or casts. The optional starting CT is a what-if parameter.</p>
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
            ${matchupButtonChoices('Baseline formation','data-lab-swap-side',[['a', 'Formation A'], ['b', 'Formation B']])}
            ${matchupSavedPicker('Saved variant','data-lab-swap-variant','Choose a saved variant')}
            <button type="button" class="button client-enamel" data-lab-swap-load disabled>Check swap</button>
          </div>
          <p role="status" data-lab-swap-status></p>
          <div data-lab-swap-picks hidden><div class="lab-swap-controls">
            ${matchupCombatPicker('Opposing unit','data-lab-swap-target')}
            ${matchupCombatPicker('Outgoing attack','data-lab-swap-offense',true)}
            ${matchupCombatPicker('Incoming attack','data-lab-swap-defense',true)}
          </div><p class="formation-matchup-note">Uses the current battle mode, direction and kit defense settings. No prior chains or finisher setup applied.</p>
          <div data-lab-swap-report></div>
          <details class="formation-matchup-controls lab-swap-sweep"><summary>Check this swap across saved matchups</summary>
            <p>Keep the same unit, incoming attack and response as above. Choose up to three saved opposing formations with that opponent. Each matchup keeps its own result.</p>
            <div class="lab-swap-controls">
              ${matchupSavedPicker('Opponent formation 1','data-lab-sweep-slot','Choose a saved opponent')}
              ${matchupSavedPicker('Opponent formation 2','data-lab-sweep-slot','Choose a saved opponent')}
              ${matchupSavedPicker('Opponent formation 3','data-lab-sweep-slot','Choose a saved opponent')}
              <button type="button" data-lab-sweep-run disabled>Check matchups</button>
            </div>
            <p role="status" data-lab-sweep-status></p><div data-lab-sweep-results></div>
          </details></div>
          <details class="formation-matchup-controls"><summary>Find a swap that changes the result</summary>
            <p>Find one legal replacement against a fixed matchup. Does not certify league eligibility.</p>
            <div class="lab-swap-controls">
              ${matchupButtonChoices('Source','data-lab-swap-search-source',[['catalog', 'Equipment, Esper and VC catalog'], ['saved', 'Saved variants']])}
              ${matchupCombatPicker('Your unit','data-lab-swap-search-slot')}
              ${matchupCombatPicker('Opposing unit','data-lab-swap-search-target')}
              ${matchupButtonChoices('Goal','data-lab-swap-search-goal',[['survive', 'Survive the incoming hit'], ['hit', 'Meet the hit chance goal'], ['ko', 'KO at the hit chance goal'], ['sequence', 'Act first, survive, then respond']])}
              ${matchupCombatPicker('Fixed attack or response','data-lab-swap-search-move',true)}
              ${matchupCombatPicker('Incoming attack','data-lab-swap-search-incoming',true,true)}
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
      <dialog class="lab-save-dialog" data-lab-save-dialog aria-labelledby="lab-save-dialog-title"><h2 id="lab-save-dialog-title"></h2>
        <label>Search saved formations<input type="search" data-lab-save-search autocomplete="off" placeholder="Search by name"></label>
        <div class="lab-choice-buttons"><button type="button" data-lab-save-clear>Clear selection</button><button type="button" data-lab-save-close>Close</button></div>
        <p data-lab-save-count role="status"></p><ul data-lab-save-results></ul>
      </dialog>
    </form>
    <p class="formation-matchup-foot"><a href="/party-formation">Open Formation Builder</a> · <a href="/matchup-lab?view=single">Open single-hit comparison</a></p>
  </div><script type="module" src="/formation-matchup.v9.js?combat-pickers=1&amp;forecast-context=2"></script>`,'/matchup-lab',200,true);
}
