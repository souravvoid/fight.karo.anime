# File Codemap

**Last Updated:** 2026-11-30
**Root:** repository root
**Scope:** Application source, tests, configuration, build output and generated docs. `.agents/` (tooling skills) and `node_modules/` are intentionally out of scope.

## Directory Structure

```
fight.karo.anime/
├── index.html                 HTML shell (#root, viewport, fonts, favicon link)
├── package.json               scripts + dependencies (React 19, Phaser 3.90, Vite 8)
├── package-lock.json          pinned dependency tree
├── tsconfig.json              project references (app + node)
├── tsconfig.app.json          strict TS config for src/ (ES2022, bundler, react-jsx)
├── tsconfig.node.json         strict TS config for vite.config.ts (ES2023)
├── vite.config.ts             React plugin, base "./", Phaser manual chunk
├── playwright.config.ts       Chromium E2E config, preview server on :4173
├── embarko.json               deployment app id
├── .gitignore                 ignores node_modules, dist, .agents, test artifacts
├── LICENSE
├── README.md                  player-facing overview, setup, controls, layout
├── src/
│   ├── main.tsx               React entry point
│   ├── App.tsx                root screen router + match lifecycle
│   ├── vite-env.d.ts          Vite client type reference
│   ├── components/            11 React components (screens + HUD + input + portraits)
│   ├── data/                  2 data tables (fighters, arenas)
│   ├── game/                  12 modules (Phaser runtime + pure simulation)
│   ├── services/              4 bridge modules (bus, audio, control, storage)
│   ├── styles/                global.css (design system + responsive layout)
│   └── types/                 game.ts (shared contracts)
├── tests/
│   ├── combat-sim.mjs         headless rule checks (npm test)
│   └── e2e/flow.spec.ts       Playwright smoke + layout tests (npm run test:e2e)
├── test-results/              Playwright output (git-ignored)
├── dist/                      production bundle (git-ignored)
└── docs/CODEMAPS/             this directory
```

## Root Files

| File | Lines | Purpose |
| --- | --- | --- |
| `index.html` | 21 | Mount point `<div id="root">`, mobile viewport (`user-scalable=no`, `viewport-fit=cover`), theme colour, description, `<script type="module" src="/src/main.tsx">`. Links `./favicon.svg` (file absent — see [ARCHITECTURE.md — Known Surface Notes](ARCHITECTURE.md#known-surface-notes)). |
| `package.json` | 31 | Name `anime-clash-crossover-arena`, `"type": "module"`, scripts: `dev`, `build` (`tsc -b && vite build`), `preview`, `test`, `test:e2e`, `typecheck`. Deps: Phaser 3.90, React 19.3, react-dom, lucide-react, Fontsource Anton/Inter. Dev deps: Vite 8.3, TS 5.9, @vitejs/plugin-react 6.3, @playwright/test 1.65. |
| `vite.config.ts` | 19 | `plugins: [react()]`, `base: "./"`, target es2020, `chunkSizeWarningLimit: 1600`, `manualChunks` extracts `node_modules/phaser` into its own chunk. |
| `playwright.config.ts` | 21 | `testDir: ./tests/e2e`, fully parallel, CI retries, list reporter, baseURL `http://127.0.0.1:4173`, webServer runs `npm run build && npm run preview -- --port 4173`, Chromium project. |
| `tsconfig.json` | 5 | References `tsconfig.app.json` and `tsconfig.node.json`. |
| `tsconfig.app.json` | 22 | ES2022/DOM, `moduleResolution: bundler`, `jsx: react-jsx`, strict + `noUnusedLocals/Parameters`, `verbatimModuleSyntax`, `noEmit`. Includes `src`. |
| `tsconfig.node.json` | 18 | Same strictness for `vite.config.ts` only, ES2023 lib. |
| `embarko.json` | 3 | `{ "appId": "cmwwf3zqq05zn6t0wiq4l3x5f" }` — target for Embarko deploys. |
| `README.md` | 79 | Stack table, features, run commands, controls, originality notice, project layout, status. |

## src/ — Application Source

### Entry & root

| File | Lines | Purpose | Key exports |
| --- | --- | --- | --- |
| `src/main.tsx` | 10 | Mounts `<App />` into `#root`; imports Fontsource Anton/Inter CSS and `styles/global.css`. | — |
| `src/App.tsx` | 272 | Owns screen router, settings/record/config state, fighter draft, match lifecycle, audio unlock. | `default App` |
| `src/vite-env.d.ts` | 1 | `/// <reference types="vite/client" />`. | — |

**Key files:** `App.tsx` is the single source of truth for navigation; `FALLBACK_CONFIG` and `initialConfig()` define startup defaults.

### src/components/ — React UI (11 files)

| File | Lines | Purpose | Key exports |
| --- | --- | --- | --- |
| `TitleScreen.tsx` | 83 | Title splash, primary/secondary actions, local record strip, footer notice. | `TitleScreen` |
| `ModeSelect.tsx` | 57 | Step 01: CPU Battle vs Training cards. | `ModeSelect` |
| `FighterSelect.tsx` | 113 | Steps 02/03: roster cards with stats, portrait, special, random-rival button. | `FighterSelect` |
| `ArenaSelect.tsx` | 172 | Step 04: arena SVG previews, difficulty selector, versus card, start button. | `ArenaSelect` |
| `BattleScreen.tsx` | 197 | Mounts Phaser via `createBattle`, hosts `Hud`/`TouchControls`, pause overlay, bus subscriptions. | `BattleScreen` |
| `ResultScreen.tsx` | 108 | Victory/defeat, score, stats, rematch/change/menu actions. | `ResultScreen` |
| `HowToPlay.tsx` | 107 | Static field manual: control table + rules cards. | `HowToPlay` |
| `SettingsPanel.tsx` | 108 | Modal with 3 toggles, local record grid, reset record. | `SettingsPanel` |
| `Hud.tsx` | 131 | HP/energy/round pips/timer/banner/announcement/combo from `bus` snapshots. | `Hud` |
| `TouchControls.tsx` | 75 | 9-button landscape D-pad + attack cluster writing `touchInput`. | `TouchControls` |
| `FighterPortrait.tsx` | 137 | Pure SVG portrait with hair/accessory variants driven by `FighterDef`. | `FighterPortrait` |

(11 files total including the shared portrait component.)

### src/data/ — Content tables (2 files)

| File | Lines | Purpose | Key exports |
| --- | --- | --- | --- |
| `fighters.ts` | 816 | 7 fighter definitions: ids, names, epithets, bios, archetypes, palettes, build params, accessories, 4 attacks each; derived stat functions. Internal `attack()` defaults factory. | `FIGHTERS`, `FIGHTER_LIST`, `FIGHTER_IDS`, `maxHealthFor`, `walkSpeedFor`, `powerScaleFor` |
| `arenas.ts` | 29 | 2 arena definitions (floorY, bounds, sky gradient, accent) and world dimensions. | `ARENAS`, `ARENA_LIST`, `WORLD_WIDTH`, `WORLD_HEIGHT` |

**Fighter ids:** `kaze`, `helios`, `zuri`, `shiro`, `kai`, `riko`, `sango`.
**Arena ids:** `dojo`, `capital`.

### src/types/ — Shared contracts (1 file)

| File | Lines | Purpose | Key exports |
| --- | --- | --- | --- |
| `game.ts` | 146 | All cross-layer types: ids, `AttackDef`, `FighterDef`, `ArenaDef`, `MatchConfig`, `Settings`, `BattleSnapshot`, `MatchResult`, `FighterState`-adjacent contracts. | (all types, no runtime values) |

### src/services/ — Bridges (4 files)

| File | Lines | Purpose | Key exports |
| --- | --- | --- | --- |
| `bus.ts` | 79 | Typed event bus (`snapshot`, `result`, `ready`, `pauseRequest`) + `InputState` and shared `touchInput`. | `bus`, `InputState`, `blankInput`, `touchInput`, `setTouchInput`, `resetTouchInput` |
| `audio.ts` | 195 | Web Audio synthesis engine: sound effects + 16-step music loop, no audio files. | `audio` (singleton `AudioEngine`) |
| `control.ts` | 5 | Imperative pause/resume hooks set by the live Phaser scene. | `battleControl` |
| `storage.ts` | 127 | Validated LocalStorage read/write for settings, record and last match. | `DEFAULT_SETTINGS`, `DEFAULT_RECORD`, `RecordData`, 6 load/save functions |

### src/game/ — Combat engine (12 files)

| File | Lines | Purpose | Phaser? | Key exports |
| --- | --- | --- | --- | --- |
| `createGame.ts` | 30 | Configures and creates `Phaser.Game`, injects registry values. | Yes | `createBattle` |
| `BattleScene.ts` | 609 | Scene orchestrator: fixed 60 Hz loop, phases, projectiles, combos, camera, event emission. | Yes | `BattleScene` |
| `Fighter.ts` | 479 | Pure combat FSM: movement, blocking, attacks, hits, stun, meter, physics. | No | `Fighter`, `FighterHooks`, `Hurtbox` |
| `FighterRig.ts` | 708 | Procedural limb-rig character renderer with per-state/per-phase posing. | Yes | `FighterRig`, `RigFrame` |
| `ArenaBuilder.ts` | 347 | Procedural arena layers + parallax + petal/ember particles. | Yes | `buildArena`, `ArenaView` |
| `CpuBrain.ts` | 207 | Difficulty-tuned AI producing human-pressable inputs. | No | `CpuBrain` |
| `Effects.ts` | 167 | Impact particles, rings, damage pops, shake, flash; reduced-motion aware. | Yes | `Effects`, `toInt` |
| `feel.ts` | 62 | Pure hit tiers, hitstop, trauma decay and shake math. | No | `tierForHit`, `hitStopFor`, `traumaFor`, `combineHitStop`, `decayTrauma`, `shakeOffset` |
| `cameraRig.ts` | 33 | Pure auto-framing math (zoom, clamp, smoothing). | No | `frameTargets`, `clampScroll`, `smoothFactor`, constants |
| `geometry.ts` | 25 | Pure AABB helpers for hit detection. | No | `clamp`, `boxesOverlap`, `Box` |
| `states.ts` | 42 | Shared FSM/pose vocabulary. | No | `FighterState`, `AttackProgress`, `Pose`, `NEUTRAL_POSE` |
| `textures.ts` | 36 | Runtime-generated particle textures (`spark`, `dot`, `glow`, `petal`, `shard`). | Yes | `ensureTextures` |

**Key files:** `BattleScene.ts` (orchestration), `Fighter.ts` (rules), `FighterRig.ts` (largest renderer), `data/fighters.ts` (largest data table).

### src/styles/ — Styling (1 file)

| File | Lines | Purpose |
| --- | --- | --- |
| `global.css` | 2479 | Entire design system: CSS variables, ember fight-poster visuals, screen layouts, roster/arena cards, HUD, banners, pause/settings modals, touch controls, responsive breakpoints, reduced-motion handling. |

## tests/ — Verification (2 files)

| File | Lines | Purpose | Command |
| --- | --- | --- | --- |
| `combat-sim.mjs` | 284 | 20 headless checks: punch range/whiff, blocking chip, super meter/unblockable, knockdown, grab cooldown, roster completeness, feel tiers, camera math, round reset. Loads TS via Vite `ssrLoadModule`. | `npm test` |
| `e2e/flow.spec.ts` | 158 | Playwright: menu→battle, quit/restart remount, corrupt localStorage fallback, phone-landscape touch layout (9 non-overlapping 43–54 px buttons), Sango portrait accessory. | `npm run test:e2e` |

**Test design note:** `combat-sim.mjs` only imports renderer-independent modules (`Fighter.ts`, `fighters.ts`, `feel.ts`, `cameraRig.ts`) — this is why those files must never gain a Phaser dependency.

## dist/ — Build Output (generated, git-ignored)

| Path | Purpose |
| --- | --- |
| `dist/index.html` | Production HTML entry with relative asset paths (`base: "./"`). |
| `dist/assets/index-*.js` | Application bundle (React + game code). |
| `dist/assets/phaser-*.js` | Phaser split chunk from `manualChunks`. |
| `dist/assets/rolldown-runtime-*.js` | Vite/Rolldown runtime helper chunk. |
| `dist/assets/index-*.css` | Compiled stylesheet bundle. |
| `dist/assets/*woff/woff2` | Self-hosted Anton + Inter Variable font subsets. |

## docs/CODEMAPS/ — Generated Documentation

| File | Purpose |
| --- | --- |
| `INDEX.md` | Orientation, invariants, navigation to other maps, freshness policy. |
| `ARCHITECTURE.md` | Layer diagram, screen state machine, combat loop, phases, CPU design, rendering, events, data flow, build/test commands. |
| `MODULES.md` | Per-module purpose/location/key files/dependencies/exports + cross-module dependency graph. |
| `FILES.md` | This file: directory tree with per-file purpose, line count and exports. |

## Validation performed for this map

- Every path listed above was read from the working tree on 2026-11-30.
- Line counts taken from `wc -l` on all application and test sources.
- Internal codemap links point to files in this directory and to existing anchors in sibling maps.
- Import relationships were verified by reading every `src/**` file; no module was inferred from names alone.

## Related Maps

- [INDEX.md](INDEX.md) — navigation
- [ARCHITECTURE.md](ARCHITECTURE.md) — architecture
- [MODULES.md](MODULES.md) — module APIs
