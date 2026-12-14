import { useShallow } from 'zustand/react/shallow'
import { hasRunEnded } from '../runPhase'
import { useGameStore } from '../state/useGameStore'
import type { HexPosition } from '../types/towerDefense'
import {
  buildCursor,
  buildTargetView,
  placementMessage,
  placementPreview,
} from './buildMode'

export function usePlacementMessage() {
  return useGameStore((state) =>
    hasRunEnded(state.phase) ? null : placementMessage(state.buildMode),
  )
}

export function useBuildCursor() {
  return useGameStore((state) => buildCursor(state.buildMode))
}

export function usePlacementPreview() {
  return useGameStore(
    useShallow((state) => placementPreview(state.buildMode, state)),
  )
}

export function useBuildTargetView(position: HexPosition) {
  return useGameStore((state) =>
    buildTargetView(state.buildMode, state, position),
  )
}
