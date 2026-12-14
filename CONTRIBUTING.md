# Contributing

How changes to Brasswick Light are made. It's a personal project, so "contributors" are Andrew and the coding agents he works with, but the same rules keep the live game and everyone's saves safe.

## Workflow

- Work on a branch and open a pull request into `main`, like the portfolio site and AEC Showbook. One pull request per change, with a title that says what a player gets ("Add boss waves every 10th wave"), not how.
- The `Check` workflow runs on every pull request, and Cloudflare posts a preview URL. Try the preview on a phone before merging.
- Squash-merge. A merge to `main` deploys straight to the live game.
- Before you start, pull `main`; other sessions may have pushed since.

## Checks

```sh
npm run build    # node --check on every script + scripts/check-content.mjs
```

The content check loads `site/js/data.js` and fails, with the table and entry named, when:

- a recipe, cost, drop or tool upgrade names an item that doesn't exist, or an amount isn't positive
- an action's level is outside 1 to 99, or its time or xp isn't positive
- a skill has no level 1 action, or ids repeat
- a module has the wrong stats for its type, or no Engineering action makes it
- an item can never be obtained (not made, dropped or given at the start)
- a floor opens an unknown slot type, or a zone names an unknown enemy
- the service worker caches a file that doesn't exist

If you add a new kind of table or rule, extend the check too.

## Release checklist

- [ ] `npm run build` passes
- [ ] `CACHE` in `site/sw.js` bumped if anything in `site/` changed; new files added to `FILES`
- [ ] An old save still loads (keep a save code from before the change and load it on the preview)
- [ ] Played on a phone-sized screen: the change works, nothing overlaps the notch or home bar
- [ ] No console errors, including Content-Security-Policy blocks
- [ ] [CHANGELOG.md](CHANGELOG.md) has a line for the change
- [ ] Docs updated: [docs/GAME_DESIGN.md](docs/GAME_DESIGN.md) for gameplay, [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for structure, [docs/OPERATIONS.md](docs/OPERATIONS.md) for hosting

## Keeping saves safe

There are no resets, so a save can hold months of play. Every change must load every older save.

- Keep the save key `brasswick-save-v2`. (`brasswick-save-v1` belonged to the first version; the Fog Charts pivot started fresh on purpose.)
- Never rename or remove an id a save can hold: resources, buildings, hero classes, quirks, trinkets, tiles, defenses, goals. To retire something, stop making it reachable but keep the entry.
- Append lamp levels, gear tiers and goals only at the end of their lists (saves store indexes and counts).
- New state fields go in `fresh()` with a default; the loader merges saves over it, so old saves get the default.
- If the shape of the save has to change, bump `v` and write a migration in the load code rather than discarding old saves. The save code import checks `v` too.
- Balance changes are fine, but avoid anything that takes away what a player already has.

## Style

- Plain JavaScript, no framework and no bundler. Match the compact style in `game.js`; keep functions in their section.
- Content goes in `data.js`, never hard-coded in the engine.
- Escape any text that goes into HTML with `esc()`.
- Look, motion and words follow [docs/DESIGN_SYSTEM.md](docs/DESIGN_SYSTEM.md): tokens only, `bw-` components, its tone rules. `npm run build` checks the styles.
- Touch targets at least 44 px high; respect `env(safe-area-inset-*)`.
- Keep it original: no names, art or content from other games.
- After a balance change, run `scripts/playtest.cjs` and update the Pacing table in the game design doc.
