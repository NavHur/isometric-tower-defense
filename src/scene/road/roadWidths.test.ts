import { describe, expect, it } from 'vite-plus/test'
import { AIMED_WIDTH, heldWidth } from './roadWidths'

function widthUnder(towers: number) {
  const held = Array.from({ length: towers }, () => ({ from: 0, to: 2 }))
  return heldWidth(held)(1)
}

describe('heldWidth', () => {
  it('widens with each of the first three towers', () => {
    expect(widthUnder(0)).toBe(0)
    expect(widthUnder(2)).toBeGreaterThan(widthUnder(1))
    expect(widthUnder(3)).toBeGreaterThan(widthUnder(2))
  })

  it.each([4, 9])('leaves white around the ink of %d towers', (towers) => {
    expect(widthUnder(towers)).toBeLessThan(AIMED_WIDTH)
  })
})
