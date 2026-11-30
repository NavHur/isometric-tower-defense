import type { RouteSides } from '../../game/route'
import { HEX_DIRECTIONS } from '../../game/utils/hexCoordinates'

export interface PathPresentation {
  kind: 'start' | 'end' | 'straight' | 'corner' | 'cornerSharp'
  rotation: number
}

/** The sides each unrotated path model connects, as HEX_DIRECTIONS indices. */
const PATH_CONNECTIONS = {
  start: [3],
  end: [3],
  straight: [0, 3],
  cornerSharp: [2, 3],
  corner: [1, 3],
} as const

const ROTATION_STEPS = [0, 1, 2, 3, 4, 5] as const

function rotatedSetMatches(
  baseDirections: readonly number[],
  desiredDirections: readonly number[],
  rotationSteps: number,
) {
  const rotated = new Set(
    baseDirections.map((direction) => (direction + rotationSteps) % 6),
  )
  return desiredDirections.every((direction) => rotated.has(direction))
}

function cornerKind(left: number, right: number): PathPresentation['kind'] {
  const separation = Math.min((left - right + 6) % 6, (right - left + 6) % 6)
  if (separation === 3) return 'straight'
  return separation === 1 ? 'cornerSharp' : 'corner'
}

function pathKind(entry: number | null, exit: number | null) {
  if (entry === null) return 'start'
  if (exit === null) return 'end'
  return cornerKind(entry, exit)
}

/**
 * The path model and its rotation for a cell with these route sides. Each
 * kind is chosen by how far apart the sides are, so a rotation always fits.
 */
export function getPathPresentation(sides: RouteSides): PathPresentation {
  if (sides.entry === sides.exit)
    throw new Error(`A path cannot enter and exit through ${sides.exit}`)
  const [entry, exit] = [sides.entry, sides.exit].map((side) =>
    side === null ? null : HEX_DIRECTIONS.indexOf(side),
  )
  const kind = pathKind(entry, exit)
  const connections = [entry, exit].filter((side) => side !== null)
  const steps = ROTATION_STEPS.find((candidate) =>
    rotatedSetMatches(PATH_CONNECTIONS[kind], connections, candidate),
  )
  if (steps === undefined)
    throw new Error(
      `No ${kind} rotation joins ${sides.entry ?? 'start'} and ${sides.exit ?? 'end'}`,
    )
  return { kind, rotation: steps * (Math.PI / 3) }
}

/** How far above its tile a build tile's invisible click target sits. */
export const BUILD_TARGET_LIFT = 0.245
