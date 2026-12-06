import {
  NO_STEP_EVENTS,
  advanceGame,
  startNextWave,
} from '../actions/advanceGame'
import {
  IDLE_BUILD_MODE,
  activateTile as activateBuildTile,
  clearOutcome,
  followPhase,
} from '../buildMode/buildMode'
import type { BuildMode } from '../buildMode/buildMode'
import { STARTING_CURRENCY, STARTING_LIVES } from '../config/balance'
import type {
  HexPosition,
  PlacementAttempt,
  SimulationState,
  StepEvent,
} from '../types/towerDefense'

/** One run of the game: the simulation, the build tool, and the last report. */
export type RunSession = SimulationState & {
  /**
   * What the most recent fixed step reported; an ignored step (paused,
   * ended, or zero delta) leaves it empty. A frame may run several steps, so
   * subscribe and act when the array reference changes, rather than reading
   * it from a render selector, which sees only the frame's last batch.
   */
  stepEvents: readonly StepEvent[]
  buildMode: BuildMode
}

export function createInitialState(): SimulationState {
  return {
    phase: 'ready',
    isPaused: false,
    currency: STARTING_CURRENCY,
    lives: STARTING_LIVES,
    currentWave: 0,
    towers: [],
    enemies: [],
    projectiles: [],
    pendingSpawns: [],
    spawnCountdown: 0,
    nextTowerId: 1,
    nextEnemyId: 1,
    nextProjectileId: 1,
  }
}

/** A fresh run: wave one ready, nothing built, the build tool idle. */
export function newRunSession(): RunSession {
  return {
    ...createInitialState(),
    stepEvents: NO_STEP_EVENTS,
    buildMode: IDLE_BUILD_MODE,
  }
}

/**
 * Advances the run one fixed step and records its events, putting the build
 * tool away if the run just ended. An ignored step clears stale events and
 * returns the same session when nothing is stale.
 */
export function advanceStep(
  session: RunSession,
  deltaSeconds: number,
): RunSession {
  const step = advanceGame(session, deltaSeconds)
  if (step.state === session) {
    return session.stepEvents === NO_STEP_EVENTS
      ? session
      : { ...session, stepEvents: NO_STEP_EVENTS }
  }
  const next = { ...session, ...step.state, stepEvents: step.events }
  if (next.phase === session.phase) return next
  return { ...next, buildMode: followPhase(session.buildMode, next.phase) }
}

/** Starts the next wave, dropping a placement outcome from the last one. */
export function startWave(session: RunSession): RunSession {
  const next = startNextWave(session)
  if (next === session) return session
  return { ...session, ...next, buildMode: clearOutcome(session.buildMode) }
}

/** Pauses or resumes an active wave; outside one there is nothing to pause. */
export function togglePause(session: RunSession): RunSession {
  if (session.phase !== 'wave-active') return session
  return { ...session, isPaused: !session.isPaused }
}

/** Applies a build tool transition, keeping the session when nothing changed. */
export function updateBuildMode(
  session: RunSession,
  transition: (mode: BuildMode) => BuildMode,
): RunSession {
  const buildMode = transition(session.buildMode)
  return buildMode === session.buildMode ? session : { ...session, buildMode }
}

/** Uses the build tool on `position`, building there when it is legal. */
export function activateTile(
  session: RunSession,
  position: HexPosition,
): { session: RunSession; attempt: PlacementAttempt } {
  const outcome = activateBuildTile(session.buildMode, session, position)
  if (outcome.mode === session.buildMode) {
    return { session, attempt: outcome.attempt }
  }
  return {
    session: { ...session, ...outcome.simulation, buildMode: outcome.mode },
    attempt: outcome.attempt,
  }
}
