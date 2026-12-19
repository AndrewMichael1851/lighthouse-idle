const { chromium } = require('playwright');
// Balance playtest: a bot plays Brasswick Light for N game days, checking in every M minutes, and prints
// when each milestone was reached and where it ended up. Needs Playwright with Chromium and the game served
// locally, e.g. `python3 -m http.server 8799 -d site` then `node scripts/playtest.cjs 14 120`.
// It uses the __bw test hooks (skip moves the game clock). Add a fourth argument to save screenshots to /tmp.
const DAYS = +process.argv[2] || 7, CHECK = (+process.argv[3] || 30) * 60e3, URL = process.env.URL || 'http://localhost:8799/';
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 390, height: 844 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
  await p.goto(URL); await p.evaluate(() => localStorage.clear()); await p.reload(); await p.waitForTimeout(500);
  const out = await p.evaluate(async ({ DAYS, CHECK }) => {
    const B = window.__bw, $$ = s => [...document.querySelectorAll(s)], click = el => el && el.click();
    const nav = k => click(document.querySelector(`#nav [data-nav="${k}"]`));
    let elapsed = 0; const marks = {};
    const note = k => { if (!(k in marks)) marks[k] = (elapsed / 3600e3).toFixed(1) + 'h'; };
    for (elapsed = 0; elapsed < DAYS * 86400e3; elapsed += CHECK) {
      for (let i = 0; i < 6; i++) { const c = document.querySelector('#sheet [data-collectall], #sheet [data-close]'); if (!document.querySelector('#sheet').hidden && c) click(c); }
      nav('map');
      click(document.querySelector('[data-claim]'));
      for (const bt of $$('[data-bounty]')) click(bt);
      for (let g = 0; g < 5; g++) { const k = document.querySelector('[data-kit]'); if (!k || k.disabled) break; click(k); }
      for (const c of $$('[data-collect]')) { click(c); click(document.querySelector('#sheet [data-close]')); }
      const S = B.S();
      // town: workers round robin
      nav('town');
      const prio = ['harbour', 'press', 'shore', 'kitchen', 'quarry', 'foundry', 'glassworks', 'infirmary', 'apothecary', 'harbour', 'shore', 'quarry', 'press', 'kitchen', 'foundry', 'glassworks'];
      { const S0 = B.S(); for (const id of Object.keys(S0.b)) S0.b[id].w = 0;
        const order = ['harbour', 'shore', 'quarry', 'foundry', 'press', 'kitchen', 'glassworks', 'infirmary', 'apothecary'];
        let free = S0.pop, g = 0; while (free > 0 && g++ < 200) { let any = false; for (const id of order) { const bd = eval('BUILDINGS').find(x => x.id === id); if (free > 0 && S0.b[id].lv && S0.b[id].w < bd.slots * S0.b[id].lv) { S0.b[id].w++; free--; any = true; } } if (!any) break; }
        B.render(); }
      // sell surplus raw goods, keeping a working stock
      for (const [k, keep] of [['fish', 3000], ['wood', 3000], ['salvage', 500], ['herb', 400], ['stone', 3000]]) { const n = Math.floor((B.S().res[k] || 0) - keep); if (n > 50) { B.S().res[k] -= n; B.S().res.coins += n * ({ fish:2, wood:2, salvage:8, herb:6, stone:3 })[k]; } }
      // the lamp first: reach opens the chart
      nav('lamp'); { const lb0 = document.querySelector('[data-lamp]'); if (lb0 && !lb0.disabled) click(lb0); } nav('town');
      for (let g = 0; g < 10; g++) { const bt = $$('[data-build]').find(x => !x.disabled); if (!bt) break; click(bt); }
      for (const bt of $$('[data-gear]')) if (!bt.disabled) click(bt);
      for (const bt of $$('[data-proj]')) if (!bt.disabled) click(bt);
      // the Keeper's chart: a second boat first, then the cheapest open mark
      { const N = B.chartNodes, open = B.chartOpen, mk = B.marks; for (let g = 0; g < 30; g++) { const n = N.filter(x => open(x) && x.cost <= mk()).sort((a, b) => (b.id === 'boat2') - (a.id === 'boat2') || a.cost - b.cost)[0]; if (!n) break; B.S().chart[n.id] = true; } }
      // heroes: take the first perk on offer and wear any trinket in the chest
      { const S3 = B.S(); for (const h of S3.heroes) { if (h.out) continue; for (let g = 0; g < 20; g++) { const n = B.treeNodes(h.cls).find(x => B.treeOpen(h, x) && x.cost <= B.treePoints(h)); if (!n) break; h.tree = [...(h.tree || []), n.id]; } for (let g = 0; g < 6 && B.skillDue(h); g++) { const k = B.classSkills(h.cls).find(k => !B.heroSkills(h).includes(k)); if (!k) break; h.skills.push(k); } for (let i = 0; i < 2; i++) if (!h.trinkets[i]) { const t = Object.keys(S3.chest)[0]; if (t) { h.trinkets[i] = t; S3.chest[t]--; if (!S3.chest[t]) delete S3.chest[t]; } } } }
      nav('lamp');
      const lb = document.querySelector('[data-lamp]'); if (lb && !lb.disabled) click(lb);
      for (const bt of $$('[data-def]')) if (!bt.disabled) click(bt);
      nav('party');
      const hb = $$('[data-hire]').find(x => !x.disabled); if (hb && S.res.coins > 600) click(hb);
      // expeditions
      nav('map');
      const TL = eval('TILES');
      for (let g = 0; g < 3; g++) {
        const S2 = B.S(); const active = S2.runs.filter(r => !r.done).length, max = B.maxParties();
        if (active >= max) break;
        const ready = S2.heroes.filter(h => !h.out && h.strain < 45).sort((a, b) => a.strain - b.strain).slice(0, 4).sort((a, b) => (eval('CLASSES')[a.cls].reach === 'melee' ? 0 : 1) - (eval('CLASSES')[b.cls].reach === 'melee' ? 0 : 1)).map(h => h.id);
        if (ready.length < 3) break;
        let best = null;
        // past the Heart: the next depth of the Deep fog, and the deepest reached for farming
        const cands = [...TL]; if (B.deepOpen()) { const db = S2.deep.best; for (const n of new Set([db + 1, Math.max(1, db)])) cands.push(B.tile(B.deep(n))); }
        for (const t of cands) {
          if (!(t.deep || B.openTile(t.id)) || S2.runs.some(r => !r.done && r.tile === t.id)) continue;
          const sup = { oil:Math.min(S2.res.oil || 0, Math.ceil(t.rooms * (1 + 0.12 * (t.d - 1)))), ration:Math.min(S2.res.ration || 0, t.rooms > 4 ? ready.length : 0), bandage:Math.min(S2.res.bandage || 0, 2), tonic:Math.min(S2.res.tonic || 0, t.d >= 5 ? 2 : 0) };
          const o = B.odds(t.id, ready, sup), cl = t.deep ? t.deep <= S2.deep.best : S2.cleared[t.id];
          // a cleared tile that moves a bounty along beats plain farming
          const wanted = B.board().list.some(x => x.got < x.n && ((x.kind === 'tile' && x.tile === t.id) || (x.kind === 'type' && x.type === t.type) || (['deep', 'calm'].includes(x.kind) && t.d >= x.d)));
          const score = !cl && o.win >= 0.55 ? 100 + t.d : cl && o.win >= 0.8 ? t.d + (wanted ? 50 : 0) : -1;
          if (score > 0 && (!best || score > best.score)) best = { id:t.id, sup, score, o };
        }
        if (!best) break;
        B.send(best.id, ready, best.sup);
      }
      const S3 = B.S();
      note('goal ' + S3.goal);
      note('cleared ' + Object.keys(S3.cleared).length);
      note('lamp ' + S3.lamp);
      for (const k of Object.keys(S3.beacons)) note('beacon ' + k);
      note('storms ' + S3.storm.count + '/' + S3.storm.held);
      note('stars ' + Math.floor(B.starsAll() / 10) * 10);
      note('bounties ' + Math.floor(S3.board.done / 5) * 5);
      note('depth ' + S3.deep.best); note('kit ' + S3.deep.kit);
      B.skip(CHECK);
      await new Promise(r => setTimeout(r, 0));
    }
    const S = B.S();
    return { marks, end:{ cleared:Object.keys(S.cleared).length, lamp:S.lamp, goal:S.goal, heroes:S.heroes.map(h => `${h.cls}${h.lv}:${Math.round(h.strain)}:${h.quirks.length}`).join(' '), res:Object.fromEntries(Object.entries(S.res).map(([k, v]) => [k, Math.round(v)])), b:Object.fromEntries(Object.entries(S.b).map(([k, v]) => [k, v.lv + '/' + v.w])), gear:S.gear, def:S.def, proj:S.proj, chart:Object.keys(S.chart || {}).length, stars:B.starsAll(), bounties:S.board.done, deep:S.deep, quay:Math.round(S.st.quay || 0), pop:S.pop, storms:S.storm } };
  }, { DAYS, CHECK });
  console.log(JSON.stringify(out, null, 1));
  if (process.argv[4]) { for (const t of ['map', 'party', 'town', 'lamp']) { await p.evaluate(k => { const c = document.querySelector('#sheet [data-close]'); if (c && !document.querySelector('#sheet').hidden) c.click(); document.querySelector(`#nav [data-nav="${k}"]`).click(); document.querySelector('#main').scrollTop = 0; }, t); await p.waitForTimeout(300); await p.screenshot({ path: `/tmp/m-${t}.png` }); }
    await p.evaluate(() => { document.querySelector('#nav [data-nav="map"]').click(); }); await p.evaluate(() => document.querySelector('#main').scrollTop = 99999); await p.waitForTimeout(200); await p.screenshot({ path: '/tmp/m-map2.png' });
    await p.evaluate(() => { const t = document.querySelector('.tile.open'); if (t) t.click(); }); await p.waitForTimeout(200); await p.evaluate(() => { const b = document.querySelector('[data-plan]'); if (b) b.click(); }); await p.waitForTimeout(300); await p.screenshot({ path: '/tmp/m-plan.png' });
    await p.evaluate(() => window.__bw.skip(12 * 3600e3)); await p.waitForTimeout(1200); await p.screenshot({ path: '/tmp/m-welcome.png' });
    await p.evaluate(() => { const c = document.querySelector('#sheet [data-collectall]'); if (c) c.click(); }); await p.waitForTimeout(300); await p.screenshot({ path: '/tmp/m-report.png' }); } console.log('errors', errs.slice(0, 5));
  await b.close();
})();
