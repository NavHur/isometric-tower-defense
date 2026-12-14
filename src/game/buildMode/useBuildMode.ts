import { useShallow } from 'zustand/react/shallow'
import { placementMessage } from '../session/runSession'
import { useGameStore } from '../state/useGameStore'
import type { HexPosition } from '../types/towerDefense'
import { buildCursor, buildTargetView, placementPreview } from './buildMode'

export function usePlacementMessage() {
  return useGameStore(placementMessage)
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
