# Notes for Claude and other agents

Brasswick Light is an original gothic idle expedition game (town, hero parties, a fogged coast chart, storm nights), a static offline PWA in `site/`. Read [README.md](README.md) first, then [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) before changing code and [docs/GAME_DESIGN.md](docs/GAME_DESIGN.md) before changing gameplay. Read [docs/DESIGN_SYSTEM.md](docs/DESIGN_SYSTEM.md) before touching anything the player sees or reads.

The game pivoted (Dec 2026) from a skills game to **Fog Charts + storm nights**. The UI uses the Brass and soot design system.

## Rules

- **Saves must keep loading.** Keep the localStorage key `brasswick-save-v2`. Never rename or remove resource, building, class, quirk, trinket, tile, defense or goal ids. Append lamp levels, gear tiers and goals at the end. New state fields get a default in `fresh()`. Details: [CONTRIBUTING.md](CONTRIBUTING.md#keeping-saves-safe).
- **Content is data.** Add or change content in `site/js/data.js`, not in `game.js`.
- **Bump `CACHE` in `site/sw.js`** whenever a file in `site/` changes, and add new files to `FILES`.
- **Follow the design system.** New UI uses only tokens from `site/css/tokens.css` and `bw-` components from `site/css/components.css`; new components go into `components.css` and `site/styleguide.html`, and rule changes into `docs/DESIGN_SYSTEM.md`, in the same pull request. Words follow its tone rules.
- **Run `npm run build`** (syntax, content and design checks) before every commit. CI runs the same.
- **Stay inside the design pillars** in docs/GAME_DESIGN.md: no resets, gentle rules (nobody dies, nothing lost for good), choices with trade-offs, visible progress, phone and idle first. Ask before changing a pillar.
- **Balance with the bot.** After changing numbers, serve `site/` and run `node scripts/playtest.cjs 14 120`; update the Pacing table.
- **Keep it original**: no names, characters, art or content from existing games.
- **New outside hosts** (fonts, scripts, APIs) must be added to the CSP in `site/_headers`, or the live site blocks them.
- Work on a branch and open a pull request; `main` deploys to the live game on Cloudflare. Pull before committing, other sessions may have pushed.
- Update [CHANGELOG.md](CHANGELOG.md) and the docs in the same pull request as the change.

## Testing a change

- `npm install && npm run dev` serves `site/` at http://localhost:8787 with the real headers. Playwright with Chromium works for a smoke test: load the page, close the intro sheet, click through the four tabs, open a tile, plan and send a party, and check there are no console errors.
- `window.__bw.S()` is the live save state; `__bw.skip(ms)` moves the game clock forward (offline catch-up, runs, storms); `__bw.odds(tileId, heroIds)` gives planner odds. Full list in docs/ARCHITECTURE.md.
- The service worker only registers over HTTPS, so offline mode is tested on a preview or live URL.
