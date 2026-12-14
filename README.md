# Brasswick Light

An idle game about keeping a clockwork lighthouse burning on a stormy coast. Train eight linked skills, craft lamps, cannons, gearworks and plating for the tower, and defend the coast against the storm for loot that builds new floors. No resets: everything you earn is permanent.

This is a personal project, built on personal accounts. It is an original game: the setting, items, art and code are all made for it.

**Play it:** https://lighthouse-idle.andrewmichael1851.workers.dev

To install on an iPhone: open the link in Safari, tap Share, then Add to Home Screen. It then opens full screen and works offline.

## Docs

| Doc | What's in it |
|---|---|
| [docs/GAME_DESIGN.md](docs/GAME_DESIGN.md) | What the game is, the design decisions behind it, how each system plays, the numbers, and what's next |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | How it's built: files, game state and saves, the loop, offline progress, the defense simulation, the pixel scene, the service worker |
| [docs/DESIGN_SYSTEM.md](docs/DESIGN_SYSTEM.md) | The Brass and soot design system: colour, type, ornament, motion, components, game feel and tone rules, and what the design check enforces |
| [docs/OPERATIONS.md](docs/OPERATIONS.md) | Where everything lives (GitHub, Cloudflare, GitHub Pages), how a release goes out, and how to redo each piece |
| [CONTRIBUTING.md](CONTRIBUTING.md) | How changes are made: branches and pull requests, checks, the release checklist, and rules that keep saves safe |
| [CHANGELOG.md](CHANGELOG.md) | What changed in each release |
| [CLAUDE.md](CLAUDE.md) | Short working notes for Claude and other coding agents |

## What's in the game

| # | Piece | Status |
|---|-------|--------|
| 1 | Eight skills with levels 1 to 99: Beachcombing, Fishing, Mining (gathering) and Smelting, Tinkering, Glassblowing, Oilworks, Engineering (crafting from other skills' output) | ✅ |
| 2 | Mastery per action: faster actions and a chance of double output the more you make one thing | ✅ |
| 3 | Bank: every item, what it's used in, where it comes from, sell for coins | ✅ |
| 4 | Lighthouse tower: 8 floors, each opening a module slot. Modules (lamps, cannons, gearworks, plating) are crafted in Engineering and fitted in the Tower tab | ✅ |
| 5 | Defend the coast: 5 zones of endless waves. Cannons use cannonballs, the lamp burns oil and reveals foes hidden in fog. Waves drop coins and storm loot needed for higher floors | ✅ |
| 6 | Workshop tools: 5 metal tiers per skill, each 6% faster | ✅ |
| 7 | Offline progress: your one action keeps running for up to 12 hours while you're away, with a "While you were away" summary | ✅ |
| 8 | Animated flat pixel scene: the lighthouse, town, sea, storm, and foes during a defense | ✅ |
| 9 | Installable offline PWA, save code to back up or move a game | ✅ |

Ideas for later are in [docs/GAME_DESIGN.md](docs/GAME_DESIGN.md#roadmap).

## Stack

- Plain HTML, CSS and JavaScript in `site/`. No framework, no bundler, no runtime dependencies.
- All game content is data in `site/js/data.js`; the engine and UI are `site/js/game.js`.
- A hand-written service worker (`site/sw.js`) for offline play.
- Saves in the browser's `localStorage`.
- Cloudflare Workers static assets for hosting (Wrangler is the only dev dependency).

## Project layout

```
site/                 everything the browser gets (this folder is deployed as-is)
  index.html          page shell: scene canvas, action bar, main panel, bottom nav
  css/style.css       all styles; colours are CSS variables at the top
  js/data.js          game content: items, modules, skills and actions, tools, floors, enemies, zones
  js/game.js          engine, UI, input, pixel scene and main loop
  sw.js               service worker (offline cache)
  manifest.webmanifest, icons/
  _headers            browser security headers (read by Cloudflare, not served)
scripts/
  check-content.mjs   checks data.js for broken references (run by build and CI)
docs/                 design, architecture and operations guides
index.html            redirect to site/ for the GitHub Pages address
wrangler.jsonc        Cloudflare deploy config
```

## Run it

```sh
npm install
npm run dev      # wrangler dev, serves site/ at http://localhost:8787
npm run build    # syntax check + content check (what Cloudflare runs before each deploy)
```

Any static file server works too (for example `npx serve site`). The service worker only registers over HTTPS, so offline mode is tested on the live or preview URL.

## Adding content

Content is data. A new item, action, module, floor, enemy or zone is one more entry in `site/js/data.js`, and a new skill is one more entry in `SKILLS`; the engine reads everything from those tables. `npm run build` then checks that every recipe, drop and cost names a real item and that every module can be crafted. Details and examples are in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md#adding-content).

Two rules keep players' saves safe: never rename or remove an id that a save could hold (items, skills, actions, modules, zones), and keep the save key `brasswick-save-v1`. See [CONTRIBUTING.md](CONTRIBUTING.md#keeping-saves-safe).

## Deploy

Same setup as the portfolio site and AEC Showbook: Cloudflare Workers static assets, connected to this repo through Cloudflare's Git integration (Workers Builds). Build command `npm run build`, deploy command `npx wrangler deploy`; config is in `wrangler.jsonc`. Pushes to `main` go live; other branches and pull requests get preview URLs.

GitHub Pages also serves the game at https://andrewmichael1851.github.io/lighthouse-idle/ as a fallback. The root `index.html` only redirects there to `site/`. More in [docs/OPERATIONS.md](docs/OPERATIONS.md).

## Data and privacy

- The game has no server, accounts, analytics or ads. Everything is saved in the browser on your device (`localStorage`, key `brasswick-save-v1`), and the game asks the browser for persistent storage so iOS doesn't clear it.
- Saves belong to the web address they were made on, so the Cloudflare and GitHub Pages copies have separate saves. Town > Copy save code moves a game between them, or to another device.
- The only outside requests are for the Pixelify Sans font from Google Fonts, which the service worker then keeps for offline play.
