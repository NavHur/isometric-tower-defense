import {
  NO_STEP_EVENTS,
  advanceGame,
  startNextWave,
} from '../actions/advanceGame'
import { placeTower } from '../actions/placeTower'
import { hasRunEnded, pauseToggled } from '../runPhase'
import {
  FIXED_STEP_SECONDS,
  MAX_FRAME_DELTA_SECONDS,
  STARTING_CURRENCY,
  STARTING_LIVES,
} from '../config/balance'
import { ROUTE_LENGTH } from '../route'
import { terrainAt } from '../terrain'
import type {
  EnemyKind,
  HexPosition,
  SimulationState,
  StepEvent,
} from '../types/towerDefense'
import { positionsMatch } from '../utils/hexCoordinates'

/** How one creature's walk ended: where it fell, or at the castle. */
export type EndedWalk = {
  readonly wave: number
  readonly enemyKind: EnemyKind
  readonly pathProgress: number
}

/** One run of the game: the simulation, the player's aim, and the record. */
export type RunSession = SimulationState & {
  /**
   * Every event of the fixed steps the last frame ran, in order, and empty
   * when it reported none. Event-bearing frames publish a new array;
   * eventless frames share NO_STEP_EVENTS.
   */
  frameEvents: readonly StepEvent[]
  /** Frame time not yet spent on a fixed step; always under one step. */
  unsteppedSeconds: number
  /**
   * The open hex the player is considering: where the next tower would go, or
   * the tower already there. An ended run has no aim.
   */
  aim: HexPosition | null
  /** Every walk that has ended this run, in the order they ended. */
  endedWalks: readonly EndedWalk[]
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

/** A fresh run: wave one ready, nothing built, nothing aimed at. */
export function newRunSession(unsteppedSeconds = 0): RunSession {
  return {
    ...createInitialState(),
    frameEvents: NO_STEP_EVENTS,
    unsteppedSeconds,
    aim: null,
    endedWalks: [],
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

function walksEndedBy(
  events: readonly StepEvent[],
  wave: number,
): readonly EndedWalk[] {
  return events.flatMap((event) => {
    if (event.kind === 'impact') return []
    const { enemyKind } = event
    const pathProgress =
      event.kind === 'kill' ? event.pathProgress : ROUTE_LENGTH
    return [{ wave, enemyKind, pathProgress }]
  })
}

/** What the events of one frame add to the session. */
function reportFrame(
  session: RunSession,
  events: readonly StepEvent[],
): Pick<RunSession, 'frameEvents' | 'endedWalks'> {
  const ended = walksEndedBy(events, session.currentWave)
  return {
    frameEvents: events.length === 0 ? NO_STEP_EVENTS : events,
    endedWalks:
      ended.length === 0
        ? session.endedWalks
        : [...session.endedWalks, ...ended],
  }
}

/**
 * Advances the run by one rendered frame. The frame's time, capped at
 * MAX_FRAME_DELTA_SECONDS, is spent in fixed steps, and what falls short of
 * a step carries into the next frame. Reports every event of those steps
 * and drops the aim if the run ended. Inactive steps consume time without
 * changing the simulation.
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
  return {
    ...session,
    ...state,
    ...reportFrame(session, events),
    unsteppedSeconds,
    aim: hasRunEnded(state.phase) ? null : session.aim,
  }
}

/** Starts the next wave, if the run is waiting for one. */
export function startWave(session: RunSession): RunSession {
  const next = startNextWave(session)
  return next === session ? session : { ...session, ...next }
}

/** Pauses or resumes an active wave; outside one there is nothing to pause. */
export function togglePause(session: RunSession): RunSession {
  const phase = pauseToggled(session.phase)
  return phase === session.phase ? session : { ...session, phase }
}

/** Whether the player is aiming at the hex at `position`. */
export function isAimedAt(
  { aim }: Pick<RunSession, 'aim'>,
  position: HexPosition,
): boolean {
  return aim !== null && positionsMatch(aim, position)
}

/** Aims at the open hex at `position`; other hexes and ended runs take none. */
export function aimAt(session: RunSession, position: HexPosition): RunSession {
  if (hasRunEnded(session.phase) || isAimedAt(session, position)) return session
  if (terrainAt(position).kind !== 'open') return session
  return { ...session, aim: position }
}

/** Aims at nothing. */
export function dropAim(session: RunSession): RunSession {
  return session.aim === null ? session : { ...session, aim: null }
}

/** Drops the aim only if it is still on `position`: a late leave is stale. */
export function leaveHex(
  session: RunSession,
  position: HexPosition,
): RunSession {
  return isAimedAt(session, position) ? dropAim(session) : session
}

/** Builds a rune tower on the aimed-at hex, if one can go there now. */
export function buildAtAim(session: RunSession): RunSession {
  if (session.aim === null) return session
  const { state, result } = placeTower(session, 'pulseTower', session.aim)
  return result.ok ? { ...session, ...state } : session
}
