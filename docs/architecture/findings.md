# isometric-tower-defense architecture findings

Reviewed 2027-01-02 on main at `531bdad60bb2a92edd65410c82e8f6494411b8f6`.

## New on 2027-01-02

- **Make CI test the build it just produced (Worth exploring, open).** In `scripts/ci-heavy.sh`, `free_port` closes its socket before Playwright starts. If another checkout starts serving the game on that port in the gap, `reuseExistingServer: true` in `playwright.config.ts` lets the browser tests run against that checkout. The release gate could then pass the wrong build. Keep the port hint, but let Playwright own the preview in CI by allowing reuse only outside CI. Check with a second preview already answering on `PLAYWRIGHT_PORT`. With `CI=true` the suite should refuse the busy port, then run against its own build once the port is free.

## New on 2026-12-26

- **Keep play controls available only while the board works (Strong, open).** Block building-mill.glb as in tests/boardFailure.spec.ts. After the alert, Start wave 1 and Build tower still produce “Wave in progress” and “Building…” with no canvas. GameCanvas loses the GameLoop when BoardErrorBoundary shows Reload, but App keeps GameHud active. The boundary wraps only SceneCanvas, and GameHud is its sibling in App, so the failure state has to reach App or the store. Disable or remove the play controls from there while keeping the heading, resources and Reload available. Check that neither action, nor Pause/Resume, works after failure, and that all of them work after a successful reload.

## New and reopened on 2026-12-19

- **2026-12-20** Resolved. For #53, runFixedSteps snaps the incoming frame total and each remainder after subtraction to the nearest Fixed step boundary when the difference is less than 1 ns. Earlier finding — **Count Fixed steps consistently across Frames (Strong).** On a fresh active wave, advanceFrame ran two steps for 100 ms but only one for 51 ms followed by 49 ms. Enemy progress was 0.085 versus 0.0425. The inputs sum to the same number, but subtracting a step left the split run with 0.049999999999999996 seconds. In the Run session’s runFixedSteps, normalize the remainder after subtraction by rounding values within floating-point tolerance of a full step to that step. Compare progress and carry for equivalent frame sequences, including pause and restart. (src/game/session/runSession.ts)

- **Settle shots when their target dies (Strong, resolved 2026-12-20 for #54).** resolveProjectiles now drops every shot whose target died in the step, so killing the last enemy ends the wave immediately. A two-shot test covers an intermediate wave and the final wave. Projectile.tsx keeps its target lookup for the landing point. (src/game/actions/advanceGame.ts, src/scene/projectiles/Projectile.tsx)

- **Keep one definition of where a hex lands on the page (Worth exploring, resolved 2026-12-26 for #81).** #72 and #73 had already merged onto one module, `tests/hexOnPage.ts`. It now hides the target lift as well and projects through a three.js camera, so the projection code only tests used is gone from `src`. Its unit tests fail on a wrong board offset, lift, projection or zoom, which matters because PR CI skips the browser tests. (tests/hexOnPage.ts, tests/layout.spec.ts, src/scene/camera/cameraView.ts)

## Earlier findings

- [resolved 2026-12-05: review says route.ts was reworked into a deep module] One deep Route module — route facts (cells, length, turn direction, enemy facing) recomputed in ~7 places; directions discarded on expansion and re-searched for path tiles (Strong). (first seen 2026-11-29)

- [resolved 2026-12-05: buildMode/ reworked into a deep module] Build mode as one module — two files answer "hover + can build", two handlers set the cursor (Strong). (first seen 2026-11-29)

- [possibly resolved 2026-12-05, not raised; build mode reworked] Bug: Escape/right-click cancel leaves crosshair cursor until pointer leaves the tile (read, not run). (first seen 2026-11-29)

- **2026-12-19** Possibly resolved. activateTile (src/game/buildMode/buildMode.ts) now reports no-build-selected. Earlier finding — [possibly resolved 2026-12-05, not raised] Bug: placing with no tower selected reports 'not-buildable' (useGameStore.ts:57); a test locks it in. (first seen 2026-11-29)

- [possibly resolved 2026-12-05, not raised; related: 'Settle shots when their target dies' above] Simulation should report what happened — combat effects infer impacts from frame diffs, duplicating advanceGame's hit rule (Strong). (first seen 2026-11-29)

- [possibly resolved 2026-12-05, not raised] Bug: on defeat all projectiles clear, so an impact burst plays for bolts that did no damage (inferred, not run). (first seen 2026-11-29)

- **2026-12-19** Possibly resolved by #44. The store delegates each intent to the Run session. The two parts of this finding follow below. Earlier finding — [open, split 2026-12-12 into Strong 'Deepen the run phase' and Strong 'Finish the run session's interface'] [open, upgraded to Strong 2026-12-05: run end/wave start/pause/initial state live in the store; 4 pure tests import the store for an initial state] Run module with Zustand store only applying commands — game rules live in the store file (Worth exploring). (first seen 2026-11-29)

- **2026-12-19** Possibly resolved. terrainAt now looks up scenery by hex key. The separate concern about fractional points remains open. Earlier finding — [related 2026-12-12: Speculative 'Tell hex cells from route points by type'] [open, reframed 2026-12-05 as Strong 'hex terrain one owner'] One lookup for what's on each hex — three ways; 24 scenery models matched to 24 decoration cells by array position with a wrap-around index hiding mismatches (Worth exploring). (first seen 2026-11-29)

- **2026-12-19** Still open. Board and tile components repeat scale 1.025, while ArcaneTower and PlacementPreview still choose their own heights. Earlier finding — [open 2026-12-12 as Worth exploring 'One scene module for board space': heights/scale hard-coded ~10 places, board offset applied twice, pose math untested inside React components, map.ts pass-through] [open, upgraded to Worth exploring 2026-12-05: surface heights 0.215/0.205/0.202 per placer, tile scale 1.025 x4, render offset in game/config] One hex-to-world placement module — nine scene files hand-pick heights; rules borrow world-space distance (Speculative). (first seen 2026-11-29)

- **2026-12-19** Resolved. GLOSSARY.md defines the Run session, Run phase, Fixed step and Terrain. The docs/adr/ half is withdrawn: docs/agents/domain.md says ADRs are created only when needed and their absence isn't flagged. Earlier finding — [open, still none 2026-12-05] No GLOSSARY.md or docs/adr/. (first seen 2026-11-29)

- **2026-12-19** Resolved. The store now applies one update per Frame. “Count Fixed steps consistently across Frames” above covers a separate rounding bug in the Run session. Earlier finding — [possibly resolved 2026-12-12, not raised (PR #39 merged 12-06)] [previously open] Game turns frame time into fixed steps (Strong, top pick): GameLoop step loop can update the store several times per frame, forcing a 'subscribe and compare, don't select' rule on all step-event readers; 4 commits fixed/re-explained it; step loop untested. (first seen 2026-12-05)

- **2026-12-19** Possibly resolved. getPlacementFailure requires open Terrain, and terrainAt treats off-island hexes as water. Earlier finding — [possibly resolved 2026-12-12, not raised] [previously open] Bug: getPlacementFailure allows off-board hexes like {q:100,r:100}; only the renderer prevents building in the sea. (first seen 2026-12-05)

- **2026-12-26** Still open. Handle right-click cancellation once (Worth exploring). Lowered from Worth fixing because README.md says right-click leaves build mode, so GameCanvas cancelling it is intended. BuildTile still stops only the React Three Fiber event. Check cancellation over a tile and empty space before removing the redundant handler. Earlier finding — [reopened 2026-12-19 as Worth fixing] Right-click cancels the build despite stopPropagation: marked possibly resolved December 12, still open on December 19. [possibly resolved 2026-12-12, not raised] [previously open] Side finding: stopPropagation in BuildTile.tsx:44 right-click handler only stops R3F propagation; browser event still reaches GameCanvas and cancels the build, so it does nothing. (first seen 2026-12-05)

- **2026-12-19** Possibly resolved by #44. Paused is a Run phase, the HUD uses the same phase checks as the simulation, and both outcomes call endRun. Build affordability remained separate then; #71 has since shared it (see 'Share the placement rules', 2026-12-26). Earlier finding — [previously open] Deepen the run phase (Strong, top pick 2026-12-12): phase checks written out in six modules ("run ended" x3, "can a wave start" x2, "can pause" x2); isPaused is a separate flag so types allow "paused while ready"; victory and defeat end the run through two different paths. (first seen 2026-12-12) [folded 2026-12-12 into 'Deepen the run phase'] [previously open] Game says which commands are available: HUD copies wave-start, pause, affordability, run-ended checks (Worth exploring). (first seen 2026-12-05)

- **2026-12-19** Possibly resolved by #44. The Run session owns build actions and restart. Its tests cover refused selection after both outcomes and time carried across restart. Earlier finding — [previously open] Finish the run session's interface (Strong, 2026-12-12): four build actions and restart bypass the run session via the Zustand store. Bug: "no build tool after the run ends" only checked on phase change, so selecting a build after defeat is accepted. Frame-time carry-over across restart lives in the store, tested through Zustand. (first seen 2026-12-12)

- **2026-12-19** Still open. CombatEffects tracks the last array by identity and skips events present when it mounts. It remains the only scene consumer. Earlier finding — [previously open] One adapter for delivering frame events (Worth exploring, 2026-12-12): CombatEffects must know four things to show each event once; stale-events-on-mount bug fixed in 62c84cf came from that. Worth doing when a second consumer appears. (first seen 2026-12-12)

- **2026-12-26** Partly resolved. Share the placement rules (Worth exploring). The duplicated affordability check looks resolved by #71: BuildTray and getPlacementFailure both call canAffordTower. BuildTray still names pulseTower in four places, and placeTower still has one production caller, buildMode.ts. The earlier suggestion to fold targeting into combat remains open because selectTarget still checks for dead enemies after combat removes them. Earlier finding — [previously open] One placement module, targeting folded into combat (Worth exploring, 2026-12-12): BuildTray copies the insufficient-funds rule and hard-codes 'pulseTower' 4x; placeTower single caller; selectTarget tests check dead enemies the game never passes. (first seen 2026-12-12)

- **2026-12-19** Still speculative. HexPoint and HexPosition both accept any numeric q and r. Earlier finding — [previously open] Tell hex cells from route points by type (Speculative, 2026-12-12): fractional route points share the hex type, so one compiles in a terrain lookup and silently returns water. (first seen 2026-12-12)
