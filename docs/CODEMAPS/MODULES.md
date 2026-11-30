# Module Codemap

**Last Updated:** 2026-11-30
**Scope:** Every module under `src/`, organized by layer. Dependencies are derived from static imports; "Exports" lists the public API consumed elsewhere in the repo.

## Module Inventory

| Layer | Modules | Phaser-dependent? |
| --- | --- | --- |
| UI | `App`, `components/*` | No (except via `createBattle`) |
| Services | `bus`, `audio`, `control`, `storage` | No |
| Data / Types | `data/fighters`, `data/arenas`, `types/game` | No |
| Pure simulation | `game/Fighter`, `game/geometry`, `game/feel`, `game/cameraRig`, `game/states`, `game/CpuBrain` | No |
| Phaser runtime | `game/createGame`, `game/BattleScene`, `game/FighterRig`, `game/ArenaBuilder`, `game/Effects`, `game/textures` | Yes |

---

## UI Layer (React)

### App — root screen router

**Purpose:** Owns all top-level state (`screen`, `settings`, `record`, `config`, `selectStep`, `result`, `settingsOpen`, `battleKey`) and implements the menu flow and match lifecycle.
**Location:** `src/App.tsx`
**Key Files:** `App.tsx` (272 lines)

**Dependencies:** `types/game`, `services/storage`, `services/audio`, `data/fighters`, all 8 screen components.
**Exports:** `default App()` — the root component mounted by `main.tsx`.

**Notable internals:**
- `FALLBACK_CONFIG` — Kaze vs Helios, Dojo, Normal, Battle.
- `initialConfig()` — validates and rehydrates the last match.
- `handleResult()` — folds a `MatchResult` into `RecordData` and saves it.
- `pickPlayer()` / `pickCpu()` / `randomCpu()` — fighter draft logic with duplicate prevention.
- `startMatch()` — saves config and bumps `battleKey` to force a fresh Phaser game.

**Usage:** `createRoot(root).render(<App />)` in `src/main.tsx`.

### TitleScreen

**Purpose:** Title splash with ENTER THE ARENA / How to Play / Settings actions and the local record strip.
**Location:** `src/components/TitleScreen.tsx`
**Dependencies:** `services/storage` (`RecordData` type), `lucide-react`.
**Exports:** `TitleScreen({ onPlay, onHowTo, onSettings, record })`.

### ModeSelect

**Purpose:** Step 01 screen: CPU BATTLE or TRAINING.
**Location:** `src/components/ModeSelect.tsx`
**Dependencies:** `lucide-react` only (pure presentational).
**Exports:** `ModeSelect({ onBattle, onTraining, onBack })`.

### FighterSelect

**Purpose:** Step 02/03 roster draft. Renders all 7 fighters with stats, epithet, special name and portrait; CPU step disables the player's pick and offers "Surprise me".
**Location:** `src/components/FighterSelect.tsx`
**Dependencies:** `data/fighters` (`FIGHTER_LIST`, `FIGHTERS`), `types/game`, `components/FighterPortrait`, `lucide-react`.
**Exports:** `FighterSelect({ step, playerId, cpuId, onChoosePlayer, onChooseCpu, onRandomCpu, onBack })`. Internal helper `StatBar`.

### ArenaSelect

**Purpose:** Step 04 setup: arena choice (with inline SVG previews) and CPU difficulty, matchup pill, versus card and FIGHT!/START TRAINING button.
**Location:** `src/components/ArenaSelect.tsx`
**Dependencies:** `data/arenas` (`ARENA_LIST`), `data/fighters` (`FIGHTERS`), `types/game`, `FighterPortrait`, `lucide-react`.
**Exports:** `ArenaSelect({ config, onArena, onDifficulty, onStart, onBack })`. Internal components `DojoPreview`, `CapitalPreview`.

### BattleScreen

**Purpose:** Bridges React and Phaser. Mounts the Phaser game, renders the HUD, pause overlay, touch controls and control-strip; handles pause/resume/quit/restart and relays results.
**Location:** `src/components/BattleScreen.tsx`
**Dependencies:** `game/createGame`, `services/control`, `services/bus`, `services/audio`, `components/Hud`, `components/TouchControls`, `lucide-react`.
**Exports:** `BattleScreen({ config, settings, onSettings, onResult, onQuit, onRestart })`.

**Contract details:**
- `useEffect([config])` calls `createBattle(host, config, settingsRef.current)`; cleanup calls `resetTouchInput()` and `game.destroy(true)`.
- `useEffect([])` subscribes to `bus` events `result` and `pauseRequest` (refs keep latest callbacks without resubscribing).
- `useEffect([paused])` calls `battleControl.pause?.()` / `.resume?.()`.
- `useCoarsePointer()` uses `matchMedia("(pointer: coarse)")` to decide between touch pad and keyboard strip.

### ResultScreen

**Purpose:** Victory/defeat screen with portraits, round score, difficulty, best combo, match time, perfect flag and rematch/change/menu actions.
**Location:** `src/components/ResultScreen.tsx`
**Dependencies:** `data/arenas`, `data/fighters`, `types/game` (`MatchResult`), `FighterPortrait`, `lucide-react`.
**Exports:** `ResultScreen({ result, onRematch, onChange, onMenu })`.

### HowToPlay

**Purpose:** Static "field manual" with control list and rules/explanation cards.
**Location:** `src/components/HowToPlay.tsx`
**Dependencies:** `lucide-react` only.
**Exports:** `HowToPlay({ onBack })`. The `KEYS` table is the canonical control reference shown in-app.

### SettingsPanel

**Purpose:** Modal overlay for the three settings toggles and local-record display/reset.
**Location:** `src/components/SettingsPanel.tsx`
**Dependencies:** `types/game` (`Settings`), `services/storage` (`RecordData`), `lucide-react`.
**Exports:** `SettingsPanel({ settings, record, onChange, onResetRecord, onClose })`. Internal `Toggle` helper.

### Hud

**Purpose:** Renders the in-battle HUD entirely from `BattleSnapshot` events: HP bars, energy meter, round pips, timer, banners, super announcement, combo counter.
**Location:** `src/components/Hud.tsx`
**Dependencies:** `types/game`, `data/fighters`, `services/bus` (`bus.on("snapshot")`), `lucide-react`.
**Exports:** `Hud({ config })`. Internal helpers `RoundPips`, `FighterPanel`.
**Note:** Subscribes with `bus.on("snapshot", setSnap)` and relies on the returned unsubscribe function from the effect.

### TouchControls

**Purpose:** Landscape D-pad + attack cluster. Pointer down/up/cancel set bits in the shared `touchInput` object.
**Location:** `src/components/TouchControls.tsx`
**Dependencies:** `services/bus` (`setTouchInput`, `resetTouchInput`, `InputState`), `lucide-react`.
**Exports:** `TouchControls()`. Internal `usePress(key)` returns pointer handlers with `preventDefault`, pointer capture and context-menu suppression.

### FighterPortrait

**Purpose:** Pure SVG portrait (radial background, shoulders, head, hair variant, accessory variant, eyes, accent slashes) derived from `FighterDef.colors/build/accessory`.
**Location:** `src/components/FighterPortrait.tsx`
**Dependencies:** `types/game` (`FighterDef`) only — no Phaser, no image assets.
**Exports:** `FighterPortrait({ def, size = 96, dim = false })`.
**Note:** The root `<svg>` carries `data-accessory={def.accessory}`, which E2E tests assert on.

---

## Service Layer (bridges)

### bus — typed events + shared input

**Purpose:** Decouple React and Phaser. Provides a typed pub/sub bus and a shared mutable `InputState` for touch input.
**Location:** `src/services/bus.ts`
**Key Files:** `bus.ts` (79 lines)

**Dependencies:** `types/game` (`BattleSnapshot`, `MatchResult` types only).
**Exports:**
- `bus` — `Bus` instance with `on(event, handler): () => void`, `emit(event, payload)`, `clear()`.
- `EventMap` events: `snapshot`, `result`, `ready`, `pauseRequest`.
- `InputState` — `{ left, right, up, down, punch, kick, special, grab, super }`.
- `blankInput()` — fresh all-false input.
- `touchInput` — the shared mutable object read by `BattleScene.readPlayerInput()`.
- `setTouchInput(key, pressed)`, `resetTouchInput()`.

**Usage Example:**
```ts
import { bus, blankInput, setTouchInput } from "./services/bus";
const off = bus.on("snapshot", (snap) => console.log(snap.timer));
setTouchInput("punch", true);
off();
```

### audio — Web Audio synthesis engine

**Purpose:** Generate every sound at runtime with oscillators + a noise buffer; no audio files. Includes a 16-step arcade music loop.
**Location:** `src/services/audio.ts`
**Key Files:** `audio.ts` (195 lines)

**Dependencies:** Browser Web Audio API only.
**Exports:** `audio` — singleton `AudioEngine` with:
- Lifecycle: `unlock()`, `configure(sfx, music)`, `startMusic()`, `stopMusic()`.
- UI: `ui()`, `confirm()`, `back()`.
- Combat: `whiff()`, `punch()`, `kick()`, `hit(heavy?)`, `block()`, `special()`, `superFlash()`, `ko()`, `gong()`, `countdown(final?)`.

**Details:** `unlock()` lazily creates `AudioContext` (with webkit fallback) and `master → sfxBus / musicBus` gain graph. `configure()` ramps bus gains with `setTargetAtTime`. Music is a `setInterval` at 190 ms per 16th step.

**Usage Example:**
```ts
import { audio } from "./services/audio";
audio.unlock();
audio.configure(settings.sfx, settings.music);
if (settings.music) audio.startMusic();
```

### control — imperative battle hooks

**Purpose:** Tiny mutable object holding optional pause/resume callbacks installed by the live Phaser scene and called by React.
**Location:** `src/services/control.ts`
**Key Files:** `control.ts` (5 lines)

**Dependencies:** None.
**Exports:** `battleControl: { pause?: () => void; resume?: () => void }`.

**Usage Example:**
```ts
import { battleControl } from "./services/control";
if (paused) battleControl.pause?.();
```

### storage — validated LocalStorage

**Purpose:** Persist settings, local record and last match, treating all stored values as untrusted input.
**Location:** `src/services/storage.ts`
**Key Files:** `storage.ts` (127 lines)

**Dependencies:** `data/arenas`, `data/fighters`, `types/game`.
**Exports:**
- `DEFAULT_SETTINGS`, `DEFAULT_RECORD`, `RecordData`.
- `loadSettings()`, `saveSettings(settings)`.
- `loadRecord()`, `saveRecord(data)`.
- `saveLastMatch(config)`, `loadLastMatch(): MatchConfig | null`.

**Storage keys:** `anime-clash.settings.v1`, `anime-clash.record.v1`, `anime-clash.last-match.v1`.
**Details:** `read<T>(key, fallback, isValid)` wraps `JSON.parse` in try/catch and applies type guards (`isSettings`, `isRecordData`, `isMatchConfig`) that validate fighter/arena/difficulty ids against the data tables. `write()` swallows quota/availability errors.

---

## Data & Type Layer

### types/game — shared contracts

**Purpose:** Single source of truth for all types crossing the React/Phaser boundary.
**Location:** `src/types/game.ts`
**Dependencies:** None.
**Exports:**
- IDs: `FighterId` (7), `ArenaId` (2), `Difficulty` (3), `FighterSlot`, `AttackId`.
- Definitions: `AttackDef`, `FighterBuild`, `FighterColors`, `FighterDef`, `ArenaDef`.
- Runtime state: `MatchConfig`, `Settings`, `FighterHudState`, `BattlePhase`, `BattleSnapshot`, `MatchResult`.

`AttackDef` encodes the fighting-game frame data: `startup/active/recovery`, damage, hitstun/blockstun, knockback, energy gain/cost, cooldown, reach, hitbox `y/w/h`, `delivery` (`melee | projectile | rush | beam`), `unblockable`, `projectileSpeed`, `hits`, `launch`.

### data/fighters — fighter roster & derived stats

**Purpose:** All 7 fighters with colours, build parameters, palette, stats, accessory, bio and four attacks each; derived stat curves.
**Location:** `src/data/fighters.ts` (816 lines — largest data file)
**Dependencies:** `types/game` only.
**Exports:**
- `FIGHTERS: Record<FighterId, FighterDef>` — kaze, helios, zuri, shiro, kai, riko, sango.
- `FIGHTER_LIST: FighterDef[]` (roster order), `FIGHTER_IDS: FighterId[]`.
- `maxHealthFor(def)` → `100 + (stats.health - 8) × 4`.
- `walkSpeedFor(def)` → `190 + stats.speed × 11`.
- `powerScaleFor(def)` → `0.86 + stats.power × 0.028`.

Roster archetypes: Nimble (Kaze), Heavy (Helios), Brawler (Zuri), Swordsman (Shiro), Striker (Kai), Elastic (Riko), Ronin (Sango). The internal `attack()` factory applies defaults so each fighter only overrides what differs.

### data/arenas — arena definitions

**Purpose:** Arena metadata and world dimensions.
**Location:** `src/data/arenas.ts`
**Dependencies:** `types/game`.
**Exports:**
- `ARENAS: Record<ArenaId, ArenaDef>` — `dojo` (floorY 596) and `capital` (floorY 592); both bounds `[120, 1160]`.
- `ARENA_LIST: ArenaDef[]`.
- `WORLD_WIDTH = 1280`, `WORLD_HEIGHT = 720`.

---

## Pure Simulation (renderer-independent)

### game/Fighter — combat FSM

**Purpose:** The authoritative combat rules: movement, jumps, blocking, attacks, hit detection, damage, stun, meter and round reset. No Phaser import.
**Location:** `src/game/Fighter.ts` (479 lines)
**Dependencies:** `types/game`, `data/fighters` (derived stats), `services/bus` (`InputState`, `blankInput`), `game/states`, `game/geometry`.
**Exports:**
- `class Fighter` with public `def`, `isPlayer`, `hooks`, `x/y/vx/vy`, `grounded`, `facing`, `hp/maxHp/energy`, `state/stateTime`, `attack`, `stunUntil`; getters `damageScale`, `walkSpeed`, `isAttacking`, `stunned`; methods `isReady(id)`, `canAct()`, `resetForRound(x, facing)`, `step(dtMs, input, opponent)`, `hitboxFor(def)`, `hurtbox()`, `receiveHit(def, attacker, powerScale, fromProjectile?, damageOverride?)`, `knockDown()`, `setVictory()`, `setDefeat()`, `energyRatio()`; static `separate(a, b)`; `boundsForPush`.
- `interface FighterHooks` — `onWhiff`, `onLand`, `onProjectile`, `onSuperStart`, `onHit` (implemented by `BattleScene`).
- `interface Hurtbox`.

**Constants:** `GRAVITY = 2700`, `JUMP_VELOCITY = -940`, `PUSHBOX = 46`, `STUN_HIT = 300`; 130 ms input buffer.

**Usage Example (as in `tests/combat-sim.mjs`):**
```ts
const f = new Fighter(FIGHTERS.kaze, { x: 400, facing: 1, floorY: 596,
  bounds: [120, 1160], isPlayer: true, hooks });
f.step(1000 / 60, { ...blankInput(), punch: true }, opponent);
```

### game/geometry — AABB helpers

**Purpose:** Renderer-independent geometry used for melee/rush hit detection.
**Location:** `src/game/geometry.ts`
**Dependencies:** None.
**Exports:** `clamp(value, min, max)`, `boxesOverlap(a, b)`, `interface Box`.

### game/feel — impact feedback math

**Purpose:** Pure tier/hitstop/trauma/shake functions. Nothing here mutates simulation state.
**Location:** `src/game/feel.ts`
**Dependencies:** None.
**Exports:** `JuiceTier` (`small | medium | large`), `tierForHit(damage, heavy, blocked)`, `hitStopFor(tier)`, `traumaFor(tier)`, `combineHitStop(current, incoming)`, `decayTrauma(trauma, realDeltaMs, decayPerSecond?)`, `shakeOffset(trauma, timeMs, strength?)`.

### game/cameraRig — auto-framing math

**Purpose:** Pure camera math; the arena is fixed 1280×720, camera zooms in as fighters close.
**Location:** `src/game/cameraRig.ts`
**Dependencies:** None.
**Exports:** `VIEW_W`, `VIEW_H`, `MAX_ZOOM = 1.35`, `frameTargets(x1, x2)`, `clampScroll(centerX, zoom)`, `smoothFactor(rate, deltaMs)`.
**Note:** `PADDING = 520` world pixels of breathing room; framing never leaves the arena.

### game/states — FSM & pose types

**Purpose:** Shared state vocabulary between `Fighter` (simulation) and `FighterRig` (rendering).
**Location:** `src/game/states.ts`
**Dependencies:** `types/game` (`AttackId` type).
**Exports:** `FighterState`, `AttackProgress`, `Pose`, `NEUTRAL_POSE`.

### game/CpuBrain — AI decision maker

**Purpose:** Produces an `InputState` for the CPU from difficulty tuning and world observations; only presses human-pressable buttons.
**Location:** `src/game/CpuBrain.ts`
**Dependencies:** `types/game` (`Difficulty`), `services/bus` (`blankInput`, `InputState`), `game/Fighter` (type only).
**Exports:** `class CpuBrain` with `constructor(difficulty)` and `update(now, self, opponent): InputState`. Internal `TUNING` table and `decide()` / `pressAttack()`.

---

## Phaser Runtime

### game/createGame — Phaser bootstrap

**Purpose:** Creates and configures the `Phaser.Game`, injects match/settings into the scene registry.
**Location:** `src/game/createGame.ts`
**Dependencies:** `phaser`, `game/BattleScene`, `types/game`.
**Exports:** `createBattle(container, match, settings): Phaser.Game`.

**Config:** `Phaser.AUTO`, 1280×720, `Scale.FIT` + `CENTER_BOTH`, antialias, high-performance, `audio.noAudio = true`, scene list `[BattleScene]`; registry keys `match` and `settings`.

### game/BattleScene — orchestrator

**Purpose:** The single Phaser scene. Owns both fighters, the rigs, CPU brain, effects, arena view, phase machine, projectiles, camera, hitstop and event emission.
**Location:** `src/game/BattleScene.ts` (609 lines — largest code file)
**Scene key:** `"Battle"`
**Dependencies:** `phaser`, `data/arenas`, `data/fighters`, `types/game`, all pure-simulation modules, all Phaser-runtime modules, `services/bus`, `services/audio`, `services/control`.
**Exports:** `class BattleScene extends Phaser.Scene` — lifecycle `create()`, `update(_time, delta)`.

**Key private methods:** `bindInput()`, `readPlayerInput()`, `beginRound(first)`, `simulate(dt)`, `endRound()`, `beginMatchEnd()`, `sendResult()`, `registerHit(...)`, `startCinematic(f, def)`, `spawnProjectile(owner, def)`, `updateProjectiles(dt)`, `renderRigs()`, `rigFrame(f)`, `updateCamera(dt)`, `emitSnapshot(force)`.

**Lifecycle care:** installs `battleControl.pause/resume` with ScenePlugin null-guards; clears them on `SHUTDOWN`/`DESTROY` along with projectile containers — this is why quit→restart works (E2E-tested).

### game/FighterRig — procedural character renderer

**Purpose:** Builds a fighter out of Phaser shapes and poses it every rendered frame from a `RigFrame`. No sprite sheets.
**Location:** `src/game/FighterRig.ts` (708 lines)
**Dependencies:** `phaser`, `types/game` (`FighterDef`), `game/states` (`FighterState`, `Pose`, `NEUTRAL_POSE`).
**Exports:** `class FighterRig` — `container`, `setFacing(dir)`, `setEnergy(ratio)`, `flash(now)`, `update(frame, now)`, `squash(heavy, reducedMotion?)`, `destroy()`, `getFacing()`; `interface RigFrame`.

**Details:** limb containers (arms/legs), head with 6 hair variants, 7 accessory variants (scarf, cape, bands, sword, headband, goggles, trisword), aura tied to meter, dynamic cloth via `drawCloth()`, `targetPose()` per FSM state and `attackPose()` per attack phase. Squash visual-only — never touches the FSM or hurtbox.

### game/ArenaBuilder — procedural arena renderer

**Purpose:** Draws both arenas with layered `Graphics`, parallax and ambient particles.
**Location:** `src/game/ArenaBuilder.ts` (347 lines)
**Dependencies:** `phaser`, `types/game` (`ArenaDef`), `data/arenas` (`WORLD_WIDTH`, `WORLD_HEIGHT`).
**Exports:** `buildArena(scene, arena): ArenaView` (`ArenaView = { update(midX, time), destroy() }`).

**Details:** depth layers far=1, floor=2, mid=3, ambient=4, vignette=5. Dojo: night sky, moon, mountains, pagoda, torii gate, lanterns, bamboo, falling petals. Capital: fire horizon, broken moon, skyline, leaning tower, ruins, embers. Parallax offsets −26px (far) / −54px (mid) at screen edges.

### game/Effects — impact feedback

**Purpose:** Pooled particle emitters and camera effects for confirmed hits and super cinematics.
**Location:** `src/game/Effects.ts`
**Dependencies:** `phaser`.
**Exports:** `class Effects` with `setReducedMotion(value)`, `hit(x,y,color,heavy)`, `block(x,y)`, `dust(x,y)`, `trail(x,y,color)`, `burst(x,y,color,count?)`, `ring(x,y,color,radius?,duration?)`, `popDamage(x,y,amount,color,heavy)`, `shake(intensity?,duration?)`, `flash(color?,duration?,alpha?)`; `toInt(hex)`.

### game/textures — runtime texture generation

**Purpose:** Generate the five tiny particle textures so no image files are required.
**Location:** `src/game/textures.ts`
**Dependencies:** `phaser`.
**Exports:** `ensureTextures(scene): void` — idempotent via `scene.textures.exists("spark")`; creates `spark`, `dot`, `glow`, `petal`, `shard`.

---

## Cross-Module Dependency Graph

```
main.tsx
 ├── App.tsx
 │    ├── types/game
 │    ├── services/{storage, audio}
 │    ├── data/fighters
 │    └── components/*
 │         ├── TitleScreen ───────────── services/storage (type)
 │         ├── ModeSelect  ───────────── (none)
 │         ├── FighterSelect ─────────── data/fighters, FighterPortrait
 │         ├── ArenaSelect ───────────── data/{fighters, arenas}, FighterPortrait
 │         ├── ResultScreen ──────────── data/{fighters, arenas}, FighterPortrait
 │         ├── HowToPlay ─────────────── (none)
 │         ├── SettingsPanel ─────────── types/game, services/storage (type)
 │         └── BattleScreen
 │              ├── game/createGame ─── phase ──▶ BattleScene
 │              ├── services/{bus, control, audio}
 │              ├── components/Hud ───── services/bus (snapshot)
 │              └── components/TouchControls ─ services/bus (touch input)
 │
 └── styles/global.css

BattleScene ──┬── data/{fighters, arenas}, types/game
              ├── Fighter ─────── data/fighters, bus (InputState), states, geometry
              ├── FighterRig ──── states
              ├── ArenaBuilder ── data/arenas
              ├── Effects, textures
              ├── feel, cameraRig (pure math)
              ├── CpuBrain ────── Fighter (type), bus (InputState)
              └── bus (events), audio, control

storage ── data/{fighters, arenas}, types/game
bus ────── types/game (types only)
audio ──── (no repo imports)
control ── (no repo imports)
FighterPortrait ── types/game (no repo imports beyond types)
```

## Related Maps

- [INDEX.md](INDEX.md) — navigation
- [ARCHITECTURE.md](ARCHITECTURE.md) — layers, data flow, event contracts
- [FILES.md](FILES.md) — per-file index
