// Brasswick Light: game data. Add items, skills, actions, modules and zones here.
// Everything else reads from these tables, so new content needs no engine changes.

// 8x8 pixel shapes for item icons. a = main colour, b = dark outline, c = highlight.
const SHAPES = {
  ore:   ['........','..bbb...','.baaab..','baacaab.','baaaaabb','.baaaab.','..bbbb..','........'],
  ingot: ['........','........','..cccc..','.caaaab.','baaaaab.','bbbbbbb.','........','........'],
  fish:  ['........','........','.bbb..b.','baacbbb.','baaaabb.','.bbb..b.','........','........'],
  log:   ['........','.bbbbbb.','baaaaacb','bcaaaaab','baaaaacb','.bbbbbb.','........','........'],
  leaf:  ['....b...','...bab..','..bacab.','..baab..','.bacab..','.baab...','..bb....','.b......'],
  gem:   ['........','..bbbb..','.bccaab.','baaaaaab','.baaaab.','..baab..','...bb...','........'],
  pile:  ['........','........','...bb...','..baab..','.bacaab.','baaaaaab','bbbbbbbb','........'],
  scrap: ['........','.bb..bb.','baab.bab','bacbbaab','.baaacb.','.bab.bb.','..b.....','........'],
  orb:   ['........','..bbbb..','.bccaab.','.bcaaab.','.baaaab.','.baaaab.','..bbbb..','........'],
  blob:  ['........','...bbb..','.bbaaab.','baacaaab','baaaaab.','.baaab..','..bbb...','........'],
  ball:  ['........','........','..bbbb..','.bcaaab.','.baaaab.','.baaaab.','..bbbb..','........'],
  pane:  ['........','.bbbbbb.','.bccaab.','.bcaaab.','.baaaab.','.baaaab.','.bbbbbb.','........'],
  lens:  ['........','..bbbb..','.bcccab.','bccaaaab','bcaaaaab','.baaaab.','..bbbb..','........'],
  flask: ['...bb...','...bb...','..bccb..','.baaaab.','baacaaab','baaaaaab','.bbbbbb.','........'],
  coil:  ['........','.bbbbbb.','.aaaaaa.','.bbbbbb.','.aaaaaa.','.bbbbbb.','.aaaaaa.','........'],
  gear:  ['...bb...','.bbaabb.','.baccab.','bacbbcab','bacbbaab','.baaaab.','.bbaabb.','...bb...'],
  core:  ['.bbbbbb.','baaaaaab','bacbbcab','babccbab','babccbab','bacbbcab','baaaaaab','.bbbbbb.'],
  coin:  ['........','..bbbb..','.bccaab.','bcaccaab','bcaccaab','.baaaab.','..bbbb..','........'],
  lamp:  ['...bb...','..bccb..','.bcaacb.','.baaaab.','.baaaab.','..bbbb..','.bbbbbb.','........'],
  cannon:['........','........','.bbbbbbb','baaaaaac','baaaaaab','.bbbbbbb','.bb..bb.','........'],
  hull:  ['bbbbbbbb','baacaaab','bbbbbbbb','baaacaab','bbbbbbbb','baacaaab','bbbbbbbb','........'],
};

const ITEMS = {};
function it(id, name, val, shape, col) { ITEMS[id] = { id, name, val, shape, col }; }
// Beachcombing
it('sand','Sand',1,'pile','#d8c48a'); it('driftwood','Driftwood',2,'log','#8a6a48');
it('kelp','Kelp',3,'leaf','#3f8a55'); it('seaglass','Sea glass',6,'gem','#7fd6c8');
it('brass_scrap','Brass scrap',10,'scrap','#c9a040'); it('ambergris','Ambergris',30,'blob','#b9a27a');
it('storm_pearl','Storm pearl',60,'orb','#cfe3ff'); it('ironwood','Ironwood timber',45,'log','#5a463c');
it('abyss_amber','Abyssal amber',120,'gem','#e08a2a');
// Fishing
it('sprat','Sprat',2,'fish','#9fb6c8'); it('mackerel','Mackerel',6,'fish','#4f8fb0');
it('eel','Conger eel',12,'fish','#7a8a4a'); it('cod','Cod',20,'fish','#b0a080');
it('lanternfish','Lanternfish',35,'fish','#5ac8ff'); it('swordfish','Swordfish',60,'fish','#7090c0');
it('lev_eel','Leviathan eel',130,'fish','#5a6fb0');
// Mining
it('stone','Stone',1,'ore','#8a8f99'); it('copper_ore','Copper ore',3,'ore','#c4703a');
it('tin_ore','Tin ore',3,'ore','#b8c0c8'); it('coal','Coal',5,'ore','#45454f');
it('iron_ore','Iron ore',9,'ore','#9a6050'); it('quartz','Quartz',16,'gem','#e8e8f4');
it('silver_ore','Silver ore',22,'ore','#d0d8e0'); it('cobalt_ore','Cobalt ore',40,'ore','#3a5ad0');
it('storm_crystal','Storm crystal',90,'gem','#9a6aff');
// Smelting
it('copper_ingot','Copper ingot',8,'ingot','#d9824a'); it('bronze_ingot','Bronze ingot',16,'ingot','#c08a40');
it('iron_ingot','Iron ingot',28,'ingot','#9aa0a8'); it('steel_ingot','Steel ingot',55,'ingot','#c8d0d8');
it('silver_ingot','Silver ingot',65,'ingot','#eef2f6'); it('cobalt_ingot','Cobalt ingot',120,'ingot','#4a6aff');
it('stormsteel','Stormsteel ingot',300,'ingot','#a07aff'); it('cannonball','Cannonball',1,'ball','#5a5a66');
// Glassblowing
it('glass_pane','Glass pane',6,'pane','#a8e0f0'); it('lens','Lens',25,'lens','#bff0ff');
it('chimney','Lamp chimney',35,'flask','#d8f4ff'); it('prism','Prism',70,'gem','#ffffff');
it('mirror','Silvered mirror',110,'pane','#e0e8f0'); it('fresnel','Fresnel lens',400,'lens','#ffe8a0');
it('storm_lens','Storm lens',1200,'lens','#c0a0ff');
// Oilworks
it('lamp_oil','Lamp oil',4,'flask','#e8c050'); it('tar','Tar',6,'flask','#3a3028');
it('glow_essence','Glow essence',60,'flask','#60f0ff'); it('lubricant','Ambergris lubricant',70,'flask','#d0b070');
it('abyss_fuel','Abyss fuel',350,'flask','#8040ff');
// Tinkering
it('copper_wire','Copper wire',6,'coil','#d9824a'); it('bronze_gear','Bronze gear',40,'gear','#c08a40');
it('spring','Spring',30,'coil','#aab0bb'); it('brass_fitting','Brass fitting',35,'scrap','#e0b040');
it('iron_gear','Iron gear',70,'gear','#9aa0a8'); it('steel_gear','Steel gear',140,'gear','#c8d0d8');
it('clock_core','Clockwork core',500,'core','#e0b050'); it('cobalt_mech','Cobalt mechanism',1200,'core','#4a6aff');
it('storm_engine','Storm engine',4000,'core','#a07aff');
// Defense loot (only from defending the coast)
it('storm_shard','Storm shard',25,'gem','#7ab8ff'); it('kraken_ink','Kraken ink',80,'flask','#6a3a90');
it('storm_core','Storm core',400,'orb','#b080ff'); it('coins','Coins',1,'coin','#f0c040');

// Tower modules. type: lamp | cannon | gear | hull
const MODULES = {
  rusty_swivel:   { type:'cannon', name:'Rusty swivel gun', dmg:5,   int:1.0, range:55 },
  oil_lantern:    { type:'lamp', name:'Oil lantern',     dps:2,   range:35, reveal:1, oil:6 },
  brass_lamp:     { type:'lamp', name:'Brass lamp',      dps:5,   range:40, reveal:2, oil:8 },
  prism_lamp:     { type:'lamp', name:'Prism lamp',      dps:12,  range:45, reveal:3, oil:10 },
  mirror_beacon:  { type:'lamp', name:'Mirror beacon',   dps:28,  range:50, reveal:4, oil:12 },
  fresnel_beacon: { type:'lamp', name:'Fresnel beacon',  dps:60,  range:55, reveal:5, oil:14 },
  storm_beacon:   { type:'lamp', name:'Storm beacon',    dps:130, range:62, reveal:6, oil:16 },
  bronze_swivel:  { type:'cannon', name:'Bronze swivel',      dmg:9,   int:1.4, range:60 },
  iron_carronade: { type:'cannon', name:'Iron carronade',     dmg:24,  int:1.6, range:62 },
  steel_longgun:  { type:'cannon', name:'Steel long gun',     dmg:55,  int:1.8, range:80 },
  repeater:       { type:'cannon', name:'Clockwork repeater', dmg:48,  int:0.8, range:70 },
  cobalt_mortar:  { type:'cannon', name:'Cobalt mortar',      dmg:190, int:2.4, range:85, splash:12 },
  storm_cannon:   { type:'cannon', name:'Storm cannon',       dmg:480, int:1.4, range:90 },
  bronze_gearbox: { type:'gear', name:'Bronze gearbox',  rate:0.10, regen:0 },
  iron_governor:  { type:'gear', name:'Iron governor',   rate:0.20, regen:1 },
  steel_regulator:{ type:'gear', name:'Steel regulator', rate:0.32, regen:3 },
  clock_heart:    { type:'gear', name:'Clockwork heart', rate:0.46, regen:7 },
  storm_dynamo:   { type:'gear', name:'Storm dynamo',    rate:0.65, regen:15 },
  stone_footing:  { type:'hull', name:'Stone footing',   hp:40,   armor:0 },
  tarred_planks:  { type:'hull', name:'Tarred planking', hp:100,  armor:1 },
  iron_plating:   { type:'hull', name:'Iron plating',    hp:220,  armor:3 },
  steel_plating:  { type:'hull', name:'Steel plating',   hp:450,  armor:7 },
  cobalt_bulwark: { type:'hull', name:'Cobalt bulwark',  hp:900,  armor:15 },
  storm_hull:     { type:'hull', name:'Stormsteel hull', hp:1800, armor:30 },
};
const MOD_COL = { lamp:'#ffd86b', cannon:'#8a8f99', gear:'#c08a40', hull:'#7a6a5a' };
for (const [id, m] of Object.entries(MODULES)) {
  const tier = Object.values(MODULES).filter(x => x.type === m.type).indexOf(m);
  ITEMS[id] = { id, name: m.name, val: Math.round(30 * Math.pow(3.2, tier)), shape: m.type, col: MOD_COL[m.type], mod: true };
}

// Skills. Gathering actions need no inputs. a(id, name, level, seconds, xp, inputs, outputs)
function a(id, name, lv, t, xp, inp, out) { return { id, name, lv, t, xp, inp: inp || {}, out: out || { [id]: 1 } }; }
const SKILLS = [
  { id:'beach', name:'Beachcombing', noun:'rake', col:'#d8c48a', icon:'pile', blurb:'Search the storm-tossed shore for anything the sea gives up.', acts:[
    a('sand','Sand',1,2.5,4), a('driftwood','Driftwood',1,3,5), a('kelp','Kelp',5,3.5,8),
    a('seaglass','Sea glass',12,4,14), a('brass_scrap','Brass scrap',20,5,22), a('ambergris','Ambergris',35,7,45),
    a('storm_pearl','Storm pearl',50,9,80), a('ironwood','Ironwood timber',65,8,100), a('abyss_amber','Abyssal amber',80,12,180) ]},
  { id:'fish', name:'Fishing', noun:'rod', col:'#4f8fb0', icon:'fish', blurb:'Cast from the harbour wall and the old pier.', acts:[
    a('sprat','Sprat',1,3,6), a('mackerel','Mackerel',10,4,14), a('eel','Conger eel',22,5,28), a('cod','Cod',35,6,45),
    a('lanternfish','Lanternfish',48,7,70), a('swordfish','Swordfish',62,9,110), a('lev_eel','Leviathan eel',78,12,180) ]},
  { id:'mine', name:'Mining', noun:'pick', col:'#9a6050', icon:'ore', blurb:'Dig into the cliffs beneath the lighthouse.', acts:[
    a('stone','Stone',1,3,5), a('copper_ore','Copper ore',1,3.5,7), a('tin_ore','Tin ore',5,3.5,9), a('coal','Coal',15,4.5,16),
    a('iron_ore','Iron ore',25,5,26), a('quartz','Quartz',35,6,38), a('silver_ore','Silver ore',45,7,55),
    a('cobalt_ore','Cobalt ore',60,9,85), a('storm_crystal','Storm crystal',75,11,140) ]},
  { id:'smelt', name:'Smelting', noun:'furnace', col:'#d9824a', icon:'ingot', blurb:'Melt ore into metal at the harbour foundry.', acts:[
    a('stone_shot','Stone shot',1,2.5,4,{stone:2},{cannonball:3}), a('copper_ingot','Copper ingot',1,3,8,{copper_ore:1}), a('bronze_ingot','Bronze ingot',8,3.5,14,{copper_ore:1,tin_ore:1}),
    a('bronze_shot','Bronze shot',10,3,12,{bronze_ingot:1},{cannonball:6}), a('iron_ingot','Iron ingot',20,4,25,{iron_ore:2,coal:1}),
    a('iron_shot','Iron shot',22,3,18,{iron_ingot:1},{cannonball:14}), a('steel_ingot','Steel ingot',35,5,40,{iron_ingot:1,coal:2}),
    a('silver_ingot','Silver ingot',45,5,55,{silver_ore:2,coal:1}), a('cobalt_ingot','Cobalt ingot',60,6,80,{cobalt_ore:2,coal:2}),
    a('stormsteel','Stormsteel ingot',75,8,130,{steel_ingot:1,storm_crystal:1,coal:2}) ]},
  { id:'tinker', name:'Tinkering', noun:'bench', col:'#c08a40', icon:'gear', blurb:'Cut, wind and file metal into clockwork parts.', acts:[
    a('copper_wire','Copper wire',1,3,8,{copper_ingot:1},{copper_wire:2}), a('bronze_gear','Bronze gear',6,4,14,{bronze_ingot:2}),
    a('spring','Spring',14,4,20,{iron_ingot:1,copper_wire:1},{spring:2}), a('brass_fitting','Brass fitting',18,4,24,{brass_scrap:2,copper_wire:1}),
    a('iron_gear','Iron gear',24,5,30,{iron_ingot:2,tar:1}), a('steel_gear','Steel gear',38,6,46,{steel_ingot:2,lubricant:1}),
    a('clock_core','Clockwork core',50,8,70,{steel_gear:2,spring:3,silver_ingot:1}),
    a('cobalt_mech','Cobalt mechanism',64,10,100,{cobalt_ingot:2,clock_core:1,lubricant:1}),
    a('storm_engine','Storm engine',80,14,160,{stormsteel:2,cobalt_mech:1,abyss_fuel:1}) ]},
  { id:'glass', name:'Glassblowing', noun:'pipe', col:'#a8e0f0', icon:'lens', blurb:'Blow panes, lenses and prisms for the lamp room.', acts:[
    a('glass_pane','Glass pane',1,3,8,{sand:2,driftwood:1}), a('lens','Lens',12,4,18,{glass_pane:2,seaglass:1}),
    a('chimney','Lamp chimney',20,4.5,26,{glass_pane:3,coal:1}), a('prism','Prism',35,5,42,{quartz:1,glass_pane:2,coal:1}),
    a('mirror','Silvered mirror',48,6,62,{silver_ingot:1,glass_pane:2}), a('fresnel','Fresnel lens',62,9,95,{prism:3,lens:2,brass_fitting:1}),
    a('storm_lens','Storm lens',78,12,150,{storm_crystal:1,fresnel:1,storm_pearl:1}) ]},
  { id:'oil', name:'Oilworks', noun:'press', col:'#e8c050', icon:'flask', blurb:'Render fish and kelp into fuel, tar and fine oils.', acts:[
    a('sprat_oil','Sprat oil',1,3,6,{sprat:2},{lamp_oil:1}), a('tar','Kelp tar',6,3.5,9,{kelp:2}),
    a('mack_oil','Mackerel oil',12,3.5,12,{mackerel:1},{lamp_oil:1}), a('eel_oil','Eel oil',24,4,22,{eel:1},{lamp_oil:2}),
    a('cod_oil','Cod liver oil',36,4.5,34,{cod:1},{lamp_oil:3}), a('lubricant','Ambergris lubricant',38,5,48,{ambergris:1,tar:1},{lubricant:2}),
    a('glow_essence','Glow essence',50,6,60,{lanternfish:1,lamp_oil:2}), a('sword_oil','Swordfish oil',64,6,90,{swordfish:1},{lamp_oil:6}),
    a('abyss_fuel','Abyss fuel',80,10,150,{lev_eel:1,glow_essence:1},{abyss_fuel:2}) ]},
  { id:'eng', name:'Engineering', noun:'crane', col:'#ffd86b', icon:'lamp', blurb:'Assemble lamps, cannons, gearworks and plating for the tower.', acts:[
    a('oil_lantern','Oil lantern',1,6,20,{glass_pane:2,copper_wire:1,lamp_oil:2}),
    a('stone_footing','Stone footing',3,6,20,{stone:10,driftwood:2}),
    a('bronze_swivel','Bronze swivel',5,8,30,{bronze_ingot:3,bronze_gear:1,driftwood:1}),
    a('bronze_gearbox','Bronze gearbox',10,8,35,{bronze_gear:3,copper_wire:2}),
    a('tarred_planks','Tarred planking',12,8,35,{driftwood:6,tar:3}),
    a('brass_lamp','Brass lamp',15,10,45,{lens:2,brass_fitting:1,bronze_gear:1}),
    a('iron_carronade','Iron carronade',22,10,60,{iron_ingot:4,iron_gear:1,spring:2}),
    a('iron_plating','Iron plating',26,10,60,{iron_ingot:5,tar:2}),
    a('iron_governor','Iron governor',28,10,70,{iron_gear:2,spring:3}),
    a('prism_lamp','Prism lamp',35,12,90,{prism:2,chimney:1,brass_fitting:2}),
    a('steel_longgun','Steel long gun',40,12,110,{steel_ingot:4,steel_gear:1,tar:2}),
    a('steel_plating','Steel plating',42,12,100,{steel_ingot:5,lubricant:1}),
    a('steel_regulator','Steel regulator',45,12,120,{steel_gear:2,lubricant:2,spring:2}),
    a('mirror_beacon','Mirror beacon',50,14,150,{mirror:2,clock_core:1,glow_essence:1}),
    a('repeater','Clockwork repeater',55,14,170,{steel_gear:3,clock_core:1,silver_ingot:2}),
    a('clock_heart','Clockwork heart',60,16,200,{clock_core:2,steel_gear:2}),
    a('cobalt_bulwark','Cobalt bulwark',62,16,180,{cobalt_ingot:5,ironwood:2}),
    a('fresnel_beacon','Fresnel beacon',65,18,240,{fresnel:1,cobalt_mech:1,glow_essence:2}),
    a('cobalt_mortar','Cobalt mortar',70,18,260,{cobalt_ingot:4,cobalt_mech:1,lubricant:2}),
    a('storm_dynamo','Storm dynamo',80,20,350,{storm_engine:1,cobalt_mech:2}),
    a('storm_hull','Stormsteel hull',80,20,320,{stormsteel:4,abyss_amber:2}),
    a('storm_beacon','Storm beacon',82,22,400,{storm_lens:1,storm_engine:1,abyss_fuel:2}),
    a('storm_cannon','Storm cannon',85,22,420,{stormsteel:3,storm_engine:1,storm_pearl:1}) ]},
];

// Tool upgrades, shared by every skill: each tier cuts action time by 6%.
const TOOL_TIERS = [
  { metal:'Copper', lv:5,  coins:60,     cost:{copper_ingot:10} },
  { metal:'Bronze', lv:20, coins:800,    cost:{bronze_ingot:20, bronze_gear:4} },
  { metal:'Iron',   lv:40, coins:8000,   cost:{iron_ingot:30, spring:8} },
  { metal:'Steel',  lv:60, coins:60000,  cost:{steel_ingot:30, steel_gear:6} },
  { metal:'Cobalt', lv:80, coins:400000, cost:{cobalt_ingot:30, clock_core:4} },
];

// Lighthouse floors. Each adds 60 HP and opens the slot named.
const FLOORS = [
  { name:'Foundation and lamp room', slot:null, coins:0, cost:{} },
  { name:'Storeroom', slot:'hull',  coins:100,    cost:{stone:60, driftwood:30} },
  { name:'Gun deck',  slot:'cannon',coins:600,    cost:{stone:40, bronze_ingot:20, storm_shard:5} },
  { name:'Gear loft', slot:'gear',  coins:2500,   cost:{stone:60, iron_ingot:20, storm_shard:15} },
  { name:'Upper battery', slot:'cannon', coins:9000, cost:{stone:80, steel_ingot:25, storm_shard:30} },
  { name:'Armoured gallery', slot:'hull', coins:30000, cost:{stone:100, silver_ingot:20, kraken_ink:10} },
  { name:'Clock chamber', slot:'gear', coins:90000, cost:{stone:120, cobalt_ingot:20, kraken_ink:25} },
  { name:'Storm crown', slot:'cannon', coins:250000, cost:{stone:150, stormsteel:15, storm_core:10} },
];

// Enemies. fog: needs a lamp with at least this reveal to be seen by cannons.
const ENEMIES = {
  wisp:    { name:'Spray wisp',      hp:10,   spd:8,  dmg:2,   armor:0,  fog:0, col:'#cfefff' },
  crab:    { name:'Shore crab',      hp:22,   spd:5,  dmg:4,   armor:1,  fog:0, col:'#d0503a' },
  wcrab:   { name:'Wreck crab',      hp:70,   spd:5,  dmg:10,  armor:4,  fog:0, col:'#8a5a3a' },
  sailor:  { name:'Drowned sailor',  hp:50,   spd:7,  dmg:8,   armor:1,  fog:0, col:'#6a9a8a' },
  wraith:  { name:'Fog wraith',      hp:140,  spd:9,  dmg:18,  armor:2,  fog:2, col:'#dde6ee' },
  mist_eel:{ name:'Mist eel',        hp:100,  spd:12, dmg:14,  armor:0,  fog:2, col:'#8ab0a0' },
  tentacle:{ name:'Kraken tentacle', hp:600,  spd:3,  dmg:45,  armor:12, fog:0, col:'#9a4ab0' },
  ink:     { name:'Ink spawn',       hp:200,  spd:10, dmg:25,  armor:3,  fog:3, col:'#3a2050' },
  storm_el:{ name:'Storm elemental', hp:1600, spd:6,  dmg:90,  armor:20, fog:4, col:'#a0c8ff' },
  ghost:   { name:'Ghost ship',      hp:4000, spd:3,  dmg:160, armor:30, fog:5, col:'#c8d8e0' },
};

// Coastal zones. Clear wave 10 to open the next one. loot: [item, chance, amount]
const ZONES = [
  { id:'gull', name:'Gull Rocks', blurb:'Spray and shore crabs. A rusty gun will do.', foes:['wisp','crab'], coin:3,
    loot:[['driftwood',.6,4],['copper_ore',.5,3],['brass_scrap',.3,1],['storm_shard',.15,1]] },
  { id:'cove', name:"Wreckers' Cove", blurb:'Armoured crabs crawl from the wrecks.', foes:['wcrab','sailor'], coin:10,
    loot:[['brass_scrap',.6,2],['iron_ore',.5,4],['seaglass',.4,2],['ambergris',.1,1],['storm_shard',.35,1]] },
  { id:'fog', name:'The Fogbank', blurb:'You cannot shoot what your lamp cannot show.', foes:['wraith','mist_eel'], coin:30,
    loot:[['quartz',.5,2],['glow_essence',.2,1],['storm_pearl',.1,1],['storm_shard',.6,2]] },
  { id:'kraken', name:'Kraken Shelf', blurb:'Heavy tentacles and ink that swallows light.', foes:['tentacle','ink'], coin:90,
    loot:[['kraken_ink',.45,1],['cobalt_ore',.5,3],['abyss_amber',.1,1],['storm_shard',.6,3]] },
  { id:'tempest', name:'Tempest Eye', blurb:'Storm elementals and the ships that never came home.', foes:['storm_el','ghost'], coin:280,
    loot:[['storm_crystal',.5,2],['storm_core',.3,1],['kraken_ink',.4,2],['storm_shard',.7,4]] },
];
