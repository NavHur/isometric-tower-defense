import { describe, expect, it } from 'vite-plus/test'
import { AIMED_WIDTH, heldWidth } from './roadWidths'

function widthUnder(towers: number) {
  const held = Array.from({ length: towers }, () => ({ from: 0, to: 2 }))
  return heldWidth(held)(1)
}

describe('heldWidth', () => {
  it('draws nothing on road that no tower holds', () => {
    expect(widthUnder(0)).toBe(0)
  })

  it.each([1, 2, 3, 4, 8, 11])('widens for tower %d', (towers) => {
    expect(widthUnder(towers)).toBeGreaterThan(widthUnder(towers - 1))
  })

  it.each([4, 11])('leaves white around the ink of %d towers', (towers) => {
    expect(widthUnder(towers)).toBeLessThan(AIMED_WIDTH)
  })
})
