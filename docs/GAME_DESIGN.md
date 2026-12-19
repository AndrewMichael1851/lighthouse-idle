# Brasswick Light game design

What the game is, why it works the way it does, and the numbers behind it. Read this before changing gameplay. How things look and read is in [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md); how it's built is in [ARCHITECTURE.md](ARCHITECTURE.md).

## The pitch

The fog came in off the sea and never left. Brasswick Light is the last lamp burning on the coast. You run the small town around it, send parties of keepers into the fog to chart the drowned coast tile by tile, and light beacons that push the fog back for good. Every few days a storm night rolls in and the town has to hold its sea wall.

It is a gothic party-expedition game made gentle and idle: nobody dies, nothing is lost for good, and everything runs while you are away.

## Design pillars

1. **No resets.** Everything you earn is permanent: tiles, beacons, buildings, hero levels.
2. **Gentle gothic.** Dread in the tone (fog, strain, drowned chapels), kindness in the rules. A bad run turns back with part of its loot. Strain heals with time.
3. **Choices with trade-offs.** Who goes, what they carry, which way to push, who stays home for the storm.
4. **Progress you can see.** The chart fills in, the beam reaches further, the town grows lights.
5. **Phone first, idle first.** Short check-ins and long absences both pay. Flat 2D, the Brass and soot look.

## Core loop

1. Collect parties that came home: loot, a story of the run, strain, levels and quirks.
2. Rest the strained heroes; spend materials on buildings, gear and the lamp.
3. Put villagers to work in the town so supplies keep coming.
4. Pick a tile on the chart, pick up to 4 heroes and their supplies, and send them. The game shows the odds first.
5. Close the game. Runs, the town, recovery and storms all keep going for up to 24 hours.

Goals sit at three distances: the next run (minutes), the next tile or building (a session), and the next beacon or lamp (days). The keeper's log on the Map screen always shows one goal with a reward, and teaches the game in order.

## The town

Villagers arrive one every 3 minutes until the cottages are full (3 plus 2 per cottage level). Each one can work a building; each production building has 1 or 2 worker slots per level. A worker runs the building's recipe once every `t` seconds, 8% faster per building level.

| Building | Makes | Opens with |
|---|---|---|
| Cottages | Room for villagers | Start |
| Warehouse | Bigger stores: every level holds 45% more of each | Start |
| Harbour | Fish | Start |
| Shore yard | Driftwood, sometimes salvage | Start |
| Oil press | Lamp oil from fish | Start |
| Galley kitchen | Rations from fish and wood | Start |
| Tavern | Beds, roster room, recruits | Start |
| Cliff quarry | Stone and copper ore | Quarry Ledge |
| Foundry | Brass from ore | Quarry Ledge |
| Glassworks | Glass from stone and wood | Wreck of the Marigold |
| Infirmary | Bandages, beds | The Sunken Pier |
| Chapel | Better beds, lifts bad quirks for a relic | The Drowned Chapel |
| Apothecary | Calming tonics from marsh herbs | Heron Mire |
| Workshop | Hero weapons and armour, cannons and sea wall | Old Signal Hut |

## Stores, the quay and coins

Production is meant to outrun what parties use, and the extra turns into coins instead of piling up:

- **Caps.** Each store holds a set amount (300 fish, 120 lamp oil, 80 brass and so on at warehouse level 1, times 1.45 a warehouse level). Coins, fog essence and relics have no cap.
- **The quay.** Anything over the cap, or over what the player chose to keep (all, 75%, 50%, 25% or none, set by tapping a store), sells to the quay trader on its own at 35% of its price. Selling by hand pays full price. Nothing is ever wasted.
- **Coins come from** the quay, selling by hand, expedition finds and first-clear bonuses, keeper's log rewards, storm nights and spare trinkets. The coin counter in the top bar opens a sheet that says so.
- **Coins go to** buildings, the warehouse, gear, the lamp, defenses, recruits, skill tree resets and town projects.

## Town projects

Big, slow builds with lasting bonuses, five stages each, every stage 2.6 times the cost of the last: Harbour crane (harbour and shore yard faster), Smokehouse (kitchen and press faster), Trade hall (better quay price), Reading room (experience), Bathhouse (recovery), Fog bell (storms weaker), Lens grinder (less oil on runs) and Chart room (more loot). The Keepers' fund is the late coin sink: 60 stages of coins only, each making every hero 1.5% stronger, each 1.45 times the last.

Stages take time. Paying for a stage hands it to the town's one works crew, which builds it over a while: 20 minutes for a first stage, 1.75 times longer for each stage after (about 3 hours for a fifth). Keepers' fund stages take 30 minutes each. Only one stage is built at a time, so choosing which project to start is a real choice, and a finished stage lands as a small event. The build shows on the project card and in the Next up strip. Every finished project shows as a lasting-bonus chip at the end of the strip; tapping one lists every bonus. Numbers live in `PROJECT_BUILD` and a project's own `build`.

Deeper tiles are darker: oil burned per room grows 12% per danger level past 1, so supplies matter more the further out a party goes.

## The Keeper's chart

A lasting tree, phase 2 of the progression plan. It's paid for in marks, which come only from progress: 1 per tile charted, 2 more per beacon, 1 per keeper's log entry and 1 per storm held. Marks are counted from the save, so old saves have theirs at once. There are four branches of six, each bought in order (`CHART` in data.js):
- **Expeditions:** less oil, less strain, a second and third boat (more parties at once), experience, hero power.
- **Town:** faster work, bigger stores, a better quay price, room for villagers, faster project builds.
- **Storms:** stronger walls and lamp, heroes hit harder on the walls, weaker storms.
- **Fortune:** loot, trinket finds, cheaper recruits, more roster room, more fog essence.

The chart costs 49 marks in all. A two-week game earns about 70, so later branches can be added. The Map shows the chart under the log, and the Map tab gets a dot when you can afford a new mark.

## Tile mastery

Repeat runs count for something. Every clear of a tile moves it toward five mastery stars: star I at the first clear, then II at 3 clears, III at 6, IV at 10 and V at 15 (`MASTERY` in data.js). Stars are counted from the clear counts already in the save, so old saves have theirs at once.

- **On the tile:** each star gives 8% more loot and 4% less strain there. At five stars, runs there take 20% less time. Stars show as five pips on the chart, and the tile sheet shows the next star as a bar.
- **Across the chart:** total stars (195 in all) reach nine milestones with lasting bonuses, from 5% more experience at 10 stars to every hero 10% stronger at 195. They use the Keeper's chart effects and add to them. A Tile mastery panel under the chart shows the bar to the next milestone; tapping it lists every milestone and the tiles closest to a new star. Reached milestones also show in the Lasting bonuses sheet.
- A run that earns a new star says so in its report.

## The bounty board

Short goals for the long middle of the game. The board opens once 3 tiles are charted, with 2 bounties, and posts one more every 3 hours while it holds fewer than 3. Each bounty stays up for 12 hours; one that runs out just comes down, and nothing is lost. A finished one stays until claimed. Numbers live in `BOUNTY` and `BOUNTIES`.

- **Kinds:** clear tiles of a type (cove tiles twice), clear one tile again (which also earns its stars), bring home an amount of something, clear a tile at your deepest danger, clear one a step shallower on Bold orders, or clear one two steps shallower with nobody above 50 strain. Every bounty is built from tiles already charted and in reach, so it can always be done.
- **Rewards** grow with the danger it asks for: coins (40 × danger^1.6, times the kind's pay), fog essence from danger 4, sometimes a relic from danger 6, and one in five carries a trinket.
- The run report says which bounties a run moved along, the Next up strip shows a bounty to claim or the next one going up, and the Map tab gets a dot when one is ready.
- Three log entries follow the Heart of the Fog: three stars on a tile, 5 bounties claimed, and 50 stars.

## The Deep fog

The chart ends at the Heart of the Fog, but the game doesn't. Clearing the Heart opens the Deep fog on the Map: endless depths below it, with no last one (`DEEP` in data.js).

- **Depths:** depth n is danger 13 + n/2, with 6 rooms plus one every 5 depths (at most 10). Each room takes 30 minutes however deep, so a descent is about 3 to 5 hours. Every fifth depth has a guardian (the Lantern Eater, Old Mother Brine and others, in turn). The tile type cycles, which sets the loot.
- **Picking a depth:** a stepper on the Deep fog panel picks any depth from 1 to one past the deepest reached. Going back to a shallower depth is the way to farm essence.
- **First clears** of a depth pay the usual first-clear bonus plus 4 essence × depth, and a relic at each guardian. The panel shows the deepest depth reached as a record.
- **The deep kit** is the late sink for coins and stores. Each level makes keepers 10% stronger in the deep only (as softer foes in the run). Coins cost 1.3 times more each level, from 20,000. Brass, glass and oil cost only 1.15 times more, so they stay under the store caps for longer.
- Depths are not chart tiles: they don't count toward charted tiles, marks, mastery stars, beacons or storm strength. Bounties for a danger or a tile type do count them.
- Four log entries follow: clear depth 1, buy a deep kit, bring down the guardian of depth 5, and reach depth 10.

## Heroes

Six classes. Melee classes fight from the front two ranks; ranged classes fight from anywhere. The party walks in a marching order, rank 1 to 4, and foes aim most blows at the front.

| Class | Reach | Perk | Opens with |
|---|---|---|---|
| Harpooner | Melee | Takes the first hit | Start |
| Lamplighter | Ranged | Party burns 30% less oil | Start |
| Chaplain | Ranged | Party strain gains 20% lower | Start |
| Tinker-gunner | Ranged | Highest attack | Start |
| Diver | Melee | 25% more loot in coves and wrecks | Black Water Narrows |
| Warden | Melee | Others take 15% less damage | The Tidal Crypt |

- **Levels** go to 40. Attack and health grow 9% a level, compounding. Experience comes per room survived and grows with danger; each level needs 30% more.
- **Gear** is shared by every hero: weapon and armour tiers made at the Workshop (8 tiers each, each workshop level allows one more).
- **Skill trees** (phase 3; they replaced perk choices): each class has three branches of five steps, such as Harpooner's Brawler, Hunter and Anchor. A hero earns a point every 2 levels. Steps cost 1, 2, 2, 3 and 3 points and are bought in order. The first four add small boosts, and the fifth teaches the branch's skill, or gives a bigger boost if the hero already knows it. A full branch costs 11, so a level 40 hero can finish one branch and most of a second. A reset at home costs 40 coins times the hero's level. Data lives in `TREE` and `TREES`. Old perk picks are no longer read, and every hero gets points from their level.
- **Trinkets** give each hero a build of their own. Every hero has 2 slots. Trinkets come home from cleared runs (12% plus 2% per danger level, at most 35%), and each guardian always gives up its own storied trinket the first time it falls (25% on later clears). Common ones are small, rare ones (danger 3 and up) are bigger and most carry a catch (Brass knuckles: +25% attack, −8% health). They use the same effects as quirks, plus damage taken. Swap them freely at home; spares sell to the trader. Nothing is ever lost: letting a hero go returns their trinkets to the chest.
- **Stats** make two heroes of one class differ. Each hero rolls Brawn, Wits and Nerve from 2 to 8 when hired, plus a class lean (Harpooner +2 Brawn, Lamplighter +2 Wits, Chaplain +2 Nerve, the others +1 to two). 5 is average. Every point away from 5 is worth: Brawn ±4% attack and health; Wits ±3% loot, ±1% party oil and a better eye for traps (the party's best Wits counts); Nerve ∓4% strain taken. The main lean stat rises by 1 every 5 levels, up to 12. The first four keepers start with set stats. Numbers live in `STATS`, `STAT_RULES` and `STAT_LEAN`.
- **Skills:** each class has 6 (`SKILLS` in data.js). A hero rolls one when hired and learns another at levels 5, 10, 15 and 20 (`SKILL_LEARN`; "Skill ready" on the roster). Only 3 go on a run (`LOADOUT`), chosen in the planner or on the hero sheet and remembered on the hero. Some work only from certain ranks: Pin and Opening throw from rank 1 or 2, Cover from rank 1, Challenge from 1 or 2, Long shot from 3 or 4. The planner marks a skill red when its hero stands in the wrong rank.
- **Marching order:** set in the planner with the arrows, or "Melee to the front". Foes aim 40% of blows at rank 1, 30% at rank 2, 18% at rank 3 and 12% at rank 4 (`RANK.hit`); when someone is knocked down the others shuffle forward. A melee hero in rank 3 or 4 hits for half. A warden cuts damage to the heroes beside them by 15%. Cover and Challenge draw blows to their hero; Ward turns aside the first blow on the back line.
- **Roster** holds 4 plus 2 per tavern level. The tavern offers 2 or more recruits every 3 hours.
- **Quirks** (up to 4 each) come from runs: a hero who ends a run badly strained may pick up a bad one, a hero on a clean clear may pick up a good one. Many apply only to some tile types (Fears deep water, At home in caves), which makes party choice matter.

## Strain

A 0 to 100 meter per hero. Every room walked, fights, traps and darkness raise it; finds and camps lower it. Since the risk pass a hero who sets out already uneasy is a real risk: a party starting at 50 strain clears far less often.

- Steady under 50, Uneasy 50 to 74, Shaken at 75 and up. Shaken heroes don't go out and can't stand the walls.
- At 100 during a run, a hero stops fighting. When the party turns back depends on its orders (below).
- A "What is strain?" sheet (on the hero sheet and in the planner) explains all of this using the live numbers.
- At home strain falls 10 an hour. In a bed: tavern and infirmary 3 times as fast, chapel 5 times. The most strained heroes get the beds first.

## Expeditions

A run is rolled in full when the party sets out (seeded), so it plays the same whether you watch or not.

- **The run scene:** each run card on the Map shows the party walking a shadow-play corridor in marching order, and plays each room's beats as the run reaches it: foes appearing, each blow, skills firing, knock-downs, finds, camps, the lamp running dry. Heroes say short lines (barks) when hit, when a fight starts, in the dark or on the way home; those come from their own random roll, so they never change the result. Health and strain bars under the scene move with it. "Watch" on a run card opens the watch screen, and while it is open (and the app is on screen) that run skips its walking: each room plays its fight, then the party walks on to the next room after 2 seconds (`WATCH`), so a watched run is over in a minute or two however deep it goes. Closed or idle, runs keep their normal time. This makes watching much faster than idling (Andrew's choice, Dec 19); the bot never watches, so the Pacing table is the idle pace. The screen shows the scene with a room track (the kind of each room reached; the rest stay in the fog), the tide and orders, the foe's health and blow size, a card per hero in rank order with health, strain against the turn-back line and their 3 skills lit as they fire, supplies left (oil as rooms of light), loot so far and the log. After a run, "Watch the run" in the report opens the same screen as a replay at 1, 2 or 4 times speed, or skips to the end. Runs rolled before the scene existed play back as plain captions.

- **Rooms:** the first is usually a fight; the last is a fight, or the guardian on a beacon tile. In between: fights (48%), traps (15%), finds (20%) and camps (17%).
- **Fights:** the party's attack against the foe's health, round by round. Foe health is 25 × 1.44^(danger − 1); damage 8 × 1.325^(danger − 1) (`RUN_RISK` in data.js). Guardians have 2.6 times the health and 14 rounds instead of 10. Longer fights mean more strain.
- **The tide:** each run rolls how strong its foes are, around 1 (spread 0.25 in log terms, a quiet tide to a hungry one). That turns each danger step into a slope instead of a wall: a party at the right level clears about 75 to 90%, one level of danger higher about 40 to 60%, two higher rarely. The log says when the tide was quiet or hungry.
- **Orders:** picked in the planner for each run, remembered for the next. They trade safety against reward, so Cautious always has the best odds and Bold the worst. Cautious: 25% less damage, 20% less strain, 30% less loot, 10% less experience. Steady: the baseline. Bold: 35% more loot and 25% more experience, but 30% more damage, 20% more strain, and a failed Bold run leaves half its haul behind. All three turn back when half the party is down or anyone reaches 85 strain. The planner shows the odds for all three.
- **Light:** each room burns 1 oil (0.7 with a lamplighter). Out of oil the party fights in the dark: 20% less attack, 60% more strain.
- **Supplies:** rations at a camp take 15 strain off everyone; bandages patch anyone under 40% health after a fight; tonics take 30 strain off anyone at 70 or more. Unused supplies come home.
- **Time:** each room takes 60 × 1.38^(danger − 1) seconds: about 3 minutes for a first tile, 45 minutes for danger 7, and several hours for the deepest tiles.
- **Odds:** the planner runs the same roll 60 times per order and shows the share that cleared and the expected strain. It never shows more than 99%, since the tide can always turn.
- **Loot:** each tile type has its own loot table; amounts grow 35% per danger level. Danger 5 and up can drop fog essence. A first clear pays a bonus.

## The chart

A 5 by 8 grid with the lighthouse at the bottom middle. 39 tiles from danger 1 to 13.

- A tile is in view if its row is within the lamp's reach, or it is within 2 tiles of a lit beacon. Deeper rows show as fog.
- A tile can be explored if it is in view and next to a cleared tile or the lighthouse.
- Three guardian tiles (The Drowned Chapel, The Tidal Crypt, The Great Rib) light a beacon when first cleared. Each beacon opens the tiles around it, lets one more party go out at once, and weakens storms by 8%. The Heart of the Fog is the last tile.
- **The lamp** has 7 levels (reach 1 to 7), paid in coins, wood, oil, brass, glass, essence and relics.

## Storm nights

Storms start once The Drowned Chapel is cleared: the first 4 hours later, then every 36 hours, with a 6 hour warning on the Map.

- Waves of foes walk at the sea wall: 6 waves for the first storm, one more each storm after (to 20). Foes get tougher with the deepest danger cleared and with each storm, and weaker with each beacon.
- The tower fires on its own: harbour cannons, the lamp, and every hero at home who isn't shaken (they gain a little strain for it). The sea wall soaks what gets through.
- Held: fog essence, salvage and coins. Broken: the same loot for the waves held, 10% of fish, wood and stone, and one working building at half speed for 2 hours. Nothing worse.
- Offline, the storm plays out when you return, in one go.

## Pacing

Measured with `scripts/playtest.cjs`, a bot that checks in every 1 or 2 game hours, keeps parties busy, and builds and upgrades greedily:

| Checking in every 2 hours | Reached |
|---|---|
| First beacon | about 12 to 28 hours |
| 20 tiles | about 2 days |
| Second beacon | about 2 days |
| 30 tiles | about 3 days |
| Third beacon | about 4 to 4.5 days |
| Every tile | about 2 weeks |
| 10 mastery stars | about 1 day |
| 50 mastery stars | about 7 days |
| Bounties claimed | about 2 a day (33 in two weeks) |
| Deep fog, depth 1 | a few hours after the Heart (about day 13) |
| Deep fog, depth 9 | about day 20 (guardians at 5 and 10 slow it; deep kit 16) |

A real player checking in a few times a day will be slower. Since the economy pass (Dec 14) the bot also buys the lamp first, buys projects, spends skill tree points and wears trinkets. Stores sit at their caps late and flow to the quay; the Keepers' fund soaks up late coins (stage 15 by day 14). With build times (Dec 14) the bot finishes about 40 project stages in two weeks, the same pace as before, since one crew working around the clock keeps up with what coins allow. Essence is still the late bottleneck, though bounties ease it: with the board (Dec 15) the bot reaches the clockwork rotator (lamp 5) at about 5.5 days instead of 10, and lamp 6 by day 12. The bot prefers cleared tiles that move a bounty along and claims bounties at each check-in. With ranks and loadouts (Dec 19) the bot sorts melee to the front and learns the first new skill each time; three runs landed within noise of the build before (beacons at 14 to 18, 48 to 64 and 92 to 104 hours; one run cleared the Heart on day 10).

## Offline progress

Up to 24 hours count. The town, recovery and storms are stepped a minute at a time; runs are already rolled. The welcome back sheet is a ledger, revealed row by row: parties home, storms, then every store that changed. One tap collects every party.

## Roadmap

Ideas that fit the pillars, roughly in order. None are promised.

- More sinks for late coins and supplies (lamp polish, town decorations with small bonuses, longer expeditions that use more supplies).
- Hero bonds: pairs who go out together often gain small bonuses.
- Night watch roster: choose who stands the walls.
- More tiles past the Heart of the Fog, and rare events on cleared tiles.
- Sound, off by default.

## Decision log

| Date | Decision |
|---|---|
| 2026-12-19 | Runs become watchable scenes (Andrew: the party never visibly fights; make it closer to an automated party-dungeon game, with the Heart of the Fog as the goal). He picked the scene plus 3-skill loadouts and a marching order in one release, and the shadow-play look (black silhouettes with a lamplit rim, only lamps and eyes glow) with exaggerated per-class outlines. The scene is a playback of the seeded run, so watching never changes outcomes. |
| 2026-12-16 | The Deep fog: endless depths past the Heart of the Fog with a depth record and a deep kit to soak up late coins and stores. A whole danger level per depth walled the bot at the first guardian, so depths are half a danger step each. |
| 2026-12-15 | Tile mastery and a bounty board (Andrew picked these and Deep fog from a fun review; he turned down reworked storm nights). Measured: the keeper's log ran out around hour 100 and the bot cleared only 4 new tiles from day 4.5 to 13, with nothing else to aim at. |
| 2026-12-15 | Per-hero skill trees replace perks (phase 3, the last of the progression plan). Step costs were raised from 1-1-2-2-3 to 1-2-2-3-3 after the bot ran about 15% fast. |
| 2026-12-15 | Orders reworked after Andrew found them backward (Cautious showed the lowest odds because it turned back early). Now they share one turn-back rule and trade damage and strain against loot, so Cautious is safest and poorest and Bold riskiest and richest. Typical spread at a party's level: Cautious about +10, Bold about −15 points against Steady. |
| 2026-12-15 | The Keeper's chart (phase 2): a 24-node lasting tree paid for in marks from progress, never coins. Plus a strain explainer, after Andrew asked what strain does. |
| 2026-12-15 | Hero stats and skills (phase 1 of 3; Andrew picked all four: stats and skills, then a global Keeper's chart, then per-hero skill trees replacing perks). Foes got a little tougher to match. |
| 2026-12-14 | Risk pass (Andrew: "every expedition succeeds", picked curve plus run orders): a per-run tide, stronger early foes with gentler growth, strain per room and 1.5 times strain, softer guardians, bad quirks at strain 80, and Cautious/Steady/Bold orders replacing the turn-back setting. Measured: every reachable tile was 100% before, the next danger 0%. |
| 2026-12-14 | Project stages take build time with one works crew, and finished projects show as lasting-bonus chips in the Next up strip (Andrew asked for weight and visible buffs). |
| 2026-12-14 | Economy pass (Andrew picked all four): store caps with a warehouse, the quay buys overflow at 35%, keep settings, town projects with a coin-only Keepers' fund, town work 20% slower, deeper tiles burn more oil. |
| 2026-12-14 | Class perk choices at levels 5, 10, 20 (two per tier, switchable for coins). |
| 2026-12-14 | Per-hero loot: trinkets, 2 slots per hero, most with a catch, storied ones from guardians. Class perk choices at levels 5, 10 and 20 come next. (Andrew picked "both, trinkets first".) |
| 2026-12-13 | Setting: clockwork lighthouse town on a stormy coast (steampunk meets cozy seaside). |
| 2026-12-13 | Skills first (about 8 interlinked, room to add more), with a separate tower defense mode for loot. |
| 2026-12-13 | No prestige resets; steady Melvor-style progression. |
| 2026-12-13 | Defense power comes from building and upgrading the lighthouse with crafted modules; no character gear. |
| 2026-12-13 | Melvor-like menus plus a small animated flat pixel scene; no 3D. |
| 2026-12-13 | Installable offline PWA, playable on iPhone. |
| 2026-12-14 | Hosted on Cloudflare Workers like Andrew's other projects; GitHub Pages kept as a fallback. |
| 2026-12-14 | Pivot to Fog Charts + storm nights: timed party expeditions into a fogged coast map with gentle strain and quirks, beacons that reclaim land for good, skills become town jobs, the tower defense becomes periodic storm nights. The new version starts with a fresh save. Pitch: [Brasswick pivot doc](https://claude.ai/artifact/9r7kDFwmeTqGA9VPmDbmz4). |
| 2026-12-14 | Look: Brass and soot, darker and livelier (near-black, brass trim, one light, ambient motion). Rules in [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md). |
| 2026-12-14 | First Fog Charts build: 39-tile chart, 13 buildings, 6 hero classes, 15 quirks, 3 beacons, storm nights, keeper's log. Balanced with a bot that plays two game weeks (see Pacing). |
