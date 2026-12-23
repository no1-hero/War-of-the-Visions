# Visions Workshop: master agent guide

## 1. Workspace and ownership

- Open [Start Here](Start%20Here%20-%20Workshop%20and%20Editor.html). Verify branch, dirty state and served build before claiming a change. One writer per source area. Frieren owns the current local ability-parity handoff; don't edit the same files in parallel.
- **Separate projects.** Launcher is a separate sibling installation at War of the Visions/Tactician Launcher. Read its authoritative data and localization when needed. Do not write to it, link the folders, sync them or automatically install mods. Hero manually puts exported ZIP contents into Offline mod folders.
- A Launcher database or game-save edit (such as Truststones) is a separate task, explicitly requested and approved for exact accounts/scope. It does not grant Workshop or Frieren ongoing access. No live-site access, publication, or release is implied by a local handoff.
- Read Tactician Launcher directly for Workbench game data and validation: decoded offline/extracted/masterparam, offline/content/names.json, and verified English localization available through supported reads. Pin the exact source revision or hashes. No fallback to unrelated archives, WOTV-CALC or memory. Protect TEST isolation and existing drafts.

## 2. Record Workbench: first priority

- Searchable or visible is not editable. Match source type, owner, timing and recipient; never add a guessed constraint. Show in-game English first and raw IDs in supporting details. Preserve untouched branches and shared records.
- Keep Workbench validation, maintainer-ready acceptance, native Offline files and actual battle distinct. ZIPs must contain all required changed records and links, never unrelated data. Shop, accounts, summon/reward edits are out of scope. See [Frieren's ability handoff](Handoff/Frieren/2026-12-20%20Workbench%20Ability%20Parity.md).

## 3. Formation, Calculator and Map Browser

- TEST Formation must use the selected TEST pack, retain the current page on refresh or pack switch, and feed the Calculator without falling back to Original. Keep equipped contributions separate from raw stats, and check used effects with a representative loadout. Preserve private drafts, saved formations and deliberate player choices.
- Keep one control group, compact cards, short labels with their controls, and distinct timings on distinct lines. Reuse matching picker/filter semantics, preserving equip restrictions and WBEL eligibility, cost and Commander behavior. Verify changed entry points at desktop and mobile widths where applicable.
- Keep Map Browser forecasts separate from executed behavior. Check AP, action legality and simulation independently; record a verified roster pass in the local tracker, not the hosted release. Show max-rank reflect and mitigation for Spikes and sort by reflect then mitigation.

## 4. Balance, verification and release

- Hero makes balance decisions. Use the smallest scope, match source revision, mode and variant, and distinguish verified facts, calculations and unresolved behavior. Default unit lookups to Duel and level 140/full progression unless specified; apply upgrade replacements before counting.
- Keep original/shared baselines and +40 passive DEF/SPR, attack-type and elemental penetration unless explicitly removed. Don't introduce compensation or unsupported effects.
- Run 30 Laws of UX and the 31-chart comparison when requested; charts are a menu, not a quota. Preserve the page's visual style. Fix confirmed reversible bugs within scope. Report verified outcomes, not incidental activity.
- Keep local, staged, and live separate. Test the exact artifact before promotion. Use the public changelog only for verified authorized releases, and update the [local checklist](.sites-checkout/scripts/workshop-checklist.json) and handoff when scope, ownership, source, verification or blockers change. Hero handles external posting; use the [handoff rules](.sites-checkout/docs/balance-handoff-rules.md).

## 5. Detailed workflows
Accept any workflow by name or infer it from ordinary language. For a full redesign, establish the baseline, design and challenge the change, compare variants, then test authorized edits. A proposal alone authorizes no writes. Use available local evidence and tools. Never claim access, tests, publication, or persistence you cannot verify. Keep private material out of external prompts and searches.

### 1. Unit Data Auditor
Identify the unit, stable variant ID, region, build and progression state. Check verified evidence permitted by the master source policy. Trace jobs, upgrades, EX, Dream Enhancement, Master Abilities, Limit Breaks and conditional effects. Check for missing references and shared records. For disputed fields show each value, source locator and version, plus the evidence needed to settle it. Never silently merge versions or treat missing values as zero.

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
Define a hypothesis, control, candidate and pass criterion before testing. Record versions, map, formations, opponents, AI settings, seeds if available, trial counts and outcomes. Group feedback by reproducible issue. Report wins with denominators, important turn sequences, outliers and uncertainty. Check for selection bias. Recommend keep, revise or retest with a reason.

### 8. Regression Auditor
Review the diff and trace affected callers and shared IDs. Exercise the normal UI path and a neighboring untouched variant. Check save and reload, profile isolation, import/export round trips, notes, portraits, targeting and presentation as relevant. Keep short labels with controls, distinct timings on separate lines, and matching catalog and picker filters consistent across desktop and mobile. Preserve equip restrictions. Report findings by severity with reproduction steps, file locations, fixes and tests actually run.

### 9. Release Readiness
Check the intended Git diff, build, relevant tests, data integrity, migration compatibility, private access, documentation and rollback procedure. Verify that credentials, backups and archives stay out of tracked changes. Separate custom-data authorization from deployment authorization. Give a ready, blocked or unverified verdict with specific reasons. A readiness review never triggers deployment.

### 10. Session Handoff
Summarize the objective, decisions and rationale, affected paths and IDs, completed changes, Git state, tests and outcomes, unresolved conflicts and next action. Distinguish proposed, locally saved, committed and deployed work. Turn loose feedback into prioritized tasks with acceptance criteria. Omit secrets and private payloads.

For routine requests, lead with the result and include only relevant evidence, limitations and next steps. For a full review, finish with a recommendation, the strongest objection and what evidence would change the recommendation.


## Offline master ZIP: Orphen's installation and edit-pack contract

Source: Orphen's instructions reposted by Hero on 2026-12-20 at 1:55 p.m. Central, and the installed Launcher's mods README. These rules are distinct from Workbench's current implementation.

### Workbench deliverable

- **Download Offline Bundle** is one installable master ZIP for the entire selected edit pack, not a per-unit filter, a server-only ZIP, or the maintainer handoff. Hero manually extracts its contents at the Tactician Launcher root, then restarts Offline (close the game, then press Play). Do not assume the Launcher imports an unopened ZIP. Workbench never writes directly into Launcher.
- Paths inside the ZIP start at the Launcher root:
  - `data/offline-server/mods/masterparam/<Table>.json`: each changed server table is a complete replacement with its original filename and all untouched rows preserved. Start from `offline/extracted/masterparam/`. Omit unchanged tables. Never ship a delta or a single TEST row as a replacement table.
  - `data/offline-server/mods/dlc/android/param/`: for a kit change, include the matching native client param files and the folder catalog. The client runs unit screens and battles from its own data; server JSON alone does not update them.
  - `data/offline-server/mods/dlc/android/<original-localize-folder>/`: for English text changes, include the actual edited client localization files and their matching catalog. Preserve original relative paths and filenames for all client overrides. A text-handoff JSON is not a client file.
- Start Offline once to create the mods folder and its README. Overrides apply only at Offline startup and are never read by Online. To undo an override, the user removes the corresponding mod file(s) and restarts Offline. Leave originals, saves, and unrelated mods alone.
- Release check: use the real Workbench download, reopen the ZIP, verify layout and the exact changed records and links, then confirm the TEST unit and edited text actually load and the kit behaves in Offline battle. Passing a ZIP or record checker does not prove installation or game behavior. If client files or catalogs are missing, the package is not game-ready.

### Separate maintainer handoff

- One edit pack is one JSON with Orphen's requested metadata (`title`, `author`, `notes`) and arrays `changes`, `new_rows`, `text`. Metadata in the maintainer contract is not a reason to add an Author prompt to Offline export.
- `changes`: `table`, `iname`, `field`, `before`, `after`. `new_rows`: `table`, `copy_of`, `iname`, plus only fields that differ from the source row. `text`: English `key`, `before`, `after`. Every before value must exactly match the maintainer's current data; stale packs are refused. This JSON is not a native game override.
- Accepted scope: TEST/Custom stats, abilities/effects, buffs, passives, board nodes and descriptions; new skills, buffs and units must copy an existing row. Copy original units to TEST before editing. No row deletions, summon rates, banners, shops, rewards, or player accounts. Account edits are separately authorized.
- Validate every referenced `iname` across units, jobs, boards, skills, buffs and effects; check item-granted skills by rank and keep values within native observed ranges. A new/copied conditional Buff needs its matching `BuffCustomCondition` row. Distance-based DR types 364/365 need an ID linking to `SkillExc` with `reduce_dmg_dist_min`/`reduce_dmg_dist_max`. Copied boards must use the recipient unit's element in panel material tables (e.g. `AB_OP`/`AB_ALV` suffixes).
- Orphen's pack checker reports broken links by table, record and field; it checks the edits but does not generate client files. Do not call a local check maintainer acceptance unless verified with the maintainer's checker.

### TEST ownership and progression

Offline progression is keyed by unit `iname`. When refreshing a TEST kit for an already-owned unit, preserve that TEST unit ID and rewire its kit records; a new unit ID does not inherit its progression. If a new TEST unit needs to be granted, Orphen documents the local Offline mail endpoint (`/admin/mail`) on the port recorded in `logs/launcher.log`; the unit arrives in Presents. That is a separate account action, not part of exporting or installing the ZIP.



### Update, Dec. 20, 2026, 2:01 p.m. Central: Launcher builds client files

This supersedes the earlier requirement above to supply native param and localization files ourselves. Verified against the updated installed mods README.

- One master ZIP for the entire selected pack, extracted at the Launcher root. Include full changed tables only under MODSROOT/masterparam/, keeping untouched rows intact. English additions and replacements go in MODSROOT/text/<Table>.json as plain {"key":"text"} maps, e.g. SkillExpr.json and UnitName.json. MODSROOT is data/offline-server/mods. Use bare game keys, not table-prefixed keys.
- Updated Offline builds matching client param and text files during startup. Do not package generated .dlc output or a handoff JSON as native text. The matching asset/catalog rule applies only to explicit mods/dlc/android/<folder>/ overrides.
- Every export must preserve all exact authored changes and required links. Include verified source names/descriptions for copied TEST records; authored text wins. Do not invent strings. Validate the finished ZIP or its staged mods directory, not just the draft. Keep the separate maintainer JSON contract above.
- Orphen reported Ray of the Ancients showing Hero's new description in-game. His regression cases: SkillName and SkillExpr for SK_FF7_EC_AERT_C_011 and SK_FF7_AERT_M_31; SkillName for SK_FF7_EC_AERT_C_01B1 and SK_FF7_EC_AERT_C_02B_B1; UnitName for UN_FF7_P_AERT1. These are acceptance cases, not a hardcoded export list.
- The supplied checker is offline/server/check_mods.py, run with offline/python/python.exe. The link checker alone is not an in-game test.



## Orphen native schema and evidence classification — Dec. 22, 2026, 10:39 Central (SUPERSEDES inferred builder restrictions)
Hero supplied Orphen's complete 130,080-byte JSON reference. Preserve it alongside the project guide as orphen-native-record-schema-20261222.json, SHA256 4760F2B1CB5B84B87077172A02F26F755F229C909978F8B28490CB65ACD41D1B. It covers 34 engine enums, Skill (17,473 rows / 108 fields), Buff (23,932 / 57), SkillExc (593 / 12), BuffCustomCondition (402 / 4), 403 observed type/calc pairs and 22 observed Buff link families. Read the complete JSON, not just this summary.
- ENGINE = read in game code or seen in game; OUR CHECK = Orphen's tools refuse it; PATTERN = observed only in data; UNKNOWN = not known. Orphen's exact rule: "A pair or value with no record is not illegal; it is unobserved." This overrides interpreting a data observation, donor witness, field presence count, min/max or missing pair as a legality rule. The reference defines OUR CHECK but contains no individually tagged OUR CHECK entries; do not invent any based on PATTERN. Keep independently established explicit Orphen checker rules, including exact Before, valid references, conditional companion/SkillExc requirements, copy provenance, TEST isolation and prohibited edits. An actual checker rejection is not the same as a missing historical example; follow the actual check.
- Build selectors from engine enums and current native sources; use known English names and source-backed meaning, separate structural keys from display. Expose native field/operation combinations even if they lack a donor witness, allowing user to author independent TEST rows. Do not misrepresent enum sentinel values as playable effects or assert unknown behavior. Preserve exact values and link structure; render known semantics, record unknown/unobserved honestly. PATTERN may guide defaults/examples but cannot disable authoring or export. Where Orphen's earlier general range advice conflicts with this newer explicit distinction, do not elevate observed ranges into automatic legality blockers; verify the actual checker.
- For Codex takeover, audit every one-choice dropdown and every compiler/validation condition against these evidence tags. Use this reference as a schema and semantic index, then verify against current Tactician source and installed checker. Special priority: full Buff timing/check timing/recipient/condition, all type/calc operations, Skill Slot/Type/Timing/Effect/Target/Range/Attack/Scaling, barriers, strength types/formulas/destinations, and linked record composition. Do not conflate skill damage type (0 None, 1 All, 2 Physical, 3 Magic) with barrier type (0–12 different classes), or use a single witnessed choice to restrict the editor. 
- Acceptance: positive native and unobserved-but-authorable examples; exact TEST attach, save/reload, render, remove, actual export/chosen values; negative tests for Orphen's actual safeguards only. No editor changes made by Himmel after pause; Codex owns execution once Hero submits the prompt.



## Orphen written ability rules — Dec. 22, 2026, 10:41 Central (latest controlling reference)
The complete 247-line written companion is stored alongside this guide in orphen-ability-rules-20261222.md, SHA256 086F37A6BD5C1CDBD8237A01BCD93096329B388E18FC5B5F438F4B64C93FE1B3. It accompanies orphen-native-record-schema-20261222.json (called ability_rules.json in Orphen's original text). Read BOTH before implementing or auditing any editor safeguards; section 6 distinguishes actual fails from warnings. The newer explicit rules supersede older paraphrases where they differ.
- ENGINE invariants: unique inames; condition 25 in either conds OR continues requires corresponding same-iname BuffCustomCondition; max 8 effect slots per Buff; an EX star with shard needs ItemConvertToSpirit and existing Item; never reorder board panels or remove owned Job rows; real motion/effect assets must exist. Separate Buff rows for different timing/chktiming/chktgt/recipient/duration/chance/condition. Preserve actual board index and progress; no forced renames of existing owned TEST inames.
- OUR CHECK fails: missing same-iname custom-condition companion; missing linked VisionCardJobConditionGroup or VisionCardLimitedCondition; dangling s_buffs/t_buffs, replace.skill_base/skill_after or Unit.mstskl; an actually specified distance-reduction ID not found in SkillExc; missing EX shard conversion or spirit Item; missing equipment skill motion/effect files. WARN only: orphan BuffCustomCondition with no same-iname Buff; 364/365 without ID (does nothing in game). This is an explicit refinement of older distance-ID hard-gate summaries. Fix missing IDs where possible, but do not make WARN into FAIL; keep the actual installed checker authoritative and verify its behavior. PATTERN and UNKNOWN never justify blocking alone.
- Complete engine enums for timing (0,1,2,3,4,5,10,20), check timing (including -1 per JSON), check target, type/calc etc. Timing belongs to whole Buff, not effect type. Before and after use separate rows; there is no known forbidden combination of type/timing/chktiming/chktgt. Native pairings, observed values, optionality, donor shape and likely link type are PATTERN; not legality. No arbitrary dropdown exclusions. Barrier type vs damage target: bbrk/csbrk use damage type, not barrier class (none, all, physical, magical). Explicit strength formulas 0–7 described; 20–24/40/50/51 arithmetic not established here. Don't treat unverified behavior as implemented runtime proof.
- A carrier's exact native replace edge {skill_base,skill_after} requires a reachable ordinary result; carrier may be any ability held by unit, not just a specially tagged passive. Actual board/EX/mastery/equipment/VC routing described in sections 5.1–5.4. Chain from latest result, not original if already upgraded. Mastery-specific VC and Dream mapping not traced by Orphen; use separately verified native evidence where available. Never invent same-donor restrictions. Independent copies preserve motion/effect and applicable copied record dependencies; shared read-only originals retained. Full unit copies and explicit equipment eligibility/quest ownership lists detailed in 5.4; don't apply full unit clone to simple independently owned skill edit.
- 26 Orphen record spot checks matched data, not battle proof. Use actual source plus installed checker, real user card entry point and exact exported ZIP. No native installation or user draft changes authorized by this reference. Himmel remains paused; Codex takeover has updated source material.



## Orphen addendum — 2026-12-22 10:54 Central
Dream upgrade IS EX star (Transcendence), not an untraced separate upgrade. Unit.ex_star.skill_set_id -> UnitExStarSkillSet.skills[] -> UnitExStarSkill.skills[] for each tier -> carrier Skill.replace[] -> playable result. Tier2 repeats tier1 carrier: every tier that listed old carrier must reference its copied replacement; otherwise upgrade disappears at tier2. Orphen example SK_UES_LW_MONT in both UESSK_LW_MONT_1 and UESSK_LW_MONT_2. This supersedes the UNKNOWN Dream wording in his earlier written reference (keep original reference intact). Verified fresh Aerith Reraise+ copy via both tier rows and actual native checker; test exact same chain and preserve unrelated grants. A new unattached authored TEST Skill is not a dangling reference; preserve it in complete export and distinguish from an assigned, playable result. Keep independent TEST ownership and protected originals. Workbench preflight and Orphen’s actual offline/server/check_mods.py are distinct; never label our preflight errors as his checks.



## 2026-12-22 11:42 Central — learned Skill ownership/upgrade routing
Hero's rule: trace existing native upgrade source first; actual EX nodes use native EX enhancement; any remaining edited direct ordinary ability goes in Master Ability. Preserve original learned Skill iname, board panel and account progress; new private result is referenced by a real carrier.replace edge. Do NOT replace an already learned board node directly with an edited Skill copy as this creates a separate Lv1 ability and leaves the original equipped at Lv20. Reuse an existing copied applicable TEST carrier, preserve all prior edges; otherwise use an actual native MA/EX source and its existing acquisition route. Never introduce competing same-base replacements or lose an explicitly authored final result. Hero's real Reactionary Heal screenshots confirmed this, and native reaction→reaction replacement exists (25 examples). Export projection revision35, no account/Launcher changes; actual game confirmation still belongs to user's install.

