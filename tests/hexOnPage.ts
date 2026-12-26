import type { Page } from '@playwright/test'
import { Data } from 'effect'
import { OrthographicCamera, Vector3 } from 'three'
import { BOARD_CENTER_OFFSET } from '../src/game/config/map.ts'
import type { HexPosition } from '../src/game/types/towerDefense.ts'
import { hexToWorld } from '../src/game/utils/hexCoordinates.ts'
import { BUILD_TARGET_LIFT } from '../src/scene/board/boardPresentation.ts'
import { baselineZoom } from '../src/scene/camera/baselineZoom.ts'
import { CAMERA_POSITION } from '../src/scene/camera/cameraView.ts'

export type Size = { width: number; height: number }
export type Point = { x: number; y: number }

/** The camera `IsometricCamera` sets up for a canvas this size, not zoomed in. */
function unzoomedCamera({ width, height }: Size): OrthographicCamera {
  const camera = new OrthographicCamera(
    -width / 2,
    width / 2,
    height / 2,
    -height / 2,
  )
  camera.position.set(...CAMERA_POSITION)
  camera.lookAt(0, 0, 0)
  camera.zoom = baselineZoom(width, height)
  camera.updateProjectionMatrix()
  camera.updateMatrixWorld()
  return camera
}

/** The canvas pixel showing the point `lift` above the centre of `hex`. */
function pixelAbove(hex: HexPosition, lift: number, canvas: Size): Point {
  const { x, y } = new Vector3(...hexToWorld(hex))
    .add(new Vector3(...BOARD_CENTER_OFFSET))
    .add(new Vector3(0, lift, 0))
    .project(unzoomedCamera(canvas))
  // Projected points run from -1 to 1 across the canvas, with y pointing up.
  return { x: ((1 + x) / 2) * canvas.width, y: ((1 - y) / 2) * canvas.height }
}

/** The pixel at the centre of the tile at `hex`, before any zooming in. */
export function tileInCanvas(hex: HexPosition, canvas: Size): Point {
  return pixelAbove(hex, 0, canvas)
}

/** The pixel at the centre of the click target over `hex`, before any zooming in. */
export function clickTargetInCanvas(hex: HexPosition, canvas: Size): Point {
  return pixelAbove(hex, BUILD_TARGET_LIFT, canvas)
}

class MissingGameBounds extends Data.TaggedError('MissingGameBounds') {
  override get message() {
    return 'game container has no bounding box'
  }
}

/** The page pixel at the centre of the click target over `hex`, before any zooming in. */
export async function hexOnPage(page: Page, hex: HexPosition): Promise<Point> {
  const box = await page.getByTestId('game-container').boundingBox()
  if (!box) throw new MissingGameBounds()
  const { x, y } = clickTargetInCanvas(hex, box)
  return { x: box.x + x, y: box.y + y }
}
