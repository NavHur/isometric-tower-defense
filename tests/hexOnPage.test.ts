import { describe, expect, it } from 'vite-plus/test'
import type { HexPosition } from '../src/game/types/towerDefense.ts'
import { clickTargetInCanvas, tileInCanvas } from './hexOnPage.ts'
import type { Size } from './hexOnPage.ts'

/** The middle of the island's extent, which falls between hexes. */
const BOARD_CENTRE: HexPosition = { q: 0.5, r: -1 }
/** The board fits this canvas at 50 pixels per world unit. */
const CANVAS: Size = { width: 1250, height: 875 }

// Expected pixels are worked out by hand from the camera at (11, 12, 12)
// looking at the origin: |camera| = sqrt(409), its ground distance sqrt(265).
describe('tileInCanvas', () => {
  it('puts the middle of the board at the middle of the canvas', () => {
    const { x, y } = tileInCanvas(BOARD_CENTRE, CANVAS)

    expect(x).toBeCloseTo(625)
    expect(y).toBeCloseTo(437.5)
  })

  it.each([
    { name: 'a canvas the board fits', canvas: CANVAS, zoom: 50 },
    {
      name: 'a canvas too small for it',
      canvas: { width: 250, height: 175 },
      zoom: 15,
    },
    {
      name: 'a canvas with room to spare',
      canvas: { width: 2500, height: 1750 },
      zoom: 62,
    },
    {
      name: 'a canvas its width limits',
      canvas: { width: 1000, height: 875 },
      zoom: 40,
    },
    {
      name: 'a canvas its height limits',
      canvas: { width: 1250, height: 700 },
      zoom: 40,
    },
  ])('steps one hex east down and to the right in $name', (example) => {
    const from = tileInCanvas({ q: 0, r: 0 }, example.canvas)
    const to = tileInCanvas({ q: 1, r: 0 }, example.canvas)

    expect(to.x - from.x).toBeCloseTo((12 / Math.sqrt(265)) * example.zoom)
    expect(to.y - from.y).toBeCloseTo(
      ((11 * 12) / Math.sqrt(265 * 409)) * example.zoom,
    )
  })
})

describe('tileInCanvas across rows', () => {
  it('steps two rows south down and to the left', () => {
    const from = tileInCanvas({ q: 0, r: 0 }, CANVAS)
    const to = tileInCanvas({ q: -1, r: 2 }, CANVAS)

    // The two hexes are sqrt(3) world units apart along z alone.
    expect(to.x - from.x).toBeCloseTo(
      ((-11 * Math.sqrt(3)) / Math.sqrt(265)) * 50,
    )
    expect(to.y - from.y).toBeCloseTo(
      ((144 * Math.sqrt(3)) / Math.sqrt(265 * 409)) * 50,
    )
  })
})

describe('clickTargetInCanvas', () => {
  it('sits straight above the tile by the height of the target', () => {
    const tile = tileInCanvas({ q: -1, r: 3 }, CANVAS)
    const target = clickTargetInCanvas({ q: -1, r: 3 }, CANVAS)

    expect(target.x).toBeCloseTo(tile.x)
    // The target floats 0.245 world units above the tile.
    expect(tile.y - target.y).toBeCloseTo(0.245 * Math.sqrt(265 / 409) * 50)
  })
})
