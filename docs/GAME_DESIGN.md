# Brasswick Light game design

What the game is, why it's shaped the way it is, and how each system plays. Keep this file up to date when a system or a number changes; the tables in `site/js/data.js` are the source of truth for content, and this doc explains the intent behind them.

Owner: Andrew. Last checked: 2026-12-14.

## The pitch

You are the keeper of an old clockwork lighthouse above the harbour town of Brasswick, on a coast where the storms keep getting worse. Gather from the shore, the sea and the cliffs, turn what you find into metal, glass, oil and clockwork, and build the lighthouse up floor by floor into a fortress that holds the light against whatever the storm sends.

## Design pillars

These came from Andrew's picks when the game was planned (2026-12-13). New features should fit all of them.

| Pillar | What it means in practice |
|---|---|
| **Long-term progression, no resets** | No prestige. Levels, items, floors and tools are permanent. Progress comes from steady growth over weeks, like Melvor Idle, not from wiping and restarting faster. |
| **Many paths forward** | Something useful to do at every point: level a gathering skill, push a crafting chain, upgrade a tool, build a floor, or defend a zone. Skills feed each other so no skill is a dead end. |
| **Skills first, defense second** | Skilling is the core loop. Tower defense is a separate mode that pays out loot you can't get any other way, and it's where crafted gear gets used. |
| **The tower is the character** | There's no keeper gear or inventory of armour. All combat power is the lighthouse: floors open slots, crafted modules fill them. |
| **Idle, phone-first** | One action at a time that keeps running while the phone is locked (up to 12 hours). Short check-ins are rewarded; nothing punishes being away. Built for an iPhone home screen first. |
| **Flat and readable** | Melvor-like menus for the numbers, plus a small animated flat pixel scene for atmosphere. No 3D. |
| **Original** | Setting, names, art and numbers are our own. Inspirations (Melvor Idle, Unnamed Space Idle, idle tower defense games, Revolution Idle) inform the feel, not the content. |

## Core loop

1. Pick one action: a skill action (gather or craft) or defending a zone.
2. It repeats on its own, in the foreground and while you're away.
3. Spend what it produces on the next step: inputs for higher crafts, tool upgrades, tower modules, floors.
4. New levels unlock new actions; new floors unlock new module slots; holding wave 10 in a zone opens the next zone.

## Skills

Eight skills, levels 1 to 99. Each action has a level requirement, a time and an xp reward.

| Skill | Kind | Makes | Feeds |
|---|---|---|---|
| Beachcombing | Gathering | Sand, driftwood, kelp, sea glass, brass scrap, ambergris, storm pearls, ironwood, abyssal amber | Glassblowing, Oilworks, Tinkering, Engineering, floors |
| Fishing | Gathering | Sprat up to leviathan eel | Oilworks |
| Mining | Gathering | Stone, copper, tin, coal, iron, quartz, silver, cobalt, storm crystal | Smelting, Glassblowing, floors |
| Smelting | Crafting | Ingots from copper to stormsteel, and cannonballs | Tinkering, Glassblowing, Engineering, tools, floors |
| Tinkering | Crafting | Wire, gears, springs, fittings, clockwork cores, storm engines | Engineering, Glassblowing, tools |
| Glassblowing | Crafting | Panes, lenses, chimneys, prisms, mirrors, Fresnel and storm lenses | Engineering (lamps) |
| Oilworks | Crafting | Lamp oil, tar, lubricant, glow essence, abyss fuel | Lamps in defense, Tinkering, Engineering |
| Engineering | Crafting | Every tower module | The tower |

The web is deliberate: a storm beacon needs Glassblowing (storm lens), Tinkering (storm engine) and Oilworks (abyss fuel), which in turn reach back through Smelting, Mining, Fishing and Beachcombing. A run of defense needs cannonballs (Smelting) and lamp oil (Oilworks), so defense keeps the skills busy too.

### Levels and xp

xp to go from level L to L+1 is `floor(50 × 1.1^L + 30 × L)`. Level 99 is the cap. The curve is gentle early and grows about 10% a level, so the top tiers are a long-term goal.

### Mastery

Each action has its own mastery, from the number of times it has been done: `mastery = min(99, floor(sqrt(count × 0.5)))`. Each mastery level gives 0.2% faster action time and 0.3% chance of double output (at mastery 99: about 20% faster and 30% doubles). This rewards sticking with one thing without forcing it.

### Workshop tools

Every skill has its own tool (rake, rod, pick, furnace, bench, pipe, press, crane) with five upgrade tiers, copper to cobalt. Each tier needs a skill level, coins and metal, and cuts that skill's action time by 6% (30% at cobalt). Tools are a coin sink and a reason to smelt every metal tier.

## The lighthouse tower

The tower starts with a foundation and lamp room: 100 HP, one lamp slot and one cannon slot holding a rusty swivel gun.

Eight floors in all. Each floor after the first costs coins and materials, adds 60 HP and opens one slot. Higher floors need storm loot (storm shards, kraken ink, storm cores) that only defense drops, which is what links the two modes.

| Module type | Slot | What it does |
|---|---|---|
| Lamp | 1 (lamp room) | Burns lamp oil while lit. Deals beam damage to foes in range, and its **reveal** level lets cannons see foes hidden in fog. No oil, no light. |
| Cannon | Up to 4 | Fires at the nearest visible foe in range, using one cannonball a shot. Some have splash. |
| Gearworks | Up to 2 | Faster fire rate for all cannons, and hull repair per second. |
| Plating | Up to 2 | Extra HP and armour. |

Lamps and plating have six tiers, cannons seven (counting the starting rusty swivel) and gearworks five, all crafted in Engineering from parts made by the other skills. Modules are items: fitting one takes it from the bank, taking it out puts it back, so nothing is ever lost.

## Defending the coast

Defending is an action like any skill, so it runs while you're away.

- Five zones, each with a common and a rarer foe: Gull Rocks, Wreckers' Cove, The Fogbank, Kraken Shelf, Tempest Eye. Holding wave 10 in a zone opens the next.
- A wave has `4 + floor(wave / 2)` foes. Foe HP grows ×1.1 a wave and damage ×1.05 a wave, so every zone eventually walls you until the tower improves.
- Foes walk in from the sea and hit the tower when they reach it. Armour cuts each hit, but at least 20% always gets through (the same rule applies to your shots against armoured foes).
- **Fog:** some foes have a fog level; cannons can't target them unless the lit lamp's reveal is at least that high. The Fogbank is the first zone that needs a real lamp, which pushes players into Glassblowing and Oilworks.
- Each held wave pays `zone coins × wave` and rolls the zone's loot table. Loot amounts multiply by `1 + floor(wave / 10)`.
- If the tower falls, it drops back 5 waves and carries on, so a long absence never ends in a wipe. Starting a zone again resumes 2 waves below your best.
- Running out of cannonballs or oil weakens the tower but doesn't stop the run, so supplies matter without being a hard fail.

## Coins and the economy

Coins come from selling items (each has a value) and from defense. They are spent on tools and floors. Selling is always available, so a player who's stuck can convert surplus into progress.

## Offline progress

When the game is opened again, the time away (up to 12 hours) is simulated with the same rules as live play, then a "While you were away" summary lists xp, levels, coins, waves and item changes. A crafting action stops when its inputs run out, and the summary says so. 12 hours covers a night's sleep; longer absences are capped so check-ins stay worthwhile.

## Look and feel

- Melvor-like menus: a bottom nav (Skills, Bank, Tower, Defend, Town), lists of actions with costs as item icons, and a slim action bar showing what's running.
- A small pixel scene on top (184 × 100, scaled up crisp): the lighthouse on the cliff, the town with lit windows, chimney smoke while crafting, rain, lightning, the lamp beam, and foes coming in from the sea during a defense.
- Item icons are 8 × 8 pixel shapes drawn in each item's colour, so new items need no art files.
- Dark storm palette with lamp gold and brass accents; Pixelify Sans for headings.

## Roadmap

Ideas that fit the pillars, roughly in order. None are promised.

- More skills that plug into the web (for example a farming or ropework skill feeding Oilworks and Engineering).
- More zones past Tempest Eye, and boss waves every 10th wave.
- A second lamp-room upgrade path, or lamp modes (wide beam vs. focused beam).
- Achievements and a completion log (items found, modules built, zones held).
- Export and import of saves as a file, and a reminder to back up.
- Optional sound, off by default.

## Decision log

| Date | Decision |
|---|---|
| 2026-12-13 | Setting: clockwork lighthouse town on a stormy coast (steampunk meets cozy seaside). |
| 2026-12-13 | Skills first (about 8 interlinked, room to add more), with a separate tower defense mode for loot. |
| 2026-12-13 | No prestige resets; steady Melvor-style progression. |
| 2026-12-13 | Defense power comes from building and upgrading the lighthouse with crafted modules; no character gear. |
| 2026-12-13 | Melvor-like menus plus a small animated flat pixel scene; no 3D. |
| 2026-12-13 | Installable offline PWA, playable on iPhone. |
| 2026-12-14 | Hosted on Cloudflare Workers like Andrew's other projects; GitHub Pages kept as a fallback. |
| 2026-12-14 | Pivot to Fog Charts + storm nights: timed party expeditions into a fogged coast map with gentle strain and quirks, beacons that reclaim land for good, skills become town jobs, the tower defense becomes periodic storm nights. The new version starts with a fresh save. Pitch: [Brasswick pivot doc](https://claude.ai/artifact/9r7kDFwmeTqGA9VPmDbmz4). |
| 2026-12-14 | Look: Brass and soot, darker and livelier (near-black, brass trim, one light, ambient motion). Rules in [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md). |
