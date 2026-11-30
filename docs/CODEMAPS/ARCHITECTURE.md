# Architecture Codemap

**Last Updated:** 2026-11-30
**Entry Points:** `index.html`, `src/main.tsx`, `src/App.tsx`, `src/game/createGame.ts`
**Scope:** Browser-only single-page application; no backend, no database, no network API.

## System Overview

ANIME CLASH is a client-side fighting game split into two halves that meet at `BattleScreen.tsx`:

- a **React UI shell** that owns all menus, the HUD, settings and persistence; and
- a **Phaser game** that owns the fixed-step combat simulation, procedural rendering and feedback effects.

The two halves are deliberately decoupled: React never reaches into Phaser objects, and Phaser never renders React state. Instead, they exchange typed events, a shared input-state object, and two imperative pause/resume callbacks.

## Layer Diagram

```
┌──────────────────────────────────────────────────────────────────────┐
│  BROWSER                                                             │
│  index.html  (#root)  +  Fontsource CSS (Anton + Inter Variable)     │
└───────────────────────────────┬──────────────────────────────────────┘
                                │ src/main.tsx (createRoot)
                                ▼
┌──────────────────────────────────────────────────────────────────────┐
│  REACT UI LAYER                                                      │
│                                                                      │
│   App.tsx — screen router + match config + record/settings state     │
│     ├── TitleScreen        ├── FighterSelect     ├── BattleScreen    │
│     ├── ModeSelect         ├── ArenaSelect       ├── ResultScreen    │
│     ├── HowToPlay          └── SettingsPanel     └── Hud / TouchControls
│                                                                      │
│   data/ — FIGHTERS, ARENAS (single source of truth for UI + game)    │
│   types/game.ts — shared contracts for both halves                  │
└──────────────┬───────────────────────────────┬───────────────────────┘
               │ props / callbacks             │ services/* bridges
               │                               ▼
               │                  ┌───────────────────────────────────┐
               │                  │  SERVICE BRIDGES                  │
               │                  │  bus.ts       typed events + input │
               │                  │  control.ts   pause/resume hooks   │
               │                  │  audio.ts     Web Audio synth      │
               │                  │  storage.ts   validated localStorage
               │                  └───────────────┬───────────────────┘
               │                                  │ createBattle()
               ▼                                  ▼
┌──────────────────────────────────────────────────────────────────────┐
│  PHASER LAYER                                                        │
│                                                                      │
│   game/createGame.ts  →  Phaser.Game (1280×720, FIT, noAudio)        │
│                              │ registry: { match, settings }         │
│                              ▼                                      │
│                     game/BattleScene.ts (scene key "Battle")         │
│                       │  fixed 60 Hz accumulator loop                │
│       ┌───────────────┼────────────────────┬──────────────────┐      │
│       ▼               ▼                    ▼                  ▼      │
│  Pure simulation  Phaser rendering   Procedural content  CPU brain   │
│  Fighter          FighterRig          ArenaBuilder         CpuBrain   │
│  geometry         Effects             textures                       │
│  feel             cameraRig(consumer)                                │
│  states                                                              │
└──────────────────────────────────────────────────────────────────────┘
```

**Key split:** `Fighter.ts` models health, movement, hitboxes, stun, energy and FSM transitions with plain numbers and `InputState`. `BattleScene.ts` feeds it inputs at a fixed 60 Hz and translates its state into visuals through `FighterRig`, `ArenaBuilder`, `Effects` and `cameraRig`.

## Screen State Machine

`App.tsx` owns the screen state (`type Screen`). Every screen is rendered conditionally; `BattleScreen` is remounted via an incrementing `battleKey` for restart/rematch.

```
                    ┌──────────────────────────────────────────┐
                    │                                          │
                    ▼                                          │
                [title] ──onPlay──▶ [mode] ──onBattle/──▶ [select:player]
                   │                   │                       │
              onHowTo│              onTraining                  │ onChoosePlayer
                   ▼                   └──────────┐             ▼
               [howto]                            └────▶ [select:cpu]
                   │                                      │  │
                 onBack                          onChooseCpu│  │onRandomCpu
                   │                                       ▼  ▼
                   └───────────────▶ [title]        [arena] ◀──┘
                                                       │ onStart
                                                       ▼
                                                  [battle]
                                            ┌──────────┼──────────┐
                                      onQuit│          │          │onResult
                                            ▼    onRestart        ▼
                                        [title]          │     [result]
                                                         │     ├─onRematch──▶ [battle]
                                                         └────┤─onChange───▶ [select:player]
                                                              └─onMenu────▶ [title]
```

`SettingsPanel` is an overlay independent of the screen state (`settingsOpen` boolean). `select` uses a nested `selectStep: "player" | "cpu"` so the same `FighterSelect` component renders both draft steps; `App.pickPlayer()` prevents the CPU from being the same fighter as the player, and `App.randomCpu()` picks from the remaining six.

## Match Configuration & Persistence

`MatchConfig` (`types/game.ts`) = `{ playerId, cpuId, arenaId, difficulty, mode }`.

- `App.initialConfig()` rehydrates the last match from `storage.loadLastMatch()` with a validated fallback (`FALLBACK_CONFIG`: Kaze vs Helios, Dojo, Normal, Battle).
- `storage.saveLastMatch()` writes on `startMatch()`.
- `Settings` (sfx / music / reducedMotion) and `RecordData` (matches / wins / losses / bestCombo / roundsWon) are saved via `storage.saveSettings()` / `saveRecord()`.
- All localStorage reads are validated with type guards because storage is user-writable; corrupt saves fall back to defaults instead of injecting arbitrary values into React state (covered by `tests/e2e/flow.spec.ts`).

## Combat Loop

`BattleScene.update()` runs each rendered frame:

```
update(time, delta)
  ├─ delta clamped to 50 ms
  ├─ ESC / P JustDown → bus.emit("pauseRequest")
  ├─ if hitstop > 0      → freeze simulation, renderRigs(), return
  ├─ if superFreeze > 0  → cinematic freeze, renderRigs(), emitSnapshot(), return
  ├─ accumulator += dt; while (accumulator >= 1000/60 && guard < 6):
  │     simulate(1000/60)                       ← fixed-step rules
  │  └─ if guard >= 6: drop backlog (spiral-of-death guard)
  ├─ renderRigs()        ← pose visuals from fighter state
  ├─ updateCamera(dt)    ← auto-framing + parallax
  └─ emitSnapshot(false) ← throttled to ~55 ms
```

`simulate(dt)` sequence:

1. Read player input from keyboard keys + `touchInput`; read CPU input from `CpuBrain.update()` unless in training mode (dummy = blank input).
2. `player.step(dt, ...)`, `cpu.step(dt, ...)`, `Fighter.separate(...)` (pushbox resolution).
3. `updateProjectiles(dt)` — move, trail, rectangle-vs-hurtbox collision, expiry after 2400 ms or off-screen.
4. Advance the round phase machine.

### Round / Match Phases

| Phase | Duration / exit | Behaviour |
| --- | --- | --- |
| `intro` | "FIGHT!" banner at 700 ms; fight at 1250 ms | Fighters reset; no gameplay input |
| `fight` | until KO, timeout (60 s) or health lead | Full simulation; timer decrements |
| `roundEnd` | 2600 ms | Banner (K.O. / TIME UP / DRAW); hitstop 120 ms; next round or match end |
| `matchEnd` | result emitted at 1500 ms | Victory/defeat poses; `bus.emit("result", MatchResult)` once |

Best-of-three: first to two round wins takes the match; draws replay the round. `registerHit()` computes combo counts and `maxCombo`; `playerTookDamage` drives the "PERFECT" flag in the result.

### Fighter FSM (`Fighter.ts`)

`FighterState`: `idle | walk | jump | crouch | block | attack | hit | knockdown | victory | defeat`.

- **Input buffering:** button presses are buffered for 130 ms; `consume()` clears on use. Priority: super (needs 100 energy) → special (cooldown) → punch → kick → grab (separate cooldown).
- **Attack phases:** `startup → active → recovery` from `AttackDef` (ms). Melee/rush attacks test `boxesOverlap(hitbox, hurtbox)` during active frames; projectile/beam attacks call `hooks.onProjectile` once at active start.
- **Multi-hit:** `AttackDef.hits` limits hits; `canHitNow()` spaces them across the active window.
- **Defence:** holding away from the opponent while threatened (or already blocking) enters `block`; blocked damage is 14% chip and applies blockstun; grabs and supers (`unblockable`) ignore guard.
- **Meter:** attacker gains `energyGain + damage×0.3` on hit, defender gains `damage×0.45`; blocked hits grant small meter to both. Super costs 100.
- **Physics:** gravity 2700 px/s², jump −940 px/s, x clamped to arena `bounds`, pushbox separation of 50 px between fighters.

## CPU Design (`CpuBrain.ts`)

`TUNING[difficulty]` varies reaction time, jitter, block chance, aggression, special/super chance, attack gap, punish and anti-air probability:

| Difficulty | Reaction | Block | Aggression | Punish | Anti-air |
| --- | --- | --- | --- | --- | --- |
| Easy | 520 ms | 0.26 | 0.42 | 0 | 0 |
| Normal | 290 ms | 0.62 | 0.65 | 0.35 | 0.3 |
| Hard | 155 ms | 0.89 | 0.82 | 0.78 | 0.7 |

`decide()` priority: defend → anti-air → punish recovery → cash out super → zoning special → close distance → neutral/point-blank mix-up. The CPU only ever emits the same `InputState` buttons a human can press — difficulty changes behaviour, not damage or speed.

## Rendering Pipeline

| Concern | Module | Notes |
| --- | --- | --- |
| Character visuals | `game/FighterRig.ts` | Procedural limb rig posed per rendered frame from a `RigFrame`; `targetPose()` returns a `Pose` per FSM state and attack phase; hair/accessory variants from `FighterDef.build/accessory`. |
| Arena | `game/ArenaBuilder.ts` | Draws far/mid/floor/ambient depth layers with `Graphics`, parallax scroll from midpoint, particle emitters (petals for Dojo, embers for Capital). |
| Impact FX | `game/Effects.ts` | Pooled spark/smoke/shard emitters, rings, floating damage numbers, camera shake and flash; respects reduced motion. |
| Feedback math | `game/feel.ts` | Pure tier/hitstop/trauma/shake functions. Overlapping hits extend hitstop via `Math.max`, never sum. |
| Camera | `game/cameraRig.ts` (math) + `BattleScene.updateCamera()` | Zooms 1→1.35 as fighters close; clamps scroll to the 1280×720 arena; exponential smoothing is frame-rate independent; cinematics temporarily hand control to a zoom tween. |
| Particle textures | `game/textures.ts` | Generates `spark`, `dot`, `glow`, `petal`, `shard` textures at runtime — no image files. |
| Audio | `services/audio.ts` | Singleton `AudioEngine`: oscillators + noise buffer for UI/impact sounds and a 16-step arcade music loop; unlocked on first pointer/key input. Phaser audio is disabled (`noAudio: true`). |

## Event Contracts

`services/bus.ts` defines a typed bus (`EventMap`) plus the shared touch input object:

| Event | Payload | Producer | Consumer |
| --- | --- | --- | --- |
| `snapshot` | `BattleSnapshot` (~18 Hz, forced on key moments) | `BattleScene.emitSnapshot()` | `Hud.tsx` (`setSnap`) |
| `result` | `MatchResult` (once at match end, 1500 ms) | `BattleScene.sendResult()` | `BattleScreen.tsx` → `App.handleResult()` |
| `pauseRequest` | `void` | `BattleScene.update()` on ESC/P | `BattleScreen.tsx` → `setPaused(true)` |
| `ready` | `void` | declared in `EventMap` | reserved; no runtime producer/consumer found |

Additional bridges:

- **`touchInput` / `setTouchInput()` / `resetTouchInput()`** — `TouchControls.tsx` writes pointer state; `BattleScene.readPlayerInput()` ORs it with keyboard state; `BattleScreen` resets it on unmount and `TouchControls` resets on mount.
- **`battleControl` (`services/control.ts`)** — `BattleScene.create()` installs `pause`/`resume` closures with ScenePlugin guards for destroyed scenes; `BattleScreen` calls them from a `useEffect` on the `paused` flag, and unmount cleanup clears the handlers via scene `SHUTDOWN`/`DESTROY` events.

`BattleSnapshot` (`types/game.ts`) carries phase, timer, round wins, both fighters' HP/maxHP/energy/wins/state, banner, combo, announcement and round number — the HUD renders entirely from this.

## Data Flow

```
User clicks menu
   │  React state: screen / config / settings / record
   ▼
BattleScreen mounts
   │  createBattle(host, config, settings)
   ▼
Phaser.Game ← registry { match, settings }
   │  BattleScene.create(): ARENAS + FIGHTERS definitions → Fighter + FighterRig + ArenaBuilder
   ▼
Fixed-step simulate()
   │  keyboard + touchInput + CpuBrain  →  Fighter.step()  →  hits / projectiles / rounds
   ▼
Events + visuals
   ├─ bus "snapshot"  → Hud (React)     → HP bars, timer, banners, combo counter
   ├─ bus "result"    → BattleScreen    → App.handleResult() → record saved → ResultScreen
   └─ rigs / camera / effects / audio   → canvas
```

## Build, Test & Verify

| Command | What it does |
| --- | --- |
| `npm run dev` | Vite dev server on port 5173 |
| `npm run build` | `tsc -b` (strict, project references) + `vite build` into `dist/`; Phaser split into its own chunk via `manualChunks` |
| `npm run preview` | Serves the production build (Playwright uses port 4173) |
| `npm test` | `node tests/combat-sim.mjs` — 20 headless rule checks using Vite `ssrLoadModule` on `Fighter.ts`, `fighters.ts`, `feel.ts`, `cameraRig.ts` |
| `npm run test:e2e` | Playwright (Chromium): menu→battle flow, quit/remount, corrupt-save fallback, touch layout, portrait accessory |

**Deployment:** `embarko.json` holds the Embarko app id; the game is hosted at `https://anime-clash-crossover-arena.embarko.app/`. Vite uses `base: "./"` so the bundle works from a subpath.

## Known Surface Notes

- `index.html` references `./favicon.svg`, but no favicon file exists in the repository root (observed 2026-11-30; browsers silently 404 it).
- `services/control.ts` exports a mutable object with optional methods rather than a class; handlers are installed/cleared per scene lifecycle.
- `.agents/` and `skills-lock.json` are git-ignored tooling artifacts and are not part of the application architecture.

## Related Maps

- [INDEX.md](INDEX.md) — orientation and navigation
- [MODULES.md](MODULES.md) — module APIs and dependencies
- [FILES.md](FILES.md) — per-file purposes
