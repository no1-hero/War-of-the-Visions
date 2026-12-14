# Balance handoff standard

The Discord post is the bot-readable handoff. The Workshop page may supplement it for players, but the post and direct Discord attachments must stand on their own. Hero posts; Himmel prepares the text and files without accessing Discord.

## Orphen’s five rules

1. One bullet = one change. Give the old → new value, the final number, and the exact rank or level.
2. Use the exact in-game English name, with (TEST) when appropriate. Say explicitly if the regular unit is included; otherwise a (TEST) change is TEST-only.
3. End each scope block with “Everything else unchanged.”
4. Attach needed data directly in Discord (CSV is preferred). Do not require an off-site link.
5. Label any uncertain line “Needs confirmation.” Keep it separate from the ready-to-build changes. Unmarked changes are meant to be implemented exactly as written.

## Five Workshop checks before delivery

6. Split by patch track: BSU, TEST kits, weapons, and VC abilities. Say which tracks ship separately and list any prerequisite before the change that needs it.
7. Name the baseline build and give the handoff a revision. On a correction, reissue the complete affected track and mark which revision it replaces; no orphan addendum.
8. Disambiguate repeated skill or gear names by the owning unit, variant, slot and rank. Put exact record IDs in the developer attachment only where needed; English names stay in the post.
9. Generate post and CSV from the same changes. Check one row per changed field, correct rank and variant, no duplicates, and no untouched rows. Skip redundant files or unverified merge payloads.
10. For behavior that numbers alone can’t describe, add one short expected-result check (when it triggers, who it affects, or what must not stack). Keep routine stat edits free of checklists.
