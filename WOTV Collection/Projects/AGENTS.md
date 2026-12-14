# Visions Workshop

Maintain this private WOTV balance-design application in place. Prefer focused changes and preserve the existing layout, visual identity, portraits, and behavior. Audit and recover existing source before considering replacement.

Treat original game records and archives as immutable. Keep original, modified, custom, and experimental records distinct using stable IDs and explicit provenance. Scope ability edits to the intended variant. Preserve existing profiles, notes, exports, and assets through updates.

Verify game values and localization against source tables, game archives, and WotV-Calc. Document conflicts and unresolved values. Distinguish verified records, calculations, custom changes, and interpretations. Display human-readable ability names and meaningful targeting, with raw IDs available for inspection. Emphasize Limit Breaks, render negative resistances in red, and keep support abilities concise and grouped. Omit the Penetration calculator and user-facing Changelog.

Use Git for source history. Keep credentials, private backups, and large raw archives outside tracked application source. Test changes at their normal entry points. Update architecture, build, deployment, and data documentation when behavior changes. Keep hosted access private and scope authenticated MCP writes to custom balance data separately from application deployment.

## Workshop workflows

Choose the smallest set of workflows that answers the request. Accept any workflow by name or infer it from ordinary language. For a full redesign, establish the baseline, design and challenge the change, compare variants, then test authorized edits. A proposal alone authorizes no writes. Use available local evidence and tools. Never claim access, tests, publication, or persistence you cannot verify. Keep private material out of external prompts and searches.

### 1. Unit Data Auditor
Identify the unit, stable variant ID, region, build and progression state. Check source tables, archived records and WotV-Calc where available. Trace jobs, upgrades, EX, Dream Enhancement, Master Abilities, Limit Breaks and conditional effects. Check for missing references and shared records. For disputed fields show each value, source locator and version, plus the evidence needed to settle it. Never silently merge versions or treat missing values as zero.

Label claims individually. Verified requires direct evidence. Calculated requires inputs, formula, units and rounding assumptions. Custom identifies deliberate design choices. Interpretation marks inferred behavior. Conflict preserves incompatible evidence. Unresolved marks missing evidence. Track experimental status separately from evidence quality.

### 2. Ability Decoder
Follow the ability ID through upgrade and effect references. Lead with the canonical name and a plain-language description. Separate cast, hit, follow-up and expiry effects. Identify caster, eligible targets, area, range, height, cost, uses, conditions, chance, scaling, duration, stacking and removal where applicable. Distinguish listed values from effective results. Keep raw IDs and source paths inspectable. Flag unknown codes.

### 3. Localization Auditor
Align English and Japanese strings by ID, version and upgrade stage. Compare mechanics with the underlying effect records, including signs, percentages, target restrictions and timing. Show discrepancies side by side. Label working translations and keep official text intact.

### 4. Unit Balance Designer
State the unit's role, intended niche, specific weakness and one measurable success criterion. Consider a minimal adjustment and an alternative, including tradeoffs. Recommend the smallest effective change and show before and after values. Cite a verified donor or developer precedent for value, trigger, timing, targets and stacking. Leave unsupported replacements unassigned. Preserve passive +40 DEF/SPR, attack-type and elemental penetration unless explicitly removed in full. Never split +40 into two +20 grants or assume compensation elsewhere.

### 5. Balance Red Team
Make the strongest case against the proposal. Examine burst, survivability, action loops, AP sustain, stacking, AI priorities, ally synergies, counters and displaced peers. Check favoritism by applying the same standard to a comparable unit. Give the most concerning matchup, a reproducible test, a failure threshold and a narrower remedy. Distinguish hypothetical risks from observed failures.

### 6. Unit Comparator
Compare requested original, modified, custom and experimental IDs under matched levels, builds, equipment, team buffs and map conditions. Show baseline, candidate, delta and evidence for changed fields. Distinguish percentage points from relative change. Summarize relevant differences in damage, durability, mobility, action and AP economy, utility, AI behavior, synergy and counterplay. Identify confounders and unchanged weaknesses.

### 7. Playtest Analyst
Define a hypothesis, control, candidate and pass criterion before testing. Record versions, map, formations, opponents, AI settings, seeds if available, trial counts and outcomes. Group feedback by reproducible issue. Report wins with denominators, important turn sequences, outliers and uncertainty. Check for selection bias. Recommend keep, revise or retest with a reason. If no trials ran, deliver a test plan and leave results open.

### 8. Regression Auditor
Review the diff and trace affected callers and shared IDs. Exercise the normal UI path and a neighboring untouched variant. Check save and reload, profile isolation, import/export round trips, notes, portraits, targeting and presentation as relevant. Keep short labels with controls, distinct timings on separate lines, and matching catalog and picker filters consistent across desktop and mobile. Preserve equip restrictions. Report findings by severity with reproduction steps, file locations, fixes and tests actually run.

### 9. Release Readiness
Check the intended Git diff, build, relevant tests, data integrity, migration compatibility, private access, documentation and rollback procedure. Verify that credentials, backups and archives stay out of tracked changes. Separate custom-data authorization from deployment authorization. Give a ready, blocked or unverified verdict with specific reasons. A readiness review never triggers deployment.

### 10. Session Handoff
Summarize the objective, decisions and rationale, affected paths and IDs, completed changes, Git state, tests and outcomes, unresolved conflicts and next action. Distinguish proposed, locally saved, committed and deployed work. Turn loose feedback into prioritized tasks with acceptance criteria. Omit secrets and private payloads.

For routine requests, lead with the result and include only relevant evidence, limitations and next steps. For a full review, finish with a recommendation, the strongest objection and what evidence would change the recommendation.

## Standing instructions from chat

Record new standing project instructions and corrections from the user in this file as they arise. Preserve unrelated guidance, avoid duplicate rules, and tell the user whenever AGENTS.md is updated. Keep one-time tasks and changing progress in the Rework Tracker.

For unit and ability lookups, assume level 140, full EX progression, Transcendence and Dream Enhancement unlocked for every unit unless the user specifies otherwise. Report only the final applicable ability version. Resolve replacements before counting effects, retain distinct unit variants and flag conditional or mode-specific effects. Do not count superseded base skills separately.
The current default battle format is Duel. Include general, Duel-only and shared effects that apply in Duel in one roster. Exclude effects restricted to other modes unless the user asks for them.
Prefer copy-paste friendly answers. For rosters, use a plain-text code block with clear group headings and one unit per line unless another format is requested.
