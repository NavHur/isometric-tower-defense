import { useMemo } from 'react'
import { DoubleSide } from 'three'
import { holdAt } from '../../game/rules/roadReach'
import type { Stretch } from '../../game/rules/roadReach'
import { useRoadHold } from '../../game/state/useAim'
import { useGameStore } from '../../game/state/useGameStore'
import { INK, WHITE } from '../palette'
import { roadRibbon } from './roadRibbon'

/** Just above the road's surface, so nothing drawn here sinks into it. */
const ROAD_TOP = 0.245
const AIMED_WIDTH = 0.42
const EDGE_WIDTH = 0.5
const HELD_WIDTH_PER_TOWER = 0.12

type RibbonProps = {
  color: string
  /** Later layers draw over earlier ones. */
  layer: number
  widthAt: (pathProgress: number) => number
}

function Ribbon({ color, layer, widthAt }: RibbonProps) {
  const { positions, triangles } = useMemo(() => roadRibbon(widthAt), [widthAt])
  const indices = useMemo(() => new Uint16Array(triangles), [triangles])
  return (
    <mesh position={[0, ROAD_TOP + layer * 0.004, 0]} renderOrder={layer}>
      <bufferGeometry key={`${positions.length}:${color}`}>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        <bufferAttribute attach="index" args={[indices, 1]} />
      </bufferGeometry>
      <meshBasicMaterial
        color={color}
        side={DoubleSide}
        depthWrite={false}
        toneMapped={false}
      />
    </mesh>
  )
}

function heldWidth(held: readonly Stretch[]) {
  return (pathProgress: number) =>
    Math.min(holdAt(held, pathProgress) * HELD_WIDTH_PER_TOWER, AIMED_WIDTH)
}

function widthWhereAimed(aimed: readonly Stretch[], width: number) {
  return (pathProgress: number) => (holdAt(aimed, pathProgress) > 0 ? width : 0)
}

function HeldRoad() {
  const { held, aimed } = useRoadHold()
  const widths = useMemo(
    () => ({
      edge: widthWhereAimed(aimed, EDGE_WIDTH),
      aimed: widthWhereAimed(aimed, AIMED_WIDTH),
      held: heldWidth(held),
    }),
    [held, aimed],
  )
  return (
    <>
      <Ribbon color={INK} layer={1} widthAt={widths.edge} />
      <Ribbon color={WHITE} layer={2} widthAt={widths.aimed} />
      <Ribbon color={INK} layer={3} widthAt={widths.held} />
    </>
  )
}

/** While the player aims, the road shows what is held and what the aim adds. */
export function RoadHold() {
  const isAiming = useGameStore((state) => state.aim !== null)
  return isAiming ? <HeldRoad /> : null
}
