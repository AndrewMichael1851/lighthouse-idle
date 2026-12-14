# Changelog

What changed in each release, newest first. Add a line under **Unreleased** in the same pull request as the change, then give it a date when it merges. Bump `CACHE` in `site/sw.js` whenever `site/` changes.

## Unreleased

- Design system "Brass and soot" for the new look: rules in `docs/DESIGN_SYSTEM.md`, tokens in `site/css/tokens.css`, shared components in `site/css/components.css`, and a live style guide at `/styleguide.html`. Service worker cache `brasswick-v3`.
- `scripts/check-design.mjs` (in `npm run build` and CI) fails on raw colours, fonts or durations, unknown tokens, unprefixed components, missing reduced motion, and text under 4.5:1 contrast.
- Docs: a full README, game design, architecture and operations guides, contributing rules and agent notes.
- `npm run build` and a new GitHub Actions check now validate the game content (`scripts/check-content.mjs`).
- Browser security headers and a Content-Security-Policy on Cloudflare (`site/_headers`).

## 2026-12-14

- Deployed on Cloudflare Workers static assets, like the portfolio site and AEC Showbook (`wrangler.jsonc`). Live at https://lighthouse-idle.andrewmichael1851.workers.dev. Service worker cache `brasswick-v2`.
- Added a page description for search and link previews.

## 2026-12-13

- First release of Brasswick Light: eight linked skills with mastery and tool upgrades, a bank, the lighthouse tower with eight floors and four module types, five coastal defense zones, offline progress for up to 12 hours, an animated pixel scene, save codes, and an installable offline PWA.
