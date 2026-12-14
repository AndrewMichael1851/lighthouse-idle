# Brasswick Light

An original idle game about keeping a clockwork lighthouse burning on a stormy coast. Train eight linked skills (Beachcombing, Fishing, Mining, Smelting, Tinkering, Glassblowing, Oilworks, Engineering), craft lamps, cannons, gearworks and plating for the tower, and defend the coast against the storm for loot that builds new floors. No resets: everything you earn is permanent.

It is a plain static site in `site/` (no framework, no build step beyond a syntax check) and an installable PWA that works offline. Progress is saved in the browser, and your action keeps running for up to 12 hours while you are away.

## Adding content

All game content lives in `site/js/data.js`: items, skills and their actions, tower modules, floors, enemies and coastal zones. A new skill is one more entry in `SKILLS`; the engine in `site/js/game.js` reads everything from those tables. After changing files, bump `CACHE` in `site/sw.js` so installed copies pick up the update promptly.

## Run it

```sh
npm install
npm run dev      # wrangler dev, serves site/ locally
```

## Deploy

Same setup as the portfolio site and AEC Showbook: Cloudflare Workers static assets, connected to this repo through Cloudflare's Git integration (Workers Builds). Build command `npm run build`, deploy command `npx wrangler deploy`; config is in `wrangler.jsonc`. Pushes to `main` go live; other branches get preview URLs.

The root `index.html` only redirects to `site/`, for the old GitHub Pages address. Saves are kept per web address, so a game played on GitHub Pages does not carry over to Cloudflare (use Town > Copy save code to move it).
