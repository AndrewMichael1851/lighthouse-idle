// Brasswick Light: game data (the Fog Charts version). Add resources, buildings, heroes, quirks,
// tiles, lamp levels, storm defenses and log goals here. The engine in game.js reads everything from
// these tables, so new content needs no engine changes. `npm run build` checks that the tables agree.
// Words follow the tone rules in docs/DESIGN_SYSTEM.md.

// Resources. icon = a 24-unit stroke path drawn in currentColor. kind: raw, made, supply or rare.
const RES = {
  coins:   { name:'Coins',        kind:'rare',   val:1,   icon:'<circle cx="12" cy="12" r="7"/><path d="M12 8v8M9.5 10h4a1.5 1.5 0 0 1 0 3h-3a1.5 1.5 0 0 0 0 3h4"/>' },
  fish:    { name:'Fish',         kind:'raw',    val:2,   icon:'<path d="M3 12c3-5 9-6 14 0-5 6-11 5-14 0z"/><path d="M17 12l4-3v6z"/><circle cx="8" cy="11" r=".6"/>' },
  wood:    { name:'Driftwood',    kind:'raw',    val:2,   icon:'<path d="M4 15l13-7 3 3-13 7z"/><path d="M7 13l2 3M11 11l2 3"/>' },
  stone:   { name:'Stone',        kind:'raw',    val:3,   icon:'<path d="M4 17l3-8 6-3 6 5-2 7H6z"/><path d="M9 10l3 4 5-1"/>' },
  ore:     { name:'Copper ore',   kind:'raw',    val:5,   icon:'<path d="M5 17l2-9 7-3 5 6-3 7z"/><path d="M9 10h2v2H9zM13 12h2v2h-2z"/>' },
  herb:    { name:'Marsh herb',   kind:'raw',    val:6,   icon:'<path d="M12 20V9"/><path d="M12 13c-4 0-6-3-6-6 4 0 6 2 6 6zM12 11c0-4 2-6 6-6 0 4-2 6-6 6z"/>' },
  salvage: { name:'Salvage',      kind:'raw',    val:8,   icon:'<path d="M4 18l4-10h8l4 10z"/><path d="M8 8l2-3h4l2 3M10 13h4"/>' },
  brass:   { name:'Brass ingot',  kind:'made',   val:20,  icon:'<path d="M3 16l3-6h12l3 6z"/><path d="M6 10l2-3h8l2 3"/>' },
  glass:   { name:'Glass pane',   kind:'made',   val:16,  icon:'<rect x="5" y="4" width="14" height="16"/><path d="M8 8l3-3M8 13l7-7"/>' },
  oil:     { name:'Lamp oil',     kind:'supply', val:6,   use:'One burns per room to keep the lantern lit. In the dark, strain climbs 60% faster and blows land 20% softer.', icon:'<path d="M12 4c3 4 5 7 5 10a5 5 0 0 1-10 0c0-3 2-6 5-10z"/>' },
  ration:  { name:'Rations',      kind:'supply', val:8,   use:'Eaten at a camp, one per hero: strain −15 and some healing. Without them a camp gives only −5.', icon:'<rect x="4" y="8" width="16" height="11" rx="1"/><path d="M4 12h16M9 8V5h6v3"/>' },
  bandage: { name:'Bandages',     kind:'supply', val:10,  use:'Used in a fight on a hero below 40% health: heals 40%. Keeps heroes standing for longer runs.', icon:'<rect x="4" y="9" width="16" height="6" rx="3" transform="rotate(-35 12 12)"/><path d="M11 11h2v2h-2z"/>' },
  tonic:   { name:'Calming tonic',kind:'supply', val:18,  use:'Given to a hero whose strain reaches 70: strain −30. Keeps a hero from being shaken out of the run.', icon:'<path d="M10 3h4M11 3v4l-4 7a4 4 0 0 0 4 6h2a4 4 0 0 0 4-6l-4-7V3"/><path d="M8 14h8"/>' },
  essence: { name:'Fog essence',  kind:'rare',   val:40,  icon:'<path d="M5 14c0-3 3-4 5-3 0-3 4-5 6-2 3 0 4 3 3 5"/><path d="M4 18h16M7 21h10"/>' },
  relic:   { name:'Relic',        kind:'rare',   val:120, icon:'<path d="M12 3l3 5 5 1-4 4 1 6-5-3-5 3 1-6-4-4 5-1z"/>' },
};

// Town buildings. Workers each run `make` once every `t` seconds (faster at higher levels).
// unlock: a tile id that must be cleared first (null = open from the start). cost(level) is the price
// of upgrading TO that level; base costs grow by `grow` each level.
const BUILDINGS = [
  { id:'cottages', name:'Cottages', blurb:'Homes for the villagers who work the town. More homes, more hands.', unlock:null, max:15,
    base:{ coins:40, wood:20, stone:0 }, grow:1.55, houses:2 },
  { id:'warehouse', name:'Warehouse', blurb:'Sheds and lofts on the quay. Every level holds 45% more of each store.', unlock:null, max:15,
    base:{ coins:60, wood:80 }, grow:1.55 },
  { id:'harbour', name:'Harbour', blurb:'Fishers cast nets from the harbour wall.', unlock:null, max:15, slots:2,
    base:{ coins:30, wood:15 }, grow:1.5, make:{ out:{ fish:1 }, in:{}, t:15 } },
  { id:'shore', name:'Shore yard', blurb:'Beachcombers drag the tideline for wood and whatever the sea gives up.', unlock:null, max:15, slots:2,
    base:{ coins:30, fish:20 }, grow:1.5, make:{ out:{ wood:1 }, in:{}, t:17.5, bonus:['salvage', 0.04] } },
  { id:'press', name:'Oil press', blurb:'Renders fish into lamp oil for the lanterns.', unlock:null, max:15, slots:1,
    base:{ coins:50, wood:30 }, grow:1.55, make:{ out:{ oil:1 }, in:{ fish:2 }, t:25 } },
  { id:'kitchen', name:'Galley kitchen', blurb:'Packs salted fish and hardtack into rations.', unlock:null, max:15, slots:1,
    base:{ coins:50, wood:30 }, grow:1.55, make:{ out:{ ration:1 }, in:{ fish:2, wood:1 }, t:30 } },
  { id:'tavern', name:'Tavern', blurb:'Warm beds speed recovery. New keepers come here looking for work.', unlock:null, max:10,
    base:{ coins:120, wood:60, fish:40 }, grow:1.8, beds:1 },
  { id:'quarry', name:'Cliff quarry', blurb:'Miners cut stone and copper from the cliffs.', unlock:'quarry_ledge', max:15, slots:2,
    base:{ coins:80, wood:40 }, grow:1.55, make:{ out:{ stone:1 }, in:{}, t:20, bonus:['ore', 0.35] } },
  { id:'foundry', name:'Foundry', blurb:'Smelts copper and scrap zinc into brass.', unlock:'quarry_ledge', max:15, slots:2,
    base:{ coins:150, stone:60, wood:40 }, grow:1.6, make:{ out:{ brass:1 }, in:{ ore:2 }, t:37.5 } },
  { id:'glassworks', name:'Glassworks', blurb:'Blows panes for the lamp room.', unlock:'marigold', max:15, slots:1,
    base:{ coins:150, stone:60, wood:60 }, grow:1.6, make:{ out:{ glass:1 }, in:{ stone:3, wood:2 }, t:50 } },
  { id:'infirmary', name:'Infirmary', blurb:'Rolls bandages and keeps the wounded comfortable.', unlock:'sunken_pier', max:15, slots:1,
    base:{ coins:100, wood:50, fish:40 }, grow:1.55, make:{ out:{ bandage:1 }, in:{ salvage:1, fish:1 }, t:37.5 }, beds:1 },
  { id:'chapel', name:'Chapel', blurb:'Quiet pews for the strained. The sister can lift a bad habit for a relic.', unlock:'drowned_chapel', max:10,
    base:{ coins:300, stone:120, glass:10 }, grow:1.8, beds:2, cure:true },
  { id:'apothecary', name:'Apothecary', blurb:'Brews calming tonics from marsh herbs.', unlock:'heron_mire', max:15, slots:1,
    base:{ coins:250, stone:80, glass:10 }, grow:1.6, make:{ out:{ tonic:1 }, in:{ herb:2, fish:1 }, t:56 } },
  { id:'workshop', name:'Workshop', blurb:'Forges keepers’ weapons and armour, and parts for the tower.', unlock:'signal_hut', max:12,
    base:{ coins:150, wood:80, stone:40 }, grow:1.7 },
];

// Deeper tiles are darker: each danger level past 1 burns this much more oil per room.
const OIL_DEPTH = 0.12;

// Stores and the quay. Each store holds `cap` at warehouse level 1, times `grow` for each level above.
// Anything over the cap, or over what you chose to keep, sells to the quay trader at `quay` of its value.
// Coins, fog essence and relics have no cap.
const STORE = {
  quay:0.35, grow:1.45,
  cap:{ fish:300, wood:300, stone:250, ore:150, herb:120, salvage:120, brass:80, glass:60, oil:120, ration:60, bandage:30, tonic:20 },
  keep:[1, 0.75, 0.5, 0.25, 0],
};

// Town projects: big, slow builds that each give a lasting bonus, in `stages`, each stage costing `mult` times the last.
// fx keys: make (building id -> faster work), storm (storms weaker), oil (party oil use), xp, rest (recovery), quay (better price), loot,
// power (every hero's attack and health). The keepers' fund has many stages on purpose: a sink for late coins.
// unlock: a tile id that must be cleared first. Append new projects at the end; never rename an id.
const PROJECTS = [
  { id:'crane',     name:'Harbour crane',   blurb:'Hauls the nets in faster.',                 unlock:'signal_hut',            stages:5, mult:2.6, cost:{ coins:400, wood:250, stone:60 },   fx:{ make:{ harbour:0.15, shore:0.15 } } },
  { id:'smokehouse',name:'Smokehouse',      blurb:'Cures fish for the kitchen and the press.',   unlock:'signal_hut',            stages:5, mult:2.6, cost:{ coins:500, wood:200, fish:250 },   fx:{ make:{ kitchen:0.2, press:0.2 } } },
  { id:'trade_hall',name:'Trade hall',      blurb:'A proper counting house on the quay.',        unlock:'signal_hut',    stages:5, mult:2.6, cost:{ coins:800, stone:150, wood:150 },  fx:{ quay:0.1 } },
  { id:'reading',   name:'Reading room',    blurb:'Old charts and logbooks for the keepers.',    unlock:'signal_hut',    stages:5, mult:2.6, cost:{ coins:900, wood:150, glass:20 },   fx:{ xp:0.12 } },
  { id:'bathhouse', name:'Bathhouse',       blurb:'Hot water and quiet. Strain melts away.',     unlock:'quarry_ledge',  stages:5, mult:2.6, cost:{ coins:1200, stone:250, oil:80 },   fx:{ rest:0.375 } },
  { id:'fog_bell',  name:'Fog bell',        blurb:'Rung on storm nights. The fog thins at the sound.', unlock:'drowned_chapel', stages:5, mult:2.6, cost:{ coins:2500, brass:60, stone:200 }, fx:{ storm:0.08 } },
  { id:'lens_shop', name:'Lens grinder',    blurb:'Better lantern glass for the parties.',       unlock:'marigold',      stages:5, mult:2.6, cost:{ coins:2000, glass:50, brass:30 },  fx:{ oil:0.1 } },
  { id:'cartography',name:'Chart room',     blurb:'Marks where the good salvage lies.',          unlock:'tidal_crypt',   stages:5, mult:2.6, cost:{ coins:6000, brass:120, glass:80, essence:10 }, fx:{ loot:0.12 } },
  { id:'keepers_fund', name:'Keepers’ fund', blurb:'Pensions, better boots and a doctor on call. It never quite runs out of uses.', unlock:'drowned_chapel', stages:60, mult:1.45, cost:{ coins:5000 }, fx:{ power:0.015 }, build:{ t:30, grow:1 } },
];

// Expedition risk. Each run rolls a tide: foes are stronger or weaker by exp(sigma × a normal roll),
// so the odds fall smoothly with danger instead of jumping from sure to hopeless. strain scales all strain taken.
// foeHp/foeDmg: a danger 1 foe, times hpGrow/dmgGrow per danger level. walk: strain per room, before darkness.
const RUN_RISK = { sigma:0.25, strain:1.5, walk:2, rounds:10, bossHp:2.6, bossRounds:14, foeHp:25, hpGrow:1.44, foeDmg:8, dmgGrow:1.325 };

// Run orders, picked in the planner for each run: safer and poorer, or richer and riskier.
// dmg: damage the party takes, strain: strain taken, loot and xp: what they bring home (all multipliers).
// retreat: strain that turns the party back. downs: how many knocked down before they turn back
// (one, half: half the party, last: all but one). drop: share of the haul left behind when a run fails.
const ORDERS = {
  cautious: { name:'Cautious', text:'Slow and careful: they take 25% less damage and 20% less strain, but search less and bring home 30% less loot and 10% less experience.', dmg:0.75, retreat:85, downs:'half', strain:0.8, loot:0.7, xp:0.9, drop:0 },
  steady:   { name:'Steady',   text:'The usual pace. They turn back when half the party is down or anyone is near shaken.', dmg:1, retreat:85, downs:'half', strain:1, loot:1, xp:1, drop:0 },
  bold:     { name:'Bold',     text:'Fast and greedy: 35% more loot and 25% more experience, but they take 30% more damage and 20% more strain, and a failed run leaves half its haul in the fog.', dmg:1.3, retreat:85, downs:'half', strain:1.2, loot:1.35, xp:1.25, drop:0.5 },
};

// The Keeper's chart: a lasting tree paid for in marks, which come only from progress (never coins).
// earn: marks per tile charted, beacon lit (on top of its tile), keeper's log entry claimed and storm held.
// Each branch is bought in order. fx keys: oil, strain, xp, power, loot, quay, storm (shares, add to projects where both exist),
// parties, roster, pop (counts), work (all town work faster), cap (store size), works (project build speed),
// wall (sea wall), lamp (lamp on storm nights), watch (heroes on the walls), trinket (drop chance), recruit (cheaper hires), essence.
const CHART = {
  earn:{ tile:1, beacon:2, log:1, storm:1 },
  branches:[
    { id:'roads', name:'Expeditions', blurb:'Farther, longer, more parties.', nodes:[
      { id:'waxed',    name:'Waxed charts',      cost:1, fx:{ oil:0.05 },     text:'Parties burn 5% less oil.' },
      { id:'boots',    name:'Seasoned boots',    cost:1, fx:{ strain:0.05 },  text:'Heroes take 5% less strain.' },
      { id:'boat2',    name:'A second boat',     cost:3, fx:{ parties:1 },    text:'One more party can be out at once.' },
      { id:'routes',   name:'Old routes',        cost:2, fx:{ xp:0.1 },       text:'10% more experience.' },
      { id:'steel',    name:'Harder steel',      cost:3, fx:{ power:0.05 },   text:'Every hero 5% stronger.' },
      { id:'boat3',    name:'A third boat',      cost:5, fx:{ parties:1 },    text:'One more party can be out at once.' },
    ] },
    { id:'town', name:'Town', blurb:'Steadier work and deeper stores.', nodes:[
      { id:'hands',    name:'Busy hands',        cost:1, fx:{ work:0.05 },    text:'All town work 5% faster.' },
      { id:'cellars',  name:'Deep cellars',      cost:1, fx:{ cap:0.2 },      text:'Every store holds 20% more.' },
      { id:'fair',     name:'A fair trader',     cost:2, fx:{ quay:0.05 },    text:'The quay pays 5% more.' },
      { id:'hands2',   name:'Many hands',        cost:2, fx:{ work:0.05 },    text:'All town work another 5% faster.' },
      { id:'lofts',    name:'Lofts',             cost:2, fx:{ pop:2 },        text:'Room for 2 more villagers.' },
      { id:'guild',    name:'Builders’ guild',   cost:3, fx:{ works:0.25 },   text:'Projects build 25% faster.' },
    ] },
    { id:'storms', name:'Storms', blurb:'Walls, light and the watch.', nodes:[
      { id:'shutters', name:'Storm shutters',    cost:1, fx:{ wall:0.15 },    text:'The sea wall holds 15% more.' },
      { id:'lens',     name:'Ground lens',       cost:1, fx:{ lamp:0.15 },    text:'The lamp burns 15% hotter on storm nights.' },
      { id:'lore',     name:'Storm lore',        cost:2, fx:{ storm:0.05 },   text:'Storms 5% weaker.' },
      { id:'buttress', name:'Buttresses',        cost:2, fx:{ wall:0.25 },    text:'The sea wall holds another 25% more.' },
      { id:'drills',   name:'Watch drills',      cost:2, fx:{ watch:0.25 },   text:'Heroes on the walls hit 25% harder.' },
      { id:'calm_sea', name:'Oil on the water',  cost:3, fx:{ storm:0.08 },   text:'Storms another 8% weaker.' },
    ] },
    { id:'fortune', name:'Fortune', blurb:'More from every run.', nodes:[
      { id:'keen',     name:'Keen eyes',         cost:1, fx:{ loot:0.05 },    text:'5% more loot.' },
      { id:'lucky',    name:'Lucky finds',       cost:1, fx:{ trinket:0.03 }, text:'Trinkets turn up 3% more often.' },
      { id:'word',     name:'Word at the tavern',cost:2, fx:{ recruit:0.15 }, text:'Recruits cost 15% less.' },
      { id:'keen2',    name:'Sharp eyes',        cost:2, fx:{ loot:0.08 },    text:'Another 8% more loot.' },
      { id:'bunks',    name:'Extra bunks',       cost:3, fx:{ roster:2 },     text:'Room for 2 more heroes.' },
      { id:'fog_nose', name:'A nose for fog',    cost:3, fx:{ essence:0.2 },  text:'20% more fog essence.' },
    ] },
  ],
};

// Build time for one project stage: t minutes for stage 1, times grow for each stage after.
// One works crew builds one stage at a time. A project can set its own build.
const PROJECT_BUILD = { t:20, grow:1.75 };

// Hero classes. Front line takes the hits, back line deals them. perk is applied by the engine.
const CLASSES = {
  harpooner:  { name:'Harpooner',     line:'front', reach:'melee', hp:60, atk:7, portrait:'harpoon', perk:'Takes the first hit in each fight.', blurb:'Steady on slick rocks, never far from the water.' },
  lamplighter:{ name:'Lamplighter',   line:'back', reach:'ranged',  hp:40, atk:4, portrait:'lamp',    perk:'The party burns 30% less oil.', blurb:'Keeps the lantern lit when the dark leans in.' },
  chaplain:   { name:'Chaplain',      line:'back', reach:'ranged',  hp:42, atk:4, portrait:'hood',    perk:'Party strain gains are 20% lower.', blurb:'Calm words and a steady hand on the shoulder.' },
  gunner:     { name:'Tinker-gunner', line:'back', reach:'ranged',  hp:38, atk:9, portrait:'goggle',  perk:'Hits hardest of all.', blurb:'Built the gun herself. Mostly trusts it.' },
  diver:      { name:'Diver',         line:'front', reach:'melee', hp:55, atk:6, portrait:'diver',   perk:'Finds 25% more loot in coves and wrecks.', blurb:'Has been under the black water and came back up.', unlock:'black_water' },
  warden:     { name:'Warden',        line:'front', reach:'melee', hp:75, atk:5, portrait:'warden',  perk:'Heroes beside them take 15% less damage.', blurb:'An old wall guard who still walks the rounds.', unlock:'tidal_crypt' },
};

// Hero stats. Recruits roll each from roll[0] to roll[1], plus their class lean; 5 is average.
// Every `every` levels the hero's main lean stat (the first in STAT_LEAN) goes up by one, to max.
// Effects per point above or below 5: brawn attack and health; wits loot, party oil and trap spotting; nerve strain taken.
const STATS = {
  brawn: { name:'Brawn', short:'Brn', text:'Attack and health, 4% a point above or below 5.' },
  wits:  { name:'Wits',  short:'Wit', text:'Loot 3% a point from 5, party oil 1%, and a better eye for traps.' },
  nerve: { name:'Nerve', short:'Nrv', text:'Strain taken, 4% less a point above 5 and more below.' },
};
const STAT_RULES = { roll:[2, 8], max:12, every:5, brawn:0.04, loot:0.03, oil:0.01, trap:0.04, nerve:0.04 };
// The first four keepers start with set stats, so every new game opens the same way.
const START_STATS = { 1:{ brawn:7, wits:4, nerve:5 }, 2:{ brawn:4, wits:7, nerve:5 }, 3:{ brawn:4, wits:5, nerve:7 }, 4:{ brawn:6, wits:6, nerve:4 } };
const STAT_LEAN = { harpooner:{ brawn:2 }, lamplighter:{ wits:2 }, chaplain:{ nerve:2 }, gunner:{ brawn:1, wits:1 }, diver:{ wits:1, nerve:1 }, warden:{ nerve:1, brawn:1 } };

// Hero skills: each hero rolls one of their class's skills when hired and learns another at each SKILL_LEARN level.
// LOADOUT of the known skills go on each run; ranks limits a skill to party ranks (1 front to 4 back).
// Quirk keys (atk, guard, oil with party) work as on quirks. Other keys are run triggers the engine reads:
// pin (foe loses its first blow), opener (free hit, x attack), volley (guardian opener, x attack), powder (one fight a run ends at once),
// scatter (party attack bonus, first round), flare (dark rooms lit a run), rally (strain off after a won fight), trap (trap spotting),
// vigil (extra camp strain off), campheal, mend (heal after fights), calm (once a run, strain off at 60+), bless (party experience),
// find (find rooms), pearl (coins in finds), tinker (salvage and brass), dredge (first trap becomes a find), breath (no dark strain, self),
// undertow (foe health in coves and wrecks), hold (once a run, no knock-down), shield (back line damage), home (strain off at the end),
// cover (takes blows meant for rank 2), revive (a downed hero gets up once), dazzle (foe loses blows in dark rooms), kindle (oil back after fights),
// ward (first blow on the back line turned aside), litany (strain off a fight's end), snipe (attack from rank 3 or 4), shrapnel (foe health in fights),
// soften (foe damage), taunt (draws blows), hp (own health).
const SKILL_SECOND = 10; // retired: skills are now learned at SKILL_LEARN levels
// Skills a hero learns: one rolled at hire (level 1), then one chosen at each later level here.
const SKILL_LEARN = [1, 5, 10, 15, 20];
// How many known skills a hero takes into a run (picked in the planner, remembered on the hero).
const LOADOUT = 3;
// Ranks: party order 1 to 4, front first. hit = share of foe blows aimed at each rank (living heroes shuffle forward);
// meleeBack = attack for a melee class standing in rank 3 or 4; ward = damage cut for heroes next to a warden.
const RANK = { hit:[0.4, 0.3, 0.18, 0.12], meleeBack:0.5, melee:[1, 2], back:[3, 4], ward:0.15 };
const SKILLS = {
  pin:      { cls:'harpooner',   name:'Pin',            text:'From rank 1 or 2, pins the foe as each fight starts: it loses its first blow.', pin:1, ranks:[1, 2] },
  opener:   { cls:'harpooner',   name:'Opening throw',  text:'From rank 1 or 2, opens each fight with a free throw worth one and a half blows.', opener:1.5, ranks:[1, 2] },
  haul:     { cls:'harpooner',   name:'Haul line',      text:'Find rooms give 30% more.', find:0.3 },
  anchor:   { cls:'harpooner',   name:'Anchor',         text:'Takes 20% less damage.', guard:-0.2 },
  flare:    { cls:'lamplighter', name:'Flare',          text:'Twice a run, lights a room the party would have walked dark.', flare:2 },
  wick:     { cls:'lamplighter', name:'Short wick',     text:'The party burns 15% less oil.', oil:-0.15, party:true },
  warm:     { cls:'lamplighter', name:'Warm light',     text:'After each won fight, everyone sheds 3 strain.', rally:3 },
  beam:     { cls:'lamplighter', name:'Long beam',      text:'The party spots traps far more often.', trap:0.3 },
  vigil:    { cls:'chaplain',    name:'Vigil',          text:'Camps take off 10 more strain.', vigil:10 },
  mend:     { cls:'chaplain',    name:'Mend',           text:'After each fight, heals the most hurt hero by 15%.', mend:0.15 },
  calm:     { cls:'chaplain',    name:'Calm word',      text:'Once a run, takes 25 strain off a hero who passes 60.', calm:25 },
  bless:    { cls:'chaplain',    name:'Blessing',       text:'The party gains 15% more experience.', bless:0.15 },
  volley:   { cls:'gunner',      name:'Volley',         text:'Opens every guardian fight with a shot worth three rounds.', volley:3 },
  scatter:  { cls:'gunner',      name:'Scattershot',    text:'The whole party hits 20% harder in the first round of each fight.', scatter:0.2 },
  tinker:   { cls:'gunner',      name:'Tinker’s eye',   text:'Brings home 30% more salvage and brass.', tinker:0.3 },
  powder:   { cls:'gunner',      name:'Powder keg',     text:'Once a run, ends a hard ordinary fight in one blast.', powder:1 },
  dredge:   { cls:'diver',       name:'Dredge',         text:'The first trap of each run is a find instead.', dredge:1 },
  breath:   { cls:'diver',       name:'Deep breath',    text:'Walking in the dark adds no extra strain to the diver.', breath:1 },
  pearl:    { cls:'diver',       name:'Pearl eye',      text:'Every find also turns up coins.', pearl:1 },
  undertow: { cls:'diver',       name:'Undertow',       text:'Foes in coves and wrecks have 20% less health.', undertow:0.2 },
  hold:     { cls:'warden',      name:'Hold the line',  text:'Once a run, a hero who would be knocked down stays standing.', hold:1 },
  shield:   { cls:'warden',      name:'Shield wall',    text:'From rank 1 or 2, shields ranks 3 and 4: they take 20% less damage.', shield:0.2, ranks:[1, 2] },
  rounds:   { cls:'warden',      name:'Night rounds',   text:'Everyone comes home with 10 less strain.', home:10 },
  watch:    { cls:'warden',      name:'Watch the camp', text:'Camps heal everyone 25% more.', campheal:0.25 },
  // Dec 2026: two more per class, for loadouts. ranks = where the hero must stand for it to work.
  cover:    { cls:'harpooner',   name:'Cover',          text:'From rank 1, takes half the blows aimed at rank 2.', cover:0.5, ranks:[1] },
  lifeline: { cls:'harpooner',   name:'Lifeline',       text:'Once a run, hauls a knocked-down hero back up with 30% health.', revive:0.3 },
  dazzle:   { cls:'lamplighter', name:'Dazzle',         text:'Blinds each guardian: it loses its first two blows.', dazzle:2 },
  kindle:   { cls:'lamplighter', name:'Kindle',         text:'Every camp rekindles one room’s worth of oil.', kindle:1 },
  ward:     { cls:'chaplain',    name:'Ward',           text:'The first blow of each fight aimed at rank 3 or 4 is turned aside.', ward:1 },
  litany:   { cls:'chaplain',    name:'Litany',         text:'After a won guardian fight, everyone sheds 15 strain.', litany:15 },
  snipe:    { cls:'gunner',      name:'Long shot',      text:'From rank 3 or 4, hits 40% harder.', snipe:0.4, ranks:[3, 4] },
  shrapnel: { cls:'gunner',      name:'Shrapnel',       text:'Ordinary fights start with the foe 15% weaker.', shrapnel:0.15 },
  net:      { cls:'diver',       name:'Weighted net',   text:'Foes hit the party 10% softer.', soften:0.1 },
  salvage:  { cls:'diver',       name:'Salvage dive',   text:'Brings home 25% more salvage and brass.', tinker:0.25 },
  taunt:    { cls:'warden',      name:'Challenge',      text:'From rank 1 or 2, draws half of all blows onto the warden.', taunt:0.5, ranks:[1, 2] },
  wall:     { cls:'warden',      name:'Hard as the wall', text:'Has 20% more health.', hp:0.2 },
};

// Barks: short lines heroes say in the run scene. Picked with a separate random stream, so they never change a result.
const BARKS = {
  foe:   ['Something moved.', 'Weapons up.', 'There. In the weed.', 'I see it.'],
  boss:  ['That’s the one the old keepers spoke of.', 'Steady. All of you.', 'Gods, it’s big.'],
  hit:   ['It bit me!', 'Ugh, my arm.', 'Still standing.', 'That one stung.'],
  down:  ['Go on without me...', 'I just need a moment.', 'Can’t... get up.'],
  break: ['I can’t. I can’t go on.', 'It’s in my head.', 'No more. Please.'],
  win:   ['That’s that.', 'Anyone hurt?', 'Back to the lamp.', 'Keep moving.'],
  find:  ['Look what the tide left us.', 'Dry, and full!', 'Someone’s loss.'],
  camp:  ['Warm food. Gods, yes.', 'Sit. Eat. Breathe.', 'Five minutes by the fire.'],
  cold:  ['Should have packed more.', 'My stomach hates you all.', 'Cold, again.'],
  dark:  ['I can’t see my own hands.', 'Stay close.', 'Who’s breathing like that?'],
  back:  ['We go home. Now.', 'Not today.', 'Back the way we came.'],
};

// Run scene silhouettes (shadow play). Paths in an 80 x 120 box, feet on y 116, facing right. Each class has three looks;
// SIL_PICK says which one the game draws. lights: [kind, x, y, r], kind glow (lamp light), port or lens (sea glass), eye (foes).
// Watching a run live: while its watch screen is open (and the app is on screen) each room plays its beats, then the party
// walks on to the next room after walk ms instead of waiting out the room's time. beat: ms per beat on screen.
const WATCH = { walk:2000, beat:900 };
// Room kinds on the watch screen's room track: name and a 24-unit stroke icon.
const ROOM_KINDS = {
  fight: { name:'Fight',    text:'Something waits in the room. The party fights until it falls or they break.', icon:'<path d="M5 19L19 5M15 5h4v4M19 19L5 5M9 5H5v4"/>' },
  trap:  { name:'Trap',     text:'A trap or a bad floor. Someone may be hurt and strained; a sharp eye (Wits) spots it first.', icon:'<path d="M4 19h16M6 19l3-8 3 8 3-8 3 8"/>' },
  find:  { name:'Find',     text:'Something worth taking: loot for the haul and a little strain off.', icon:'<path d="M12 4l6 8-6 8-6-8z"/>' },
  camp:  { name:'Camp',     text:'A safe corner. Rations take strain off everyone and patch them up.', icon:'<path d="M5 20l7-12 7 12M9 20l3-5 3 5"/>' },
  boss:  { name:'Guardian', text:'The tile’s guardian: much tougher and hits harder. Beat it to light a beacon.', icon:'<path d="M6 11a6 6 0 0 1 12 0v5l-2 3H8l-2-3z"/><path d="M9 12h1M14 12h1M10 19v-3M14 19v-3"/>' },
};
// Words shown when the player taps a tag or term (the "what is this" popup). Skills, quirks, trinkets,
// classes, supplies, rooms and orders explain themselves from their own tables.
const TIPS = {
  down:     { name:'Down',          text:'Knocked out of this run: no more fighting and no more blows taken. They walk home with the party and recover in town. Nobody dies.' },
  shaken:   { name:'Shaken',        text:'Strain 75 or more. Close to breaking: at 100 a hero stops fighting. At home, shaken heroes can’t go out until they rest.' },
  uneasy:   { name:'Uneasy',        text:'Strain 50 to 74. Still fighting, but rest, camps and a chaplain help before it gets worse.' },
  guardian: { name:'Guardian',      text:'The tile’s guardian: much more health, harder blows and longer fights. Beating it lights a beacon.' },
  dark:     { name:'In the dark',   text:'The oil ran out. Blows land 20% softer and strain climbs 60% faster until the run ends. A lamplighter’s flare lights one room.' },
  tide:     { name:'The tide',      text:'Each run rolls how strong its foes are. A quiet tide means weaker foes, a hungry tide stronger ones. It’s set when the party leaves.' },
  turnback: { name:'Turning back',  text:'The red line on a strain bar. When anyone reaches it, or half the party is down, the party turns for home with what it has.' },
  melee:    { name:'Melee',         text:'Fights up close. Hits full strength from ranks 1 and 2, half from ranks 3 and 4.' },
  ranged:   { name:'Ranged',        text:'Fights from a distance. Hits full strength from any rank, so belongs at the back.' },
  rank:     { name:'Ranks',         text:'Marching order, 1 at the front. Foes aim 40% of blows at rank 1, 30% at 2, 18% at 3 and 12% at 4. Knocked-down heroes drop out and the rest step forward.' },
};
const SIL_PICK = { harpooner:0, diver:1, lamplighter:1, chaplain:1, gunner:0, warden:0 };
const SILHOUETTES = {
  harpooner:[{"name":"Whaler","d":["M30 92h7v24h-11v-4h4z","M43 92h7v20h4v4h-11z","M24 94c-2-20 2-40 10-48h12c8 8 12 28 10 48z","M8 34q32-14 64 0q-4 4-10 4h-44q-6 0-10-4z","M28 34c0-14 24-14 24 0z","M40 52c-6 0-6 0-8-12h16c-2 12-2 12-8 12z","M62 2l5 10h-3v104h-4v-104h-3z","M60 22l-6 4M60 30l-5 4","M54 66h10v6h-10z","M20 74a7 7 0 1 0 0.1 0z"],"lights":[]},{"name":"Brute","d":["M28 92h9v24h-13v-4h4z","M41 92h9v20h4v4h-13z","M14 92c-4-24 2-46 26-50c20 2 30 22 26 50z","M30 44c-4-12 2-20 10-20s14 8 10 20z","M30 26h20v-6h-20z","M6 74l66-60 3 3-64 61z","M70 10l8-4-2 9z"],"lights":[]},{"name":"Lancer","d":["M32 88h6v28h-10v-4h4z","M44 88h6v24h4v4h-10z","M30 90c-2-26 0-46 8-54h10c6 8 8 28 6 54z","M34 36c-2-12 18-12 16 0z","M30 20h22l-3 10h-16z","M24 24h34v3h-34z","M36 40q-24 0-36 12q14-4 34-2z","M20 58h60v3h-60z","M76 54l4 5.5-4 5.5z"],"lights":[]}],
  diver:[{"name":"Bell helmet","d":["M28 90h9v26h-15v-4h6z","M43 90h9v22h6v4h-15z","M22 92c-2-18 0-30 6-36h26c6 6 8 18 6 36z","M41 10a24 24 0 1 0 0.1 0z","M20 40q-14 20 6 30","M18 60h8v4h-8z"],"lights":[["port",45,34,9]]},{"name":"Lantern diver","d":["M30 92h8v24h-12v-4h4z","M44 92h8v20h4v4h-12z","M24 94c-2-20 0-34 8-40h18c8 6 10 20 8 40z","M41 18a18 18 0 1 0 0.1 0z","M56 30h8v10h-8z","M58 70h20v3h-20z","M54 66h6v10h-6z"],"lights":[["glow",68,35,14]]},{"name":"Tank-back","d":["M30 92h7v18h10v6h-17z","M44 92h7v18h12v6h-19z","M26 94c-4-20 2-36 14-42h12c8 8 10 24 8 42z","M10 40h20v48h-20z","M14 34h12v6h-12z","M48 26a14 14 0 1 0 0.1 0z","M22 34q10-14 24 0"],"lights":[["port",52,40,6]]}],
  lamplighter:[{"name":"Stovepipe","d":["M30 92h7v24h-11v-4h4z","M42 92h7v20h4v4h-11z","M24 94c-2-20 2-38 10-44h10c8 6 10 24 8 44z","M30 46c-2-10 16-10 14 0z","M30 8h14v30h-14z","M24 36h26v4h-26z","M44 60l32-40 3 2-32 40z","M74 22v10","M70 32h9v12h-9z"],"lights":[["glow",74,38,16]]},{"name":"Hooded wick","d":["M30 92h7v24h-11v-4h4z","M42 92h7v20h4v4h-11z","M22 96c-2-24 2-44 12-52h12c8 8 12 28 10 52z","M28 46c0-18 24-18 22 0c-2 6-20 6-22 0z","M48 52l8-30h4l-6 30z","M54 10h10v12h-10z"],"lights":[["glow",59,16,16]]},{"name":"Coat-tails","d":["M32 92h6v24h-10v-4h4z","M44 92h6v20h4v4h-10z","M26 90c-2-20 2-36 10-42h10c8 6 10 22 8 42l-4 14-6-14h-6l-6 14z","M32 46c-2-10 16-10 14 0z","M28 30h20l-2 12h-16z","M22 42h32v3h-32z","M56 64l10 52h-3l-10-50z","M36 60h10v10h-10z"],"lights":[["glow",41,65,12]]}],
  chaplain:[{"name":"Spire hood","d":["M16 116c0-40 8-70 24-80c16 10 24 40 24 80z","M40 2l12 40h-24z","M58 60l10 24","M64 84h8v8h-8z"],"lights":[["glow",68,90,10]]},{"name":"Wide brim","d":["M18 116c0-36 6-60 22-68c16 8 22 32 22 68z","M32 46c-2-12 18-12 16 0z","M4 34h72v4h-72z","M30 22h20v12h-20z","M54 54h14v18h-14z"],"lights":[]},{"name":"Bellringer","d":["M18 116c0-36 6-60 22-68c16 8 22 32 22 68z","M32 46c-2-12 18-12 16 0z","M32 30h16v8h-16z","M54 52l8-24h4l-6 24z","M60 8c-8 0-10 14-10 20h20c0-6-2-20-10-20z","M58 30h4v4h-4z"],"lights":[]}],
  gunner:[{"name":"Blunderbuss","d":["M30 92h7v24h-11v-4h4z","M43 92h7v20h4v4h-11z","M24 94c-2-20 2-36 10-42h12c8 6 10 22 8 42z","M30 46c-2-12 18-12 16 0z","M28 30h22l-2 8h-18z","M48 30h6v6h-6z","M34 62h34v6h-34z","M66 56l12-4v22l-12-4z","M30 64l-4 12h6l4-10z"],"lights":[["lens",50,33,3]]},{"name":"Backpack mortar","d":["M32 92h7v24h-11v-4h4z","M45 92h7v20h4v4h-11z","M26 94c-2-18 2-34 10-40h12c8 6 10 22 8 40z","M34 48c-2-12 18-12 16 0z","M32 32h20v8h-20z","M4 50l20-30 8 6-20 30z","M10 70a9 9 0 1 0 0.1 0z","M52 64h16v5h-16z"],"lights":[["lens",50,36,3]]},{"name":"Long rifle","d":["M34 88h6v28h-10v-4h4z","M46 88h6v24h4v4h-10z","M30 90c-2-26 0-44 8-52h10c6 8 8 26 6 52z","M34 38c-2-12 18-12 16 0z","M24 28l18-10 18 10-18 4z","M10 54l70-14v4l-70 14z"],"lights":[]}],
  warden:[{"name":"Plumed helm","d":["M28 92h8v24h-12v-4h4z","M42 92h8v20h4v4h-12z","M22 94c-2-22 2-40 12-46h12c10 6 12 24 10 46z","M28 46c-2-14 22-14 20 0z","M36 30c-6-20 10-30 22-26c-10 4-14 14-12 26z","M50 46h20v52h-20z"],"lights":[]},{"name":"Halberd","d":["M28 92h9v24h-13v-4h4z","M43 92h9v20h4v4h-13z","M18 94c-2-22 2-40 14-46h14c12 6 14 24 12 46z","M24 44h30v-10q-15-10-30 0z","M20 44h38v3h-38z","M64 2v114h-4v-114z","M64 10q16 6 14 22l-14-4z","M60 14l-6 4 6 2z"],"lights":[]},{"name":"Lamp shield","d":["M30 92h8v24h-12v-4h4z","M44 92h8v20h4v4h-12z","M16 112c-4-30 4-56 18-64h12c10 6 14 26 12 50z","M28 46c-2-14 22-14 20 0z","M28 32h20v8h-20z","M62 50a18 18 0 1 0 0.1 0z"],"lights":[["glow",62,68,6]]}],
};
// Portrait crop of each class's silhouette: [x, y, size] in the 80 x 120 box (a square from the top: hat, head, prop).
const SIL_FRAME = { harpooner:[0, 0, 84], diver:[-2, 4, 80], lamplighter:[2, 2, 76], chaplain:[-4, 0, 84], gunner:[10, 22, 70], warden:[2, 0, 80] };
// Foes are drawn mirrored to face the party. FOE_SIL_MATCH picks a shape from words in the foe name; guardians use boss.
const FOE_SIL = {
  drowned:{"d":["M22 116l6-28c-10-12-8-36 8-46c14-8 32-2 36 14c4 16-2 30-8 38l2 22h-8l-4-18h-8l-6 18z","M56 28a12 12 0 1 0 0.1 0z","M52 58q22 8 26 34l-4 2q-8-20-24-28z","M30 54q-10 14-8 40l4 0q0-22 8-34z","M40 44q-4 18 0 34","M48 60q-2 14 2 26"],"lights":[["eye",52,38,2.2],["eye",60,39,2.2]]},
  crab:{"d":["M10 104q30-40 62 0z","M58 86q16-30 4-48l-8 8 7 4q3 14-9 30z","M24 88q-14-26-2-42l8 6-7 5q-2 12 7 26z","M16 100l-10 16M26 102l-6 14M54 102l6 14M64 100l10 16","M36 84v-18M48 84v-18"],"lights":[["eye",36,64,2.6],["eye",48,64,2.6]]},
  maw:{"d":["M6 92q10-40 46-44q22 0 26 20l-14 10 14 10q-6 18-30 18q-30 0-42-14z","M30 50l6-14 6 12z","M44 48l8-16 4 16z","M64 70l-4 4 4 4-4 4 4 4","M8 96l-6 20h8l6-18z","M24 104l-2 12h6l2-12z"],"lights":[["eye",58,60,3]]},
  weed:{"d":["M14 116q-6-50 18-70q-8 30 4 70z","M30 116q0-70 26-90q-14 40-14 90z","M48 116q4-50 26-70q-14 30-16 70z","M22 80q20-20 40-8q-20 0-36 16z","M20 104h48v12h-48z"],"lights":[["eye",44,52,2.2],["eye",50,54,2.2],["eye",38,70,1.8]]},
  wraith:{"d":["M20 116q8-20 4-44q-2-30 16-44q20-8 30 10q8 18 0 40q-4 20 6 38l-10-8-8 8-8-8-8 8-8-8z","M60 60q16 0 18 20l-4 2q-4-14-16-16z"],"lights":[["eye",50,40,2.4],["eye",58,40,2.4]]},
  boss:{"d":["M14 116l8-30c-14-14-12-46 10-60c20-12 44-4 48 18c4 22-4 40-12 50l4 22h-10l-6-20h-12l-8 20z","M30 22l4-16 6 12 6-16 6 16 6-12 2 18q-14-8-30-2z","M52 20a14 14 0 1 0 0.1 0z","M58 58q20 10 22 36l-6 2q-6-22-20-30z","M64 96v20M58 110q6 8 12 0","M34 52q-6 22 0 44","M46 62q-4 20 2 34"],"lights":[["eye",48,32,2.8],["eye",58,33,2.8]]},
};
const FOE_SIL_MATCH = [['crab', 'crab'], ['teeth', 'maw'], ['weed', 'weed'], ['fog', 'wraith'], ['eyes', 'wraith']];

// What a line means, shown on the planner and hero sheet.
const LINES = {
  front: { name:'Front line', text:'Stands in front and takes most of the blows.' },
  back:  { name:'Back line',  text:'Fights from behind the front line and is hit less often.' },
};

const FIRST_NAMES = ['Mara','Odo','Hale','Tam','Wren','Bess','Corin','Ada','Jory','Nell','Silas','Ivo','Rook','Petra','Ansel','Tilda','Moll','Esk','Garret','Fen','Ida','Linus','Orla','Saul','Vesna','Bram','Cass','Dov','Elsie','Finch'];
const LAST_NAMES = ['Venn','Pike','Hale','Rook','Tarrow','Quill','Marsh','Coble','Gannet','Holt','Brine','Skerry','Lowe','Fathom','Weir','Sallow','Kettle','Dunmore','Cray','Shoal','Ashby','Keel','Morrow','Penhallow','Tull'];

// Quirks. good or bad. Effects: atk, hp, strain (taken), loot, oil, xp (all multipliers as +/- fractions),
// where: limit the effect to tile types.
const QUIRKS = {
  steady_hands:  { name:'Steady hands',      good:true,  atk:0.10 },
  shanties:      { name:'Hums sea shanties', good:true,  strain:-0.08, party:true },
  night_eyes:    { name:'Sees in the dark',  good:true,  oil:-0.15, party:true },
  iron_gut:      { name:'Iron gut',          good:true,  hp:0.15 },
  sharp_eyed:    { name:'Sharp-eyed',        good:true,  loot:0.15 },
  quick_study:   { name:'Quick study',       good:true,  xp:0.25 },
  sea_legs:      { name:'Sea legs',          good:true,  strain:-0.25, where:['cove','wreck'] },
  cave_rat:      { name:'At home in caves',  good:true,  atk:0.20, where:['cave'] },
  fears_water:   { name:'Fears deep water',  good:false, strain:0.30, where:['cove','wreck'] },
  hates_dark:    { name:'Hates the dark',    good:false, strain:0.30, where:['cave','chapel'] },
  shaky:         { name:'Shaky aim',         good:false, atk:-0.12 },
  gloomy:        { name:'Gloomy',            good:false, strain:0.10, party:true },
  light_fingers: { name:'Light fingers',     good:false, loot:-0.10 },
  bad_knee:      { name:'Bad knee',          good:false, hp:-0.12 },
  marsh_fever:   { name:'Marsh fever',       good:false, strain:0.30, where:['marsh'] },
};

// Tile types: what the rooms look like and what they give.
const TYPES = {
  cove:   { name:'Cove',   loot:{ fish:6, wood:3, salvage:0.6 }, icon:'<path d="M3 16c3-3 6 2 9 0s6-3 9 0"/><path d="M3 20c3-3 6 2 9 0s6-3 9 0M6 12l3-7 3 7"/>' },
  shore:  { name:'Shore',  loot:{ wood:6, salvage:1 },            icon:'<path d="M3 18h18M5 18c2-5 5-7 9-7"/><path d="M15 7l1 4M18 9l-2 2"/>' },
  wreck:  { name:'Wreck',  loot:{ salvage:2.5, wood:4, coins:8 }, icon:'<path d="M3 15l4 4h10l4-4z"/><path d="M12 15V4l6 7h-6"/>' },
  cave:   { name:'Cave',   loot:{ ore:3, stone:4, coins:6 },      icon:'<path d="M3 20c0-9 4-15 9-15s9 6 9 15z"/><path d="M9 20c0-4 1-7 3-7s3 3 3 7"/>' },
  cliff:  { name:'Cliff',  loot:{ stone:6, ore:2 },               icon:'<path d="M3 20l5-14 4 6 3-3 6 11z"/>' },
  marsh:  { name:'Marsh',  loot:{ herb:2.5, fish:3 },             icon:'<path d="M4 19h16M7 19v-7M7 12c-2 0-3-2-3-4M12 19V9M12 9c2 0 3-2 3-4M17 19v-6"/>' },
  ruin:   { name:'Ruin',   loot:{ stone:4, coins:12, relic:0.05 },icon:'<path d="M4 20V9l3-2v13M10 20V6h4v14M17 20v-9l3 2v7M3 20h18"/>' },
  chapel: { name:'Chapel', loot:{ coins:14, relic:0.08, glass:0.3 },icon:'<path d="M12 3v4M10 5h4M6 20v-9l6-4 6 4v9M10 20v-4a2 2 0 0 1 4 0v4"/>' },
};

// The coast. x 0 to 4 left to right, y 0 (by the lighthouse) to 7 (deep in the fog).
// d = danger, rooms = rooms in a run, unlock = what clearing it opens (shown before you go).
// boss tiles end with a guardian; clearing one lets you light a beacon there.
const LIGHTHOUSE = { x:2, y:0 };
const TILES = [
  { id:'gull_steps',     name:'The Gull Steps',        x:0, y:0, type:'cliff',  d:1,  rooms:3 },
  { id:'tidewrack',      name:'Tidewrack Beach',       x:1, y:0, type:'shore',  d:1,  rooms:3 },
  { id:'harbour_rocks',  name:'Harbour Rocks',         x:3, y:0, type:'cove',   d:1,  rooms:3 },
  { id:'saltmarsh_edge', name:'Saltmarsh Edge',        x:4, y:0, type:'marsh',  d:2,  rooms:4 },
  { id:'smugglers_cut',  name:'Smugglers’ Cut',   x:0, y:1, type:'cave',   d:2,  rooms:4 },
  { id:'sunken_pier',    name:'The Sunken Pier',       x:1, y:1, type:'wreck',  d:2,  rooms:4, unlock:'Infirmary' },
  { id:'signal_hut',     name:'Old Signal Hut',        x:2, y:1, type:'ruin',   d:2,  rooms:4, unlock:'Workshop' },
  { id:'kelp_shallows',  name:'Kelp Shallows',         x:3, y:1, type:'cove',   d:2,  rooms:4 },
  { id:'reed_maze',      name:'The Reed Maze',         x:4, y:1, type:'marsh',  d:3,  rooms:5 },
  { id:'quarry_ledge',   name:'Quarry Ledge',          x:0, y:2, type:'cliff',  d:3,  rooms:5, unlock:'Cliff quarry and Foundry' },
  { id:'drowned_chapel', name:'The Drowned Chapel',    x:1, y:2, type:'chapel', d:4,  rooms:6, boss:'The Bell-Ringer', unlock:'Chapel, a second party' },
  { id:'marigold',       name:'Wreck of the Marigold', x:2, y:2, type:'wreck',  d:3,  rooms:5, unlock:'Glassworks' },
  { id:'gannet_rock',    name:'Gannet Rock',           x:3, y:2, type:'cliff',  d:3,  rooms:5 },
  { id:'heron_mire',     name:'Heron Mire',            x:4, y:2, type:'marsh',  d:4,  rooms:5, unlock:'Apothecary' },
  { id:'echo_caves',     name:'The Echo Caves',        x:0, y:3, type:'cave',   d:5,  rooms:6 },
  { id:'lantern_graves', name:'Lantern Graves',        x:1, y:3, type:'ruin',   d:5,  rooms:6 },
  { id:'black_water',    name:'Black Water Narrows',   x:2, y:3, type:'cove',   d:5,  rooms:6, unlock:'Divers at the tavern' },
  { id:'hollow_mill',    name:'The Hollow Mill',       x:3, y:3, type:'ruin',   d:5,  rooms:6 },
  { id:'sinking_fen',    name:'Sinking Fen',           x:4, y:3, type:'marsh',  d:6,  rooms:6 },
  { id:'iron_seams',     name:'Iron Seams',            x:0, y:4, type:'cave',   d:6,  rooms:7 },
  { id:'bell_wreck',     name:'The Bell Wreck',        x:1, y:4, type:'wreck',  d:6,  rooms:7 },
  { id:'tidal_crypt',    name:'The Tidal Crypt',       x:2, y:4, type:'chapel', d:7,  rooms:8, boss:'The Drowned Warden', unlock:'Wardens at the tavern, a third party' },
  { id:'saltworks',      name:'The Old Saltworks',     x:3, y:4, type:'ruin',   d:6,  rooms:7 },
  { id:'weeping_fen',    name:'Weeping Fen',           x:4, y:4, type:'marsh',  d:7,  rooms:7 },
  { id:'gull_cathedral', name:'Gull Cathedral',        x:0, y:5, type:'chapel', d:8,  rooms:7 },
  { id:'grey_shoals',    name:'The Grey Shoals',       x:1, y:5, type:'cove',   d:8,  rooms:7 },
  { id:'chain_gate',     name:'The Chain Gate',        x:2, y:5, type:'ruin',   d:8,  rooms:8 },
  { id:'still_fleet',    name:'The Still Fleet',       x:3, y:5, type:'wreck',  d:8,  rooms:8 },
  { id:'bog_lights',     name:'Bog Lights',            x:4, y:5, type:'marsh',  d:9,  rooms:8 },
  { id:'glass_cliffs',   name:'The Glass Cliffs',      x:0, y:6, type:'cliff',  d:9,  rooms:8 },
  { id:'drowned_market', name:'The Drowned Market',    x:1, y:6, type:'ruin',   d:10, rooms:8 },
  { id:'great_rib',      name:'The Great Rib',         x:2, y:6, type:'wreck',  d:10, rooms:9, boss:'The Rib Keeper', unlock:'The last beacon path' },
  { id:'fog_orchard',    name:'The Fog Orchard',       x:3, y:6, type:'marsh',  d:10, rooms:8 },
  { id:'storm_steps',    name:'The Storm Steps',       x:4, y:6, type:'cliff',  d:11, rooms:9 },
  { id:'far_rocks',      name:'The Far Rocks',         x:0, y:7, type:'cove',   d:11, rooms:9 },
  { id:'sunk_spire',     name:'The Sunk Spire',        x:1, y:7, type:'chapel', d:12, rooms:9 },
  { id:'fog_heart',      name:'The Heart of the Fog',  x:2, y:7, type:'cave',   d:13, rooms:10, boss:'The Fog Itself', unlock:'The end of the chart' },
  { id:'last_light',     name:'The Last Light',        x:3, y:7, type:'ruin',   d:12, rooms:9 },
  { id:'seal_caves',     name:'Seal Caves',            x:4, y:7, type:'cave',   d:12, rooms:9 },
];

// The lighthouse lamp. reach = how many rows of the chart the beam opens (beacons open 2 rows around themselves).
const LAMP = [
  { name:'Oil lamp',          reach:1, cost:{} },
  { name:'Brass burner',      reach:2, cost:{ coins:150, wood:100, oil:20 } },
  { name:'Polished reflector',reach:3, cost:{ coins:800, brass:20, glass:10, oil:60 } },
  { name:'First-order lens',  reach:4, cost:{ coins:2500, brass:50, glass:40, essence:10 } },
  { name:'Clockwork rotator', reach:5, cost:{ coins:7000, brass:120, glass:80, essence:30, relic:2 } },
  { name:'Prism array',       reach:6, cost:{ coins:18000, brass:250, glass:180, essence:70, relic:5 } },
  { name:'Storm lantern',     reach:7, cost:{ coins:45000, brass:500, glass:400, essence:150, relic:10 } },
];

// Hero gear, made at the Workshop. Each tier adds to every hero's weapon or armour of that tier.
const GEAR = {
  weapon: { name:'Weapon', per:0.18, tiers:[
    { name:'Rusty', cost:{} }, { name:'Iron-shod', cost:{ coins:60, wood:30, stone:20 } },
    { name:'Brass', cost:{ coins:250, brass:6, wood:30 } }, { name:'Engraved', cost:{ coins:900, brass:20, relic:1 } },
    { name:'Clockwork', cost:{ coins:3000, brass:60, essence:12 } }, { name:'Stormforged', cost:{ coins:9000, brass:140, essence:40, relic:3 } },
    { name:'Fogglass', cost:{ coins:25000, brass:300, glass:200, essence:90, relic:6 } }, { name:'Beacon-blessed', cost:{ coins:70000, brass:600, essence:200, relic:12 } } ] },
  armour: { name:'Armour', per:0.2, tiers:[
    { name:'Oilskin', cost:{} }, { name:'Tarred leather', cost:{ coins:60, wood:30, fish:40 } },
    { name:'Riveted', cost:{ coins:250, brass:6, stone:40 } }, { name:'Brass-plated', cost:{ coins:900, brass:20, glass:6 } },
    { name:'Sealed diving', cost:{ coins:3000, brass:60, glass:30, essence:12 } }, { name:'Storm mail', cost:{ coins:9000, brass:140, essence:40, relic:3 } },
    { name:'Fogglass mail', cost:{ coins:25000, brass:300, glass:200, essence:90, relic:6 } }, { name:'Beacon-blessed mail', cost:{ coins:70000, brass:600, essence:200, relic:12 } } ] },
};

// Storm nights. The tower's defenses, upgraded at the Lamp screen once the Workshop stands.
const DEFENSES = {
  cannons: { name:'Harbour cannons', blurb:'Fire on anything that comes out of the fog.', base:{ coins:200, brass:6, wood:30 }, grow:1.55, max:15, per:6 },
  walls:   { name:'Sea wall',        blurb:'Holds back what the cannons miss.',           base:{ coins:150, stone:40, wood:60 },  grow:1.55, max:15, per:60 },
};
// First storm comes this long after it is switched on, then every STORM_EVERY seconds.
const STORM = { start:'drowned_chapel', first:4 * 3600, every:36 * 3600, warn:6 * 3600 };

// The keeper's log: a short chain of goals that teaches the game. Each pays out when done.
// Trinkets: found in the fog, two per hero, swapped freely in town. Most carry a catch.
// Effects use the quirk keys (atk, hp, strain, oil, loot, xp, guard = damage taken; party, where).
// rank: 1 common, 2 rare (danger 3+), 3 storied (only from a guardian: boss names the tile). val: coins when sold.
// Append new trinkets at the end; never rename an id.
const TRINKETS = {
  tarred_gloves: { name:'Tarred gloves',        rank:1, val:40,  atk:0.08, text:'Sticky, warm and never let go of a haft.' },
  cork_charm:    { name:'Cork charm',           rank:1, val:40,  hp:0.10, text:'Floats. So, the saying goes, will you.' },
  tide_table:    { name:'Tide table',           rank:1, val:40,  strain:-0.15, where:['cove','wreck','shore'], text:'Knowing when the water turns takes the dread out of it.' },
  spare_wick:    { name:'Spare wick',           rank:1, val:40,  oil:-0.10, party:true, text:'Trimmed short, burns long.' },
  prayer_knot:   { name:'Prayer knot',          rank:1, val:40,  strain:-0.08, text:'Tied by someone who wanted them home.' },
  salt_tin:      { name:'Salt tin',             rank:1, val:40,  loot:0.10, text:'Keeps what they find from spoiling on the way back.' },
  whetstone:     { name:'Whetstone',            rank:1, val:45,  atk:0.15, strain:0.05, text:'The scrape of it sets everyone’s teeth on edge.' },
  miners_candle: { name:'Miner’s candle',       rank:1, val:45,  atk:0.20, where:['cave','cliff'], text:'A stub of light for close, low places.' },
  gull_cap:      { name:'Gull-feather cap',     rank:2, val:150, xp:0.30, hp:-0.05, text:'Looks foolish. Learns fast.' },
  drowned_compass:{ name:'Drowned compass',     rank:2, val:150, loot:0.25, strain:0.08, text:'Points at treasure, and at things best left alone.' },
  brass_knuckles:{ name:'Brass knuckles',       rank:2, val:150, atk:0.25, hp:-0.08, text:'All reach and no guard.' },
  oilskin_hood:  { name:'Oilskin hood',         rank:2, val:150, guard:-0.12, text:'Sheds rain, spray and the worst of a blow.' },
  reed_flute:    { name:'Reed flute',           rank:2, val:150, strain:-0.10, party:true, atk:-0.05, text:'Hard to fight and play at once. Worth it.' },
  marsh_lantern: { name:'Marsh lantern',        rank:2, val:150, strain:-0.25, where:['marsh','chapel'], text:'A green flame that keeps the whispers off.' },
  chapel_bell:   { name:'Cracked chapel bell',  rank:3, val:500, boss:'drowned_chapel', strain:-0.12, party:true, loot:-0.05, text:'It still rings, a little flat. The fog draws back from it.' },
  warden_key:    { name:'Drowned warden’s key', rank:3, val:500, boss:'tidal_crypt', guard:-0.20, hp:0.15, text:'Opens nothing now. Holds the line anyway.' },
  rib_splinter:  { name:'Splinter of the Rib',  rank:3, val:500, boss:'great_rib', atk:0.35, strain:0.05, text:'Bone-white and sharp as the day it was grown.' },
  fog_shard:     { name:'Shard of the fog',     rank:3, val:900, boss:'fog_heart', atk:0.20, hp:0.20, strain:-0.10, xp:0.20, text:'Cold, grey and quiet. It hums when the lamp is lit.' },
};
// Chance a cleared run brings one home: base + per danger level, up to max. A guardian's own trinket comes the first time.
const TRINKET_DROP = { base:0.12, perD:0.02, max:0.35, bossAgain:0.25 };

// Hero skill trees (they replaced perk choices in Dec 2026). Each class has three branches, bought in order.
// A hero earns a point every TREE.every levels. Ranks 1 to 4 each add the branch's fx (quirk keys);
// rank 5 teaches the branch's skill, or gives alt if the hero already knows it. A reset costs TREE.reset coins a level.
const TREE = { every:2, costs:[1, 2, 2, 3, 3], reset:40 };
const TREES = {
  harpooner:   [ { id:'brawler',  name:'Brawler',  blurb:'Hits first and hard.',             fx:{ atk:0.06 },                skill:'opener',  alt:{ atk:0.15 } },
                 { id:'hunter',   name:'Hunter',   blurb:'Reads the shore for spoils.',       fx:{ loot:0.06 },               skill:'haul',    alt:{ loot:0.15 } },
                 { id:'anchor',   name:'Anchor',   blurb:'Does not move.',                    fx:{ guard:-0.05 },             skill:'anchor',  alt:{ hp:0.15 } } ],
  lamplighter: [ { id:'lantern',  name:'Lantern',  blurb:'More light for less oil.',          fx:{ oil:-0.04, party:true },   skill:'wick',    alt:{ oil:-0.1, party:true } },
                 { id:'watch',    name:'Watch',    blurb:'Keeps the party’s nerve.',          fx:{ strain:-0.05 },            skill:'beam',    alt:{ strain:-0.12 } },
                 { id:'ember',    name:'Ember',    blurb:'Fire as a weapon.',                 fx:{ atk:0.07 },                skill:'flare',   alt:{ atk:0.15 } } ],
  chaplain:    [ { id:'comfort',  name:'Comfort',  blurb:'A calm the whole party feels.',     fx:{ strain:-0.03, party:true },skill:'vigil',   alt:{ strain:-0.06, party:true } },
                 { id:'mending',  name:'Mending',  blurb:'Hands that close wounds.',          fx:{ hp:0.06 },                 skill:'mend',    alt:{ hp:0.15 } },
                 { id:'scholar',  name:'Scholar',  blurb:'Learns from every room.',           fx:{ xp:0.06 },                 skill:'bless',   alt:{ xp:0.15 } } ],
  gunner:      [ { id:'marksman', name:'Marksman', blurb:'Every shot counts.',                fx:{ atk:0.07 },                skill:'scatter', alt:{ atk:0.15 } },
                 { id:'sapper',   name:'Sapper',   blurb:'Powder and patience.',              fx:{ hp:0.04, guard:-0.03 },    skill:'powder',  alt:{ hp:0.12 } },
                 { id:'scrapper', name:'Scrapper', blurb:'Nothing useful is left behind.',    fx:{ loot:0.06 },               skill:'tinker',  alt:{ loot:0.15 } } ],
  diver:       [ { id:'deep',     name:'Deep',     blurb:'At ease in the black water.',       fx:{ strain:-0.05 },            skill:'breath',  alt:{ strain:-0.12 } },
                 { id:'treasure', name:'Treasure', blurb:'Comes up with something every time.',fx:{ loot:0.06 },              skill:'pearl',   alt:{ loot:0.15 } },
                 { id:'current',  name:'Current',  blurb:'Fights with the tide behind them.',  fx:{ atk:0.06 },                skill:'undertow',alt:{ atk:0.15 } } ],
  warden:      [ { id:'bulwark',  name:'Bulwark',  blurb:'A wall with a pulse.',              fx:{ guard:-0.05 },             skill:'shield',  alt:{ guard:-0.1 } },
                 { id:'steadfast',name:'Steadfast',blurb:'Stays standing.',                   fx:{ hp:0.07 },                 skill:'hold',    alt:{ hp:0.15 } },
                 { id:'keeper',   name:'Keeper',   blurb:'Brings everyone home.',             fx:{ strain:-0.03, party:true },skill:'rounds',  alt:{ strain:-0.06, party:true } } ],
};

// Retired perk choices (replaced by TREES). Kept so the content check and old notes still make sense; nothing reads them.
// Perk choices: at levels 5, 10 and 20 each hero picks one of two for their class. Same effect keys as quirks.
// A pick can be changed at home for coins (PERK_RETHINK coins x level). Never rename a class key or reorder a tier.
const PERK_LEVELS = [5, 10, 20];
const PERK_RETHINK = 40;
const PERKS = {
  harpooner: [
    [{ name:'Braced stance', guard:-0.12 }, { name:'Long reach', atk:0.12 }],
    [{ name:'Old scars', hp:0.18 }, { name:'Tide hunter', atk:0.30, where:['cove','wreck','shore'] }],
    [{ name:'Unmoved', guard:-0.20, hp:0.10 }, { name:'Whaler’s fury', atk:0.30, strain:0.05 }],
  ],
  lamplighter: [
    [{ name:'Trimmed wicks', oil:-0.15, party:true }, { name:'Bright eyes', loot:0.15 }],
    [{ name:'Steady flame', strain:-0.08, party:true }, { name:'Lamp-black', atk:0.20 }],
    [{ name:'Never dark', oil:-0.20, strain:-0.05, party:true }, { name:'Beacon heart', loot:0.30 }],
  ],
  chaplain: [
    [{ name:'Litany', strain:-0.06, party:true }, { name:'Firm hand', hp:0.15 }],
    [{ name:'Calm waters', strain:-0.10, party:true, where:['cove','wreck','shore','marsh'] }, { name:'Penitent', atk:0.25, strain:0.05 }],
    [{ name:'Benediction', strain:-0.10, party:true }, { name:'Shepherd', xp:0.30 }],
  ],
  gunner: [
    [{ name:'Overcharged', atk:0.15, strain:0.05 }, { name:'Careful aim', atk:0.08, loot:0.05 }],
    [{ name:'Scrap salvager', loot:0.20, where:['wreck','ruin'] }, { name:'Rapid fire', atk:0.20 }],
    [{ name:'Big bore', atk:0.35, hp:-0.10 }, { name:'Clockwork sights', atk:0.20, xp:0.20 }],
  ],
  diver: [
    [{ name:'Deep lungs', hp:0.12 }, { name:'Pearl eye', loot:0.15, where:['cove','wreck'] }],
    [{ name:'Cold blood', strain:-0.15 }, { name:'Knife work', atk:0.20 }],
    [{ name:'Black water', atk:0.30, strain:-0.10, where:['cove','wreck','shore'] }, { name:'Salvage master', loot:0.30 }],
  ],
  warden: [
    [{ name:'Shield wall', guard:-0.10 }, { name:'Old drills', atk:0.10, hp:0.05 }],
    [{ name:'Night rounds', strain:-0.10, oil:-0.05, party:true }, { name:'Iron hide', hp:0.20 }],
    [{ name:'Unbroken', guard:-0.25 }, { name:'Veteran', atk:0.15, xp:0.20 }],
  ],
};

const GOALS = [
  { id:'fishers',   text:'Put two villagers to work at the harbour',   reward:{ coins:40 } },
  { id:'first_run', text:'Send a party into the fog',                  reward:{ oil:10, ration:6 } },
  { id:'collect',   text:'Welcome a party home',                       reward:{ coins:60 } },
  { id:'press',     text:'Put a villager on the oil press',            reward:{ fish:40 } },
  { id:'clear3',    text:'Clear 3 tiles of the chart',                 reward:{ coins:150, wood:60 } },
  { id:'lamp2',     text:'Raise the lamp to the brass burner',         reward:{ coins:200 } },
  { id:'hut',       text:'Clear the Old Signal Hut',                   reward:{ stone:60 } },
  { id:'gear1',     text:'Forge iron-shod weapons at the workshop',    reward:{ coins:150 } },
  { id:'quarry',    text:'Clear Quarry Ledge',                         reward:{ coins:200 } },
  { id:'beacon1',   text:'Defeat the Bell-Ringer and light the Chapel beacon', reward:{ essence:5, relic:1 } },
  { id:'storm1',    text:'Hold the town through a storm night',        reward:{ coins:500, brass:10 } },
  { id:'clear15',   text:'Clear 15 tiles of the chart',                reward:{ essence:15 } },
  { id:'beacon2',   text:'Defeat the Drowned Warden and light the Crypt beacon', reward:{ relic:2, essence:20 } },
  { id:'lamp5',     text:'Fit the clockwork rotator',                  reward:{ relic:2 } },
  { id:'beacon3',   text:'Light the beacon on the Great Rib',          reward:{ relic:4 } },
  { id:'heart',     text:'Clear the Heart of the Fog',                 reward:{ relic:10 } },
  { id:'star3',     text:'Raise any tile to three mastery stars',      reward:{ essence:10 } },
  { id:'bounty5',   text:'Claim 5 bounties from the board',            reward:{ relic:2 } },
  { id:'stars50',   text:'Earn 50 mastery stars across the chart',     reward:{ relic:4, essence:30 } },
  { id:'deep1',     text:'Go down into the Deep fog and clear depth 1', reward:{ essence:20 } },
  { id:'deepkit',   text:'Buy a deep kit',                             reward:{ glass:40 } },
  { id:'deep5',     text:'Bring down the guardian of depth 5',         reward:{ relic:6 } },
  { id:'deep10',    text:'Reach depth 10 of the Deep fog',             reward:{ relic:10, essence:60 } },
];

// The Deep fog: endless depths past the Heart of the Fog, opened by clearing it. Depth n is danger d0 + n × dStep (half a step a depth)
// with rooms + floor(n / roomsEvery) rooms (at most roomsMax), each `room` seconds long, so runs stay a few hours
// however deep. Every `bossEvery` depths a guardian waits (names cycle). The type cycles too, for its loot.
// First clear of a depth: essence × n essence and coins, and a relic at each guardian. The deep kit is the late
// sink for coins and stores: each level makes keepers `per` stronger in the deep only. Coins cost `grow` times more
// each level, the stores (`mats`) only `matGrow` times more, so they stay under the store caps for longer.
const DEEP = {
  opens:'fog_heart', d0:13, dStep:0.5, rooms:6, roomsEvery:5, roomsMax:10, room:30 * 60, bossEvery:5, essence:4,
  types:['wreck', 'cave', 'ruin', 'marsh', 'chapel', 'cove', 'cliff', 'shore'],
  guardians:['the Lantern Eater', 'Old Mother Brine', 'the Grey Choir', 'the Hollow Captain', 'the Thing Below the Bell', 'the Pale Tide'],
  kit:{ name:'Deep kit', per:0.1, grow:1.3, base:{ coins:20000 }, matGrow:1.15, mats:{ brass:60, glass:40, oil:100 } },
};

// Tile mastery. Every clear of a tile counts toward its stars: stars[i] is the clears needed for star i + 1,
// so the first clear is star I. Each star on a tile: loot there +loot, strain taken there −strain.
// At five stars, runs there take `quick` less time. Stars across the whole chart reach milestones with
// lasting bonuses; milestone fx use the Keeper's chart keys (see CHART) and add to them.
const MASTERY = {
  stars:[1, 3, 6, 10, 15], loot:0.08, strain:0.04, quick:0.2,
  milestones:[
    { at:10,  name:'Known waters',     fx:{ xp:0.05 },               text:'5% more experience.' },
    { at:20,  name:'Worn paths',       fx:{ oil:0.05 },              text:'Parties burn 5% less oil.' },
    { at:35,  name:'Every cove by name', fx:{ loot:0.06 },           text:'6% more loot everywhere.' },
    { at:50,  name:'Old hands',        fx:{ strain:0.05 },           text:'Heroes take 5% less strain.' },
    { at:70,  name:'Tide tables',      fx:{ trinket:0.03 },          text:'Trinkets turn up 3% more often.' },
    { at:95,  name:'Harbour lore',     fx:{ power:0.05 },            text:'Every hero 5% stronger.' },
    { at:125, name:'Fog-wise',         fx:{ essence:0.15 },          text:'15% more fog essence.' },
    { at:160, name:'The coast remembers', fx:{ loot:0.1, xp:0.1 },   text:'10% more loot and experience.' },
    { at:195, name:'Keeper of the coast', fx:{ power:0.1 },          text:'Every hero another 10% stronger.' },
  ],
};

// The bounty board. Up to `slots` bounties are posted at once: `first` when the board opens (after `opens`
// tiles are charted), then one more every `every` seconds while there's room. Each stays `lasts` seconds;
// one that runs out simply comes down, nothing is lost. Rewards scale with the danger the bounty asks for:
// coins = coins × d^grow × pay, essence from danger `essenceAt` up, and some carry a relic or a trinket.
const BOUNTY = { slots:3, first:2, every:3 * 3600, lasts:12 * 3600, opens:3, coins:40, grow:1.6, essenceAt:4, essence:0.8, relic:0.15, relicAt:6, trinket:0.2 };
// Kinds of bounty. text fills in {n} {times} (once, twice, 3 times) {type} {tile} {res} {d}. n: the range asked for (bring: runs' worth of loot).
// d: how deep it asks, from the deepest danger cleared (best) plus this offset.
const BOUNTIES = {
  type:  { text:'Clear {type} tiles {times}',                         n:[2, 3], pay:1,   tip:'Any {type} tile counts.' },
  tile:  { text:'Clear {tile} {times}',                           n:[2, 3], pay:1.1, tip:'Each clear also counts toward its mastery stars.' },
  bring: { text:'Bring home {n} {res}',                                  n:[2, 3], pay:1,   tip:'From any run, cleared or not.' },
  deep:  { text:'Clear a tile of danger {d} or more',                    n:[1, 1], pay:1.4, d:0, tip:'Your deepest charted waters.' },
  bold:  { text:'Clear a tile of danger {d} or more on Bold orders',     n:[1, 1], pay:1.6, d:-1, tip:'Bold is riskier but richer. Pick it in the planner.' },
  calm:  { text:'Clear a tile of danger {d} or more with nobody above 50 strain', n:[1, 1], pay:1.4, d:-2, tip:'Rested heroes, rations and a chaplain help.' },
};
