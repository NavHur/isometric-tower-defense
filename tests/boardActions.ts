import { Data } from 'effect'
import type { Page } from '@playwright/test'
import { BOARD_CENTER_OFFSET } from '../src/game/config/map.ts'
import type { HexPosition } from '../src/game/types/towerDefense.ts'
import { hexToWorld } from '../src/game/utils/hexCoordinates.ts'
import { BUILD_TARGET_LIFT } from '../src/scene/board/boardPresentation.ts'
import { baselineZoom } from '../src/scene/camera/baselineZoom.ts'
import { projectToScreenUnits } from '../src/scene/camera/cameraView.ts'
import type { ScreenUnits } from '../src/scene/camera/cameraView.ts'

/** Grass hex beside the path cells (-1, 4) and (0, 3). */
const BUILD_HEX: HexPosition = { q: -1, r: 3 }

/**
 * Where the build hex's click target sits on screen, as an offset from the
 * canvas centre in world units: the hex in world space, shifted by the
 * board's centring and the target's lift above the tile, then projected
 * through the isometric camera.
 */
function buildHexScreenUnits(): ScreenUnits {
  const [x, , z] = hexToWorld(BUILD_HEX)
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

/** Clicks the build hex through the canvas, where the raycaster finds it. */
async function clickBuildHex(page: Page): Promise<void> {
  const box = await page.getByTestId('game-container').boundingBox()
  if (!box) throw new MissingGameBounds()
  const zoom = baselineZoom(box.width, box.height)
  const units = buildHexScreenUnits()
  await page.mouse.click(
    box.x + box.width / 2 + units.x * zoom,
    box.y + box.height / 2 + units.y * zoom,
  )
}

/** Reads the number shown under the HUD label, such as Gold or Threats. */
export async function readResource(page: Page, label: string): Promise<number> {
  const text = await page
    .getByRole('term')
    .filter({ hasText: label })
    .locator('xpath=following-sibling::dd')
    .textContent()
  return Number(text)
}

/**
 * Clicks the build hex and returns the gold left. The board's models load
 * asynchronously with no DOM signal, so a click before they mount is a no-op;
 * polling this retries until the tower is placed. Clicking an occupied hex
 * does nothing, so repeats cannot build twice.
 */
export async function buildAndReadGold(page: Page): Promise<number> {
  await clickBuildHex(page)
  return readResource(page, 'Gold')
}
