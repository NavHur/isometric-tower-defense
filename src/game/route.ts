import type { HexPoint, HexPosition } from './types/towerDefense'
import { HEX_DIRECTIONS, HEX_STEPS, hexKey } from './utils/hexCoordinates'
import type { HexDirection } from './utils/hexCoordinates'

/** One straight stretch of the route: a direction and how many cells it walks. */
type RouteLeg = readonly [direction: HexDirection, cells: number]

const ROUTE_START: HexPosition = { q: -9, r: 2 }

/** The authored S-curve from the rune gate to the castle. */
const ROUTE_LEGS: readonly RouteLeg[] = [
  ['east', 3],
  ['southeast', 3],
  ['east', 4],
  ['northeast', 3],
  ['east', 2],
  ['northeast', 2],
  ['northwest', 2],
  ['northeast', 2],
  ['northwest', 2],
  ['northeast', 2],
]

/**
 * The sides of a route cell the route passes through, each named as the
 * direction from the cell's centre to the neighbour on that side. The rune
 * gate cell has no entry and the castle cell has no exit.
 */
export type RouteSides =
  | { readonly entry: null; readonly exit: HexDirection }
  | { readonly entry: HexDirection; readonly exit: HexDirection | null }

/** The direction of travel from each cell to the next, one per step. */
const STEP_DIRECTIONS: readonly HexDirection[] = ROUTE_LEGS.flatMap(
  ([direction, cells]) => Array.from({ length: cells }, () => direction),
)

function walk(from: HexPosition, direction: HexDirection): HexPosition {
  const step = HEX_STEPS[direction]
  return { q: from.q + step.q, r: from.r + step.r }
}

function opposite(direction: HexDirection): HexDirection {
  return HEX_DIRECTIONS[(HEX_DIRECTIONS.indexOf(direction) + 3) % 6]
}

function walkRoute(): readonly HexPosition[] {
  let cell = ROUTE_START
  const cells = [cell]
  for (const direction of STEP_DIRECTIONS) {
    cell = walk(cell, direction)
    cells.push(cell)
  }
  return cells
}

/** Every route cell in travel order, from the rune gate to the castle. */
export const ROUTE_CELLS = walkRoute()

/** The path progress at which an enemy stands on the castle cell. */
export const ROUTE_LENGTH = STEP_DIRECTIONS.length

function sidesAt(index: number): RouteSides {
  const exit = STEP_DIRECTIONS.at(index) ?? null
  if (index === 0) return { entry: null, exit: STEP_DIRECTIONS[0] }
  return { entry: opposite(STEP_DIRECTIONS[index - 1]), exit }
}

const SIDES_BY_KEY = new Map(
  ROUTE_CELLS.map((cell, index) => [hexKey(cell), sidesAt(index)]),
)

/** Whether `position` is a route cell, where nothing may be built. */
export function isOnRoute(position: HexPosition): boolean {
  return SIDES_BY_KEY.has(hexKey(position))
}

/** The sides the route passes through at `position`, or undefined off it. */
export function routeSidesAt(position: HexPosition): RouteSides | undefined {
  return SIDES_BY_KEY.get(hexKey(position))
}

/** Whether an enemy at `pathProgress` has reached the castle and leaks. */
export function hasReachedCastle(pathProgress: number): boolean {
  return pathProgress >= ROUTE_LENGTH
}

function clampProgress(pathProgress: number) {
  return Math.max(0, Math.min(pathProgress, ROUTE_LENGTH))
}

/** The step being walked at `pathProgress`; the castle counts as the last. */
function stepIndexAt(pathProgress: number) {
  return Math.min(Math.floor(clampProgress(pathProgress)), ROUTE_LENGTH - 1)
}

/**
 * The fractional axial point at `pathProgress`, interpolated between
 * neighbouring cell centres and clamped to the rune gate and the castle.
 */
export function routePointAt(pathProgress: number): HexPoint {
  const index = stepIndexAt(pathProgress)
  const ratio = clampProgress(pathProgress) - index
  const step = HEX_STEPS[STEP_DIRECTIONS[index]]
  const from = ROUTE_CELLS[index]
  return { q: from.q + step.q * ratio, r: from.r + step.r * ratio }
}

/** The direction an enemy at `pathProgress` travels, along its current leg. */
export function routeHeadingAt(pathProgress: number): HexDirection {
  return STEP_DIRECTIONS[stepIndexAt(pathProgress)]
}
