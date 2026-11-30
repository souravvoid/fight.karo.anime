# Codemap Index — ANIME CLASH: CROSSOVER ARENA

**Last Updated:** 2026-11-30
**Repository:** `anime-clash-crossover-arena` (v0.1.0)
**Stack:** React 19 + TypeScript + Vite 8 (UI shell) · Phaser 3.90 (combat + rendering) · Web Audio API (synthesis) · LocalStorage (persistence)

This directory contains architecture maps generated from the source tree at `src/`. Each map is derived from the actual imports, exports and file layout — not from prose descriptions.

## Maps

| Map | Purpose | Contents |
| --- | --- | --- |
| [ARCHITECTURE.md](ARCHITECTURE.md) | High-level system overview | Layer diagram, screen state machine, combat loop, data flow, event contracts |
| [MODULES.md](MODULES.md) | Module-level API reference | Purpose, location, key files, dependencies, exports for every module |
| [FILES.md](FILES.md) | File-level directory map | Directory tree, every file's purpose, line counts, key files |

## Quick Orientation

```
index.html → src/main.tsx → src/App.tsx (screen router)
                                  │
             ┌────────────────────┼─────────────────────┐
             ▼                    ▼                     ▼
     React components      services/ (bus, audio,   data/ (fighters, arenas)
     (menus, HUD, touch)    storage, control)
                                  │
                          BattleScreen.tsx
                                  │ createBattle()
                                  ▼
                      game/createGame.ts → game/BattleScene.ts
                                  │
             ┌────────────────────┼─────────────────────┐
             ▼                    ▼                     ▼
      Pure simulation      Phaser rendering      Procedural content
      (Fighter, geometry,  (FighterRig, Effects,  (ArenaBuilder, textures)
       feel, cameraRig,     CpuBrain is pure too)
       states)
```

## Architectural Invariants

1. **The combat rules do not depend on Phaser.** `Fighter.ts`, `geometry.ts`, `feel.ts`, `cameraRig.ts` and `states.ts` are renderer-independent, which allows `tests/combat-sim.mjs` to verify rules headlessly through Vite's SSR module loader.
2. **React and Phaser never call each other directly.** They communicate through three narrow bridges in `src/services/`: a typed event bus (`bus.ts`), a shared mutable input object (`bus.touchInput`), and imperative pause/resume hooks (`control.ts`).
3. **All content is data-driven.** Fighter frame data, palettes and build parameters live in `src/data/fighters.ts`; arenas in `src/data/arenas.ts`. Rendering modules consume these definitions rather than hard-coding characters.
4. **No external art or audio assets.** Characters, arenas and effects are drawn with Phaser vector graphics/textures; sound is synthesized at runtime with the Web Audio API.

## Navigation

- Adding a fighter → [MODULES.md — Data & Type Layer](MODULES.md#data-type-layer) and [FILES.md — src/data](FILES.md#srcdata-content-tables-2-files)
- Changing combat rules → [MODULES.md — Pure Simulation](MODULES.md#pure-simulation-renderer-independent) and [ARCHITECTURE.md — Combat Loop](ARCHITECTURE.md#combat-loop)
- Changing a menu or screen → [ARCHITECTURE.md — Screen State Machine](ARCHITECTURE.md#screen-state-machine) and [MODULES.md — UI Layer](MODULES.md#ui-layer-react)
- Debugging React ↔ Phaser communication → [ARCHITECTURE.md — Event Contracts](ARCHITECTURE.md#event-contracts)
- Running / verifying → [ARCHITECTURE.md — Build, Test & Verify](ARCHITECTURE.md#build-test-verify)

## Freshness

These maps were generated on **2026-11-30** from a clean working tree. When adding a module or refactoring significantly, update the affected map(s) and bump the `Last Updated` date.
