import { describe, expect, it } from 'vite-plus/test'
import { ROUTE_LENGTH } from '../../game/route'
import {
  LINE_DEPTH,
  holdProfile,
  inkUnderAim,
  letterWeight,
  linePath,
} from './linePath'

const WHOLE_ROAD = { from: 0, to: ROUTE_LENGTH }

function depthsOf(profile: readonly number[]) {
  const points = linePath(profile).split(/[LMZ]/u)
  return points.map((point) => Number(point.split(' ')[1] ?? 0))
}

function overlapping(towers: number) {
  return Array.from({ length: towers }, () => WHOLE_ROAD)
}

/** How deep the line hangs at its deepest. */
function deepest(towers: number) {
  const profile = holdProfile(overlapping(towers))
  return Math.max(...depthsOf(profile))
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

describe('a stretch held by one tower', () => {
  const single = { from: 20, to: 22 }
  const crowd = Array.from({ length: 4 }, () => ({ from: 2, to: 4 }))

  it('keeps its depth however many towers hold another', () => {
    const alone = depthsOf(holdProfile([single]))
    const crowded = depthsOf(holdProfile([single, ...crowd]))

    expect(crowded.slice(300)).toStrictEqual(alone.slice(300))
  })
})

describe('inkUnderAim', () => {
  it.each([3, 4])('leaves white showing where %d towers hold', (towers) => {
    const held = holdProfile(overlapping(towers))
    const withAim = holdProfile(overlapping(towers + 1))
    const ink = depthsOf(inkUnderAim(held, withAim))

    expect(Math.max(...ink)).toBeLessThan(Math.max(...depthsOf(withAim)))
  })

  it('draws what is held in full where the aim adds nothing', () => {
    const held = holdProfile(overlapping(4))

    expect(depthsOf(inkUnderAim(held, held))).toStrictEqual(depthsOf(held))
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
