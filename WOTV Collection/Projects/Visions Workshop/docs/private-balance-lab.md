# Private balance lab
The same built Workshop Worker can be opened with a loopback-only balance overlay. Use it for unconfirmed proposals rather than writing public roster rows or changing the game.

1. Run `npm run build`.
2. Keep the recipe file outside the tracked checkout. It is an array of rows with an exact `base` unit ID, a unique `UN_LAB_…` ID, an English `name` ending in `(TEST)`, and `tag: "unconfirmed"`. Optional `initialApDelta` models a flat Initial AP change; it does not change the class's starting percentage. Optional `apCosts` maps an exact ability ID to `{"from":49,"to":44}`; the old value is checked before applying the change.
3. Run `node scripts/preview.mjs --private-lab /absolute/path/to/recipes.json` and open `http://127.0.0.1:4173/__private-balance-lab` from the same computer. The launch page stages a Workshop build in the local Damage Calculator or two formations in Matchup Lab, which hands them to Map Browser. The local preview has its own browser storage. It does not sync or share these builds.
4. Run `node scripts/check-private-balance-lab.mjs /absolute/path/to/nier.json` for the NieR pilot. It loads both report shapes from the real built Worker and uses the existing Map Browser resolver to test AP over successive turns. Log blocked or partially modeled effects instead of granting simulated AP by hand.

The overlay is not part of the public Worker; public requests do not recognize the variant IDs. The lab can mock proposals for exploration, but the overlay is not a merge-ready game data patch.
