import { TOWER_STATS } from '../config/balance'
import { ROUTE_CELLS, ROUTE_LENGTH } from '../route'
import { MAP_POSITIONS } from '../terrain'
import type { HexPosition, TowerKind, TowerState } from '../types/towerDefense'
import { hexKey, hexToWorld } from '../utils/hexCoordinates'

/** An unbroken run of the road, between two path progresses. */
export type Stretch = { readonly from: number; readonly to: number }

/** What a tower's reach depends on: what it is and where it stands. */
export type TowerSite = Pick<TowerState, 'kind' | 'position'>

type GroundPoint = { readonly x: number; readonly z: number }

function groundPoint(position: HexPosition): GroundPoint {
  const [x, , z] = hexToWorld(position)
  return { x, z }
}

/**
 * How far along the road step leaving cell `index` a tower is nearest to it,
 * and how far off the step's line the tower stands. A step joins the centres
 * of neighbouring cells, one world unit apart, so distance is path progress.
 */
function nearestOnStep(index: number, tower: GroundPoint) {
  const start = groundPoint(ROUTE_CELLS[index])
  const end = groundPoint(ROUTE_CELLS[index + 1])
  const alongX = end.x - start.x
  const alongZ = end.z - start.z
  const closest = (tower.x - start.x) * alongX + (tower.z - start.z) * alongZ
  const missedBy = Math.hypot(
    start.x + alongX * closest - tower.x,
    start.z + alongZ * closest - tower.z,
  )
  return { closest, missedBy }
}

/** The part of that step within `range` of the tower, or none. */
function reachAlongStep(
  index: number,
  tower: GroundPoint,
  range: number,
): readonly Stretch[] {
  const { closest, missedBy } = nearestOnStep(index, tower)
  if (missedBy > range) return []
  const half = Math.sqrt(range * range - missedBy * missedBy)
  const from = Math.max(0, closest - half)
  const to = Math.min(1, closest + half)
  return from < to ? [{ from: index + from, to: index + to }] : []
}

/** Joins stretches that meet at a cell's centre; they arrive in road order. */
function joinStretches(stretches: readonly Stretch[]): readonly Stretch[] {
  const joined: Stretch[] = []
  for (const stretch of stretches) {
    const last = joined.at(-1)
    if (last?.to === stretch.from)
      joined.splice(-1, 1, { from: last.from, to: stretch.to })
    else joined.push(stretch)
  }
  return joined
}

function roadWithin(position: HexPosition, range: number): readonly Stretch[] {
  const tower = groundPoint(position)
  return joinStretches(
    Array.from({ length: ROUTE_LENGTH }, (_, index) =>
      reachAlongStep(index, tower, range),
    ).flat(),
  )
}

/** The road and the ranges never change, so each hex's reach is worked out once. */
const REACH_BY_HEX = {
  pulseTower: new Map(
    MAP_POSITIONS.map((position) => [
      hexKey(position),
      roadWithin(position, TOWER_STATS.pulseTower.range),
    ]),
  ),
} satisfies Record<TowerKind, ReadonlyMap<string, readonly Stretch[]>>

const NO_ROAD: readonly Stretch[] = []

/**
 * The stretches of road a tower on this land hex holds: every point of them is
 * within its range. The same hex always gives the same array.
 */
export function roadReach({ kind, position }: TowerSite): readonly Stretch[] {
  return REACH_BY_HEX[kind].get(hexKey(position)) ?? NO_ROAD
}

/** How many of these stretches hold the road at `pathProgress`. */
export function holdAt(
  stretches: readonly Stretch[],
  pathProgress: number,
): number {
  return stretches.filter(
    ({ from, to }) => from <= pathProgress && pathProgress <= to,
  ).length
}

/** How many road steps these stretches hold, counting an overlap once. */
export function heldSteps(stretches: readonly Stretch[]): number {
  const inRoadOrder = [...stretches]
  inRoadOrder.sort((left, right) => left.from - right.from)
  let steps = 0
  let heldTo = 0
  for (const { from, to } of inRoadOrder) {
    steps += Math.max(0, to - Math.max(from, heldTo))
    heldTo = Math.max(heldTo, to)
  }
  return steps
}
