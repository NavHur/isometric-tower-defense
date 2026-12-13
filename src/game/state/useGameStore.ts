import { create } from 'zustand'
import {
  activateTile,
  advanceFrame,
  cancelBuild,
  enterTile,
  leaveTile,
  newRunSession,
  restart,
  selectBuild,
  startWave,
  togglePause,
} from '../session/runSession'
import type { RunSession } from '../session/runSession'
import type {
  HexPosition,
  PlacementAttempt,
  TowerKind,
} from '../types/towerDefense'

/** The run session React reads, with one action per session transition. */
export type GameState = RunSession & {
  selectBuild: (kind: TowerKind) => void
  cancelBuild: () => void
  enterTile: (position: HexPosition) => void
  leaveTile: (position: HexPosition) => void
  activateTile: (position: HexPosition) => PlacementAttempt
  startWave: () => void
  togglePause: () => void
  advanceFrame: (frameSeconds: number) => void
  restart: () => void
}

export const useGameStore = create<GameState>((set, get) => ({
  ...newRunSession(),
  selectBuild: (kind) => set((state) => selectBuild(state, kind)),
  cancelBuild: () => set(cancelBuild),
  enterTile: (position) => set((state) => enterTile(state, position)),
  leaveTile: (position) => set((state) => leaveTile(state, position)),
  activateTile: (position) => {
    const { session, attempt } = activateTile(get(), position)
    set(session)
    return attempt
  },
  startWave: () => set(startWave),
  togglePause: () => set(togglePause),
  advanceFrame: (frameSeconds) =>
    set((state) => advanceFrame(state, frameSeconds)),
  restart: () => set(restart),
}))
