import { create } from 'zustand'
import {
  advanceFrame,
  aimAt,
  buildAtAim,
  dropAim,
  leaveHex,
  newRunSession,
  restart,
  startWave,
  togglePause,
} from '../session/runSession'
import type { RunSession } from '../session/runSession'
import type { HexPosition } from '../types/towerDefense'

/** The run session React reads, with one action per session transition. */
export type GameState = RunSession & {
  aimAt: (position: HexPosition) => void
  leaveHex: (position: HexPosition) => void
  dropAim: () => void
  buildAtAim: () => void
  startWave: () => void
  togglePause: () => void
  advanceFrame: (frameSeconds: number) => void
  restart: () => void
}

export const useGameStore = create<GameState>((set) => ({
  ...newRunSession(),
  aimAt: (position) => set((state) => aimAt(state, position)),
  leaveHex: (position) => set((state) => leaveHex(state, position)),
  dropAim: () => set(dropAim),
  buildAtAim: () => set(buildAtAim),
  startWave: () => set(startWave),
  togglePause: () => set(togglePause),
  advanceFrame: (frameSeconds) =>
    set((state) => advanceFrame(state, frameSeconds)),
  restart: () => set(restart),
}))
