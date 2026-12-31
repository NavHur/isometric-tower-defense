import { describe, expect, it } from 'vite-plus/test'
import { LANDSCAPE_VIEW, PORTRAIT_VIEW } from '../../scene/camera/boardView'
import type { BoardView } from '../../scene/camera/boardView'
import { OPEN_HEXES, hexTowards } from './hexNavigation'

const ARROWS = ['ArrowRight', 'ArrowLeft', 'ArrowUp', 'ArrowDown']
const VIEWS = [
  ['landscape', LANDSCAPE_VIEW],
  ['portrait', PORTRAIT_VIEW],
] as const

/** Every hex the arrows lead to, however many presses it takes. */
function hexesReachedFrom(start: number, view: BoardView): Set<number> {
  const reached = new Set([start])
  for (const hex of reached) {
    for (const arrow of ARROWS) {
      const next = hexTowards(hex, arrow, view)
      if (next !== null) reached.add(next)
    }
  }
  return reached
}

describe('hexTowards', () => {
  it.each(VIEWS)('leads to every open hex in the %s view', (_, view) => {
    expect(OPEN_HEXES).toHaveLength(99)
    expect(hexesReachedFrom(0, view).size).toBe(OPEN_HEXES.length)
  })

  it('goes nowhere past the last hex or for another key', () => {
    const ends = OPEN_HEXES.filter(
      (_, hex) => hexTowards(hex, 'ArrowRight', LANDSCAPE_VIEW) === null,
    )

    expect(ends.length).toBeGreaterThan(0)
    expect(hexTowards(0, 'Enter', LANDSCAPE_VIEW)).toBeNull()
  })
})
