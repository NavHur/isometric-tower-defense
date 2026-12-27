import { describe, expect, it } from 'vite-plus/test'
import {
  ENEMY_STATS,
  STARTING_CURRENCY,
  TOWER_STATS,
} from '../../game/config/balance'
import { WAVES } from '../../game/config/waves'
import { ROUTE_LENGTH } from '../../game/route'
import {
  LINE_DEPTH,
  holdProfile,
  inkUnderAim,
  letterWeight,
  lineDepths,
  linePath,
} from './linePath'

const WHOLE_ROAD = { from: 0, to: ROUTE_LENGTH }
/** As little road as any hex on the island reaches. */
const SHORTEST_REACH = { from: 10, to: 10.54 }
/** The finest depth a path is written with. */
const DRAWN = 0.1

/** The hold of a road that this many towers hold from end to end. */
function heldBy(towers: number) {
  return holdProfile(Array.from({ length: towers }, () => WHOLE_ROAD))
}

/** How deep the line hangs where this many towers hold it. */
function depthUnder(towers: number) {
  return Math.max(...lineDepths(heldBy(towers)))
}

describe('lineDepths', () => {
  it.each([1, 2, 3, 4, 8, 11])('hangs deeper for tower %d', (towers) => {
    const before = depthUnder(towers - 1)

    expect(depthUnder(towers)).toBeGreaterThan(before + DRAWN)
  })

  it('fits the drawing when every tower a run can buy overlaps', () => {
    const rewards = WAVES.flat().map(({ kind }) => ENEMY_STATS[kind].reward)
    const gold = rewards.reduce(
      (sum, reward) => sum + reward,
      STARTING_CURRENCY,
    )
    const towers = Math.floor(gold / TOWER_STATS.pulseTower.cost)

    expect(depthUnder(towers)).toBeLessThanOrEqual(LINE_DEPTH)
  })

  it('keeps the depth of a stretch when towers crowd another', () => {
    const single = { from: 20, to: 22 }
    const crowd = Array.from({ length: 4 }, () => ({ from: 2, to: 4 }))
    const alone = lineDepths(holdProfile([single]))
    const crowded = lineDepths(holdProfile([single, ...crowd]))

    expect(crowded.slice(300)).toStrictEqual(alone.slice(300))
  })
})

describe('inkUnderAim', () => {
  it.each([0, 1, 3, 8])('leaves white to see over %d towers', (towers) => {
    const ink = inkUnderAim(heldBy(towers), heldBy(towers + 1))
    const white = depthUnder(towers + 1) - Math.max(...ink)

    expect(white).toBeGreaterThan(7)
  })

  it.each([0, 1, 3, 8])(
    'leaves white to see for a short reach over %d towers',
    (towers) => {
      const held = Array.from({ length: towers }, () => WHOLE_ROAD)
      const withAim = holdProfile([...held, SHORTEST_REACH])
      const ink = inkUnderAim(holdProfile(held), withAim)
      const white = lineDepths(withAim).map((depth, at) => depth - ink[at])

      expect(Math.max(...white)).toBeGreaterThan(7)
    },
  )

  it('draws what is held in full where the aim adds nothing', () => {
    const held = heldBy(4)

    expect(inkUnderAim(held, held)).toStrictEqual(lineDepths(held))
  })
})

describe('linePath', () => {
  it('runs the width of the drawing, as deep as it is told', () => {
    const path = linePath(lineDepths(heldBy(0)))

    expect(path.startsWith('M1000 0L0 0L0.0 7.0')).toBe(true)
    expect(path.endsWith('L1000.0 7.0Z')).toBe(true)
  })
})

describe('letterWeight', () => {
  const gateHalf = holdProfile([{ from: 0, to: ROUTE_LENGTH / 2 }])

  it('is lightest over open road and heavier where a tower holds it', () => {
    expect(letterWeight(gateHalf, 12, 13)).toBe(200)
    expect(letterWeight(gateHalf, 0, 13)).toBeGreaterThan(700)
  })

  it('reaches the heaviest weight where two towers hold the road', () => {
    const doubled = holdProfile([WHOLE_ROAD, WHOLE_ROAD])

    expect(letterWeight(doubled, 6, 13)).toBe(1000)
  })
})
