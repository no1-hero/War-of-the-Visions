# Visions Workshop: master workspace

Open [Start Here – Workshop and Editor](Start%20Here%20-%20Workshop%20and%20Editor.html). If 4200 is down, run **Start Workshop 4200.cmd**. Both links open the same local build in this Windows project. The active source is **.sites-checkout**, not the historic root copies of `worker`, `scripts` and `dist`.

| Order | Current feature | Start here |
| --- | --- | --- |
| 1 | Private Record Workbench | [Editor](http://127.0.0.1:4200/_offline/wotv-record-workbench) · [Ability parity checklist](.sites-checkout/docs/workbench-master-control-checklist.md) · [Frieren handoff](Handoff/Frieren/2026-12-20%20Workbench%20Ability%20Parity.md) |
| 2 | Formation and TEST builds | [Formation](http://127.0.0.1:4200/party-formation) · [Formation notes](.sites-checkout/docs/formation-user-pass.md) |
| 3 | Damage Calculator and Matchup Lab | [Calculator](http://127.0.0.1:4200/damage-calculator) · [Calculator notes](.sites-checkout/docs/damage-calculator-player-pass.md) |
| 4 | Map Browser and simulator | [Map Browser](http://127.0.0.1:4200/map-browser) · [Parity guide](.sites-checkout/docs/map-parity-working-directive.md) |
| 5 | Catalogs, kit reports and WBEL | [Workshop](http://127.0.0.1:4200/) · [Design](.sites-checkout/DESIGN.md) · [Builder usability](.sites-checkout/BUILDER-USER-PASS.md) |

Start agent work with [the master AGENTS guide](AGENTS.md). [Technical README](.sites-checkout/README.md) and [.sites-checkout/docs](.sites-checkout/docs) retain implementation details and checkout-relative links. Old launch directions and duplicate versions are not active. The checkpoint at the reorganization was local build 42; check the served build before relying on it.

## Launcher boundary

**WOTV Collection and Tactician Launcher are separate.** The sibling Launcher is the authoritative read-only source for game data and export validation. The editor never writes into it or syncs with it. Hero manually places exported ZIP contents in Offline mod folders; Launcher save/database editing requires its own explicit scope and approval.

The current ZIP validator needs the new sibling source path and a fresh download test. Reading source data is allowed; do not install an export automatically. Build 42's earlier verification is not proof after the move. Native localization, client catalogs and battle readiness remain separate.

## Records and recovery

- [Local move log](_Rollback/Retired%20Collection%20Workshop%20Copies/ORIGINAL-LOCATIONS.txt)
- [Retired Markdown originals and hashes](_Rollback/Documentation%20Consolidation%202026-12-20/manifest.txt)
- Update the relevant record when ownership, paths, dependencies, proof or a blocker changes. No republishing or game-file changes are part of this workspace upkeep.

### Portable startup after a folder move

- The start page uses relative companion links and loopback URLs. On Windows, use Start Workshop 4200.cmd beside offline-console-4200.mjs and .sites-checkout. It chooses Node.js 22+ from WORKSHOP_NODE, PATH, or the local Codex runtime. The old scheduled task is no longer used.
- On macOS/Linux, use Node.js 22+ and run node offline-console-4200.mjs --port 4200 --watch-source. No scheduled task is needed. Keep this folder intact; a missing dist bundle builds on first launch. The --check flag reports the selected checkout and bundle status without starting a server.
- The optional local ZIP checker locates Tactician Launcher by searching adjacent to each ancestor of the checkout. If Launcher is elsewhere or renamed, set WOTV_WORKBENCH_LAUNCHER to its absolute installation folder. Python 3.12 is still required for the Windows checker. The editor uses the bundled snapshot and does not require Launcher files at startup.
- Verified on Windows from an unrelated working directory, two temporary renamed layouts (including spaces), the relocated real folder, missing checkout, built/missing bundle dry checks, and Launcher auto/override resolution. No port 4200 restart, export, license, or game-data changes. macOS/Linux startup was not executed.

A relocated disposable fixture also served its page and the matching launcher on a temporary loopback port. The test process was stopped; 4200 was not started.
