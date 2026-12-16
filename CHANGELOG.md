# Changelog

What changed in each release, newest first. Add a line under **Unreleased** in the same pull request as the change, then give it a date when it merges. Bump `CACHE` in `site/sw.js` whenever `site/` changes.

## Unreleased

- **The Deep fog.** Clearing the Heart of the Fog opens endless depths below it on the Map. Pick a depth with the stepper. Each one is a little deeper and harder, a guardian waits at every fifth, and runs stay about 3 to 5 hours however deep you go. First clears pay extra fog essence and a relic at each guardian, and the panel keeps your deepest depth as a record. The **deep kit** makes keepers 10% stronger in the deep per level, and it's where late coins, brass, glass and oil can go. Four new log entries come with it.
- **Tile mastery.** Every clear of a tile earns toward five stars (at 1, 3, 6, 10 and 15 clears). Each star gives that tile 8% more loot and 4% less strain, and five stars make runs there 20% quicker. Stars show as pips on the chart. Stars across the chart reach nine lasting milestones, from more experience to stronger heroes. A Tile mastery panel under the chart shows the next one. Old saves get their stars at once from past clears.
- **Bounty board.** Once 3 tiles are charted, the Map posts up to 3 bounties, such as "Clear cove tiles twice", "Bring home 40 stone" or "Clear a tile of danger 6 or more on Bold orders". They pay coins, fog essence, sometimes a relic or a trinket. A new one goes up every 3 hours and each stays 12; nothing is lost when one comes down. Reports say which bounties a run moved along.
- Three new keeper's log entries after the Heart of the Fog.
- The content check now also catches mistakes in the Keeper's chart (it stopped too early before).
- **Hero skill trees.** Each class has three branches of five steps on the hero sheet, such as Brawler, Hunter and Anchor for the Harpooner. Heroes earn a point every 2 levels. The last step of a branch teaches a skill. Resetting costs coins. They replace perk choices, and your heroes have points to spend right away.
- **Orders make sense now.** Cautious is the safest choice (less damage and strain, less loot), Steady is the middle and Bold is the riskiest (more loot and experience, more damage and strain, and half the haul is lost if it fails). All three turn back by the same rule, so Cautious always shows the best odds.
- **Quicker Town.** A sticky jump bar (Stores, Projects, Buildings) sits at the top of Town, and each section folds down to a one-line summary when you tap its heading, such as "7 built · 2 ready to raise". Folds are remembered.
- **The Keeper's chart.** A lasting tree on the Map with four branches (Expeditions, Town, Storms, Fortune) of six marks each. It's paid for in marks earned only from progress: tiles charted, beacons, log entries and storms held. Old saves count theirs at once. It includes a second and third boat for more parties at once, faster town work, stronger walls, more loot and more.
- **What is strain?** Tap it on the hero sheet or in the planner for a plain explanation of what raises strain, what it does and what lowers it.
- **Hero stats.** Every hero has Brawn, Wits and Nerve, rolled when hired and leaning toward their class. Brawn means attack and health, Wits means loot, oil and spotting traps, and Nerve means strain taken. The main stat grows every 5 levels. Stats show on the roster, recruit cards and the hero sheet. Your current heroes got theirs on load.
- **Hero skills.** 24 skills, 4 per class. Each hero has one and picks a second at level 10 ("Skill ready"). They fire on runs: pins, opening throws, flares, mending, volleys at guardians, powder kegs, holding the line and more. The planner lists the party's skills.
- Foes are a little tougher to match the stronger heroes.
- **Expeditions carry real risk.** Every run now rolls a tide, so foes are sometimes stronger and sometimes weaker, and odds fall off gradually with danger instead of jumping from sure to hopeless. Early foes hit harder and deep foes grow more gently. Strain builds with every room, so oil, rations, party size and sending rested heroes all change the odds. Guardians are a little softer. Bad quirks come only at strain 80.
- **Run orders.** Pick Cautious, Steady or Bold in the planner, which shows the odds for each. Cautious turns back early and keeps strain low. Bold presses on for more loot and experience, but takes more strain and leaves half its haul if the party breaks. This replaces the old turn-back setting.
- The planner never shows more than 99%.
- **Projects take time to build.** Paying for a stage starts the town's works crew on it: 20 minutes for a first stage, up to about 3 hours for a fifth, 30 minutes for each Keepers' fund stage. One stage builds at a time, with a progress bar on the card and a countdown in the Next up strip. Finished projects show as lasting-bonus chips at the end of the strip; tap one for the full list.
- **Fixes.** Tapping a button in the expedition planner (or any sheet) no longer jumps back to the top. The map no longer redraws every second while a party is out, so the walking party and fog strip animate smoothly; it redraws only when a run reaches a new room or comes home.
- **Economy pass.** Stores now have caps, and a new Warehouse raises them. When a store is full, or over what you chose to keep (tap a store), the quay trader buys the extra at 35% on his own, so nothing is wasted and coins flow in steadily. New town projects (8, five stages each, from the Old Signal Hut onward) give lasting bonuses, and the Keepers' fund is a 60-stage coin sink that makes every hero a little stronger. Town work is 20% slower, deeper tiles burn more oil per room, and the Brass burner is cheaper. Existing big piles sell to the quay the first time the game runs.
- **Perk choices.** At levels 5, 10 and 20 every hero picks one of two class perks on their sheet (36 in all). Switching later costs coins. Heroes with a pick waiting show "Perk ready" and the Party tab gets a dot.
- **Where coins come from.** Tap the coin counter at the top for a coins sheet: every source (selling stores, expeditions, the keeper's log, storms, spare trinkets) and quick-sell buttons for your fullest stores.
- **Trinkets.** 18 trinkets to find and equip, 2 slots per hero. Cleared runs sometimes bring one home, and each guardian gives up its own storied trinket. Most rare ones carry a catch. Equip and swap on the hero sheet; the Party screen has a trinket chest where spares sell. The planner shows who wears what. Party tab gets a dot when a trinket is waiting for an empty slot.
- **Clearer expeditions.** The planner says what each supply does, with a suggested amount for this tile, and that unused supplies come home. Hero picks show class, level, front or back line and strain. A party panel lists the perks and party quirks you're bringing, warns about gaps (no front line, no lamplighter, no chaplain) and names the shared gear. The hero sheet explains the hero's line. Supply and line text live in data.js (`RES[].use`, `LINES`).
- The expedition log's first line is labelled "Start" so it no longer overlaps.
- **Every clock shows.** Working buildings have a live cycle bar ("Next in 7s", rate a minute), or a flowing bar when working flat out, or a red bar naming what they're waiting for. Finished batches float up off the building. The cottages show the next villager.
- **Rates in Stores.** Each store shows its change a minute from town work, red when falling, with "out in" when it will run dry within the hour.
- **Next up strip** under the scene: the next three things to happen with countdowns (party back, storm, villager, recruits). Tap one to jump to its screen.
- **Saving up.** Costs you can't pay yet show how far along you are and "Ready in about 4m", or what to do when town work won't cover it.
- **Tab dots** for Party (a recruit you can hire), Town (idle villagers or a new building you can afford) and Lamp (a lamp you can fit, or a storm under way).
- **Welcome back ledger** with rows that appear one by one and a brass flash on collect.
- **Deploys.** The operations guide explains what to check when a merge to `main` doesn't reach Cloudflare at all.
- **Fog Charts.** The game is rebuilt as a gothic idle expedition game: a 39-tile fogged coast chart, parties of up to 4 keepers with supplies and a live room log, strain and quirks, 6 hero classes, 13 town buildings worked by villagers, 3 beacons, storm nights at the sea wall, and a 16-goal keeper's log. New save key `brasswick-save-v2` (a fresh start; the old save is left untouched). Offline progress up to 24 hours.
- The Brass and soot look across the game: new top bar, animated SVG scene, chart, sheets and screens. Fonts Cinzel and Alegreya Sans replace Pixelify Sans. `css/style.css` is retired for `css/game.css`.
- `scripts/check-content.mjs` checks the new tables (reachable tiles, goal checks); `scripts/playtest.cjs` is a balance bot. Service worker cache `brasswick-v4`.
- Design system "Brass and soot" for the new look: rules in `docs/DESIGN_SYSTEM.md`, tokens in `site/css/tokens.css`, shared components in `site/css/components.css`, and a live style guide at `/styleguide.html`. Service worker cache `brasswick-v3`.
- `scripts/check-design.mjs` (in `npm run build` and CI) fails on raw colours, fonts or durations, unknown tokens, unprefixed components, missing reduced motion, and text under 4.5:1 contrast.
- Docs: a full README, game design, architecture and operations guides, contributing rules and agent notes.
- `npm run build` and a new GitHub Actions check now validate the game content (`scripts/check-content.mjs`).
- Browser security headers and a Content-Security-Policy on Cloudflare (`site/_headers`).

## 2026-12-14

- Deployed on Cloudflare Workers static assets, like the portfolio site and AEC Showbook (`wrangler.jsonc`). Live at https://lighthouse-idle.andrewmichael1851.workers.dev. Service worker cache `brasswick-v2`.
- Added a page description for search and link previews.

## 2026-12-13

- First release of Brasswick Light: eight linked skills with mastery and tool upgrades, a bank, the lighthouse tower with eight floors and four module types, five coastal defense zones, offline progress for up to 12 hours, an animated pixel scene, save codes, and an installable offline PWA.
