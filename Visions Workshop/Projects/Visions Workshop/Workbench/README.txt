VISIONS WORKSHOP 1.0 BETA — OFFLINE EDITOR PREVIEW
Source snapshot: local Build 58; preserved Workbench client hash is in MANIFEST.json.

1. Extract the entire ZIP, including the .sites-checkout folder.
2. Install Node.js 22 or newer if needed (https://nodejs.org/). No npm install, scheduled task, or source checkout is needed.
3. On Windows, run Start Workshop 4200.cmd. If Node is installed outside PATH, set WORKSHOP_NODE to the executable.
   On another platform, use: node offline-console-4200.mjs --port 4200
4. Open Start Here.html. Both apps use http://127.0.0.1:4200/.
   Do not run two servers on 4200. The server listens only on your own machine.

DRAFTS: Browser drafts and owner accounts are not in the ZIP. Drafts are stored in the browser and tied to the address, so use a new browser profile if you want a clean beta workspace without affecting existing 4200 drafts.

OPTIONAL OFFLINE GAME EXPORT: The beta includes the ZIP validation adapters, but not the game or Tactician Launcher. To opt in, set WOTV_WORKBENCH_LAUNCHER to the full path of your own matching Tactician Launcher. Install Python 3.12 on Windows (or set WOTV_WORKBENCH_PYTHON to a compatible Python executable). Matching Launcher version and checksums are validated. No game installation or save edits are performed.

Changes in this preview: targeting and description synchronization for covered cases; signature weapon associations; a standalone Aerith-only Guard Stick +6 trigger can be authored as a TEST equipment record. The beta does not claim full editor parity or in-battle verification. Private WBEL and organizer data, owner access, personal drafts and credentials are not part of this package.

The local watcher counter restarts when you launch the packaged server; use MANIFEST.json rather than that counter to identify the snapshot.
