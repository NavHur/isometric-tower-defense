import {
  NO_STEP_EVENTS,
  advanceGame,
  startNextWave,
} from '../actions/advanceGame'
import {
  IDLE_BUILD_MODE,
  activateTile as activateBuildTile,
  cancelBuild as cancelBuildTool,
  clearOutcome,
  enterTile as enterBuildTile,
  followPhase,
  leaveTile as leaveBuildTile,
  placementMessage as buildPlacementMessage,
  selectBuild as selectBuildTool,
} from '../buildMode/buildMode'
import type { BuildMode } from '../buildMode/buildMode'
import { hasRunEnded, pauseToggled } from '../runPhase'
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
  TowerKind,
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
export function newRunSession(unsteppedSeconds = 0): RunSession {
  return {
    ...createInitialState(),
    frameEvents: NO_STEP_EVENTS,
    unsteppedSeconds,
    buildMode: IDLE_BUILD_MODE,
  }
}

/**
 * Throws the run away and starts a fresh one. Frame time not yet stepped
 * carries over, so restarting keeps the fixed-step cadence.
 */
export function restart(session: RunSession): RunSession {
  return newRunSession(session.unsteppedSeconds)
}

/**
 * How far frame time may sit from a whole number of fixed steps and still
 * count as that number. Adding and subtracting decimal seconds leaves
 * binary rounding error near 1e-17 s; real frame time differs by far more.
 */
const STEP_ROUNDING_TOLERANCE_SECONDS = 1e-9

/** Snaps durations less than 1 ns from a fixed-step boundary to that boundary. */
function snapToWholeFixedSteps(seconds: number): number {
  const nearestStepBoundarySeconds =
    Math.round(seconds / FIXED_STEP_SECONDS) * FIXED_STEP_SECONDS
  return Math.abs(seconds - nearestStepBoundarySeconds) <
    STEP_ROUNDING_TOLERANCE_SECONDS
    ? nearestStepBoundarySeconds
    : seconds
}

/** Spends `seconds` in fixed steps, collecting their events in order. */
function runFixedSteps(simulation: SimulationState, seconds: number) {
  let state = simulation
  let unsteppedSeconds = snapToWholeFixedSteps(seconds)
  const events: StepEvent[] = []
  while (unsteppedSeconds >= FIXED_STEP_SECONDS) {
    const { state: stepped, events: stepEvents } = advanceGame(
      state,
      FIXED_STEP_SECONDS,
    )
    events.push(...stepEvents)
    state = stepped
    unsteppedSeconds = snapToWholeFixedSteps(
      unsteppedSeconds - FIXED_STEP_SECONDS,
    )
  }
  return { state, events, unsteppedSeconds }
}

/**
 * Advances the run by one rendered frame. The frame's time, capped at
 * MAX_FRAME_DELTA_SECONDS, is spent in fixed steps, and what falls short of
 * a step carries into the next frame. Reports every event of those steps
 * and puts the build tool away if the run ended. Inactive steps consume
 * time without changing the simulation.
 */
export function advanceFrame(
  session: RunSession,
  frameSeconds: number,
): RunSession {
  const { state, events, unsteppedSeconds } = runFixedSteps(
    session,
    session.unsteppedSeconds + Math.min(frameSeconds, MAX_FRAME_DELTA_SECONDS),
  )
  if (
    state === session &&
    session.frameEvents === NO_STEP_EVENTS &&
    unsteppedSeconds === session.unsteppedSeconds
  )
    return session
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
  const phase = pauseToggled(session.phase)
  return phase === session.phase ? session : { ...session, phase }
}

/** Keeps the session when the build tool did not change. */
function withBuildMode(session: RunSession, buildMode: BuildMode): RunSession {
  return buildMode === session.buildMode ? session : { ...session, buildMode }
}

/** Whether the build tool can be taken up; an ended run has none. */
export function canSelectBuild(session: Pick<RunSession, 'phase'>): boolean {
  return !hasRunEnded(session.phase)
}

/** The placement prompt, or null once the run has ended. */
export function placementMessage(
  session: SimulationState & Pick<RunSession, 'buildMode'>,
): string | null {
  return canSelectBuild(session)
    ? buildPlacementMessage(session.buildMode, session)
    : null
}

/** Takes up the build tool for `kind`, unless the run has ended. */
export function selectBuild(session: RunSession, kind: TowerKind): RunSession {
  if (!canSelectBuild(session)) return session
  return withBuildMode(session, selectBuildTool(session.buildMode, kind))
}

/** Puts the build tool away; the pointer's hover survives it. */
export function cancelBuild(session: RunSession): RunSession {
  return withBuildMode(session, cancelBuildTool(session.buildMode))
}

/** The pointer entered the build target at `position`. */
export function enterTile(
  session: RunSession,
  position: HexPosition,
): RunSession {
  return withBuildMode(
    session,
    enterBuildTile(session.buildMode, session, position),
  )
}

/** The pointer left the build target at `position`; a late leave is stale. */
export function leaveTile(
  session: RunSession,
  position: HexPosition,
): RunSession {
  return withBuildMode(
    session,
    leaveBuildTile(session.buildMode, session, position),
  )
}

type SessionActivation = { session: RunSession; attempt: PlacementAttempt }

/** Uses the build tool on `position`, building there when it is legal. */
export function activateTile(
  session: RunSession,
  position: HexPosition,
): SessionActivation {
  const outcome = activateBuildTile(session.buildMode, session, position)
  if (outcome.mode === session.buildMode) {
    return { session, attempt: outcome.attempt }
  }
  return {
    session: { ...session, ...outcome.simulation, buildMode: outcome.mode },
    attempt: outcome.attempt,
  }
}
