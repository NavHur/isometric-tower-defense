import { expect, test } from '@playwright/test'
import type { Locator, Page } from '@playwright/test'
import type { HexPosition } from '../src/game/types/towerDefense.ts'
import { hexOnPage } from './hexOnPage.ts'

/** Open grass whose screen position shows the forest hex (-3, 1) at full zoom. */
const GRASS_BEFORE_ZOOM: HexPosition = { q: -5, r: 2 }
/** Each wheel event zooms 5% whatever its size; the 1.6x range needs 10. */
const FULL_ZOOM_NOTCHES = 12
/** One wheel notch each way: only the sign matters, it picks the direction. */
const ZOOM_IN = -100
const ZOOM_OUT = 100
/** A point just inside a HUD panel, clear of its rounded corner. */
const DRAG_POINT_PX = 30
const BOARD_LOAD_TIMEOUT_MS = 15_000
/**
 * Each wheel event can take over a second on slow CI, so two full zooms plus
 * setup can outlast 30 s. 90 s leaves headroom, for the HUD-drag test too.
 */
const ZOOM_TEST_TIMEOUT_MS = 90_000

test.describe.configure({ timeout: ZOOM_TEST_TIMEOUT_MS })

/** Moves the pointer onto `hex` until the loaded board reports the hover. */
async function hoverBuildHex(page: Page, hex: HexPosition): Promise<void> {
  const { x, y } = await hexOnPage(page, hex)

  await expect(async () => {
    await page.mouse.move(0, 0)
    await page.mouse.move(x, y)

    await expect(page.locator('body')).toHaveCSS('cursor', 'crosshair', {
      timeout: 500,
    })
  }).toPass({ timeout: BOARD_LOAD_TIMEOUT_MS })
}

/** Zooms to the limit in `direction`, one wheel event per 5% step. */
async function zoomFully(page: Page, direction: number): Promise<void> {
  for (let notch = 0; notch < FULL_ZOOM_NOTCHES; notch += 1) {
    // oxlint-disable-next-line no-await-in-loop -- notches must arrive in order
    await page.mouse.wheel(0, direction)
  }
}

test('follows the hex under a still pointer while zooming', async ({
  page,
}) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Build tower' }).click()
  await hoverBuildHex(page, GRASS_BEFORE_ZOOM)

  await zoomFully(page, ZOOM_IN)

  await expect(page.locator('body')).toHaveCSS('cursor', 'default')

  await zoomFully(page, ZOOM_OUT)

  await expect(page.locator('body')).toHaveCSS('cursor', 'crosshair')
})

/** Middle-drags from the pointer onto `target`, then wiggles to keep zooming. */
async function dragZoomOnto(page: Page, target: Locator): Promise<void> {
  await page.mouse.down({ button: 'middle' })
  await target.hover()
  await target.hover({ position: { x: DRAG_POINT_PX, y: DRAG_POINT_PX } })
  await target.hover()
  await page.mouse.up({ button: 'middle' })
}

test('keeps the hover cleared while a zoom drag is over the HUD', async ({
  page,
}) => {
  await page.goto('/')
  const build = page.getByRole('button', { name: 'Build tower' })
  await build.click()
  await hoverBuildHex(page, GRASS_BEFORE_ZOOM)

  await dragZoomOnto(page, page.getByRole('region', { name: 'Build towers' }))

  await expect(page.locator('body')).toHaveCSS('cursor', 'default')
})
