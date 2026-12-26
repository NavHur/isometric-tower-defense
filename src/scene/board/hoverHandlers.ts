import type { ThreeEvent } from '@react-three/fiber'
import { useGameStore } from '../../game/state/useGameStore'
import type { HexPosition } from '../../game/types/towerDefense'

/** Pointer handlers that report one land hex as hovered. */
export function hoverHandlers(position: HexPosition) {
  return {
    onPointerEnter: (event: ThreeEvent<PointerEvent>) => {
      event.stopPropagation()
      useGameStore.getState().enterTile(position)
    },
    onPointerLeave: () => useGameStore.getState().leaveTile(position),
  }
}
