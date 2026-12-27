import { describe, expect, it } from 'vite-plus/test'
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

/** The hold of a road that this many towers hold from end to end. */
function heldBy(towers: number) {
  return holdProfile(Array.from({ length: towers }, () => WHOLE_ROAD))
}

/** How deep the line hangs where this many towers hold it. */
function depthUnder(towers: number) {
  return Math.max(...lineDepths(heldBy(towers)))
}

describe('lineDepths', () => {
  it.each([1, 2, 3, 4, 8])('hangs deeper for tower %d', (towers) => {
    expect(depthUnder(towers)).toBeGreaterThan(depthUnder(towers - 1))
  })

  it('never hangs out of the drawing, however many towers overlap', () => {
    expect(depthUnder(12)).toBeLessThanOrEqual(LINE_DEPTH)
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

    expect(white).toBeGreaterThan(6)
  })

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
