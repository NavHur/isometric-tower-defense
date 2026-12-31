# Hold the Line

A playable low-poly fantasy tower-defense prototype on an organic Kenney hex island. Build rune towers beside an enchanted S-curve, defend ten lives through three waves, and stop goblins and slimes before they reach the castle.

## Technology

React, TypeScript, Three.js, React Three Fiber, Drei, Zustand, Testing Library, and Playwright. [Vite+](https://viteplus.dev) (`vp`) runs the dev server, build, Vitest, Oxlint, and Oxfmt, with Bun as the package manager. The build deploys as a Cloudflare Worker that serves static assets.

## Setup

Requires [Vite+](https://viteplus.dev/guide/) and a browser with WebGL support. The staged commit hook requires Node 22.22.1+ in the 22.x line or Node 24.11.0+, and Git 2.32.0+. `vp` installs the Bun version pinned in `package.json`.

```bash
vp install
vp dev
```

## Controls

- With a mouse, point at open grass to see how much of the road a rune tower there would hold, and click to build it.
- By touch, tap the grass to see the same, then tap **Build** or the same hex again. A first tap never spends gold.
- From the keyboard, press Tab to reach the island, move with the arrow keys, and press Enter to build. Escape stops aiming.
- Point at a standing tower to see what it holds.
- Use **Start wave** to release each authored wave, and **Pause** and **Resume** during one. You can build while paused.
- Scroll or pinch to zoom. Camera rotation and panning are locked.

## Validation

```bash
vp fmt --check      # oxfmt
vp run lint         # type-aware oxlint and whole-tree complexity checks
vp run typecheck    # tsrs -b --fast, oxc's Rust port of the TypeScript 7 checker
vp run doctor       # full react-doctor scan, local only (doctor.config.ts)
vp test run         # unit tests (`vp test` watches)
vp run build        # tsrs -b --fast, then the Worker build in dist/
vp run test:e2e     # Playwright against the build, served by workerd
```

`vp run check` runs format, lint, typecheck, react-doctor, unit tests, and the Vite build in order. `vp check --fix` applies formatting and lint fixes. `vp run typecheck:tsc` runs tsc 7 directly; where tsrs and tsc disagree, tsc is the truth.

`vp install` sets up the git hooks in `.vite-hooks/`. Pre-commit formats the staged files and lint-fixes them without type information (`VP_FAST_LINT=1 vp staged`). Pre-push runs the format check, the type-aware lint, the type check, react-doctor, and the unit tests the branch changes since `origin/main` can affect. A ready pull request runs format, lint, typecheck, and the unit tests in CI; a push to main also runs react-doctor. Run the CI workflow by hand to add the build and the browser tests on any branch.

`scripts/ci-heavy.sh` runs all of those checks, the build, and the browser tests from a fresh full clone, without secrets or a deploy. It installs dependencies and Playwright's browser first, and serves the build on a free port. buildbox runs it when `main` has changed and moves `release` to the commit if it passes.

The lint rules live in `tools/oxlint/config.ts`: the strict web preset from the shared [`@navhur/oxlint-rules`](https://github.com/NavHur/actions/tree/main/oxlint-rules) package, pinned in `package.json`, plus Oxlint’s `style` and `pedantic` categories at error with the local exceptions documented in `offRules`. The preset caps cyclomatic complexity at 18 (`complexity`), cognitive complexity at 6 (`pbp/cognitive-complexity`) and React components at 8 props (`props/max-props`). Its browser preset also covers `src`, rejecting array methods that Vite’s default browser targets lack, such as `toSorted`. `vp run lint` also checks every tracked JS/TS function, including tooling and tests, using the same complexity limits. Run `vp run complexity:check` for that check alone.

The same size rules apply to application code, tests, and maintained tooling: at most 10 statements and 50 lines per function, and JSX nesting depth at most 2. CI also caps hand-written files at 20,000 bytes. Generated `bun.lock` and the binary third-party Kenney models under `public/models/kenney` are not hand-written source; they are marked generated or vendored in `.gitattributes` and kept separate from source code. The lint configuration retains deliberate rule choices for the stack and coding conventions, not file-specific size or complexity exemptions.

## Deployment

`wrangler.jsonc` declares an assets-only Worker with single-page-app fallback. After `vp run build`, `vp exec wrangler deploy` publishes `dist/` using the generated `dist/wrangler.json`. The Deploy workflow does this on each push to `release`, provided the commit is still the head of `release` when publishing begins; superseded commits are skipped. A commit that fails on buildbox never reaches `release`, so production stays on the last good one. Cloudflare records actual publishes; automatic GitHub deployment records are disabled so skipped jobs do not appear as successful publishes.

For an urgent fix, push the merged commit to `release`: `git push origin <sha>:release`. That push deploys it. To redeploy the current `release` head, run the Deploy workflow by hand on `release`. A manual run on `main` publishes only when `main` and `release` are at the same commit.

## Project map

- `src/game/config` — board offset, waves, and balance values
- `src/game/terrain.ts` — island, scenery, and water classification
- `src/game/route.ts` — the authored route and every route query
- `src/game/runPhase.ts` — run outcomes, wave starts, and pause controls
- `src/game/utils` — axial coordinate helpers
- `src/game/rules` — pure placement, targeting, and road-reach decisions
- `src/game/actions` — deterministic simulation transitions
- `src/game/session` — run transitions and frame timing
- `src/game/state` — Zustand adapter holding the run session
- `src/motion` — the player's reduced-motion setting
- `src/scene` — React Three Fiber world, fantasy actors, and effects
- `src/ui/line` — the road drawn straight, with the title, creatures, and fallen marks on it
- `src/ui/run` — the wave, gold, lives, result, and the buttons
- `src/ui/island` — the island's place on the page and its keyboard buttons
- `public/models/kenney` — runtime Kenney assets and licenses
- `public/pieces`, `public/fonts` — pictures of the scene's pieces and the typeface
- `tests` — Playwright end-to-end specs (`*.spec.ts`) and their helpers
- `tools` — Oxlint config, the whole-tree complexity check, and the scripts that slim the models and photograph the pieces
- `docs` — architecture and asset conventions
- `DESIGN.md` — the interface's idea, colors, type, layout, and words

## Prototype balance

Runs start with 150 gold and 10 lives. Rune towers cost 50 gold, prioritize the in-range creature closest to the castle, and remain in place for the run. Three manual waves introduce standard goblins and faster slimes. Kills award gold; leaked creatures remove one life.

## Assets and limits

The island and fantasy structures use Kenney's CC0 Hexagon Kit 2.0. See [the asset manifest](docs/assets.md). The prototype currently excludes dynamic pathfinding, tower upgrades or selling, additional playable tower classes, bosses, fast-forward, audio, saved progress, level selection, procedural maps, physics, backend services, authentication, and multiplayer.
