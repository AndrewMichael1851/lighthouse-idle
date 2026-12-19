# Brasswick design system: Brass and soot

The rules for how Brasswick looks, moves, reads and plays. Every new screen, component and piece of content follows them. If a rule gets in the way, change the rule here in the same pull request, so that the doc and the game never drift apart.

| What | Where |
| --- | --- |
| Values (colour, type, space, size, motion) | [`site/css/tokens.css`](../site/css/tokens.css) |
| Shared components (`bw-` classes) | [`site/css/components.css`](../site/css/components.css) |
| Live examples on a phone | [`site/styleguide.html`](../site/styleguide.html), served at `/styleguide.html` |
| Enforcement | [`scripts/check-design.mjs`](../scripts/check-design.mjs), run by `npm run build` and CI |

## Principles

1. **A dark sea, one light.** Screens are near-black. Light is scarce and means something: brass marks what matters, the lamp colour marks real light sources. If everything glows, nothing does.
2. **Everything breathes.** Something small is always moving: a lamp flicker, fog drift, a walking party. Motion is slow and ambient, never bouncy, and it all stops when the phone asks for reduced motion.
3. **Gentle gothic.** The tone carries the dread: fog, strain, drowned chapels. The rules stay kind. Nobody dies, nothing is lost for good, and every run brings something home.
4. **Progress you can see.** Every session should end with something visibly bigger: a lit beacon, a new building, a level, a cleared tile. Hidden multipliers are fine only when there is also a visible change.
5. **One thumb, one glance.** Phone first. Everything important fits in the thumb zone, reads at arm's length and works with a tap. No hover, no long-press-only actions, no tiny targets.

## Colour

Use tokens only, never raw values (the design check fails the build otherwise).

| Token | Use for | Never for |
| --- | --- | --- |
| `--c-void` | Nav bar, strips, the darkest wells | Text |
| `--c-bg` | Screen background | Panels |
| `--c-panel` | Panels, cards, rows | Screen background |
| `--c-panel-edge` | Inner frame of a panel, bar borders | Text |
| `--c-line` | Outer borders, rules, dim ornaments, rivets | Text |
| `--c-text` | Body text, names | |
| `--c-text-dim` | Labels, secondary text, inactive tabs | Anything the player must act on |
| `--c-brass` | Headings, active tab, primary button, key numbers, good log lines | Large fills (a brass panel is too loud) |
| `--c-lamp` | Things that give off light: lamps, lanterns, windows, fire | UI chrome, text |
| `--c-oxblood` | Portrait grounds, danger button ground | Text |
| `--c-ok` / `--c-warn` / `--c-danger` | States: steady or gained / uneasy or low / shaken, lost or storm | Decoration |
| `--c-sky` … `--c-flash` | The illustrated scene only | UI |
| `--c-sea-glass` | The run scene only: diving ports, goggle lenses, foes' eyes | UI, text |

- **Contrast:** body and label text meet 4.5:1 on `--c-panel` and `--c-bg`. The design check measures the text tokens.
- **States are never colour alone.** Pair a state colour with a word or shape: a SHAKEN tag, a segmented bar, a plus or minus sign.
- **One accent per screen.** Brass is the only accent. Red appears only when something is actually wrong.

## Type

| Role | Font | Size token | Style |
| --- | --- | --- | --- |
| Big moments (beacon lit, boss) | Cinzel | `--t-2xl` | Bold |
| Screen title | Cinzel | `--t-xl` | Bold, caps spacing |
| Card and place titles | Cinzel | `--t-lg` | Bold |
| Section headings, labels, tabs, buttons | Cinzel | 10 to 13 px | Uppercase, `--ls-caps` |
| Body | Alegreya Sans | `--t-md` | Regular |
| Secondary, log lines | Alegreya Sans | `--t-sm` | Log lines in italic |
| Meta under bars | Alegreya Sans | `--t-xs` | Regular |

- Cinzel is for names and labels, never for sentences.
- **Italic means something happened** (report lines, barks, quirk names). Don't use italics for emphasis.
- Numbers use tabular figures (`font-variant-numeric: tabular-nums`) wherever they tick.
- Number formats: `1,240`, then `12.4k`, `3.1M`, `4.7B`. Times: `45s`, `12m`, `2h 14m`, `3d 4h`. Percent without a space: `64%`.

## Space, shape and size

- A 4px grid: `--s-1` (4) to `--s-8` (32). Screen padding is `--s-4`; gaps inside a panel are `--s-2`; gaps between panels are `--s-2` or `--s-3`.
- Corners are nearly square: `--r-sm` (2px) for portraits and chips, `--r-md` (3px) for panels and buttons. No pill shapes and no large radii.
- No drop shadows. Depth comes from the double frame (outer `--c-line`, inner `--c-panel-edge`) and from darker grounds.
- Touch targets are at least `--tap` (44px). The bottom nav is `--nav-h` (56px) plus the safe area.

## Ornament

Ornament makes it feel made by hand. It stays small and in a few fixed places.

- **Diamond** (`.bw-diamond`): one before a screen title and before each section heading. Never in body text.
- **Section heading** (`.bw-heading`): uppercase Cinzel, then a rule that runs to the edge.
- **Rivets**: the four corners of every `.bw-panel`, nowhere else.
- **Double frame**: every panel. Don't nest panels inside panels; use rows or rules inside a panel.
- At most one heading per section, and no ornament inside lists.

## Icons, portraits and the scene

- **Icons:** 24-unit stroke icons, `--icon` size, 1.6 stroke, round joins, drawn in `currentColor` (`.bw-icon`). No emoji and no icon fonts.
- **Portraits:** a 40px square, a brass silhouette on oxblood (`.bw-portrait`). The portrait is the top of the class's own run-scene silhouette (the `SIL_PICK` shape, cropped by `SIL_FRAME`), so the hat or prop that marks the class in the scene marks it everywhere. Only a lantern may use the lamp colour; glass ports and lenses stay `--c-sea-glass`.
- **Scene:** flat silhouette layers, back to front: sky, moon, beam, land, buildings, tower, sea, far fog, near fog, rain, flash. Scene colours come from the scene tokens. Lit windows and lamps are the only bright pixels. Keep it under about a quarter of the screen height on a phone.
- **Run scene (shadow play):** the party walks a side-on corridor (`.bw-stage`). Back to front: backlit fog (a radial gradient of `--c-fog-near` to `--c-sky`), black arches with the fog showing through, the dark, then the figures. Every figure is a black ink silhouette (`.bw-sil-ink`, `--c-void`) with a lamplit rim offset up and to the left (`.bw-sil-rim`, `--c-beam`). Only lamps (`.bw-sil-lamp`, `.bw-sil-halo`), glass (`.bw-sil-glass`) and foes' eyes (`.bw-sil-eye`) glow. Outlines are exaggerated so each class reads from its shape alone: one oversized prop or hat per class (sou'wester and harpoon, bell helmet, stovepipe and pole lantern, spire hood, blunderbuss, plumed helm and tower shield). Party faces right with rank 1 nearest the foe; foes are mirrored to face left. A hit turns the rim `--c-danger`, a struck foe's rim `--c-text`; in the dark the rim fades to a quarter. Shapes are data (`SILHOUETTES`, `FOE_SIL` in data.js), drawn in an 80 by 120 box with feet on y 116.
- Pixel art from the first version is retired for new screens. Small item icons may stay pixel-drawn until they are redrawn, and must be scaled by whole numbers.

## Motion

| Kind | Class | Duration token | Notes |
| --- | --- | --- | --- |
| Press feedback | `.bw-btn:active` | `--dur-tap` | 1px press, darker ground |
| Panels, tabs, bar fills | transitions | `--dur-ui` | `--ease-ui` |
| Lamps, lanterns | `.bw-flicker` | `--dur-flicker` | Stepped, never smooth |
| Danger | `.bw-pulse` | `--dur-pulse` | Only for shaken heroes and active threats |
| Lighthouse beam | `.bw-sweep` | `--dur-sweep` | Set `--origin` to the lamp |
| Fog | `.bw-drift`, `.bw-drift.near` | `--dur-drift`, `--dur-drift-near` | Paths twice the scene width |
| Rain, lightning | `.bw-rain`, `.bw-flash` | `--dur-rain`, `--dur-flash` | Storm screens and storm nights only |
| Boats, signs | `.bw-bob` | `--dur-bob` | |
| Walking party | `.bw-step`, `.bw-scroll` | `--dur-step`, `--dur-scroll` | Only while a run is under way |
| Run scene beats | `.bw-stage-fig` + `.bw-lunge` / `.bw-hit` / `.bw-struck` / `.bw-down`, `.bw-stage-walk` | `--dur-beat`, `--dur-walk` | Lunge tips a figure forward, down slumps it; poses turn about the feet. The corridor scrolls only while walking |
| Work flat out | `.bw-bar-flow` | `--dur-flow` | Stripes run along a full bar when batches come faster than about one every 1.5s |
| A gain floats up | `.bw-float` | `--dur-float` | One per building per 0.7s at most, on the Town screen only |
| Ledger rows appear | `.bw-ledger li` with `--i` | `--dur-reward` | Staggered 80ms a row; the welcome back report |

- Use the shared classes. Never write new keyframes in a screen's own CSS; add them to `components.css` with a token.
- Ambient loops last 2 seconds or more, except rain and footsteps.
- Never animate layout (width of panels, position of lists). Animate opacity and transform.
- Reward moments (level up, beacon lit, boss down) get one short flourish of under a second: a brass flash on the thing that changed and its number counting up.
- `prefers-reduced-motion: reduce` stops every loop. The game must still read correctly with no motion.

## Components

All live in `components.css`, are shown in the style guide, and start with `bw-`.

| Component | Class | Use |
| --- | --- | --- |
| Screen | `.bw-screen` | The root: background grain, body type |
| Top bar | `.bw-topbar`, `.bw-title`, `.bw-stat` | Title and up to 3 key resources |
| Section heading | `.bw-heading` | One per section |
| Panel | `.bw-panel`, `.bw-panel-title` | Any grouped content |
| Button | `.bw-btn` + `.primary` / `.danger` | One primary per screen. Danger only for recall or abandon |
| Bar | `.bw-bar` + `.ok` / `.warn` / `.danger` / `.solid`, fill `<i style="--v: 58%">` | Strain, light, progress. Give it `role="meter"` and values |
| Meta line | `.bw-meta` | The small line under a bar |
| Live bar | `.bw-bar-live`, `.bw-bar-flow` (on a `.bw-bar`) | A bar moved every frame (no easing, so it can snap back to empty); a full bar that is working flat out |
| Cycle, saving up | `.bw-cycle`, `.bw-save` | A bar plus a meta line: a building's next batch ("Next in 7s", rate on the right), or how far along a cost is ("Ready in about 4m" or what to do) |
| Rate | `.bw-rate` + `.good` / `.bad` | The change a minute under a stored amount |
| Float | `.bw-float` | "+2 fish" rising off the card that made it; the card needs `position: relative` |
| Jump bar | `.bw-jump` with `.bw-next-item` chips (`data-jump`) | Sticky row at the top of a long screen (Town); each chip opens and scrolls to its section |
| Fold | `.bw-fold` > `.bw-fold-head` (`data-fold`) with `.bw-heading`, `.bw-fold-mark` and a summary line | A section that folds to one line; the fold is remembered in the save (`S.fold`) |
| Next up | `.bw-next`, `.bw-next-item` + `.good` / `.bad` / `.buff` | The strip under the scene: the next three things to happen, each a button to its screen, then one dashed `.buff` chip per lasting bonus (finished project stages) |
| Ledger | `.bw-ledger` | Icon, name, amount rows; the welcome back report |
| Label, tag, chip | `.bw-label`, `.bw-tag`, `.bw-chip` + `.good` / `.bad` | Labels, short states (SHAKEN), quirks |
| Trinket rank | `.bw-chip` + `.bw-rank-1` / `.bw-rank-2` / `.bw-rank-3` | Trinket names: common plain, rare in brass, storied in lamp light with a soft glow |
| Stars | `.bw-stars` with five `<i>`, `.on` when earned | Tile mastery pips on the chart, tile sheet and reports. Decorative (`aria-hidden`): the tile's label or nearby words say the count |
| Portrait | `.bw-portrait` | Hero faces |
| Hero row | `.bw-hero` (+ `.bw-panel`) | Roster and party lists |
| Run scene | `.bw-stage` with `.bw-stage-fig`, `.bw-sil-*`, `.bw-stage-cap`, `.bw-stage-party`, `.bw-stage-float`, `.bw-stage-bark`, `.bw-stage-tag`, `.bw-stage-foe` | A run played as a shadow-play scene: on each run card and in the replay sheet. The caption says in words what the picture shows, so it reads with motion off |
| Watch screen | `.bw-watch` with `.bw-watch-rooms` (`.bw-watch-room` + `.on` / `.dim`), `.bw-watch-foe`, `.bw-watch-party` > `.bw-watch-hero` (+ `.bw-hit` / `.bw-down`), `.bw-watch-strain` with `.bw-bar-mark`, `.bw-watch-skills`, `.bw-watch-sup`, `.bw-watch-log` | The full-screen view of a live run or a replay. Rooms not yet reached stay dashed and blank; a skill chip is dim until it fires, lit (`.good`) on the beat it fires, then counts its uses. `.bw-bar-mark` is a thin red line on a bar for a threshold, such as the turn-back strain |
| Tip | `#tip.bw-tip` > `.bw-tip-card` with `.bw-tip-name`; open it with `data-tip="kind:id"` on any chip or word (`tipAt()` in game.js) | The "what is this" popup: tap a skill, quirk, trinket, class, supply, room, order or tag to read what it does. Sits above sheets near the bottom. Tappable words inside a line get a dotted underline (`u[data-tip]`). A skill in the planner also offers "Take it on runs" |
| Log | `.bw-log` | Expedition and night reports |
| Bottom nav | `.bw-nav`, `.bw-icon` | Four tabs: Map, Party, Town, Lamp. Active tab has `aria-current="page"` |

## Screen anatomy

From top to bottom: safe area, top bar, scene (Map and Lamp screens show it larger), the Next up strip, one scrolling content area, bottom nav. Only the content area scrolls. A modal sheet rises from the bottom, is at most 85% of the screen tall, and always has a close button at the top right as well as a tap-outside close.

## How it plays: interaction and game feel

These are the rules for making it fun and rewarding, drawn from idle game practice.

- **Instant feedback.** Every tap changes something on screen within 100ms: a press, a number, a sound-free flash. Nothing waits on a spinner.
- **Always something to do, never something you must do.** Opening the game should offer a clear next step (a party to collect, a building to upgrade), but nothing decays or is lost for not acting.
- **Many clocks.** Mix short timers (15 to 30 minute runs, quick crafts) with long ones (8 hour expeditions, building upgrades), so both quick check-ins and long absences pay off.
- **Show every clock.** Anything that will happen on its own shows when: a cycle bar on each working building, a countdown in the Next up strip, a saving-up bar under each cost you can't pay yet. A cost that work alone won't cover says what to do instead ("sell stores on the quay"), never just greys out.
- **Show the flow.** Stores show the change a minute from town work and turn red when falling. Finished batches float up off their building. A tab gets a dot when something there is waiting: a party home, idle villagers, a building or lamp you can now afford, a recruit you can hire.
- **The welcome back report.** After time away, open with one report: what came home, who is strained, what finished. Big gains first, then problems, then the suggested next step. One tap collects everything.
- **Goals at three distances.** At any moment the player can see a next minute goal (finish this craft), a next session goal (clear this tile) and a long goal (light the next beacon, raise the lamp). The Map screen always shows the next beacon.
- **Costs grow, rewards grow faster in steps.** Upgrade costs grow smoothly (about x1.15 a level). Every 10 levels or each new tier brings a visible jump: a new ability, a new building, a new tile type. Avoid long stretches where nothing new appears.
- **No resets, ever.** Progress is permanent. Power comes from breadth (more heroes, buildings, tiles) as well as height.
- **Kind failure.** A failed run brings home part of its loot and a story line. The word is "turned back", never "died" or "lost". Strain heals over real time. A shaken hero always recovers.
- **Choices with trade-offs, not traps.** Every choice (who to send, what to pack, which route) should have at least two reasonable answers. Show the odds or the expected result before the player commits.
- **Confirm only what can't be undone.** Selling a rare item or dismissing a hero asks once. Everything else just happens.
- **Offline is first-class.** Anything that runs while the game is open also runs while it's closed, up to the offline cap, computed when the player returns.

- **Every named thing explains itself.** A chip or term the player might not know (a skill, quirk, trinket, class, supply, room kind, order, or a tag like Down or Shaken) opens the tip popup when tapped. Don't rely on `title` tooltips: phones have no hover.

## Words and tone

- **Voice:** weathered, terse and kind. A lighthouse keeper's logbook, not a horror novel. Short sentences. Dry humour is welcome.
- **Buttons are verbs** in sentence case in the source and shown uppercase by the style: "Send party", "Pack supplies", "Collect".
- **Report lines** are past tense, name a hero, and end with the effect: "Tam flinched at black water. Strain +12."
- **Strain words:** Steady (0 to 49), Uneasy (50 to 74), Shaken (75 and up). Never "insane", "mad" or "broken".
- **Names:** heroes have a first name and a short coastal surname (Mara Venn, Odo Pike). Places are "The" plus a plain word or two (The Drowned Chapel, The Gull Steps). Items say what they are (Brass lantern, Tarred rope).
- **Originality:** no names, classes, characters, places or lines from existing games. If a name sounds familiar, pick another.

## Accessibility

- Text contrast of 4.5:1 or more; state colours always paired with a word or shape.
- Real `<button>` elements for anything tappable, with `aria-label` on icon-only buttons and `aria-current="page"` on the active tab.
- Bars have `role="meter"` with `aria-valuenow`, `aria-valuemin` and `aria-valuemax`.
- Decorative SVG gets `aria-hidden="true"`; the scene gets `role="img"` and a short label.
- Reduced motion is respected everywhere (see Motion).

## Checklist for a new screen or component

1. It uses only tokens and `bw-` components. Anything new is added to `components.css` and shown in `styleguide.html`.
2. One primary action, in thumb reach. Targets are 44px or more.
3. It shows the next goal or the result of the last action.
4. Words follow the tone rules. Numbers and times follow the formats.
5. It works with Reduce Motion on, and at 320px wide.
6. `npm run build` passes.

## What the design check enforces

`scripts/check-design.mjs` runs in `npm run build` and CI. It fails when:

- a stylesheet or the style guide uses a raw colour (hex, `rgb()`, `hsl()`), a font name or a raw duration outside `tokens.css`;
- something uses a `var(--…)` that `tokens.css` doesn't define;
- `components.css` adds a class without the `bw-` prefix, or a keyframe without the `bw-` prefix;
- the reduced motion block is missing from `components.css`;
- a text token falls under 4.5:1 contrast on the panel or background.

Every stylesheet in `site/css/` is checked; there are no exemptions.
