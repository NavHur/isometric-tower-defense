# Glossary

**Run session**: one run of the game from wave one to victory, defeat, or restart. It holds the simulation, the build tool, the last frame's events, and the frame time not yet stepped, and it owns the rules that span them. `src/game/session/runSession.ts`. _Avoid_: store (the Zustand store only holds a run session).

**Run phase**: where a run stands: ready, a wave active or paused, the intermission between waves, or ended in victory or defeat. Paused is a phase of its own, not a flag beside one. `src/game/runPhase.ts` answers whether the run has ended, whether a wave can start, and whether the player can pause. _Avoid_: game phase, game state.

**Fixed step**: one 0.05-second advance of the simulation. Every rule runs per fixed step, which keeps runs deterministic.

**Frame**: one rendered frame's worth of wall time handed to the run session. A frame runs as many fixed steps as its time allows, at most 0.25 seconds of them, and carries the rest into the next frame, even across restart. Inactive steps consume time without advancing the simulation.

**Frame events**: the impacts, kills, and leaks of every fixed step one frame ran, in order. The scene renders these instead of diffing snapshots.

**Terrain**: what a hex is: route, scenery, open ground, or water. Towers stand only on open ground. `src/game/terrain.ts`.

**Water**: any hex off the island, whether in the ring the board shows or far out at sea.

**Placement verdict**: whether the selected tower can go on a hex right now and, if not, why. It follows the run, so the same hex can be refused at one moment and allowed the next. When gold is short, that is the reason given, whatever the hex holds. _Avoid_: placement check, legality.

**Placement outcome**: what the player's last click with the build tool did: placed a tower or was refused. A repeat click on the new tower is a refused click like any other. It is history; only a placement verdict says what is possible now.
