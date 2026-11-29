import { create } from 'zustand'
import {
  NO_STEP_EVENTS,
  advanceGame,
  startNextWave,
} from '../actions/advanceGame'
import {
  IDLE_BUILD_MODE,
  activateTile,
  cancelBuild,
  clearOutcome,
  enterTile,
  followPhase,
  leaveTile,
  selectBuild,
} from '../buildMode/buildMode'
import type { BuildMode } from '../buildMode/buildMode'
import { STARTING_CURRENCY, STARTING_LIVES } from '../config/balance'
import type {
  HexPosition,
  PlacementAttempt,
  SimulationState,
  StepEvent,
  TowerKind,
} from '../types/towerDefense'

export type GameState = SimulationState & {
  /**
   * What the most recent fixed step reported; an ignored step (paused,
   * ended, or zero delta) leaves it empty. A frame may run several steps, so
   * subscribe and act when the array reference changes, rather than reading
   * it from a render selector, which sees only the frame's last batch.
   */
  stepEvents: readonly StepEvent[]
  buildMode: BuildMode
  selectBuild: (kind: TowerKind) => void
  cancelBuild: () => void
  enterTile: (position: HexPosition) => void
  leaveTile: (position: HexPosition) => void
  activateTile: (position: HexPosition) => PlacementAttempt
  startWave: () => void
  togglePause: () => void
  advanceGame: (deltaSeconds: number) => void
  restart: () => void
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

/**
 * Advances the run and records the step's events, putting the build tool
 * away if the run just ended.
 */
function advancedState(state: GameState, deltaSeconds: number) {
  const step = advanceGame(state, deltaSeconds)
  if (step.state === state) return ignoredStepState(state)
  const next = { ...step.state, stepEvents: step.events }
  if (next.phase === state.phase) return next
  return { ...next, buildMode: followPhase(state.buildMode, next.phase) }
}

/** An ignored step reports nothing; skip the set when nothing is stale. */
function ignoredStepState(state: GameState) {
  return state.stepEvents === NO_STEP_EVENTS
    ? state
    : { stepEvents: NO_STEP_EVENTS }
}

/** Starts the next wave, dropping a placement outcome from the last one. */
function startedState(state: GameState) {
  const next = startNextWave(state)
  if (next === state) return state
  return { ...next, buildMode: clearOutcome(state.buildMode) }
}

function togglePausedState(state: GameState) {
  return state.phase === 'wave-active' ? { isPaused: !state.isPaused } : state
}

export const useGameStore = create<GameState>((set, get) => {
  const updateBuildMode = (transition: (mode: BuildMode) => BuildMode) =>
    set((state) => {
      const buildMode = transition(state.buildMode)
      return buildMode === state.buildMode ? state : { buildMode }
    })

  return {
    ...createInitialState(),
    stepEvents: NO_STEP_EVENTS,
    buildMode: IDLE_BUILD_MODE,
    selectBuild: (kind) => updateBuildMode((mode) => selectBuild(mode, kind)),
    cancelBuild: () => updateBuildMode(cancelBuild),
    enterTile: (position) =>
      updateBuildMode((mode) => enterTile(mode, position)),
    leaveTile: (position) =>
      updateBuildMode((mode) => leaveTile(mode, position)),
    activateTile: (position) => {
      const state = get()
      const outcome = activateTile(state.buildMode, state, position)
      if (outcome.mode !== state.buildMode) {
        set({ ...outcome.simulation, buildMode: outcome.mode })
      }
      return outcome.attempt
    },
    startWave: () => set(startedState),
    togglePause: () => set(togglePausedState),
    advanceGame: (deltaSeconds) =>
      set((state) => advancedState(state, deltaSeconds)),
    restart: () =>
      set((state) => ({
        ...createInitialState(),
        stepEvents: NO_STEP_EVENTS,
        buildMode: cancelBuild(state.buildMode),
      })),
  }
})
