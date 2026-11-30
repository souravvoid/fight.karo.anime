# Documentation Coverage — ANIME CLASH: CROSSOVER ARENA

**Last Updated:** 2026-11-30
**Format:** TypeScript JSDoc (`@param`, `@returns`, `@throws` where applicable)
**Scope:** public APIs in `src/game/**` and `src/services/**`
**Excluded by request:** `src/data/**`, `src/types/**`, `src/components/**`, `src/App.tsx`

Public symbols and public class members are counted. Private helpers, internal
interfaces (for example `Projectile`, `Tuning`, `AttackInstance`) and initialized
fields with self-evident names are not counted, to keep the docs maintainable.

## Coverage

| File | Documented / public symbols |
| --- | --- |
| `src/game/ArenaBuilder.ts` | 4 / 4 |
| `src/game/BattleScene.ts` | 4 / 4 |
| `src/game/CpuBrain.ts` | 3 / 3 |
| `src/game/Effects.ts` | 13 / 13 |
| `src/game/Fighter.ts` | 32 / 32 |
| `src/game/FighterRig.ts` | 19 / 19 |
| `src/game/cameraRig.ts` | 6 / 6 |
| `src/game/createGame.ts` | 1 / 1 |
| `src/game/feel.ts` | 7 / 7 |
| `src/game/geometry.ts` | 7 / 7 |
| `src/game/states.ts` | 15 / 15 |
| `src/game/textures.ts` | 1 / 1 |
| `src/services/audio.ts` | 19 / 19 |
| `src/services/bus.ts` | 17 / 17 |
| `src/services/control.ts` | 1 / 1 |
| `src/services/storage.ts` | 14 / 14 |
| **Total** | **163 / 163 (100%)** |

## What was documented

- Renderer-independent combat math: `geometry`, `feel`, `cameraRig`, `states`.
- Fighter FSM: `Fighter`, `FighterRig`, `CpuBrain`, plus the `FighterHooks` and
  `RigFrame` contracts that connect simulation to presentation.
- Presentation layer: `BattleScene`, `Effects`, `ArenaBuilder`, `createGame`,
  `ensureTextures`.
- Services: the `audio` synth singleton, the typed event/ touch-input bus,
  `battleControl` pause hooks and validated LocalStorage persistence.

Examples were added only where they carry information not obvious from the
signature — notably `createBattle`, which shows the required `game.destroy(true)`
cleanup.

## Validation

| Check | Command | Result |
| --- | --- | --- |
| Type check | `npx tsc -b` | clean |
| Combat simulation | `npm test` | 20/20 passed |
| Production build | `npm run build` | passed (1.17s) |
| Browser E2E | `npm run test:e2e` | 5/5 passed |

All JSDoc blocks are adjacent to their declaration, so TypeScript associates
them with the correct symbol; no documentation-only code samples were introduced
outside `createGame`, whose example uses the real signature.
