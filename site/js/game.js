'use strict';
{
// ---------- helpers ----------
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
const SUF = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No', 'Dc'];
function fmt(n) {
  n = Math.floor(n);
  if (n < 10000) return n.toLocaleString('en-US');
  const e = Math.min(SUF.length - 1, Math.floor(Math.log10(n) / 3));
  const v = n / 10 ** (3 * e);
  return (v < 100 ? v.toFixed(1) : Math.floor(v)) + SUF[e];
}
function dur(s) {
  s = Math.floor(s); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60);
  return h ? `${h}h ${m}m` : m ? `${m}m ${s % 60}s` : `${s}s`;
}

// ---------- tables ----------
const ACTS = {}, SKM = {};
for (const sk of SKILLS) { SKM[sk.id] = sk; for (const ac of sk.acts) { ac.skill = sk.id; ac.key = sk.id + ':' + ac.id; ACTS[ac.key] = ac; } }
const XPT = [0, 0];
for (let L = 1; L < 99; L++) XPT[L + 1] = XPT[L] + Math.floor(50 * 1.1 ** L + 30 * L);
const lvOf = xp => { let L = 1; while (L < 99 && xp >= XPT[L + 1]) L++; return L; };
const MAXOFF = 12 * 3600;
const TYPES = ['lamp', 'cannon', 'gear', 'hull'];
const TYPE_NAME = { lamp:'Lamp', cannon:'Cannon', gear:'Gearworks', hull:'Plating' };

// ---------- state ----------
const KEY = 'brasswick-save-v1';
function fresh() {
  return { v:1, coins:0, bank:{ cannonball:40, lamp_oil:10 }, xp:{}, mc:{}, tools:{}, floors:1,
    slots:{ lamp:[null], cannon:['rusty_swivel'], gear:[], hull:[] }, act:null, zones:{},
    last:Date.now(), start:Date.now(), st:{ acts:0, waves:0, kills:0, sold:0 }, seen:false };
}
let S = null;
try { S = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
S = S && S.v === 1 ? Object.assign(fresh(), S) : fresh();
function slotCount(t) {
  if (t === 'lamp') return 1;
  return (t === 'cannon' ? 1 : 0) + FLOORS.slice(1, S.floors).filter(f => f.slot === t).length;
}
function fitSlots() { for (const t of TYPES) { const a = S.slots[t] || (S.slots[t] = []); while (a.length < slotCount(t)) a.push(null); } }
fitSlots();
function save() { S.last = Date.now(); try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }

const have = id => S.bank[id] || 0;
function add(id, n) { if (id === 'coins') S.coins += n; else S.bank[id] = have(id) + n; }
const canPay = c => Object.entries(c).every(([k, n]) => have(k) >= n);
function pay(c) { for (const [k, n] of Object.entries(c)) S.bank[k] -= n; }
const lv = id => lvOf(S.xp[id] || 0);
const mLv = key => Math.min(99, Math.floor(Math.sqrt((S.mc[key] || 0) * 0.5)));
const actTime = ac => ac.t * (1 - 0.06 * (S.tools[ac.skill] || 0)) * (1 - 0.002 * mLv(ac.key));
const zoneSt = i => S.zones[ZONES[i].id] || (S.zones[ZONES[i].id] = { best:0 });
const zoneOpen = i => i === 0 || zoneSt(i - 1).best >= 10;

let OFF = false, dirty = true, offStop = '';

// ---------- skills ----------
function gainXp(sid, x) {
  const b = lv(sid); S.xp[sid] = (S.xp[sid] || 0) + x; const n = lv(sid);
  if (n > b && !OFF) toast(`${SKM[sid].name} is now level ${n}`);
}
function doAct(ac) {
  pay(ac.inp);
  const k = Math.random() < 0.003 * mLv(ac.key) ? 2 : 1;
  for (const [id, n] of Object.entries(ac.out)) add(id, n * k);
  gainXp(ac.skill, ac.xp);
  S.mc[ac.key] = (S.mc[ac.key] || 0) + 1; S.st.acts++;
}
function startAct(key) {
  const ac = ACTS[key];
  if (lv(ac.skill) < ac.lv) return toast(`Needs ${SKM[ac.skill].name} level ${ac.lv}`);
  if (S.act && S.act.key === key) return stop();
  if (!canPay(ac.inp)) return toast(`Not enough materials for ${ac.name}`);
  S.act = { k:'skill', key, p:0 }; D = null; dirty = true; save();
}
function stop() { S.act = null; D = null; dirty = true; save(); }
function skillStep(dt) {
  const ac = ACTS[S.act.key]; S.act.p += dt; let d = actTime(ac), g = 0;
  while (S.act.p >= d) {
    if (!canPay(ac.inp)) {
      S.act = null; dirty = true;
      if (OFF) offStop = `${ac.name} stopped when materials ran out.`; else toast(`Out of materials for ${ac.name}`);
      return;
    }
    doAct(ac); S.act.p -= d; d = actTime(ac); dirty = true;
    if (++g > 300000) { S.act.p = 0; break; }
  }
}

// ---------- tower and defense ----------
function tower() {
  let hp = 100 + 60 * (S.floors - 1), armor = 0, rate = 1, regen = 0;
  for (const id of S.slots.hull) if (id) { hp += MODULES[id].hp; armor += MODULES[id].armor; }
  for (const id of S.slots.gear) if (id) { rate += MODULES[id].rate; regen += MODULES[id].regen; }
  const lamp = S.slots.lamp[0] ? MODULES[S.slots.lamp[0]] : null;
  const cannons = S.slots.cannon.map(id => id ? MODULES[id] : null);
  const dps = cannons.reduce((s, c) => s + (c ? c.dmg / c.int * rate : 0), 0);
  return { hp, armor, rate, regen, lamp, cannons, dps };
}
let D = null;
function newRun(z, w) { D = { z, wave:w || 1, hp:tower().hp, en:[], toSpawn:0, spT:0, pause:1.5, cd:[], oil:0, fx:[], log:[], lit:false, dead:false, noAmmo:false }; }
function startDef(z) {
  if (!zoneOpen(z)) return;
  const zs = zoneSt(z), w = Math.max(1, Math.min(zs.best - 2, zs.best));
  S.act = { k:'def', z, wave:w }; newRun(z, w); dlog(`Holding the light at ${ZONES[z].name}.`); dirty = true; save();
}
function dlog(t) { if (OFF || !D) return; D.log.unshift(t); D.log.length = Math.min(D.log.length, 8); dirty = true; }
function spawn() {
  const z = ZONES[D.z], id = Math.random() < Math.min(0.7, 0.2 + D.wave * 0.03) ? z.foes[1] : z.foes[0];
  const e = ENEMIES[id], m = 1.1 ** (D.wave - 1);
  D.en.push({ id, hp:e.hp * m, max:e.hp * m, x:82, y:Math.random(), spd:e.spd * (0.85 + Math.random() * 0.3),
    dmg:e.dmg * 1.05 ** (D.wave - 1), armor:e.armor, fog:e.fog, hit:0 });
}
function hit(e, d) { e.hp -= Math.max(d * 0.2, d - e.armor); e.hit = 0.15; }
function waveLoot() {
  const z = ZONES[D.z], mult = 1 + Math.floor(D.wave / 10), got = [];
  const c = z.coin * D.wave; S.coins += c; got.push(fmt(c) + ' coins');
  for (const [id, ch, n] of z.loot) if (Math.random() < ch) { add(id, n * mult); got.push(`${n * mult} ${ITEMS[id].name.toLowerCase()}`); }
  dlog(`Wave ${D.wave} held: ${got.join(', ')}`);
}
function defStep(dt) {
  if (!D || D.z !== S.act.z) newRun(S.act.z, S.act.wave);
  const T = tower(); if (D.hp > T.hp) D.hp = T.hp;
  for (const f of D.fx) f.t -= dt; D.fx = D.fx.filter(f => f.t > 0);
  if (D.pause > 0) {
    D.pause -= dt; D.hp = Math.min(T.hp, D.hp + T.hp * dt / 3);
    if (D.pause <= 0) { D.toSpawn = 4 + Math.floor(D.wave / 2); D.spT = 0; D.hp = T.hp; }
    return;
  }
  if (D.toSpawn > 0 && (D.spT -= dt) <= 0) { spawn(); D.toSpawn--; D.spT = 1.1; }
  // lamp burns oil while lit
  if (T.lamp) {
    D.oil += dt * T.lamp.oil / 60;
    if (D.oil >= 1) { if (have('lamp_oil') > 0) { S.bank.lamp_oil--; D.oil -= 1; } else D.oil = 1; }
    D.lit = D.oil < 1;
  } else D.lit = false;
  const rev = D.lit ? T.lamp.reveal : 0;
  for (const e of D.en) {
    e.hit = Math.max(0, e.hit - dt);
    if (e.x > 4) e.x -= e.spd * dt; else D.hp -= Math.max(e.dmg * 0.2, e.dmg - T.armor) * dt;
    if (D.lit && e.x <= T.lamp.range) e.hp -= T.lamp.dps * dt;
  }
  T.cannons.forEach((c, i) => {
    if (!c) return;
    D.cd[i] = (D.cd[i] || 0) - dt * T.rate;
    while (D.cd[i] <= 0) {
      let tg = null;
      for (const e of D.en) if (e.hp > 0 && e.x <= c.range && e.fog <= rev && (!tg || e.x < tg.x)) tg = e;
      if (!tg) { D.cd[i] = 0; break; }
      if (have('cannonball') <= 0) { D.noAmmo = true; D.cd[i] = 0; break; }
      S.bank.cannonball--; D.noAmmo = false;
      hit(tg, c.dmg);
      if (c.splash) for (const e of D.en) if (e !== tg && Math.abs(e.x - tg.x) < c.splash) hit(e, c.dmg * 0.5);
      D.cd[i] += c.int;
      if (!OFF) D.fx.push({ k:'shot', i, x:tg.x, y:tg.y, t:0.18 });
    }
  });
  D.hp = Math.min(T.hp, D.hp + T.regen * dt);
  D.en = D.en.filter(e => {
    if (e.hp > 0) return true;
    S.st.kills++; if (!OFF) D.fx.push({ k:'pop', x:e.x, y:e.y, t:0.4, col:ENEMIES[e.id].col });
    return false;
  });
  if (D.hp <= 0) {
    const back = Math.max(1, D.wave - 5);
    dlog(`The tower was overrun on wave ${D.wave}. Falling back to wave ${back}.`);
    D.wave = back; S.act.wave = back; D.en = []; D.toSpawn = 0; D.pause = 4; D.hp = 0; return;
  }
  if (D.toSpawn === 0 && !D.en.length) {
    waveLoot();
    const zs = zoneSt(D.z); const was = zs.best; zs.best = Math.max(zs.best, D.wave);
    if (was < 10 && zs.best >= 10 && ZONES[D.z + 1] && !OFF) toast(`${ZONES[D.z + 1].name} is now open`);
    S.st.waves++; D.wave++; S.act.wave = D.wave; D.pause = 2; dirty = true;
  }
}

// ---------- time ----------
function step(dt) {
  if (!S.act) return;
  if (S.act.k === 'skill') skillStep(dt);
  else for (let t = dt; t > 0 && S.act; t -= 0.25) defStep(Math.min(0.25, t));
}
function catchUp(sec) {
  sec = Math.min(sec, MAXOFF);
  if (!S.act || sec < 20) { step(Math.min(sec, 1)); return; }
  const before = { bank:{ ...S.bank }, xp:{ ...S.xp }, coins:S.coins, waves:S.st.waves, kills:S.st.kills };
  const what = S.act.k === 'skill' ? `working at ${SKM[ACTS[S.act.key].skill].name.toLowerCase()} (${ACTS[S.act.key].name.toLowerCase()})` : `defending ${ZONES[S.act.z].name}`;
  OFF = true; offStop = '';
  if (S.act.k === 'skill') skillStep(sec);
  else { for (let t = sec; t > 0 && S.act; t -= 0.5) defStep(Math.min(0.5, t)); if (D) { D.en = []; D.toSpawn = 0; D.pause = 1; } }
  OFF = false;
  const lines = [];
  for (const sk of SKILLS) {
    const g = (S.xp[sk.id] || 0) - (before.xp[sk.id] || 0);
    if (g > 0) { const a = lvOf(before.xp[sk.id] || 0), b = lv(sk.id); lines.push(`<li>${skIcon(sk)}<span>${sk.name}</span><b>+${fmt(g)} xp${b > a ? ` · level ${a} → ${b}` : ''}</b></li>`); }
  }
  if (S.coins > before.coins) lines.push(`<li>${ic('coins')}<span>Coins</span><b>+${fmt(S.coins - before.coins)}</b></li>`);
  if (S.st.waves > before.waves) lines.push(`<li>${ic('storm_shard')}<span>Waves held</span><b>${fmt(S.st.waves - before.waves)} (${fmt(S.st.kills - before.kills)} foes)</b></li>`);
  const diffs = Object.keys({ ...S.bank, ...before.bank }).map(k => [k, have(k) - (before.bank[k] || 0)]).filter(d => d[1]).sort((a, b) => b[1] - a[1]);
  for (const [k, n] of diffs.slice(0, 14)) lines.push(`<li>${ic(k)}<span>${esc(ITEMS[k].name)}</span><b class="${n < 0 ? 'neg' : ''}">${n > 0 ? '+' : '−'}${fmt(Math.abs(n))}</b></li>`);
  if (sec >= 60) modal('While you were away', `<p>You were gone ${dur(sec)}${sec >= MAXOFF ? ' (the most that counts is 12 hours)' : ''}. Your keeper kept ${esc(what)}.</p>${offStop ? `<p class="warn">${esc(offStop)}</p>` : ''}<ul class="sum">${lines.join('') || '<li>Nothing changed.</li>'}</ul>`);
  dirty = true; save();
}
let lastT = Date.now();
function tick() {
  const now = Date.now(), dt = (now - lastT) / 1000; lastT = now;
  if (dt <= 0) return;
  if (dt > 5) catchUp(dt); else step(dt);
}

// ---------- icons ----------
const icCache = {};
function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = n >> 8 & 255, b = n & 255;
  const m = v => Math.round(f < 0 ? v * (1 + f) : v + (255 - v) * f);
  return `rgb(${m(r)},${m(g)},${m(b)})`;
}
function iconURL(shape, col) {
  const k = shape + col; if (icCache[k]) return icCache[k];
  const c = document.createElement('canvas'); c.width = c.height = 8; const x = c.getContext('2d');
  const pal = { a:col, b:shade(col, -0.55), c:shade(col, 0.45) };
  SHAPES[shape].forEach((row, y) => [...row].forEach((ch, i) => { if (pal[ch]) { x.fillStyle = pal[ch]; x.fillRect(i, y, 1, 1); } }));
  return icCache[k] = c.toDataURL();
}
const ic = id => `<img class="ic" src="${iconURL(ITEMS[id].shape, ITEMS[id].col)}" alt="">`;
const skIcon = sk => `<img class="ic" src="${iconURL(sk.icon, sk.col)}" alt="">`;
const cost = (c, coins) => (coins ? `<span class="${S.coins >= coins ? '' : 'short'}">${ic('coins')}${fmt(coins)}</span>` : '') +
  Object.entries(c).map(([k, n]) => `<span class="${have(k) >= n ? '' : 'short'}">${ic(k)}${fmt(have(k))}/${fmt(n)}</span>`).join('');

// ---------- UI ----------
const U = { page:'skills', sel:null, pick:null };
function modDesc(m) {
  if (m.type === 'lamp') return `${m.dps} beam damage/s · range ${m.range} · reveal ${m.reveal} · ${m.oil} oil/min`;
  if (m.type === 'cannon') return `${m.dmg} damage every ${m.int}s · range ${m.range}${m.splash ? ' · splash' : ''}`;
  if (m.type === 'gear') return `+${Math.round(m.rate * 100)}% fire rate${m.regen ? ` · +${m.regen} HP/s repair` : ''}`;
  return `+${m.hp} HP · ${m.armor} armour`;
}
function pSkills() {
  const tot = SKILLS.reduce((s, k) => s + lv(k.id), 0);
  return `<h2>Skills <small>Total level ${tot}</small></h2><div class="grid">${SKILLS.map(s => {
    const x = S.xp[s.id] || 0, L = lvOf(x), pct = L >= 99 ? 100 : (x - XPT[L]) / (XPT[L + 1] - XPT[L]) * 100;
    const on = S.act && S.act.k === 'skill' && ACTS[S.act.key].skill === s.id;
    return `<button class="card skc${on ? ' on' : ''}" data-go="skill:${s.id}">${skIcon(s)}<span class="nm">${s.name}</span><span class="lvl">${L}<small>/99</small></span><span class="bar"><i style="width:${pct}%"></i></span></button>`;
  }).join('')}</div>`;
}
function pSkill(id) {
  const sk = SKM[id], x = S.xp[id] || 0, L = lvOf(x), tl = S.tools[id] || 0;
  const pct = L >= 99 ? 100 : (x - XPT[L]) / (XPT[L + 1] - XPT[L]) * 100;
  return `<div class="shead"><button class="back" data-go="skills" aria-label="Back to skills">‹</button>${skIcon(sk)}<div><h2>${sk.name} <small>Level ${L}</small></h2>
    <span class="bar"><i style="width:${pct}%"></i></span><small class="dim">${L >= 99 ? 'Mastered' : `${fmt(x)} / ${fmt(XPT[L + 1])} xp`} · ${tl ? `${TOOL_TIERS[tl - 1].metal} ${sk.noun} (−${tl * 6}% time)` : `basic ${sk.noun}`}</small></div></div>
    <p class="dim">${sk.blurb} Mastery grows with each item you make: faster actions and a chance of double output.</p>
    <div class="list">${sk.acts.map(ac => {
      const locked = L < ac.lv, on = S.act && S.act.key === ac.key, m = mLv(ac.key), outId = Object.keys(ac.out)[0], outN = ac.out[outId];
      const short = !locked && !canPay(ac.inp);
      return `<button class="row${locked ? ' lock' : ''}${on ? ' on' : ''}${short ? ' short' : ''}" data-act="${ac.key}">${ic(outId)}
        <span class="mid"><b>${esc(ac.name)}${outN > 1 ? ` ×${outN}` : ''}</b>
        <small>${locked ? `Unlocks at level ${ac.lv}` : `${actTime(ac).toFixed(1)}s · ${ac.xp} xp · mastery ${m} · you have ${fmt(have(outId))}`}</small>
        ${Object.keys(ac.inp).length && !locked ? `<span class="cost">${cost(ac.inp)}</span>` : ''}
        ${MODULES[outId] && !locked ? `<small class="mod">${modDesc(MODULES[outId])}</small>` : ''}</span>
        <span class="go">${locked ? `Lv ${ac.lv}` : on ? 'Stop' : 'Start'}</span>${on ? '<span class="prog"><i class="rp"></i></span>' : ''}</button>`;
    }).join('')}</div>`;
}
function usedIn(id) { return Object.values(ACTS).filter(a => a.inp[id]).map(a => a.name); }
function pBank() {
  const ids = Object.keys(ITEMS).filter(k => have(k) > 0);
  const sel = U.sel && have(U.sel) > 0 ? U.sel : null;
  let top = '';
  if (sel) {
    const I = ITEMS[sel], n = have(sel), u = usedIn(sel), mk = Object.values(ACTS).filter(a => a.out[sel]).map(a => `${SKM[a.skill].name} ${a.lv}`);
    top = `<div class="sel">${ic(sel)}<div><h3>${esc(I.name)} <small>×${fmt(n)}</small></h3>
      <small class="dim">Sells for ${fmt(I.val)} each${mk.length ? ` · made by ${mk.join(', ')}` : ''}</small>
      ${MODULES[sel] ? `<small class="mod">${TYPE_NAME[MODULES[sel].type]}: ${modDesc(MODULES[sel])}. Fit it in the Tower tab.</small>` : ''}
      ${u.length ? `<small class="dim">Used for ${esc(u.slice(0, 6).join(', '))}${u.length > 6 ? '…' : ''}</small>` : ''}
      <div class="btns">${[1, 10, 100].filter(k => k <= n).map(k => `<button data-sell="${sel}:${k}">Sell ${k}</button>`).join('')}<button data-sell="${sel}:${n}">Sell all (${fmt(n * I.val)})</button></div></div></div>`;
  }
  return `<h2>Bank <small>${ids.length} kinds of item</small></h2>${top}
    <div class="bank">${ids.map(k => `<button class="tile${k === sel ? ' on' : ''}" data-sel="${k}" aria-label="${esc(ITEMS[k].name)}">${ic(k)}<span>${fmt(have(k))}</span></button>`).join('') || '<p class="dim">Empty. Go gather something.</p>'}</div>`;
}
function pTower() {
  const T = tower(), nf = FLOORS[S.floors];
  const stat = (k, v) => `<div><small>${k}</small><b>${v}</b></div>`;
  const slots = TYPES.map(t => S.slots[t].map((id, i) => {
    const open = U.pick === `${t}:${i}`, own = Object.keys(MODULES).filter(m => MODULES[m].type === t && have(m) > 0);
    return `<button class="row${open ? ' on' : ''}" data-slot="${t}:${i}">${id ? ic(id) : `<img class="ic ghost" src="${iconURL(t, '#55607a')}" alt="">`}
      <span class="mid"><b>${TYPE_NAME[t]} slot${S.slots[t].length > 1 ? ' ' + (i + 1) : ''}: ${id ? esc(MODULES[id].name) : 'empty'}</b><small>${id ? modDesc(MODULES[id]) : own.length ? 'Tap to fit a module' : 'Craft one in Engineering'}</small></span><span class="go">${open ? 'Close' : 'Change'}</span></button>
      ${open ? `<div class="pick">${own.map(m => `<button class="row" data-fit="${t}:${i}:${m}">${ic(m)}<span class="mid"><b>${esc(MODULES[m].name)} <small>×${have(m)}</small></b><small>${modDesc(MODULES[m])}</small></span><span class="go">Fit</span></button>`).join('')}
        ${id ? `<button class="row" data-fit="${t}:${i}:"><span class="mid"><b>Take out ${esc(MODULES[id].name)}</b><small>It goes back to the bank</small></span></button>` : ''}${!own.length && !id ? '<p class="dim">No modules of this kind in the bank yet.</p>' : ''}</div>` : ''}`;
  }).join('')).join('');
  return `<h2>Lighthouse <small>${S.floors} of ${FLOORS.length} floors</small></h2>
    <div class="stats">${stat('Hull', fmt(T.hp) + ' HP')}${stat('Armour', T.armor)}${stat('Cannon damage', T.dps.toFixed(1) + '/s')}${stat('Beam', T.lamp ? T.lamp.dps + '/s' : 'none')}
    ${stat('Fire rate', '×' + T.rate.toFixed(2))}${stat('Repair', T.regen + ' HP/s')}${stat('Cannonballs', fmt(have('cannonball')))}${stat('Lamp oil', fmt(have('lamp_oil')))}</div>
    <h3>Modules</h3><div class="list">${slots}</div>
    <h3>Floors</h3><div class="list">${FLOORS.slice(0, S.floors).map((f, i) => `<div class="row done"><span class="mid"><b>${i + 1}. ${f.name}</b><small>${f.slot ? `Opens a ${TYPE_NAME[f.slot].toLowerCase()} slot · ` : ''}${i ? '+60 HP' : 'Lamp and cannon slots'}</small></span><span class="go">Built</span></div>`).join('')}
    ${nf ? `<div class="row next"><span class="mid"><b>${S.floors + 1}. ${nf.name}</b><small>Opens a ${TYPE_NAME[nf.slot].toLowerCase()} slot · +60 HP</small><span class="cost">${cost(nf.cost, nf.coins)}</span></span>
      <button class="buy" data-floor ${canPay(nf.cost) && S.coins >= nf.coins ? '' : 'disabled'}>Build</button></div>` : '<p class="dim">The tower is complete.</p>'}</div>`;
}
function pDefend() {
  const T = tower();
  let cur = '';
  if (S.act && S.act.k === 'def' && D) {
    const z = ZONES[D.z], zs = zoneSt(D.z);
    cur = `<div class="defcard"><div class="dtop"><b>${z.name}</b><span>Wave ${D.wave} <small>best ${zs.best}</small></span></div>
      <span class="bar hp"><i id="dhp" style="width:${Math.max(0, D.hp / T.hp * 100)}%"></i></span>
      <small id="dstat" class="dim"></small>
      <div class="btns"><button data-retreat>Retreat</button></div>
      <ul class="log">${D.log.map(l => `<li>${esc(l)}</li>`).join('')}</ul></div>`;
  }
  return `<h2>Defend the coast</h2>${cur}
    <p class="dim">Defending is your action, like a skill, and it keeps going while you are away. Cannons use cannonballs, the lamp burns lamp oil, and fog hides foes from cannons unless your lamp can reveal them. If the tower falls, it falls back five waves.</p>
    <div class="list">${ZONES.map((z, i) => {
      const open = zoneOpen(i), on = S.act && S.act.k === 'def' && S.act.z === i, zs = zoneSt(i);
      const foes = z.foes.map(f => ENEMIES[f]);
      return `<div class="zone${open ? '' : ' lock'}${on ? ' on' : ''}"><div><b>${z.name}</b><small>${open ? `Best wave ${zs.best}` : `Hold wave 10 at ${ZONES[i - 1].name} to open`}</small></div>
        <p class="dim">${z.blurb}</p><small class="dim">${foes.map(f => `${f.name}${f.fog ? ` (fog ${f.fog})` : ''}`).join(' · ')}</small>
        <span class="cost">${z.loot.map(l => ic(l[0])).join('')}</span>
        ${open ? `<button class="buy" data-def="${i}">${on ? 'Defending' : 'Defend here'}</button>` : ''}</div>`;
    }).join('')}</div>`;
}
function pTown() {
  const tot = SKILLS.reduce((s, k) => s + lv(k.id), 0);
  return `<h2>Town</h2><h3>Workshop tools <small>each tier −6% action time</small></h3><div class="list">${SKILLS.map(sk => {
    const t = S.tools[sk.id] || 0, nx = TOOL_TIERS[t];
    return `<div class="row">${skIcon(sk)}<span class="mid"><b>${sk.name}: ${t ? `${TOOL_TIERS[t - 1].metal} ${sk.noun}` : `basic ${sk.noun}`}</b>
      ${nx ? `<small>Next: ${nx.metal} ${sk.noun}, needs ${sk.name} ${nx.lv}</small><span class="cost">${cost(nx.cost, nx.coins)}</span>` : '<small>Best tools in town</small>'}</span>
      ${nx ? `<button class="buy" data-tool="${sk.id}" ${lv(sk.id) >= nx.lv && canPay(nx.cost) && S.coins >= nx.coins ? '' : 'disabled'}>Upgrade</button>` : ''}</div>`;
  }).join('')}</div>
  <h3>Records</h3><div class="stats"><div><small>Total level</small><b>${tot}</b></div><div><small>Actions done</small><b>${fmt(S.st.acts)}</b></div>
    <div><small>Waves held</small><b>${fmt(S.st.waves)}</b></div><div><small>Foes driven off</small><b>${fmt(S.st.kills)}</b></div>
    <div><small>Coins from sales</small><b>${fmt(S.st.sold)}</b></div><div><small>Keeper since</small><b>${new Date(S.start).toLocaleDateString()}</b></div></div>
  <h3>Save</h3><p class="dim">Progress saves on this phone automatically. Copy the save code to keep a backup or move it to another device.</p>
  <div class="btns"><button data-copy>Copy save code</button><button data-reset class="danger">Start over</button></div>
  <textarea id="imp" rows="3" placeholder="Paste a save code here" aria-label="Save code to load"></textarea><div class="btns"><button data-import>Load save code</button></div>`;
}

const main = $('#main');
function render() {
  dirty = false;
  const p = U.page;
  main.innerHTML = p === 'skills' ? pSkills() : p.startsWith('skill:') ? pSkill(p.slice(6)) : p === 'bank' ? pBank() : p === 'tower' ? pTower() : p === 'defend' ? pDefend() : pTown();
  const tab = p.startsWith('skill') ? 'skills' : p;
  for (const b of document.querySelectorAll('#nav button')) b.classList.toggle('on', b.dataset.nav === tab);
  document.body.classList.toggle('big', p === 'defend');
  $('#coins').textContent = fmt(S.coins);
  actbar();
}
function actbar() {
  const el = $('#act');
  if (!S.act) { el.innerHTML = '<span class="dim">Idle. Pick a skill or defend the coast.</span>'; return; }
  if (S.act.k === 'skill') { const ac = ACTS[S.act.key]; el.innerHTML = `${ic(Object.keys(ac.out)[0])}<span class="an"><b>${SKM[ac.skill].name}</b> · ${esc(ac.name)}</span><span class="prog"><i id="ap"></i></span><button data-stop>Stop</button>`; }
  else el.innerHTML = `${ic('storm_shard')}<span class="an"><b>Defending</b> · ${ZONES[S.act.z].name}, wave ${S.act.wave}</span><span class="prog"><i id="ap"></i></span><button data-stop>Stop</button>`;
}
function live() {
  if (S.act && S.act.k === 'skill') {
    const ac = ACTS[S.act.key], w = Math.min(100, S.act.p / actTime(ac) * 100) + '%';
    const a = $('#ap'); if (a) a.style.width = w; const r = $('.rp'); if (r) r.style.width = w;
  } else if (S.act && D) {
    const T = tower(), w = Math.max(0, D.hp / T.hp * 100) + '%';
    const a = $('#ap'); if (a) a.style.width = w; const h = $('#dhp'); if (h) h.style.width = w;
    const s = $('#dstat'); if (s) s.textContent = `${fmt(Math.max(0, D.hp))} / ${fmt(T.hp)} HP · ${D.en.length + D.toSpawn} left · ${fmt(have('cannonball'))} cannonballs${D.noAmmo ? ' (out!)' : ''} · lamp ${!T.lamp ? 'not fitted' : D.lit ? 'lit' : 'out of oil'}`;
  }
}

// ---------- toasts and modal ----------
function toast(t) {
  const d = document.createElement('div'); d.className = 'toast'; d.textContent = t; $('#toasts').append(d);
  setTimeout(() => d.remove(), 2600);
}
function modal(title, body, btns) {
  const m = $('#modal');
  m.innerHTML = `<div class="mcard" role="dialog" aria-modal="true" aria-label="${esc(title)}"><h2>${esc(title)}</h2>${body}<div class="btns">${(btns || [{ t:'Carry on' }]).map((b, i) => `<button data-m="${i}" class="${b.c || ''}">${esc(b.t)}</button>`).join('')}</div></div>`;
  m.hidden = false;
  m.onclick = e => { const b = e.target.closest('[data-m]'); if (!b) return; const f = (btns || [])[+b.dataset.m]; m.hidden = true; if (f && f.f) f.f(); };
}

// ---------- input ----------
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || b.closest('#modal')) return;
  const d = b.dataset;
  if (d.nav) { U.page = d.nav; U.pick = null; main.scrollTop = 0; }
  else if (d.go) { U.page = d.go; main.scrollTop = 0; }
  else if (d.act) startAct(d.act);
  else if ('stop' in d || 'retreat' in d) stop();
  else if (d.sel) U.sel = d.sel === U.sel ? null : d.sel;
  else if (d.sell) { const [id, n] = d.sell.split(':'); const k = Math.min(+n, have(id)); S.bank[id] -= k; const c = k * ITEMS[id].val; S.coins += c; S.st.sold += c; toast(`Sold ${fmt(k)} ${ITEMS[id].name.toLowerCase()} for ${fmt(c)} coins`); save(); }
  else if (d.slot) U.pick = U.pick === d.slot ? null : d.slot;
  else if (d.fit !== undefined) {
    const [t, i, id] = d.fit.split(':'), old = S.slots[t][i];
    if (old) add(old, 1);
    if (id) { S.bank[id]--; S.slots[t][i] = id; } else S.slots[t][i] = null;
    U.pick = null; save();
  }
  else if ('floor' in d) { const f = FLOORS[S.floors]; if (f && canPay(f.cost) && S.coins >= f.coins) { pay(f.cost); S.coins -= f.coins; S.floors++; fitSlots(); toast(`Built the ${f.name.toLowerCase()}`); save(); } }
  else if (d.tool) { const t = S.tools[d.tool] || 0, nx = TOOL_TIERS[t]; if (nx && lv(d.tool) >= nx.lv && canPay(nx.cost) && S.coins >= nx.coins) { pay(nx.cost); S.coins -= nx.coins; S.tools[d.tool] = t + 1; toast(`New ${nx.metal.toLowerCase()} ${SKM[d.tool].noun}`); save(); } }
  else if (d.def !== undefined) { if (!(S.act && S.act.k === 'def' && S.act.z === +d.def)) startDef(+d.def); }
  else if ('copy' in d) {
    save(); const code = btoa(unescape(encodeURIComponent(JSON.stringify(S))));
    const ta = $('#imp'); ta.value = code;
    (navigator.clipboard ? navigator.clipboard.writeText(code) : Promise.reject()).then(() => toast('Save code copied'), () => { ta.select(); toast('Select the code and copy it'); });
  }
  else if ('import' in d) {
    try { const o = JSON.parse(decodeURIComponent(escape(atob($('#imp').value.trim())))); if (o.v !== 1) throw 0; S = Object.assign(fresh(), o); fitSlots(); D = null; lastT = Date.now(); save(); toast('Save loaded'); }
    catch (err) { toast('That save code did not work'); }
  }
  else if ('reset' in d) { modal('Start over?', '<p>This wipes every level, item and floor on this phone. It cannot be undone.</p>', [{ t:'Keep playing' }, { t:'Wipe and restart', c:'danger', f:() => { S = fresh(); D = null; save(); dirty = true; render(); } }]); return; }
  else return;
  render();
});

// ---------- pixel scene ----------
const cv = $('#scene'), g = cv.getContext('2d'), W = cv.width, H = cv.height;
g.imageSmoothingEnabled = false;
const SEA = 76, LX = 46;
const rain = Array.from({ length:70 }, () => [Math.random() * W, Math.random() * H, 1 + Math.random()]);
const clouds = Array.from({ length:7 }, (_, i) => [Math.random() * W, 4 + Math.random() * 26, 18 + Math.random() * 30, 0.6 + Math.random()]);
const smoke = [];
let flash = 0, nextBolt = 6, bolt = null;
const sky = document.createElement('canvas'); sky.width = W; sky.height = SEA;
{
  const s = sky.getContext('2d'), band = ['#141a2c', '#1a2136', '#212a42', '#2a3450', '#34405c'];
  for (let y = 0; y < SEA; y++) for (let x = 0; x < W; x++) {
    const f = y / SEA * (band.length - 1), i = Math.floor(f), r = f - i;
    s.fillStyle = band[Math.min(band.length - 1, i + ((x + y) % 2 === 0 && r > 0.5 ? 1 : 0))]; s.fillRect(x, y, 1, 1);
  }
  // cliff and town (static)
  for (let x = 0; x < 72; x++) {
    const top = 60 + Math.round(Math.sin(x * 0.3) * 1.5) + (x > 56 ? (x - 56) * 1.2 : 0);
    s.fillStyle = '#2b2d38'; s.fillRect(x, top, 1, SEA - top);
    s.fillStyle = '#3a3d4a'; s.fillRect(x, top, 1, 2);
    if (x % 7 === 3) { s.fillStyle = '#23252e'; s.fillRect(x, top + 5, 1, SEA - top - 5); }
  }
}
const houses = [[2, 8, 9], [12, 7, 7], [21, 9, 10], [32, 6, 6]];
const PIX = {
  wisp:    ['..aa..', '.acca.', 'aaccaa', '.aaaa.', '.a..a.'],
  crab:    ['a....a', 'aa..aa', '.aaaa.', 'aacaaa', '.a..a.'],
  wcrab:   ['aa..aa', 'ab..ba', '.aaaa.', 'abcaba', 'aaaaaa', 'a.aa.a'],
  sailor:  ['.aa.', '.ca.', 'aaaa', '.aa.', '.aa.', 'a..a'],
  wraith:  ['.aaa.', 'acaca', 'aaaaa', 'aaaaa', 'a.a.a'],
  mist_eel:['..aa....', '.acaaa.a', 'aa..aaa.'],
  tentacle:['.a.', 'aa.', '.aa', '.ca', 'aa.', 'aab', '.aa', 'aaa', 'aab'],
  ink:     ['.aaa.', 'acaca', 'aaaaa', 'a.a.a'],
  storm_el:['..a..', '.aca.', 'accca', '.aca.', 'a.a.a', '..a..'],
  ghost:   ['....a.....', '....aa....', '...aaaa...', '..aaaaaa..', '....a.....', 'bbbbbbbbbb', '.bcbcbcbb.', '..bbbbbb..'],
};
function sprite(p, x, y, col, alpha) {
  const pal = { a:col, b:shade(col, -0.45), c:'#fff6c0' };
  g.globalAlpha = alpha;
  p.forEach((row, j) => [...row].forEach((ch, i) => { if (pal[ch]) { g.fillStyle = pal[ch]; g.fillRect(x + i, y + j, 1, 1); } }));
  g.globalAlpha = 1;
}
let t0 = performance.now(), T = 0;
function draw(now) {
  const dt = Math.min(0.1, (now - t0) / 1000); t0 = now; T += dt;
  const def = S.act && S.act.k === 'def' && D, Tw = tower();
  const lit = def ? D.lit : !!S.slots.lamp[0];
  g.drawImage(sky, 0, 0);
  // clouds
  for (const c of clouds) {
    c[0] = (c[0] + c[3] * dt * 3) % (W + 40);
    g.fillStyle = '#10141f'; g.fillRect(Math.floor(c[0] - 40), Math.floor(c[1]), Math.floor(c[2]), 5);
    g.fillRect(Math.floor(c[0] - 34), Math.floor(c[1] - 3), Math.floor(c[2] * 0.6), 3);
  }
  // lightning
  if ((nextBolt -= dt) <= 0) { nextBolt = 7 + Math.random() * 14; flash = 0.12; bolt = { x:120 + Math.random() * 110, t:0.2 }; }
  if (bolt && (bolt.t -= dt) > 0) { g.fillStyle = '#e8f0ff'; let x = bolt.x; for (let y = 0; y < SEA - 4; y += 3) { g.fillRect(x, y, 1, 3); x += Math.random() < 0.5 ? -1 : 1; } }
  // houses with lit windows
  for (const [hx, w, h] of houses) {
    const top = 60 - h; g.fillStyle = '#4a4252'; g.fillRect(hx, top, w, h);
    g.fillStyle = '#6a3a3a'; for (let i = 0; i < 3; i++) g.fillRect(hx - 1 + i, top - 1 - i, w + 2 - i * 2, 1);
    g.fillStyle = Math.sin(T * 3 + hx) > -0.8 ? '#ffd86b' : '#b08840'; g.fillRect(hx + 2, top + 3, 2, 2); if (w > 7) g.fillRect(hx + w - 4, top + 3, 2, 2);
  }
  // chimney smoke when crafting
  const craft = S.act && S.act.k === 'skill' && ['smelt', 'tinker', 'glass', 'oil', 'eng'].includes(ACTS[S.act.key].skill);
  if (craft && Math.random() < dt * 6) smoke.push([24 + Math.random() * 2, 48, 0]);
  for (const p of smoke) { p[1] -= dt * 6; p[0] += dt * 3; p[2] += dt; }
  while (smoke.length && smoke[0][2] > 3) smoke.shift();
  for (const p of smoke) { g.fillStyle = `rgba(160,160,175,${0.6 - p[2] / 5})`; g.fillRect(Math.floor(p[0]), Math.floor(p[1]), 2, 2); }
  if (craft) { g.fillStyle = (Math.sin(T * 10) > 0) ? '#ff9a40' : '#ffcc60'; g.fillRect(25, 55, 2, 2); }
  // lighthouse
  const fh = 5, body = 12 + S.floors * fh, base = 64, top = base - body;
  for (let i = 0; i < body; i++) {
    const w = 14 - Math.floor(i / body * 5), x = LX - Math.floor(w / 2), y = base - i;
    const stripe = Math.floor(i / fh) % 2 === 0;
    g.fillStyle = stripe ? '#e6dccb' : '#b84a3a'; g.fillRect(x, y, w, 1);
    g.fillStyle = stripe ? '#b8ae9e' : '#8a3428'; g.fillRect(x + w - 2, y, 2, 1);
  }
  for (let f = 1; f < S.floors; f++) { g.fillStyle = '#ffd86b'; g.fillRect(LX - 1, base - f * fh - 3, 2, 2); }
  // cannons on the tower
  S.slots.cannon.forEach((id, i) => { if (!id) return; const y = base - 6 - i * fh * 2; g.fillStyle = '#2a2a30'; g.fillRect(LX + 5, y, 6, 2); g.fillStyle = '#5a5a66'; g.fillRect(LX + 5, y, 6, 1); });
  // gallery, lamp room, cap
  g.fillStyle = '#20222a'; g.fillRect(LX - 7, top - 1, 14, 2);
  g.fillStyle = lit ? (Math.sin(T * 6) > 0 ? '#fff2b0' : '#ffd86b') : '#5a6070'; g.fillRect(LX - 4, top - 7, 8, 6);
  g.fillStyle = '#20222a'; g.fillRect(LX - 4, top - 7, 1, 6); g.fillRect(LX + 3, top - 7, 1, 6); g.fillRect(LX, top - 7, 1, 6);
  g.fillStyle = '#6a3a3a'; g.fillRect(LX - 5, top - 8, 10, 1); g.fillRect(LX - 3, top - 9, 6, 1); g.fillRect(LX - 1, top - 11, 2, 2);
  // beam
  if (lit) {
    const sweep = def ? 1 : Math.cos(T * 0.9), ly = top - 4;
    if (sweep > 0) {
      g.globalAlpha = 0.16 * sweep + (def ? 0.06 : 0); g.fillStyle = '#ffe9a0';
      g.beginPath(); g.moveTo(LX + 4, ly - 1); g.lineTo(W, ly - 14 * sweep - 4); g.lineTo(W, ly + 14 * sweep + 10); g.lineTo(LX + 4, ly + 1); g.fill();
      g.globalAlpha = 1;
    } else { g.globalAlpha = -0.12 * sweep; g.fillStyle = '#ffe9a0'; g.beginPath(); g.moveTo(LX - 4, ly - 1); g.lineTo(0, ly + 12 * sweep - 4); g.lineTo(0, ly - 12 * sweep + 6); g.lineTo(LX - 4, ly + 1); g.fill(); g.globalAlpha = 1; }
  }
  // sea
  const seaC = ['#1c3a4c', '#17303f', '#122634', '#0e1e2a'];
  for (let y = SEA; y < H; y++) { g.fillStyle = seaC[Math.min(3, Math.floor((y - SEA) / 9))]; g.fillRect(0, y, W, 1); }
  g.fillStyle = '#2b2d38'; g.fillRect(0, SEA, 40, 5); g.fillRect(0, SEA + 5, 24, 4);
  for (let x = 0; x < W; x += 1) {
    const y = SEA + Math.round(Math.sin(x * 0.18 + T * 1.6) * 1.2 + Math.sin(x * 0.05 - T) * 0.8);
    g.fillStyle = '#4f8796'; g.fillRect(x, y - 1, 1, 1);
    if ((x + Math.floor(T * 8)) % 23 === 0) { g.fillStyle = '#9fc8d0'; g.fillRect(x, y + 6 + (x % 3) * 6, 3, 1); }
  }
  // activities
  const sk = S.act && S.act.k === 'skill' ? ACTS[S.act.key].skill : null;
  if (sk === 'fish') { const bx = 150, by = SEA - 3 + Math.round(Math.sin(T * 2)); g.fillStyle = '#6a4a30'; g.fillRect(bx, by, 12, 3); g.fillRect(bx + 1, by + 3, 10, 1); g.fillStyle = '#e6dccb'; g.fillRect(bx + 4, by - 5, 1, 5); g.fillRect(bx + 5, by - 4, 4, 3); g.fillStyle = '#9aa0a8'; g.fillRect(bx + 12, by - 2, 1, 1); g.fillRect(bx + 13, by - 1, 1, 6); }
  if (sk === 'beach') { const px = 60 + Math.round(Math.sin(T * 0.5) * 8); g.fillStyle = '#d8c48a'; g.fillRect(52, SEA - 2, 30, 2); g.fillStyle = '#3a3040'; g.fillRect(px, SEA - 7, 2, 5); g.fillStyle = '#e0b080'; g.fillRect(px, SEA - 9, 2, 2); }
  if (sk === 'mine') { g.fillStyle = '#3a3040'; g.fillRect(12, SEA - 9, 2, 5); g.fillStyle = '#e0b080'; g.fillRect(12, SEA - 11, 2, 2); if (Math.sin(T * 8) > 0.6) { g.fillStyle = '#ffd86b'; g.fillRect(9 + Math.round(Math.random() * 2), SEA - 8 - Math.round(Math.random() * 3), 1, 1); } g.fillStyle = '#9aa0a8'; g.fillRect(10, SEA - 9 + (Math.sin(T * 8) > 0 ? 0 : 1), 3, 1); }
  // foes
  if (def) {
    const sx = x => 58 + x / 100 * (W - 66), sy = y => SEA + 6 + y * (H - SEA - 16);
    const rev = D.lit && Tw.lamp ? Tw.lamp.reveal : 0;
    for (const e of D.en) {
      const p = PIX[e.id], ex = Math.round(sx(e.x)), ey = Math.round(sy(e.y) - p.length + Math.sin(T * 3 + e.y * 9));
      sprite(p, ex, ey, e.hit > 0 ? '#ffffff' : ENEMIES[e.id].col, e.fog > rev ? 0.3 : 1);
      if (e.hp < e.max) { g.fillStyle = '#3a1010'; g.fillRect(ex, ey - 2, 6, 1); g.fillStyle = '#e0604f'; g.fillRect(ex, ey - 2, Math.ceil(6 * e.hp / e.max), 1); }
    }
    for (const f of D.fx) {
      if (f.k === 'shot') { const y0 = base - 5 - f.i * fh * 2; g.strokeStyle = `rgba(255,216,107,${f.t * 5})`; g.lineWidth = 1; g.beginPath(); g.moveTo(LX + 11, y0); g.lineTo(sx(f.x) + 3, sy(f.y) - 3); g.stroke(); }
      else { const r = (0.4 - f.t) * 14; g.fillStyle = f.col; for (let k = 0; k < 6; k++) g.fillRect(Math.round(sx(f.x) + 3 + Math.cos(k) * r), Math.round(sy(f.y) - 3 + Math.sin(k) * r), 1, 1); }
    }
    if (ZONES[D.z].id === 'fog' || ZONES[D.z].id === 'kraken') { g.fillStyle = 'rgba(200,210,220,0.10)'; g.fillRect(70, SEA - 20, W - 70, H - SEA + 20); }
    if (D.pause > 0 && D.hp <= 0) { g.fillStyle = 'rgba(120,20,20,0.25)'; g.fillRect(0, 0, W, H); }
  }
  // rain
  g.fillStyle = 'rgba(150,175,210,0.45)';
  for (const r of rain) { r[1] += dt * 90 * r[2]; r[0] -= dt * 25; if (r[1] > H) { r[1] = -3; r[0] = Math.random() * (W + 30); } g.fillRect(Math.floor(r[0]), Math.floor(r[1]), 1, 3); }
  if (flash > 0) { g.fillStyle = `rgba(230,240,255,${flash * 2})`; g.fillRect(0, 0, W, H); flash -= dt; }
}

// ---------- loop ----------
let lastUi = 0, lastSave = Date.now();
function frame(now) {
  tick();
  if (!document.hidden) draw(now);
  live();
  if (now - lastUi > (U.page === 'defend' ? 600 : 400) && (dirty || U.page === 'defend' && S.act && S.act.k === 'def')) { lastUi = now; if (dirty || D) render(); }
  if (Date.now() - lastSave > 10000) { lastSave = Date.now(); save(); }
  requestAnimationFrame(frame);
}
setInterval(tick, 1000);
document.addEventListener('visibilitychange', () => { if (document.hidden) save(); else { tick(); render(); } });
addEventListener('pagehide', save);

$('#coin-ic').src = iconURL('coin', '#f0c040');
// offline progress since the last visit
{ const away = (Date.now() - (S.last || Date.now())) / 1000; lastT = Date.now(); if (away > 5) catchUp(away); }
render();
requestAnimationFrame(frame);
if (!S.seen) {
  S.seen = true; save();
  modal('Welcome, keeper', `<p>The storm is rising over Brasswick and the old lighthouse needs you.</p>
    <ul class="tips"><li>Train eight linked skills. Gather on the shore, at sea and in the cliffs, then smelt, tinker, blow glass and render oil.</li>
    <li>Engineering turns those parts into lamps, cannons, gearworks and plating for the tower.</li>
    <li>Defend the coast for coins and storm loot that builds new floors.</li>
    <li>One action at a time, and it keeps running for up to 12 hours while you are away.</li></ul>`, [{ t:'Light the lamp', c:'pri' }]);
}
window.__bw = { S:() => S, D:() => D };
// Ask the browser to keep the save even when storage runs low.
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
}
