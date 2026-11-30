import type { RouteSides } from '../../game/route'
import {
  directionSeparation,
  rotateDirection,
} from '../../game/utils/hexCoordinates'
import type { HexDirection } from '../../game/utils/hexCoordinates'

export interface PathPresentation {
  kind: 'start' | 'end' | 'straight' | 'corner' | 'cornerSharp'
  rotation: number
}

/** The sides each unrotated path model connects. */
const PATH_CONNECTIONS = {
  start: ['west'],
  end: ['west'],
  straight: ['east', 'west'],
  cornerSharp: ['northwest', 'west'],
  corner: ['northeast', 'west'],
} as const satisfies Record<PathPresentation['kind'], readonly HexDirection[]>

const ROTATION_STEPS = [0, 1, 2, 3, 4, 5] as const

function rotatedSetMatches(
  baseDirections: readonly HexDirection[],
  desiredDirections: readonly HexDirection[],
  rotationSteps: number,
) {
  const rotated = new Set(
    baseDirections.map((direction) =>
      rotateDirection(direction, rotationSteps),
    ),
  )
  return desiredDirections.every((direction) => rotated.has(direction))
}

function cornerKind(
  left: HexDirection,
  right: HexDirection,
): PathPresentation['kind'] {
  const separation = directionSeparation(left, right)
  if (separation === 3) return 'straight'
  return separation === 1 ? 'cornerSharp' : 'corner'
}

function pathKind(entry: HexDirection | null, exit: HexDirection | null) {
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
  const kind = pathKind(sides.entry, sides.exit)
  const connections = [sides.entry, sides.exit].filter((side) => side !== null)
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
