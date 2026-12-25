import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'
import type { HexPosition } from '../src/game/types/towerDefense.ts'
import { hexOnPage } from './hexOnPage.ts'

/** Open grass whose screen position shows the forest hex (-3, 1) at full zoom. */
const GRASS_BEFORE_ZOOM: HexPosition = { q: -5, r: 2 }
/** Wheel travel that reaches the zoom limit in either direction. */
const FULL_ZOOM_WHEEL = 1000
const BOARD_LOAD_TIMEOUT_MS = 15_000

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

/** Zooms with the wheel, several notches because each one is capped. */
async function zoomFully(page: Page, wheel: number): Promise<void> {
  for (let notch = 0; notch < 12; notch += 1) {
    // oxlint-disable-next-line no-await-in-loop -- notches must arrive in order
    await page.mouse.wheel(0, wheel)
  }
}

test('follows the hex under a still pointer while zooming', async ({
  page,
}) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Build tower' }).click()
  await hoverBuildHex(page, GRASS_BEFORE_ZOOM)

  await zoomFully(page, -FULL_ZOOM_WHEEL)

  await expect(page.locator('body')).toHaveCSS('cursor', 'default')

  await zoomFully(page, FULL_ZOOM_WHEEL)

  await expect(page.locator('body')).toHaveCSS('cursor', 'crosshair')
})
