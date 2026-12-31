import { describe, expect, it } from 'vite-plus/test'
import { TOWER_STATS } from '../config/balance'
import { ROUTE_LENGTH, routePointAt } from '../route'
import { MAP_POSITIONS, terrainAt } from '../terrain'
import type { HexPosition } from '../types/towerDefense'
import { worldDistance } from '../utils/hexCoordinates'
import { heldSteps, holdAt, roadReach } from './roadReach'

const OPEN_HEXES = MAP_POSITIONS.filter(
  (position) => terrainAt(position).kind === 'open',
)

function reachFrom(position: HexPosition) {
  return roadReach({ kind: 'pulseTower', position })
}

/** Points along the road, none of them exactly at the edge of a range. */
const ROAD_POINTS = Array.from(
  { length: ROUTE_LENGTH * 10 },
  (_, index) => index / 10 + 0.03,
)

describe('roadReach', () => {
  it('holds the road exactly where a tower can hit a creature', () => {
    const { range } = TOWER_STATS.pulseTower
    const disagreements = OPEN_HEXES.flatMap((position) =>
      ROAD_POINTS.filter((progress) => {
        const canHit = worldDistance(routePointAt(progress), position) <= range
        return canHit !== holdAt(reachFrom(position), progress) > 0
      }).map((progress) => ({ position, progress })),
    )

    expect(disagreements).toStrictEqual([])
  })

  it('holds one stretch, from where the road comes in range to where it leaves', () => {
    const { range } = TOWER_STATS.pulseTower
    const tower = { q: 3, r: 0 }
    const [stretch, ...rest] = reachFrom(tower)
    const ends = [stretch.from, stretch.to].map((end) =>
      worldDistance(routePointAt(end), tower),
    )

    expect(rest).toStrictEqual([])
    expect(ends[0]).toBeCloseTo(range)
    expect(ends[1]).toBeCloseTo(range)
  })

  it('holds nothing from a hex too far from the road', () => {
    const outOfReach = OPEN_HEXES.filter(
      (position) => reachFrom(position).length === 0,
    )

    expect(outOfReach).toHaveLength(16)
  })
})

describe('heldSteps', () => {
  it('adds stretches that lie apart', () =>
    expect(
      heldSteps([
        { from: 8, to: 10 },
        { from: 1, to: 2.5 },
      ]),
    ).toBeCloseTo(3.5))

  it('counts road that two towers hold once', () =>
    expect(
      heldSteps([
        { from: 1, to: 6 },
        { from: 2, to: 3 },
        { from: 4, to: 8 },
      ]),
    ).toBeCloseTo(7))

  it('is zero before the first tower', () => expect(heldSteps([])).toBe(0))
})
