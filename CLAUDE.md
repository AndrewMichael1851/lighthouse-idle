# Notes for Claude and other agents

Brasswick Light is an original idle game (skills + lighthouse tower defense), a static offline PWA in `site/`. Read [README.md](README.md) first, then [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) before changing code and [docs/GAME_DESIGN.md](docs/GAME_DESIGN.md) before changing gameplay.

## Rules

- **Saves must keep loading.** Keep the localStorage key `brasswick-save-v1`. Never rename or remove item, skill, action, module or zone ids. Append zones, floors and tool tiers at the end. New state fields get a default in `fresh()`. Details: [CONTRIBUTING.md](CONTRIBUTING.md#keeping-saves-safe).
- **Content is data.** Add or change content in `site/js/data.js`, not in `game.js`.
- **Bump `CACHE` in `site/sw.js`** whenever a file in `site/` changes, and add new files to `FILES`.
- **Run `npm run build`** (syntax + content check) before every commit. CI runs the same.
- **Stay inside the design pillars**: no prestige resets, defense power comes only from the tower's crafted modules, flat 2D pixel style, phone first. Ask before changing a pillar.
- **Keep it original**: no names, characters, art or content from existing games.
- **New outside hosts** (fonts, scripts, APIs) must be added to the CSP in `site/_headers`, or the live site blocks them.
- Work on a branch and open a pull request; `main` deploys to the live game on Cloudflare. Pull before committing, other sessions may have pushed.
- Update [CHANGELOG.md](CHANGELOG.md) and the docs in the same pull request as the change.

## Testing a change

- `npm install && npm run dev` serves `site/` at http://localhost:8787 with the real headers. Playwright with Chromium works for a smoke test: load the page, dismiss the welcome modal, click through the five tabs, start an action, and check there are no console errors.
- `window.__bw.S()` is the live save state and `window.__bw.D()` the defense run.
- To test offline progress, set `__bw.S().last` back in time, save, and reload.
- The service worker only registers over HTTPS, so offline mode is tested on a preview or live URL.
