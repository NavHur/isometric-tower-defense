import type { Page } from '@playwright/test'
import { Data } from 'effect'
import { BOARD_CENTER_OFFSET } from '../src/game/config/map.ts'
import type { HexPosition } from '../src/game/types/towerDefense.ts'
import { hexToWorld } from '../src/game/utils/hexCoordinates.ts'
import { BUILD_TARGET_LIFT } from '../src/scene/board/boardPresentation.ts'
import { baselineZoom } from '../src/scene/camera/baselineZoom.ts'
import { projectToScreenUnits } from '../src/scene/camera/cameraView.ts'

export type Size = { width: number; height: number }
export type Point = { x: number; y: number }

/**
 * The pixel in a canvas of this size where `hex` shows while the camera is not
 * zoomed in. `lift` is the height above the tile, the click target's by default.
 */
export function hexInCanvas(
  hex: HexPosition,
  { width, height }: Size,
  lift = BUILD_TARGET_LIFT,
): Point {
  const [x, , z] = hexToWorld(hex)
  const units = projectToScreenUnits([
    x + BOARD_CENTER_OFFSET[0],
    lift,
    z + BOARD_CENTER_OFFSET[2],
  ])
  const zoom = baselineZoom(width, height)
  return { x: width / 2 + units.x * zoom, y: height / 2 + units.y * zoom }
}

class MissingGameBounds extends Data.TaggedError('MissingGameBounds') {
  override get message() {
    return 'game container has no bounding box'
  }
}

/** The page pixel at the centre of `hex` while the camera is not zoomed in. */
export async function hexOnPage(page: Page, hex: HexPosition): Promise<Point> {
  const box = await page.getByTestId('game-container').boundingBox()
  if (!box) throw new MissingGameBounds()
  const { x, y } = hexInCanvas(hex, box)
  return { x: box.x + x, y: box.y + y }
}
