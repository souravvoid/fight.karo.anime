# Google AI Studio Prompt — UI/UX Transplant From a Reference Game

**How to use**

1. Pick **one** game whose UI/UX you want to borrow the *structure* from (not its art).
2. Fill in the reference block below before you paste.
3. Open Google AI Studio → **Build** → connect GitHub → `fight.karo.anime`.
4. Attach **3–6 screenshots** of the reference game (menu, character select, battle HUD, results). Screenshots are optional but they roughly double the quality of the teardown.
5. Paste everything between `BEGIN PROMPT` and `END PROMPT` as the first message.
6. Approve the teardown before it writes any code. That single gate is what stops it from producing generic AI UI.

---

## Fill this in first

```
REFERENCE GAME:        <e.g. Street Fighter 6>
REFERENCE PLATFORM:    <PC / console / mobile>
SCREENS I LIKE:        <menu, character select, battle HUD, results…>
WHAT I LIKE MOST:      <3 short bullets — layout? type? motion? feedback?>
WHAT I DISLIKE:        <2 short bullets>
KEEP FROM MY GAME:     <e.g. ember colour palette, Anton type, 7 fighters>
ATTACHED SCREENSHOTS:  <n>
```

Presets if you have no game in mind — pick the row that matches the feeling you want:

| Reference | Borrow this | Avoid this |
| --- | --- | --- |
| Street Fighter 6 | Slanted display type, high-contrast HUD, paint-splash energy, bold selected states | Exact splatter shapes, logo lockups, UI fonts |
| Guilty Gear Strive | Ink-brush framing, dramatic round banners, vertical name plates | Ornate frames that hurt readability at 360 px |
| Skullgirls | Art-deco geometry, ornate corner cuts, poster typography | Fine filigree that disappears on phone |
| Brawlhalla | Flat shapes, huge tap targets, instant feedback, thumb-first layout | Its cartoon palette |
| Tekken 8 | Aggressive meter treatment, heat-glow accents, kinetic transitions | Glow overload and low text contrast |
| Hades | Diegetic frames, gilded borders, strong reward feedback | Slow ornate animations on every tap |

---

## BEGIN PROMPT

You are a senior game UI/UX designer and frontend engineer. You are working in **ANIME CLASH: CROSSOVER ARENA**, an original 2D anime-inspired browser fighting game. Your job is to **transplant the UI/UX structure of a reference game** onto this project, adapted for mobile web — while keeping this project's own art direction, characters and code.

Read the reference block I gave you and the screenshots I attached. If screenshots are missing, work from the written description and say which assumptions you made.

### 1. What "transplant" means here (hard rule)

Copy **structure, hierarchy, rhythm and interaction model**. Never copy **assets, art, typefaces, logos, iconography, copy text, sound or exact frames**.

| Copy | Do not copy |
| --- | --- |
| Screen flow and element order | Screenshots or sprite rips |
| HUD zone placement and proportions | Trademarked logos, wordmarks, UI chrome art |
| Type scale relationships (big/medium/small) | The exact font (substitute a licensed alternative) |
| Motion timing and easing feel | Signature animations frame-for-frame |
| Feedback model (what flashes, what shakes, what counts up) | Character portraits, stage art, sound effects |
| Density and spacing rhythm | Any text strings from the reference |

If the reference uses a distinctive typeface (e.g. a proprietary condensed sans), substitute the closest free face already in the project (**Anton** for display, **Inter Variable** for UI) and get the *proportions* right rather than the glyphs. State the substitution in your teardown.

Every visual must be original: CSS gradients, `clip-path`, SVG, and Phaser vector drawing. No image files from the reference, ever.

### 2. Repo context

- Stack already in use: **React 19 + TypeScript + Vite 8 + Phaser 3.90**, hand-written CSS, `lucide-react`, Fontsource (Anton + Inter Variable). **No new UI, CSS, animation or state libraries.**
- Touch only these surfaces: `src/components/*`, `src/styles/*`, `src/services/{bus,storage,audio}.ts`, `src/types/game.ts`. Do not modify `src/game/*`, combat math or Phaser scene internals.
- Existing screens: `TitleScreen`, `ModeSelect`, `FighterSelect`, `ArenaSelect`, `BattleScreen`, `Hud`, `TouchControls`, `ResultScreen`, `SettingsPanel`, `HowToPlay`.
- Existing data: 7 fighters (Kaze, Helios, Zuri, Shiro, Kai, Riko, Sango), 2 arenas (Shadow Dojo, Ruined Capital). Do not invent content.
- These tokens already exist — keep the palette, restyle with it:

```
--bg #0b0705  --bg-deep #060403  --surface #150e09  --elevated #1f1510  --elevated-2 #2a1c14
--text #f8f0e3  --muted #b6a696  --muted-dim #857666
--line rgba(248,240,227,.09)  --line-strong rgba(248,240,227,.18)
--accent #ff6a13  --accent-hot #ff9d3d  --accent-2 #f5b544  --red #e8384f  --jade #2fd6a8
--energy #f5b544  --radius 4px  --radius-lg 8px
```

### 3. Phase 1 — UI teardown (no code yet)

For each attached screen, output a compact table:

| Zone | What sits there | Proportion of screen | Visual weight | Motion |
| --- | --- | --- | --- | --- |

Then extract the reference's **design DNA** in exactly these fields:

1. **Layout skeleton** — grid, safe zones, where the eye lands first (F-pattern? centred poster? corner-anchored?).
2. **Density** — how much empty space, how many elements per screen, what is deliberately removed.
3. **Shape language** — corner radius, cuts, frames, borders, whether containers are visible or implied.
4. **Type pairing** — display vs UI proportions (e.g. display is 3.5× body size), tracking, casing, alignment.
5. **Colour roles** — which hue means "selected", "danger", "resource", "disabled". Count the accent colours.
6. **HUD grammar** — where health/timer/resource live, how they drain, what the centre of the screen is reserved for.
7. **Interaction model** — tap vs hold, one-step vs confirm, how selection is committed, how back works.
8. **Feedback model** — press, success, failure, reward: what changes (scale, colour, sound, particles) and for how long.
9. **Motion signature** — durations, easing, whether transitions are wipes, cuts or slides.
10. **What makes it feel premium** — the 2–3 details a clone would miss.

Then output a **mapping table**:

| Reference element | ANIME CLASH equivalent | Keep / adapt / drop | Why |
| --- | --- | --- | --- |

Anything you cannot support on mobile web gets **drop**, with a one-line reason. Anything that conflicts with accessibility gets **adapt**.

**Stop here and wait for my approval.** Do not write code in this phase.

### 4. Phase 2 — Design plan

After approval, produce:

- A one-page UI spec: screen flow diagram (text), per-screen zone map at 390 × 844, and the battle HUD zone map at 844 × 390.
- Token delta: which existing tokens get new *roles* (not new colours), and any new spacing/type steps.
- Component inventory with props: `ActionButton`, `PosterCard`, `SelectTile`, `BottomSheet`, `SheetRow`, `StatBar`, `SegmentedControl`, `IconButton`, `RoundBanner`, `DamageNumber`.
- A motion table: element → trigger → property → duration → easing.
- The 3 riskiest mobile decisions and your fallback for each.

Wait for approval again.

### 5. Phase 3 — Implementation constraints

- Mobile-first: `100dvh`, `env(safe-area-inset-*)`, 44 px minimum targets, 16 px minimum font on inputs, no horizontal scroll at 320 px, `touch-action: manipulation`, no `:hover`-only affordances.
- Two orientations: **portrait** for menus, **landscape** for battle. Portrait battle shows a rotate hint.
- Battle HUD is an absolute overlay with `pointer-events: none` except the pause button; health drains via `transform: scaleX()`, not width.
- Touch controls in landscape only, `(pointer: coarse)`, `onPointerDown/Up/Cancel` with pointer capture, multi-touch safe, `SUPER` disabled until meter is full.
- Motion: 120–260 ms, easing taken from the reference's *feel*, implemented in CSS transitions or `requestAnimationFrame`. No JS animation library.
- Respect `prefers-reduced-motion` — keep fades, drop transforms, particles and wipes.
- Accessibility: `aria-label` on icon buttons, `role="dialog"` + focus trap on sheets, `role="switch"` + `aria-checked` on toggles, visible `:focus-visible`, `aria-live="polite"` for round result and combo milestones, contrast ≥ 4.5:1 body / ≥ 3:1 large display.
- No layout thrash during battle: HUD updates only `transform` and `opacity`, batched on animation frames.

### 6. Phase 4 — Self-review before you call it done

Produce a comparison table: `reference intent → my implementation → does it read the same at 390 px?` for at least 10 rows. Then run the checklist:

- [ ] Screen flow matches the reference's *order of decisions*, not just its look
- [ ] HUD zones land where the reference puts them, adapted to a 56 px top bar
- [ ] Exactly one accent hue family dominates; secondary accents ≤ 2
- [ ] Display type is at least 2.5× body size on menu screens
- [ ] Every tap gives feedback within 100 ms
- [ ] Zero assets, fonts, logos or strings taken from the reference
- [ ] 320 / 360 / 390 / 412 / 430 px widths: no clipping, no horizontal scroll
- [ ] 390 × 844 portrait and 844 × 390 landscape both clean
- [ ] Keyboard pass: tab order, sheet escape, no traps
- [ ] Reduced motion disables all transforms and particles
- [ ] `npm run build`, `npm run typecheck`, `npm test` all pass — paste the output
- [ ] No new dependency in `package.json`

### 7. Deliverables

1. `docs/ui/REFERENCE-TEARDOWN.md` — the Phase 1 table, design DNA and mapping
2. `docs/ui/UI-SPEC.md` — zones, tokens, components, motion table
3. `src/styles/` split: `tokens.css`, `shell.css`, `screens.css`, `hud.css`, `touch.css`, imported by `global.css`
4. `src/components/ui/` primitives with typed props
5. Refactored screens, one screen per change, old CSS deleted not stacked
6. `docs/ui/PARITY-REVIEW.md` — the Phase 4 comparison table

### 8. GitHub

Branch `feat/ui-transplant`. Commit order:

1. `docs(ui): add reference teardown and UI spec`
2. `chore(ui): split stylesheets and add token roles`
3. `feat(ui): add UI primitives`
4. `feat(ui): restyle title and mode select`
5. `feat(ui): restyle fighter and arena select`
6. `feat(ui): restyle battle HUD and touch controls`
7. `feat(ui): restyle results and settings`
8. `docs(ui): add parity review`

Conventional Commits, one concern per commit, no lockfile churn, no reformatting untouched files, no `dist/`. PR body: reference game name, what was borrowed structurally, what was deliberately **not** borrowed, and screenshots at 390 × 844 + 844 × 390.

### 9. Working agreement

- Never write code before the teardown is approved.
- If the reference relies on something impossible on mobile web (blur, heavy parallax, video backgrounds), say so and propose a cheaper equivalent.
- If I ask for a literal copy of a reference element, warn me once about IP and then implement the original alternative.
- When in doubt, favour legibility at 360 px over fidelity to the reference.

## END PROMPT

---

## Follow-up prompts

1. `Re-run the design DNA extraction for the battle HUD only, at 844x390. Give me zone proportions before any code.`
2. `Apply only the type pairing and motion signature from the teardown. Nothing else changes. Show the diff.`
3. `My selected state doesn't read like the reference's. Diagnose which of the 8 DNA fields is wrong, then fix just that.`
4. `Compare my fighter select against the reference screenshots side by side. List 8 concrete gaps, ranked by impact at 390px.`
5. `Strip anything borrowed that isn't structural. Verify no font, logo, icon or string came from the reference.`
6. `Run build, typecheck and tests, paste output, fix failures.`
7. `Write docs/ui/PARITY-REVIEW.md, then commit as docs(ui): add parity review.`

## Troubleshooting

- **It copies the reference logo or wordmark** — reply: `Remove all reference branding. Rebuild the mark from ANIME CLASH only.`
- **It uses the reference's font** — reply: `Anton + Inter Variable only. Match the proportions, not the glyphs.`
- **It produces a dark-neon generic AI look** — reply: `Re-read design DNA fields 3, 5 and 9 and re-derive the CSS from those.`
- **It skips the teardown** — reply: `Stop. Phase 1 only. Table, 10 DNA fields, mapping table. No code.`
- **It wants to modify combat code** — reply: `UI layer only. Mock game state. Do not touch src/game/.`
- **It invents new fighters or stages** — reply: `Use only the 7 fighters and 2 arenas in src/data.`
- **Everything is legible on desktop, broken on phone** — test 360 × 640 first, then 390 × 844, then landscape; fix at the smallest size before touching anything else.
