# Connect an Existing GitHub Repo to a New AI Studio App

Repo: `souravvoid/fight.karo.anime` (private, `main`, Vite 8 + React 19 + Phaser 3.90)

AI Studio's GitHub sync is **two-way** now: import a repo, edit in Build mode, push back with auto-generated Conventional Commits. It also **rewrites your project** to fit its runtime, which is why the import ends with a force push. That is the one thing to protect yourself against.

> **Current state (2026-12-02)**
>
> - Real repo `souravvoid/fight.karo.anime` — **public**, `main` @ `f17c8a5`, backup tag `backup/pre-ai-studio-2026-12-02` pushed.
> - AI Studio repo `souravvoid/anime-clash` — private, already imported and normalized. Its `main` = your code + AI Studio runtime changes (`package.json`, `vite.config.ts`, `index.html`, `metadata.json`, `.env.example`, `bun.lock`, Tailwind, `motion`, `express`).
> - `src/` is currently **identical** to your real repo — no UI work has been generated yet.
> - Pull back with `git fetch aiui` and cherry-pick only `src/` and `src/styles/`. Never pull `package.json`, `vite.config.ts`, `metadata.json`, `bun.lock`.

---

## Option A — Safe path (recommended)

Import a **copy** of the repo, generate the UI there, then cherry-pick the UI files back into `main`. Nothing can force-push your real repo.

### 1. Back up and branch — `TERMINAL` (your machine)

```bash
cd "/home/sourav/Goat/Backend engineering/fight.karo.anime"
git add docs/prompts
git commit -m "docs: add AI Studio prompt packs"
git push
git tag backup/pre-ai-studio-$(date +%F) && git push origin --tags
```

### 2. Create a duplicate repo — `TERMINAL` (your machine)

```bash
git clone git@github.com:souravvoid/fight.karo.anime.git /tmp/opencode/ui-lab
cd /tmp/opencode/ui-lab
gh repo create souravvoid/anime-clash-aiui --private --source=. --remote=aiui --push
```

You now have `souravvoid/anime-clash-aiui` — same code, separate history, disposable.

### 3. Import it into AI Studio — `BROWSER` (aistudio.google.com)

1. Open <https://aistudio.google.com/apps> → **Build**.
2. In the prompt box, click the **+** (lower left) → **Import from GitHub**.
3. Authorize the AI Studio GitHub app if asked (grant access to the `anime-clash-aiui` repo, not "all repos").
4. Pick `anime-clash-aiui`, or paste `https://github.com/souravvoid/anime-clash-aiui`.
5. **Import repository**. It analyzes the framework, imports the code and builds a preview.
6. When the banner says **Sync to GitHub**, click it, open the GitHub settings dialog and choose **Force push** (required — AI Studio already changed the code to make it build in its runtime).
7. Manage sync later in the top-right **⚙️ → GitHub** tab → Push / Pull.

### 4. Generate the UI — `AI STUDIO CHAT` (paste the prompt here)

Paste `docs/prompts/GOOGLE-AI-STUDIO-MOBILE-UI.md` (or the transplant prompt). Append this line so it doesn't wander:

```
Only change src/components/, src/styles/, src/services/ and docs/. Do not touch src/game/, src/data/ or combat logic.
```

### 5. Bring the UI back to the real repo — `TERMINAL` (your machine)

AI Studio commits to the duplicate repo. Port only the UI layer:

```bash
cd "/home/sourav/Goat/Backend engineering/fight.karo.anime"
git remote add aiui git@github.com:souravvoid/anime-clash-aiui.git
git fetch aiui
git checkout -b feat/mobile-ui
git checkout aiui/main -- src/components src/styles docs/ui docs/prompts
npm run typecheck && npm run build && npm test
```

Review, then commit normally. Delete the duplicate repo when you're done.

---

## Option B — Direct path (fast, riskier)

Import `fight.karo.anime` itself and force push. Only do this if you did step 1 above.

1. Build → **+** → **Import from GitHub** → `fight.karo.anime`.
2. **Import repository** → wait for the preview.
3. **Sync to GitHub** → **Force push**.
4. From then on, AI Studio owns `main` until you push something from your machine and resolve the conflict in its side-by-side diff dialog.

Before you do this, add a ruleset that blocks force pushes on `main` (GitHub → Settings → Rules → New branch ruleset → target `main` → check *Block force pushes*). If the import then fails, that's the ruleset doing its job — fall back to Option A.

---

## What AI Studio will change in your repo

Expect the import to modify, not just copy:

| File | Likely change |
| --- | --- |
| `package.json` | scripts and deps rewritten for its runtime |
| `vite.config.ts` | possibly replaced |
| new `server.*`, `metadata.json` | AI Studio server runtime + app manifest |
| `index.html` | entry rewired |
| `src/game/*` | usually untouched, but verify after import |

So: **check the import diff before you prompt anything.** If it replaced your Vite build, fix that first or the game will not run.

Your static Phaser game should preview fine, but AI Studio's runtime is React + Node — `npm test` (`node tests/combat-sim.mjs`) and Playwright will not run there. Keep running those locally.

---

## Gotchas

- **Private repos** need the GitHub app authorized for that specific repo. Re-authorize in GitHub → Settings → Applications if the repo doesn't appear.
- **Moving off `main`** is not exposed in the sync UI. AI Studio commits to the repo's default branch — that's the real reason to use a duplicate repo.
- **Disconnecting is one-way.** Once a repo is disconnected from an app, that workspace can only create a *new* repo. To reconnect an existing one: **Download App (ZIP)** first, then **Import from GitHub** again.
- **Conflict handling** is a side-by-side dialog; pick per file. If you edit locally and in AI Studio at the same time, sync the local side first.
- **Free tier data** can be used to improve Google products. Don't paste secrets. Your `embarko.json` and `GEMINI_API_KEY` handling are fine — but never paste a key into the chat.
- **Deploying** from AI Studio publishes to Cloud Run. You already deploy via Embarko; ignore the deploy button unless you want to move hosting.
