import { create } from 'zustand'
import {
  NO_STEP_EVENTS,
  advanceGame,
  startNextWave,
} from '../actions/advanceGame'
import { placeTower } from '../actions/placeTower'
import { STARTING_CURRENCY, STARTING_LIVES } from '../config/balance'
import type {
  HexPosition,
  PlacementResult,
  SimulationState,
  StepEvent,
  TowerKind,
} from '../types/towerDefense'

export type GameState = SimulationState & {
  /**
   * What the most recent fixed step reported. Each step replaces it, and a
   * step that is ignored (paused, ended, or zero delta) clears it. A frame
   * may run several steps, so read it with `useGameStore.subscribe`, which
   * sees every step, rather than a render selector, which sees only the
   * frame's last one.
   */
  stepEvents: readonly StepEvent[]
  selectBuild: (kind: TowerKind | null) => void
  setHoveredTile: (position: HexPosition | null) => void
  placeTower: (position: HexPosition) => PlacementResult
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
    selectedBuild: null,
    hoveredTile: null,
    placementMessage: null,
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

function advancedState(state: GameState, deltaSeconds: number) {
  const step = advanceGame(state, deltaSeconds)
  if (step.state !== state) return { ...step.state, stepEvents: step.events }
  // An ignored step reports nothing; skip the set when nothing is stale.
  return state.stepEvents === NO_STEP_EVENTS
    ? state
    : { stepEvents: NO_STEP_EVENTS }
}

function togglePausedState(state: GameState) {
  return state.phase === 'wave-active' ? { isPaused: !state.isPaused } : state
}

export const useGameStore = create<GameState>((set, get) => ({
  ...createInitialState(),
  stepEvents: NO_STEP_EVENTS,
  selectBuild: (kind) =>
    set({
      selectedBuild: kind,
      placementMessage: kind ? 'Choose an open grass hex.' : null,
    }),
  setHoveredTile: (position) => set({ hoveredTile: position }),
  placeTower: (position) => {
    const kind = get().selectedBuild
    if (!kind) return { ok: false, reason: 'not-buildable' }
    const outcome = placeTower(get(), kind, position)
    set(outcome.state)
    return outcome.result
  },
  startWave: () => set((state) => startNextWave(state)),
  togglePause: () => set(togglePausedState),
  advanceGame: (deltaSeconds) =>
    set((state) => advancedState(state, deltaSeconds)),
  restart: () => set({ ...createInitialState(), stepEvents: NO_STEP_EVENTS }),
}))
