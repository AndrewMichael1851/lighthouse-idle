# Brasswick Light

An original idle game about keeping a clockwork lighthouse burning on a stormy coast. Train eight linked skills (Beachcombing, Fishing, Mining, Smelting, Tinkering, Glassblowing, Oilworks, Engineering), craft lamps, cannons, gearworks and plating for the tower, and defend the coast against the storm for loot that builds new floors. No resets: everything you earn is permanent.

Play: https://andrewmichael1851.github.io/lighthouse-idle/

It is a plain static site (no build step) and an installable PWA that works offline. Progress is saved in the browser, and your action keeps running for up to 12 hours while you are away.

## Adding content

All game content lives in `js/data.js`: items, skills and their actions, tower modules, floors, enemies and coastal zones. A new skill is one more entry in `SKILLS`; the engine in `js/game.js` reads everything from those tables. After changing files, bump `CACHE` in `sw.js` so installed copies pick up the update promptly.
