# Visions Workshop

Maintain this private WOTV balance-design application in place. Prefer focused changes and preserve the existing layout, visual identity, portraits, and behavior. Audit and recover existing source before considering replacement.

Treat original game records and archives as immutable. Keep original, modified, custom, and experimental records distinct using stable IDs and explicit provenance. Scope ability edits to the intended variant. Preserve existing profiles, notes, exports, and assets through updates.

Verify game values and localization against source tables, game archives, and WotV-Calc. Document conflicts and unresolved values. Distinguish verified records, calculations, custom changes, and interpretations. Display human-readable ability names and meaningful targeting, with raw IDs available for inspection. Emphasize Limit Breaks, render negative resistances in red, and keep support abilities concise and grouped. Omit the standalone Penetration calculator. Maintain the public changelog in worker/release-history.js: update the visible version on publication and write concise, verified, player-facing notes grouped by date and category. Keep fictional launch lore labeled and separate.

Use Git for source history. Keep credentials, private backups, and large raw archives outside tracked application source. Test changes at their normal entry points. Update architecture, build, deployment, and data documentation when behavior changes. Keep hosted access private and scope authenticated MCP writes to custom balance data separately from application deployment.

Same Line Logic Unification (SLLU): Keep short labels and their controls or values on the same line when they fit. On smaller screens, wrap whole groups rather than separating a label from its control. Give distinct ability timings their own lines, and preserve canonical names and accessible labels.

Filter parity: when a catalog or picker gains or changes a filter, update each counterpart for that same record type in the same change, wherever the filter applies. Reuse the catalog's controls, filter rules, and data instead of duplicating them. Keep picker-specific equip restrictions and formation-only options intact. Check that filtering, sorting, and reset behave consistently on desktop and mobile.

Balance design: Keep +40 passive DEF/SPR, attack-type and elemental penetration intact unless the full effect is explicitly removed. Never split a passive +40 into a retained +20 and a second grant. Full removal and adding +20 elsewhere are separate design decisions, not an automatic conversion; do not infer new compensation. Build from verified game records and developer design precedents for effect value, trigger, timing, targeting and stacking. If no donor is verified, leave the replacement unassigned.

For quality passes, fix verified, reversible Workshop bugs in scope without a routine confirmation prompt; report findings, fixes and verification. Leave unverified game mechanics labeled rather than inventing their behavior.

- Balance handoffs use one named change per line, with exact ability references visible beside the relevant unit. Favor concise Markdown and direct CSV links; label JSON as a merge artifact only when compatible with the recipient’s workflow. Keep regular BSU records distinct from TEST-only kit edits.

- Use `docs/balance-handoff-rules.md` for Orphen handoffs. Discord copy and direct attachments must stand alone; Hero posts them. Do not use Discord or rely on an outside link.

Information displays: Cap table width to keep related values within an easy scan. Use a compact measure for label/value tables and preserve local scrolling for genuinely wide comparisons. Prefer the highest available upgrade in equipment pickers while retaining exact saved gear, craft types, and archival grades. Render verified effect values and useful ability prose once, without empty descriptions or duplicated cards.

When a Workshop task needs a missing tool, library, or page, build and maintain the smallest reusable one that solves it. Reuse the existing rules and runtime first; do not create parallel calculators or duplicate UI. Keep unconfirmed balance variants isolated from public Workshop data and the game. Test with the real Damage Calculator and Map Browser resource/turn rules; distinguish AP affordability, action legality, and effect simulation.


Map Browser action coverage: refresh the Rework Tracker snapshot on every completed full-roster implementation audit. Use the audit command with `--coverage-page "Staged simulator audit · not the live build"`, then rebuild for the coordinated release. If deploying reviewed code, label the audit to match the build that is actually shipped. Never put raw archive IDs in the player-facing tracker. For WOTV-CALC evidence use `scripts/map-skill-source-check.py UNIT SKILL`: start at Unit → Skills, use the indexed excerpt if needed, then a Wayback snapshot. Record the archive and localized lines separately; archive amounts and durations govern where they disagree.

Workshop reporting: At each meaningful checkpoint, name the current step (Inspection, Execution, Validation, or Reporting), what the evidence shows, and the tradeoff that drives the next choice. Trace linked records and runtime steps recursively until the cause or an evidence gap is identified. If blocked, say what is needed and continue independent work. Apply this across Workshop work without repeating unchanged status.

For local development handoffs, read and update scripts/workshop-checklist.json at meaningful checkpoints. The loopback offline server reads it on each Rework Tracker page load. Keep assignments, verified results and open questions current. Do not publish it through the hosted daily update tool.
On unit pages, show both max-rank reflect and mitigation for Spikes, including linked triggers. For Spikes comparisons, sort by reflect descending, then mitigation descending. Use local game data as the source.
