# Brasswick Light operations guide

Where everything lives and how to redo it. Keep this file up to date whenever a service or setting changes. **Never write a secret's value here.** (The game has no secrets today.)

Owner: Andrew, on personal accounts only. Last checked: 2026-12-14.

## At a glance

| What | Where | Notes |
|---|---|---|
| Code | GitHub `AndrewMichael1851/lighthouse-idle` (public) | `main` is production |
| Hosting | Cloudflare Workers static assets, Worker `lighthouse-idle` | Free plan, no Worker code runs |
| Live URL | https://lighthouse-idle.andrewmichael1851.workers.dev | Connected 2026-12-14 |
| Fallback | GitHub Pages, https://andrewmichael1851.github.io/lighthouse-idle/ | Serves the repo root, which redirects to `site/` |
| Checks | GitHub Actions workflow `Check` (`.github/workflows/check.yml`) | Runs on every pull request and push to `main` |
| Player data | Each player's browser (`localStorage`, key `brasswick-save-v2`) | Nothing is stored on a server |
| Secrets | None | |

## Cloudflare Workers (build and deploy)

- The Worker `lighthouse-idle` is connected to the GitHub repo with **Workers Builds** (Cloudflare dashboard > Workers & Pages > `lighthouse-idle` > Settings > Build).
  - Build command `npm run build`, deploy command `npx wrangler deploy`. Config is in `wrangler.jsonc`.
  - A push to `main` deploys to production. Other branches and pull requests get preview URLs (`preview_urls: true`), posted on the PR by the Cloudflare bot. Saves on a preview URL are separate from the live game.
- `wrangler.jsonc` serves `./site` as static assets; there is no `main` script, so every request is a plain file. `site/_headers` adds the security headers and is not served itself.
- **Manual deploy** (from a personal computer): `npm ci && npm run build && npx wrangler login && npx wrangler deploy`.
- **To redo from scratch:** Workers & Pages > Create > Import a repository > pick this repo, name it `lighthouse-idle`, and set the build and deploy commands above.
- **Custom domain (not set up):** to add one later, buy or move the domain into the same Cloudflare account and add a `routes` block with `custom_domain: true` to `wrangler.jsonc`, as the portfolio site and AEC Showbook do. Players' saves stay with the old address, so they'd move them with Lamp > Copy save code.

## GitHub Pages (fallback)

- Enabled by Andrew on 2026-12-13, publishing `main` from the repo root. The root `index.html` redirects to `site/`.
- It updates on every push to `main` with no build step. It ignores `site/_headers`, so it has no CSP.
- Saves there are separate from the Cloudflare address.
- **To turn off:** repo Settings > Pages > Source: None. Keep the root `index.html` while anyone might still have the old address bookmarked.

## Releasing a change

1. Work on a branch and open a pull request (see [CONTRIBUTING.md](../CONTRIBUTING.md)).
2. If any file in `site/` changed, bump `CACHE` in `site/sw.js`.
3. Add a line to [CHANGELOG.md](../CHANGELOG.md).
4. The `Check` workflow and the Cloudflare preview build run on the PR. Try the preview URL on a phone.
5. Merge (squash). Cloudflare deploys `main` within a minute or two.
6. Installed copies pick up the update the next time they open online (network first). If one seems stuck, close the app fully and reopen it.

## If something breaks

- **A merge to `main` doesn't deploy at all** (no new row in the Worker's Deployments tab, and no Cloudflare bot comment on pull requests): Workers Builds isn't hearing about pushes. Fixed 2026-12-14 after PRs 1 to 3 never deployed. Check Worker > Settings > Build > Git repository is connected to `AndrewMichael1851/lighthouse-idle` with production branch `main`, and that GitHub > Settings > Applications > Cloudflare Workers and Pages has access to this repo. Then push or merge any change to `main` to start a build.
- **Build fails on Cloudflare:** open the build log in the Worker's Deployments tab. `npm run build` prints the exact file and table entry for content mistakes. Run it locally to reproduce.
- **Game blank or broken after a deploy:** check the browser console. A blocked request (CSP) means something new loads from another site; add that host to `site/_headers`. To roll back, revert the commit on `main`, or in Cloudflare pick the previous deployment and choose Rollback.
- **A player's save looks wrong:** they can paste a save code from before (Lamp > Load save code). Saves are never touched by deploys, only by game code, so check the last change to the load and `fresh()` logic in `site/js/game.js`.

## Free-plan limits (checked 2026-12-14)

Static asset requests on Workers are free and unlimited. Workers Builds on the free plan allows a limited number of build minutes a month, far above what this repo uses (a build takes seconds). GitHub Actions minutes for a public repo are free.

## Accounts used

- GitHub: Andrew's personal account `AndrewMichael1851`.
- Cloudflare: Andrew's personal account, same one as the portfolio site and AEC Showbook.
