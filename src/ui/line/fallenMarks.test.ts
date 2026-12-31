import { describe, expect, it } from 'vite-plus/test'
import { ROUTE_LENGTH } from '../../game/route'
import type { EndedWalk } from '../../game/session/runSession'
import { fallenMarks, tallestPile } from './fallenMarks'

function walkTo(pathProgress: number): EndedWalk {
  return { wave: 1, enemyKind: 'normal', pathProgress }
}

describe('fallenMarks', () => {
  it('piles up creatures that fell in the same place', () => {
    const marks = fallenMarks([walkTo(10), walkTo(18), walkTo(10.1)])

    expect(marks.map(({ under }) => under)).toStrictEqual([0, 0, 1])
    expect(marks[2].at).toBe(marks[0].at)
    expect(tallestPile(marks)).toBe(2)
  })

  it('marks a creature within half a step of where it fell', () => {
    const [mark] = fallenMarks([walkTo(10)])

    expect(Math.abs(mark.at * ROUTE_LENGTH - 10)).toBeLessThan(0.5)
  })

  it('knows a mark again once earlier waves are shown with it', () => {
    const latest = { ...walkTo(10), wave: 2 }
    const [alone] = fallenMarks([latest])
    const [, joined] = fallenMarks([walkTo(10), latest])

    expect(joined.key).toBe(alone.key)
  })

  it('leaves out creatures that reached the castle', () => {
    expect(fallenMarks([walkTo(ROUTE_LENGTH)])).toStrictEqual([])
    expect(tallestPile([])).toBe(0)
  })
})
