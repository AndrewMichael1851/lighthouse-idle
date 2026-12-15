// Design check (run by `npm run build` and CI). Keeps the game's look on the design system:
// docs/DESIGN_SYSTEM.md, site/css/tokens.css and site/css/components.css.
// Fails with a list of problems when a stylesheet uses a raw colour, font name or duration instead of a token,
// uses a token that doesn't exist, adds an unprefixed component class or keyframe, drops the reduced motion
// block, or a text colour falls under 4.5:1 contrast. Same idea as check-design.mjs in the other projects.
import { readFileSync, readdirSync, existsSync } from 'node:fs'
import { join } from 'node:path'

const site = new URL('../site/', import.meta.url).pathname
const problems = []
const bad = (msg) => problems.push(msg)

// The first version's stylesheet is exempt until the new UI replaces it.
const LEGACY = new Set([])

const tokensSrc = readFileSync(join(site, 'css/tokens.css'), 'utf8')
const tokens = new Map([...tokensSrc.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]))

// What to scan: every stylesheet but tokens and legacy, plus <style> blocks and style="" attributes in HTML pages
// that load the design system.
const sources = []
for (const f of readdirSync(join(site, 'css'))) {
  const rel = `css/${f}`
  if (!f.endsWith('.css') || f === 'tokens.css' || LEGACY.has(rel)) continue
  sources.push({ name: rel, css: readFileSync(join(site, rel), 'utf8') })
}
for (const f of readdirSync(site)) {
  if (!f.endsWith('.html')) continue
  const html = readFileSync(join(site, f), 'utf8')
  if (!html.includes('css/tokens.css')) continue
  const blocks = [...html.matchAll(/<style>([\s\S]*?)<\/style>/g)].map((m) => m[1])
  const attrs = [...html.matchAll(/\sstyle="([^"]*)"/g)].map((m) => m[1])
  sources.push({ name: f, css: blocks.join('\n') + '\n' + attrs.join(';\n') })
}

const stripComments = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '')
for (const { name, css: raw } of sources) {
  const css = stripComments(raw)
  for (const m of css.matchAll(/#[0-9a-f]{3,8}\b/gi)) bad(`${name}: raw colour ${m[0]}; use a --c- token`)
  for (const m of css.matchAll(/\b(rgba?|hsla?)\(/gi)) bad(`${name}: raw colour ${m[0]}…); use a --c- token`)
  for (const m of css.matchAll(/font-family\s*:\s*([^;}]+)/gi)) if (!/^var\(--f-/.test(m[1].trim())) bad(`${name}: font-family "${m[1].trim()}"; use --f-display or --f-body`)
  for (const m of css.matchAll(/(?:^|[;{\s])font\s*:\s*([^;}]+)/gi)) if (/['"]|serif|sans|system-ui/.test(m[1]) && !/var\(--f-/.test(m[1])) bad(`${name}: font "${m[1].trim()}"; use --f-display or --f-body`)
  for (const m of css.matchAll(/(?:^|[;{\s])(transition|animation(?:-duration)?)\s*:\s*([^;}]+)/gi)) {
    if (/(^|[\s,(])\d*\.?\d+m?s\b/.test(m[2])) bad(`${name}: raw duration in "${m[1]}: ${m[2].trim()}"; use a --dur- token`)
  }
  for (const m of css.matchAll(/var\((--[\w-]+)/g)) {
    // --v, --bar-c, --origin and --i (a row's place in a staggered list) are per-element inputs to components, set inline.
    if (['--v', '--bar-c', '--origin', '--i'].includes(m[1])) continue
    if (!tokens.has(m[1])) bad(`${name}: uses ${m[1]}, which tokens.css doesn't define`)
  }
}

// components.css: prefixes and reduced motion.
const comp = stripComments(readFileSync(join(site, 'css/components.css'), 'utf8'))
const compRules = comp.replace(/@keyframes[^{]+\{(?:[^{}]*\{[^}]*\})*[^}]*\}/g, '')
for (const m of compRules.matchAll(/\.(-?[a-z][\w-]*)/gi)) {
  const cls = m[1]
  if (/^\d/.test(cls)) continue
  if (!cls.startsWith('bw-') && !['primary', 'danger', 'ok', 'warn', 'good', 'bad', 'solid', 'dim', 'near', 'buff', 'on'].includes(cls)) bad(`components.css: class .${cls} needs the bw- prefix (or add it to the modifier list in check-design.mjs)`)
}
for (const m of comp.matchAll(/@keyframes\s+([\w-]+)/g)) if (!m[1].startsWith('bw-')) bad(`components.css: keyframe ${m[1]} needs the bw- prefix`)
if (!/prefers-reduced-motion:\s*reduce/.test(comp)) bad('components.css: the prefers-reduced-motion block is missing')
const animated = [...comp.matchAll(/\.(bw-[\w-]+)\s*\{[^}]*animation\s*:/g)].map((m) => m[1])
const reduced = comp.slice(comp.indexOf('prefers-reduced-motion'))
for (const cls of animated) if (!reduced.includes(`.${cls}`)) bad(`components.css: .${cls} animates but is not stopped in the reduced motion block`)

// Contrast of text tokens on the grounds they sit on.
const hex = (name) => { const v = tokens.get(name); if (!/^#[0-9a-f]{6}$/i.test(v || '')) { bad(`tokens.css: ${name} should be a #rrggbb colour`); return null } return v }
const lum = (h) => { const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2] }
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05) }
for (const fg of ['--c-text', '--c-text-dim', '--c-brass', '--c-ok', '--c-warn', '--c-danger']) {
  for (const bg of ['--c-bg', '--c-panel', '--c-void']) {
    const a = hex(fg), b = hex(bg)
    if (a && b && ratio(a, b) < 4.5) bad(`tokens.css: ${fg} on ${bg} is ${ratio(a, b).toFixed(2)}:1, under 4.5:1`)
  }
}
// The primary button puts --c-void text on brass.
{ const a = hex('--c-void'), b = hex('--c-brass'); if (a && b && ratio(a, b) < 4.5) bad('tokens.css: --c-void on --c-brass (primary button) is under 4.5:1') }

if (!existsSync(join(site, 'styleguide.html'))) bad('site/styleguide.html is missing')

if (problems.length) {
  console.error(`Design check found ${problems.length} problem(s):\n- ` + problems.join('\n- '))
  process.exit(1)
}
console.log(`Design check passed: ${tokens.size} tokens, ${sources.length} files on the design system.`)
