# WBEL private match reporting

The authenticated Workshop owner opens Match reporting from the private WBEL navigation or Event Desk. The unlisted Organizer Tools report and all public pages leave it out. Match reporting uses the owner gate already protecting the WBEL draft and Formation; it does not add public or unlisted permissions.

## Workflow

- Save the division, round, match label, two participant display labels, optional local schedule with an IANA time zone, scores, and a private note. With neither score the match is Pending; with both scores it is Reported. No result is automatically confirmed.
- A reported match can be confirmed via a separate review confirmation or marked Disputed with a reason. A disputed match must explicitly return to Reported with a reason before confirmation is possible. A confirmed match is locked: reopening requires a reason, moves it to Disputed, and preserves the original confirmation and score in history.
- Export the saved ledger as a private version 1 JSON backup. Review an import before merging. Same-ID history must match over its shared prefix: older files cannot remove entries, and divergent histories or duplicate division/round/match identities are rejected.
- The ledger is browser-local, not an official or shared record. Schedule values are recorded as civil date/time plus zone; no conversion, notifications, standings, contact data, or evidence uploads are included. Export before clearing browser data or changing browser profiles.

## Regression checks

`node scripts/check-wbel-match-reporting.mjs` verifies status transitions, immutable confirmed snapshots, valid and conflicting/old/malformed imports, schedule/score limits and anonymous/nonowner route and asset denial. `node scripts/check-wbel-visibility.mjs` checks the synthetic-token report stays isolated. Confirm/reopen/score-history UI smoke uses an isolated synthetic roster and local storage key; it does not open a live organizer report.
