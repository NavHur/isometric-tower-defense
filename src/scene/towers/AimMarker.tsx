import { TOWER_STATS } from '../../game/config/balance'
import { canBuildAt } from '../../game/session/aimReading'
import { useAimReading } from '../../game/state/useAim'
import { useGameStore } from '../../game/state/useGameStore'
import { hexToWorld } from '../../game/utils/hexCoordinates'
import { KenneyModel } from '../assets/KenneyModel'
import { MODEL_PATHS } from '../assets/modelPaths'
import { HEX_RADIUS } from '../camera/boardView'
import { INK, WHITE } from '../palette'

const RING_WIDTH = 0.1
const RING_EDGE = 0.035

type OutlineProps = {
  radius: number
  /** 6 for a hex, many for a circle. */
  sides: number
}

/** A white outline edged in ink, so it shows on grass, water and clay alike. */
function Outline({ radius, sides }: OutlineProps) {
  const rings = [
    { color: INK, inner: radius - RING_WIDTH - RING_EDGE, outer: radius },
    {
      color: WHITE,
      inner: radius - RING_WIDTH,
      outer: radius - RING_EDGE,
    },
  ]
  return rings.map(({ color, inner, outer }, layer) => (
    <mesh
      key={color}
      position={[0, 0.03 + layer * 0.004, 0]}
      rotation={[-Math.PI / 2, 0, Math.PI / 2]}
      renderOrder={4 + layer}
    >
      <ringGeometry args={[inner, outer, sides]} />
      <meshBasicMaterial color={color} depthWrite={false} toneMapped={false} />
    </mesh>
  ))
}

/** The tower a press would build: white, because it isn't there yet. */
function GhostTower() {
  return (
    <group scale={1.12}>
      <KenneyModel
        path={MODEL_PATHS.arcaneTower}
        castShadow={false}
        receiveShadow={false}
        material={<meshLambertMaterial color={WHITE} />}
      />
    </group>
  )
}

/**
 * Marks the hex the player aims at and how far a tower there reaches. A tower
 * stands on it only when a press would build one.
 */
export function AimMarker() {
  const aim = useGameStore((state) => state.aim)
  const reading = useAimReading()
  if (aim === null || reading === null) return null

  const [x, , z] = hexToWorld(aim)
  return (
    <group position={[x, 0.215, z]}>
      <Outline radius={HEX_RADIUS} sides={6} />
      <Outline radius={TOWER_STATS.pulseTower.range} sides={96} />
      {canBuildAt(reading) ? <GhostTower /> : null}
    </group>
  )
}
