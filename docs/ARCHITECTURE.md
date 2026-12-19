# How Brasswick Light is built

The structure of the code, the save, the loop and the simulations. Read this before changing code. Gameplay rules and numbers are in [GAME_DESIGN.md](GAME_DESIGN.md); how things look is in [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md).

## Principles

- **Static and offline.** Plain HTML, CSS and JavaScript in `site/`, no framework or build step. A service worker keeps it playable offline.
- **Content is data.** Every resource, building, class, quirk, tile, lamp level, gear tier, defense and goal is an entry in `site/js/data.js`. The engine reads the tables.
- **Deterministic runs.** An expedition is rolled in full from a seed when it sets out, so watching and being away give the same result.
- **One look.** All styling goes through the design system tokens and `bw-` components.

## Files

| File | What it does |
|---|---|
| `site/index.html` | Page shell: top bar, scene holder, main panel, bottom nav, toasts, sheet |
| `site/css/tokens.css` | Design tokens (colour, type, space, size, motion) |
| `site/css/components.css` | Shared `bw-` components and ambient motion |
| `site/css/game.css` | Screen layout: chart, building cards, stores, sheets, picker |
| `site/styleguide.html` | Live style guide |
| `site/js/data.js` | All game content tables |
| `site/js/game.js` | Engine, simulations, UI rendering, input and loop |
| `site/sw.js` | Service worker |
| `scripts/check-content.mjs` | Checks the data tables agree (build and CI) |
| `scripts/check-design.mjs` | Checks styles stay on the design system (build and CI) |
| `scripts/playtest.cjs` | Balance bot (Playwright), run by hand |

## Game state and saves

One object `S`, saved as JSON in `localStorage` under `brasswick-save-v2` every 10 seconds and when the page hides. The first version's save (`brasswick-save-v1`) is left alone; the pivot started fresh on purpose.

| Field | Holds |
|---|---|
| `res` | Resource amounts by id |
| `b` | Per building: `lv`, workers `w`, production progress `acc` |
| `pop`, `popAcc` | Villagers and time toward the next arrival |
| `heroes` | `id`, `name`, `cls`, `lv`, `xp`, `hp` (share 0 to 1), `strain`, `quirks`, `trinkets` (2 slots, id or null), `perks` (retired, no longer read), `tree` (skill tree node ids, branch id + rank, such as `brawler3`), `stats` (`brawn`, `wits`, `nerve` as rolled; `statOf` adds level growth), `skills` (known `SKILLS` ids, one more per `SKILL_LEARN` level reached), `load` (skills picked for runs; `activeSkills(h)` takes the valid ones first, fills from the rest and stops at `LOADOUT`), `out`, `bed`. Old saves get stats and a skill rolled from the hero id on load |
| `chest` | Trinkets not being worn: id to count |
| `keep` | Resource id to the share of its cap to keep (missing means all); the rest sells at the quay |
| `proj` | Project id to stages built (finished only) |
| `works` | The project stage being built, `{ id, start, end }`, or null. `finishWorks(t)` adds the stage when `end` passes, from `tick()` and each minute of `catchUp()` |
| `gear`, `lamp`, `def` | Shared gear tiers, lamp level, defense levels |
| `cleared`, `beacons` | Clear counts by tile id; lit beacons by tile id |
| `runs` | Expeditions: tile, hero ids, start, end, the rolled outcome `o`, unused supplies `back`, `done` |
| `recruits`, `recruitAt` | Tavern offers and when they refresh |
| `storm` | `next` time, `count`, `held`, the live `sim`, the `last` report |
| `damaged` | Building id to the time storm damage ends |
| `goal`, `st` | Keeper's log position, records. (`retreat`, the old turn-back setting, is no longer read.) |
| `fold` | Section id to true when folded (Town: stores, projects, buildings) |
| `chart` | Keeper's chart node id to true once marked. Marks are not stored: `marksEarned()` counts them from the save and `marks()` takes off what was spent |
| `order` | The last run order used (`ORDERS` key); the planner starts on it |
| `lastRun` | The id of the last run collected, so its report can offer "Watch the run" |
| `board` | The bounty board: `list` of posted bounties (`kind`, `n`, `got`, `d`, `type`/`tile`/`res`, `reward`, `trinket`, `until`), `next` (when the next goes up, 0 until it opens), `done` (claimed), `seq`. `boardTick(t)` posts and takes down from `tick()`; `bountyProgress(run)` runs in `collect` |

Mastery stars are not stored: `starsOf(tileId)` counts them from `cleared`, and `chartFx(key)` adds reached milestones (`mileFx`) to the Keeper's chart bonuses. Runs also store their `order` so Bold bounties can check it.

`deep` holds the Deep fog: `best` (deepest depth cleared), `kit` (deep kit level), `pick` (the depth on the stepper) and `clears`. `deepTile(n)` makes the tile for depth n on demand (id `deep_n`, with `deep`, a fixed room time `rt` and maybe a `boss`) and keeps it in `TM`, so the planner, `simRun`, reports and the run panel need no special case. Depth tiles are never in `TILES` or `S.cleared`; `collect` records them in `S.deep` and never lights a beacon for them. `firstClear(t)` covers both kinds of tile. The deep kit divides foe health and damage in the deep.

`fresh()` defines every field. Loading merges a save over `fresh()`, so new fields get defaults.

## The loop

`requestAnimationFrame` calls `tick()` every frame. `tick` measures real time since the last call:

- Under 5 seconds: `step(ms)` runs production, recovery and any live storm.
- Over 5 seconds (the tab slept): `catchUp(ms)` runs the offline path.

The UI re-renders once a second only when something changed (`dirty`) or, on the map, when a run reaches a new room, comes home or a storm wave turns (a signature string). Otherwise it updates in place: timers (`data-end`), run progress (`data-way`), so CSS animations never restart. `renderSheet` keeps the sheet's scroll position when it redraws the same sheet.

Live pieces that change between renders update in place, so taps aren't lost to a re-render:

- `live()` (once a second) refreshes `RT = rates()`, timers (`data-end`), store amounts and rates (`data-res`) and saving-up bars (`data-cost`). When a cost becomes payable or a Next up timer runs out it sets `dirty`, so the next second re-renders.
- `cycles()` (every frame, Town screen only) moves building cycle bars (`data-cyc`) and the next-villager bar (`data-pop`), and floats up gains that `produce()` queued in `POPS`.
- `rates()` gives the change a minute from town work as the stores stand: a building short of an input runs only as fast as that input comes in. `saving(cost)` uses it to say how far along a cost is and when town work will cover it.
- `quay()` runs at the end of every `produce()` step: anything over `keepAt(k)` (the cap from `STORE` and the warehouse level, times the keep share) becomes coins at `quayRate()`. `rates()` reports stores passing their gains to the quay in `sold`. `projFx(key)` sums project bonuses and, for keys without a building, Keeper's chart bonuses (`chartFx`); `period`, `atk`, `maxHp`, `gainXp`, `recover`, storm strength, oil use and loot read it.
- `qOf(h)` returns a hero's quirks, worn trinkets, skill tree steps (`treeFx`), skills (`heroSkills`, which adds those taught by a finished branch) and `statFx(h)` (stats as atk, hp, loot and strain) together, so every modifier (`qMod`, `partyMod`, `atk`, `maxHp`, damage taken via `guard`) counts both. `rollTrinket` runs at the end of `simRun` from the run's seed, so the find is fixed when the party sets out; `collect` puts it in `S.chest`.
- The planner (`planSheet`, `partyPanel`) reads supply text from `RES[k].use` and line text from `LINES` in data.js.
- `nextUp()` builds the Next up strip (`#next`): the three soonest of parties back, a log entry to claim, the storm, idle villagers or the next villager, and new recruits.

## Town

`produce(ms)` adds `ms × workers` to each building's progress, works out how many recipe cycles that buys, caps it by the inputs in stores, then pays inputs and adds outputs in one go. Bonus outputs (salvage, ore) are rolled per cycle. Villagers arrive every 3 minutes up to the cottage cap.

`recover(ms)` sorts heroes at home by strain, gives the beds out in that order (chapel first) and lowers strain and raises health.

## Expeditions

`simRun(tile, heroIds, supplies, order, seed, rec)` (skills: `SK` totals the party's trigger keys at the start; see the comment above `SKILLS` in data.js) plays the whole run with a seeded random generator and returns the room log with times, loot, used supplies, new quirks, and each hero's end strain, health and experience. `sendRun` stores that on the run; the Map shows the log entries whose time has passed; `collect` applies it when the player welcomes the party home. `odds()` runs `simRun` 60 times with fixed seeds for the planner, once per order. The first rolls of each run pick its tide (see `RUN_RISK`).

Hero ids are in marching order (rank 1 first). Inside `simRun`, `live()` is the standing party in order, `rankOf(x)` a hero's current rank, and `canUse(x, skill)` checks that the skill is in the hero's loadout and allowed from that rank. Foe blows pick a target by `RANK.hit` weights, then Cover, Challenge and Ward may redirect or stop them.

**Beats.** With `rec` true (only `sendRun` passes it; `odds()` does not, so the planner stays fast) `simRun` also returns `beats` and `rt` (room time). A beat is one moment of the scene: `{ r: room, k: kind, c: caption, dk: dark, oil, sp: [oil, rations, bandages, tonics left], l: loot so far (only on beats where it changed), f: [foe name, health %, guardian, blow size, health], h: [[health %, strain, down] per hero], a: actor, t: target, v: amount, s: skill name, b: [hero id, bark] }`. Recorded runs also get `watch`: `{ rooms: the room kinds, tide, sk: each hero's loadout, max: each hero's health, ou: oil per room }`, which the watch screen reads. Kinds: walk, foe, skill, strike, blow, down, win, lose, heal, find, spot, trap, camp, back, end. Barks use a second generator seeded from the run seed, so they never shift the main rolls. `collect` drops `beats` from older finished runs to keep saves small; the last collected keeps them for its replay.

**The stage.** `stageHtml(run, key)` builds the scene; `stageFrames(run)` gives its beats, or one caption frame per log line for older runs; `stageAt(run, t)` picks the beat for the live clock (each room's beats share its time, at most 0.9 s each); `stageDraw(el, run, i, walk)` updates figures, bars, caption, floats and barks in place; `stageTick(t)` runs every frame from `frame()` for stages on screen, and for the replay sheet it moves `U.replay` (`pos`, `speed`, `paused`). While a live watch screen is open and the page is visible (`watched(r)`), `frame()` calls `watchStep`: `stageAt` plays the current room's beats on a real-time clock (`U.wroom`, `WATCH.beat` each), and once they and a `WATCH.walk` pause have played, the run's `start` and `end` move back so the next room begins at once. The watch screen (`watchSheet`, sheet `k: 'watch'`, `live` for a run still out, otherwise a replay) wraps a stage in `watchHtml`; `stageDraw` calls `watchDraw` for a stage inside `.bw-watch`, which redraws the room track (`ROOM_KINDS` icons), foe panel, hero cards, supplies, loot and log for that beat. Figures come from `sil(cls)` and `foeSil(name, boss)`, which draw `SILHOUETTES[cls][SIL_PICK[cls]]` and `FOE_SIL` from data.js.

## The chart

`inReach(tile)` is the lamp's row reach or 2 tiles around a lit beacon. `openTile(tile)` adds the rule that it must touch a cleared tile or the lighthouse. Clearing a guardian tile for the first time lights its beacon in `collect`.

## Storm nights

`stormStart()` builds a wave simulation from the deepest danger cleared, the storm count and the beacons. `stormStep(dt)` spawns foes, moves them toward the wall, spends the tower's damage per second on the nearest, and lets foes at the wall wear it down. `stormEnd(held)` pays out, applies any breach and schedules the next storm. Online the storm runs in real time and its foes are drawn in the scene; offline `catchUp` runs it to the end in half-second steps.

## Offline catch-up

`catchUp` caps the time at 24 hours and steps a minute at a time: production, recovery, and the storm when its time comes (the catch-up clock `CUR` is used for scheduling). Runs need no stepping; they were rolled when sent. It then opens the welcome back sheet with resource changes and parties waiting.

## Rendering

- Screens are template strings rendered into `#main` (`pMap`, `pParty`, `pTown`, `pLamp`), sheets into `#sheet`. Text from data goes through `esc()`.
- The scene is one inline SVG built once (`sceneSvg`) with groups the engine updates: town houses and lit windows, beacons on the horizon, the beam's length, storm foes. Motion uses the shared `bw-` classes.
- Icons are inline stroke SVG from `RES[...].icon` and `TYPES[...].icon`; portraits are the top of each class's run-scene silhouette (`portrait(h)`, cropped by `SIL_FRAME`; the old `PORTRAITS` drawings are a fallback).
- Tap to explain: any element with `data-tip="kind:id[:heroId]"` (written with `tipAt(kind, id, extra)`) opens `#tip` through `openTip(key)`; `tipHtml(key)` writes it from data.js (`SKILLS`, `QUIRKS`, `TRINKETS`, `CLASSES`, `RES`, `ROOM_KINDS`, `ORDERS`, and `TIPS` for terms). Kinds: skill, quirk, trinket, cls, res, room, order, term. Any tap outside closes it.
- The run scene (`.bw-stage`) is an SVG per run card, updated in place by `stageDraw` so CSS transitions carry the motion; see Expeditions.

## Service worker and updates

`sw.js` caches the files in `FILES` under `CACHE`. The game's own files are network first (so updates arrive), fonts cache first. Bump `CACHE` on every release that changes `site/`.

## Adding content

- **A tile:** one entry in `TILES` with a free square next to another tile. The content check fails if it can't be reached.
- **A building:** an entry in `BUILDINGS`; with `make` it gets workers. `unlock` names a tile.
- **A hero class:** an entry in `CLASSES` and a portrait in `PORTRAITS` in `game.js`.
- **A quirk:** an entry in `QUIRKS` using the effect keys `atk`, `hp`, `strain`, `loot`, `oil`, `xp`, with `where` and `party` as needed.
- **A goal:** an entry in `GOALS` and a check in `GOAL_DONE` in `game.js` (the content check enforces it).
- Append; don't rename or remove ids a save can hold.

## Debugging

`window.__bw` holds test hooks:

| Hook | Does |
|---|---|
| `__bw.S()` | The live save state |
| `__bw.sim(tileId, heroIds, supplies?)` | Rolls one run and returns the outcome |
| `__bw.odds(tileId, heroIds, supplies?, order?)` | The planner's odds |
| `__bw.marks()`, `marksEarned()`, `chartOpen(node)`, `chartNodes`, `maxParties()` | The Keeper's chart, for the bot |
| `__bw.stars(tileId)`, `starsAll()`, `board()`, `claim(id)`, `bountyText(b)` | Tile mastery and the bounty board, for the bot |
| `__bw.deep(n)`, `tile(id)`, `deepOpen()`, `kitCost()` | The Deep fog, for the bot |
| `__bw.scene(tileId, heroIds, supplies?, order?, seed?)` | Rolls one run with beats, to inspect the scene's script |
| `__bw.skillDue(h)`, `classSkills(cls)`, `heroSkills(h)` | Skill learning, for the bot |
| `__bw.skip(ms)` | Moves the game clock forward, as if you were away |
| `__bw.send`, `__bw.collect`, `__bw.openTile`, `__bw.buildCost`, `__bw.recruitCost`, `__bw.render` | Engine functions for scripts |
