# Architecture

## Foundation

React owns the HTML interface and React Three Fiber scene graph. Vite+ supplies the static TypeScript build, which a Cloudflare Worker serves as static assets. Three.js provides real-time 3D rendering, while Zustand coordinates a small serializable game snapshot.

## Deterministic simulation

The run session (`src/game/session/runSession.ts`) turns each rendered frame's time into fixed 0.05-second steps, capped to 0.25 seconds of catch-up per frame, and carries the time short of a step into the next frame. `GameLoop` only hands it each frame's delta. Pure transitions under `src/game/actions` handle spawning, movement, projectile arrival, damage, rewards, leaks, and phase changes. `src/game/runPhase.ts` owns the run phase: whether the run has ended, whether a wave can start, and whether the player can pause, so the HUD and the rules ask it instead of comparing phase strings. Deterministic counters produce entity IDs, so equivalent inputs produce equivalent runs. Each step returns its events beside the snapshot (impacts, kills, leaks), and the session keeps every event of the last frame's steps so the scene renders what happened instead of diffing snapshots.

## Axial hex island and route

The island is the union of five authored axial-coordinate lobes. Its 149 terrain hexes form a broad asymmetric crescent, while the neighboring water ring is derived automatically from missing axial neighbors. `src/game/terrain.ts` owns the island, its scenery, and the water ring, and `terrainAt` says what any hex is: route, scenery, open ground, or water. Placement and the board both read it, and towers stand only on open ground. Enemies follow an authored 26-cell S-curve whose direction changes are limited to gentle 60-degree turns.

`src/game/route.ts` owns the authored legs and answers every route question: the cells and length, whether a path progress has reached the castle, the fractional axial point and heading at a path progress, and the sides each route cell connects. Enemy position is stored as scalar `pathProgress`, which callers turn into a point for range checks and rendering through that module. `hexToWorld` maps pointy axial coordinates to the Kenney tile dimensions only at the rendering boundary. A derived board offset centers the irregular island without putting Three.js vectors into game state.

## Rules and rendering boundary

`src/game` decides whether placement is legal, which enemy a tower targets, when a projectile hits, and whether a run is won or lost. `src/scene` renders those decisions, derives transforms, dispatches named actions, and may perform visual interpolation. Three.js objects remain outside Zustand to preserve serializability and deterministic tests.

## State ownership

The run session is a pure module that owns one run: the simulation, the build tool, `frameEvents` (the impact, kill, and leak events of the last frame's steps), and the frame time not yet stepped. It composes the rules that span them, such as a run ending putting the build tool away. The run session has one transition per player intent, restart included, and Zustand holds the session and maps each action to that transition with no logic of its own, so a frame updates the store once and a render selector sees every frame's events. Components use narrow selectors. Static model paths, map layout, and balance values remain module constants rather than duplicated state.

## Adding content

A new enemy kind requires typed stats, a wave reference, and a scene creature mapping. A new tower kind requires typed stats, placement UI, and its scene wrapper; shared targeting and projectile rules should be extended only when the new design differs. Future backend synchronization would exchange serializable commands and snapshots at the action/store boundary, never renderer objects.
