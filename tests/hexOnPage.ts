import type { Page } from '@playwright/test'
import { Data } from 'effect'
import { BOARD_CENTER_OFFSET } from '../src/game/config/map.ts'
import type { HexPosition } from '../src/game/types/towerDefense.ts'
import { hexToWorld } from '../src/game/utils/hexCoordinates.ts'
import { BUILD_TARGET_LIFT } from '../src/scene/board/boardPresentation.ts'
import { baselineZoom } from '../src/scene/camera/baselineZoom.ts'
import { projectToScreenUnits } from '../src/scene/camera/cameraView.ts'
import type { ScreenUnits } from '../src/scene/camera/cameraView.ts'

/**
 * Where a hex's click target sits on screen, as an offset from the canvas
 * centre in world units: the hex in world space, shifted by the board's
 * centring and the target's lift above the tile, then projected through the
 * isometric camera.
 */
function hexScreenUnits(hex: HexPosition): ScreenUnits {
  const [x, , z] = hexToWorld(hex)
  return projectToScreenUnits([
    x + BOARD_CENTER_OFFSET[0],
    BUILD_TARGET_LIFT,
    z + BOARD_CENTER_OFFSET[2],
  ])
}

class MissingGameBounds extends Data.TaggedError('MissingGameBounds') {
  override get message() {
    return 'game container has no bounding box'
  }
}

/** The page pixel at the centre of `hex` while the camera is not zoomed in. */
export async function hexOnPage(
  page: Page,
  hex: HexPosition,
): Promise<{ x: number; y: number }> {
  const box = await page.getByTestId('game-container').boundingBox()
  if (!box) throw new MissingGameBounds()
  const zoom = baselineZoom(box.width, box.height)
  const units = hexScreenUnits(hex)
  return {
    x: box.x + box.width / 2 + units.x * zoom,
    y: box.y + box.height / 2 + units.y * zoom,
  }
}
