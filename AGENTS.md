# AGENTS.md

Agent guide for **ANIME CLASH: CROSSOVER ARENA** — a 2D browser fighting game
(React 19 + TypeScript + Vite 8 shell, Phaser 3.90 combat, hand-written CSS).

Read this before changing code. Deeper, generated maps live in
[`docs/CODEMAPS/`](docs/CODEMAPS/INDEX.md); player-facing feature docs live in
[`README.md`](README.md).

## Commands

| Task | Command | Notes |
| --- | --- | --- |
| Dev server | `npm run dev` | Vite on 5173. Bind `--host 127.0.0.1` when scripting against it. |
| Build + typecheck | `npm run build` | `tsc -b` then `vite build`. Treat warnings as failures. |
| Unit checks | `npm test` | Headless combat sim, 20 checks, no browser. |
| E2E | `npm run test:e2e` | Playwright; config builds and previews on `127.0.0.1:4173`. |
| Deploy | `bash scripts/deploy.sh . anime-clash-crossover-arena "$(git rev-parse --short HEAD)"` | Embarko; see below. |

Run `npm run build && npm test` before every commit. Run `npm run test:e2e` when
a change touches navigation, the battle canvas, or input.

## Layout

```
src/App.tsx            screen router + persisted state (record, daily, settings)
src/components/        React screens: title, mode, fighter/arena select, battle,
                       result, how-to, settings, HUD, touch controls, portraits
src/services/          storage (versioned localStorage), missions, bus (React↔Phaser),
                       audio (Web Audio synthesis), control (imperative pause/resume)
src/data/              fighters.ts, arenas.ts — all gameplay content lives here
src/game/              Phaser scene + pure simulation (Fighter, CpuBrain, geometry,
                       cameraRig, feel, states) + rendering (FighterRig, Effects,
                       ArenaBuilder, textures)
src/styles/global.css  the only stylesheet
tests/                 combat-sim.mjs (unit), e2e/flow.spec.ts (Playwright)
```

## Conventions

- **TypeScript strict.** No `any`, no non-null assertions to silence the
  compiler. Public service/data APIs carry JSDoc.
- **Persistence goes through `src/services/storage.ts`.** Keys are versioned
  (`anime-clash.<thing>.v1`) and every read validates the stored shape before
  use. Never touch `localStorage` from a component.
- **Fighters are data, not code.** A new field goes on `FighterDef` in
  `src/types/game.ts` and then on all seven entries in `src/data/fighters.ts`.
  `bio` is the one-line lead and `lore` the backstory; both render in the
  select-screen dossier.
- **Daily missions are derived, not stored per mission.** `DailyStats` holds
  per-day counters; `missions.ts` picks the day's three objectives and computes
  progress. Never persist mission progress directly — ids rotate daily.
- **The combat sim stays renderer-independent.** `Fighter`, `CpuBrain`,
  `geometry`, `cameraRig`, `feel` and `states` must not import Phaser or React;
  `tests/combat-sim.mjs` loads them through Vite and depends on that.
- **React and Phaser only talk through `services/bus.ts`** (snapshots, results)
  and `services/control.ts` (pause/resume). No direct scene access from a
  component.
- **Styling is hand-written CSS with tokens.** No Tailwind, no shadcn/ui, no CSS
  modules. Reuse `--accent`, `--line`, `--muted`, `--display` and the existing
  `clamp()` scale instead of adding hex values. Mobile-first; keep the
  `[data-reduced-motion="true"]` escape hatch working for new animation.
- **Animation** should use `transform`, `opacity` and `filter` so it stays on
  the compositor.

## Verification

- Check 360×640, 390×844 and 844×390. No horizontal overflow, no console errors,
  and interactive panels fully visible at scroll 0.
- Accessibility baseline: native `<button>`s, visible focus, `aria-live` only on
  regions that change once per interaction, and an `sr-only` completion label
  where a state is shown visually only.

## Deploy

The live app is Embarko app `anime-clash-crossover-arena`:
**https://anime-clash-crossover-arena.embarko.app**

- `embarko.json` stores the `appId`. Keep it; it routes deploys to the existing
  app after a rename.
- Deploy script defaults the version to the git short SHA. Never reuse a
  floating tag such as `latest`.
- Credentials: `DEPLOY_TOKEN`, else `~/.embarko/credentials`.
- This repository is **public**. Never commit `.env*`, keys or tokens; `.env`
  and `.env.*` are gitignored except `.env.example`.

## Gotchas

- The AI Studio copy (`souravvoid/anime-clash`) is a separate, normalized repo.
  Cherry-pick `src/` and `src/styles/` only — never pull back `package.json`,
  `vite.config.ts`, `metadata.json` or `bun.lock`.
- The daily board resets at local midnight: `todayKey()` is a local
  `YYYY-MM-DD`, while `dayNumber()` uses `Date.UTC` so mission rotation is
  timezone-stable.
- `loadDailyStats()` writes a fresh board when the stored day is stale, but a
  missing key returns fresh stats without writing. The first finished match is
  what persists it.
- `.agents/` is gitignored (local skills). This file is the tracked entry point
  for agents.
