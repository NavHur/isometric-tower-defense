import { describe, expect, it } from 'vite-plus/test'
import { MAP_POSITIONS } from './config/map'
import {
  hasReachedCastle,
  isOnRoute,
  ROUTE_CELLS,
  ROUTE_LENGTH,
  routeHeadingAt,
  routePointAt,
  routeSidesAt,
} from './route'
import type { HexPosition } from './types/towerDefense'
import {
  HEX_DIRECTIONS,
  HEX_STEPS,
  hexDistance,
  hexKey,
} from './utils/hexCoordinates'
import type { HexDirection } from './utils/hexCoordinates'

const [GATE] = ROUTE_CELLS
const CASTLE = ROUTE_CELLS[ROUTE_LENGTH]
const OFF_ROUTE = { q: -1, r: 3 }
/** Each step of the route: the cell it leaves and the cell it reaches. */
const STEPS = ROUTE_CELLS.slice(1).map((to, index) => ({
  index,
  from: ROUTE_CELLS[index],
  to,
}))

function neighbour(from: HexPosition, direction: HexDirection | null) {
  if (direction === null) return null
  const step = HEX_STEPS[direction]
  return { q: from.q + step.q, r: from.r + step.r }
}

function sidesOf(cell: HexPosition) {
  const sides = routeSidesAt(cell)
  if (!sides) throw new Error(`Route cell ${hexKey(cell)} has no sides`)
  return sides
}

/** The cells each route cell's sides lead to, by its sides. */
function sideNeighbours(cell: HexPosition) {
  const { entry, exit } = sidesOf(cell)
  return { entry: neighbour(cell, entry), exit: neighbour(cell, exit) }
}

/** The cells either side of the route cell at `index`, by travel order. */
function adjacentCells(index: number) {
  return {
    entry: index === 0 ? null : ROUTE_CELLS[index - 1],
    exit: ROUTE_CELLS.at(index + 1) ?? null,
  }
}

/** How many sixths of a turn apart a through cell's two sides are, 0 to 3. */
function sideSeparation(cell: HexPosition) {
  const { entry, exit } = sidesOf(cell)
  if (entry === null || exit === null)
    throw new Error(`Route cell ${hexKey(cell)} is an end`)
  const apart = Math.abs(
    HEX_DIRECTIONS.indexOf(entry) - HEX_DIRECTIONS.indexOf(exit),
  )
  return Math.min(apart, 6 - apart)
}

describe('route', () => {
  it('runs from the rune gate at (-9, 2) to the castle at (9, -8)', () => {
    expect(GATE).toStrictEqual({ q: -9, r: 2 })
    expect(CASTLE).toStrictEqual({ q: 9, r: -8 })
    expect(routePointAt(1.5)).toStrictEqual({ q: -7.5, r: 2 })
    expect(routePointAt(999)).toStrictEqual({ q: 9, r: -8 })
  })

  it('runs 26 cells, so the castle sits at path progress 25', () => {
    expect(ROUTE_CELLS).toHaveLength(26)
    expect(ROUTE_LENGTH).toBe(25)
    expect(routePointAt(ROUTE_LENGTH)).toStrictEqual(CASTLE)
  })

  it('steps only between axial neighbours and never revisits a cell', () => {
    expect(STEPS.map(({ from, to }) => hexDistance(from, to))).toStrictEqual(
      STEPS.map(() => 1),
    )
    expect(new Set(ROUTE_CELLS.map((cell) => hexKey(cell))).size).toBe(26)
  })

  it('names each cell’s sides after its neighbouring route cells', () => {
    expect(ROUTE_CELLS.map((cell) => sideNeighbours(cell))).toStrictEqual(
      ROUTE_CELLS.map((_, index) => adjacentCells(index)),
    )
  })

  it('turns only gently, never sharper than 60 degrees', () => {
    const separations = ROUTE_CELLS.slice(1, -1).map((cell) =>
      sideSeparation(cell),
    )
    expect(Math.min(...separations)).toBe(2)
  })

  it('lies wholly on the island and reports membership per hex', () => {
    const onRoute = MAP_POSITIONS.filter((position) => isOnRoute(position))
    expect(onRoute).toHaveLength(ROUTE_CELLS.length)
    expect(isOnRoute(OFF_ROUTE)).toBe(false)
    expect(routeSidesAt(OFF_ROUTE)).toBeUndefined()
  })

  it('interpolates between neighbouring cell centres', () => {
    expect(STEPS.map(({ index }) => routePointAt(index + 0.5))).toStrictEqual(
      STEPS.map(({ from, to }) => ({
        q: (from.q + to.q) / 2,
        r: (from.r + to.r) / 2,
      })),
    )
    expect(STEPS.map(({ index }) => routePointAt(index))).toStrictEqual(
      STEPS.map(({ from }) => from),
    )
  })

  it('clamps path progress to the rune gate and the castle', () => {
    expect(routePointAt(-3)).toStrictEqual(GATE)
    expect(routePointAt(999)).toStrictEqual(CASTLE)
    expect(routeHeadingAt(-3)).toBe(sidesOf(GATE).exit)
    expect(routeHeadingAt(999)).toBe(routeHeadingAt(ROUTE_LENGTH - 0.5))
  })

  it('heads toward the next cell from anywhere along a step', () => {
    for (const offset of [0, 0.5, 0.99]) {
      const reached = STEPS.map(({ index, from }) =>
        neighbour(from, routeHeadingAt(index + offset)),
      )
      expect(reached).toStrictEqual(STEPS.map(({ to }) => to))
    }
  })

  it('leaks an enemy once it reaches the castle', () => {
    expect(hasReachedCastle(ROUTE_LENGTH - 0.01)).toBe(false)
    expect(hasReachedCastle(ROUTE_LENGTH)).toBe(true)
  })
})
