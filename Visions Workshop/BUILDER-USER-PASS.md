# Party Builder: player-first usability pass

Scope: the main three-slot Builder and its browser interactions. Formation presentation and verifying game-stat arithmetic are separate work. Findings are ordered by player impact within each category. **Fixed** means changed here; **partial** means a specific part was addressed; **follow-up** means a real remaining opportunity, not a claim of shipped work.

## Friction (10)

1. **Fixed — The picker could render results for old text during the debounce.** Invalidate the previous request immediately, including any response already decoding.
2. **Fixed — Removing the unit in the picker left equipment and Esper attached to an empty slot.** Reuse the same clear-and-undo action as the card’s X.
3. **Fixed — Undo after the empty preview could lose supports and Esper Resonance.** Restore selected option records and enabled state, not just values.
4. **Fixed — A failed preview could re-enable copying an outdated build URL.** Keep sharing unavailable until the current preview succeeds.
5. **Fixed — Retrying a failed preview required navigation or left the manual control hanging around.** Retry in place; remove the retry button on success.
6. **Fixed — Truststone fetch failure made the player close and reopen the editor.** Retry in the dialog without discarding the existing picks.
7. **Fixed — Enter did nothing for a single obvious result in the full picker.** Enter now commits that one actual result, not the removal action.
8. **Fixed — Refreshing the same stats report kept closing parts the player had opened.** Preserve open sections within the same unit slot and mode.
9. **Partial — The full picker was effectively undiscoverable unless you already knew Alt+↓.** Put the shortcut in the Builder; a touch-only directory affordance is still useful.
10. **Follow-up — Clearing a single non-unit slot has no visible undo.** Add a narrow per-slot rollback if players frequently remove equipment accidentally.

## Readability and clarity (10)

1. **Fixed — A selected record was mostly distinguished by styling.** Show a written Selected marker in the picker.
2. **Fixed — A failed preview didn’t say whether edits had been lost, and its retry could sit behind the Stats Details dialog.** Say the build is unchanged and offer retry where players are looking.
3. **Fixed — The starting view didn’t explain when choices become visible.** Tell players to choose a unit and select a loadout field.
4. **Fixed — “Show all equipment upgrades” could sound like changing the equipped item.** Explain that it changes only the choice list.
5. **Fixed — Similar units in the picker lacked practical context.** List recorded rarity, main job and cost, rather than a vague category.
6. **Fixed — Equipment choices offered almost no distinguishing information.** List recorded equipment types, while continuing to identify TMRs.
7. **Fixed — Esper rows listed how many awakening stages there were, usually the same answer.** Show the recorded maximum AGI and HP where available.
8. **Fixed — Vision Card picker rows didn’t show rarity.** Include archive rarity where known.
9. **Follow-up — Duplicate localized item names rely on “Option 2” labels.** Show variant or identifying stats where the record distinguishes them instead of guessing.
10. **Follow-up — Invalid named fields are pointed out, but the player still has to hunt through an entire expanded card.** Link from the review warning to the first affected field.

## Content definitions and accuracy (10)

1. **Fixed — The same support could appear eligible in both initial dropdowns.** Do not offer the already selected support in the other slot.
2. **Fixed — Invalid support selections were not marked at the affected select.** Show a field-level explanation and announce when choices need review.
3. **Fixed — Clearing a draft could leave the inline combobox’s old committed value around.** Synchronize both visible values and picker state on clear and undo.
4. **Fixed — The empty Builder offered Copy and Export even though there was no party to save.** Require an occupied unit slot and a usable preview.
5. **Fixed — Browser copy said nothing about where a party went.** Clarify that the current draft is remembered in this browser, not written to the game.
6. **Fixed — Download feedback implied only Esper nodes and Truststones were included.** Mention the retained supports, Esper Resonance, and reincarnation too.
7. **Follow-up — Raw stats and effective permanent totals can be mistaken for the same statistic.** Keep source labels, with calculations verified separately against the client.
8. **Follow-up — Stacking, party eligibility and percentage bases are not fully justified by a record’s existence.** Do not infer missing formulas or call untested totals exact.
9. **Follow-up — The picker filter checks equipment type, but a matching type is not necessarily the whole eligibility rule.** Trace job-, unit-, and effect-specific limitations before exposing new eligibility badges.
10. **Follow-up — Changing a unit preserves valid-looking equipment and cards as intentional what-if input.** Add a clear per-item compatibility review, rather than silently discarding selected gear.

## Quality of life (10)

1. **Fixed — Confirmed invalid choices could replace the last usable browser draft.** Skip automatic persistence while known-invalid fields remain.
2. **Fixed — Picker removal was the first result, making keyboard traversal start at clear.** Put actual candidates first and keep removal a separate final action.
3. **Fixed — Loading new query text left prior paging controls available.** Reset page and disable paging until the new query returns.
4. **Follow-up — Export produces a mode-based filename, not a name meaningful across several builds.** Let players use a saved formation name when one exists.
5. **Follow-up — The import confirmation shows the incoming party, not a diff against the current one.** Highlight changed members or unsaved choices before replacement.
6. **Follow-up — A duplicate familiar build still needs repeated equipment entry.** Consider copying a slot’s loadout to another slot while validating the destination.
7. **Fixed — Draft persistence could fail silently when storage was blocked.** State that it failed and point to JSON as a fallback.
8. **Follow-up — Cross-tab concurrent edits use a shared last-draft key.** Make overwrite/restore expectations explicit or provide named independent drafts.
9. **Follow-up — Scrolling the options does not position the list on the equipped record.** Offer a jump-to-current action where it helps; keep search results prioritizing the typed match.
10. **Follow-up — Individual shop-like card/gear shortlist filters are richer on the reference pages than in the Builder.** Reuse verified filter definitions instead of inventing a second set of categories.
