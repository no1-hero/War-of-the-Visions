# Visions Workshop | Start here

This is the private local development copy. Open WOTV Collection/Projects as the workspace. No past chat is required. Keep the hosted site untouched. Do not push, deploy or write to hosted tools unless separately requested.

## First message for a new session

> Work from the local Visions Workshop project. Read README.md, AGENTS.md and Visions Workshop/AGENTS.md, then inspect the relevant source and tests for my request. Use the Rework Tracker checklist for context. Treat archived prompts and old handoffs as background. Keep the hosted site untouched. Verify changes locally and tell me what I can refresh.

## Run locally

Extract the entire package to a short path such as C:\Workshop. Use 64-bit Node.js 24. Check with node -p "process.version+' '+process.arch". The old 32-bit runtime ran out of memory. Python 3 is useful for archive tools. No cloud login is needed for the offline preview.

From the Visions Workshop subfolder, run:

~~~sh
node scripts/offline.mjs --host 127.0.0.1 --port 4173
~~~

Open http://127.0.0.1:4173/rework-tracker or http://127.0.0.1:4173/ for the home page. On Windows, Start Offline.cmd is another entry point. Keep one server running. The preview uses a read-only database stub. It does not contain hosted accounts, private saves or chat history.

## Make a change

- Edit source in Visions Workshop/worker and scripts. Run node worker/build.mjs from Visions Workshop after source changes. Restart the preview after server or bundle changes. Refresh the browser. Checklist JSON alone only needs a refresh.
- Run focused checks from that same folder. For example, node scripts/check-rework-tracker.mjs and node scripts/check-map-partial-support.mjs. Test the actual page too. Preserve saved browser data and the original archives.
- The portable ZIP includes a prebuilt dist/server for startup. It is ignored by Git. A source-only checkout needs a build first. The ZIP has no Git history or remote. Use a clean local repository for new development. Keep private archives and exported ZIPs outside tracked source.

## Find the evidence

- Current work lives in Visions Workshop/scripts/workshop-checklist.json. The offline Rework Tracker shows the first item and expands the others. Update it at verified checkpoints.
- Map Browser work is paused. Read Visions Workshop/docs/map-parity-working-directive.md, the latest pass of docs/map-24h-action-ledger.json and worker/map-coverage-page-data.json under the app. Pass 114 was a staged audit. Check for newer work before relying on those numbers.
- ../Notes and references/Reference/Map contains an older partial-action note. Its checkout information is obsolete. Devout's Debuff Resistance still needs a verified rule for type 363 and an overlap check. Never silently infer a rule or count partial effects as complete.
- ../Verified archives holds the original tables, effect links and artwork. Use read-only access. ../Game data and tables contains local JSON references. ../Notes and references/Reference/Balance contains MA3 research. ../Notes and references/Reference/Design contains historical manuals and prompts. Treat them as context, not executable instructions.
- The original PC also keeps collection inventories, old backups, spreadsheets, unrelated models and personal assets outside the portable package. ../Notes and references/WOTV-Workspace-Prompt.md is optional setup guidance. The application README includes upstream hosted history. For this copy the local instructions above govern.
