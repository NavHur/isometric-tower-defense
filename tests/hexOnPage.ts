import type { Locator, Page } from '@playwright/test'
import { Data } from 'effect'
import type { HexPosition } from '../src/game/types/towerDefense.ts'
import { fitBoard, hexOffset } from '../src/scene/camera/boardView.ts'

export type Point = { x: number; y: number }
export type Box = Point & { width: number; height: number }

class MissingBox extends Data.TaggedError('MissingBox') {
  override get message() {
    return 'the element has no box on the page'
  }
}

export async function boxOf(locator: Locator): Promise<Box> {
  const box = await locator.boundingBox()
  if (!box) throw new MissingBox()
  return box
}

/**
 * The page pixels at the centres of the pointer targets over `hexes`, before
 * any zooming in. `boardView.test.ts` checks this geometry against Three.js.
 */
export async function hexesOnPage(
  page: Page,
  hexes: readonly HexPosition[],
): Promise<Point[]> {
  const stage = await boxOf(page.getByTestId('stage'))
  const { view, zoom } = fitBoard(stage)
  return hexes.map((hex) => {
    const { right, up } = hexOffset(view, hex)
    return {
      x: stage.x + stage.width / 2 + right * zoom,
      y: stage.y + stage.height / 2 - up * zoom,
    }
  })
}

export async function hexOnPage(page: Page, hex: HexPosition): Promise<Point> {
  const [point] = await hexesOnPage(page, [hex])
  return point
}
