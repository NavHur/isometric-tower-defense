import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'
import { BOARD_CENTER_OFFSET } from '../src/game/config/map.ts'
import { MAP_POSITIONS, terrainAt } from '../src/game/terrain.ts'
import { hexToWorld } from '../src/game/utils/hexCoordinates.ts'
import { BUILD_TARGET_LIFT } from '../src/scene/board/boardPresentation.ts'
import { baselineZoom } from '../src/scene/camera/baselineZoom.ts'
import { projectToScreenUnits } from '../src/scene/camera/cameraView.ts'

type Viewport = { width: number; height: number }
type PagePoint = { x: number; y: number }

/** Where the centre of every open and route hex sits on the page. */
function playableHexPoints({ width, height }: Viewport): PagePoint[] {
  const zoom = baselineZoom(width, height)
  return MAP_POSITIONS.filter((hex) =>
    ['open', 'route'].includes(terrainAt(hex).kind),
  ).map((hex) => {
    const [x, , z] = hexToWorld(hex)
    const units = projectToScreenUnits([
      x + BOARD_CENTER_OFFSET[0],
      BUILD_TARGET_LIFT,
      z + BOARD_CENTER_OFFSET[2],
    ])
    return { x: width / 2 + units.x * zoom, y: height / 2 + units.y * zoom }
  })
}

/** The points where something other than the board would receive a tap. */
function coveredPoints(page: Page, points: PagePoint[]): Promise<PagePoint[]> {
  return page.evaluate<PagePoint[]>(
    `(${JSON.stringify(points)}).filter(
      ({ x, y }) => document.elementFromPoint(x, y)?.tagName !== 'CANVAS',
    )`,
  )
}

for (const viewport of [
  { width: 320, height: 568 },
  { width: 390, height: 844 },
  { width: 568, height: 320 },
  { width: 667, height: 375 },
  { width: 740, height: 360 },
  { width: 844, height: 390 },
  { width: 932, height: 430 },
  { width: 844, height: 600 },
  { width: 1280, height: 720 },
]) {
  test(`leaves the board uncovered at ${viewport.width}x${viewport.height}`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport)
    await page.goto('/')

    await expect(page.locator('canvas')).toBeVisible()

    await page.getByRole('button', { name: 'Build tower' }).click()

    // The canvas takes the viewport's size only after the scene measures it.
    await expect
      .poll(() => coveredPoints(page, playableHexPoints(viewport)))
      .toEqual([])
  })
}

test('keeps the tower price clear of the build buttons on a phone', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  await page.getByRole('button', { name: 'Build tower' }).click()

  const price = await page.getByText('50 gold').boundingBox()
  const cancel = await page
    .getByRole('button', { name: 'Cancel' })
    .boundingBox()

  expect(price?.y).toBeGreaterThanOrEqual(
    (cancel?.y ?? Infinity) + (cancel?.height ?? 0),
  )
})
