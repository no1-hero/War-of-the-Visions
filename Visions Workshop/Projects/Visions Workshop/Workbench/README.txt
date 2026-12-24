Workbench full local development copy, Dec. 22 2026.
Source: parent .sites-checkout, local commit 4354af1.
Start Workbench.cmd uses the complete source and existing local 4200 runner; keep only one 4200 server running.
Edit source: .sites-checkout/scripts and .sites-checkout/worker; docs and tests are included.
This directory is a separate local development copy, not the public beta ZIP. The beta ZIP remains in ../releases. Do not distribute this folder; it includes local project data.
Git history and hosting configuration stay in the original checkout; Launcher is separate, not duplicated. Temporary Python cache and failed temporary worker artifact were omitted.
Original checkout is unchanged.
