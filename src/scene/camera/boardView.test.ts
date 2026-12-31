import { OrthographicCamera, Vector3 } from 'three'
import { describe, expect, it } from 'vite-plus/test'
import { BOARD_CENTER_OFFSET } from '../../game/config/map'
import { MAP_POSITIONS } from '../../game/terrain'
import type { HexPosition } from '../../game/types/towerDefense'
import { hexToWorld } from '../../game/utils/hexCoordinates'
import {
  HEX_RADIUS,
  HEX_TARGET_LIFT,
  LANDSCAPE_VIEW,
  PORTRAIT_VIEW,
  fitBoard,
  hexOffset,
  turnFromLandscape,
} from './boardView'
import type { BoardView } from './boardView'

/** Where Three.js itself draws a hex's target, in world units from the middle. */
function drawnOffset({ camera, target }: BoardView, position: HexPosition) {
  const eye = new OrthographicCamera(-1, 1, 1, -1, 0.1, 100)
  eye.position.set(...target).add(new Vector3(...camera))
  eye.lookAt(...target)
  eye.updateMatrixWorld()
  const point = new Vector3(...hexToWorld(position))
    .add(new Vector3(...BOARD_CENTER_OFFSET))
    .setY(HEX_TARGET_LIFT)
    .project(eye)
  return { right: point.x, up: point.y }
}

describe('hexOffset', () => {
  it.each([
    ['landscape', LANDSCAPE_VIEW],
    ['portrait', PORTRAIT_VIEW],
  ])('agrees with where the %s camera draws each hex', (_, view) => {
    for (const position of MAP_POSITIONS) {
      const drawn = drawnOffset(view, position)
      const offset = hexOffset(view, position)

      expect(offset.right).toBeCloseTo(drawn.right)
      expect(offset.up).toBeCloseTo(drawn.up)
    }
  })
})

describe('fitBoard', () => {
  it.each([
    [1440, 640],
    [2560, 1100],
    [635, 300],
    [390, 364],
    [320, 280],
    [768, 737],
  ])('keeps every land hex whole in a %i by %i stage', (width, height) => {
    const { view, zoom } = fitBoard({ width, height })
    const offsets = MAP_POSITIONS.map((position) => hexOffset(view, position))
    const farthest = Math.max(...offsets.map(({ right }) => Math.abs(right)))
    const highest = Math.max(...offsets.map(({ up }) => Math.abs(up)))

    expect((farthest + HEX_RADIUS / 2) * zoom).toBeLessThanOrEqual(width / 2)
    expect((highest + HEX_RADIUS / 2) * zoom).toBeLessThanOrEqual(height / 2)
  })

  it('turns the island to whichever side shows it larger', () => {
    expect(fitBoard({ width: 1440, height: 640 }).view).toBe(LANDSCAPE_VIEW)
    expect(fitBoard({ width: 390, height: 520 }).view).toBe(PORTRAIT_VIEW)
  })
})

describe('turnFromLandscape', () => {
  it('is how far the camera has walked around the island', () => {
    expect(turnFromLandscape(LANDSCAPE_VIEW)).toBe(0)
    expect(turnFromLandscape(PORTRAIT_VIEW)).toBeCloseTo(1.35, 1)
  })
})
