import { describe, expect, it } from 'vite-plus/test'
import { ROUTE_CELLS, routeSidesAt } from './route'
import { MAP_POSITIONS, terrainAt, WATER_POSITIONS } from './terrain'
import type { Terrain } from './terrain'

function landCount(kind: Terrain['kind']) {
  return MAP_POSITIONS.filter((position) => terrainAt(position).kind === kind)
    .length
}

describe('terrainAt', () => {
  it('splits the 149 land hexes into route, scenery, and open ground', () => {
    expect(MAP_POSITIONS).toHaveLength(149)
    expect(landCount('route')).toBe(ROUTE_CELLS.length)
    expect(landCount('scenery')).toBe(24)
    expect(landCount('open')).toBe(149 - ROUTE_CELLS.length - 24)
    expect(landCount('water')).toBe(0)
  })

  it('reports the sides the route passes through on a route hex', () => {
    const [gate] = ROUTE_CELLS

    expect(terrainAt(gate)).toStrictEqual({
      kind: 'route',
      sides: routeSidesAt(gate),
    })
  })

  it('names what stands on a scenery hex', () => {
    expect(terrainAt({ q: -8, r: 4 })).toStrictEqual({
      kind: 'scenery',
      scenery: 'forest',
    })
    expect(terrainAt({ q: 7, r: -3 })).toStrictEqual({
      kind: 'scenery',
      scenery: 'wizardTower',
    })
  })

  it('treats the bordering ring and the open sea alike as water', () => {
    for (const position of WATER_POSITIONS) {
      expect(terrainAt(position)).toStrictEqual({ kind: 'water' })
    }

    expect(terrainAt({ q: 100, r: 100 })).toStrictEqual({ kind: 'water' })
  })
})
