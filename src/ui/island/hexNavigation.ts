import { MAP_POSITIONS, terrainAt } from '../../game/terrain'
import type { HexPosition } from '../../game/types/towerDefense'
import { hexOffset } from '../../scene/camera/boardView'
import type { BoardView } from '../../scene/camera/boardView'

/** Every hex a tower can stand on, which are the hexes the keyboard visits. */
export const OPEN_HEXES: readonly HexPosition[] = MAP_POSITIONS.filter(
  (position) => terrainAt(position).kind === 'open',
)

/** A distance on the screen, in world units. */
type Way = { readonly right: number; readonly up: number }

/** Which way each arrow key points on the screen. */
const ARROWS: ReadonlyMap<string, Way> = new Map([
  ['ArrowRight', { right: 1, up: 0 }],
  ['ArrowLeft', { right: -1, up: 0 }],
  ['ArrowUp', { right: 0, up: 1 }],
  ['ArrowDown', { right: 0, up: -1 }],
])

/** A hex this many times farther across than along is in another direction. */
const WIDEST_ANGLE = 1.2
/** Prefers a hex straight ahead to a nearer one off to the side. */
const ASIDE_COST = 2

/** How poorly `end` answers an arrow pressed at `start`; Infinity if it can't. */
function costOfMove(start: Way, end: Way, arrow: Way): number {
  const right = end.right - start.right
  const up = end.up - start.up
  const along = right * arrow.right + up * arrow.up
  const aside = Math.abs(right * arrow.up - up * arrow.right)
  const liesThatWay = along > 0 && aside <= along * WIDEST_ANGLE
  return liesThatWay ? along + aside * ASIDE_COST : Infinity
}

/**
 * The index of the open hex an arrow key leads to from `from`, by where they
 * show on the screen. Null when nothing lies that way or for another key.
 */
export function hexTowards(
  from: number,
  key: string,
  view: BoardView,
): number | null {
  const arrow = ARROWS.get(key)
  if (!arrow) return null
  const start = hexOffset(view, OPEN_HEXES[from])
  const costs = OPEN_HEXES.map((position) =>
    costOfMove(start, hexOffset(view, position), arrow),
  )
  const lowest = Math.min(...costs)
  return lowest === Infinity ? null : costs.indexOf(lowest)
}
