# How Brasswick Light is built

A tour of the code for anyone (or any agent) about to change it. Keep this file up to date when the structure, the save format or a core rule changes.

Last checked: 2026-12-14.

## Principles

- **No build step, no dependencies at runtime.** `site/` is deployed exactly as it is in the repo. Two classic `<script>` tags, `data.js` then `game.js`, share globals. That keeps the game easy to host anywhere (Cloudflare, GitHub Pages, any static server) and easy to read.
- **Content is data.** Everything a player can get, make or fight is a table entry in `site/js/data.js`. The engine never names a specific item, skill or zone, except a few starting items (cannonballs, lamp oil, the rusty swivel) and the defense supplies it consumes (`cannonball`, `lamp_oil`).
- **One simulation, live and offline.** The same step functions run every frame and when catching up after time away, so offline progress always matches what would have happened.
- **Saves are forever.** No prestige, so a player's save is months of progress. Any change must load old saves (see [Keeping saves safe](../CONTRIBUTING.md#keeping-saves-safe)).

## Files

| File | What it holds |
|---|---|
| `site/index.html` | Page shell: `#scene` canvas and HUD, `#act` action bar, `#main` panel, `#nav` bottom tabs, toast and modal containers. Loads the font, CSS and the two scripts. |
| `site/css/style.css` | All styles. Colours and fonts are CSS variables in `:root`. Safe-area insets for the iPhone notch and home bar. |
| `site/js/data.js` | Content tables, in order: `SHAPES` (8 × 8 icon pixel art), `ITEMS`, `MODULES` (which also adds each module to `ITEMS`), `SKILLS` with their actions, `TOOL_TIERS`, `FLOORS`, `ENEMIES`, `ZONES`. |
| `site/js/game.js` | Engine and UI, in sections marked `// ---------- name ----------`: helpers, tables (derived lookups and the xp curve), state (load, save), skills, tower and defense, time (step and offline catch-up), icons, UI pages, toasts and modal, input, pixel scene, loop. |
| `site/sw.js` | Service worker. Caches the game's files for offline play. |
| `site/manifest.webmanifest`, `site/icons/` | Install name, colours and icons for the home screen. |
| `site/_headers` | Security headers and the Content-Security-Policy, applied by Cloudflare. |
| `scripts/check-content.mjs` | Validates `data.js`; run by `npm run build` and CI. |

## Game state and saves

All progress is one object `S`, saved as JSON in `localStorage` under the key `brasswick-save-v1` every 10 seconds, after each purchase or change, and when the page is hidden or closed.

```js
{
  v: 1,                         // save format version
  coins: 0,
  bank:  { itemId: count },     // every item the player holds
  xp:    { skillId: xp },
  mc:    { 'skill:action': n }, // mastery: times each action has been done
  tools: { skillId: tier },     // 0 to 5
  floors: 1,                    // floors built, 1 to FLOORS.length
  slots: { lamp: [id|null], cannon: [...], gear: [...], hull: [...] },
  act:   null | { k: 'skill', key, p } | { k: 'def', z, wave },
  zones: { zoneId: { best } },
  last, start,                  // timestamps (ms); last drives offline progress
  st:    { acts, waves, kills, sold },
  seen:  false                  // welcome shown
}
```

On load, the saved object is merged over `fresh()`, so a field added in a later version gets its default in older saves. `fitSlots()` then grows the slot arrays to match the floors built. The save code in Town is the same JSON, base64 encoded.

Ids are what saves store: item ids in `bank` and `slots`, skill ids in `xp` and `tools`, `skill:action` keys in `mc` and `act`, zone ids in `zones`. Zone *indexes* are stored in `act.z`, so zones must only ever be added at the end of `ZONES`.

## The loop

- `requestAnimationFrame(frame)` runs every frame: `tick()` advances the game by real elapsed time, the scene is drawn (only while visible), the action bar is updated, and the panel is re-rendered at most every 400 ms (600 ms on the Defend page) when something changed (`dirty`).
- `setInterval(tick, 1000)` keeps time moving when frames are throttled.
- `tick()` measures elapsed wall time. Up to 5 seconds is a normal `step(dt)`; more than that (the phone was locked, the tab was in the background) goes to `catchUp()`.
- `step(dt)` runs the current action: `skillStep` for skills, or `defStep` in slices of at most 0.25 s for defense.

## Skills

`startAct(key)` checks the level and inputs and sets `S.act`. `skillStep(dt)` adds time to the action's progress and completes as many actions as fit, each one paying inputs, adding outputs (doubled on a mastery roll), xp and mastery. If inputs run out, the action stops. Action time is `base × (1 − 0.06 × tool tier) × (1 − 0.002 × mastery)`.

The xp table `XPT` is built once at startup from the formula in [GAME_DESIGN.md](GAME_DESIGN.md#levels-and-xp).

## Tower and defense

`tower()` adds up the fitted modules into hull HP, armour, fire rate, repair, the lamp and the list of cannons. Nothing about the tower is stored except the slots and floors.

A defense run lives in `D` (not saved): wave, tower HP, live foes, spawn timer, cannon cooldowns, lamp oil burn, effects and the log. Positions are on a 0 to about 82 track from the sea to the tower. Each `defStep`:

1. Between waves, repairs the tower and counts down to the next wave.
2. Spawns foes one at a time (1.1 s apart), scaled by wave.
3. Burns lamp oil; the lamp is lit only while there is oil.
4. Moves foes toward the tower; foes at the tower deal damage, reduced by armour (at least 20% always lands). The lit lamp's beam hurts foes in range.
5. Fires each cannon as its cooldown allows, at the nearest foe in range that isn't hidden by fog, using one cannonball a shot.
6. Applies repair, removes dead foes, and handles a fallen tower (back 5 waves) or a cleared wave (loot, best wave, next wave).

Only `S.act` (zone and current wave) persists, so a reload starts a fresh run at the saved wave.

## Offline catch-up

`catchUp(sec)` caps time away at 12 hours, snapshots the bank, xp, coins and stats, sets `OFF = true` (which silences toasts and visual effects) and runs the same step functions: skills in one call, defense in 0.5 s slices. It then compares before and after and shows the "While you were away" modal for absences of a minute or more. It runs at startup (from `S.last`) and whenever `tick()` sees a gap.

## Rendering

- **Pages** are functions (`pSkills`, `pSkill`, `pBank`, `pTower`, `pDefend`, `pTown`) that return HTML strings; `render()` puts the current page into `#main`. Any text from data goes through `esc()`.
- **Input** is one delegated click listener that reads `data-*` attributes on buttons (`data-act`, `data-fit`, `data-floor`, `data-def`, ...).
- **Live bits** (progress bars, defense HP) are updated by `live()` every frame without a full re-render.
- **Icons**: `iconURL(shape, colour)` draws an 8 × 8 shape from `SHAPES` onto a small canvas with a darker outline and lighter highlight, and caches the data URL.
- **Scene**: a 184 × 100 canvas scaled with `image-rendering: pixelated`. The sky gradient and cliff are drawn once to an offscreen canvas; each frame adds clouds, lightning, lit windows, chimney smoke while crafting, the lighthouse with its fitted cannons and lamp beam, the sea, activity sprites, foes during a defense, and rain.

## Service worker and updates

`site/sw.js` caches the files in its `FILES` list under the name in `CACHE`.

- The game's own files are **network first**: online players always get the newest version, and the cache is the fallback offline.
- Google Fonts are **cache first**, since they never change.
- On activate, caches with any other name are deleted.

Bump `CACHE` (for example `brasswick-v2` to `brasswick-v3`) in every release that changes a file, and add any new file to `FILES`. The content check fails if `FILES` lists a file that doesn't exist. `site/_headers` sends `sw.js` with `Cache-Control: no-cache` so phones see a new worker promptly.

## Adding content

All of these are edits to `site/js/data.js` only. Run `npm run build` afterwards; it lists anything that doesn't line up.

- **Item:** `it('id', 'Name', sellValue, 'shape', '#rrggbb')`. Use an existing shape from `SHAPES`, or add a new 8 × 8 shape (`a` main colour, `b` outline, `c` highlight, `.` empty).
- **Action:** add `a(id, name, level, seconds, xp, inputs, outputs)` to a skill's `acts`. Leave outputs out to make one of the item with the action's id. Keep actions in level order; the skill page lists them as written.
- **Module:** add to `MODULES` with its type's stats, then add an Engineering action that makes it. It becomes an item automatically, valued by its tier.
- **Skill:** add an entry to `SKILLS` with `id`, `name`, `noun` (its tool), `col`, `icon`, `blurb` and `acts`, including at least one level 1 action. The skills grid, tools, xp, mastery and offline summary all pick it up.
- **Floor, enemy, zone:** add to the end of `FLOORS`, `ENEMIES` or `ZONES`. A zone has exactly two foes (common, then rare) and a loot table of `[item, chance, amount]`.

Never rename or remove an existing id, and update [GAME_DESIGN.md](GAME_DESIGN.md) when the change affects how the game plays.

## Debugging

`window.__bw.S()` returns the live state and `window.__bw.D()` the current defense run, for poking at in the browser console. For example, `__bw.S().bank.lamp_oil = 500` in a local copy.
