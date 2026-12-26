import type { HexPosition } from '../../game/types/towerDefense'
import { hexToWorld } from '../../game/utils/hexCoordinates'
import { BUILD_TARGET_LIFT } from './boardPresentation'
import { hoverHandlers } from './hoverHandlers'

/** The pointer target's shape, shared so every land hex is hit alike. */
export function HexTargetGeometry() {
  return <cylinderGeometry args={[0.55, 0.55, 0.055, 6]} />
}

/** An unseen pointer target for a land hex that cannot be built on. */
export function HoverTarget({ position }: { position: HexPosition }) {
  const [x, , z] = hexToWorld(position)
  const { onPointerEnter, onPointerLeave } = hoverHandlers(position)

  return (
    <mesh
      position={[x, BUILD_TARGET_LIFT, z]}
      onPointerEnter={onPointerEnter}
      onPointerLeave={onPointerLeave}
    >
      <HexTargetGeometry />
      <meshBasicMaterial transparent opacity={0} depthWrite={false} />
    </mesh>
  )
}
