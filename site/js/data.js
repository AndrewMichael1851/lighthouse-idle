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
  harpooner:  { name:'Harpooner',     line:'front', hp:60, atk:7, portrait:'harpoon', perk:'Takes the first hit in each fight.', blurb:'Steady on slick rocks, never far from the water.' },
  lamplighter:{ name:'Lamplighter',   line:'back',  hp:40, atk:4, portrait:'lamp',    perk:'The party burns 30% less oil.', blurb:'Keeps the lantern lit when the dark leans in.' },
  chaplain:   { name:'Chaplain',      line:'back',  hp:42, atk:4, portrait:'hood',    perk:'Party strain gains are 20% lower.', blurb:'Calm words and a steady hand on the shoulder.' },
  gunner:     { name:'Tinker-gunner', line:'back',  hp:38, atk:9, portrait:'goggle',  perk:'Hits hardest of all.', blurb:'Built the gun herself. Mostly trusts it.' },
  diver:      { name:'Diver',         line:'front', hp:55, atk:6, portrait:'diver',   perk:'Finds 25% more loot in coves and wrecks.', blurb:'Has been under the black water and came back up.', unlock:'black_water' },
  warden:     { name:'Warden',        line:'front', hp:75, atk:5, portrait:'warden',  perk:'Heroes beside them take 15% less damage.', blurb:'An old wall guard who still walks the rounds.', unlock:'tidal_crypt' },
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

// Hero skills: each hero rolls one of their class's skills when hired and picks a second at level SKILL_SECOND.
// Quirk keys (atk, guard, oil with party) work as on quirks. Other keys are run triggers the engine reads:
// pin (foe loses its first blow), opener (free hit, x attack), volley (guardian opener, x attack), powder (one fight a run ends at once),
// scatter (party attack bonus, first round), flare (dark rooms lit a run), rally (strain off after a won fight), trap (trap spotting),
// vigil (extra camp strain off), campheal, mend (heal after fights), calm (once a run, strain off at 60+), bless (party experience),
// find (find rooms), pearl (coins in finds), tinker (salvage and brass), dredge (first trap becomes a find), breath (no dark strain, self),
// undertow (foe health in coves and wrecks), hold (once a run, no knock-down), shield (back line damage), home (strain off at the end).
const SKILL_SECOND = 10;
const SKILLS = {
  pin:      { cls:'harpooner',   name:'Pin',            text:'Pins the foe as each fight starts: it loses its first blow.', pin:1 },
  opener:   { cls:'harpooner',   name:'Opening throw',  text:'Opens each fight with a free throw worth one and a half blows.', opener:1.5 },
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
  shield:   { cls:'warden',      name:'Shield wall',    text:'The back line takes 20% less damage.', shield:0.2 },
  rounds:   { cls:'warden',      name:'Night rounds',   text:'Everyone comes home with 10 less strain.', home:10 },
  watch:    { cls:'warden',      name:'Watch the camp', text:'Camps heal everyone 25% more.', campheal:0.25 },
};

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
