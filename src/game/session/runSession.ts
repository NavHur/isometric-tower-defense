import {
  NO_STEP_EVENTS,
  advanceGame,
  isRunning,
  startNextWave,
} from '../actions/advanceGame'
import {
  IDLE_BUILD_MODE,
  activateTile as activateBuildTile,
  clearOutcome,
  followPhase,
} from '../buildMode/buildMode'
import type { BuildMode } from '../buildMode/buildMode'
import {
  FIXED_STEP_SECONDS,
  MAX_FRAME_DELTA_SECONDS,
  STARTING_CURRENCY,
  STARTING_LIVES,
} from '../config/balance'
import type {
  HexPosition,
  PlacementAttempt,
  SimulationState,
  StepEvent,
} from '../types/towerDefense'

/** One run of the game: the simulation, the build tool, and the last report. */
export type RunSession = SimulationState & {
  /**
   * Every event of the fixed steps the last frame ran, in order, and empty
   * when it reported none. Event-bearing frames publish a new array;
   * eventless frames share NO_STEP_EVENTS.
   */
  frameEvents: readonly StepEvent[]
  /** Frame time not yet spent on a fixed step; always under one step. */
  unsteppedSeconds: number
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
    frameEvents: NO_STEP_EVENTS,
    unsteppedSeconds: 0,
    buildMode: IDLE_BUILD_MODE,
  }
}

/** Spends `seconds` in fixed steps, collecting their events in order. */
function runFixedSteps(simulation: SimulationState, seconds: number) {
  let state = simulation
  let unsteppedSeconds = seconds
  const events: StepEvent[] = []
  while (unsteppedSeconds >= FIXED_STEP_SECONDS) {
    const { state: stepped, events: stepEvents } = advanceGame(
      state,
      FIXED_STEP_SECONDS,
    )
    events.push(...stepEvents)
    state = stepped
    unsteppedSeconds -= FIXED_STEP_SECONDS
  }
  return { state, events, unsteppedSeconds }
}

/**
 * Advances the run by one rendered frame. The frame's time, capped at
 * MAX_FRAME_DELTA_SECONDS, is spent in fixed steps, and what falls short of
 * a step carries into the next frame. Reports every event of those steps
 * and puts the build tool away if the run ended. While the run is not
 * running, the frame's time is dropped, any carried remainder is kept
 * as is, and the same session comes back once stale events are cleared.
 */
export function advanceFrame(
  session: RunSession,
  frameSeconds: number,
): RunSession {
  if (!isRunning(session)) {
    return session.frameEvents === NO_STEP_EVENTS
      ? session
      : { ...session, frameEvents: NO_STEP_EVENTS }
  }
  const { state, events, unsteppedSeconds } = runFixedSteps(
    session,
    session.unsteppedSeconds + Math.min(frameSeconds, MAX_FRAME_DELTA_SECONDS),
  )
  const next = {
    ...session,
    ...state,
    frameEvents: events.length === 0 ? NO_STEP_EVENTS : events,
    unsteppedSeconds,
  }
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
