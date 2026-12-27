import { describe, expect, it } from 'vite-plus/test'
import { ROUTE_LENGTH } from '../../game/route'
import { LINE_DEPTH, holdProfile, letterWeight, linePath } from './linePath'

const WHOLE_ROAD = { from: 0, to: ROUTE_LENGTH }

/** How deep the line hangs at its deepest. */
function deepest(towers: number) {
  const profile = holdProfile(Array.from({ length: towers }, () => WHOLE_ROAD))
  const points = linePath(profile, towers).split(/[LMZ]/u)
  const depths = points.map((point) => Number(point.split(' ')[1] ?? 0))
  return Math.max(...depths)
}

describe('linePath', () => {
  it('hangs deeper for every tower that holds the road', () => {
    expect(deepest(1)).toBeGreaterThan(deepest(0))
    expect(deepest(2)).toBeGreaterThan(deepest(1))
    expect(deepest(3)).toBeGreaterThan(deepest(2))
  })

  it('never hangs out of the drawing, however many towers overlap', () => {
    expect(deepest(12)).toBeLessThanOrEqual(LINE_DEPTH)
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
