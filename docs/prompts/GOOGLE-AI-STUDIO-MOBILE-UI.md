# Google AI Studio Prompt — Mobile 2D Game UI

**How to use**

1. Open Google AI Studio → **Build** (app builder) → new app → connect your GitHub account and pick `fight.karo.anime`.
2. Copy everything between `BEGIN PROMPT` and `END PROMPT` below and paste it as the first message.
3. Let it plan first. If it starts writing code immediately, reply: `Show me the plan and file list before writing code.`
4. After the first build, use the follow-up prompts at the bottom of this file, one at a time.
5. When you are happy, use AI Studio's **Save to GitHub / Commit** and keep the commit plan in this file.

---

## BEGIN PROMPT

You are a senior frontend engineer and game UI designer. You are working inside an existing repository: **ANIME CLASH: CROSSOVER ARENA**, an original 2D anime-inspired browser fighting game. Your job is to design and implement the **entire mobile-first 2D game UI layer** — menus, character select, arena select, battle HUD and touch controls — so it looks like a premium fighting-game interface on a phone, and still feels right on desktop.

Do not rebuild the combat simulation. Treat the battle as a canvas you overlay UI on top of. Use mock state for anything gameplay-related.

### 1. Repo context (read this before writing code)

- Stack already in use: **React 19 + TypeScript + Vite 8 + Phaser 3.90**, hand-written CSS, `lucide-react` icons, Fontsource fonts. Do not add a UI library, CSS framework, animation library, state library or icon pack.
- Existing folders you must respect:
  - `src/components/` — React screens (`TitleScreen`, `ModeSelect`, `FighterSelect`, `ArenaSelect`, `BattleScreen`, `Hud`, `TouchControls`, `ResultScreen`, `SettingsPanel`, `HowToPlay`, `FighterPortrait`)
  - `src/data/` — `fighters.ts` (7 fighters: Kaze, Helios, Zuri, Shiro, Kai, Riko, Sango) and `arenas.ts` (Shadow Dojo, Ruined Capital)
  - `src/services/` — `bus.ts`, `audio.ts`, `storage.ts`, `control.ts`
  - `src/styles/global.css` — design tokens live here
  - `src/types/game.ts` — shared types
- Reuse existing files and types. Extend, do not fork into a parallel UI tree. No duplicate components with `New`/`V2` suffixes.
- Fonts are already self-hosted: **Anton** for display, **Inter Variable** for UI. No Google Fonts CDN links.

### 2. Goal

Replace the current UI with a coherent, mobile-first design system that supports two orientations:

- **Portrait** (`< 900px` width, height > width): menus, character select, arena select, settings, results.
- **Landscape** (battle only, `height < 560px` and width > height): full-bleed Phaser canvas with a thin HUD overlay and thumb-reachable touch controls.

Every screen must be usable one-handed on a 360 × 640 phone, survive a notch and a home bar, and never scroll horizontally.

### 3. Art direction — "ember fight-poster"

Warm near-black ink, bone text, ember and gold accents, heavy condensed display type, thin hairlines, hard offset shadows, diagonal cuts. Think printed fight poster, not glassmorphism and not neon-cyber.

Tokens (keep these exact values, they already exist in `global.css`):

```
--bg: #0b0705      --bg-deep: #060403   --surface: #150e09
--elevated: #1f1510 --elevated-2: #2a1c14
--text: #f8f0e3    --muted: #b6a696     --muted-dim: #857666
--line: rgba(248,240,227,.09)           --line-strong: rgba(248,240,227,.18)
--accent: #ff6a13  --accent-hot: #ff9d3d --accent-2: #f5b544
--red: #e8384f     --energy: #f5b544     --jade: #2fd6a8
--radius: 4px      --radius-lg: 8px
```

Rules:

- Background: layered ember/gold/red radial glows over `--bg`, plus a 4–6% opacity grain or halftone overlay. No flat black, no purple gradients.
- Display type: Anton, uppercase, `letter-spacing: .02em`, tight line-height, big — 32–56 px on mobile headers.
- UI type: Inter, 12–16 px, `--muted` for secondary labels. Never below 12 px. Never below 16 px for inputs (prevents iOS zoom).
- Buttons: 1 px hairline border, 4 px radius, subtle inner top highlight, ember fill for primary, ghost for secondary. Primary gets a clipped corner (`clip-path` diagonal) — max one clipped shape per viewport.
- Motion: 120–240 ms, `cubic-bezier(.2,.8,.2,1)`. Enter = fade + 8 px rise. No bounce on menus, no parallax on touch scroll.
- Icons: `lucide-react` only, 20–24 px, `stroke-width={1.75}`.
- Do not use emoji as UI icons. Do not add decorative images or external assets.

### 4. Mobile foundation (non-negotiable)

- Use `100dvh` (with `100vh` fallback), not `100vh`. No fixed pixel screen heights.
- Safe areas: `padding-top: max(12px, env(safe-area-inset-top))`, same idea for bottom/left/right. Bottom CTAs must clear `env(safe-area-inset-bottom)`.
- Touch targets ≥ 44 × 44 px with ≥ 8 px separation. Visible pressed state (`:active` scale `.97`, brightness bump) — never `:hover`-only affordances.
- `touch-action: manipulation` on interactive elements, `overscroll-behavior: none` on the app shell, `-webkit-tap-highlight-color: transparent`.
- No horizontal scrolling at 320 px width. Long fighter names truncate with ellipsis, never wrap the layout.
- Respect `prefers-reduced-motion: reduce` — disable transforms and background motion, keep opacity fades.
- Focus rings must stay visible for keyboard users: `:focus-visible { outline: 2px solid var(--accent-2); outline-offset: 2px; }`.
- No layout shift: reserve space for health bars, pips and counters before data arrives.

### 5. Screen specs

Build all of these. Each screen is its own component, exports a typed props interface, and reads no global mutable state directly — pass data down.

**A. Title screen (`TitleScreen.tsx`)**
Full-bleed poster: game mark `ANIME CLASH` with `CROSSOVER ARENA` as a small tracked label, one-line tagline, primary CTA `FIGHT`, secondary `HOW TO PLAY` and icon-only `SETTINGS` (gear, aria-label "Settings"). Bottom-left small line: local record (`W 0 · L 0`). Max 4 interactive elements.

**B. Mode select (`ModeSelect.tsx`)**
Two stacked cards on portrait, two columns on ≥ 600 px: `ARCADE` (CPU, best of three) and `TRAINING` (passive dummy). Each card: mode name in Anton, one-line description, difficulty hint, chevron. Selected card gets ember left edge and `aria-pressed`.

**C. Fighter select (`FighterSelect.tsx`)**
- Grid of 7 portrait tiles: 3 columns on ≤ 380 px, 4 on ≥ 381 px, 7 across on ≥ 900 px. Tiles are square with `aspect-ratio: 3 / 4`, duotone portrait, name plate in Anton, archetype label under the name.
- Selecting a tile opens a **bottom sheet** (max-height 62dvh, drag/close button, rounded top corners 8 px): large portrait, name, archetype, 3 stat bars (Power / Speed / Reach) and the special + super names. Primary CTA `LOCK IN` pinned inside the sheet above the safe area.
- Selected tile: 2 px ember border + name plate filled. Previous fighter remains visible for comparison.
- Keyboard: arrow keys move focus, `Enter` opens the sheet, `Esc` closes.

**D. Arena + rival (`ArenaSelect.tsx`)**
Two large arena cards (16:9 image area drawn with CSS gradients + arena name), then a rival strip (7 small circular portraits, horizontally scrollable, snap points), then a difficulty segmented control (`EASY / NORMAL / HARD`) and a pinned `START MATCH` CTA. Show a summary line: `Kaze vs Helios · Shadow Dojo · Normal`.

**E. Battle HUD (`Hud.tsx`)**
Overlay only — `position: absolute; inset: 0; pointer-events: none`, with `pointer-events: auto` on the pause button. Layout:

- **Top row (height 56–64 px):** left = player name + round pips + health bar (fills right-to-left, drains left-to-right from the outer edge); right mirrored for the rival; center = round timer in a 44 px Anton badge with a hairline ring, turns `--red` under 10 s.
- Health bar: 10–12 px tall, `--jade` above 50%, `--accent-2` 25–50%, `--red` below 25%, plus a slow "damage ghost" layer behind the fill. Never animate width with layout-triggering properties — use `transform: scaleX()` with `transform-origin` per side.
- **Energy meter:** thin segmented bar under the player's health (10 segments) with a `SUPER READY` pulse when full (opacity only, 1.2 s loop, disabled under reduced motion).
- **Combo counter:** center-left, appears only at 2+ hits, Anton 28 px, ember, fades after 900 ms.
- **Pause button:** top-right, 44 × 44 px, `Pause` icon, blurred dark disc, aria-label "Pause".
- All HUD text ≥ 11 px with `text-shadow: 0 1px 0 rgba(0,0,0,.8)` so it survives a bright arena.

**F. Touch controls (`TouchControls.tsx`)**
Landscape only, hidden on `(pointer: fine)`.
- Left thumb: D-pad cluster, 3 × 3 grid, 56 px buttons, only `←`, `→`, `↑` (jump), `↓` (crouch) active, translucent dark fill, 1 px hairline, ember flash on press. Add a faint `BLOCK` hint above when holding away.
- right: attack cluster as a 5-button diamond — `PUNCH` top, `KICK` right, `SPECIAL` left, `GRAB` bottom-left, `SUPER` a large 72 px anchor at the bottom-right. Two-letter labels in Inter 600, 10 px tracked, plus a small icon. Disabled `SUPER` at 22% opacity until meter is full.
- Buttons use `onPointerDown` / `onPointerUp` / `onPointerCancel` with `setPointerCapture`, support multi-touch, and never fire `onClick` (no 300 ms delay).
- A thin `rotate your phone` hint covers portrait battle mode with a `RotateCcw` icon and a 1-line instruction.

**G. Results (`ResultScreen.tsx`)**
`VICTORY` / `DEFEAT` / `DRAW` in Anton 44–56 px with a clipped ember plate behind it, winner portrait on the opposite side, 3 rows of match stats (rounds, max combo, time), then `REMATCH` primary and `CHANGE FIGHTER` ghost. Confetti/particles: CSS-only, ≤ 24 elements, off under reduced motion.

**H. Settings (`SettingsPanel.tsx`)**
A bottom sheet with grouped rows: SFX (switch), Music (switch), Reduced motion (switch), Controls reference (link). Switches are 44 px tall rows with a 44 × 24 px track, `role="switch"` and `aria-checked`. Every change persists through `src/services/storage.ts` and emits on `src/services/bus.ts`.

**I. How to play (`HowToPlay.tsx`)**
Scrollable sheet with two columns on wide screens: desktop keys table and mobile gesture list. Include the block rule ("hold away from your opponent"). Keep it under one screen of scrolling on a 640 px-tall phone.

### 6. Layout system

- One shell component: `AppShell` — background layers, grain overlay, `min-height: 100dvh`, safe-area padding, `max-width: 1200px` centered on desktop.
- Spacing scale: 4 / 8 / 12 / 16 / 24 / 32 / 48. No arbitrary values outside the scale.
- Breakpoints: `360` (small phone), `600` (large phone / small tablet), `900` (tablet / desktop), `1200` (wide). Battle landscape: `@media (orientation: landscape) and (max-height: 560px)`.
- Prefer CSS grid + `clamp()` for type and gaps over media-query piles.
- All new CSS lives in `src/styles/` split by concern (`tokens.css`, `shell.css`, `screens.css`, `hud.css`, `touch.css`), imported from `global.css`. No inline style objects except dynamic values (bar scale, timer).

### 7. Accessibility

- Every icon-only control has an `aria-label`. Every switch has `role="switch"` + `aria-checked`. Sheets are `role="dialog"` + `aria-modal="true"` with focus trap and `Esc` to close.
- Visible focus for all interactive elements; focus is never trapped behind an open sheet.
- Live regions: combo counter and round result announce once, not per frame (`aria-live="polite"`, `aria-atomic="true"`).
- Do not rely on colour alone: health values also shown as text in the results; meter state has a text label.
- Contrast: body text ≥ 4.5:1 on `--bg`/`--surface`; large Anton display text ≥ 3:1.

### 8. Performance

- No layout thrash: battle HUD updates via `transform`/`opacity` only, driven by existing event bus, throttled to animation frames.
- Do not mount Phaser twice. The canvas component stays mounted across pause/result where possible.
- Avoid backdrop-filter on more than 2 elements at once (mobile GPU cost). Prefer solid translucent fills.
- Target: no long task over 50 ms during screen transitions on a mid-range Android, and 60 fps while the HUD animates.

### 9. Deliverables

1. `src/styles/tokens.css`, `shell.css`, `screens.css`, `hud.css`, `touch.css` (imported into `global.css`)
2. Refactored screens in `src/components/` (A–I above), each with a typed props interface and no dead code
3. `src/components/ui/` primitives: `Button.tsx`, `Sheet.tsx`, `Switch.tsx`, `StatBar.tsx`, `SegmentedControl.tsx`, `IconButton.tsx`
4. A short `docs/UI-SYSTEM.md`: tokens, primitives, screen map, breakpoints, a11y notes
5. `npm run build` and `npm run typecheck` both clean; `npm test` still passes

### 10. Definition of done

- [ ] 320, 360, 390, 412 and 430 px wide viewports: no horizontal scroll, no clipped CTA, no text under 12 px
- [ ] 390 × 844 portrait and 844 × 390 landscape both render correctly; battle only in landscape
- [ ] Notch and home-bar safe areas respected; bottom CTA always tappable
- [ ] All touch targets ≥ 44 px; multi-touch works (move + attack at once)
- [ ] Keyboard-only pass: tab order, focus ring, sheet escape, no traps
- [ ] Reduced motion disables all transforms/particles
- [ ] No new runtime dependency added
- [ ] Every screen looks intentional at 100% zoom on a phone — no default browser controls, no unstyled scrollbars

### 11. Working agreement

- **Plan first.** Reply with: file list to add/modify, component tree, token plan, and the 3 riskiest responsive decisions. Wait for approval.
- One screen per change. Typecheck and build after each, and report the command output.
- If a design choice conflicts with existing code, keep the existing data shape and change the presentation only.
- Prefer deleting old CSS over layering new CSS on top of it. Never leave both `old` and `new` styles active.
- Ask before touching `src/game/`, `src/data/`, combat math, or the Phaser scene.

### 12. GitHub

When I connect this repo, commit in this order on branch `feat/mobile-ui`:

1. `chore(ui): add design tokens and stylesheet split`
2. `feat(ui): add button, sheet, switch and stat primitives`
3. `feat(ui): rebuild title, mode and how-to-play screens`
4. `feat(ui): rebuild fighter select with bottom sheet`
5. `feat(ui): rebuild arena select with rival strip and difficulty`
6. `feat(ui): rebuild battle HUD and touch controls`
7. `feat(ui): rebuild results and settings sheets`
8. `docs(ui): add UI-SYSTEM.md and refresh README screens`

Commit rules: Conventional Commits, one concern per commit, no lockfile churn, no reformatting of untouched files, no `.env`, no generated `dist/`. Include a short PR description with before/after screenshots at 390 × 844 and 844 × 390.

## END PROMPT

---

## Follow-up prompts (use one at a time)

1. `Review the fighter select screen at 360x640. Fix spacing, tap targets and bottom-sheet height. Show the diff only.`
2. `Harden the battle HUD: 56px top bar, 11px minimum text, transform-based health drain, timer red under 10s. Do not touch game logic.`
3. `Rebuild touch controls for landscape 844x390. Multi-touch, 56px D-pad, 5-button attack diamond, super disabled state.`
4. `Add reduced-motion variants for every transition and particle. List each file changed.`
5. `Run npm run build and npm run typecheck, paste both outputs, then fix anything that fails.`
6. `Write docs/UI-SYSTEM.md from the code you just shipped, with real token values and a screen map.`
7. `Commit this as feat(ui): rebuild battle HUD and touch controls and open a PR against main.`

## Troubleshooting

- **AI Studio writes a whole new app instead of editing the repo** — it has no repo access. Paste your file tree and the contents of `src/styles/global.css` plus one screen, and ask for a patch-style diff instead.
- **It adds Tailwind / shadcn / Framer Motion** — reply: `No new UI dependencies. Hand-written CSS only.`
- **It invents fighters or arenas** — reply: `Use only the 7 fighters and 2 arenas already in src/data.`
- **Output drifts off-brand** — reply with the token block from section 3 and ask it to re-derive only the CSS.
- **Mobile layout breaks in the preview** — test with device emulation at 390 × 844 first, then 360 × 640, then landscape.
