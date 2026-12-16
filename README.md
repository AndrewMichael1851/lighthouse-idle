# Brasswick Light

A gothic idle expedition game. The fog came in off the sea and never left, and Brasswick Light is the last lamp burning on the coast. Run the town, send parties of keepers into the fog, chart the drowned coast tile by tile, light beacons that push the fog back for good, and hold the sea wall on storm nights. Gentle rules: nobody dies, and everything you earn is permanent.

This is a personal project, built on personal accounts. It is an original game: the setting, items, art and code are all made for it.

**Play it:** https://lighthouse-idle.andrewmichael1851.workers.dev

To install on an iPhone: open the link in Safari, tap Share, then Add to Home Screen. It then opens full screen and works offline.

## Docs

| Doc | What's in it |
|---|---|
| [docs/GAME_DESIGN.md](docs/GAME_DESIGN.md) | What the game is, the design decisions behind it, how each system plays, the numbers, and what's next |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | How it's built: files, game state and saves, the loop, expeditions, storms, offline progress, rendering, the service worker, test hooks |
| [docs/DESIGN_SYSTEM.md](docs/DESIGN_SYSTEM.md) | The Brass and soot design system: colour, type, ornament, motion, components, game feel and tone rules, and what the design check enforces |
| [docs/OPERATIONS.md](docs/OPERATIONS.md) | Where everything lives (GitHub, Cloudflare, GitHub Pages), how a release goes out, and how to redo each piece |
| [CONTRIBUTING.md](CONTRIBUTING.md) | How changes are made: branches and pull requests, checks, the release checklist, and rules that keep saves safe |
| [CHANGELOG.md](CHANGELOG.md) | What changed in each release |
| [CLAUDE.md](CLAUDE.md) | Short working notes for Claude and other coding agents |

## What's in the game

| # | Piece | Status |
|---|-------|--------|
| 1 | The chart: 39 fogged tiles from danger 1 to 13 around the lighthouse, 8 tile types, revealed by the lamp's reach and by beacons | ✅ |
| 2 | Expeditions: parties of up to 4, supplies (oil, rations, bandages, tonics), room-by-room runs with a live log, odds shown before you send | ✅ |
| 3 | Heroes: 6 classes, levels to 40, shared weapon and armour tiers, 15 quirks, strain and rest beds, recruits at the tavern | ✅ |
| 4 | Town: 13 buildings, villagers as workers, production chains (fish to oil and rations, ore to brass, stone to glass, herbs to tonics), selling to the trader | ✅ |
| 5 | Beacons: 3 guardian tiles that push the fog back for good and let more parties out at once | ✅ |
| 6 | Storm nights every 36 hours once they start: waves at the sea wall, defended by cannons, the lamp and the heroes at home | ✅ |
| 7 | Keeper's log: 23 goals that teach the game and pay out | ✅ |
| 8 | Offline progress up to 24 hours with a welcome back sheet | ✅ |
| 10 | Tile mastery (five stars per tile, nine chart-wide milestones) and a bounty board of timed goals | ✅ |
| 11 | The Deep fog: endless depths past the Heart of the Fog, a depth record and the deep kit | ✅ |
| 9 | Animated flat scene (beam, fog, rain, lightning, beacons, storm foes) in the Brass and soot look; installable offline PWA; save codes | ✅ |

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
  index.html          page shell: top bar, scene, main panel, bottom nav, sheet
  styleguide.html     live style guide for the design system
  css/tokens.css      design tokens (colour, type, space, size, motion)
  css/components.css  shared bw- components and motion
  css/game.css        screen layout
  js/data.js          game content: resources, buildings, classes, quirks, tiles, lamp, gear, storms, goals
  js/game.js          engine, simulations, UI, input, scene and main loop
  sw.js               service worker (offline cache)
  manifest.webmanifest, icons/
  _headers            browser security headers (read by Cloudflare, not served)
scripts/
  check-content.mjs   checks data.js for broken references (run by build and CI)
  check-design.mjs    checks styles stay on the design system (run by build and CI)
  playtest.cjs        balance bot that plays game days in minutes (Playwright, by hand)
docs/                 design, architecture and operations guides
index.html            redirect to site/ for the GitHub Pages address
wrangler.jsonc        Cloudflare deploy config
```

## Run it

```sh
npm install
npm run dev      # wrangler dev, serves site/ at http://localhost:8787
npm run build    # syntax, content and design checks (what Cloudflare runs before each deploy)
```

Any static file server works too (for example `npx serve site`). The service worker only registers over HTTPS, so offline mode is tested on the live or preview URL.

## Adding content

Content is data. A new tile, building, hero class, quirk, lamp level, gear tier or goal is one more entry in `site/js/data.js`; the engine reads everything from those tables. `npm run build` then checks that every cost and recipe names a real resource, every tile can be reached, and every goal has a check. Details are in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md#adding-content).

Saves are safe as long as ids a save can hold are never renamed or removed and the save key stays `brasswick-save-v2`. See [CONTRIBUTING.md](CONTRIBUTING.md#keeping-saves-safe).

## Deploy

Same setup as the portfolio site and AEC Showbook: Cloudflare Workers static assets, connected to this repo through Cloudflare's Git integration (Workers Builds). Build command `npm run build`, deploy command `npx wrangler deploy`; config is in `wrangler.jsonc`. Pushes to `main` go live; other branches and pull requests get preview URLs.

GitHub Pages also serves the game at https://andrewmichael1851.github.io/lighthouse-idle/ as a fallback. The root `index.html` only redirects there to `site/`. More in [docs/OPERATIONS.md](docs/OPERATIONS.md).

## Data and privacy

- The game has no server, accounts, analytics or ads. Everything is saved in the browser on your device (`localStorage`, key `brasswick-save-v2`; the first version's `brasswick-save-v1` is left untouched), and the game asks the browser for persistent storage so iOS doesn't clear it.
- Saves belong to the web address they were made on, so the Cloudflare and GitHub Pages copies have separate saves. Lamp > Copy save code moves a game between them, or to another device.
- The only outside requests are for the Cinzel and Alegreya Sans fonts from Google Fonts, which the service worker then keeps for offline play.
