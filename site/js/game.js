'use strict';
// Brasswick Light: the Fog Charts engine. Data lives in data.js; look and words follow docs/DESIGN_SYSTEM.md.
{
// ---------- helpers ----------
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
let SKEW = 0; // test hook: __bw.skip(ms) moves the game clock forward
const now = () => Date.now() + SKEW;
function fmt(n) {
  n = Math.floor(n);
  if (Math.abs(n) < 10000) return n.toLocaleString('en-US');
  const u = ['', 'k', 'M', 'B', 'T'], e = Math.min(u.length - 1, Math.floor(Math.log10(Math.abs(n)) / 3)), v = n / 10 ** (3 * e);
  return (Math.abs(v) < 100 ? v.toFixed(1) : Math.floor(v)) + u[e];
}
function dur(ms) {
  const s = Math.max(0, Math.ceil(ms / 1000)), d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60);
  return d ? `${d}d ${h}h` : h ? `${h}h ${m}m` : m ? `${m}m` + (m < 10 && s % 60 ? ` ${s % 60}s` : '') : `${s}s`;
}
// Small seeded random generator so a run's result is fixed when it starts (and the same offline).
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const pick = (r, a) => a[Math.floor(r() * a.length)];
const icon = (path, cls = 'bw-icon') => `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true">${path}</svg>`;
const resIc = id => icon(RES[id].icon, 'bw-icon res');

// ---------- tables ----------
const BM = Object.fromEntries(BUILDINGS.map(b => [b.id, b]));
const TM = Object.fromEntries(TILES.map(t => [t.id, t]));
const TAT = {}; for (const t of TILES) TAT[t.x + ',' + t.y] = t;
const MAX_LV = 40, MAX_OFF = 24 * 3600e3;
const xpNeed = lv => Math.floor(50 * 1.3 ** (lv - 1));
const roomTime = d => Math.round(60 * 1.38 ** (d - 1)) * 1000;
const foeHp = d => RUN_RISK.foeHp * RUN_RISK.hpGrow ** (d - 1);
const foeDmg = d => RUN_RISK.foeDmg * RUN_RISK.dmgGrow ** (d - 1);

// ---------- state ----------
const KEY = 'brasswick-save-v2';
function hero(id, name, cls, quirks, lv = 1, stats, skills) { const r = rng(id * 7919 + 17); return { id, name, cls, lv, xp:0, hp:1, strain:0, quirks:quirks || [], trinkets:[null, null], perks:[], tree:[], load:[], stats:stats || rollStats(cls, r), skills:skills || [rollSkill(cls, r)], out:false }; }
// A hero's stats: rolled once, leaning toward the class.
function rollStats(cls, r) { const [a, b] = STAT_RULES.roll, lean = STAT_LEAN[cls] || {}; return Object.fromEntries(Object.keys(STATS).map(k => [k, Math.min(STAT_RULES.max, a + Math.floor(r() * (b - a + 1)) + (lean[k] || 0))])); }
const classSkills = cls => Object.keys(SKILLS).filter(k => SKILLS[k].cls === cls);
const rollSkill = (cls, r) => pick(r, classSkills(cls));
function fresh() {
  const b = {};
  for (const x of BUILDINGS) b[x.id] = { lv:x.unlock ? 0 : 1, w:0, acc:0 };
  return { v:2, t0:now(), last:now(), seen:false,
    res:{ coins:60, fish:30, wood:30, oil:12, ration:8, bandage:2 },
    b, pop:3, popAcc:0,
    heroes:[hero(1, 'Mara Venn', 'harpooner', ['steady_hands'], 1, START_STATS[1]), hero(2, 'Odo Pike', 'lamplighter', ['shanties'], 1, START_STATS[2]),
      hero(3, 'Ada Hale', 'chaplain', [], 1, START_STATS[3]), hero(4, 'Tam Rook', 'gunner', ['fears_water'], 1, START_STATS[4])], nextId:5,
    gear:{ weapon:0, armour:0 }, lamp:0, cleared:{}, beacons:{}, runs:[], runId:1,
    recruits:[], recruitAt:0, def:{ cannons:0, walls:0 },
    storm:{ next:0, count:0, held:0, sim:null, last:null }, damaged:{},
    goal:0, retreat:'late', st:{ runs:0, collected:0, rooms:0, storms:0, quay:0 }, chest:{}, keep:{}, proj:{}, works:null, order:'steady', chart:{}, fold:{}, board:{ list:[], next:0, done:0, seq:1 }, deep:{ best:0, kit:0, pick:1, clears:0 }, lastRun:0 };
}
let S = null;
try { S = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
if (!S || S.v !== 2) S = fresh();
else { const f = fresh(); for (const k in f) if (S[k] === undefined) S[k] = f[k]; for (const x of BUILDINGS) if (!S.b[x.id]) S.b[x.id] = f.b[x.id]; for (const h of S.heroes) { if (!h.trinkets) h.trinkets = [null, null]; if (!h.perks) h.perks = []; if (!h.tree) h.tree = []; if (!h.load) h.load = []; const r = rng(h.id * 7919 + 17); if (!h.stats) h.stats = (h.id <= 4 && START_STATS[h.id]) ? { ...START_STATS[h.id] } : rollStats(h.cls, r); if (!h.skills) h.skills = [rollSkill(h.cls, r)]; } }
// The Deep fog: a tile made on demand for each depth, kept in TM so runs, the planner and reports treat it like any other.
// Depth tiles are not on the chart (TILES), so they never count toward charted tiles, marks, mastery or storms.
function deepTile(n) {
  const id = 'deep_' + n;
  if (!TM[id]) TM[id] = { id, deep:n, name:`The Deep Fog, depth ${n}`, x:-9, y:99, type:DEEP.types[(n - 1) % DEEP.types.length], d:DEEP.d0 + n * DEEP.dStep,
    rooms:Math.min(DEEP.roomsMax, DEEP.rooms + Math.floor(n / DEEP.roomsEvery)), boss:n % DEEP.bossEvery ? undefined : DEEP.guardians[(n / DEEP.bossEvery - 1) % DEEP.guardians.length], rt:DEEP.room * 1000 };
  return TM[id];
}
for (const r of S.runs) if (/^deep_\d+$/.test(r.tile)) deepTile(+r.tile.slice(5));
const deepOpen = () => cleared(DEEP.opens);
const kitM = () => 1 + DEEP.kit.per * S.deep.kit;
const kitCost = () => ({ ...scaleCost(DEEP.kit.base, DEEP.kit.grow, S.deep.kit + 1), ...scaleCost(DEEP.kit.mats, DEEP.kit.matGrow, S.deep.kit + 1) });
// First clear: a new chart tile, or a depth below the deepest reached.
const firstClear = t => t.deep ? t.deep > S.deep.best : !cleared(t.id);
function save() { S.last = now(); try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }

const have = id => S.res[id] || 0;
const add = (id, n) => { S.res[id] = have(id) + n; };
const canPay = c => Object.entries(c).every(([k, n]) => have(k) >= n);
const pay = c => { for (const [k, n] of Object.entries(c)) S.res[k] -= n; };
const scaleCost = (base, grow, lv) => Object.fromEntries(Object.entries(base).filter(e => e[1] > 0).map(([k, n]) => [k, Math.ceil(n * grow ** (lv - 1))]));
const cleared = id => (S.cleared[id] || 0) > 0;
const clearedCount = () => Object.keys(S.cleared).length;
const heroById = id => S.heroes.find(h => h.id === id);

// ---------- town ----------
const unlocked = b => !b.unlock || cleared(b.unlock);
const slots = id => (BM[id].slots || 0) * S.b[id].lv;
const workers = () => BUILDINGS.reduce((s, b) => s + S.b[b.id].w, 0);
const popCap = () => 3 + S.b.cottages.lv * BM.cottages.houses + chartFx('pop');
const idle = () => S.pop - workers();
// Town projects: total bonus of one effect key across built stages.
const projFx = (key, sub) => PROJECTS.reduce((m, p) => { const st = S.proj[p.id] || 0, v = sub ? (p.fx[key] || {})[sub] : p.fx[key]; return m + (st && v ? v * st : 0); }, 0) + (sub ? 0 : chartFx(key));
// The Keeper's chart: owned nodes in S.chart. Marks are earned from progress and never spent on anything else.
const CHART_NODES = CHART.branches.flatMap(b => b.nodes.map((n, i) => ({ ...n, branch:b.id, prev:i ? b.nodes[i - 1].id : null })));
// Lasting bonuses from the Keeper's chart, plus the tile mastery milestones reached (same keys).
const chartFx = key => CHART_NODES.reduce((m, n) => m + (S.chart[n.id] && n.fx[key] ? n.fx[key] : 0), 0) + mileFx(key);
// Tile mastery: stars come from how often a tile has been cleared, so old saves have theirs at once.
const starsOf = id => MASTERY.stars.filter(c => (S.cleared[id] || 0) >= c).length;
const starsAll = () => TILES.reduce((m, t) => m + starsOf(t.id), 0);
const mileFx = key => { let n = -1, m = 0; for (const x of MASTERY.milestones) if (x.fx[key]) { if (n < 0) n = starsAll(); if (n >= x.at) m += x.fx[key]; } return m; };
const nextMile = () => MASTERY.milestones.find(x => starsAll() < x.at);
const marksEarned = () => clearedCount() * CHART.earn.tile + Object.keys(S.beacons).length * CHART.earn.beacon + S.goal * CHART.earn.log + (S.storm.held || 0) * CHART.earn.storm;
const marksSpent = () => CHART_NODES.reduce((m, n) => m + (S.chart[n.id] ? n.cost : 0), 0);
const marks = () => marksEarned() - marksSpent();
const chartOpen = n => !S.chart[n.id] && (!n.prev || S.chart[n.prev]);
const chartReady = () => CHART_NODES.some(n => chartOpen(n) && n.cost <= marks());
const projCost = p => scaleCost(p.cost, p.mult, (S.proj[p.id] || 0) + 1);
// Build time of a project's next stage. S.works is the one stage being built: { id, start, end }.
const projTime = p => { const b = p.build || PROJECT_BUILD; return b.t * 60e3 * b.grow ** (S.proj[p.id] || 0) / (1 + chartFx('works')); };
const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V'];
const stageName = n => ROMAN[n] || String(n);
function finishWorks(t) {
  const w = S.works; if (!w || t < w.end) return;
  S.works = null; const p = PROJECTS.find(x => x.id === w.id); if (!p) return;
  S.proj[p.id] = Math.min(p.stages, (S.proj[p.id] || 0) + 1); dirty = true;
  if (!OFF) { toast(`${p.name} ${stageName(S.proj[p.id])} is finished`); flashAt(); }
}
const period = id => BM[id].make.t * 1000 * 0.92 ** (S.b[id].lv - 1) * (S.damaged[id] > now() ? 2 : 1) / (1 + projFx('make', id) + chartFx('work'));
// Store caps (warehouse) and the quay: what's over the cap, or over what you keep, sells at the quay rate.
const cap = k => STORE.cap[k] ? Math.floor(STORE.cap[k] * STORE.grow ** (S.b.warehouse.lv - 1) * (1 + chartFx('cap'))) : Infinity;
const keepAt = k => Math.floor(cap(k) * (S.keep[k] ?? 1));
const quayRate = () => STORE.quay + projFx('quay');
const QUAYED = {}; // coins from the quay since the last float-up, by resource
function quay() {
  for (const k in STORE.cap) {
    const lim = keepAt(k), n = have(k) - lim;
    if (n < 1) continue;
    const c = Math.floor(Math.floor(n) * RES[k].val * quayRate());
    S.res[k] = lim; add('coins', c); S.st.quay += c;
    if (!OFF) QUAYED[k] = (QUAYED[k] || 0) + c;
  }
}
const buildCost = id => scaleCost(BM[id].base, BM[id].grow, S.b[id].lv + 1);
// What town work adds or uses each minute, as the stores stand now. A building short of an input
// runs only as fast as that input comes in. Expeditions and storms are not counted.
function rates() {
  const make = {}, use = {}, full = [];
  for (const b of BUILDINGS) {
    const st = S.b[b.id];
    if (!b.make || !st.w || !st.lv) continue;
    const per = 60e3 * st.w / period(b.id);
    full.push([b, per]);
    for (const [k, q] of Object.entries(b.make.out)) make[k] = (make[k] || 0) + q * per;
    for (const [k, q] of Object.entries(b.make.in)) use[k] = (use[k] || 0) + q * per;
  }
  const r = {}, run = {};
  for (const [b, per] of full) {
    let f = 1;
    for (const [k, q] of Object.entries(b.make.in)) if (have(k) < q) f = Math.min(f, (make[k] || 0) / (use[k] || 1));
    run[b.id] = f;
    for (const [k, q] of Object.entries(b.make.out)) r[k] = (r[k] || 0) + q * per * f;
    for (const [k, q] of Object.entries(b.make.in)) r[k] = (r[k] || 0) - q * per * f;
    if (b.make.bonus) r[b.make.bonus[0]] = (r[b.make.bonus[0]] || 0) + b.make.bonus[1] * per * f;
  }
  // a store at its keep line passes what it gains to the quay
  const sold = {};
  for (const k in STORE.cap) if ((r[k] || 0) > 0 && have(k) >= keepAt(k) - 1) { sold[k] = r[k]; r.coins = (r.coins || 0) + r[k] * RES[k].val * quayRate(); r[k] = 0; }
  return { r, run, sold };
}
const MADE = new Set(BUILDINGS.flatMap(b => b.make ? [...Object.keys(b.make.out), ...(b.make.bonus ? [b.make.bonus[0]] : [])] : []));
// How far along a cost is, and when town work alone will cover it.
function saving(cost, r = rates().r) {
  let frac = 1, eta = 0; const stuck = [];
  for (const [k, n] of Object.entries(cost)) {
    const h = have(k); if (h >= n) continue;
    frac = Math.min(frac, h / n);
    if ((r[k] || 0) > 0) eta = Math.max(eta, (n - h) / r[k] * 60e3); else stuck.push(k);
  }
  return { frac, eta, stuck };
}
function beds() {
  const out = [];
  for (const [id, mult] of [['chapel', 5], ['infirmary', 3], ['tavern', 3]]) for (let i = 0; i < (BM[id].beds || 0) * S.b[id].lv; i++) out.push({ id, mult });
  return out;
}
function produce(ms) {
  for (const b of BUILDINGS) {
    const st = S.b[b.id];
    if (!b.make || !st.w || !st.lv) { st.acc = 0; continue; }
    const p = period(b.id);
    st.acc += ms * st.w;
    let n = Math.floor(st.acc / p);
    if (!n) continue;
    // as many cycles as the inputs allow
    for (const [k, q] of Object.entries(b.make.in)) n = Math.min(n, Math.floor(have(k) / q));
    st.acc = n ? st.acc - n * p : Math.min(st.acc, p);
    if (!n) continue;
    for (const [k, q] of Object.entries(b.make.in)) add(k, -q * n);
    for (const [k, q] of Object.entries(b.make.out)) { add(k, q * n); if (!OFF) POPS[b.id] = (POPS[b.id] || 0) + q * n; }
    if (b.make.bonus) { const [k, ch] = b.make.bonus; let got = 0; for (let i = 0; i < Math.min(n, 400); i++) if (Math.random() < ch) got++; if (n > 400) got = Math.round(n * ch); add(k, got); }
  }
  quay();
  // villagers arrive one at a time
  if (S.pop < popCap()) { S.popAcc += ms; while (S.popAcc >= 180e3 && S.pop < popCap()) { S.popAcc -= 180e3; S.pop++; dirty = true; if (!OFF) toast('A new villager has moved into the cottages'); } }
  else S.popAcc = 0;
}
function recover(ms) {
  const h = ms / 3600e3 * (1 + projFx('rest')), home = S.heroes.filter(x => !x.out).sort((a, b) => b.strain - a.strain), bd = beds();
  home.forEach((x, i) => {
    const m = bd[i] ? bd[i].mult : 1;
    x.bed = bd[i] ? bd[i].id : null;
    x.strain = Math.max(0, x.strain - 10 * m * h);
    x.hp = Math.min(1, x.hp + (m > 1 ? 1 : 0.5) * h);
  });
}

// ---------- heroes ----------
// Quirks and trinkets share effect keys, so every modifier reads both.
const qOf = h => [...h.quirks.map(q => QUIRKS[q]), ...(h.trinkets || []).map(t => t && TRINKETS[t]), ...treeFx(h), ...activeSkills(h).map(k => SKILLS[k]), statFx(h)].filter(Boolean);
// Skill trees: nodes per class, built from TREES. h.tree holds the ids bought (branch id + rank).
const treeNodes = cls => (TREES[cls] || []).flatMap(b => TREE.costs.map((cost, i) => ({ id:b.id + (i + 1), branch:b, rank:i + 1, cost, prev:i ? b.id + i : null, top:i === TREE.costs.length - 1 })));
const treeHas = (h, id) => (h.tree || []).includes(id);
const treeTops = h => treeNodes(h.cls).filter(n => n.top && treeHas(h, n.id));
// Every skill a hero has: rolled and chosen ones, plus those taught by a finished branch.
const heroSkills = h => [...new Set([...(h.skills || []), ...treeTops(h).map(n => n.branch.skill).filter(k => SKILLS[k])])];
const treeFx = h => treeNodes(h.cls).filter(n => treeHas(h, n.id)).map(n => n.top ? ((h.skills || []).includes(n.branch.skill) ? n.branch.alt : null) : n.branch.fx);
const treePoints = h => Math.floor(h.lv / TREE.every) - treeNodes(h.cls).filter(n => treeHas(h, n.id)).reduce((m, n) => m + n.cost, 0);
const treeOpen = (h, n) => !treeHas(h, n.id) && (!n.prev || treeHas(h, n.prev));
const treeDue = h => treeNodes(h.cls).some(n => treeOpen(h, n) && n.cost <= treePoints(h));
// Stats with level growth: the main lean stat rises every STAT_RULES.every levels.
const mainStat = cls => Object.keys(STAT_LEAN[cls] || { brawn:1 })[0];
const statOf = (h, k) => Math.min(STAT_RULES.max, ((h.stats || {})[k] || 5) + (k === mainStat(h.cls) ? Math.floor(h.lv / STAT_RULES.every) : 0));
const statFx = h => { const b = statOf(h, 'brawn') - 5, w = statOf(h, 'wits') - 5, n = statOf(h, 'nerve') - 5; return { atk:b * STAT_RULES.brawn, hp:b * STAT_RULES.brawn, loot:w * STAT_RULES.loot, strain:-n * STAT_RULES.nerve }; };
// Skills learned: one at hire, then one chosen at each SKILL_LEARN level. A run takes LOADOUT of them (h.load, else the first known).
const skillPicks = h => SKILL_LEARN.filter(l => h.lv >= l).length;
const skillDue = h => (h.skills || []).length < skillPicks(h) && classSkills(h.cls).some(k => !heroSkills(h).includes(k));
const nextLearn = h => SKILL_LEARN.find(l => l > h.lv);
function activeSkills(h) {
  const known = heroSkills(h).filter(k => SKILLS[k]), pickd = (h.load || []).filter(k => known.includes(k));
  return [...new Set([...pickd, ...known])].slice(0, LOADOUT);
}
// Perk tiers this hero has reached but not chosen yet.
function qMod(h, key, type) { let m = 0; for (const q of qOf(h)) if (q[key] && (!q.where || q.where.includes(type))) m += q[key]; return m; }
function partyMod(hs, key, type) { let m = 0; for (const h of hs) for (const q of qOf(h)) if (q.party && q[key] && (!q.where || q.where.includes(type))) m += q[key]; return m; }
const lvMult = h => 1.09 ** (h.lv - 1);
const maxHp = h => CLASSES[h.cls].hp * lvMult(h) * (1 + projFx('power')) * (1 + GEAR.armour.per * S.gear.armour) * (1 + qMod(h, 'hp'));
const atk = (h, type) => CLASSES[h.cls].atk * lvMult(h) * (1 + projFx('power')) * (1 + GEAR.weapon.per * S.gear.weapon) * (1 + qMod(h, 'atk', type));
const power = h => Math.round(atk(h) * 4 + maxHp(h) / 4);
const strainWord = s => s >= 75 ? 'Shaken' : s >= 50 ? 'Uneasy' : 'Steady';
const strainCls = s => s >= 75 ? 'danger' : s >= 50 ? 'warn' : 'ok';
// Tap to explain: anything with data-tip="kind:id" (or kind:id:heroId) opens a small popup that says what it is.
const tipAt = (kind, id, extra) => ` data-tip="${kind}:${id}${extra != null ? ':' + extra : ''}" role="button" tabindex="0"`;
const ready = h => !h.out && h.strain < 75;
function gainXp(h, x) {
  h.xp += Math.round(x * (1 + qMod(h, 'xp') + projFx('xp')));
  let up = false;
  while (h.lv < MAX_LV && h.xp >= xpNeed(h.lv)) { h.xp -= xpNeed(h.lv); h.lv++; up = true; }
  return up;
}
function newRecruit(r) {
  const pool = Object.entries(CLASSES).filter(([, c]) => !c.unlock || cleared(c.unlock)).map(([k]) => k);
  const used = new Set(S.heroes.map(h => h.name));
  let name; do name = pick(r, FIRST_NAMES) + ' ' + pick(r, LAST_NAMES); while (used.has(name) && Math.random() < 0.95);
  const avg = S.heroes.reduce((s, h) => s + h.lv, 0) / Math.max(1, S.heroes.length);
  const q = r() < 0.6 ? [pick(r, Object.keys(QUIRKS).filter(k => QUIRKS[k].good))] : [];
  if (r() < 0.35) q.push(pick(r, Object.keys(QUIRKS).filter(k => !QUIRKS[k].good)));
  const cls = pick(r, pool);
  return { name, cls, lv:Math.max(1, Math.round(avg) - 2), quirks:q, stats:rollStats(cls, r), skills:[rollSkill(cls, r)] };
}
const rosterCap = () => 4 + 2 * S.b.tavern.lv + chartFx('roster');
const recruitCost = () => Math.round(80 * 1.45 ** Math.max(0, S.heroes.length - 4) * (1 - chartFx('recruit')));
function refreshRecruits(force) {
  if (!force && S.recruitAt > now()) return;
  const r = rng(now() & 0xffffffff), n = 2 + Math.floor(S.b.tavern.lv / 3);
  S.recruits = Array.from({ length:n }, () => newRecruit(r)); S.recruitAt = now() + 3 * 3600e3;
}

// ---------- the chart ----------
const reachRows = () => LAMP[S.lamp].reach;
function inReach(t) {
  if (t.y <= reachRows()) return true;
  return Object.keys(S.beacons).some(id => Math.max(Math.abs(TM[id].x - t.x), Math.abs(TM[id].y - t.y)) <= 2);
}
function openTile(t) {
  if (!inReach(t)) return false;
  if (t.y === 0) return true;
  return [[0, 1], [0, -1], [1, 0], [-1, 0]].some(([dx, dy]) => { const n = TAT[(t.x + dx) + ',' + (t.y + dy)]; return n && cleared(n.id) || (t.x + dx === LIGHTHOUSE.x && t.y + dy === LIGHTHOUSE.y); });
}
const maxParties = () => 1 + Object.keys(S.beacons).length + chartFx('parties');
const activeRuns = () => S.runs.filter(r => !r.done);
const runOn = id => S.runs.find(r => r.tile === id && !r.done);

// ---------- expeditions ----------
// The whole run is rolled when the party sets out, so it plays the same whether you watch or not.
// ids are the party in rank order, 1 first. Knocked-down heroes drop out and the rest shuffle forward.
// rec: also record every blow as a beat for the run scene (the planner's odds leave it off).
function simRun(tile, ids, sup, order, seed, rec) {
  const r = rng(seed), fr = rng(seed ^ 0x5bd1e995), T = TYPES[tile.type], d = tile.d, O = ORDERS[order] || ORDERS.steady;
  // the tide: this run's foes are a little stronger or weaker than usual
  const z = clamp(Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r()), -2.2, 2.2), tide = Math.exp(RUN_RISK.sigma * z);
  const hs = ids.map(id => { const h = heroById(id); return { id, h, hp:maxHp(h) * h.hp, max:maxHp(h), strain:h.strain, down:false, xp:0, sk:activeSkills(h) }; });
  const roles = hs.map(x => x.h.cls);
  const strainMult = 1 - (roles.includes('chaplain') ? 0.2 : 0) + partyMod(hs.map(x => x.h), 'strain', tile.type);
  const oilUse = Math.max(0.2, 1 - (roles.includes('lamplighter') ? 0.3 : 0) + partyMod(hs.map(x => x.h), 'oil', tile.type) - projFx('oil') - hs.reduce((s, x) => s + (statOf(x.h, 'wits') - 5) * STAT_RULES.oil, 0)) * (1 + OIL_DEPTH * (d - 1));
  // ranks: where each living hero stands right now (1 to 4)
  const live = () => hs.filter(x => !x.down), rankOf = x => live().indexOf(x) + 1;
  const canUse = (x, id) => { const s = SKILLS[id]; return !x.down && x.sk.includes(id) && (!s.ranks || s.ranks.includes(rankOf(x))); };
  // skills: party totals for the run triggers, plus who has which (rank-bound skills are checked when they fire)
  const SK = {}; for (const x of hs) for (const id of x.sk) { const s = SKILLS[id]; if (s) for (const [kk, v] of Object.entries(s)) if (typeof v === 'number') SK[kk] = (SK[kk] || 0) + v; }
  const has = (x, id) => x.sk.includes(id), fn = x => x.h.name.split(' ')[0];
  const who = key => hs.find(x => !x.down && x.sk.some(id => SKILLS[id] && SKILLS[id][key] && canUse(x, id)));
  let flares = SK.flare || 0, powder = SK.powder || 0, holds = SK.hold || 0, calms = SK.calm ? 1 : 0, dredge = SK.dredge || 0, revives = SK.revive ? 1 : 0;
  const wits = Math.max(...hs.map(x => statOf(x.h, 'wits'))) - 5;
  const stars = starsOf(tile.id), deepM = tile.deep ? kitM() : 1; // the deep kit: keepers stronger in the deep, as foes softer
  const loot = {}, events = [], beats = [], rt = (tile.rt || roomTime(d)) * (stars >= 5 ? 1 - MASTERY.quick : 1);
  const lootMult = (1 + 0.35 * (d - 1)) * (1 + stars * MASTERY.loot);
  let oil = sup.oil, rations = sup.ration, bands = sup.bandage, tonics = sup.tonic || 0, used = { oil:0, ration:0, bandage:0, tonic:0 };
  let room = 0, dark = false, foe = null;
  // a beat: one moment of the scene, with every hero's health, strain and state after it
  const bark = (key, x) => { const l = BARKS[key]; return l && x ? [x.id, pick(fr, l)] : null; };
  // sp: supplies left (oil, rations, bandages, tonics); l: loot so far, only when it changed; f: foe [name, health %, guardian, blow size, health]
  let lootSeen = '';
  const beat = (k, c, o = {}) => { if (!rec) return; const ls = JSON.stringify(loot), b = { r:room + 1, k, c, dk:dark ? 1 : 0, oil:Math.max(0, Math.round(oil * 10) / 10), sp:[Math.max(0, Math.round(oil * 10) / 10), rations, bands, tonics], f:foe ? [foe.n, clamp(Math.round(foe.hp / foe.max * 100), 0, 100), foe.boss ? 1 : 0, Math.round(foe.dmg || 0), Math.max(0, Math.round(foe.hp))] : null, h:hs.map(x => [clamp(Math.round(x.hp / x.max * 100), 0, 100), Math.round(x.strain), x.down ? 1 : 0]), ...o }; if (ls !== lootSeen) { b.l = JSON.parse(ls); lootSeen = ls; } beats.push(b); };
  const knock = (x, lines) => { const hd = holds > 0 && who('hold'); if (hd) { holds--; x.hp = 1; lines.push(['good', `${fn(hd)} held the line. ${fn(x)} stayed on their feet.`]); beat('skill', `${fn(hd)} held the line.`, { a:hd.id, s:SKILLS.hold.name, b:[hd.id, 'Not while I stand.'] }); return false; } x.hp = 0; x.down = true; return true; };
  const addStrain = (x, n) => { x.strain = clamp(x.strain + n * RUN_RISK.strain * O.strain * (1 - chartFx('strain')) * (1 - stars * MASTERY.strain) * Math.max(0.2, strainMult + qMod(x.h, 'strain', tile.type)), 0, 100); if (x.strain >= 100 && !x.down) { x.down = true; return true; } return false; };
  const roll = (k, n) => { const m = n * O.loot * (['salvage', 'brass'].includes(k) ? 1 + (SK.tinker || 0) : 1) * (k === 'relic' || k === 'essence' ? 1 : lootMult) * (0.7 + r() * 0.6); let v = m >= 1 ? Math.round(m) : (r() < m ? 1 : 0); if (v > 0) loot[k] = (loot[k] || 0) + v; };
  const findMult = 1 + projFx('loot') + hs.reduce((s, x) => s + qMod(x.h, 'loot', tile.type), 0) + (roles.includes('diver') && ['cove', 'wreck'].includes(tile.type) ? 0.25 : 0);
  // a hero's blow: melee classes hit half as hard from ranks 3 and 4; Long shot hits harder from there
  const hitOf = x => atk(x.h, tile.type) * (CLASSES[x.h.cls].reach === 'melee' && rankOf(x) > 2 ? RANK.meleeBack : 1) * (canUse(x, 'snipe') ? 1 + SKILLS.snipe.snipe : 1);
  const kinds = [];
  for (let i = 0; i < tile.rooms; i++) {
    if (i === tile.rooms - 1) kinds.push(tile.boss ? 'boss' : 'fight');
    else if (i === 0) kinds.push(r() < 0.75 ? 'fight' : 'find');
    else { const x = r(); kinds.push(x < 0.48 ? 'fight' : x < 0.63 ? 'trap' : x < 0.83 ? 'find' : 'camp'); }
  }
  let ok = true;
  for (; room < kinds.length; room++) {
    const k = kinds[room], lines = [];
    if (!live().length) { ok = false; break; }
    // light
    let flared = null;
    dark = false;
    if (oil >= oilUse) { oil -= oilUse; used.oil += oilUse; } else if (flares > 0) { flares--; flared = who('flare') || hs[0]; lines.push(['good', `${fn(flared)} lit a flare.`]); } else { dark = true; }
    const dm = x => dark && !has(x, 'breath') ? 1.6 : 1;
    for (const x of hs) if (!x.down) addStrain(x, RUN_RISK.walk * dm(x));
    if (dark && room === 0) lines.push(['bad', 'There was no oil to spare. The party went in dark.']);
    beat('walk', flared ? `${fn(flared)} struck a flare. The dark stepped back.` : dark ? 'The oil is gone. They go on in the dark.' : room === 0 ? 'The fog closed behind them.' : pick(fr, ['They pressed on.', 'Deeper in, the walls sweat salt.', 'Somewhere ahead, water drips.', 'They kept to the lamp’s circle.']),
      flared ? { a:flared.id, s:SKILLS.flare.name, b:[flared.id, 'Stay in my light.'] } : dark ? { b:bark('dark', pick(fr, live())) } : {});
    if (k === 'fight' || k === 'boss') {
      let ehp = foeHp(d) * tide / deepM * (k === 'boss' ? RUN_RISK.bossHp : 0.8 + r() * 0.5) * (['cove', 'wreck'].includes(tile.type) ? 1 - Math.min(0.5, SK.undertow || 0) : 1) * (k === 'fight' ? 1 - (SK.shrapnel || 0) : 1), rounds = 0;
      const edmg = foeDmg(d) * tide / deepM * (k === 'boss' ? 1.5 : 1) * (1 - Math.min(0.5, SK.soften || 0));
      const most = k === 'boss' ? RUN_RISK.bossRounds : RUN_RISK.rounds, partyAtk = () => live().reduce((s, x) => s + hitOf(x), 0);
      const name = k === 'boss' ? tile.boss : pick(r, ['something with too many teeth', 'drowned things', 'a shape in the fog', 'eyes in the dark', 'grasping weed', 'pale crabs the size of dogs']);
      foe = { n:name, hp:Math.max(1, ehp), max:Math.max(1, ehp), boss:k === 'boss', dmg:edmg };
      beat('foe', k === 'boss' ? `${name} rose out of the dark.` : `${name[0].toUpperCase() + name.slice(1)} came out of the fog.`, { b:bark(k === 'boss' ? 'boss' : 'foe', live()[0]) });
      const pinner = who('pin'), dazzler = k === 'boss' ? who('dazzle') : null;
      let skips = (pinner ? 1 : 0) + (dazzler ? SKILLS.dazzle.dazzle : 0), wards = SK.ward && who('ward') ? 1 : 0, firstHit = true;
      // openers: free hits before the first round
      for (const x of live()) {
        if (canUse(x, 'opener')) { const v = atk(x.h, tile.type) * SKILLS.opener.opener; ehp -= v; foe.hp = ehp; beat('skill', `${fn(x)} opened with a throw.`, { a:x.id, s:SKILLS.opener.name, v:Math.round(v) }); }
        if (k === 'boss' && canUse(x, 'volley')) { const v = atk(x.h, tile.type) * SKILLS.volley.volley; ehp -= v; foe.hp = ehp; lines.push(['good', `${fn(x)} opened with a volley.`]); beat('skill', `${fn(x)} opened with a volley.`, { a:x.id, s:SKILLS.volley.name, v:Math.round(v), b:[x.id, 'Everyone down!'] }); }
      }
      if (dazzler) beat('skill', `${fn(dazzler)} flashed the lantern in its eyes.`, { a:dazzler.id, s:SKILLS.dazzle.name, b:[dazzler.id, 'Look at the light!'] });
      if (k === 'fight' && powder > 0 && ehp > partyAtk() * 1.5) { powder--; ehp = 0; foe.hp = 0; const pw = who('powder') || live()[0]; lines.push(['good', `${fn(pw)} lit the powder keg.`]); beat('skill', `${fn(pw)} lit the powder keg.`, { a:pw.id, s:SKILLS.powder.name, v:0, b:[pw.id, 'Fire in the hole!'] }); }
      while (ehp > 0 && rounds < most) {
        rounds++;
        const fighters = live();
        if (!fighters.length) break;
        const dmg = fighters.reduce((s, x) => s + hitOf(x), 0) * (dark ? 0.8 : 1) * (rounds === 1 ? 1 + (SK.scatter || 0) : 1) * (0.85 + r() * 0.3);
        ehp -= dmg; foe.hp = Math.max(0, ehp);
        beat('strike', `The party struck for ${Math.round(dmg)}.`, { a:'party', v:Math.round(dmg) });
        if (ehp <= 0) break;
        if (skips > 0) { skips--; if (pinner && rounds === 1) beat('skill', `${fn(pinner)} pinned it. It lost its blow.`, { a:pinner.id, s:SKILLS.pin.name, b:[pinner.id, 'Hold still!'] }); continue; }
        // who the blow falls on: by rank, unless someone draws it
        const w = fighters.map((x, i) => RANK.hit[i] || 0.05);
        let tgt = fighters[0], roll2 = r() * w.reduce((a, b) => a + b, 0);
        for (let i = 0; i < fighters.length; i++) if ((roll2 -= w[i]) < 0) { tgt = fighters[i]; break; }
        const harp = firstHit && fighters.find(x => x.h.cls === 'harpooner'); if (harp) tgt = harp;
        firstHit = false;
        const taunter = fighters.find(x => canUse(x, 'taunt')); if (taunter && tgt !== taunter && r() < SKILLS.taunt.taunt) tgt = taunter;
        const coverer = fighters.find(x => canUse(x, 'cover')); if (coverer && rankOf(tgt) === 2 && r() < SKILLS.cover.cover) tgt = coverer;
        const wd = wards > 0 && rankOf(tgt) >= 3 && who('ward'); if (wd) { wards--; beat('skill', `${fn(wd)}’s ward turned the blow from ${fn(tgt)}.`, { a:wd.id, t:tgt.id, s:SKILLS.ward.name }); continue; }
        const rk = rankOf(tgt), nearWarden = fighters.some(x => x !== tgt && x.h.cls === 'warden' && Math.abs(rankOf(x) - rk) === 1);
        const v = edmg * O.dmg * (0.8 + r() * 0.4) * (nearWarden ? 1 - RANK.ward : 1) * Math.max(0.5, 1 + qMod(tgt.h, 'guard', tile.type)) * (rk >= 3 ? 1 - Math.min(0.5, SK.shield && who('shield') ? SK.shield : 0) : 1);
        tgt.hp -= v;
        let fell = false;
        if (tgt.hp <= 0 && knock(tgt, lines)) { fell = true; addStrain(tgt, 15); lines.push(['bad', `${fn(tgt)} was knocked down.`]); }
        beat('blow', `${name[0].toUpperCase() + name.slice(1)} hit ${fn(tgt)} for ${Math.round(v)}.`, { a:'foe', t:tgt.id, v:Math.round(v), b:fell ? [tgt.id, pick(fr, BARKS.down)] : fr() < 0.25 ? bark('hit', tgt) : null });
        if (fell && revives > 0) { const rv = who('revive'); if (rv) { revives--; tgt.down = false; tgt.hp = tgt.max * SKILLS.lifeline.revive; lines.push(['good', `${fn(rv)} hauled ${fn(tgt)} back up.`]); beat('skill', `${fn(rv)} hauled ${fn(tgt)} back to their feet.`, { a:rv.id, t:tgt.id, s:SKILLS.lifeline.name, b:[rv.id, 'Up you get!'] }); } }
      }
      for (const x of hs) if (!x.down || x.hp > 0) if (addStrain(x, (4 + 3 * Math.min(rounds, 8) ** 0.8) * dm(x) * (k === 'boss' ? 1.6 : 1))) { lines.push(['bad', `${fn(x)} is shaken and stops fighting.`]); beat('down', `${fn(x)} is shaken and stops fighting.`, { t:x.id, b:[x.id, pick(fr, BARKS.break)] }); }
      if (ehp <= 0) {
        roll('coins', (k === 'boss' ? 25 : 5) * (1 + d * 0.2)); for (const [lk, n] of Object.entries(T.loot)) if (lk === 'coins') roll(lk, n);
        if (d >= 5) roll('essence', 0.05 * (d - 3) * (1 + chartFx('essence')));
        if (k === 'boss') { roll('essence', (2 + d * 0.6) * (1 + chartFx('essence'))); roll('relic', 0.6); }
        lines.unshift([k === 'boss' ? 'good' : '', k === 'boss' ? `The party brought down ${name}.` : rounds ? `Fought off ${name} in ${rounds} ${rounds === 1 ? 'blow' : 'blows'}.` : `Felled ${name} before it could strike.`]);
        if (SK.rally) for (const x of live()) x.strain = Math.max(0, x.strain - SK.rally);
        if (k === 'boss' && SK.litany && who('litany')) { for (const x of live()) x.strain = Math.max(0, x.strain - SK.litany); lines.push(['good', `${fn(who('litany'))} led a litany. Strain −${SK.litany}.`]); }
        foe = null;
        beat('win', k === 'boss' ? `The party brought down ${name}.` : `They broke ${name}.`, { b:bark('win', pick(fr, live().length ? live() : hs)) });
      } else { lines.unshift(['bad', `Could not break ${name}.`]); ok = false; beat('lose', `They could not break ${name}.`); foe = null; }
      if (SK.mend) { const hurt = live().sort((a, b) => a.hp / a.max - b.hp / b.max)[0]; if (hurt) hurt.hp = Math.min(hurt.max, hurt.hp + hurt.max * SK.mend); }
      if (bands > 0) for (const x of hs) if (!x.down && x.hp < x.max * 0.4 && bands > 0) { bands--; used.bandage++; x.hp = Math.min(x.max, x.hp + x.max * 0.4); beat('heal', `${fn(x)} bound a wound.`, { t:x.id }); }
    } else if (k === 'trap' && dredge > 0) {
      dredge--; for (const [lk, n] of Object.entries(T.loot)) roll(lk, n * 1.5 * findMult * (1 + (SK.find || 0)));
      const dv = who('dredge') || live()[0];
      lines.push(['good', `${fn(dv)} dived under the trap and came up with a find.`]);
      beat('find', `${fn(dv)} dived under a trap and came up with a find.`, { a:dv.id, s:SKILLS.dredge.name });
    } else if (k === 'trap') {
      const x = pick(r, live());
      if (r() < Math.min(0.9, 0.3 + (SK.trap || 0) + wits * STAT_RULES.trap)) { lines.push(['', `${fn(x)} spotted a rotten floor in time.`]); beat('spot', `${fn(x)} spotted a rotten floor in time.`, { a:x.id, b:[x.id, 'Careful. Step where I step.'] }); }
      else { const v = foeDmg(d) * tide / deepM * 1.4 * O.dmg; x.hp -= v; if (x.hp <= 0) knock(x, lines); addStrain(x, 8 * dm(x)); const what = pick(r, ['fell through rotten boards', 'was caught by a snapping line', 'breathed something foul']); lines.push(['bad', `${fn(x)} ${what}.`]); beat('trap', `${fn(x)} ${what}.`, { t:x.id, v:Math.round(v), b:bark('hit', x) }); }
    } else if (k === 'find') {
      for (const [lk, n] of Object.entries(T.loot)) roll(lk, n * 1.5 * findMult * (1 + (SK.find || 0)));
      if (SK.pearl) roll('coins', 8 * SK.pearl * (1 + d * 0.3));
      for (const x of live()) x.strain = Math.max(0, x.strain - 3);
      const t = pick(r, ['Found a sealed sea chest.', 'Picked over a drowned storehouse.', 'Found a dry corner full of useful things.', 'Pulled a bundle from the weed.']);
      lines.push(['good', t]); beat('find', t, { b:bark('find', pick(fr, live())) });
    } else {
      const vig = SK.vigil || 0, heal = 0.25 * (1 + (SK.campheal || 0)), lv = live();
      if (SK.kindle && who('kindle')) { oil += SK.kindle * oilUse; }
      if (rations >= lv.length) { rations -= lv.length; used.ration += lv.length; for (const x of lv) { x.strain = Math.max(0, x.strain - 15 - vig); x.hp = Math.min(x.max, x.hp + x.max * heal); } lines.push(['good', `Made camp and ate. Strain −${15 + vig}.`]); beat('camp', `They made camp and ate. Strain −${15 + vig}.`, { v:15 + vig, b:bark('camp', pick(fr, lv)) }); }
      else { for (const x of lv) { x.strain = Math.max(0, x.strain - 5 - vig); if (SK.campheal) x.hp = Math.min(x.max, x.hp + x.max * 0.1); } lines.push(['', `Made a cold camp with nothing to eat. Strain −${5 + vig}.`]); beat('camp', `A cold camp with nothing to eat. Strain −${5 + vig}.`, { v:5 + vig, b:bark('cold', pick(fr, lv)) }); }
    }
    for (const x of hs) if (!x.down) x.xp += 6 * d * O.xp * (1 + (SK.bless || 0));
    if (calms > 0) { const x = hs.find(y => !y.down && y.strain >= 60); const cw = who('calm'); if (x && cw) { calms--; x.strain -= SKILLS.calm.calm; lines.push(['good', `${fn(cw)} spoke a calm word to ${fn(x)}.`]); beat('skill', `${fn(cw)} spoke a calm word to ${fn(x)}.`, { a:cw.id, t:x.id, s:SKILLS.calm.name, b:[cw.id, 'Breathe. I have you.'] }); } }
    if (tonics > 0) for (const x of hs) if (!x.down && x.strain >= 70 && tonics > 0) { tonics--; used.tonic++; x.strain -= 30; lines.push(['', `${fn(x)} took a calming tonic.`]); beat('heal', `${fn(x)} took a calming tonic.`, { t:x.id }); }
    // the room's loot for the room type
    if (k !== 'find') for (const [lk, n] of Object.entries(T.loot)) if (lk !== 'coins') roll(lk, n * 0.5 * findMult);
    events.push({ at:(room + 1) * rt, room:room + 1, lines, strain:Object.fromEntries(hs.map(x => [x.id, Math.round(x.strain)])) });
    if (!ok) break;
    const downs = hs.filter(x => x.down).length;
    const turn = O.downs === 'one' ? 1 : O.downs === 'half' ? Math.ceil(hs.length / 2) : Math.max(1, hs.length - 1);
    if (room < kinds.length - 1 && (downs >= turn || hs.some(x => !x.down && x.strain >= O.retreat))) {
      ok = false; events[events.length - 1].lines.push(['bad', 'The party turned back.']); beat('back', 'The party turned back.', { b:bark('back', live()[0]) }); room++; break;
    }
  }
  const done = ok && room >= kinds.length;
  if (SK.home) for (const x of hs) x.strain = Math.max(0, x.strain - SK.home);
  if (events[0] && tide >= 1.25) events[0].lines.unshift(['bad', 'The fog was thick, and what lived in it was hungry.']);
  else if (events[0] && tide <= 0.8) events[0].lines.unshift(['good', 'A quiet tide. The fog lay thin.']);
  if (!done && O.drop && events.length) { for (const k in loot) loot[k] = Math.floor(loot[k] * (1 - O.drop)); events[events.length - 1].lines.push(['bad', 'They pushed too hard and left half their haul in the fog.']); }
  const back = done ? events.length * rt : events.length * rt + Math.round(rt * 0.5);
  // quirks
  const quirks = {};
  for (const x of hs) {
    const own = x.h.quirks;
    if (own.length >= 4) continue;
    if (x.strain >= 80 && r() < 0.3) {
      const opts = Object.keys(QUIRKS).filter(q => !QUIRKS[q].good && !own.includes(q) && (!QUIRKS[q].where || QUIRKS[q].where.includes(tile.type)));
      if (opts.length) quirks[x.id] = pick(r, opts);
    } else if (done && r() < 0.18) {
      const opts = Object.keys(QUIRKS).filter(q => QUIRKS[q].good && !own.includes(q));
      if (opts.length) quirks[x.id] = pick(r, opts);
    }
  }
  if (done && firstClear(tile)) { roll('coins', 30 * d ** 1.5); for (const [lk, n] of Object.entries(T.loot)) roll(lk, n * 3); if (tile.deep) { roll('essence', DEEP.essence * tile.deep); if (tile.boss) roll('relic', 1); } }
  for (const k in used) used[k] = Math.ceil(used[k]);
  const trinket = done ? rollTrinket(tile, r) : null;
  if (rec) beat('end', done ? pick(fr, ['They came home with the fog behind them.', 'The lamp led them home.']) : 'They came home, whole if not victorious.', { done:done ? 1 : 0 });
  // the watch screen also needs the room plan, the tide, each hero's loadout and health, and the oil burned per room
  const watch = rec ? { rooms:kinds, tide:Math.round(tide * 100) / 100, sk:hs.map(x => x.sk), max:hs.map(x => Math.round(x.max)), ou:Math.round(oilUse * 100) / 100 } : undefined;
  return { done, back, events, loot, used, quirks, trinket, rt, beats:rec ? beats : undefined, watch,
    heroes:Object.fromEntries(hs.map(x => [x.id, { strain:Math.round(x.strain), hp:clamp(x.hp / x.max, 0.1, 1), xp:x.xp }])) };
}
// A cleared run may bring a trinket home. A guardian always gives up its own the first time.
function rollTrinket(tile, r) {
  const own = Object.keys(TRINKETS).find(k => TRINKETS[k].boss === tile.id);
  if (own && (!cleared(tile.id) || r() < TRINKET_DROP.bossAgain)) return own;
  if (r() >= Math.min(TRINKET_DROP.max, TRINKET_DROP.base + TRINKET_DROP.perD * tile.d + chartFx('trinket'))) return null;
  return pickTrinket(r, tile.d, tile.type);
}
// Any trinket but the guardians' own: rare ones from danger 3, and ones suited to the tile type twice as likely.
function pickTrinket(r, d, type) {
  const pool = Object.keys(TRINKETS).filter(k => !TRINKETS[k].boss && (TRINKETS[k].rank < 2 || d >= 3));
  const w = pool.map(k => (TRINKETS[k].rank === 1 ? 7 : 3) * (type && TRINKETS[k].where && TRINKETS[k].where.includes(type) ? 2 : 1));
  let x = r() * w.reduce((a, b) => a + b, 0);
  for (let i = 0; i < pool.length; i++) if ((x -= w[i]) < 0) return pool[i];
  return pool[pool.length - 1];
}
const chestAdd = (id, n = 1) => { S.chest[id] = (S.chest[id] || 0) + n; if (S.chest[id] <= 0) delete S.chest[id]; };
// Odds as shown: never 100%, since the tide can always turn.
const pct = w => `${Math.min(99, Math.round(w * 100))}%`;
function odds(tile, ids, sup, order) {
  let win = 0, strain = 0; const n = 60;
  for (let i = 0; i < n; i++) { const o = simRun(tile, ids, sup, order, 1000 + i * 7919); if (o.done) win++; strain += Object.values(o.heroes).reduce((s, h) => s + h.strain, 0) / ids.length; }
  return { win:win / n, strain:strain / n };
}
function sendRun(tileId, ids, sup, order = S.order) {
  const tile = TM[tileId];
  if (!ids.length || activeRuns().length >= maxParties() || runOn(tileId)) return;
  for (const k in sup) if (have(k) < sup[k]) return toast(`Not enough ${RES[k].name.toLowerCase()}`);
  const seed = (now() ^ (S.runId * 2654435761)) >>> 0;
  if (ORDERS[order]) S.order = order;
  const o = simRun(tile, ids, sup, S.order, seed, true);
  for (const k in sup) add(k, -sup[k]);
  // unused supplies come home
  const back = {}; for (const k in sup) back[k] = Math.max(0, sup[k] - (o.used[k] || 0));
  for (const id of ids) heroById(id).out = true;
  S.runs.push({ id:S.runId++, tile:tileId, ids, order:S.order, start:now(), end:now() + o.back, o, back, done:false });
  S.st.runs++;
  toast(`The party set out for ${tile.name}`);
  save();
}
function collect(run) {
  if (run.done || now() < run.end) return null;
  run.done = true;
  const o = run.o, tile = TM[run.tile], first = o.done && firstClear(tile), ups = [];
  for (const [k, n] of Object.entries(o.loot)) add(k, n);
  for (const [k, n] of Object.entries(run.back)) add(k, n);
  for (const id of run.ids) {
    const h = heroById(id); if (!h) continue;
    const r = o.heroes[id]; h.out = false; h.strain = r.strain; h.hp = r.hp;
    if (gainXp(h, r.xp)) ups.push(`${h.name} reached level ${h.lv}.${skillDue(h) ? ' A second skill is ready to choose on their sheet.' : treeDue(h) ? ' A skill tree point is ready to spend on their sheet.' : ''}`);
    if (o.quirks[id] && !h.quirks.includes(o.quirks[id])) h.quirks.push(o.quirks[id]);
  }
  if (o.trinket && TRINKETS[o.trinket]) chestAdd(o.trinket);
  const starsBefore = starsOf(run.tile);
  if (o.done && tile.deep) { S.deep.best = Math.max(S.deep.best, tile.deep); S.deep.clears++; }
  else if (o.done) S.cleared[run.tile] = (S.cleared[run.tile] || 0) + 1;
  const star = starsOf(run.tile) > starsBefore && starsBefore > 0 ? starsOf(run.tile) : 0;
  const adv = bountyProgress(run);
  S.st.collected++; S.st.rooms += o.events.length;
  let beacon = false;
  if (first && tile.boss && !tile.deep) { S.beacons[run.tile] = true; beacon = true; }
  if (first && run.tile === STORM.start && !S.storm.next) S.storm.next = now() + STORM.first * 1000;
  S.runs = S.runs.filter(r => !r.done || r === run).slice(-30);
  // beats are only kept for the latest few homecomings, so the save stays small
  S.runs.filter(r => r.done && r !== run).forEach(r => { if (r.o) { delete r.o.beats; delete r.o.watch; } });
  if (run.o.beats) S.lastRun = run.id;
  return { run, first, beacon, ups, star, adv };
}

// ---------- the bounty board ----------
const bestD = () => Math.max(1, ...Object.keys(S.cleared).filter(id => TM[id]).map(id => TM[id].d));
const bountyText = b => BOUNTIES[b.kind].text.replace('{n}', fmt(b.n)).replace('{times}', b.n === 1 ? 'once' : b.n === 2 ? 'twice' : `${b.n} times`).replace('{type}', b.type ? TYPES[b.type].name.toLowerCase() : '')
  .replace('{tile}', b.tile ? TM[b.tile].name.replace(/^The /, 'the ') : '').replace('{res}', b.res ? RES[b.res].name.toLowerCase() : '').replace('{d}', b.d).replace('a tile of danger 1 or more', 'any tile');
const bountyTip = b => BOUNTIES[b.kind].tip.replace('{type}', b.type ? TYPES[b.type].name.toLowerCase() : '');
const bountyDone = b => b.got >= b.n;
const bountyReady = () => S.board.list.some(bountyDone);
// Post one bounty, built from the tiles already charted and in reach so it can always be done.
function makeBounty(r, t) {
  const known = TILES.filter(x => cleared(x.id) && openTile(x)), best = bestD();
  if (!known.length) return null;
  const deepest = type => Math.max(...known.filter(y => y.type === type).map(y => y.d));
  const taken = new Set(S.board.list.map(b => b.kind + ':' + (b.type || b.tile || b.res || b.d)));
  for (let g = 0; g < 20; g++) {
    const kind = pick(r, Object.keys(BOUNTIES)), K = BOUNTIES[kind];
    const runs = K.n[0] + Math.floor(r() * (K.n[1] - K.n[0] + 1));
    const b = { kind, n:runs };
    if (kind === 'type') { b.type = pick(r, known).type; b.d = deepest(b.type); }
    else if (kind === 'tile') { const pool = known.filter(x => starsOf(x.id) < 5).sort((a, c) => c.d - a.d).slice(0, 6); if (!pool.length) continue; const x = pick(r, pool); b.tile = x.id; b.d = x.d; }
    else if (kind === 'bring') {
      const x = pick(r, known), T = TYPES[x.type], ks = Object.keys(T.loot).filter(k => k !== 'coins' && k !== 'relic' && T.loot[k] >= 1);
      if (!ks.length) continue;
      b.res = pick(r, ks); b.d = deepest(x.type);
      // about `runs` runs' worth at that depth, rounded to 5
      b.n = Math.max(5, Math.round(T.loot[b.res] * 0.7 * 5 * (1 + 0.35 * (b.d - 1)) * runs / 5) * 5);
    } else b.d = Math.max(1, best + (K.d || 0));
    const key = kind + ':' + (b.type || b.tile || b.res || b.d);
    if (taken.has(key)) continue;
    const pay = K.pay * (kind === 'type' || kind === 'tile' || kind === 'bring' ? runs / 2 : 1);
    b.reward = { coins:Math.max(5, Math.round(BOUNTY.coins * b.d ** BOUNTY.grow * pay / 5) * 5) };
    if (b.d >= BOUNTY.essenceAt) b.reward.essence = Math.max(1, Math.round(BOUNTY.essence * b.d * pay));
    if (b.d >= BOUNTY.relicAt && r() < BOUNTY.relic) b.reward.relic = 1;
    if (r() < BOUNTY.trinket) b.trinket = true;
    return Object.assign(b, { id:S.board.seq++, got:0, at:t, until:t + BOUNTY.lasts * 1000 });
  }
  return null;
}
// Post new bounties when due and take down ones that ran out (finished ones stay until claimed).
function boardTick(t) {
  const B = S.board;
  if (clearedCount() < BOUNTY.opens) return;
  if (!B.next) { const r = rng(t); for (let i = 0; i < BOUNTY.first; i++) { const b = makeBounty(r, t); if (b) B.list.push(b); } B.next = t + BOUNTY.every * 1000; dirty = true; return; }
  for (let g = 0; B.next <= t && g < 20; g++) {
    B.list = B.list.filter(b => bountyDone(b) || b.until > B.next);
    if (B.list.length < BOUNTY.slots) { const b = makeBounty(rng(B.next ^ (B.seq * 2654435761)), B.next); if (b) B.list.push(b); }
    B.next += BOUNTY.every * 1000; dirty = true;
  }
  const n = B.list.length; B.list = B.list.filter(b => bountyDone(b) || b.until > t); if (B.list.length !== n) dirty = true;
}
// What a run home did for the board: returns the bounties it moved along.
function bountyProgress(run) {
  const o = run.o, tile = TM[run.tile], adv = [];
  for (const b of S.board.list) {
    if (bountyDone(b)) continue;
    const deep = o.done && tile.d >= b.d;
    const g = b.kind === 'bring' ? o.loot[b.res] || 0
      : b.kind === 'type' ? +(o.done && tile.type === b.type)
      : b.kind === 'tile' ? +(o.done && run.tile === b.tile)
      : b.kind === 'deep' ? +deep
      : b.kind === 'bold' ? +(deep && run.order === 'bold')
      : b.kind === 'calm' ? +(deep && Object.values(o.heroes).every(h => h.strain <= 50)) : 0;
    if (g > 0) { b.got = Math.min(b.n, b.got + g); adv.push({ text:bountyText(b), got:b.got, n:b.n }); }
  }
  return adv;
}
function claimBounty(id) {
  const B = S.board, b = B.list.find(x => x.id === id);
  if (!b || !bountyDone(b)) return;
  for (const [k, n] of Object.entries(b.reward)) add(k, n);
  let tr = null;
  if (b.trinket) { tr = pickTrinket(rng(b.id * 7919 + b.at), b.d, b.type || (b.tile && TM[b.tile].type)); chestAdd(tr); }
  B.list = B.list.filter(x => x !== b); B.done++;
  if (!B.next || B.next > now() + BOUNTY.every * 1000) B.next = now() + BOUNTY.every * 1000;
  toast(`Bounty paid. ${Object.entries(b.reward).map(([k, n]) => `+${fmt(n)} ${RES[k].name.toLowerCase()}`).join(', ')}${tr ? `, and the ${TRINKETS[tr].name.toLowerCase()}` : ''}`);
  save();
}

// ---------- storm nights ----------
const stormOn = () => S.storm.next > 0;
const wallMax = () => (200 + DEFENSES.walls.per * S.def.walls * 1.2 ** Math.max(0, S.def.walls - 1)) * (1 + chartFx('wall'));
const watchers = () => S.heroes.filter(h => ready(h));
function towerDps() {
  const can = DEFENSES.cannons.per * S.def.cannons * 1.25 ** Math.max(0, S.def.cannons - 1);
  const lamp = 4 * (S.lamp + 1) * 1.3 ** S.lamp * (1 + chartFx('lamp'));
  const hs = watchers().reduce((s, h) => s + atk(h) * 0.6, 0) * (1 + chartFx('watch'));
  return { can, lamp, hs, all:can + lamp + hs };
}
function stormStart() {
  const far = Math.max(1, ...Object.keys(S.cleared).map(id => TM[id].d)) * 0.8;
  const waves = Math.min(20, 6 + S.storm.count);
  const str = 20 * 1.35 ** (far - 1) * 1.04 ** S.storm.count * (1 - 0.08 * Object.keys(S.beacons).length) * (1 - projFx('storm'));
  S.storm.sim = { wave:1, waves, str, wall:wallMax(), foes:[], spawn:0, toSpawn:0, pause:2, held:0, t:0, watch:watchers().map(h => h.id) };
  if (!OFF) toast('A storm night is rolling in. Everyone to the walls.');
}
function stormStep(dt) {
  const s = S.storm.sim, dps = towerDps().all;
  s.t += dt;
  if (s.pause > 0) { s.pause -= dt; if (s.pause <= 0) { s.toSpawn = 3 + Math.floor(s.wave / 2); s.spawn = 0; } return; }
  if (s.toSpawn > 0 && (s.spawn -= dt) <= 0) { const hp = s.str * 1.07 ** s.wave; s.foes.push({ hp, max:hp, x:100, y:Math.random(), v:14 + Math.random() * 6 }); s.toSpawn--; s.spawn = 0.9; }
  // the tower shoots the nearest foe
  let left = dps * dt;
  const sorted = s.foes.slice().sort((a, b) => a.x - b.x);
  for (const f of sorted) { if (left <= 0) break; const d = Math.min(f.hp, left); f.hp -= d; left -= d; }
  for (const f of s.foes) { if (f.x > 8) f.x -= f.v * dt; else s.wall -= s.str * 0.06 * dt; }
  s.foes = s.foes.filter(f => f.hp > 0);
  if (s.wall <= 0) return stormEnd(false);
  if (!s.toSpawn && !s.foes.length) {
    s.held = s.wave;
    if (s.wave >= s.waves) return stormEnd(true);
    s.wave++; s.pause = 2;
  }
}
function stormEnd(held) {
  const s = S.storm.sim, loot = { essence:Math.ceil(s.held / 3) + (held ? 3 : 0), salvage:s.held * 2, coins:Math.round(s.held * 15 * (1 + S.storm.count * 0.3)) };
  for (const [k, n] of Object.entries(loot)) if (n > 0) add(k, n);
  const lost = {}; let damaged = null;
  if (!held) {
    for (const k of ['fish', 'wood', 'stone']) { const n = Math.floor(have(k) * 0.1); if (n) { add(k, -n); lost[k] = n; } }
    const opts = BUILDINGS.filter(b => b.make && S.b[b.id].lv && S.b[b.id].w);
    if (opts.length) { damaged = opts[Math.floor(Math.random() * opts.length)].id; S.damaged[damaged] = (OFF ? CUR : now()) + 2 * 3600e3; }
  }
  for (const id of s.watch) { const h = heroById(id); if (h && !h.out) h.strain = Math.min(95, h.strain + 3 * s.held); }
  S.storm.count++; if (held) S.storm.held++;
  S.st.storms++;
  S.storm.last = { held, waves:s.waves, reached:s.held, loot, lost, damaged, at:now(), seen:false };
  S.storm.sim = null; S.storm.next = (OFF ? CUR : now()) + STORM.every * 1000;
  if (!OFF) openSheet({ k:'storm' });
}

// ---------- goals ----------
const GOAL_DONE = {
  fishers:() => S.b.harbour.w >= 2, first_run:() => S.st.runs >= 1, collect:() => S.st.collected >= 1, press:() => S.b.press.w >= 1,
  clear3:() => clearedCount() >= 3, lamp2:() => S.lamp >= 1, hut:() => cleared('signal_hut'), gear1:() => S.gear.weapon >= 1,
  quarry:() => cleared('quarry_ledge'), beacon1:() => !!S.beacons.drowned_chapel, storm1:() => S.storm.held >= 1,
  clear15:() => clearedCount() >= 15, beacon2:() => !!S.beacons.tidal_crypt, lamp5:() => S.lamp >= 4,
  beacon3:() => !!S.beacons.great_rib, heart:() => cleared('fog_heart'),
  star3:() => TILES.some(t => starsOf(t.id) >= 3), bounty5:() => S.board.done >= 5, stars50:() => starsAll() >= 50,
  deep1:() => S.deep.best >= 1, deepkit:() => S.deep.kit >= 1, deep5:() => S.deep.best >= 5, deep10:() => S.deep.best >= 10,
};
const goal = () => GOALS[S.goal];
const goalDone = () => goal() && GOAL_DONE[goal().id] && GOAL_DONE[goal().id]();

// ---------- time ----------
const POPS = {}; // gains made since the last float-up, by building
let OFF = false, dirty = true, CUR = 0; // CUR: the moment the offline catch-up has reached
function step(ms) {
  produce(ms); recover(ms);
  if (stormOn()) {
    if (!S.storm.sim && now() >= S.storm.next && !OFF) stormStart();
    if (S.storm.sim) stormStep(ms / 1000);
  }
}
function catchUp(ms) {
  ms = Math.min(ms, MAX_OFF);
  const before = { res:{ ...S.res }, storms:S.st.storms };
  OFF = true;
  // step in one-minute chunks so the town, recovery and storms interleave
  let t = S.last || now();
  const end = t + ms;
  while (t < end) {
    const d = Math.min(60e3, end - t);
    produce(d); recover(d);
    t += d; CUR = t; finishWorks(t);
    if (stormOn()) {
      if (!S.storm.sim && t >= S.storm.next) { stormStart(); }
      if (S.storm.sim) { let g = 0; while (S.storm.sim && g++ < 20000) stormStep(0.5); }
    }
  }
  OFF = false;
  const gains = Object.keys(RES).map(k => [k, have(k) - (before.res[k] || 0)]).filter(x => Math.abs(x[1]) >= 1);
  const home = S.runs.filter(r => !r.done && now() >= r.end);
  if (ms >= 60e3 && (gains.length || home.length || S.st.storms > before.storms)) openSheet({ k:'welcome', ms, gains, storm:S.st.storms > before.storms, storms:S.st.storms - before.storms });
  dirty = true; save();
}
let lastT = now();
function tick() {
  const n = now(), dt = n - lastT; lastT = n;
  if (dt <= 0) return;
  if (dt > 5000) { S.last = n - dt; catchUp(dt); } else step(dt);
  for (const r of S.runs) if (!r.done && n >= r.end && !r.ping) { r.ping = true; dirty = true; toast(`The party is back from ${TM[r.tile].name}`); }
  finishWorks(n); boardTick(n);
  if (S.recruitAt < n) refreshRecruits();
}

// ---------- art ----------
const PORTRAITS = {
  harpoon:'<path d="M12 40c0-9 4-14 8-14s8 5 8 14z"/><circle cx="20" cy="18" r="6"/><path d="M11 14h18l-3-4h-12z"/><path d="M32 4v30" class="pstroke"/><path d="M29 8l3-5 3 5z"/>',
  lamp:'<path d="M11 40c0-9 4-14 9-14s9 5 9 14z"/><circle cx="20" cy="18" r="6"/><path d="M13 13c2-6 12-6 14 0z"/><rect x="28" y="24" width="7" height="9" rx="1" class="lampfill bw-flicker"/><path d="M29 24h5l-1-3h-3z"/>',
  hood:'<path d="M9 40c0-12 4-26 11-28s11 16 11 28z"/><ellipse cx="20" cy="22" rx="4" ry="5" class="hole"/><path d="M19 30h2v6h-2zM17 32h6v2h-6z" class="hole"/>',
  goggle:'<path d="M11 40c0-9 4-14 9-14s9 5 9 14z"/><circle cx="20" cy="18" r="7"/><circle cx="17" cy="17" r="2.5" class="lens"/><circle cx="23" cy="17" r="2.5" class="lens"/><path d="M12 12l16-2v3l-16 2z"/>',
  diver:'<path d="M10 40c0-9 4-13 10-13s10 4 10 13z"/><circle cx="20" cy="17" r="9"/><circle cx="20" cy="17" r="4.5" class="lens"/><path d="M11 25h18v3H11z"/>',
  warden:'<path d="M10 40c0-9 4-14 10-14s10 5 10 14z"/><path d="M13 22v-6a7 7 0 0 1 14 0v6z"/><path d="M19 4h2v8h-2z"/><path d="M16 17h8v2h-8z" class="hole"/><path d="M33 6v32" class="pstroke"/><path d="M31 10l2-6 2 6z"/>',
};
// Portraits are the hero's own run-scene silhouette (SIL_PICK), framed from the top: hat, head, shoulders and their prop.
// Brass on oxblood; a lamp keeps its glow and glass stays sea-glass. SIL_FRAME in data.js sets the crop per class.
const portraitCache = {};
function portrait(h) {
  const cls = h.cls; if (portraitCache[cls]) return portraitCache[cls];
  const opts = SILHOUETTES[cls], sh = opts && (opts[SIL_PICK[cls] || 0] || opts[0]);
  if (!sh) return `<svg class="bw-portrait" viewBox="0 0 40 40" aria-hidden="true">${PORTRAITS[CLASSES[cls].portrait]}</svg>`;
  const [x, y, w] = SIL_FRAME[cls] || [0, 0, 84];
  const lights = (sh.lights || []).map(([k, cx, cy, r]) => k === 'glow' ? `<circle class="bw-sil-lamp" cx="${cx}" cy="${cy}" r="${Math.max(3, r * 0.5)}"/>` : `<circle class="bw-sil-glass" cx="${cx}" cy="${cy}" r="${r}"/>`).join('');
  return (portraitCache[cls] = `<svg class="bw-portrait" viewBox="${x} ${y} ${w} ${w}" aria-hidden="true"><g stroke="currentColor" stroke-width="2" stroke-linejoin="round">${sh.d.map(d => `<path d="${d}"/>`).join('')}</g>${lights}</svg>`);
}
function sceneSvg() {
  const rain = Array.from({ length:18 }, (_, i) => `<path d="M${(i * 47) % 390} ${(i * 31) % 120}l-6 14"/>`).join('');
  const heavy = Array.from({ length:26 }, (_, i) => `<path d="M${(i * 29 + 11) % 390} ${(i * 53) % 140}l-8 18"/>`).join('');
  return `<svg id="scene" class="scene" viewBox="0 25 390 185" preserveAspectRatio="xMidYMid slice" role="img" aria-label="The lighthouse sweeping its beam over the foggy coast">
<rect y="0" width="390" height="210" class="f-sky"/><rect width="390" height="210" class="bw-flash f-flash" id="flash"/>
<circle cx="330" cy="40" r="16" class="f-moon" opacity=".45"/>
<g id="beacons"></g>
<g class="bw-sweep" style="--origin: 125px 40px"><path id="beam" d="M125 38 L400 0 L400 70 Z" class="f-beam" opacity=".3"/><path d="M125 38 L400 14 L400 52 Z" class="f-lamp" opacity=".18"/></g>
<path d="M0 136 C40 114 70 108 96 112 L116 90 L134 90 L150 116 C190 122 230 144 260 154 L390 154 L390 210 L0 210 Z" class="f-track"/>
<g id="town"></g>
<rect x="114" y="46" width="22" height="46" class="f-stone"/><path d="M114 60h22M114 74h22" class="s-line"/>
<rect x="110" y="34" width="30" height="13" class="f-stone s-line"/><rect x="116" y="36" width="18" height="9" class="f-lamp bw-flicker"/>
<path d="M107 34 L125 20 L143 34 Z" class="f-stone s-line"/><rect x="124" y="14" width="2" height="7" class="f-line"/>
<g class="bw-bob"><path d="M300 156 l12 -20 l4 20 z M298 156h26l-3 5h-20z" class="f-stone"/><circle cx="313" cy="140" r="1.5" class="f-lamp bw-flicker"/></g>
<rect y="154" width="390" height="56" class="f-sea"/>
<g id="foes"></g>
<g class="bw-drift"><path d="M0 162 C60 154 120 170 190 160 C260 150 320 168 390 158 C460 150 520 166 580 160 C650 152 720 168 780 158 L780 210 L0 210 Z" class="f-fog" opacity=".65"/></g>
<g class="bw-drift near"><path d="M0 182 C80 174 150 190 230 178 C300 168 350 184 390 176 C470 168 540 186 620 176 C690 168 740 184 780 176 L780 210 L0 210 Z" class="f-fog-near" opacity=".85"/></g>
<g class="bw-rain s-moon" opacity=".3">${rain}</g><g class="bw-rain s-moon heavy" opacity=".45">${heavy}</g>
</svg>`;
}
function updateScene() {
  const sc = $('#scene'); if (!sc) return;
  sc.classList.toggle('storm', !!S.storm.sim || (stormOn() && S.storm.next - now() < STORM.warn * 1000));
  $('#beam').setAttribute('d', `M125 38 L${180 + S.lamp * 40} ${12 - S.lamp * 3} L${180 + S.lamp * 40} ${64 + S.lamp * 3} Z`);
  // town: a cottage for each built building
  const built = BUILDINGS.filter(b => S.b[b.id].lv > 0);
  $('#town').innerHTML = built.map((b, i) => {
    const x = 8 + (i % 6) * 15, y = 118 - Math.floor(i / 6) * 9 + (i % 2) * 2, lit = S.b[b.id].w > 0 || !b.make;
    return `<path d="M${x} ${y}h11v-7l-5.5-4-5.5 4z" class="f-stone"/>${lit ? `<rect x="${x + 4}" y="${y - 5}" width="3" height="3" class="f-lamp${i % 3 ? '' : ' bw-flicker'}"/>` : ''}`;
  }).join('');
  $('#beacons').innerHTML = Object.keys(S.beacons).map(id => { const t = TM[id], x = 170 + t.x * 45, y = 132 - t.y * 3; return `<circle cx="${x}" cy="${y}" r="5" class="f-lamp bw-flicker" opacity=".25"/><rect x="${x - 1}" y="${y - 1}" width="2" height="2" class="f-lamp"/>`; }).join('');
}
function drawFoes() {
  const g = $('#foes'); if (!g) return;
  const s = S.storm.sim;
  if (!s) { if (g.childElementCount) g.innerHTML = ''; return; }
  g.innerHTML = s.foes.map(f => { const x = 150 + f.x * 2.3, y = 158 + f.y * 18; return `<path d="M${x} ${y}c-4-10 -1-17 4-17s8 7 4 17z" class="f-foe"/><circle cx="${x + 2}" cy="${y - 11}" r="1.4" class="f-danger"/><circle cx="${x + 5.5}" cy="${y - 11}" r="1.4" class="f-danger"/>`; }).join('');
}

// ---------- UI ----------
const U = { page:'map', sheet:null };
let RT = { r:{}, run:{} }; // town rates, refreshed every second
const nav = [['map', 'Map', '<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z"/><path d="M9 4v14M15 6v14"/>'],
  ['party', 'Party', '<circle cx="8" cy="8" r="3"/><circle cx="16" cy="8" r="3"/><path d="M2 20c0-3 3-5 6-5s6 2 6 5M10 20c0-3 3-5 6-5s6 2 6 5"/>'],
  ['town', 'Town', '<path d="M3 20V10l5-4 5 4v10M13 20v-6l4-3 4 3v6M2 20h20"/>'],
  ['lamp', 'Lamp', '<path d="M9 3h6l2 4H7z"/><rect x="8" y="7" width="8" height="9"/><path d="M10 16v3h4v-3M12 10v3"/>']];
const costHtml = c => `<span class="cost">${Object.entries(c).map(([k, n]) => `<span class="${have(k) >= n ? '' : 'short'}">${resIc(k)}${fmt(n)}</span>`).join('')}</span>`;
const bar = (v, cls, label, extra = '') => `<div class="bw-bar ${cls}" role="meter" aria-label="${esc(label)}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(v)}"${extra}><i style="--v: ${clamp(v, 0, 100)}%"></i></div>`;
const heading = t => `<h2 class="bw-heading"><i class="bw-diamond"></i>${t}</h2>`;
const timer = (end, pre = '') => `<span data-end="${end}" data-pre="${esc(pre)}">${pre}${dur(end - now())}</span>`;
const perMin = v => { const a = Math.abs(v); return (v < 0 ? '−' : '+') + (a >= 100 ? fmt(a) : a >= 10 ? Math.round(a) : a >= 0.95 ? a.toFixed(1).replace(/\.0$/, '') : a.toFixed(2).replace(/0$/, '')) + '/m'; };
const resList = ks => ks.map(k => RES[k].name.toLowerCase()).join(' and ');
// The saving-up line under a cost you can't pay yet: how far along, and when town work covers it.
function savingText(cost, r) {
  const big = Object.keys(cost).filter(k => cost[k] > cap(k));
  if (big.length) return [saving(cost, r), `Too much ${resList(big)} for your stores. Raise the warehouse first.`];
  const v = saving(cost, r);
  if (v.stuck.length) {
    const hint = k => k === 'coins' ? 'sell stores on the quay' : MADE.has(k) ? (b => unlocked(b) ? `put villagers on the ${b.name.toLowerCase()}` : `clear ${TM[b.unlock].name} to open the ${b.name.toLowerCase()}`)(BUILDINGS.find(b => b.make && (b.make.out[k] || (b.make.bonus && b.make.bonus[0] === k)))) : `bring ${RES[k].name.toLowerCase()} back from the fog`;
    const tips = [...new Set(v.stuck.map(hint))].slice(0, 2).join(', and ');
    return [v, `Short on ${resList(v.stuck)}: ${tips}.`];
  }
  return [v, `Ready in about ${dur(v.eta)}`];
}
function saveUp(cost) {
  if (canPay(cost)) return '';
  const [v, t] = savingText(cost, RT.r);
  return `<div class="bw-save" data-cost="${esc(JSON.stringify(cost))}">${bar(v.frac * 100, 'solid', 'Saved toward this')}<span class="bw-meta"><span>${esc(t)}</span></span></div>`;
}
// The cycle bar on a working building: fills toward the next batch, flows when batches come faster than you can see.
function cycleState(b, run) {
  const st = S.b[b.id], p = period(b.id), step = p / st.w;
  if ((run[b.id] ?? 1) < 0.02) return { mode:'stall', v:st.acc / p * 100 };
  if (step < 1500) return { mode:'flow', v:100 };
  return { mode:'cycle', v:clamp(st.acc / p * 100, 0, 100), left:(p - st.acc) / st.w };
}

// The Next up strip: the soonest things that will happen, so there's always a reason to look back in.
function nextUp() {
  const t = now(), items = [];
  for (const r of S.runs) if (!r.done) items.push(t >= r.end ? { at:0, nav:'map', txt:'Party home', ready:true } : { at:r.end, nav:'map', txt:'Party back' });
  if (goalDone()) items.push({ at:0, nav:'map', txt:'Log entry to claim', ready:true });
  if (bountyReady()) items.push({ at:0, nav:'map', txt:'Bounty to claim', ready:true });
  else if (S.board.next && S.board.list.length < BOUNTY.slots) items.push({ at:S.board.next, nav:'map', txt:'New bounty' });
  if (S.storm.sim) items.push({ at:0, nav:'lamp', txt:`Storm, wave ${S.storm.sim.wave}`, bad:true });
  else if (stormOn()) items.push({ at:S.storm.next, nav:'lamp', txt:'Storm', bad:S.storm.next - t < STORM.warn * 1000 });
  if (idle() > 0) items.push({ at:0, nav:'town', txt:`${idle()} idle`, ready:true });
  else if (S.pop < popCap()) items.push({ at:t + 180e3 - S.popAcc, nav:'town', txt:'Villager' });
  if (S.recruitAt > t) items.push({ at:S.recruitAt, nav:'party', txt:'New recruits' });
  if (S.works) { const p = PROJECTS.find(x => x.id === S.works.id); if (p) items.push({ at:S.works.end, nav:'town', txt:`${p.name} ${stageName((S.proj[p.id] || 0) + 1)}` }); }
  items.sort((a, b) => a.at - b.at);
  // After the clocks: one lasting-bonus chip per project with a finished stage. Tap for the full list.
  const buffs = PROJECTS.filter(p => S.proj[p.id]).map(p => `<button type="button" class="bw-next-item buff" data-buffs>${esc(p.name)} ${stageName(S.proj[p.id])}</button>`);
  return items.slice(0, 3).map(i => `<button type="button" class="bw-next-item${i.ready ? ' good' : ''}${i.bad ? ' bad' : ''}" data-nav="${i.nav}">${esc(i.txt)}${i.at ? ` ${timer(i.at)}` : ''}</button>`).join('') + buffs.join('');
}
function goalPanel() {
  const g = goal();
  if (!g) return '';
  const done = goalDone();
  return `<div class="bw-panel goal${done ? ' ready' : ''}"><div class="row"><span class="bw-label">Keeper’s log · ${S.goal + 1} of ${GOALS.length}</span></div>
    <p class="goal-text">${esc(g.text)}</p><div class="row between">${costHtml(g.reward).replace('class="cost"', 'class="cost reward"')}
    ${done ? '<button class="bw-btn primary" data-claim>Claim</button>' : ''}</div></div>`;
}
// ---------- the run scene ----------
// Shadow play: every figure is black ink with a lamplit rim on its upper left; only lamps, glass and eyes glow.
// Shapes live in data.js (SILHOUETTES, FOE_SIL). flip mirrors a foe so it faces the party.
const silCache = {};
function silSvg(shape, scale, flip) {
  const paths = shape.d.map(d => `<path d="${d}"/>`).join('');
  const lights = (shape.lights || []).map(([k, x, y, r]) => k === 'glow' ? `<g class="bw-flicker"><circle class="bw-sil-halo" cx="${x}" cy="${y}" r="${r * 2.2}"/><circle class="bw-sil-lamp" cx="${x}" cy="${y}" r="${r * 0.45}"/></g>`
    : `<circle class="${k === 'eye' ? 'bw-sil-eye' : 'bw-sil-glass'}" cx="${x}" cy="${y}" r="${r}"/>`).join('');
  return `<g transform="scale(${scale})${flip ? ' translate(80 0) scale(-1 1)' : ''}"><g class="bw-sil-rim" transform="translate(-2.2 -1.2)">${paths}</g><g class="bw-sil-ink">${paths}</g>${lights}</g>`;
}
function sil(cls) {
  const id = 'h' + cls; if (silCache[id]) return silCache[id];
  const opts = SILHOUETTES[cls] || SILHOUETTES.harpooner, shape = opts[SIL_PICK[cls] || 0] || opts[0], s = 0.74;
  return (silCache[id] = { svg:silSvg(shape, s, false), w:80 * s, h:120 * s });
}
function foeSil(name, boss) {
  const m = FOE_SIL_MATCH.find(([w]) => (name || '').includes(w)), key = boss ? 'boss' : m ? m[1] : 'drowned', id = 'f' + key;
  if (silCache[id]) return silCache[id];
  const s = boss ? 1.1 : 0.85;
  return (silCache[id] = { svg:silSvg(FOE_SIL[key], s, true), w:80 * s, h:120 * s });
}
const STAGE = { w:360, h:180, floor:160, beat:900 };
const stageX = i => 204 - i * 60; // rank 1 at index 0 stands nearest the foe
// The frames of a run: its beats, or for runs rolled before the scene existed, one plain frame per log line.
function stageFrames(r) {
  if (r.o.beats && r.o.beats.length) return r.o.beats;
  return r.o.events.flatMap(e => e.lines.map(([c, l]) => ({ r:e.room, k:'walk', c:l, h:r.ids.map(id => [100, e.strain[id] || 0, 0]) })));
}
function stageHtml(r, key) {
  const hs = r.ids.map(heroById).filter(Boolean);
  // backlit fog, then black arches with the fog showing through, then the dark, then the figures in ink
  const fl = STAGE.floor, arches = Array.from({ length:10 }, (_, i) => { const x = i * 44 - 8; return `<path class="bw-stage-arch" fill-rule="evenodd" d="M${x} 0h44v${fl}h-44zM${x + 7} ${fl}V74a15 15 0 0 1 30 0V${fl}z"/>`; }).join('');
  const figs = hs.map(h => { const s = sil(h.cls); return `<g class="bw-stage-fig" data-fig="${h.id}"><g class="bw-stage-sprite">${s.svg}</g></g>`; }).join('');
  return `<div class="bw-stage" data-stage="${key}" data-run="${r.id}"><svg viewBox="0 0 ${STAGE.w} ${STAGE.h}" aria-hidden="true">
    <defs><radialGradient id="bg${key}" gradientUnits="userSpaceOnUse" cx="170" cy="118" r="210"><stop offset="0" style="stop-color: var(--c-fog-near)"/><stop offset=".45" style="stop-color: var(--c-fog)"/><stop offset="1" style="stop-color: var(--c-sky)"/></radialGradient><radialGradient id="gl${key}"><stop offset="0" style="stop-color: var(--c-lamp); stop-opacity: .3"/><stop offset="1" style="stop-color: var(--c-lamp); stop-opacity: 0"/></radialGradient><radialGradient id="dk${key}" gradientUnits="userSpaceOnUse" cx="150" cy="120" r="230"><stop offset="0" style="stop-color: var(--c-void); stop-opacity: 0"/><stop offset=".5" style="stop-color: var(--c-void); stop-opacity: .2"/><stop offset="1" style="stop-color: var(--c-void); stop-opacity: .95"/></radialGradient></defs>
    <rect width="${STAGE.w}" height="${STAGE.h}" fill="url(#bg${key})"/>
    <g class="bw-flicker"><circle class="bw-stage-glow" cx="130" cy="110" r="80" fill="url(#gl${key})"/></g>
    <g class="bw-stage-arches">${arches}</g><rect class="bw-stage-floor" y="${fl}" width="${STAGE.w}" height="${STAGE.h - fl}"/><rect class="bw-stage-edge" y="${fl}" width="${STAGE.w}" height="1"/>
    <rect class="bw-stage-dark" width="${STAGE.w}" height="${STAGE.h}" fill="url(#dk${key})"/>
    <g class="bw-stage-camp" style="display: none"><g class="bw-flicker"><circle class="bw-sil-halo" cx="138" cy="${fl - 8}" r="22"/></g><path class="bw-sil-ink" d="M126 ${fl}l12-22 12 22z"/><circle class="bw-sil-lamp" cx="138" cy="${fl - 8}" r="4"/></g>
    ${figs}<g class="bw-stage-fig" data-fig="foe"></g>
    <rect class="bw-stage-bar" x="256" y="24" width="96" height="5" style="display: none"/><rect class="bw-stage-bar on" x="256" y="24" width="96" height="5" style="display: none"/></svg>
    <span class="bw-stage-foe"></span><span class="bw-stage-tag" hidden>In the dark</span><div class="bw-stage-fx"></div>
    <div class="bw-stage-cap"></div>
    <div class="bw-stage-party">${hs.map((h, i) => `<div data-mini="${i}"><span>${esc(h.name.split(' ')[0])}</span>${bar(100, 'solid', h.name + ' health')}${bar(0, 'ok', h.name + ' strain')}</div>`).join('')}</div></div>`;
}
// Which frame to show and whether the party is walking. Live: each room's beats play as the run reaches the room.
const watched = r => !!(U.sheet && U.sheet.k === 'watch' && U.sheet.live && U.sheet.id === r.id && document.visibilityState === 'visible' && now() < r.end);
// A watched run skips the walking: once a room's beats have played (WATCH.beat each) and the party has walked WATCH.walk,
// its start and end move back so the next room begins now. U.wroom holds the room on screen and when it started (performance time).
function watchStep(r, t) {
  const rt = r.o.rt; if (!rt || !r.o.beats) return;
  const el = now() - r.start, room = Math.floor(el / rt) + 1;
  if (!U.wroom || U.wroom.id !== r.id || U.wroom.room !== room) U.wroom = { id:r.id, room, t0:t };
  const n = stageFrames(r).filter(f => f.r === room).length;
  if (t - U.wroom.t0 < n * WATCH.beat + WATCH.walk) return;
  const jump = room * rt - el; r.start -= jump; r.end = Math.max(now(), r.end - jump);
  document.querySelectorAll('#sheet [data-end]').forEach(e => { e.dataset.end = r.end; });
}
function stageAt(r, t) {
  const F = stageFrames(r), rt = r.o.rt;
  if (!rt || !r.o.beats || t >= r.end) return { i:F.length - 1, walk:false };
  const el = t - r.start, room = Math.floor(el / rt) + 1, inRoom = el - (room - 1) * rt;
  const idx = F.map((f, i) => f.r === room ? i : -1).filter(i => i >= 0);
  if (!idx.length) { let last = 0; F.forEach((f, i) => { if (f.r < room) last = i; }); return { i:last, walk:true }; }
  if (watched(r) && U.wroom && U.wroom.id === r.id && U.wroom.room === room) { const n = Math.floor((performance.now() - U.wroom.t0) / WATCH.beat); return { i:idx[Math.min(n, idx.length - 1)], walk:n >= idx.length }; }
  const bd = Math.min(STAGE.beat, rt * 0.85 / idx.length), n = Math.floor(inRoom / bd);
  return { i:idx[Math.min(n, idx.length - 1)], walk:n === 0 || n >= idx.length };
}
// Draws one frame into a stage element, in place, so nothing re-renders and CSS motion keeps running.
function stageDraw(el, r, i, walk) {
  const F = stageFrames(r), f = F[i]; if (!f) return;
  const key = i + (walk ? 'w' : '');
  if (el.dataset.at === key) return;
  const fresh = el.dataset.fi !== String(i); el.dataset.at = key; el.dataset.fi = i;
  el.classList.toggle('bw-stage-walk', walk && !f.f);
  const hs = r.ids, alive = hs.filter((id, k) => !f.h[k][2]), down = hs.filter((id, k) => f.h[k][2]), order = [...alive, ...down];
  hs.forEach((id, k) => {
    const g = el.querySelector(`[data-fig="${id}"]`); if (!g) return;
    const h = heroById(id), s = sil(h ? h.cls : 'harpooner'), pos = order.indexOf(id), isDown = !!f.h[k][2];
    let dx = 0; if (fresh) { if (f.k === 'strike' && !isDown) dx = 8; if (f.a === id) dx = 12; if (f.t === id && ['blow', 'trap'].includes(f.k)) dx = -6; }
    g.style.transform = `translate(${stageX(pos) + dx}px, ${STAGE.floor - s.h + (isDown ? 10 : 0)}px)`;
    g.classList.toggle('bw-down', isDown); g.classList.toggle('bw-lunge', fresh && !isDown && (f.a === id || (f.k === 'strike' && !f.a))); g.classList.toggle('bw-hit', fresh && f.t === id && ['blow', 'trap'].includes(f.k));
    const mini = el.querySelector(`[data-mini="${k}"]`); if (mini) { const [hp, st] = f.h[k], bars = mini.querySelectorAll('.bw-bar'); bars[0].querySelector('i').style.setProperty('--v', hp + '%'); bars[1].className = `bw-bar ${strainCls(st)}`; bars[1].querySelector('i').style.setProperty('--v', st + '%'); }
  });
  const fg = el.querySelector('[data-fig="foe"]'), bars = el.querySelectorAll('.bw-stage-bar');
  if (f.f) {
    const sp = foeSil(f.f[0], f.f[2]);
    if (fg.dataset.n !== f.f[0]) { fg.innerHTML = `<g class="bw-stage-sprite">${sp.svg}</g>`; fg.dataset.n = f.f[0]; }
    fg.style.transform = `translate(${270 - (fresh && f.k === 'blow' ? 14 : 0) + (fresh && f.k === 'strike' ? 6 : 0)}px, ${STAGE.floor - sp.h}px)`;
    fg.classList.toggle('bw-struck', fresh && (f.k === 'strike' || (f.k === 'skill' && !!f.v))); fg.classList.toggle('bw-lunge', fresh && f.k === 'blow'); fg.style.opacity = 1;
    bars.forEach(b => { b.style.display = ''; }); bars[1].setAttribute('width', Math.round(96 * f.f[1] / 100));
    el.querySelector('.bw-stage-foe').textContent = f.f[0];
  } else { fg.style.opacity = 0; bars.forEach(b => { b.style.display = 'none'; }); el.querySelector('.bw-stage-foe').textContent = ''; }
  el.querySelector('.bw-stage-tag').hidden = !f.dk; el.classList.toggle('bw-stage-unlit', !!f.dk);
  el.querySelector('.bw-stage-camp').style.display = f.k === 'camp' ? '' : 'none';
  const glow = el.querySelector('.bw-stage-glow'); if (glow) glow.setAttribute('r', f.dk ? 0 : Math.min(110, 50 + (f.oil || 0) * 6));
  el.querySelector('.bw-stage-dark').style.opacity = f.dk ? 1 : 0.6;
  const cap = el.querySelector('.bw-stage-cap'); cap.textContent = f.c || ''; cap.classList.toggle('bw-big', ['win', 'end', 'back'].includes(f.k) && (f.k !== 'win' || !!(F[i - 1] && F[i - 1].f && F[i - 1].f[2])));
  const wr = el.closest('.bw-watch'); if (wr) watchDraw(wr, r, F, i);
  if (!fresh) return;
  // a float over whoever it's about, and a bark over whoever speaks
  const fx = el.querySelector('.bw-stage-fx'); fx.innerHTML = '';
  const W = el.clientWidth / STAGE.w, at = id => id === 'foe' ? 310 : stageX(order.indexOf(id)) + 32;
  const float = (x, y, text, cls) => { fx.insertAdjacentHTML('beforeend', `<div class="bw-stage-float ${cls}" style="left:${Math.round(x * W)}px; top:${Math.round(y * W)}px">${esc(text)}</div>`); };
  if (f.k === 'strike' && f.v) float(at('foe'), 70, `−${f.v}`, '');
  if ((f.k === 'blow' || f.k === 'trap') && f.t) float(at(f.t), 60, `−${f.v}`, 'bad');
  if (f.k === 'skill' && f.s) float(at(f.a), 52, f.s, 'bw-skill');
  if (f.k === 'camp') float(140, 90, `Strain −${f.v}`, 'good');
  if (f.k === 'heal' && f.t) float(at(f.t), 60, 'Patched up', 'good');
  if (f.b && f.b[1] && hs.includes(f.b[0])) {
    const x = clamp(at(f.b[0]), 80, f.f ? 150 : STAGE.w - 80), bad = ['blow', 'down', 'trap', 'back'].includes(f.k) || f.dk;
    fx.insertAdjacentHTML('beforeend', `<div class="bw-stage-bark${bad ? ' bad' : ''}" style="left:${Math.round(x * W)}px">${f.s && f.a === f.b[0] ? `<b>${esc(f.s)}</b>` : ''}“${esc(f.b[1])}”</div>`);
  }
}
// Every frame: move each stage on screen to where its run is (live), or where its replay clock is.
function stageTick(t) {
  for (const el of document.querySelectorAll('[data-stage]')) {
    const r = S.runs.find(x => x.id === +el.dataset.run); if (!r || !r.o) continue;
    if (el.dataset.stage === 'replay' && U.replay) {
      const F = stageFrames(r), rp = U.replay;
      if (!rp.paused) rp.pos = Math.min(F.length - 1 + 0.999, rp.pos + (t - (rp.last || t)) / STAGE.beat * rp.speed);
      rp.last = t;
      const i = Math.min(F.length - 1, Math.floor(rp.pos));
      stageDraw(el, r, i, F[i] && F[i].k === 'walk');
      if (i >= F.length - 1 && !rp.paused) { rp.paused = true; const b = document.querySelector('[data-replay="play"]'); if (b) b.textContent = 'Watch again'; }
    } else { const s = stageAt(r, now()); stageDraw(el, r, s.i, s.walk); }
  }
}
// The popup's words, from the tables in data.js. A skill tapped in the planner also offers to take it or leave it.
function tipHtml(key) {
  const [kind, id, extra] = key.split(':'), head = (name, sub) => `<b class="bw-tip-name">${esc(name)}</b>${sub ? `<span class="bw-label">${esc(sub)}</span>` : ''}`;
  if (kind === 'skill' && SKILLS[id]) {
    const k = SKILLS[id], h = extra ? heroById(+extra) : null, on = h && activeSkills(h).includes(id);
    let t = head(k.name, `${CLASSES[k.cls].name} skill${k.ranks ? ` · ranks ${k.ranks.join(' and ')}` : ''}`) + `<p>${esc(k.text)}</p>`;
    if (h && !h.out && heroSkills(h).includes(id)) t += `<p class="small dim">${on ? `${esc(h.name.split(' ')[0])} takes this on runs.` : `Left at home. ${esc(h.name.split(' ')[0])} takes ${LOADOUT} skills; taking this one leaves the oldest pick behind.`}</p>${on ? '' : `<button class="bw-btn primary wide" data-load="${h.id}:${id}">Take it on runs</button>`}`;
    return t;
  }
  if (kind === 'quirk' && QUIRKS[id]) { const q = QUIRKS[id]; return head(q.name, q.good ? 'Good quirk' : 'Bad quirk') + `<p>${quirkText(q)}</p>${q.good ? '' : '<p class="small dim">The chapel in town can treat bad quirks.</p>'}`; }
  if (kind === 'trinket' && TRINKETS[id]) { const t = TRINKETS[id]; return head(t.name, `${RANKS[t.rank]} trinket`) + `<p>${quirkText(t)}</p><p class="small dim"><i>${esc(t.text)}</i></p>`; }
  if (kind === 'cls' && CLASSES[id]) { const c = CLASSES[id]; return head(c.name, c.reach === 'melee' ? 'Melee' : 'Ranged') + `<p>${esc(c.perk)}</p><p class="small dim">${esc(TIPS[c.reach].text)}</p>`; }
  if (kind === 'res' && RES[id]) return head(RES[id].name) + `<p>${esc(RES[id].use || '')}</p>`;
  if (kind === 'room' && ROOM_KINDS[id]) return head(ROOM_KINDS[id].name, 'Room') + `<p>${esc(ROOM_KINDS[id].text)}</p>`;
  if (kind === 'order' && ORDERS[id]) return head(ORDERS[id].name, 'Orders') + `<p>${esc(ORDERS[id].text)}</p>`;
  if (kind === 'term' && TIPS[id]) return head(TIPS[id].name) + `<p>${esc(TIPS[id].text)}</p>`;
  return '';
}
function openTip(key) {
  const html = tipHtml(key), el = $('#tip'); if (!html) return;
  el.innerHTML = `<div class="bw-tip-card bw-panel" role="dialog" aria-label="What this is">${html}<button class="bw-btn wide" data-tipclose>Got it</button></div>`;
  el.hidden = false; el.dataset.key = key;
}
const closeTip = () => { const el = $('#tip'); if (el && !el.hidden) { el.hidden = true; el.innerHTML = ''; } };
// The watch screen: the scene plus everything behind it, for a live run or a replay. watchDraw fills it each new frame.
function watchHtml(r, live) {
  const hs = r.ids.map(heroById).filter(Boolean);
  return `<div class="bw-watch" data-watchrun="${r.id}"><div class="bw-meta bw-watch-meta"></div><div class="bw-watch-rooms"></div>
    ${stageHtml(r, live ? 'w' + r.id : 'replay')}
    <div class="bw-watch-foe" hidden></div>
    <div class="bw-watch-party">${hs.map(h => `<div class="bw-watch-hero" data-wh="${h.id}"></div>`).join('')}</div>
    <div class="bw-watch-kit"></div>
    <span class="bw-label">What happened</span><ul class="bw-log bw-watch-log"></ul></div>`;
}
function watchDraw(root, r, F, i) {
  const f = F[i], w = r.o.watch || {}, t = TM[r.tile], live = !root.closest('[data-replaysheet]');
  const sk = (k, s, tip) => `<span class="bw-chip ${s}"${tip ? tipAt('term', tip) : ''}>${esc(k)}</span>`;
  // header: room, tide, orders, time
  const tide = w.tide ? (w.tide < 0.9 ? 'Quiet tide' : w.tide > 1.1 ? 'Hungry tide' : 'Usual tide') : '';
  root.querySelector('.bw-watch-meta').innerHTML = `<span>Room ${Math.min(f.r, t.rooms)} of ${t.rooms}${tide ? ` · <u${tipAt('term', 'tide')}>${tide}</u>` : ''} · <u${tipAt('order', r.order || 'steady')}>${esc((ORDERS[r.order] || ORDERS.steady).name)}</u></span><span>${live && now() < r.end ? `${timer(r.end, '')} left · <b class="bw-watch-speed">Fast</b>` : f.k === 'end' ? (r.o.done ? 'Cleared' : 'Turned back') : 'Replay'}</span>`;
  // room track: rooms reached show their kind, the current one is lit, the rest wait in the fog
  const reached = Math.max(...F.slice(0, i + 1).map(x => x.r));
  root.querySelector('.bw-watch-rooms').innerHTML = Array.from({ length:t.rooms }, (_, n) => {
    const k = w.rooms && w.rooms[n], on = n + 1 === f.r && f.k !== 'end', seen = n + 1 <= reached && k;
    return `<span class="bw-watch-room${on ? ' on' : ''}${seen ? '' : ' dim'}" title="${seen ? ROOM_KINDS[k].name : 'Not yet seen'}"${seen ? tipAt('room', k) : ''}>${seen ? icon(ROOM_KINDS[k].icon) : ''}</span>`;
  }).join('');
  // the foe
  const fo = root.querySelector('.bw-watch-foe');
  if (f.f) { fo.hidden = false; fo.innerHTML = `<div class="row between"><b>${esc(f.f[0][0].toUpperCase() + f.f[0].slice(1))}</b>${f.f[2] ? sk('Guardian', 'bad', 'guardian') : ''}</div>${bar(f.f[1], 'danger', 'Foe health')}<div class="bw-meta"><span>Health ${f.f[4] != null ? fmt(f.f[4]) : f.f[1] + '%'}</span><span>${f.f[3] ? `Hits for about ${fmt(f.f[3])}` : ''}</span></div>`; }
  else fo.hidden = true;
  // party cards in rank order: health, strain against the turn-back line, loadout lit as it fires
  const fired = {}; F.slice(0, i + 1).forEach(x => { if (x.s && x.a) fired[x.a + ':' + x.s] = (fired[x.a + ':' + x.s] || 0) + 1; });
  const back = (ORDERS[r.order] || ORDERS.steady).retreat, alive = r.ids.filter((id, k) => !f.h[k][2]);
  r.ids.forEach((id, k) => {
    const el = root.querySelector(`[data-wh="${id}"]`), h = heroById(id); if (!el || !h) return;
    const [hp, st, dn] = f.h[k], max = w.max ? w.max[k] : 0, rank = dn ? 0 : alive.indexOf(id) + 1;
    const tag = dn ? sk('Down', 'bad', 'down') : st >= 75 ? sk('Shaken', 'bad', 'shaken') : st >= 50 ? sk('Uneasy', '', 'uneasy') : '';
    const skills = (w.sk ? w.sk[k] : activeSkills(h)).map(sid => { const S0 = SKILLS[sid]; if (!S0) return ''; const n = fired[id + ':' + S0.name] || 0, now0 = f.a === id && f.s === S0.name; return `<span class="bw-chip${now0 ? ' good bw-watch-fire' : n ? '' : ' dim'}"${tipAt('skill', sid)}>${esc(S0.name)}${n ? ` ×${n}` : ''}</span>`; }).join('');
    el.className = `bw-watch-hero${dn ? ' bw-down' : ''}${f.t === id && ['blow', 'trap'].includes(f.k) ? ' bw-hit' : ''}`;
    el.innerHTML = `<div class="bw-watch-head">${portrait(h)}<div><b>${esc(h.name.split(' ')[0])}</b><small class="dim">${rank ? 'Rank ' + rank : 'Out of the fight'} · ${esc(CLASSES[h.cls].name)}</small></div>${tag}</div>
      <div class="bw-meta"><span>Health</span><span>${max ? `${fmt(Math.round(max * hp / 100))} / ${fmt(max)}` : hp + '%'}</span></div>${bar(hp, 'solid', h.name + ' health')}
      <div class="bw-meta"><span>Strain</span><span>${st} · <u${tipAt('term', 'turnback')}>turns back at ${back}</u></span></div><div class="bw-watch-strain">${bar(st, strainCls(st), h.name + ' strain')}<b class="bw-bar-mark" style="left: ${back}%"></b></div>
      <div class="bw-watch-skills">${skills}</div>`;
  });
  // supplies left and loot so far
  const sp = f.sp || [f.oil || 0, 0, 0, 0], ou = w.ou || 1, loot = (F.slice(0, i + 1).reverse().find(x => x.l) || {}).l || {};
  const rooms = Math.floor(sp[0] / ou);
  root.querySelector('.bw-watch-kit').innerHTML = `<div class="bw-watch-sup"><span${tipAt('res', 'oil')}>${resIc('oil')}${fmt(Math.floor(sp[0]))}<small>${f.dk ? 'in the dark' : rooms ? `${rooms} more ${rooms === 1 ? 'room' : 'rooms'} of light` : 'dark from the next room'}</small></span><span${tipAt('res', 'ration')}>${resIc('ration')}${sp[1]}</span><span${tipAt('res', 'bandage')}>${resIc('bandage')}${sp[2]}</span><span${tipAt('res', 'tonic')}>${resIc('tonic')}${sp[3]}</span></div>
    ${Object.keys(loot).length ? `<div class="cost reward">${Object.entries(loot).map(([k, n]) => `<span>${resIc(k)}+${fmt(n)}</span>`).join('')}</div>` : '<p class="small dim">Nothing found yet.</p>'}`;
  // the log, newest first
  const bad = ['blow', 'down', 'trap', 'lose', 'back'], good = ['win', 'find', 'heal', 'camp', 'spot', 'skill'];
  root.querySelector('.bw-watch-log').innerHTML = F.slice(Math.max(0, i - 29), i + 1).reverse().map(x => `<li><span class="bw-label">Room ${x.r}</span><span class="${bad.includes(x.k) ? 'bad' : good.includes(x.k) ? 'good' : ''}">${esc(x.c || '')}</span></li>`).join('');
}
function watchSheet(s) {
  const r = S.runs.find(x => x.id === s.id); if (!r || !r.o) return '<p class="small dim">That run has gone from the log.</p>';
  const t = TM[r.tile];
  if (s.live) return `<h2 class="bw-title">${esc(t.name)}</h2>${watchHtml(r, true)}<button class="bw-btn wide" data-close>Back to the map</button>`;
  const rp = U.replay || {};
  return `<div data-replaysheet><h2 class="bw-title">${esc(t.name)}</h2>
    <div class="row"><button class="bw-btn primary" data-replay="play">${rp.paused ? 'Play' : 'Pause'}</button><button class="bw-btn" data-replay="speed" aria-label="Playback speed">×${rp.speed || 1}</button><button class="bw-btn" data-replay="skip">Skip to the end</button></div>
    ${watchHtml(r, false)}<button class="bw-btn wide" data-close>Done</button></div>`;
}
function runPanel(r) {
  const t = TM[r.tile], el = now() - r.start, back = now() >= r.end, o = r.o;
  const seen = o.events.filter(e => e.at <= el), last = seen.slice(-2).reverse();
  const hs = r.ids.map(id => heroById(id)).filter(Boolean);
  const total = r.end - r.start;
  return `<div class="bw-panel run"><div class="row between"><h3 class="bw-panel-title">${esc(t.name)}</h3><span class="bw-stat"><small>${back ? 'Home' : timer(r.end, '')}</small></span></div>
    ${stageHtml(r, 'r' + r.id)}
    <div class="row"><span class="bw-label">Rooms</span>${bar(seen.length / t.rooms * 100, 'solid', 'Rooms done', ` data-run="${r.id}"`)}<span class="bw-stat"><small>${seen.length}/${t.rooms}</small></span></div>
    ${back ? `<button class="bw-btn primary wide" data-collect="${r.id}">Welcome them home</button>` : `<div class="bw-meta"><span>${hs.map(h => esc(h.name.split(' ')[0])).join(', ')}</span><span data-way="${r.start}:${total}">${Math.round(el / total * 100)}% of the way</span></div>${o.beats ? `<button class="bw-btn wide" data-watchlive="${r.id}">Watch</button>` : ''}`}</div>`;
}
// The Keeper's chart: a button on the Map, and a sheet with the four branches.
// Strain explained, built from the live numbers so it stays true when they change.
function strainHelp() {
  const b = beds(), o = ORDERS;
  return `<h2 class="bw-title">Strain</h2><p class="small">How worn down a hero is, from 0 to 100.</p>
    ${heading('What raises it')}<ul class="qlist small"><li>Every room walked, and more in the dark when the oil runs out.</li><li>Fights, more for long ones and guardians. Traps, and being knocked down.</li><li>Low Nerve and some quirks raise it faster. A chaplain in the party, high Nerve and some skills slow it.</li></ul>
    ${heading('What it does')}<ul class="qlist small"><li>On a run, the party turns back when anyone reaches ${o.steady.retreat}. Cautious orders take ${Math.round((1 - o.cautious.strain) * 100)}% less strain; Bold takes ${Math.round((o.bold.strain - 1) * 100)}% more.</li><li>At 100 a hero stops fighting.</li><li>Ending a run at 80 or more may bring home a bad quirk.</li><li>At home: 50 and up is Uneasy, 75 and up is Shaken. Shaken heroes can’t go out or stand the walls on storm nights.</li><li>Heroes who set out strained turn back sooner, so the odds drop.</li></ul>
    ${heading('What lowers it')}<ul class="qlist small"><li>Rest at home: 10 an hour. Beds are faster: tavern and infirmary 3 times, chapel 5 times. You have ${b.length} ${b.length === 1 ? 'bed' : 'beds'}; the most strained heroes get them.</li><li>On a run: camps with rations −15, finds −3, calming tonics −30 at 70 or more.</li><li>The bathhouse project and the Keeper’s chart make it lighter.</li></ul>
    <button class="bw-btn wide" data-close>Got it</button>`;
}
function chartButton() {
  const m = marks(), ready = chartReady();
  return `<button class="bw-panel chartbtn${ready ? ' due' : ''}" data-chart><span class="row between"><span class="bw-label">The Keeper’s chart</span><b class="bw-stat">${m} <small>${m === 1 ? 'mark' : 'marks'}</small></b></span><span class="small ${ready ? 'goodc' : 'dim'}">${ready ? 'You can mark something new on the chart.' : 'Lasting bonuses, paid for in marks from charting, beacons, the log and storms.'}</span></button>`;
}
function chartSheet() {
  const m = marks(), e = CHART.earn;
  let h = `<h2 class="bw-title">The Keeper’s chart</h2><p class="small dim">Marks come only from progress: ${e.tile} for each tile charted, ${e.beacon} more for each beacon, ${e.log} for each log entry and ${e.storm} for each storm held. What you mark here lasts for good. Each line is marked in order.</p>
    <div class="row between"><span class="bw-label">Marks to spend</span><b class="bw-stat">${m} <small>of ${marksEarned()} earned</small></b></div>`;
  for (const b of CHART.branches) {
    const got = b.nodes.filter(n => S.chart[n.id]).length;
    h += heading(`${b.name} · ${got} of ${b.nodes.length}`) + `<p class="small dim">${esc(b.blurb)}</p><div class="perk">`;
    h += b.nodes.map(n0 => { const n = CHART_NODES.find(x => x.id === n0.id), own = !!S.chart[n.id], open = chartOpen(n);
      const btn = own ? '<span class="bw-tag ok">Marked</span>' : open ? `<button class="bw-btn${n.cost <= m ? ' primary' : ''}" data-node="${n.id}" ${n.cost <= m ? '' : 'disabled'}>${n.cost} ${n.cost === 1 ? 'mark' : 'marks'}</button>` : `<span class="bw-label">${n.cost}</span>`;
      return `<div class="row between perkopt${own ? ' on' : !open ? ' off' : ''}"><span class="small"><span class="bw-chip${own ? ' good' : ''}">${esc(n.name)}</span> ${esc(n.text)}</span>${btn}</div>`; }).join('') + '</div>';
  }
  return h;
}
// Tile mastery: five pips, filled for each star.
const starPips = n => `<span class="bw-stars" aria-hidden="true">${[0, 1, 2, 3, 4].map(i => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</span>`;
const rewardHtml = (c, trinket) => `<span class="cost reward">${Object.entries(c).map(([k, n]) => `<span>${resIc(k)}${fmt(n)}</span>`).join('')}${trinket ? '<span class="bw-chip bw-rank-2">A trinket</span>' : ''}</span>`;
const pctOf = v => `${Math.round(v * 100)}%`;
const tileMastery = n => n ? `loot +${pctOf(n * MASTERY.loot)} and strain −${pctOf(n * MASTERY.strain)} there${n >= 5 ? `, and runs take ${pctOf(MASTERY.quick)} less time` : ''}` : '';
function masteryButton() {
  const n = starsAll(), nx = nextMile(), prev = [...MASTERY.milestones].reverse().find(x => n >= x.at), from = prev ? prev.at : 0;
  return `<button class="bw-panel chartbtn" data-mastery><span class="row between"><span class="bw-label">Tile mastery</span><b class="bw-stat">${n} <small>of ${TILES.length * 5} stars</small></b></span>
    ${nx ? `${bar((n - from) / (nx.at - from) * 100, 'solid', 'Toward the next mastery milestone')}<span class="small dim">At ${nx.at}: ${esc(nx.name)}, ${esc(nx.text.charAt(0).toLowerCase() + nx.text.slice(1))}</span>` : '<span class="small goodc">Every milestone reached.</span>'}</button>`;
}
function masterySheet() {
  const n = starsAll(), M = MASTERY;
  let h = `<h2 class="bw-title">Tile mastery</h2><p class="small dim">Every clear of a tile counts toward its stars: ${M.stars.map((c, i) => `${ROMAN[i + 1]} at ${c}`).join(', ')} ${M.stars[4] === 1 ? 'clear' : 'clears'}. Each star makes that tile kinder: loot +${pctOf(M.loot)} and strain −${pctOf(M.strain)} there. Five stars also make runs there ${pctOf(M.quick)} quicker. Stars across the chart reach milestones that last for good.</p>
    <div class="row between"><span class="bw-label">Stars</span><b class="bw-stat">${n} <small>of ${TILES.length * 5}</small></b></div>`;
  h += heading('Milestones') + '<div class="perk">' + M.milestones.map(x => `<div class="row between perkopt${n >= x.at ? ' on' : ' off'}"><span class="small"><span class="bw-chip${n >= x.at ? ' good' : ''}">${esc(x.name)}</span> ${esc(x.text)}</span><span class="bw-label">${n >= x.at ? 'Reached' : `${x.at} stars`}</span></div>`).join('') + '</div>';
  const near = TILES.filter(t => cleared(t.id) && starsOf(t.id) < 5).map(t => ({ t, left:M.stars[starsOf(t.id)] - S.cleared[t.id] })).sort((a, b) => a.left - b.left || b.t.d - a.t.d).slice(0, 5);
  if (near.length) h += heading('Closest to a new star') + `<ul class="qlist">${near.map(({ t, left }) => `<li><button class="bw-btn" data-tile="${t.id}">${esc(t.name)}</button><span class="small dim">${starPips(starsOf(t.id))} ${left} more ${left === 1 ? 'clear' : 'clears'}</span></li>`).join('')}</ul>`;
  return h;
}
function boardPanel() {
  const B = S.board;
  if (!B.next) return '';
  let h = heading(`Bounty board · ${B.list.length} of ${BOUNTY.slots}`) + '<div class="bw-panel board">';
  h += B.list.length ? B.list.map(b => { const done = bountyDone(b);
    return `<div class="bounty${done ? ' ready' : ''}"><p class="small">${esc(bountyText(b))}</p><p class="small dim">${esc(bountyTip(b))}</p>
      <div class="row">${bar(b.got / b.n * 100, done ? 'ok' : 'solid', 'Bounty progress')}<span class="bw-stat"><small>${fmt(b.got)}/${fmt(b.n)}</small></span></div>
      <div class="row between">${rewardHtml(b.reward, b.trinket)}${done ? `<button class="bw-btn primary" data-bounty="${b.id}">Claim</button>` : `<span class="bw-label">${timer(b.until, 'Comes down in ')}</span>`}</div></div>`; }).join('')
    : '<p class="small dim">Nothing posted right now.</p>';
  h += `<p class="small dim">${B.list.length < BOUNTY.slots ? `A new bounty goes up ${timer(B.next, 'in ')}.` : 'The board is full. Claim one to make room.'} A bounty that runs out just comes down.</p></div>`;
  return h;
}
function deepPanel() {
  if (!deepOpen()) return S.beacons.great_rib ? heading('The Deep fog') + `<div class="bw-panel"><p class="small dim">Past the Heart of the Fog the water goes down and down. Clear the Heart to go deeper.</p></div>` : '';
  const D = S.deep, n = clamp(D.pick, 1, D.best + 1), t = deepTile(n), on = runOn(t.id), cost = kitCost();
  let h = heading('The Deep fog') + `<div class="bw-panel deep"><div class="row between"><span class="bw-label">Deepest reached</span><b class="bw-stat">${D.best ? `Depth ${D.best}` : 'None yet'}</b></div>
    <div class="row between"><span class="stepper"><button class="bw-btn" data-depth="-1" aria-label="Shallower" ${n <= 1 ? 'disabled' : ''}>−</button><b>${n}</b><button class="bw-btn" data-depth="1" aria-label="Deeper" ${n > D.best ? 'disabled' : ''}>+</button></span>
    <span class="small dim">Danger ${t.d} · ${t.rooms} rooms · about ${dur(t.rooms * t.rt)}</span></div>
    <p class="small">${t.boss ? `Guarded by ${esc(t.boss)}. ` : ''}Brings back ${Object.keys(TYPES[t.type].loot).map(k => esc(RES[k].name.toLowerCase())).join(', ')} and fog essence.${n > D.best ? ` <span class="goodc">First clear: ${fmt(DEEP.essence * n)} more essence${t.boss ? ' and a relic' : ''}.</span>` : ''}</p>
    ${on ? `<p class="small">A party is down there now. Back ${timer(on.end, 'in ')}.</p>` : activeRuns().length >= maxParties() ? '<p class="small dim">All parties are out.</p>' : `<button class="bw-btn wide" data-plan="${t.id}">Plan a descent</button>`}
    <div class="row between"><span class="small"><span class="bw-chip">${esc(DEEP.kit.name)} ${D.kit}</span> Keepers ${pctOf(kitM() - 1)} stronger in the deep. Next: ${pctOf(kitM() - 1 + DEEP.kit.per)}.</span></div>
    <div class="row between">${costHtml(cost)}<button class="bw-btn" data-kit ${canPay(cost) ? '' : 'disabled'}>Buy</button></div>${saveUp(cost)}</div>`;
  return h;
}
function pMap() {
  const runs = activeRuns();
  let html = goalPanel() + chartButton() + boardPanel();
  if (stormOn()) {
    const s = S.storm.sim;
    if (s) html += `<div class="bw-panel stormcard"><div class="row between"><h3 class="bw-panel-title">Storm night</h3><span class="bw-tag">Wave ${s.wave} of ${s.waves}</span></div>
      <div class="row"><span class="bw-label">Wall</span>${bar(s.wall / wallMax() * 100, s.wall / wallMax() < 0.35 ? 'danger' : 'warn', 'Sea wall', ' id="wallbar"')}</div><p class="small dim">${watchers().length} keepers on the walls. The tower fires on its own.</p></div>`;
    else if (S.storm.next - now() < STORM.warn * 1000) html += `<div class="bw-panel stormcard"><div class="row between"><span class="bw-label">Storm coming</span><span class="bw-tag">${timer(S.storm.next)}</span></div><p class="small dim">Heroes at home will stand the walls. Strengthen the defenses on the Lamp screen.</p></div>`;
  }
  if (runs.length) html += heading(`Out in the fog · ${runs.length} of ${maxParties()}`) + runs.map(runPanel).join('');
  html += heading('The chart') + `<div class="chart" role="grid" aria-label="Map of the coast">`;
  const top = Math.min(7, Math.max(...TILES.filter(inReach).map(t => t.y)) + 1);
  if (top < 7) html += `<div class="fogband" aria-hidden="true"><span>The fog goes on</span></div>`;
  for (let y = top; y >= 0; y--) for (let x = 0; x < 5; x++) {
    const t = TAT[x + ',' + y];
    if (x === LIGHTHOUSE.x && y === LIGHTHOUSE.y) { html += `<div class="tile home" aria-label="Brasswick Light">${icon('<path d="M9 21l1-12h4l1 12zM8 9h8M10 6h4l1 3H9zM12 3v3"/>')}<span>Brasswick</span></div>`; continue; }
    if (!t) { html += '<div class="tile sea"></div>'; continue; }
    const reach = inReach(t), open = openTile(t), cl = cleared(t.id), on = runOn(t.id), lit = S.beacons[t.id];
    if (!reach) { html += `<button class="tile fog" data-tile="${t.id}" aria-label="Unknown, deep in the fog"><span class="q">?</span></button>`; continue; }
    const cls = ['tile', cl ? 'cleared' : open ? 'open' : 'shut', on ? 'busy' : '', t.boss ? 'boss' : '', lit ? 'lit' : ''].join(' ');
    const st = cl ? starsOf(t.id) : 0;
    html += `<button class="${cls}" data-tile="${t.id}" aria-label="${esc(t.name)}${cl ? `, cleared, ${st} mastery ${st === 1 ? 'star' : 'stars'}` : ''}">${icon(TYPES[t.type].icon)}<span>${esc(t.name.replace(/^The /, ''))}</span><b class="d">${t.d}</b>${t.boss && !cl ? '<i class="bw-diamond"></i>' : ''}${lit ? '<i class="glow bw-flicker"></i>' : ''}${cl ? starPips(st) : ''}</button>`;
  }
  html += `</div><p class="small dim center">The lamp lights ${reachRows()} ${reachRows() === 1 ? 'row' : 'rows'} of the chart. Beacons light the tiles around them.</p>` + (clearedCount() ? masteryButton() : '') + deepPanel();
  return html;
}
const wearing = h => (h.trinkets || []).filter(Boolean);
function heroRow(h, extra = '') {
  const status = h.out ? '<span class="bw-tag ok">Out</span>' : skillDue(h) ? '<span class="bw-tag ok">Skill ready</span>' : treeDue(h) ? '<span class="bw-tag ok">Point to spend</span>' : h.strain >= 75 ? '<span class="bw-tag">Shaken</span>' : h.bed ? `<span class="bw-tag ok">${h.bed === 'chapel' ? 'At prayer' : 'Resting'}</span>` : '';
  return `<button class="bw-panel bw-hero herobtn" data-hero="${h.id}" ${extra}>${portrait(h)}<div class="bw-hero-body"><div class="bw-hero-name"><b>${esc(h.name)}</b><span>${CLASSES[h.cls].name} ${h.lv}</span>${status}</div>
    ${bar(h.strain, strainCls(h.strain), `${h.name} strain`)}<div class="bw-meta"><span>${strainWord(h.strain)} ${Math.round(h.strain)}${h.hp < 0.99 ? ` · health ${Math.round(h.hp * 100)}%` : ''}</span><span class="q">${h.quirks.map(q => `<i class="${QUIRKS[q].good ? 'good' : 'bad'}">${esc(QUIRKS[q].name)}</i>`).join(', ')}</span></div><div class="bw-meta"><span>${statLine(h)}</span><span>${esc(skillNames(h))}</span></div>${wearing(h).length ? `<div class="bw-meta"><span>Wears ${wearing(h).map(t => esc(TRINKETS[t].name)).join(', ')}</span></div>` : ''}</div></button>`;
}
// Stats and skills in one short line, for rows and recruit cards.
const statLine = h => Object.keys(STATS).map(k => `${STATS[k].short} <b>${h.lv != null && h.cls ? statOf(h, k) : (h.stats || {})[k] || 5}</b>`).join(' · ');
const skillNames = h => (h.cls && h.lv != null ? heroSkills(h) : h.skills || []).map(k => SKILLS[k] ? SKILLS[k].name : '').filter(Boolean).join(', ');
function pParty() {
  const bd = beds().length;
  let html = heading(`Roster · ${S.heroes.length} of ${rosterCap()}`) + `<p class="small dim">${bd} ${bd === 1 ? 'bed' : 'beds'} in town. The most strained heroes rest in them first and recover faster.</p>`;
  html += S.heroes.slice().sort((a, b) => a.out - b.out || b.lv - a.lv).map(h => heroRow(h)).join('');
  html += heading('The tavern') + `<p class="small dim">Keepers looking for work. New faces arrive ${timer(S.recruitAt, 'in ')}.</p>`;
  html += S.recruits.length ? S.recruits.map((r, i) => `<div class="bw-panel bw-hero">${portrait(r)}<div class="bw-hero-body"><div class="bw-hero-name"><b>${esc(r.name)}</b><span>${CLASSES[r.cls].name} ${r.lv}</span></div>
    <div class="bw-meta"><span>${esc(CLASSES[r.cls].perk)}</span></div><div class="bw-meta"><span>${statLine(r)}</span></div>${(r.skills || []).map(k => SKILLS[k] ? `<div class="bw-meta"><span><span class="bw-chip good">${esc(SKILLS[k].name)}</span> ${esc(SKILLS[k].text)}</span></div>` : '').join('')}<div class="bw-meta"><span class="q">${r.quirks.map(q => `<i class="${QUIRKS[q].good ? 'good' : 'bad'}">${esc(QUIRKS[q].name)}</i>`).join(', ') || 'No quirks yet'}</span></div></div>
    <button class="bw-btn" data-hire="${i}" ${S.heroes.length < rosterCap() && have('coins') >= recruitCost() ? '' : 'disabled'}>Hire ${fmt(recruitCost())}</button></div>`).join('') : '<p class="small dim">Nobody at the bar right now.</p>';
  if (S.heroes.length >= rosterCap()) html += '<p class="small dim">The roster is full. A bigger tavern makes room for more.</p>';
  return html + chestPanel();
}
function buildingCard(b) {
  const st = S.b[b.id];
  if (!unlocked(b)) return `<div class="bw-panel bcard shut"><div class="row between"><h3 class="bw-panel-title">${esc(b.name)}</h3><span class="bw-label">Locked</span></div><p class="small dim">Clear ${esc(TM[b.unlock].name)} to build it.</p></div>`;
  const cost = buildCost(b.id), maxed = st.lv >= b.max, can = canPay(cost);
  let body = `<p class="small dim">${esc(b.blurb)}</p>`;
  if (b.make && st.lv) {
    const p = period(b.id) / 1000, ins = Object.entries(b.make.in), out = Object.entries(b.make.out)[0];
    const { r, run } = RT;
    body += `<div class="row between"><span class="small">${resIc(out[0])} ${out[1]} ${esc(RES[out[0]].name.toLowerCase())} every ${p < 10 ? p.toFixed(1) : Math.round(p)}s each${ins.length ? ` from ${ins.map(([k, q]) => `${q} ${esc(RES[k].name.toLowerCase())}`).join(' + ')}` : ''}</span></div>`;
    if (st.w) {
      const c = cycleState(b, run), made = out[1] * 60e3 * st.w / period(b.id) * (run[b.id] ?? 1);
      const lack = ins.filter(([k, q]) => have(k) < q).map(e => e[0]);
      body += `<div class="bw-cycle" data-cyc="${b.id}">${bar(c.v, c.mode === 'stall' ? 'danger' : c.mode === 'flow' ? '' : 'solid', `${b.name} progress`, ` data-mode="${c.mode}"`).replace('bw-bar ', `bw-bar ${c.mode === 'flow' ? 'bw-bar-flow ' : 'bw-bar-live '}`)}
        <span class="bw-meta"><span data-cyct>${c.mode === 'stall' ? `Waiting for ${esc(resList(lack))}` : c.mode === 'flow' ? 'Working flat out' : `Next in ${dur(c.left)}`}</span><span>${c.mode === 'stall' ? '' : `${perMin(made)} ${esc(RES[out[0]].name.toLowerCase())}`}</span></span></div>`;
    }
    body += `
      <div class="row between"><span class="bw-label">Workers ${st.w} of ${slots(b.id)}</span><span class="stepper"><button class="bw-btn" data-work="${b.id}:-1" aria-label="One fewer worker" ${st.w ? '' : 'disabled'}>−</button><button class="bw-btn" data-work="${b.id}:1" aria-label="One more worker" ${st.w < slots(b.id) && idle() > 0 ? '' : 'disabled'}>+</button></span></div>
      ${S.damaged[b.id] > now() ? `<p class="small bad">Storm damage: half speed for ${timer(S.damaged[b.id])}.</p>` : ''}`;
  }
  if (b.id === 'cottages') body += `<p class="small">${S.pop} villagers, room for ${popCap()}. ${idle()} without work.</p>` + (S.pop < popCap()
    ? `<div class="bw-cycle" data-pop>${bar(S.popAcc / 180e3 * 100, 'solid bw-bar-live', 'Next villager')}<span class="bw-meta"><span data-cyct>Next villager in ${dur(180e3 - S.popAcc)}</span></span></div>` : '<p class="small dim">The cottages are full. Raise them to make room.</p>');
  if (b.beds) body += `<p class="small">${b.beds * st.lv} ${b.beds * st.lv === 1 ? 'bed' : 'beds'}.</p>`;
  if (b.id === 'warehouse') body += `<p class="small">Each store holds ${Math.round(STORE.grow ** (st.lv - 1) * 100)}% of its base: ${fmt(cap('fish'))} fish, ${fmt(cap('oil'))} lamp oil, ${fmt(cap('brass'))} brass.</p>`;
  if (b.id === 'tavern') body += `<p class="small">Roster room for ${rosterCap()}.</p>`;
  if (b.id === 'workshop' && st.lv) body += gearHtml();
  if (b.cure && st.lv) body += `<p class="small dim">Tap a hero on the Party screen to lift a bad quirk here for 1 relic.</p>`;
  return `<div class="bw-panel bcard" data-card="${b.id}"><div class="row between"><h3 class="bw-panel-title">${esc(b.name)}</h3><span class="bw-label">${st.lv ? `Level ${st.lv}` : 'Not built'}</span></div>${body}
    ${maxed ? '' : `<div class="upg"><div class="row between">${costHtml(cost)}<button class="bw-btn${can ? ' primary' : ''}" data-build="${b.id}" ${can ? '' : 'disabled'}>${st.lv ? 'Upgrade' : 'Build'}</button></div>${saveUp(cost)}</div>`}</div>`;
}
function gearHtml() {
  return Object.entries(GEAR).map(([k, g]) => {
    const t = S.gear[k], nx = g.tiers[t + 1], cap = Math.min(g.tiers.length - 1, S.b.workshop.lv + 1);
    return `<div class="gear"><div class="row between"><span class="small"><b>${g.name}:</b> ${g.tiers[t].name} (+${Math.round(t * g.per * 100)}%)</span></div>
    ${nx ? (t + 1 <= cap ? `<div class="row between">${costHtml(nx.cost)}<button class="bw-btn" data-gear="${k}" ${canPay(nx.cost) ? '' : 'disabled'}>${nx.name}</button></div>${saveUp(nx.cost)}` : `<p class="small dim">${nx.name} needs a level ${t + 1} workshop.</p>`) : '<p class="small dim">The best there is.</p>'}</div>`;
  }).join('');
}
function rateHtml(k) {
  if (RT.sold && RT.sold[k]) return `<small class="bw-rate good">Full · to quay</small>`;
  const v = RT.r[k] || 0;
  if (Math.abs(v) < 0.005) return '<small class="bw-rate"></small>';
  const out = v < 0 && have(k) > 0 && have(k) / -v < 60 ? ` · out in ${dur(have(k) / -v * 60e3)}` : '';
  return `<small class="bw-rate ${v < 0 ? 'bad' : 'good'}">${perMin(v)}${out}</small>`;
}
function projectsHtml() {
  const open = PROJECTS.filter(p => !p.unlock || cleared(p.unlock));
  let h = '<p class="small dim">Big, slow works for the whole town. Pay for a stage and the works crew builds it, one stage at a time. Each finished stage is a lasting bonus.</p>';
  h += PROJECTS.map(p => {
    const st = S.proj[p.id] || 0;
    if (p.unlock && !cleared(p.unlock)) return `<div class="bw-panel bcard shut"><div class="row between"><h3 class="bw-panel-title">${esc(p.name)}</h3><span class="bw-label">Locked</span></div><p class="small dim">Clear ${esc(TM[p.unlock].name)} to start it.</p></div>`;
    const c = projCost(p), busy = !!S.works, can = canPay(c) && !busy, done = st >= p.stages, w = S.works && S.works.id === p.id ? S.works : null;
    const foot = done ? '<p class="small goodc">Finished.</p>'
      : w ? `<div class="bw-cycle">${bar((now() - w.start) / (w.end - w.start) * 100, 'solid bw-bar-live', `${p.name} building`, ` data-span="${w.start}:${w.end}"`)}<span class="bw-meta"><span>Building stage ${stageName(st + 1)}</span>${timer(w.end, 'Done in ')}</span></div>`
      : `<div class="upg"><div class="row between">${costHtml(c)}<button class="bw-btn${can ? ' primary' : ''}" data-proj="${p.id}" ${can ? '' : 'disabled'}>${busy ? 'Crew busy' : st ? 'Build next stage' : 'Begin'}</button></div><p class="small dim">Takes ${dur(projTime(p))} to build.</p>${saveUp(c)}</div>`;
    return `<div class="bw-panel bcard"><div class="row between"><h3 class="bw-panel-title">${esc(p.name)}</h3><span class="bw-label">Stage ${st} of ${p.stages}</span></div>
      <p class="small dim">${esc(p.blurb)}</p><p class="small">${projText(p, 1)} a stage${st ? `. Now: ${projText(p, st)}` : ''}.</p>
      ${foot}</div>`;
  }).join('');
  return open.length || PROJECTS.length ? h : '';
}
function projText(p, n) {
  const f = p.fx, pc = v => `${Math.round(v * n * 100)}%`, out = [];
  if (f.make) out.push(Object.entries(f.make).map(([b, v]) => `${BM[b].name.toLowerCase()} ${pc(v)} faster`).join(', '));
  if (f.storm) out.push(`storms ${pc(f.storm)} weaker`); if (f.oil) out.push(`parties burn ${pc(f.oil)} less oil`);
  if (f.xp) out.push(`${pc(f.xp)} more experience`); if (f.rest) out.push(`heroes recover ${pc(f.rest)} faster`);
  if (f.quay) out.push(`the quay pays ${pc(f.quay)} more`); if (f.loot) out.push(`${pc(f.loot)} more loot`); if (f.power) out.push(`every hero ${pc(f.power)} stronger`);
  const t = out.join(', '); return t.charAt(0).toUpperCase() + t.slice(1);
}
// Long screens: a sticky row of jump chips, and sections that fold to one summary line. Folds are kept in S.fold.
const jumpBar = items => `<nav class="bw-jump" aria-label="Jump to">${items.map(([id, t]) => `<button type="button" class="bw-next-item" data-jump="${id}">${esc(t)}</button>`).join('')}</nav>`;
function foldSection(id, title, summary, body) {
  const shut = !!S.fold[id];
  return `<section class="bw-fold" id="sec-${id}"><button type="button" class="bw-fold-head" data-fold="${id}" aria-expanded="${!shut}"><h2 class="bw-heading"><i class="bw-diamond"></i>${title}<span class="bw-fold-mark" aria-hidden="true">${shut ? '+' : '−'}</span></h2><span class="small dim">${summary}</span></button>${shut ? '' : body}</section>`;
}
function pTown() {
  const idleN = idle();
  let html = `<div class="bw-panel"><div class="row between"><span class="bw-label">Villagers</span><b class="bw-stat">${S.pop} <small>of ${popCap()}</small></b></div>
    <p class="small ${idleN ? 'warnc' : 'dim'}">${idleN ? `${idleN} ${idleN === 1 ? 'villager is' : 'villagers are'} waiting for work. Tap + on a building.` : 'Everyone has work.'}</p></div>`;
  const storeKeys = Object.keys(RES).filter(k => have(k) > 0 || ['fish', 'wood', 'oil', 'ration'].includes(k)), full = storeKeys.filter(k => STORE.cap[k] && have(k) >= keepAt(k) - 1).length;
  const shown = BUILDINGS.filter(b => b.make || b.beds || ['cottages', 'workshop', 'warehouse'].includes(b.id)), built = shown.filter(b => S.b[b.id].lv).length;
  const raise = shown.filter(b => unlocked(b) && S.b[b.id].lv < (b.max || 99) && canPay(buildCost(b.id))).length, pStages = Object.values(S.proj).reduce((a, b) => a + b, 0);
  const wp = S.works && PROJECTS.find(x => x.id === S.works.id);
  html = jumpBar([['stores', 'Stores'], ['projects', 'Projects'], ['buildings', 'Buildings']]) + html;
  html += foldSection('stores', 'Stores', `${storeKeys.length} stores${full ? ` · ${full} full` : ''}`, `<p class="small dim">Tap a store to trade it. When a store is full, the quay trader buys the extra at ${Math.round(quayRate() * 100)}% of its price, so nothing goes to waste. The warehouse makes every store bigger.</p>` + `<div class="stores">${Object.keys(RES).filter(k => have(k) > 0 || ['fish', 'wood', 'oil', 'ration'].includes(k)).map(k => `<button class="store" data-sell="${k}" data-res="${k}" aria-label="${esc(RES[k].name)}: ${fmt(have(k))}">${resIc(k)}<b>${fmt(have(k))}</b><span>${esc(RES[k].name)}</span>${STORE.cap[k] ? bar(have(k) / cap(k) * 100, have(k) >= keepAt(k) - 1 ? 'warn' : 'solid', `${RES[k].name} store`) : ''}${rateHtml(k)}</button>`).join('')}</div>`);
  html += foldSection('projects', 'Projects', wp ? `Building ${esc(wp.name)} ${stageName((S.proj[wp.id] || 0) + 1)}` : `${pStages} ${pStages === 1 ? 'stage' : 'stages'} built · crew free`, projectsHtml());
  html += foldSection('buildings', 'Buildings', `${built} built${raise ? ` · ${raise} ready to raise` : ''}`, shown.map(buildingCard).join(''));
  return html;
}
function pLamp() {
  const L = LAMP[S.lamp], nx = LAMP[S.lamp + 1], dps = towerDps();
  let html = heading('The lamp') + `<div class="bw-panel"><div class="row between"><h3 class="bw-panel-title">${esc(L.name)}</h3><span class="bw-label">Reach ${L.reach}</span></div>
    <p class="small dim">How far the beam reaches decides how deep into the fog you can chart.</p>
    ${nx ? `<p class="small">Next: <b>${esc(nx.name)}</b>, reach ${nx.reach}.</p><div class="row between">${costHtml(nx.cost)}<button class="bw-btn${canPay(nx.cost) ? ' primary' : ''}" data-lamp ${canPay(nx.cost) ? '' : 'disabled'}>Fit it</button></div>${saveUp(nx.cost)}` : '<p class="small">The finest lamp on the coast.</p>'}</div>`;
  html += heading('Storm nights');
  if (!stormOn()) html += `<div class="bw-panel"><p class="small dim">The storms haven’t found Brasswick yet. They will once ${esc(TM[STORM.start].name)} is cleared.</p></div>`;
  else {
    html += `<div class="bw-panel"><div class="row between"><span class="bw-label">${S.storm.sim ? 'Storm under way' : 'Next storm'}</span><span class="bw-tag">${S.storm.sim ? `Wave ${S.storm.sim.wave}` : timer(S.storm.next)}</span></div>
      <p class="small">Tower fire ${fmt(dps.all)} a second: cannons ${fmt(dps.can)}, lamp ${fmt(dps.lamp)}, ${watchers().length} keepers ${fmt(dps.hs)}. Sea wall ${fmt(wallMax())}.</p>
      <p class="small dim">Storms held ${S.storm.held} of ${S.storm.count}. A breach costs some stores and damages a building for 2 hours, nothing more.</p></div>`;
    if (S.storm.last) { const l = S.storm.last; html += `<div class="bw-panel"><span class="bw-label">Last storm</span><p class="small">${l.held ? `Held all ${l.waves} waves.` : `The wall broke on wave ${l.reached + 1} of ${l.waves}.`} Brought in ${Object.entries(l.loot).filter(e => e[1]).map(([k, n]) => `${fmt(n)} ${esc(RES[k].name.toLowerCase())}`).join(', ')}.</p></div>`; }
  }
  if (S.b.workshop.lv) {
    html += heading('Defenses') + Object.entries(DEFENSES).map(([k, d]) => {
      const lv = S.def[k], c = scaleCost(d.base, d.grow, lv + 1);
      return `<div class="bw-panel"><div class="row between"><h3 class="bw-panel-title">${esc(d.name)}</h3><span class="bw-label">Level ${lv}</span></div><p class="small dim">${esc(d.blurb)}</p>
        ${lv < d.max ? `<div class="row between">${costHtml(c)}<button class="bw-btn" data-def="${k}" ${canPay(c) ? '' : 'disabled'}>Upgrade</button></div>${saveUp(c)}` : ''}</div>`;
    }).join('');
  } else html += `<p class="small dim">Build the Workshop to add cannons and a sea wall.</p>`;
  html += heading('Settings') + `<div class="bw-panel">
    <p class="small dim">Progress saves on this phone. Copy the save code to keep a backup or move it to another device.</p>
    <div class="row wrap"><button class="bw-btn" data-copy>Copy save code</button><button class="bw-btn" data-import>Load save code</button><button class="bw-btn danger" data-reset>Start over</button></div>
    <textarea id="imp" rows="2" placeholder="Paste a save code here" aria-label="Save code"></textarea>
    <p class="small dim">Records: ${S.st.runs} expeditions, ${S.st.rooms} rooms, ${clearedCount()} of ${TILES.length} tiles cleared. Keeper since ${new Date(S.t0).toLocaleDateString()}.</p>
    <p class="small dim"><a href="styleguide.html">Style guide</a></p></div>`;
  return html;
}

// ---------- sheets ----------
function openSheet(s) { U.sheet = s; renderSheet(); }
// A help sheet remembers the sheet it was opened from and goes back to it on close.
function closeSheet() { U.sheet = U.sheet && U.sheet.back ? U.sheet.back : null; renderSheet(); dirty = true; }
function tileStars(t) {
  const n = starsOf(t.id), c = S.cleared[t.id] || 0, nx = MASTERY.stars[n], prev = MASTERY.stars[n - 1] || 0;
  return `<div class="row between"><span class="bw-label">Mastery ${starPips(n)}</span><span class="small dim">Cleared ${c} ${c === 1 ? 'time' : 'times'}</span></div>
    ${nx ? `${bar((c - prev) / (nx - prev) * 100, 'solid', 'Toward the next star')}<p class="small dim">${nx - c} more ${nx - c === 1 ? 'clear' : 'clears'} for star ${ROMAN[n + 1]}. Now: ${tileMastery(n)}.</p>` : `<p class="small goodc">Mastered: ${tileMastery(n)}.</p>`}`;
}
function tileSheet(t) {
  const cl = cleared(t.id), open = openTile(t), reach = inReach(t), on = runOn(t.id);
  if (!reach) return `<h2 class="bw-title">Deep fog</h2><p>Nothing can be seen here yet. Raise the lamp or light a beacon nearby to bring it into view.</p>`;
  const T = TYPES[t.type];
  let h = `<h2 class="bw-title">${icon(T.icon)}${esc(t.name)}</h2>
    <p class="small dim">${T.name} · danger ${t.d} · ${t.rooms} rooms · about ${dur(t.rooms * roomTime(t.d))}${t.boss ? ` · guarded by ${esc(t.boss)}` : ''}</p>
    <p class="small">Brings back ${Object.keys(T.loot).map(k => esc(RES[k].name.toLowerCase())).join(', ')}${t.boss ? ', fog essence and relics' : ''}.</p>
    ${t.unlock ? `<p class="small ${cl ? 'dim' : 'goodc'}">${cl ? 'Opened' : 'Clearing it opens'}: ${esc(t.unlock)}.</p>` : ''}
    ${cl ? tileStars(t) : ''}`;
  if (on) h += `<p class="small">A party is out here now. Back ${timer(on.end, 'in ')}.</p>`;
  else if (!open) h += `<p class="small dim">Clear a tile next to it first.</p>`;
  else if (activeRuns().length >= maxParties()) h += `<p class="small dim">All parties are out. Lighting beacons lets more go at once.</p>`;
  else h += `<button class="bw-btn primary wide" data-plan="${t.id}">Plan an expedition</button>`;
  return h;
}
function planSheet(s) {
  const t = TM[s.id], avail = S.heroes.filter(h => !h.out);
  s.sel = s.sel.filter(id => avail.some(h => h.id === id));
  const sel = s.sel.map(heroById);
  const need = Math.ceil(t.rooms * Math.max(0.2, (sel.some(h => h.cls === 'lamplighter') ? 0.7 : 1) + partyMod(sel, 'oil', t.type) - projFx('oil')) * (1 + OIL_DEPTH * (t.d - 1)));
  const T = TYPES[t.type];
  let h = `<h2 class="bw-title">${esc(t.name)}</h2><p class="small dim">${T.name} · danger ${t.d} · ${t.rooms} rooms · brings back ${Object.keys(T.loot).map(k => esc(RES[k].name.toLowerCase())).join(', ')}${t.boss ? ', fog essence and relics' : ''}.</p>`;
  h += heading('Who goes') + `<p class="small dim">Pick up to 4. Tap again to leave someone home. Rested heroes go farther. <button class="help" data-help="strain">What is strain?</button></p>`;
  h += `<div class="picks">${avail.map(x => `<button class="pickh${s.sel.includes(x.id) ? ' on' : ''}" data-pick="${x.id}" aria-pressed="${s.sel.includes(x.id)}">${portrait(x)}<span>${esc(x.name.split(' ')[0])}</span><small class="dim">${esc(CLASSES[x.cls].name)} ${x.lv}</small><small class="bw-label">${CLASSES[x.cls].reach === 'melee' ? 'Melee' : 'Ranged'}</small>${bar(x.strain, strainCls(x.strain), x.name + ' strain')}<small class="dim">${strainWord(x.strain)}</small></button>`).join('') || '<p class="small dim">Everyone is out.</p>'}</div>`;
  if (sel.length) h += orderPanel(sel) + partyPanel(sel);
  const camps = Math.max(0, t.rooms - 2) * 0.2;
  const hint = { oil:`Bring about ${need} for the whole way.`, ration:`About ${Math.max(1, Math.round(camps * Math.max(1, sel.length)))} for ${camps < 0.5 ? 'a possible camp' : 'the camps you may find'}.`, bandage:t.d >= 3 || t.boss ? 'Worth 1 or 2 here.' : 'Rarely needed this close.', tonic:t.d >= 5 || t.boss ? 'Worth 2 here.' : 'Only for long or deep runs.' };
  h += heading('What they carry') + `<div class="sup">${['oil', 'ration', 'bandage', 'tonic'].map(k => `<div class="supply"><div class="row between"><span class="small">${resIc(k)} ${esc(RES[k].name)} <span class="dim">(${fmt(have(k))})</span></span><span class="stepper"><button class="bw-btn" data-sup="${k}:-1" aria-label="Less ${esc(RES[k].name)}">−</button><b>${s.sup[k]}</b><button class="bw-btn" data-sup="${k}:1" aria-label="More ${esc(RES[k].name)}">+</button></span></div>
      <p class="small dim">${esc(RES[k].use)} <span class="${k === 'oil' && s.sup.oil < need ? 'bad' : 'warnc'}">${esc(hint[k])}</span></p></div>`).join('')}
    <p class="small dim">Whatever they don't use comes home.</p></div>`;
  if (sel.length) {
    const ord = ORDERS[s.order] ? s.order : 'steady', all = Object.fromEntries(Object.keys(ORDERS).map(k => [k, odds(t, s.sel, s.sup, k)])), o = all[ord];
    h += heading('Orders') + `<div class="orders">${Object.entries(ORDERS).map(([k, x]) => `<button class="bw-btn${k === ord ? ' primary' : ''}" data-order="${k}" aria-pressed="${k === ord}">${esc(x.name)} <small>${pct(all[k].win)}</small></button>`).join('')}</div><p class="small dim">${esc(ORDERS[ord].text)}</p>`;
    const word = o.win >= 0.85 ? ['goodc', 'Very likely to clear it'] : o.win >= 0.6 ? ['', 'Likely to clear it'] : o.win >= 0.3 ? ['warnc', 'Risky'] : ['bad', 'Very risky'];
    h += `<div class="bw-panel odds"><div class="row between"><b class="${word[0]}">${word[1]}</b><span class="bw-stat">${pct(o.win)}</span></div><p class="small dim">Expected strain when they get back: about ${Math.round(o.strain)}. The tide changes from run to run, so even a sure thing can go wrong. ${ORDERS[ord].drop ? 'If it fails they leave half their haul behind.' : 'If it goes badly they turn back with what they found.'}</p></div>`;
  }
  h += `<button class="bw-btn primary wide" data-send ${sel.length && s.sel.length <= 4 ? '' : 'disabled'}>Send the party</button>`;
  return h;
}
// Marching order (rank 1 in front) and each hero's loadout: LOADOUT of their known skills, tap one to swap it in.
function orderPanel(sel) {
  const rows = sel.map((h, i) => {
    const c = CLASSES[h.cls], rank = i + 1, known = heroSkills(h).filter(k => SKILLS[k]), load = activeSkills(h);
    const weak = c.reach === 'melee' && rank > 2;
    const chips = known.map(k => { const on = load.includes(k), sk = SKILLS[k], off = on && sk.ranks && !sk.ranks.includes(rank);
      return `<button class="bw-chip${on ? (off ? ' bad' : ' good') : ''}" data-tip="skill:${k}:${h.id}" aria-pressed="${on}">${esc(sk.name)}${sk.ranks ? ` <small>${sk.ranks.join('–')}</small>` : ''}</button>`; }).join('');
    const offs = load.filter(k => SKILLS[k].ranks && !SKILLS[k].ranks.includes(rank)).map(k => SKILLS[k].name);
    return `<div class="rankrow"><div class="row between"><span class="row"><b class="bw-stat">${rank}</b>${portrait(h)}<span class="small"><b>${esc(h.name.split(' ')[0])}</b> <span class="dim"><u${tipAt('cls', h.cls)}>${esc(c.name)}</u> · <u${tipAt('term', c.reach)}>${c.reach}</u></span></span></span>
      <span class="row"><button class="bw-btn" data-rank="${h.id}:-1" aria-label="Move ${esc(h.name)} forward" ${i ? '' : 'disabled'}>▲</button><button class="bw-btn" data-rank="${h.id}:1" aria-label="Move ${esc(h.name)} back" ${i < sel.length - 1 ? '' : 'disabled'}>▼</button></span></div>
      <div class="row wrap">${chips}</div>
      ${weak ? `<p class="small warnc">Melee from rank ${rank}: hits at half strength back here.</p>` : ''}${offs.length ? `<p class="small warnc">${esc(offs.join(' and '))} won’t work from rank ${rank}.</p>` : ''}</div>`;
  }).join('');
  return heading('Marching order') + `<p class="small dim">Rank 1 walks in front and takes the most blows. Melee heroes hit at half strength from ranks 3 and 4. Each hero takes ${LOADOUT} of their skills; tap any skill to see what it does and swap it in. Small numbers are the ranks a skill works from.</p>
    <div class="bw-panel ranks">${rows}${sel.length > 1 ? '<button class="bw-btn wide" data-autorank>Melee to the front</button>' : ''}</div>`;
}
// The party at a glance: who covers which job, what's missing, and the shared gear.
function partyPanel(sel) {
  const has = c => sel.some(h => h.cls === c), front = sel.filter(h => CLASSES[h.cls].line === 'front').length;
  const perks = [...new Set(sel.map(h => h.cls))].map(c => `<span class="bw-chip good"${tipAt('cls', c)}>${esc(CLASSES[c].name)}: ${esc(CLASSES[c].perk.replace(/\.$/, ''))}</span>`);
  const party = sel.flatMap(h => h.quirks.filter(q => QUIRKS[q].party).map(q => `<span class="bw-chip ${QUIRKS[q].good ? 'good' : 'bad'}"${tipAt('quirk', q)}>${esc(QUIRKS[q].name)}</span>`).concat(wearing(h).map(trinketChip)));
  const skills = sel.flatMap(h => activeSkills(h).map(k => `<span class="bw-chip good"${tipAt('skill', k)}>${esc(SKILLS[k].name)}</span>`));
  const gaps = [];
  if (!sel.some(h => CLASSES[h.cls].reach === 'melee')) gaps.push('No melee hero: ranged heroes stand in front and take the blows.');
  if (!has('lamplighter')) gaps.push('No lamplighter: the lantern burns full oil.');
  if (!has('chaplain')) gaps.push('No chaplain: strain builds at full speed.');
  const g = Object.entries(GEAR).map(([k, x]) => `${x.tiers[S.gear[k]].name} ${x.name.toLowerCase()}`).join(', ');
  return `<div class="bw-panel"><span class="bw-label">The party</span><div class="row wrap">${perks.join('')}${skills.join('')}${party.join('')}</div>
    ${gaps.map(t => `<p class="small warnc">${esc(t)}</p>`).join('')}
    <p class="small dim">Shared gear: ${esc(g)}. Better gear comes from the Workshop in town.</p></div>`;
}
function heroSheet(h) {
  const c = CLASSES[h.cls];
  let s = `<div class="row">${portrait(h)}<div><h2 class="bw-title">${esc(h.name)}</h2><p class="small dim">${c.name}, level ${h.lv} · ${LINES[c.line].name.toLowerCase()}</p></div></div>
    <p class="small"><i>${esc(c.blurb)}</i></p><p class="small"><span class="bw-chip good">${esc(c.perk.replace(/\.$/, ''))}</span> ${esc(LINES[c.line].text)}</p>
    <div class="row"><span class="bw-label">Level</span>${bar(h.lv >= MAX_LV ? 100 : h.xp / xpNeed(h.lv) * 100, 'solid', 'Experience')}<span class="bw-stat"><small>${h.lv >= MAX_LV ? 'Max' : `${fmt(h.xp)}/${fmt(xpNeed(h.lv))}`}</small></span></div>
    <div class="row"><span class="bw-label">Strain</span>${bar(h.strain, strainCls(h.strain), 'Strain')}<span class="bw-stat"><small>${Math.round(h.strain)}</small></span></div>
    <button class="help" data-help="strain">${strainWord(h.strain)}. What is strain?</button>
    <p class="small">Attack ${atk(h).toFixed(1)} · health ${Math.round(maxHp(h))}${h.hp < 0.99 ? ` (${Math.round(h.hp * 100)}%)` : ''} · power ${power(h)}</p>`;
  s += h.quirks.length ? `<ul class="qlist">${h.quirks.map(q => { const Q = QUIRKS[q]; return `<li><span class="bw-chip ${Q.good ? 'good' : 'bad'}">${esc(Q.name)}</span><span class="small dim">${quirkText(Q)}</span>${!Q.good && S.b.chapel.lv ? `<button class="bw-btn" data-cure="${h.id}:${q}" ${have('relic') >= 1 && !h.out ? '' : 'disabled'}>Lift (1 relic)</button>` : ''}</li>`; }).join('')}</ul>` : '<p class="small dim">No quirks yet. The fog will give them some.</p>';
  s += statPanel(h) + skillPanel(h) + treePanel(h) + trinketSlots(h);
  if (!h.out && S.heroes.length > 1) s += `<button class="bw-btn wide" data-dismiss="${h.id}">Let ${esc(h.name.split(' ')[0])} go</button>`;
  return s;
}
// Stats: rolled at hire, the main one grows every few levels.
function statPanel(h) {
  const main = mainStat(h.cls);
  return heading('Stats') + Object.entries(STATS).map(([k, x]) => `<div class="row"><span class="bw-label">${esc(x.name)}</span>${bar(statOf(h, k) / STAT_RULES.max * 100, 'solid', x.name)}<span class="bw-stat"><small>${statOf(h, k)}</small></span></div><p class="small dim">${esc(x.text)}${k === main ? ` Grows by 1 every ${STAT_RULES.every} levels.` : ''}</p>`).join('');
}
// Skills: one rolled at hire, then one learned at each SKILL_LEARN level; LOADOUT of them go on each run.
function skillPanel(h) {
  const own = heroSkills(h).filter(k => SKILLS[k]), load = activeSkills(h), nx = nextLearn(h);
  let s = heading(`Skills · ${load.length} of ${own.length} taken on runs`) + `<p class="small dim">A hero takes ${LOADOUT} skills on each run. Swap them in the planner or here.${SKILLS[own[0]] ? '' : ''}</p>`;
  s += `<ul class="qlist">${own.map(k => { const on = load.includes(k), sk = SKILLS[k]; return `<li><button class="bw-chip${on ? ' good' : ''}" data-load="${h.id}:${k}" aria-pressed="${on}" ${h.out ? 'disabled' : ''}>${esc(sk.name)}</button><span class="small dim">${esc(sk.text)}${on ? '' : ' (left at home)'}</span></li>`; }).join('')}</ul>`;
  if (skillDue(h) && !h.out) s += `<div class="perk due"><span class="bw-label">Learn a new skill</span>${classSkills(h.cls).filter(k => !own.includes(k)).map(k => `<div class="row between perkopt"><span class="small"><span class="bw-chip">${esc(SKILLS[k].name)}</span> ${esc(SKILLS[k].text)}</span><button class="bw-btn primary" data-skill="${h.id}:${k}">Learn</button></div>`).join('')}</div>`;
  else if (nx) s += `<p class="small dim">Learns another skill at level ${nx}.</p>`;
  return s;
}
function quirkText(Q) {
  const p = []; const pc = v => `${v > 0 ? '+' : '−'}${Math.round(Math.abs(v) * 100)}%`;
  if (Q.atk) p.push(`${pc(Q.atk)} attack`); if (Q.hp) p.push(`${pc(Q.hp)} health`); if (Q.strain) p.push(`${pc(Q.strain)} strain${Q.party ? ' for the party' : ''}`);
  if (Q.loot) p.push(`${pc(Q.loot)} loot`); if (Q.oil) p.push(`${pc(Q.oil)} oil use${Q.party ? ' for the party' : ''}`); if (Q.xp) p.push(`${pc(Q.xp)} experience`); if (Q.guard) p.push(`${pc(Q.guard)} damage taken`);
  return p.join(', ') + (Q.where ? ` in ${Q.where.map(w => TYPES[w].name.toLowerCase() + 's').join(', ').replace(/, ([^,]*)$/, ' and $1')}` : '');
}
const RANKS = ['', 'Common', 'Rare', 'Storied'];
const trinketChip = id => `<span class="bw-chip bw-rank-${TRINKETS[id].rank}"${tipAt('trinket', id)}>${esc(TRINKETS[id].name)}</span>`;
// The hero's skill tree: three branches bought in order with points from levels, reset at home for coins.
function treePanel(h) {
  const nodes = treeNodes(h.cls); if (!nodes.length) return '';
  const pts = treePoints(h), spent = nodes.some(n => treeHas(h, n.id)), cost = TREE.reset * h.lv;
  let s = heading(`Skill tree · ${pts} ${pts === 1 ? 'point' : 'points'}`) + `<p class="small dim">A point every ${TREE.every} levels. Each branch is bought in order, and its last step teaches a skill.</p>`;
  for (const b of TREES[h.cls]) {
    s += `<div class="perk"><span class="bw-label">${esc(b.name)} · ${esc(b.blurb)}</span>` + nodes.filter(n => n.branch === b).map(n => {
      const own = treeHas(h, n.id), open = treeOpen(h, n), knows = n.top && (h.skills || []).includes(b.skill);
      const text = n.top ? (knows ? `Already knows ${SKILLS[b.skill].name}: ${quirkText(b.alt)} instead.` : `Learns ${SKILLS[b.skill].name}. ${SKILLS[b.skill].text}`) : quirkText(b.fx);
      const btn = own ? '<span class="bw-tag ok">Learned</span>' : open && !h.out ? `<button class="bw-btn${n.cost <= pts ? ' primary' : ''}" data-tree="${h.id}:${n.id}" ${n.cost <= pts ? '' : 'disabled'}>${n.cost} pt</button>` : `<span class="bw-label">${n.cost} pt</span>`;
      return `<div class="row between perkopt${own ? ' on' : !open ? ' off' : ''}"><span class="small"><span class="bw-chip${own ? ' good' : ''}">${esc(n.top ? SKILLS[b.skill].name : `${b.name} ${stageName(n.rank)}`)}</span> ${esc(text)}</span>${btn}</div>`;
    }).join('') + '</div>';
  }
  if (spent && !h.out) s += `<button class="bw-btn wide" data-treereset="${h.id}" ${have('coins') >= cost ? '' : 'disabled'}>Reset the tree · ${fmt(cost)} coins</button>`;
  return s;
}
function trinketSlots(h) {
  const T = (id, i) => `<li>${trinketChip(id)}<span class="small dim">${quirkText(TRINKETS[id])}</span>${h.out ? '' : `<button class="bw-btn" data-unequip="${h.id}:${i}">Take off</button>`}</li>`;
  let s = heading('Trinkets') + `<ul class="qlist">${h.trinkets.map((id, i) => id ? T(id, i) : `<li><span class="bw-chip">Empty</span><span class="small dim">${h.out ? 'Out in the fog.' : Object.keys(S.chest).length ? 'Pick one from the chest below.' : 'Trinkets turn up on cleared runs.'}</span></li>`).join('')}</ul>`;
  const bag = Object.keys(S.chest);
  if (!h.out && bag.length && h.trinkets.includes(null)) s += `<ul class="qlist">${bag.map(id => `<li>${trinketChip(id)}<span class="small dim">${quirkText(TRINKETS[id])}${S.chest[id] > 1 ? ` · ${S.chest[id]} in the chest` : ''}</span><button class="bw-btn" data-equip="${h.id}:${id}">Give</button></li>`).join('')}</ul>`;
  else if (!h.out && bag.length) s += '<p class="small dim">Both slots are full. Take one off to swap.</p>';
  return s;
}
function chestPanel() {
  const bag = Object.keys(S.chest);
  if (!bag.length) return heading('Trinket chest') + '<p class="small dim">Empty. Cleared runs sometimes bring a trinket home, and every guardian guards one. Each hero wears two.</p>';
  return heading('Trinket chest') + `<p class="small dim">Tap a hero to give one. Spares sell to the trader.</p>` + bag.map(id => { const t = TRINKETS[id];
    return `<div class="bw-panel"><div class="row between">${trinketChip(id)}<span class="bw-label">${RANKS[t.rank]}${S.chest[id] > 1 ? ` · ${S.chest[id]}` : ''}</span></div><p class="small">${quirkText(t)}</p><p class="small dim"><i>${esc(t.text)}</i></p>
      <div class="row between"><span class="small dim">Sells for ${fmt(t.val)} coins</span><button class="bw-btn" data-sellt="${id}">Sell one</button></div></div>`; }).join('');
}
// Watch a run again from the start, at x1, x2 or x4, with a skip to the end.
const canReplay = r => !!(r && r.o && r.o.beats && r.o.beats.length);
function reportSheet(res) {
  const { run, first, beacon, ups } = res, t = TM[run.tile], o = run.o;
  let h = beacon ? `<div class="moment"><svg class="lantern bw-flicker" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 3h6l2 4H7z"/><rect x="8" y="7" width="8" height="9"/><path d="M10 16v3h4v-3"/></svg><h2 class="bw-title big">Beacon lit</h2><p>The fire on ${esc(t.name)} pushes the fog back for good.</p></div>`
    : `<h2 class="bw-title">${o.done ? (first ? (t.deep ? 'Deeper than ever' : 'Charted') : 'Back safe') : 'Turned back'}</h2>`;
  h += `<p class="small dim">${esc(t.name)} · ${o.events.length} of ${t.rooms} rooms</p>`;
  h += `<ul class="bw-log">${o.events.flatMap(e => e.lines.map(([c, l]) => `<li><span class="bw-label">Room ${e.room}</span><span class="${c}">${esc(l)}</span></li>`)).join('')}</ul>`;
  const loot = Object.entries(o.loot).filter(e => e[1] > 0);
  if (loot.length) h += `<div class="cost reward">${loot.map(([k, n]) => `<span>${resIc(k)}+${fmt(n)}</span>`).join('')}</div>`;
  const q = Object.entries(o.quirks);
  for (const [id, k] of q) { const x = heroById(+id); if (x) h += `<p class="small">${esc(x.name.split(' ')[0])} came back <span class="bw-chip ${QUIRKS[k].good ? 'good' : 'bad'}"${tipAt('quirk', k)}>${esc(QUIRKS[k].name)}</span></p>`; }
  if (o.trinket && TRINKETS[o.trinket]) { const t = TRINKETS[o.trinket]; h += `<div class="bw-panel found"><span class="bw-label">Found a trinket · ${RANKS[t.rank]}</span>${trinketChip(o.trinket)}<p class="small">${quirkText(t)}</p><p class="small dim"><i>${esc(t.text)}</i></p></div>`; }
  for (const u of ups) h += `<p class="small goodc">${esc(u)}</p>`;
  if (first && t.unlock) h += `<p class="small goodc">Opened: ${esc(t.unlock)}.</p>`;
  if (res.star) h += `<div class="bw-panel found"><span class="bw-label">Mastery star ${ROMAN[res.star]} ${starPips(res.star)}</span><p class="small">${esc(t.name)}: ${tileMastery(res.star)}.</p></div>`;
  for (const a of res.adv || []) h += `<p class="small ${a.got >= a.n ? 'goodc' : ''}">Bounty: ${esc(a.text)} · ${fmt(a.got)} of ${fmt(a.n)}${a.got >= a.n ? '. Claim it on the Map.' : ''}</p>`;
  if (canReplay(run)) h += `<button class="bw-btn wide" data-watch="${run.id}">Watch the run</button>`;
  return h + '<button class="bw-btn primary wide" data-close>Carry on</button>';
}
// Welcome back: a ledger of what happened while you were away, row by row.
function welcomeSheet(s) {
  const home = S.runs.filter(r => !r.done && now() >= r.end);
  let h = `<div class="moment"><svg class="lantern bw-flicker" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 3h6l2 4H7z"/><rect x="8" y="7" width="8" height="9"/><path d="M10 16v3h4v-3"/></svg><h2 class="bw-title big">Welcome back</h2></div>
    <p class="small dim">You were away ${dur(s.ms)}${s.ms >= MAX_OFF ? ' (the most that counts is a day)' : ''}. The town kept working.</p>`;
  const rows = [], g = s.gains.slice().sort((a, b) => b[1] - a[1]);
  for (const r of home) rows.push(['good', icon('<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z"/>'), `Party home from ${TM[r.tile].name}`, '']);
  if (s.storm && S.storm.last) rows.push([S.storm.last.held ? 'good' : 'bad', icon('<path d="M13 2L4 14h7l-2 8 9-12h-7z"/>'), s.storms > 1 ? `${s.storms} storms hit` : 'A storm hit', S.storm.last.held ? 'Walls held' : 'Wall broke']);
  for (const [k, n] of g.slice(0, 12)) rows.push([n < 0 ? 'bad' : '', resIc(k), RES[k].name, (n > 0 ? '+' : '−') + fmt(Math.abs(n))]);
  if (rows.length) h += `<ul class="bw-ledger">${rows.map(([c, ic, name, v], i) => `<li class="${c}" style="--i: ${i}">${ic}<span>${esc(name)}</span><b>${esc(v)}</b></li>`).join('')}</ul>`;
  return h + (home.length ? `<button class="bw-btn primary wide" data-collectall>Welcome ${home.length === 1 ? 'them' : 'them all'} home</button>` : '<button class="bw-btn primary wide" data-close data-glint>Carry on</button>');
}
function stormSheet() {
  const l = S.storm.last; if (!l) return '';
  l.seen = true;
  let h = `<h2 class="bw-title">${l.held ? 'The walls held' : 'The wall broke'}</h2><p class="small dim">${l.held ? `All ${l.waves} waves turned back at the sea wall.` : `The fog broke through on wave ${l.reached + 1} of ${l.waves}.`}</p>`;
  h += `<div class="cost reward">${Object.entries(l.loot).filter(e => e[1]).map(([k, n]) => `<span>${resIc(k)}+${fmt(n)}</span>`).join('')}</div>`;
  if (Object.keys(l.lost).length) h += `<p class="small bad">Lost ${Object.entries(l.lost).map(([k, n]) => `${fmt(n)} ${esc(RES[k].name.toLowerCase())}`).join(', ')}.</p>`;
  if (l.damaged) h += `<p class="small bad">The ${esc(BM[l.damaged].name.toLowerCase())} works at half speed for 2 hours.</p>`;
  return h + '<p class="small dim">Heroes who stood the walls gained some strain.</p><button class="bw-btn primary wide" data-close>Carry on</button>';
}
function introSheet() {
  return `<div class="moment"><svg class="lantern bw-flicker" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 3h6l2 4H7z"/><rect x="8" y="7" width="8" height="9"/><path d="M10 16v3h4v-3"/></svg><h2 class="bw-title big">Brasswick Light</h2></div>
  <p>The fog came in off the sea and never left. Yours is the last lamp still burning on this coast.</p>
  <ul class="tips"><li>Put villagers to work in town. They fish, gather and make supplies.</li>
  <li>Send a party of keepers into the fog. They come back with loot, and with strain. Let the strained ones rest.</li>
  <li>Clear tiles to chart the coast. Defeat a guardian and you can light a beacon that pushes the fog back for good.</li>
  <li>Everything keeps going while you’re away. Nobody dies out there; the worst that happens is they turn back.</li></ul>
  <button class="bw-btn primary wide" data-close>Light the lamp</button>`;
}
function renderSheet() {
  const el = $('#sheet'), s = U.sheet;
  if (!s) { el.hidden = true; el.innerHTML = ''; return; }
  let body = '';
  if (s.k === 'tile') body = tileSheet(TM[s.id]);
  else if (s.k === 'plan') body = planSheet(s);
  else if (s.k === 'hero') { const h = heroById(s.id); if (!h) return closeSheet(); body = heroSheet(h); }
  else if (s.k === 'report') body = reportSheet(s.res);
  else if (s.k === 'welcome') body = welcomeSheet(s);
  else if (s.k === 'storm') body = stormSheet();
  else if (s.k === 'intro') body = introSheet();
  else if (s.k === 'sell') body = sellSheet(s.id);
  else if (s.k === 'buffs') body = buffSheet();
  else if (s.k === 'chart') body = chartSheet();
  else if (s.k === 'mastery') body = masterySheet();
  else if (s.k === 'help') body = strainHelp();
  else if (s.k === 'replay' || s.k === 'watch') body = watchSheet(s);
  const old = el.querySelector('.sheet'), keep = old && el.dataset.k === s.k + ':' + (s.id ?? '') ? old.scrollTop : 0;
  el.dataset.k = s.k + ':' + (s.id ?? '');
  el.innerHTML = `<div class="sheet bw-panel" role="dialog" aria-modal="true"><button class="x" data-close aria-label="Close">${icon('<path d="M6 6l12 12M18 6L6 18"/>')}</button>${body}</div>`;
  el.hidden = false;
  if (keep) el.querySelector(".sheet").scrollTop = keep;
}
// Lasting bonuses: every finished project stage, and the one being built.
function buffSheet() {
  const built = PROJECTS.filter(p => S.proj[p.id]);
  let h = `<h2 class="bw-title">Lasting bonuses</h2><p class="small dim">Finished project stages. They never wear off.</p>`;
  h += built.length ? `<ul class="bw-ledger">${built.map((p, i) => `<li style="--i: ${i}"><span>${esc(p.name)} ${stageName(S.proj[p.id])}</span><b>${esc(projText(p, S.proj[p.id]))}</b></li>`).join('')}</ul>` : '<p class="small">None yet. Start a project in town.</p>';
  const miles = MASTERY.milestones.filter(x => starsAll() >= x.at);
  if (miles.length) h += heading('Mastery milestones') + `<ul class="bw-ledger">${miles.map((x, i) => `<li style="--i: ${i}"><span>${esc(x.name)}</span><b>${esc(x.text)}</b></li>`).join('')}</ul>`;
  if (S.works) { const p = PROJECTS.find(x => x.id === S.works.id); if (p) h += `<p class="small">Building now: ${esc(p.name)} ${stageName((S.proj[p.id] || 0) + 1)}, ${timer(S.works.end, 'done in ')}.</p>`; }
  return h + `<button class="bw-btn wide" data-nav="town" data-close>See projects</button>`;
}
// Coins: where they come from, plus quick sales of the fullest stores.
function coinSheet() {
  const top = Object.keys(RES).filter(k => !['coins', 'relic', 'essence'].includes(k) && RES[k].kind !== 'supply' && have(k) >= 2).sort((a, b) => have(b) * RES[b].val - have(a) * RES[a].val).slice(0, 4);
  let h = `<h2 class="bw-title">${resIc('coins')}Coins</h2><p class="small dim">${fmt(have('coins'))} in the strongbox. No building makes coins. They come from:</p>
    <ul class="tips"><li><b>The quay.</b> When a store is full, or over what you chose to keep, the trader buys the extra on his own at ${Math.round(quayRate() * 100)}%. Tap a store to set how much to keep.</li><li><b>Selling stores.</b> The trader on the quay buys anything in Stores. Tap a store on the Town screen, or sell below.</li>
    <li><b>Expeditions.</b> Wrecks, caves, ruins and chapels bring coins home, and a first clear pays a bonus that grows with danger.</li>
    <li><b>The keeper’s log.</b> Many entries pay coins.</li>
    <li><b>Storm nights.</b> Holding the wall brings coins in.</li>
    <li><b>Spare trinkets.</b> Sell them from the chest on the Party screen.</li></ul>`;
  if (top.length) h += heading('Quick sale') + top.map(k => { const q = Math.floor(have(k) / 2);
    return `<div class="row between"><span class="small">${resIc(k)} ${esc(RES[k].name)} <span class="dim">(${fmt(have(k))}, ${RES[k].val} each)</span></span><button class="bw-btn" data-sellq="${k}:${q}">Sell half +${fmt(q * RES[k].val)}</button></div>`; }).join('');
  return h;
}
function sellSheet(id) {
  const n = have(id), v = RES[id].val;
  if (id === 'coins') return coinSheet();
  const keep = STORE.cap[id] ? `${heading('Keep in store')}<p class="small dim">Holds ${fmt(cap(id))}. Anything over what you keep sells to the quay at ${Math.round(quayRate() * 100)}%, about ${fmt(v * quayRate())} each, on its own.</p>
    <div class="row wrap">${STORE.keep.map(f => `<button class="bw-btn${(S.keep[id] ?? 1) === f ? ' primary' : ''}" data-keep="${id}:${f}">${f === 1 ? 'All' : f === 0 ? 'None' : Math.round(f * 100) + '%'}</button>`).join('')}</div>` : '';
  return `<h2 class="bw-title">${resIc(id)}${esc(RES[id].name)}</h2><p class="small dim">${fmt(n)} in stores. The trader on the quay pays ${v} each when you sell by hand.</p>${keep}${heading('Sell now')}
    <div class="row wrap">${[10, 100].filter(k => k <= n).map(k => `<button class="bw-btn" data-sellq="${id}:${k}">Sell ${k}</button>`).join('')}${n ? `<button class="bw-btn" data-sellq="${id}:${Math.floor(n / 2)}">Sell half (${fmt(Math.floor(n / 2) * v)})</button>` : ''}</div>`;
}

// ---------- render ----------
const main = $('#main');
function render() {
  dirty = false; RT = rates();
  const p = U.page;
  main.innerHTML = p === 'map' ? pMap() : p === 'party' ? pParty() : p === 'town' ? pTown() : pLamp();
  for (const b of document.querySelectorAll('#nav button')) { if (b.dataset.nav === p) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); }
  const back = S.runs.filter(r => !r.done && now() >= r.end).length, ready = goalDone();
  $('#nav [data-nav="map"]').classList.toggle('ping', back > 0 || ready || chartReady() || bountyReady());
  const town = BUILDINGS.some(b => unlocked(b) && !S.b[b.id].lv && canPay(buildCost(b.id)));
  $('#nav [data-nav="town"]').classList.toggle('ping', idle() > 0 || town);
  const gift = (Object.keys(S.chest).length > 0 && S.heroes.some(h => !h.out && h.trinkets.includes(null))) || S.heroes.some(h => !h.out && (treeDue(h) || skillDue(h)));
  $('#nav [data-nav="party"]').classList.toggle('ping', gift || (S.recruits.length > 0 && S.heroes.length < rosterCap() && have('coins') >= recruitCost()));
  $('#nav [data-nav="lamp"]').classList.toggle('ping', !!(LAMP[S.lamp + 1] && canPay(LAMP[S.lamp + 1].cost)) || !!S.storm.sim);
  $('#next').innerHTML = nextUp();
  $('#st-coins').textContent = fmt(have('coins'));
  $('#st-oil').textContent = fmt(have('oil'));
  updateScene();
  if (U.sheet && ['plan', 'tile', 'hero'].includes(U.sheet.k) === false) {} // sheets re-render only on input
}
function live() {
  RT = rates();
  for (const el of document.querySelectorAll('[data-span]')) { const [a, b] = el.dataset.span.split(':').map(Number); el.firstChild.style.setProperty('--v', clamp((now() - a) / (b - a) * 100, 0, 100) + '%'); }
  for (const el of document.querySelectorAll('[data-way]')) { const [st, tot] = el.dataset.way.split(':').map(Number); el.textContent = `${Math.min(100, Math.round((now() - st) / tot * 100))}% of the way`; }
  for (const el of document.querySelectorAll('[data-end]')) { const left = +el.dataset.end - now(); el.textContent = el.dataset.pre + dur(left); if (left <= 0 && el.closest('#next')) dirty = true; }
  for (const el of document.querySelectorAll('[data-res]')) {
    const k = el.dataset.res; el.querySelector('b').textContent = fmt(have(k)); el.querySelector('.bw-rate').outerHTML = rateHtml(k); const sb = el.querySelector('.bw-bar > i'); if (sb) sb.style.setProperty('--v', clamp(have(k) / cap(k) * 100, 0, 100) + '%');
  }
  for (const el of document.querySelectorAll('[data-cost]')) {
    const c = JSON.parse(el.dataset.cost);
    if (canPay(c)) { dirty = true; continue; }
    const [v, t] = savingText(c, RT.r); el.querySelector('.bw-bar > i').style.setProperty('--v', v.frac * 100 + '%'); el.querySelector('.bw-meta span').textContent = t;
  }
  drawFoes();
  const wb = $('#wallbar'); if (wb && S.storm.sim) wb.firstChild.style.setProperty('--v', clamp(S.storm.sim.wall / wallMax() * 100, 0, 100) + '%');
  $('#st-coins').textContent = fmt(have('coins'));
  $('#st-oil').textContent = fmt(have('oil'));
}
function toast(t) {
  const box = $('#toasts'), d = document.createElement('div'); d.className = 'toast bw-panel'; d.textContent = t; box.append(d);
  while (box.children.length > 3) box.firstChild.remove();
  setTimeout(() => d.remove(), 2800);
}

// ---------- input ----------
document.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('[data-tip]')) { e.preventDefault(); openTip(e.target.dataset.tip); } else if (e.key === 'Escape') closeTip(); });
document.addEventListener('click', e => {
  const inTip = e.target.closest('#tip'), tp = !inTip && e.target.closest('[data-tip]');
  if (tp) { openTip(tp.dataset.tip); return; }
  if (!inTip) closeTip();
  else if (e.target.id === 'tip' || e.target.closest('[data-tipclose]')) { closeTip(); return; }
  const b = e.target.closest('button, [data-close]');
  if (!b) { if (e.target.id === 'sheet') closeSheet(); return; }
  const d = b.dataset, s = U.sheet;
  if (d.nav) { U.page = d.nav; main.scrollTop = 0; if ('close' in d) closeSheet(); }
  else if ('close' in d) { if ('glint' in d) flashAt(); closeSheet(); return; }
  else if (d.tile) openSheet({ k:'tile', id:d.tile });
  else if (d.plan) {
    const fresh = S.heroes.filter(h => ready(h)).sort((a, b) => a.strain - b.strain || b.lv - a.lv).slice(0, 4).map(h => h.id);
    const t = TM[d.plan];
    openSheet({ k:'plan', id:d.plan, sel:fresh, order:S.order, sup:{ oil:Math.min(have('oil'), Math.ceil(t.rooms * (1 + OIL_DEPTH * (t.d - 1)))), ration:Math.min(have('ration'), fresh.length * (t.rooms > 4 ? 1 : 0)), bandage:Math.min(have('bandage'), t.rooms > 3 ? 2 : 0), tonic:Math.min(have('tonic'), t.d >= 5 ? 2 : 0) } });
    return;
  }
  else if (d.pick && s && s.k === 'plan') { const id = +d.pick; s.sel = s.sel.includes(id) ? s.sel.filter(x => x !== id) : s.sel.length < 4 ? (CLASSES[heroById(id).cls].reach === 'melee' ? (() => { const k = s.sel.findIndex(x => CLASSES[heroById(x).cls].reach !== 'melee'); return k < 0 ? [...s.sel, id] : [...s.sel.slice(0, k), id, ...s.sel.slice(k)]; })() : [...s.sel, id]) : s.sel; renderSheet(); return; }
  else if (d.sup && s && s.k === 'plan') { const [k, n] = d.sup.split(':'); s.sup[k] = clamp(s.sup[k] + +n, 0, Math.min(have(k), 30)); renderSheet(); return; }
  else if ('send' in d && s && s.k === 'plan') { sendRun(s.id, s.sel, s.sup, s.order); U.sheet = null; renderSheet(); U.page = 'map'; }
  else if (d.watchlive) { openSheet({ k:'watch', id:+d.watchlive, live:true }); return; }
  else if (d.watch) { const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches; U.replay = { pos:0, speed:1, paused:reduce, last:0 }; openSheet({ k:'replay', id:+d.watch, back:U.sheet }); return; }
  else if (d.replay && U.replay) { const rp = U.replay, r = S.runs.find(x => x.id === U.sheet.id), n = r ? stageFrames(r).length : 1; if (d.replay === 'play') { if (rp.pos >= n - 1) rp.pos = 0; rp.paused = !rp.paused; rp.last = 0; } else if (d.replay === 'speed') rp.speed = rp.speed === 1 ? 2 : rp.speed === 2 ? 4 : 1; else if (d.replay === 'skip') { rp.pos = n - 1; rp.paused = true; } renderSheet(); return; }
  else if (d.collect) { const r = S.runs.find(x => x.id === +d.collect); const res = r && collect(r); if (res) { openSheet({ k:'report', res }); save(); } }
  else if ('collectall' in d) { flashAt(); let last = null; for (const r of S.runs.filter(x => !x.done && now() >= x.end)) last = collect(r) || last; save(); if (last) openSheet({ k:'report', res:last }); else closeSheet(); }
  else if ('claim' in d) { if (goalDone()) { const g = goal(); for (const [k, n] of Object.entries(g.reward)) add(k, n); S.goal++; toast('Logged. ' + Object.entries(g.reward).map(([k, n]) => `+${fmt(n)} ${RES[k].name.toLowerCase()}`).join(', ')); save(); } }
  else if (d.hero) openSheet({ k:'hero', id:+d.hero });
  else if (d.equip) { const [id, t] = d.equip.split(':'), h = heroById(+id), i = h ? h.trinkets.indexOf(null) : -1; if (h && !h.out && i >= 0 && S.chest[t]) { chestAdd(t, -1); h.trinkets[i] = t; toast(`${h.name.split(' ')[0]} wears the ${TRINKETS[t].name.toLowerCase()}`); save(); renderSheet(); } }
  else if (d.keep) { const [id, f] = d.keep.split(':'); S.keep[id] = +f; if (+f === 1) delete S.keep[id]; quay(); save(); renderSheet(); }
  else if (d.proj) { const p = PROJECTS.find(x => x.id === d.proj), c = p && projCost(p); if (p && !S.works && (S.proj[p.id] || 0) < p.stages && canPay(c)) { pay(c); S.works = { id:p.id, start:now(), end:now() + projTime(p) }; toast(`The crew starts on ${p.name} ${stageName((S.proj[p.id] || 0) + 1)}`); save(); } }
  else if ('buffs' in d) { openSheet({ k:'buffs' }); return; }
  else if ('chart' in d) { openSheet({ k:'chart' }); return; }
  else if ('mastery' in d) { openSheet({ k:'mastery' }); return; }
  else if (d.depth) { S.deep.pick = clamp(S.deep.pick + +d.depth, 1, S.deep.best + 1); save(); }
  else if ('kit' in d) { const c = kitCost(); if (canPay(c)) { pay(c); S.deep.kit++; toast(`${DEEP.kit.name} ${S.deep.kit}: keepers ${pctOf(kitM() - 1)} stronger in the deep`); flashAt(b); save(); } }
  else if (d.bounty) { claimBounty(+d.bounty); flashAt(b); }
  else if (d.fold) { S.fold[d.fold] = !S.fold[d.fold]; save(); }
  else if (d.jump) { S.fold[d.jump] = false; render(); const el = document.getElementById('sec-' + d.jump), bar = main.querySelector('.bw-jump'); if (el) main.scrollTo({ top:el.offsetTop - main.offsetTop - (bar ? bar.offsetHeight : 0) - 8, behavior:matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); return; }
  else if (d.help) { openSheet({ k:'help', id:d.help, back:U.sheet }); return; }
  else if (d.node) { const n = CHART_NODES.find(x => x.id === d.node); if (n && chartOpen(n) && n.cost <= marks()) { S.chart[n.id] = true; toast(`Marked on the chart: ${n.name}`); flashAt(); save(); renderSheet(); } }
  else if (d.skill) { const [id, k] = d.skill.split(':'), h = heroById(+id); if (h && skillDue(h) && !h.out && SKILLS[k] && SKILLS[k].cls === h.cls && !heroSkills(h).includes(k)) { h.skills.push(k); toast(`${h.name} learned ${SKILLS[k].name}`); save(); renderSheet(); } }
  else if (d.tree) { const [id, nid] = d.tree.split(':'), h = heroById(+id), n = h && treeNodes(h.cls).find(x => x.id === nid); if (h && n && !h.out && treeOpen(h, n) && n.cost <= treePoints(h)) { h.tree = [...(h.tree || []), n.id]; toast(n.top ? `${h.name.split(' ')[0]} learned ${SKILLS[n.branch.skill].name}` : `${h.name.split(' ')[0]}: ${n.branch.name} ${stageName(n.rank)}`); flashAt(); save(); renderSheet(); } }
  else if (d.treereset) { const h = heroById(+d.treereset), c = h && TREE.reset * h.lv; if (h && !h.out && have('coins') >= c && confirmOnce(b, 'Tap again to reset')) { add('coins', -c); h.tree = []; toast(`${h.name.split(' ')[0]}'s tree is reset`); save(); renderSheet(); } else return; }
  else if (d.unequip) { const [id, i] = d.unequip.split(':'), h = heroById(+id); if (h && !h.out && h.trinkets[+i]) { chestAdd(h.trinkets[+i]); h.trinkets[+i] = null; save(); renderSheet(); } }
  else if (d.sellt) { const t = TRINKETS[d.sellt]; if (t && S.chest[d.sellt] && (t.rank < 3 || S.chest[d.sellt] > 1 || confirmOnce(b, 'Tap again to sell it'))) { chestAdd(d.sellt, -1); add('coins', t.val); toast(`Sold the ${t.name.toLowerCase()} for ${fmt(t.val)} coins`); save(); } else return; }
  else if (d.hire) { const r = S.recruits[+d.hire], c = recruitCost(); if (r && have('coins') >= c && S.heroes.length < rosterCap()) { add('coins', -c); S.heroes.push(hero(S.nextId++, r.name, r.cls, r.quirks, r.lv, r.stats, r.skills)); S.recruits.splice(+d.hire, 1); toast(`${r.name} signed on`); save(); } }
  else if (d.dismiss) { const id = +d.dismiss, h = heroById(id); if (h && confirmOnce(b, `Tap again to let ${h.name.split(' ')[0]} go`)) { for (const t of wearing(h)) chestAdd(t); S.heroes = S.heroes.filter(x => x.id !== id); closeSheet(); toast(`${h.name} packed up and left`); save(); } else return; }
  else if (d.cure) { const [id, q] = d.cure.split(':'), h = heroById(+id); if (h && have('relic') >= 1) { add('relic', -1); h.quirks = h.quirks.filter(x => x !== q); toast('The sister lifted it'); save(); renderSheet(); } }
  else if (d.work) { const [id, n] = d.work.split(':'), st = S.b[id]; const v = st.w + +n; if (v >= 0 && v <= slots(id) && (+n < 0 || idle() > 0)) { st.w = v; save(); } }
  else if (d.build) { const id = d.build, c = buildCost(id); if (canPay(c) && S.b[id].lv < BM[id].max) { pay(c); S.b[id].lv++; toast(`${BM[id].name} ${S.b[id].lv === 1 ? 'built' : `raised to level ${S.b[id].lv}`}`); flashAt(b); save(); } }
  else if (d.gear) { const k = d.gear, nx = GEAR[k].tiers[S.gear[k] + 1]; if (nx && canPay(nx.cost)) { pay(nx.cost); S.gear[k]++; toast(`${nx.name} ${GEAR[k].name.toLowerCase()} for every keeper`); save(); } }
  else if ('lamp' in d) { const nx = LAMP[S.lamp + 1]; if (nx && canPay(nx.cost)) { pay(nx.cost); S.lamp++; toast(`The ${nx.name.toLowerCase()} is lit. The beam reaches further.`); save(); } }
  else if (d.def) { const k = d.def, c = scaleCost(DEFENSES[k].base, DEFENSES[k].grow, S.def[k] + 1); if (canPay(c)) { pay(c); S.def[k]++; save(); } }
  else if (d.rank && s && s.k === 'plan') { const [id, dir] = d.rank.split(':').map(Number), i = s.sel.indexOf(id), j = i + dir; if (i >= 0 && j >= 0 && j < s.sel.length) { [s.sel[i], s.sel[j]] = [s.sel[j], s.sel[i]]; } renderSheet(); return; }
  else if ('autorank' in d && s && s.k === 'plan') { const w = id => { const h = heroById(id), c = CLASSES[h.cls]; return (c.reach === 'melee' ? 0 : 10) - maxHp(h) / 1000; }; s.sel.sort((a, b) => w(a) - w(b)); renderSheet(); return; }
  else if (d.load) { const [id, k] = d.load.split(':'), h = heroById(+id); if (h && !h.out && heroSkills(h).includes(k)) { const cur = activeSkills(h); h.load = cur.includes(k) ? cur : [...cur.slice(1), k]; save(); renderSheet(); if (inTip) openTip($('#tip').dataset.key); } return; }
  else if (d.order && s && s.k === 'plan' && ORDERS[d.order]) { s.order = d.order; renderSheet(); return; }
  else if (d.sell) { openSheet({ k:'sell', id:d.sell }); return; }
  else if (d.sellq) { const [id, n] = d.sellq.split(':'), k = Math.min(+n, have(id)); add(id, -k); add('coins', k * RES[id].val); toast(`Sold ${fmt(k)} ${RES[id].name.toLowerCase()} for ${fmt(k * RES[id].val)} coins`); flashAt(); save(); renderSheet(); }
  else if ('copy' in d) {
    save(); const code = btoa(unescape(encodeURIComponent(JSON.stringify(S)))); const ta = $('#imp'); ta.value = code;
    (navigator.clipboard ? navigator.clipboard.writeText(code) : Promise.reject()).then(() => toast('Save code copied'), () => { ta.select(); toast('Select the code and copy it'); }); return;
  }
  else if ('import' in d) {
    try { const o = JSON.parse(decodeURIComponent(escape(atob($('#imp').value.trim())))); if (o.v !== 2) throw 0; S = Object.assign(fresh(), o); lastT = now(); save(); toast('Save loaded'); }
    catch (err) { toast('That save code did not work'); }
  }
  else if ('reset' in d) { if (confirmOnce(b, 'Tap again to wipe everything')) { S = fresh(); save(); U.page = 'map'; openSheet({ k:'intro' }); S.seen = true; } else return; }
  else return;
  render();
  if (U.sheet && ['plan', 'hero', 'tile'].includes(U.sheet.k)) renderSheet();
});
// Things that can't be undone ask once: the first tap arms the button, the second does it.
function confirmOnce(b, msg) {
  if (b.dataset.armed) return true;
  b.dataset.armed = '1'; const t = b.textContent; b.textContent = msg; setTimeout(() => { if (b.isConnected) { delete b.dataset.armed; b.textContent = t; } }, 3000);
  return false;
}
function flashAt() { const s = $('#scene'); if (s) { s.classList.remove('bw-glint'); void s.getBoundingClientRect(); s.classList.add('bw-glint'); } }

// Town bars move every frame; finished batches float up from their building.
let lastPop = 0;
function cycles(t) {
  for (const el of document.querySelectorAll('[data-cyc]')) {
    const b = BM[el.dataset.cyc], c = cycleState(b, RT.run), bar = el.querySelector('.bw-bar');
    if (!b || !S.b[b.id].w || bar.dataset.mode !== c.mode) { dirty = true; continue; }
    if (c.mode === 'flow') continue;
    bar.firstChild.style.setProperty('--v', c.v + '%');
    if (c.mode === 'cycle') el.querySelector('[data-cyct]').textContent = `Next in ${dur(c.left)}`;
  }
  const pe = $('[data-pop]');
  if (pe) { pe.querySelector('.bw-bar > i').style.setProperty('--v', S.popAcc / 180e3 * 100 + '%'); pe.querySelector('[data-cyct]').textContent = `Next villager in ${dur(180e3 - S.popAcc)}`; }
  if (t - lastPop < 700) return;
  lastPop = t;
  for (const k in QUAYED) {
    const el = $(`[data-res="${k}"]`), n = QUAYED[k]; delete QUAYED[k];
    if (!el || n < 1) continue;
    const f = document.createElement('span'); f.className = 'bw-float'; f.innerHTML = `+${fmt(n)} ${resIc('coins')}`; el.append(f); setTimeout(() => f.remove(), 1200);
  }
  for (const id in POPS) {
    const card = $(`[data-card="${id}"]`), n = POPS[id]; delete POPS[id];
    if (!card || n < 1) continue;
    const k = Object.keys(BM[id].make.out)[0], f = document.createElement('span');
    f.className = 'bw-float'; f.innerHTML = `+${fmt(n)} ${resIc(k)}`; card.append(f);
    setTimeout(() => f.remove(), 1200);
  }
}

// ---------- loop ----------
let lastUi = 0, lastSave = now(), lastSig = '';
function frame(t) {
  tick();
  if (t - lastUi > 1000) {
    lastUi = t;
    // The map re-renders only when a run reaches a new room or comes home, so animations keep running smoothly.
    const sig = U.page === 'map' ? S.runs.filter(r => !r.done).map(r => `${r.id}:${r.o.events.filter(e => e.at <= now() - r.start).length}:${now() >= r.end}`).join() + (S.storm.sim ? `|${S.storm.sim.wave}` : '') : '';
    if (dirty || sig !== lastSig) { lastSig = sig; render(); } else live();
  } else if (S.storm.sim) drawFoes();
  // a run being watched skips its walks between rooms
  const wr = U.sheet && U.sheet.k === 'watch' && U.sheet.live ? S.runs.find(r => r.id === U.sheet.id && !r.done) : null;
  if (wr && watched(wr)) watchStep(wr, t); else U.wroom = null;
  if (U.page === 'map' || (U.sheet && ['replay', 'watch'].includes(U.sheet.k))) stageTick(t);
  if (U.page === 'town') cycles(t); else { for (const id in POPS) delete POPS[id]; for (const k in QUAYED) delete QUAYED[k]; }
  if (now() - lastSave > 10000) { lastSave = now(); save(); }
  requestAnimationFrame(frame);
}
document.addEventListener('visibilitychange', () => { if (document.hidden) save(); else { tick(); render(); } });
addEventListener('pagehide', save);

$('#top-scene').innerHTML = sceneSvg();
$('#nav').innerHTML = nav.map(([k, l, p]) => `<button type="button" data-nav="${k}">${icon(p)}${l}</button>`).join('');
{ const away = now() - (S.last || now()); lastT = now(); if (away > 5000) { S.last = now() - away; catchUp(away); } }
if (!S.recruits.length) refreshRecruits(true);
render();
if (!S.seen) { S.seen = true; save(); openSheet({ k:'intro' }); }
requestAnimationFrame(frame);
// Debug and test hooks (see CLAUDE.md): read state, roll a run, and move the clock forward.
window.__bw = { S:() => S, portrait:cls => portrait({ cls }), scene:(id, ids, sup, order, seed) => simRun(TM[id], ids, sup || { oil:10, ration:4, bandage:2, tonic:0 }, order || 'steady', seed || 7, true), sim:(id, ids, sup) => simRun(TM[id], ids, sup || { oil:10, ration:4, bandage:2, tonic:0 }, 90, Math.random() * 1e9 | 0),
  odds:(id, ids, sup, order) => odds(TM[id], ids, sup || { oil:10, ration:4, bandage:2, tonic:0 }, order || S.order), skip:ms => { SKEW += ms; tick(); },
  send:sendRun, collect:id => collect(S.runs.find(r => r.id === id)), openTile:id => openTile(TM[id]), buildCost, recruitCost, render, marks, marksEarned, treeNodes, treeOpen, treePoints, chartOpen, chartNodes:CHART_NODES, maxParties, stars:starsOf, starsAll, board:() => S.board, claim:claimBounty, bountyText, deep:n => deepTile(n).id, tile:id => TM[id], deepOpen, kitCost, skillDue, classSkills, heroSkills };
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
}
