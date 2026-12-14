// Content check (run by `npm run build` and CI). Loads the game tables from site/js/data.js and fails
// with a list of problems when a recipe, module, floor, zone or tool names something that does not exist,
// a level is out of range, a skill can never be started, or the service worker caches a missing file.
// Same idea as the design check in the portfolio site and AEC Showbook: catch mistakes before they deploy.
import { readFileSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import vm from 'node:vm'

const site = new URL('../site/', import.meta.url).pathname
const problems = []
const bad = (msg) => problems.push(msg)

// data.js is a plain browser script with top-level consts; run it in a sandbox and read the tables back.
const ctx = vm.createContext({})
vm.runInContext(readFileSync(join(site, 'js/data.js'), 'utf8') + '\n;globalThis.__t = { ITEMS, MODULES, SKILLS, TOOL_TIERS, FLOORS, ENEMIES, ZONES };', ctx, { filename: 'site/js/data.js' })
const { ITEMS, MODULES, SKILLS, TOOL_TIERS, FLOORS, ENEMIES, ZONES } = ctx.__t

const item = (id, where) => { if (id !== 'coins' && !ITEMS[id]) bad(`${where}: unknown item "${id}"`) }
const costs = (c, where) => { for (const [id, n] of Object.entries(c || {})) { item(id, where); if (!(n > 0)) bad(`${where}: amount of ${id} must be above 0`) } }
const TYPES = ['lamp', 'cannon', 'gear', 'hull']

// Items
for (const [id, it] of Object.entries(ITEMS)) {
  if (it.id !== id) bad(`ITEMS.${id}: id field is "${it.id}"`)
  if (!it.name) bad(`ITEMS.${id}: no name`)
  if (!(it.val >= 0)) bad(`ITEMS.${id}: sell value must be 0 or more`)
  if (!/^#[0-9a-f]{6}$/i.test(it.col)) bad(`ITEMS.${id}: colour "${it.col}" is not #rrggbb`)
}

// Modules
for (const [id, m] of Object.entries(MODULES)) {
  if (!TYPES.includes(m.type)) bad(`MODULES.${id}: type "${m.type}" is not one of ${TYPES.join(', ')}`)
  const need = { lamp: ['dps', 'range', 'reveal', 'oil'], cannon: ['dmg', 'int', 'range'], gear: ['rate', 'regen'], hull: ['hp', 'armor'] }[m.type] || []
  for (const k of need) if (typeof m[k] !== 'number') bad(`MODULES.${id}: ${m.type} needs a number for ${k}`)
}

// Skills and actions
const skillIds = new Set(), keys = new Set(), made = new Set()
for (const sk of SKILLS) {
  if (skillIds.has(sk.id)) bad(`SKILLS: duplicate skill id "${sk.id}"`)
  skillIds.add(sk.id)
  for (const k of ['name', 'noun', 'col', 'icon', 'blurb']) if (!sk[k]) bad(`SKILLS.${sk.id}: no ${k}`)
  if (!sk.acts.some((a) => a.lv === 1)) bad(`SKILLS.${sk.id}: nothing to do at level 1, so the skill can never start`)
  for (const a of sk.acts) {
    const where = `SKILLS.${sk.id}.${a.id}`
    if (keys.has(`${sk.id}:${a.id}`)) bad(`${where}: duplicate action id in this skill`)
    keys.add(`${sk.id}:${a.id}`)
    if (!(a.lv >= 1 && a.lv <= 99)) bad(`${where}: level ${a.lv} is outside 1 to 99`)
    if (!(a.t > 0)) bad(`${where}: action time must be above 0`)
    if (!(a.xp > 0)) bad(`${where}: xp must be above 0`)
    costs(a.inp, `${where} inputs`)
    costs(a.out, `${where} outputs`)
    if (!Object.keys(a.out).length) bad(`${where}: makes nothing`)
    for (const id of Object.keys(a.out)) made.add(id)
  }
}

// Tools, floors, enemies, zones
TOOL_TIERS.forEach((t, i) => { costs(t.cost, `TOOL_TIERS[${i}] ${t.metal}`); if (i && t.lv <= TOOL_TIERS[i - 1].lv) bad(`TOOL_TIERS[${i}]: level should rise tier by tier`) })
FLOORS.forEach((f, i) => {
  costs(f.cost, `FLOORS[${i}] ${f.name}`)
  if (i && !TYPES.includes(f.slot)) bad(`FLOORS[${i}] ${f.name}: slot "${f.slot}" is not one of ${TYPES.join(', ')}`)
})
for (const [id, e] of Object.entries(ENEMIES)) for (const k of ['hp', 'spd', 'dmg', 'armor', 'fog']) if (typeof e[k] !== 'number') bad(`ENEMIES.${id}: no number for ${k}`)
const zoneIds = new Set(), dropped = new Set()
for (const z of ZONES) {
  if (zoneIds.has(z.id)) bad(`ZONES: duplicate zone id "${z.id}"`)
  zoneIds.add(z.id)
  for (const f of z.foes) if (!ENEMIES[f]) bad(`ZONES.${z.id}: unknown enemy "${f}"`)
  if (z.foes.length !== 2) bad(`ZONES.${z.id}: the engine expects exactly 2 foes (common, then rare)`)
  for (const [id, ch, n] of z.loot) { item(id, `ZONES.${z.id} loot`); dropped.add(id); if (!(ch > 0 && ch <= 1)) bad(`ZONES.${z.id} loot ${id}: chance must be above 0 and at most 1`); if (!(n > 0)) bad(`ZONES.${z.id} loot ${id}: amount must be above 0`) }
}

// Every module can be crafted, and every item can be obtained somewhere (rusty_swivel ships with a new save).
for (const id of Object.keys(MODULES)) if (id !== 'rusty_swivel' && !made.has(id)) bad(`MODULES.${id}: no Engineering action makes it`)
const start = new Set(['coins', 'cannonball', 'lamp_oil', 'rusty_swivel'])
for (const id of Object.keys(ITEMS)) if (!made.has(id) && !dropped.has(id) && !start.has(id)) bad(`ITEMS.${id}: nothing makes or drops it`)

// The service worker must only list files that exist, or install fails and the game stops working offline.
const sw = readFileSync(join(site, 'sw.js'), 'utf8')
const files = sw.match(/const FILES = \[([\s\S]*?)\]/)
if (!/const CACHE = '[^']+'/.test(sw)) bad('site/sw.js: no CACHE name found')
if (!files) bad('site/sw.js: no FILES list found')
else for (const f of files[1].match(/'[^']*'/g).map((s) => s.slice(1, -1))) if (f !== './' && !existsSync(join(site, f))) bad(`site/sw.js: caches "${f}", which does not exist in site/`)

if (problems.length) {
  console.error(`Content check found ${problems.length} problem${problems.length > 1 ? 's' : ''}:\n  ` + problems.join('\n  '))
  process.exit(1)
}
console.log(`Content check passed: ${Object.keys(ITEMS).length} items, ${SKILLS.length} skills, ${keys.size} actions, ${Object.keys(MODULES).length} modules, ${ZONES.length} zones.`)
