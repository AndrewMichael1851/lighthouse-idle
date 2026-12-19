// Content check (run by `npm run build` and CI). Loads the game tables from site/js/data.js and fails
// with a list of problems when something names a resource, tile or class that does not exist, the chart
// has holes or unreachable tiles, numbers are out of range, or the service worker caches a missing file.
// Same idea as the design check in the portfolio site and AEC Showbook: catch mistakes before they deploy.
import { readFileSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import vm from 'node:vm'

const site = new URL('../site/', import.meta.url).pathname
const problems = []
const bad = (msg) => problems.push(msg)

// data.js is a plain browser script with top-level consts; run it in a sandbox and read the tables back.
const ctx = vm.createContext({})
vm.runInContext(readFileSync(join(site, 'js/data.js'), 'utf8') + '\n;globalThis.__t = { DEEP, MASTERY, BOUNTY, BOUNTIES, RES, BUILDINGS, CLASSES, FIRST_NAMES, LAST_NAMES, QUIRKS, TYPES, LIGHTHOUSE, TILES, LAMP, GEAR, DEFENSES, STORM, GOALS, TRINKETS, TRINKET_DROP, LINES, PERKS, PERK_LEVELS, STORE, PROJECTS, PROJECT_BUILD, ORDERS, RUN_RISK, STATS, STAT_RULES, STAT_LEAN, SKILLS, SKILL_SECOND, SKILL_LEARN, LOADOUT, RANK, SILHOUETTES, SIL_PICK, FOE_SIL, FOE_SIL_MATCH, SIL_FRAME, TIPS, ROOM_KINDS, CHART, TREE, TREES };', ctx, { filename: 'site/js/data.js' })
const { DEEP, MASTERY, BOUNTY, BOUNTIES, RES, BUILDINGS, CLASSES, FIRST_NAMES, LAST_NAMES, QUIRKS, TYPES, LIGHTHOUSE, TILES, LAMP, GEAR, DEFENSES, STORM, GOALS, TRINKETS, TRINKET_DROP, LINES, PERKS, PERK_LEVELS, STORE, PROJECTS, PROJECT_BUILD, ORDERS, RUN_RISK, STATS, STAT_RULES, STAT_LEAN, SKILLS, SKILL_SECOND, SKILL_LEARN, LOADOUT, RANK, SILHOUETTES, SIL_PICK, FOE_SIL, FOE_SIL_MATCH, SIL_FRAME, TIPS, ROOM_KINDS, CHART, TREE, TREES } = ctx.__t

const res = (id, where) => { if (!RES[id]) bad(`${where}: unknown resource "${id}"`) }
const costs = (c, where) => { for (const [id, n] of Object.entries(c || {})) { res(id, where); if (!(n >= 0)) bad(`${where}: amount of ${id} must be 0 or more`) } }
const tileIds = new Set(TILES.map((t) => t.id))
const icon = (s, where) => { if (typeof s !== 'string' || !/^<(path|circle|rect|ellipse)/.test(s)) bad(`${where}: icon should be SVG shapes`) }

for (const [id, r] of Object.entries(RES)) { if (!r.name) bad(`RES.${id}: no name`); if (!(r.val >= 0)) bad(`RES.${id}: val must be 0 or more`); icon(r.icon, `RES.${id}`); if (!['raw', 'made', 'supply', 'rare'].includes(r.kind)) bad(`RES.${id}: kind "${r.kind}"`) }
for (const k of ['oil', 'ration', 'bandage', 'tonic', 'coins', 'relic', 'essence']) if (!RES[k]) bad(`RES: the engine needs "${k}"`)

const bIds = new Set()
for (const b of BUILDINGS) {
  if (bIds.has(b.id)) bad(`BUILDINGS: duplicate id "${b.id}"`)
  bIds.add(b.id)
  if (!b.name || !b.blurb) bad(`BUILDINGS.${b.id}: needs a name and blurb`)
  if (b.unlock && !tileIds.has(b.unlock)) bad(`BUILDINGS.${b.id}: unlock tile "${b.unlock}" does not exist`)
  costs(b.base, `BUILDINGS.${b.id} cost`)
  if (!(b.grow > 1)) bad(`BUILDINGS.${b.id}: grow must be above 1`)
  if (b.make) { costs(b.make.in, `BUILDINGS.${b.id} inputs`); costs(b.make.out, `BUILDINGS.${b.id} outputs`); if (!(b.make.t > 0)) bad(`BUILDINGS.${b.id}: make.t must be above 0`); if (!b.slots) bad(`BUILDINGS.${b.id}: makes things but has no worker slots`); if (b.make.bonus) res(b.make.bonus[0], `BUILDINGS.${b.id} bonus`) }
}
for (const id of ['cottages', 'harbour', 'press', 'tavern', 'chapel', 'infirmary', 'workshop']) if (!bIds.has(id)) bad(`BUILDINGS: the engine needs "${id}"`)

for (const [id, c] of Object.entries(CLASSES)) {
  if (!['front', 'back'].includes(c.line)) bad(`CLASSES.${id}: line must be front or back`)
  if (!(c.hp > 0 && c.atk > 0)) bad(`CLASSES.${id}: hp and atk must be above 0`)
  if (c.unlock && !tileIds.has(c.unlock)) bad(`CLASSES.${id}: unlock tile "${c.unlock}" does not exist`)
  if (!c.name || !c.perk || !c.blurb || !c.portrait) bad(`CLASSES.${id}: needs name, perk, blurb and portrait`)
}
if (FIRST_NAMES.length < 10 || LAST_NAMES.length < 10) bad('Name lists are too short for recruits')
for (const [id, q] of Object.entries(QUIRKS)) { if (!q.name || typeof q.good !== 'boolean') bad(`QUIRKS.${id}: needs a name and good true/false`); for (const w of q.where || []) if (!TYPES[w]) bad(`QUIRKS.${id}: unknown tile type "${w}"`) }
for (const [id, t] of Object.entries(TYPES)) { costs(t.loot, `TYPES.${id} loot`); icon(t.icon, `TYPES.${id}`) }

// The chart: unique ids and places, inside the 5 by 8 grid, every tile reachable from the lighthouse.
const at = new Map()
for (const t of TILES) {
  if (!TYPES[t.type]) bad(`TILES.${t.id}: unknown type "${t.type}"`)
  if (!(t.x >= 0 && t.x <= 4 && t.y >= 0 && t.y <= 7)) bad(`TILES.${t.id}: outside the chart`)
  const k = `${t.x},${t.y}`
  if (at.has(k) || (t.x === LIGHTHOUSE.x && t.y === LIGHTHOUSE.y)) bad(`TILES.${t.id}: shares a square with another tile or the lighthouse`)
  at.set(k, t)
  if (!(t.d >= 1 && t.rooms >= 2 && t.rooms <= 12)) bad(`TILES.${t.id}: danger or rooms out of range`)
}
if (TILES.length !== tileIds.size) bad('TILES: duplicate ids')
const seen = new Set(), queue = TILES.filter((t) => t.y === 0)
while (queue.length) { const t = queue.shift(); if (seen.has(t.id)) continue; seen.add(t.id); for (const [dx, dy] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) { const n = at.get(`${t.x + dx},${t.y + dy}`); if (n) queue.push(n) } }
for (const t of TILES) if (!seen.has(t.id)) bad(`TILES.${t.id}: can never be reached`)
if (!TILES.some((t) => t.boss)) bad('TILES: there should be at least one guardian tile for a beacon')

LAMP.forEach((l, i) => { costs(l.cost, `LAMP[${i}]`); if (i && l.reach <= LAMP[i - 1].reach) bad(`LAMP[${i}]: reach should rise level by level`) })
for (const [k, g] of Object.entries(GEAR)) g.tiers.forEach((t, i) => costs(t.cost, `GEAR.${k}[${i}]`))
for (const [k, d] of Object.entries(DEFENSES)) costs(d.base, `DEFENSES.${k}`)
if (!tileIds.has(STORM.start)) bad(`STORM.start: unknown tile "${STORM.start}"`)
const gIds = new Set()
for (const g of GOALS) { if (gIds.has(g.id)) bad(`GOALS: duplicate id "${g.id}"`); gIds.add(g.id); costs(g.reward, `GOALS.${g.id} reward`) }
// Every goal needs a check in the engine.
const engine = readFileSync(join(site, 'js/game.js'), 'utf8')
const checks = engine.match(/const GOAL_DONE = \{([\s\S]*?)\n\};/)
for (const g of GOALS) if (!checks || !new RegExp(`\\b${g.id}:`).test(checks[1])) bad(`GOALS.${g.id}: no check in GOAL_DONE in game.js`)

// Service worker
const sw = readFileSync(join(site, 'sw.js'), 'utf8')
const files = sw.match(/const FILES = \[([\s\S]*?)\]/)
if (!/const CACHE = '[^']+'/.test(sw)) bad('site/sw.js: no CACHE name found')
if (!files) bad('site/sw.js: no FILES list found')
else for (const f of files[1].match(/'[^']*'/g).map((s) => s.slice(1, -1))) if (f !== './' && !existsSync(join(site, f))) bad(`site/sw.js: caches "${f}", which does not exist in site/`)

// Trinkets: known effect keys, valid ranks, tile types and guardian tiles; supplies explain themselves; lines exist.
const TKEYS = new Set(['name', 'rank', 'val', 'text', 'where', 'party', 'boss', 'atk', 'hp', 'strain', 'oil', 'loot', 'xp', 'guard'])
for (const [id, t] of Object.entries(TRINKETS)) {
  if (!t.name || !t.text || ![1, 2, 3].includes(t.rank) || !(t.val > 0)) bad(`TRINKETS.${id}: needs name, text, rank 1-3 and a value`)
  for (const k of Object.keys(t)) if (!TKEYS.has(k)) bad(`TRINKETS.${id}: unknown key "${k}"`)
  for (const w of t.where || []) if (!TYPES[w]) bad(`TRINKETS.${id}: unknown tile type "${w}"`)
  if ((t.rank === 3) !== !!t.boss) bad(`TRINKETS.${id}: storied trinkets (rank 3) and only they come from a guardian`)
  if (t.boss && !TILES.some(x => x.id === t.boss && x.boss)) bad(`TRINKETS.${id}: boss "${t.boss}" is not a guardian tile`)
}
if (!(TRINKET_DROP.base >= 0 && TRINKET_DROP.max <= 1)) bad('TRINKET_DROP: chances must be between 0 and 1')
for (const [id, r] of Object.entries(RES)) if (r.kind === 'supply' && !r.use) bad(`RES.${id}: supplies need a "use" line for the planner`)
for (const [id, c] of Object.entries(CLASSES)) if (!LINES[c.line]) bad(`CLASSES.${id}: line "${c.line}" is not in LINES`)

// Perks: every class has one tier per perk level, two options each, known keys only.
const PKEYS = new Set(['name', 'where', 'party', 'atk', 'hp', 'strain', 'oil', 'loot', 'xp', 'guard'])
for (const c of Object.keys(CLASSES)) {
  const t = PERKS[c]
  if (!t || t.length !== PERK_LEVELS.length) { bad(`PERKS.${c}: needs ${PERK_LEVELS.length} tiers`); continue }
  t.forEach((tier, i) => { if (tier.length !== 2) bad(`PERKS.${c}[${i}]: needs two options`); for (const P of tier) { if (!P.name) bad(`PERKS.${c}[${i}]: an option has no name`); for (const k of Object.keys(P)) if (!PKEYS.has(k)) bad(`PERKS.${c}[${i}] ${P.name}: unknown key "${k}"`); for (const w of P.where || []) if (!TYPES[w]) bad(`PERKS.${c}[${i}] ${P.name}: unknown tile type "${w}"`) } })
}

// Stores and projects: caps name real resources; projects have unique ids, real unlock tiles, costs and known effects.
for (const k of Object.keys(STORE.cap)) if (!RES[k]) bad(`STORE.cap: unknown resource "${k}"`)
if (!BUILDINGS.some(b => b.id === 'warehouse')) bad('BUILDINGS: the warehouse is needed for store caps')
const pids = new Set()
for (const p of PROJECTS) {
  if (pids.has(p.id)) bad(`PROJECTS: duplicate id "${p.id}"`); pids.add(p.id)
  if (p.unlock && !TILES.some(t => t.id === p.unlock)) bad(`PROJECTS.${p.id}: unknown unlock tile "${p.unlock}"`)
  for (const k of Object.keys(p.cost)) if (!RES[k]) bad(`PROJECTS.${p.id}: unknown cost resource "${k}"`)
  for (const k of Object.keys(p.fx)) if (!['make', 'storm', 'oil', 'xp', 'rest', 'quay', 'loot', 'power'].includes(k)) bad(`PROJECTS.${p.id}: unknown effect "${k}"`)
  const bt = p.build || PROJECT_BUILD; if (!(bt.t > 0 && bt.grow >= 1)) bad(`PROJECTS.${p.id}: build needs t > 0 and grow >= 1`)
  for (const b of Object.keys(p.fx.make || {})) if (!BUILDINGS.some(x => x.id === b && x.make)) bad(`PROJECTS.${p.id}: "${b}" is not a working building`)
}

// Run orders and risk: steady must exist (it is the default), numbers must be sane.
if (!ORDERS.steady) bad('ORDERS: needs a steady order (the default)')
for (const [k, o] of Object.entries(ORDERS)) {
  if (!o.name || !o.text) bad(`ORDERS.${k}: needs name and text`)
  if (!['one', 'half', 'last'].includes(o.downs)) bad(`ORDERS.${k}: downs must be one, half or last`)
  for (const f of ['dmg', 'retreat', 'strain', 'loot', 'xp', 'drop']) if (typeof o[f] !== 'number' || o[f] < 0) bad(`ORDERS.${k}: ${f} must be a number of 0 or more`)
}
for (const f of ['sigma', 'strain', 'walk', 'rounds', 'bossHp', 'bossRounds', 'foeHp', 'hpGrow', 'foeDmg', 'dmgGrow']) if (!(RUN_RISK[f] >= 0)) bad(`RUN_RISK.${f} must be a number`)
// Stats and skills: every class leans on real stats and has at least two skills to choose between.
for (const k of ['brawn', 'wits', 'nerve']) if (!STATS[k] || !STATS[k].name || !STATS[k].short || !STATS[k].text) bad(`STATS.${k}: needs name, short and text`)
for (const [c, lean] of Object.entries(STAT_LEAN)) { if (!CLASSES[c]) bad(`STAT_LEAN: unknown class "${c}"`); for (const k of Object.keys(lean)) if (!STATS[k]) bad(`STAT_LEAN.${c}: unknown stat "${k}"`) }
for (const c of Object.keys(CLASSES)) { if (!STAT_LEAN[c]) bad(`STAT_LEAN: class "${c}" has no lean`); if (Object.values(SKILLS).filter(x => x.cls === c).length < 2) bad(`SKILLS: class "${c}" needs at least two skills`) }
const skillKeys = ['cls', 'name', 'text', 'party', 'atk', 'guard', 'oil', 'pin', 'opener', 'volley', 'powder', 'scatter', 'flare', 'rally', 'trap', 'vigil', 'campheal', 'mend', 'calm', 'bless', 'find', 'pearl', 'tinker', 'dredge', 'breath', 'undertow', 'hold', 'shield', 'home', 'hp', 'ranks', 'cover', 'revive', 'dazzle', 'kindle', 'ward', 'litany', 'snipe', 'shrapnel', 'soften', 'taunt']
for (const [k, x] of Object.entries(SKILLS)) { if (!CLASSES[x.cls]) bad(`SKILLS.${k}: unknown class "${x.cls}"`); if (!x.name || !x.text) bad(`SKILLS.${k}: needs name and text`); for (const f of Object.keys(x)) if (!skillKeys.includes(f)) bad(`SKILLS.${k}: unknown key "${f}" (the run engine would ignore it)`) }
if (!(SKILL_SECOND > 1) || !(STAT_RULES.max >= 10)) bad('SKILL_SECOND and STAT_RULES.max look wrong')
if (SKILL_LEARN[0] !== 1 || SKILL_LEARN.some((v, i) => i && v <= SKILL_LEARN[i - 1])) bad('SKILL_LEARN must start at 1 and rise')
if (!(LOADOUT >= 1)) bad('LOADOUT must be 1 or more')
for (const c of Object.keys(CLASSES)) { if (!['melee', 'ranged'].includes(CLASSES[c].reach)) bad(`CLASSES.${c}: reach must be melee or ranged`); if (Object.values(SKILLS).filter(x => x.cls === c).length < SKILL_LEARN.length) bad(`SKILLS: class "${c}" needs a skill for every SKILL_LEARN level`) }
for (const [k, x] of Object.entries(SKILLS)) if (x.ranks && (!Array.isArray(x.ranks) || x.ranks.some(r => r < 1 || r > 4))) bad(`SKILLS.${k}: ranks must list ranks 1 to 4`)
if (RANK.hit.length !== 4 || Math.abs(RANK.hit.reduce((a, b) => a + b, 0) - 1) > 0.01) bad('RANK.hit needs 4 shares that add to 1')
// Run scene silhouettes: every class has a shape, the pick exists, foes have the shapes the matcher names.
const silOk = (o, w) => { if (!o || !Array.isArray(o.d) || !o.d.length) bad(`${w}: needs a list of paths in d`); for (const l of (o && o.lights) || []) if (!['glow', 'port', 'lens', 'eye'].includes(l[0]) || l.length !== 4) bad(`${w}: light ${JSON.stringify(l)} should be [glow|port|lens|eye, x, y, r]`) }
for (const c of Object.keys(CLASSES)) { const o = SILHOUETTES[c]; if (!o || !o.length) { bad(`SILHOUETTES: class "${c}" has no shape`); continue } o.forEach((x, i) => silOk(x, `SILHOUETTES.${c}[${i}]`)); if (!o[SIL_PICK[c]]) bad(`SIL_PICK.${c}: no shape number ${SIL_PICK[c]}`) }
for (const k of ['drowned', 'boss', ...FOE_SIL_MATCH.map(m => m[1])]) if (!FOE_SIL[k]) bad(`FOE_SIL: needs a "${k}" shape`); else silOk(FOE_SIL[k], `FOE_SIL.${k}`)
for (const c of Object.keys(CLASSES)) { const f = SIL_FRAME[c]; if (!f || f.length !== 3 || !(f[2] > 0)) bad(`SIL_FRAME.${c}: needs [x, y, size]`) }
// Tap-to-explain words: the terms the engine links to, and every room kind the watch screen shows.
for (const k of ['down', 'shaken', 'uneasy', 'guardian', 'dark', 'tide', 'turnback', 'melee', 'ranged', 'rank']) if (!TIPS[k] || !TIPS[k].name || !TIPS[k].text) bad(`TIPS.${k}: needs a name and text`)
for (const k of ['fight', 'trap', 'find', 'camp', 'boss']) if (!ROOM_KINDS[k] || !ROOM_KINDS[k].text || !ROOM_KINDS[k].icon) bad(`ROOM_KINDS.${k}: needs text and an icon`)
// The Keeper's chart: unique node ids, positive costs, known effects.
{ const ids = new Set(), fxKeys = ['oil', 'strain', 'xp', 'power', 'loot', 'quay', 'storm', 'parties', 'roster', 'pop', 'work', 'cap', 'works', 'wall', 'lamp', 'watch', 'trinket', 'recruit', 'essence']
  for (const k of ['tile', 'beacon', 'log', 'storm']) if (!(CHART.earn[k] >= 0)) bad(`CHART.earn.${k} must be a number`)
  for (const b of CHART.branches) { if (!b.id || !b.name || !b.nodes.length) bad(`CHART branch "${b.id}" needs id, name and nodes`)
    for (const n of b.nodes) { if (ids.has(n.id)) bad(`CHART: duplicate node id "${n.id}"`); ids.add(n.id)
      if (!(n.cost >= 1) || !n.name || !n.text) bad(`CHART.${n.id}: needs name, text and a cost of 1 or more`)
      for (const k of Object.keys(n.fx)) if (!fxKeys.includes(k)) bad(`CHART.${n.id}: unknown effect "${k}"`) } } }
// Skill trees: every class has one, branch ids are unique, the capstone skill belongs to the class, effects are known.
if (!(TREE.every >= 1) || !TREE.costs.length || !(TREE.reset >= 0)) bad('TREE: needs every, costs and reset')
for (const c of Object.keys(CLASSES)) { const t = TREES[c]; if (!t || !t.length) { bad(`TREES: class "${c}" has no tree`); continue }
  const ids = new Set(); for (const b of t) { if (ids.has(b.id)) bad(`TREES.${c}: duplicate branch "${b.id}"`); ids.add(b.id)
    if (!b.name || !b.blurb) bad(`TREES.${c}.${b.id}: needs name and blurb`)
    if (!SKILLS[b.skill] || SKILLS[b.skill].cls !== c) bad(`TREES.${c}.${b.id}: skill "${b.skill}" is not a ${c} skill`)
    for (const fx of [b.fx, b.alt]) for (const k of Object.keys(fx || {})) if (!['atk', 'hp', 'guard', 'strain', 'loot', 'oil', 'xp', 'party'].includes(k)) bad(`TREES.${c}.${b.id}: unknown effect "${k}"`) } }
// Tile mastery: five rising star thresholds; milestones rise, fit the chart and use the chart's effect keys.
{ const fxKeys = ['oil', 'strain', 'xp', 'power', 'loot', 'quay', 'storm', 'parties', 'roster', 'pop', 'work', 'cap', 'works', 'wall', 'lamp', 'watch', 'trinket', 'recruit', 'essence']
  if (MASTERY.stars.length !== 5 || MASTERY.stars.some((c, i) => !(c >= 1) || (i && c <= MASTERY.stars[i - 1]))) bad('MASTERY.stars: five rising clear counts, starting at 1 or more')
  for (const f of ['loot', 'strain', 'quick']) if (!(MASTERY[f] >= 0 && MASTERY[f] < 1)) bad(`MASTERY.${f} must be a share from 0 to 1`)
  MASTERY.milestones.forEach((m, i) => { if (!m.name || !m.text || !(m.at > (i ? MASTERY.milestones[i - 1].at : 0))) bad(`MASTERY milestone ${i}: needs name, text and a rising star count`)
    if (m.at > TILES.length * 5) bad(`MASTERY milestone "${m.name}" needs more stars than the chart has`)
    for (const k of Object.keys(m.fx)) if (!fxKeys.includes(k)) bad(`MASTERY milestone "${m.name}": unknown effect "${k}"`) }) }
// The bounty board: the engine knows each kind, and every kind can be read.
for (const k of ['type', 'tile', 'bring', 'deep', 'bold', 'calm']) if (!BOUNTIES[k]) bad(`BOUNTIES: the engine needs "${k}"`)
for (const [k, b] of Object.entries(BOUNTIES)) { if (!b.text || !b.tip || !(b.pay > 0) || !(b.n[0] >= 1 && b.n[1] >= b.n[0])) bad(`BOUNTIES.${k}: needs text, tip, pay and an n range`) }
for (const f of ['slots', 'first', 'every', 'lasts', 'opens', 'coins', 'grow']) if (!(BOUNTY[f] > 0)) bad(`BOUNTY.${f} must be above 0`)
if (BOUNTY.first > BOUNTY.slots) bad('BOUNTY.first is more than the board holds')
// The Deep fog: opens on a real tile, cycles real types, and every number is positive.
if (!tileIds.has(DEEP.opens)) bad(`DEEP.opens: unknown tile "${DEEP.opens}"`)
for (const t of DEEP.types) if (!TYPES[t]) bad(`DEEP.types: unknown type "${t}"`)
for (const f of ['d0', 'dStep', 'rooms', 'roomsEvery', 'roomsMax', 'room', 'bossEvery', 'essence']) if (!(DEEP[f] > 0)) bad(`DEEP.${f} must be above 0`)
if (!DEEP.guardians.length || !(DEEP.kit.per > 0 && DEEP.kit.grow > 1 && DEEP.kit.matGrow > 1)) bad('DEEP: needs guardians and a kit that grows')
costs(DEEP.kit.base, 'DEEP.kit base'); costs(DEEP.kit.mats, 'DEEP.kit mats')
for (const id of ['star3', 'bounty5', 'stars50', 'deep1', 'deepkit', 'deep5', 'deep10']) if (!GOALS.some(g => g.id === id)) bad(`GOALS: the engine checks "${id}"`)

if (problems.length) {
  console.error(`Content check found ${problems.length} problem${problems.length > 1 ? 's' : ''}:\n  ` + problems.join('\n  '))
  process.exit(1)
}
console.log(`Content check passed: ${Object.keys(RES).length} resources, ${BUILDINGS.length} buildings, ${Object.keys(CLASSES).length} classes, ${Object.keys(QUIRKS).length} quirks, ${Object.keys(TRINKETS).length} trinkets, ${PROJECTS.length} projects, ${TILES.length} tiles, ${GOALS.length} goals, ${MASTERY.milestones.length} mastery milestones, ${Object.keys(BOUNTIES).length} bounty kinds.`)
