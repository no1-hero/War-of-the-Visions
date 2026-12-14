# Visions Workshop

This recovered Sites checkout is the authoritative application repository. It retains the hosted Git history. The standalone offline edition is retired.

## Public browsing and owner access

One deployment serves the public read-only wiki and its owner backend.
Sites supplies verified identity. Edit, create, import, and delete require
the configured owner; browser mutations also check Origin. The viewer UI
offers no mutation controls. Private notes stay out of public pages and the
general read API; the owner can use the protected balance-notes tool.

## Runtime and data model

- `worker/index.js` renders the roster, unit profiles, and editor, and handles page saves and imports. `worker/api.js` serves the public read-only catalog API and the Sites MCP adapter. Private MCP tools are restricted to the verified owner.
- `worker/roster.json` supplies baseline catalog pages. `worker/unit-profiles.json` and `worker/sterne-display.json` hold curated presentation data. `worker/api-data` contains compressed, ID-keyed snapshot tables. Unit rows link to job and ability IDs. Ability records link to target and self effects. Equipment and Vision Cards also reference abilities. Keep identifiers and raw stat tiers intact.
- D1 binding `DB` holds editable page rows, hidden catalog slugs, and revision events. The SQL under `drizzle/` describes the schema. A source checkout recovers the application and bundled reference data. Live page overlays and balance notes reside in the existing D1 database.
- `worker/art` and `worker/visuals.json` provide bundled portraits, icons, and their mappings. Keep the supplied assets and mappings when changing profile presentation. `worker/unit-full-art.json` maps full dossier illustrations; `scripts/build-unit-full-art.py <art-archive.zip>` regenerates them at native dimensions with an AVIF-capable Pillow. Only the dossier's View full art control fetches these images. The source archive stays outside Git; the server-backed Sites build bundles the compressed illustrations.
- `worker/ability-names.json` records display names matched to the Mont and Sterne tabs in the project workbook by role, range, and targeting. Unmatched source IDs remain available in the profile's source disclosure.

## Reference inputs and regeneration

The sibling `WOTV Collection` holds the local table archives, WotV-Calc unit and Vision Card exports under `Game data and tables`, and art under `Art and screenshots`. `WOTV_beta.xapk` was located in Downloads. Preserve the package for source research. The current build consumes the checked-in Worker assets and generated tables directly.

The generator scripts take the table archive path for `build-api-data.py`, `build-catalog.py`, and `build-unit-pages.py`. Generate into an isolated checkout, beginning with the API data, then catalog and unit pages. `build-art.py` takes the input folder, portraits folder, and optional recovery folder, and requires Pillow. Check generated changes against the current curated profiles before integrating them. The hosted source fingerprint is recorded in `worker/api-source.json`. The two collection copies of the archive have a different fingerprint, and the offline rebuild does not reproduce the bundled `data.js` byte for byte.

## Build, verification, and deployment

Run `node worker/build.mjs` from this checkout. It bundles an ES module at `dist/server/index.js` and requires Node.js with no package install. Exercise the built `fetch` handler with a representative D1 binding or a test double. Check the catalog, a curated profile, a generated profile, the editor, and the read API. Relevant generation checks live in `scripts/check-ex-kits.py`.

Deploy the pushed source revision through Sites with the existing `.openai/hosting.json` and D1 binding. Package the Worker build and use the existing private publication workflow. Verify the deployment revision, unit and custom pages, and the MCP manifest. Keep deployment credentials outside Git and retain access policies and the existing database when publishing.

## MCP and next development work

The connected `workshop_read` tool provides the manifest, original records and linked effects, equipment, Vision Cards, mastery and dream details, eleven current custom profiles, and revision information. The manifest describes the test profiles as a current snapshot. The public changelog API uses the same curated notes as the hosted Changelog page. Public revision metadata reports the site release, not private overlay history; individual public records do not expose private edit timestamps. The owner-only overlay export keeps its separate revision for consistent backups. Static penetration information and raw effect data are useful reference material.

`workshop_balance_notes` reads the live note with a Workshop page `slug`. To save, pass `notes` and the exact prior text as `expectedNotes`. A conflict requires a fresh read and reconciliation. The tool updates the page overlay and uses the existing D1 revision triggers. It requires the Sites-verified email to match the private `WORKSHOP_OWNER_EMAIL` runtime setting.

## Catalog and Unit Builder

`worker/library.js` renders Equipment and Vision Card catalogs. `worker/team-builder.js` runs the Party Builder preview, and `worker/design-api.js` connects the same calculation to the read-only model API. See Party Builder below for the rules applied and what remains outside the preview.

After `node worker/build.mjs`, run `node scripts/preview.mjs` to serve the reference snapshot on loopback port 4173. This preview uses an empty database fixture. Run `node scripts/check-workshop.mjs`, `python scripts/check-ex-kits.py`, and `python scripts/audit-snapshot.py` for route, kit, and snapshot checks. Pass an archive path to the audit to additionally verify its SHA-256.

## Development backlog

1. Complete and verify a live D1 backup. The Sites table reader truncates some long page bodies. The owner-only `workshop_export_overlays` tool exports `pages` and `hidden` as JSON sections. Save the items outside Git and follow `nextOffset` with the same revision. Use the same revision to start the second section. Test restoration in a separate D1 database using `drizzle/` and parameterized inserts for `pages` and `hidden_catalog_units`.
2. Locate the byte-exact server archive or reconcile the available archive table by table. The bundled snapshot has 365 units, 13,452 abilities, 14,295 effects, 3,034 equipment records, and 334 Vision Cards. The kit audit reports 27 resolution flags and 518 profile localization flags. Four Vision Card records have no stat tiers.
3. Review missing names against game localization and WotV-Calc IDs. Preserve verified display overrides and flag unresolved mappings. Distinguish nameless passive records from untranslated abilities.
4. Introduce independently keyed unit variants and ability overrides, then add graphical editing, original-versus-modified comparisons, and scoped MCP writes. Keep the existing balance-note writes and D1 overlays usable throughout.
5. Validate equip eligibility, stat growth, and stacking rules before expanding the Unit Builder into combat analysis.

The Custom Units roster lists filter choices represented in the roster. A bookmarked filter with a recognized but currently empty value keeps its selection. Cards omit a job subtitle when it repeats the unit name. Cancel on the new-unit form returns to Custom Units.

Sterneís dedicated party and ally buff entries take precedence over generic entries for the same verified ability IDs. The ally buff excludes Sterne as a target.

Sterne groups party and ally buffs under Non-Attack Abilities, main-job attacks and the Limit Break under Attack Abilities, and subjob skills under Subjob Abilities.

Sterneís profile omits the normal attack. Prescience uses Wing of Destinyís localized reaction text (SK_LW_STRN_01_R_1) with the custom reactionís activation values (SK_LW_STRN_10_R_1). The subjob section combines the curated Lionís Blade entries with the exported Magi Striker and Conjoiner abilities. Equipment distinguishes general and limited bestowed effects and names the eligible unit.
Custom profiles show explicit zeroes and recorded balance notes first. Sterne groups subjobs and distinguishes conditional effects, targeting, and source wording.

Custom support groups use UnitAbilityBoard.get_job and the unit job order. custom-kit-source.json is derived separately from the original Skill, Buff, SkillName, SkillExpr, BuffName and BuffExpr records. Exact matching buff parameters may supply a unique localized effect description. Numbered supports indicate a verified board slot without an English title.

Current custom skill names and effect wording are matched by exact ID from the installed client's downloaded localize_ja/re/533544478 SkillName and SkillExpr assets. Compact Mont support summaries also use numeric values from the resolved buff records.

Custom command groups use UnitAbilityBoard job ownership and Skill.slot. Slot 1 belongs to the equipped main job, slot 2 to its named selectable subcommand, and slot 6 to the Limit Break. The Mont profile identifies Taking a Breath and its resolved upgrade separately because the records have different slots. Downloaded JobName text supplies custom job labels.

Custom unit pages and their roster use a scoped WOTV-style report theme in `worker/style.css`. The in-page report links reflect the sections present on each unit; the regular roster and reference-unit styling are unchanged. For a preview after building, the dependency-free `npm run dev` command serves the existing D1 fixture.

The widescreen Custom Units client keeps portrait and base stats on the left and gear, abilities, and detailed stats in a separate inspector on the right. Smaller windows use a single document flow. Both views retain the same underlying records.

## Custom unit report format

Treat presentation and reporting changes requested on one custom unit as shared
across all custom units unless the owner specifies a unit-only exception.
Individual balances and kits remain unit-specific. Stats Details lists traced
modifier sources by scope; it does not sum combat, killer, support or party
conditions into a single battle total.

Keep the same order across all custom dossiers: identity and jobs, game-ordered base stats, then Master Ability & Enhancements. In the right pane, use one selectable report view at a time. Use the Lion's Fang report palette and keep technical records out of the normal reading flow.

Ability reports put the localized name and role first, then cost/uses/activation, targeting, and scoped effect rows. Use the more specific ‚ÄúInitial cast‚Äù label when later targeting is independently documented. Where a source explicitly separates caster, recipients, hits, or triggers, preserve those labels. Do not invent a timing breakdown from ambiguous prose. Expand prose connectors and preserve the game's stat names, numeric values, qualifiers, and effect order. Render localization markup as safe plain text with line breaks.

For Dream Enhancement, follow the unit's extra-star ability links. List the direct bonuses from the linked effect rows at their recorded maximum, followed by named active skill replacements and any distinct reincarnation passive. Do not substitute a whole skill description for the permanent bonuses. Do not assume a missing name, missing value, live server change, or stacking rule.

## Party Builder

The existing `/unit-builder` route now holds three units. Each loadout has three equipment slots, an Esper, and a main/sub Vision Card. The unit inspected and the game mode are encoded in the bookmarked URL. Editing a builder selection does not change unit pages or game data.

Rebuild the supplemental snapshot with `python scripts/build-team-data.py <extracted-verified-archive-directory>`. The extract combines the recorded Esper max-awakening rows, equipment conditions, card condition rows, and subslot ratios from the project's Dec. 3 verified export. The base unit and item records retain the site's existing snapshot. The report clearly separates exported raw stats from party and personal effect layers; it does not claim final client stats. In each party card slot group it keeps the strongest eligible duplicate per effect and calculation type, then sums the independent main/sub winners. Subslot scaling is per effect, using the recorded max standard or Elder ratio, and truncated toward zero. If a condition, effect type, or ratio is not resolved, the preview records the source without counting it. Gear displays only the strongest verified compatible exported value per stat and lists any other gear values separately. Sub card raw stats, Esper resonance, unit job/board growth, cross-system ordering, conditional triggers, and combat damage/hit rate are not combined into the preview subtotal.

## Model API v1.1 and source-backed Stats Details

The existing private Workshop plugin now exposes three focused read-only tools in addition to the legacy routes:

- **workshop_search**: search an individual resource or the full index by name/ID; use its exact record references.
- **workshop_get_records**: fetch up to six exact records in one request. Start with `unit-kit` for source-to-active ability IDs or `unit-stats` for raw stats and resistances, then follow ability IDs for full effect joins. Each item includes its own HTTP-style status, including missing records.
- **workshop_preview_party**: preview selected units, equipment, espers and main/sub cards with the same calculations as the Party Builder. Returns raw subtotals, party bonus winners, exclusions, assumptions and an equivalent builder link. It never saves speculative changes.

`/api/v1/manifest` is the OpenAPI 3.1 description. `GET /api/v1/search`, `POST /api/v1/records`, and `POST /api/v1/party-preview` are the matching HTTP operations. `GET /api/v1/loadout-rules` documents known layers and sub-card scale factors. The two POST queries are read-only. The older tools, URLs, notes protection, and private site access are unchanged.

The Esper reference at `/espers` shows max stats per awakening; this is not an Esper board or resonance calculator. Jobs expose names when resolved and equipment-category IDs, not synthesized job growth. The existing equipment and card detail API now joins their available condition rows, linked abilities, and normalized effects and identifies both underlying snapshots.

Custom unit Stats Details uses raw `Unit.status` values for supplied ailment resistance fields, preserving explicit zeros and distinguishing missing fields. Base export, attack-type resistance, elemental resistance and mapped combat-stat sources are available in its Raw Game Data disclosure and via `unit-stats`. This is not a max-build or battle total. In particular, the raw cap is not a cap after equipment and active/passive abilities. Legacy ailment mapping was checked against [Krazplay's datamine parser](https://github.com/krazplay/wotv/blob/master/kraz-wotv-parser.js): `cbl` is Blind, `cdm` Immobilize, `cda` Disable, and `cdo` Doom. Unknown or disputed keys stay visible as unmapped rather than silently assigned to another ailment.

## Dossier loadouts and December 6 source reconciliation

Stats Details holds the single-unit gear, TMR, Esper and two VC slots. The third slot only accepts source-tagged TMR records. Nothing saves to the game server. A preview can be revisited through its URL. Only uniquely linked, job-compatible signature weapons default to equipped. An explicit unit-only effect comes first, followed by an exact unit-specific artifact record; see selection rules below. This does not auto-equip in Party Builder. Per-hit effects such as Lion's Fang Haste removal never become permanent stats.

Party Builder Truststones are linked to each member's compatible TMR. The editor uses UR stones only and shows both sides separately: I/F/W on the left and H/O/S on the right. A matching group applies the recorded bonus for two or three stones on that side. Raw stone stats join the TMR's raw equipment contribution. Set effects and the strongest matching perk are displayed separately rather than simulated across layers. The source is the existing archive-backed [WotV-Calc JP projection](https://wotv-calc.com/JP/other/materia), not a forge or combat simulator. Party JSON retains all six positions and their exact perk choice order; older files without Truststones are still accepted.

The dossier uses the WotV-Calc equipment overlap coefficients for raw gear (100/50/30 by default; DEF/SPR 100/20/10, AGI 100/40/30, evasion 100/30/20). It lists abilities and conditional effects separately, and does not claim final battle totals. TMR Truststone data is a compact, derived max-roll projection of the [JP materia data](https://wotv-calc.com/JP/other/materia). It filters the six labeled positions, models two- and three-stone sets separately by side, uses the allowed max-rank perk choices, and shows the strongest matching perk once within the Truststones. Raw Truststone stats enter the TMR gear contribution once. Set and passive layers are reported separately; cross-layer conversion to final client stats is outside the dossier.

Esper board nodes, effects, active line IDs and awakening gates are from the verified export's NetherBeastAbilityBoard, Buff, and awakening series. The fixed line endpoint index was cross-checked against the [WotV-Calc Esper interface](https://wotv-calc.com/JP/espers): all 81 archived boards resolve without dangling or unreachable nodes. Level SP is cumulative across awakenings: 98 at 1‚òÖ, 426 at 2‚òÖ and 652 base + 200 bonus at 3‚òÖ in this export. Each board validates graph reachability, awakening and budget on the server; node effects are a separate contribution layer, not simulated battle stats. Linked effects without a verified interpretation remain marked uncounted. The reference API exposes `/api/v1/esper-board/{id}`.

The December 6 received `wotv-data-tables (1).zip` passed ZIP integrity validation and matched the existing Verified archives input byte for byte. Relative to the previous hosted snapshot it changes two unit records (Ignis and Prompto raw stat tiers), ten skill records, and eight retained effects, replacing eight active effect references with eight newly indexed effects. The affected custom unit families are Aranea, Gladiolus, Ignis, Noctis and Prompto. Equipment and Vision Card data compared equal. Refresh was from the archive, not from an earlier unit-page note; curated portraits, names and user overlays are unchanged.

### Concise dossier presentation and personal weapon selection

Custom tab labels now carry the visible section title; the underlying heading and no-script fragment navigation remain available. General ability effects appear once as prose under Effects, and labeled recipient/trigger rows stay distinct. Master Ability entries show short scope labels and separate quantified modifiers without repeating the section title on every row. Empty balance notes are omitted.

The dossier's default-weapon lookup gives an explicit unit-only bestowed effect precedence over a unit-specific artifact ID. Unit-specific IDs must contain the exact series and unit code, including any variant. Translated names, generic job compatibility alone, and shared limited buffs do not establish ownership. A match must be a compatible weapon, not TMR or armor, and resolve to a single highest available item family/tier. Joker, Queen, Violet, Warrior of Light, Mont, Sterne, Aranea, Noctis and Prompto qualify in the current data. Gladiolus and Ignis have no such weapon record in this snapshot. The same source-based card presents the weapon on regular and custom dossiers; weapon changes in Stats Details stay preview-only.

The Esper board uses each node's player-facing `BuffName` from the archive, not an SP number as its title. Cost remains in the hover and keyboard detail. Its shared line graph is displayed in the in-game orientation (Madeen Accuracy upper right, MAG to the right). Clicking an available node allocates its full path from the already unlocked network, spending each prerequisite once. Awakening and available SP are checked for the whole route before making any changes. Reset Board refunds every node; removing a route node prunes the parts it disconnects. Rebuild the localized node snapshot with `python scripts/build-esper-boards.py <verified-archive.zip>`.

The Equipment library and Stats Details use the same recorded filters. The library, Stats Details pickers and Party Builder suggestions default to +6 per verified Artifact family, or +1 if +6 is absent, alongside genuinely unnumbered gear. Choose All for the full archive; exact item pages, model searches and existing loadouts are unchanged. TMRs default to descending AGI; zero and absent values sort between boosts and penalties. Sort options come from non-zero stat fields present in the available items; no inventory-only filters are invented. Effect search follows known linked rows and labels matches as always-on, conditional, restricted, or activated. Raw stat minimums use the highest listed tier, not rolled game instances or fully built stats. Models can use the same filters through the Equipment Search operation in the API manifest.

### Game-record ability reports and card search

Unit reports share the same effect rows for commands, supporting abilities,
reactions, and Master Ability. Enamel scope labels identify recipients or timing
without hiding effects behind clicks. Source-backed rows cite their exact game IDs;
unverified mechanics are not presented as calculated values.
`scripts/build-mastery-links.py` extracts the linked records from the source archive.

Vision Card search is shared by the catalog, both loadout pickers, and the API.
It filters by recorded stats and effect eligibility, using main-slot values before
sub-slot scaling. Desktop custom-unit reports scroll inside the two game panes.

Ability cards put verified effects before targeting. Additional player-facing
notes appear inline; IDs and raw records remain available via the API. Direct
damage records encode a signed offset from 100, exposed as the max-level base
`damageModifier` in the ability read API.

Private equipment and Vision Card thumbnails are generated with
`python scripts/build-catalog-art.py GAME_TABLES.zip ARTWORK.7z` (Pillow and
libarchive). Exact Artifact asset and VisionCard icon references are joined to
the supplied artwork. Missing art is left blank. The generated manifest keeps
both archive digests. No downloaded scripts, styles, or unrelated assets are
included.

The reference and custom rosters use portrait tiles in a vertical grid.
Element icons, job classes, search, and other facets combine without submitting.
Reference unit dossiers share the kit and stat presentation but start with an
empty loadout; only custom units default to their verified signature weapon.
Reference dossiers link between job filters, ability anchors, and the effects
guide. The public rework tracker is a separate site and is not updated here.

Run `python scripts/reconcile-api-snapshot.py GAME_TABLES.zip` to rebuild and
compare every indexed game-data record in a temporary workspace. Exact-unit
responses preserve original labels and links under `archive`, separate from
Workshop-facing names and notes. The revision response records coverage and
the verified archive fingerprint; calculated values are not raw game fields.

Unit headings show element and main job once beside the name. The Attacks tab
uses a job-labeled skill list, the recorded ability level cap, timing and
recipient effect rows, and a single targeting panel with AP/TP cost and uses.
`scripts/refresh-roster-portraits.py ARTWORK.7z` adopts larger exact-name unit
thumbnails only; it leaves custom full-size art untouched.

Ability cards use one description panel for the effects, conditions, verified
modifiers, and source wording. Each timing callout starts a new line with its
full clause; Dream Enhancement shows one modifier per line. Timing data remains
structured in the game API. Loadout choices give priority to artwork and keep
names and filter matches visible. Run `python scripts/build-esper-art-map.py GAME_TABLES.zip`
to link Espers to the associated bundled Vision Card illustration using the
explicit card-to-Esper link first, then the exact character asset key. This
shares illustration bytes rather than substituting standalone Esper portraits.
Unmatched Espers use a glyph. Lion's Fang uses its original in-game capture
when the exact equipment asset is not present in the artwork archive.

Dossier header weapon groups come from the main job's equipment categories,
not from the weapon currently equipped. The header uses local pictograms
unless a matching `worker/art/weapon-group-<category>.png` is supplied.

When there is a localized skill description, use it as a single narrative and
place verified values in that text instead of appending a second account of
the effects. Reviewed overrides and source-only abilities use the verified
effect projection. Timing cues stay inline in the description.

### December 6 patch snapshot

The later `wotv-data-tables (2).zip` supersedes the earlier snapshot. It provides 369 roster units, 13,525 indexed abilities, 14,390 effects, 3,034 equipment records, and 334 Vision Cards. Joker, Queen, Violet, and Aileen TEST records are distinct from their originals. Party eligibility, job groups, job growth, mastery and subjob links, and the Effects Guide are rebuilt from the same export. The base equipment and Vision Card tables are unchanged; their updated equipment text and passive or card eligibility come from the later export. The refresh does not overwrite private overlays.

## User pass (PFU / userpass)

Fix the 10 highest-impact issues in each category, not 10 combined:

1. Workflow friction
2. Readability and clarity
3. Content definition and accuracy
4. Quality of life

Check the real player workflow on the requested surface. Start with common tasks
and hard-to-recover mistakes. Prefer direct edits at the point of use, preserve
shared state between Builder and Formation, and remove steps only when all
capabilities remain accessible. Verify each fix against a reproducible example.
Keep unverified data visible as such; never add padding to reach the target.

### Game-first controls

Across Visions Workshop, start with familiar in-game names, groupings, and
interaction patterns. Keep Base Stats visible and open advanced stats through
Stats Details. Make the thing itself interactive, like an ability name or an
equipment slot, instead of adding a duplicate action beside it. Teach by doing:
put a brief hint at the point of use and show the result in the same view.
Adapt the layout to web, keyboard, and touch without losing the game's visual
language or making players relearn how to find things.

Keep the quick stat panel at 20 entries or fewer. Do not show Bravery or Faith in permanent-stat reports; keep conditional effects in Stats Details.

## Damage Calculator

The /damage-calculator route is a client-side worksheet for a specified attack and target. It uses the verified single-hit stages, nearest-point rounding only for defenses changed by piercing, and a Quest toggle for Holo Mastery. For multiple hits it allocates the modifier by hit share, truncates each hit through the damage stages, then adds separate type and element chain bonuses. The default chain bonus cap is +400%, and the target starts its turn with both counters reset. Unpierced and nonpositive defenses retain their values. Set the starting links applicable to the first hit, not the chain displayed after the move. The calculator does not derive conditions from a loadout or simulate follow-ups. Test the built route and its three reference presets via npm test.

The target picker uses Unit and UnitName records for archive types 7 and 8. It preserves alternate records and stat rows, and fills base defenses for the selected attack type, element and size. The Custom target keeps those fields editable. Enemy portraits are optional exact ID or character-ID matches from Orphen‚Äôs art index; unmatched entries have no image. Regenerate with python scripts/build-damage-targets.py PATH_TO_DATA_ZIP [PATH_TO_ART_ZIP].

Choose an attacker, move, and target. Saved Formation slots appear alongside standalone units. Loading or refreshing the list does not replace edited numbers. Selecting a move or target fills its supported values. Battle adjustments covers starting chains, Bravery/Faith, and situational reduction; its two-bar comparison isolates the effect of starting chains and situational reduction. Calculator overrides keeps custom attack values, defenses, and hit rules separate. Restore loaded values keeps the matchup and chain setup; Clear all inputs can be undone on the current page. The calculator draft survives navigation without overwriting Formation.

## Player workflows

The homepage groups the main tasks. Resume Formation reads the existing browser-local draft; the shared search groups units, abilities, equipment, Vision Cards, Espers and pages. The catalogs can pin up to three items on the same baseline. Try in current build compares a slot before and after without changing it; Apply updates that slot, and Undo restores it without changing the rest of the Formation.

Formation cards show full core stats and matching resistances and piercing. Stats Details retains the complete breakdown and sources. The current draft, named browser-local saves and portable shares are distinct. Disband can be undone after navigation. Unit dossiers use a single page scroll with a sticky section picker on wide screens.

Equipment discovery: the catalog's ‚ÄúBestowed effects by main job‚Äù filter resolves
the same archived wearer requirements as a unit's equipment view. A weapon
category alone is not a match. Each matching result names any narrower eligible
wearers and leaves battle-triggered effects separate from always-on effects.
Clearing the filter restores ordinary equipment browsing.

### Offline Rework Tracker

On IPv4 loopback, scripts/offline.mjs reads scripts/workshop-checklist.json on each tracker request. The first item is the visible priority. Remaining items expand under Workshop checklist. Update the counts and date after a full audit. Refresh for JSON edits. For worker changes rebuild with 64-bit Node 24 using node worker/build.mjs, then restart the offline server. Restart after editing the server itself. No hosted write is required.

### Unit Spikes values

Ability Effects uses the resolved barrier record for direct and triggered Spikes. Types 9 and 11 use hits and turns respectively. Target 1 covers physical and magic, 2 physical, 3 magic. Display max-rank eref and ecut as separate percentages. Run node scripts/check-dossier-spikes.mjs after rebuilding. This checks page values, not simulator parity.
