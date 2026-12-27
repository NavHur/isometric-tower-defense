import { ROUTE_CELLS, ROUTE_LENGTH } from '../../game/route'
import { hexToWorld } from '../../game/utils/hexCoordinates'

type Point = { readonly x: number; readonly z: number }

const SAMPLES_PER_STEP = 12
const SAMPLE_COUNT = ROUTE_LENGTH * SAMPLES_PER_STEP

function blend(from: Point, to: Point, ratio: number): Point {
  return {
    x: from.x + (to.x - from.x) * ratio,
    z: from.z + (to.z - from.z) * ratio,
  }
}

const CENTRES: readonly Point[] = ROUTE_CELLS.map((cell) => {
  const [x, , z] = hexToWorld(cell)
  return { x, z }
})

/** Where the road crosses from cell `index` into the next, or would. */
function crossingAfter(index: number): Point {
  const cell = Math.max(0, Math.min(index, ROUTE_LENGTH - 1))
  return blend(CENTRES[cell], CENTRES[cell + 1], index - cell + 0.5)
}

/** The middle of the drawn road, which rounds each bend inside its cell. */
function roadMiddle(pathProgress: number) {
  const cell = Math.round(pathProgress)
  const ratio = pathProgress - cell + 0.5
  const entering = blend(crossingAfter(cell - 1), CENTRES[cell], ratio)
  const leaving = blend(CENTRES[cell], crossingAfter(cell), ratio)
  const heading = Math.atan2(leaving.x - entering.x, leaving.z - entering.z)
  return { ...blend(entering, leaving, ratio), heading }
}

/** The left and right edge of the ribbon at one sample, as x, y, z triples. */
function edgesAt(sample: number, widthAt: (pathProgress: number) => number) {
  const pathProgress = sample / SAMPLES_PER_STEP
  const { x, z, heading } = roadMiddle(pathProgress)
  const half = widthAt(pathProgress) / 2
  const acrossX = Math.cos(heading) * half
  const acrossZ = -Math.sin(heading) * half
  return [x + acrossX, 0, z + acrossZ, x - acrossX, 0, z - acrossZ]
}

/**
 * A flat ribbon along the whole road, `widthAt` wide at each path progress
 * and closed to nothing where that is zero.
 */
export function roadRibbon(widthAt: (pathProgress: number) => number) {
  const positions = Array.from({ length: SAMPLE_COUNT + 1 }, (_, sample) =>
    edgesAt(sample, widthAt),
  ).flat()
  const triangles = Array.from({ length: SAMPLE_COUNT }, (_, sample) => {
    const first = sample * 2
    return [first, first + 1, first + 2, first + 2, first + 1, first + 3]
  }).flat()
  return { positions: new Float32Array(positions), triangles }
}
