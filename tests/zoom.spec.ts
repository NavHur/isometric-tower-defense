import { expect, test } from '@playwright/test'
import type { Locator, Page } from '@playwright/test'
import type { HexPosition } from '../src/game/types/towerDefense.ts'
import { openGame, pointAt } from './gameActions.ts'
import { boxOf } from './hexOnPage.ts'

/** Open grass whose screen position shows the forest hex (-3, 1) at full zoom. */
const GRASS_BEFORE_ZOOM: HexPosition = { q: -5, r: 2 }
/** Each wheel event zooms 5% whatever its size; the 1.6x range needs 10. */
const FULL_ZOOM_NOTCHES = 12
/** One wheel notch each way: only the sign matters, it picks the direction. */
const ZOOM_IN = -100
const ZOOM_OUT = 100
/** A point just inside the band. */
const DRAG_POINT_PX = 30
/**
 * Each wheel event can take over a second on slow CI, so two full zooms plus
 * setup can outlast 30 s. 90 s leaves headroom, for the drag test too.
 */
const ZOOM_TEST_TIMEOUT_MS = 90_000

test.describe.configure({ timeout: ZOOM_TEST_TIMEOUT_MS })

/** The cursor turns to a hand over a hex the pointer can act on. */
async function expectAiming(page: Page): Promise<void> {
  await expect(page.locator('body')).toHaveCSS('cursor', 'pointer')
}

async function expectNoAim(page: Page): Promise<void> {
  await expect(page.locator('body')).toHaveCSS('cursor', 'auto')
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
  await openGame(page)
  await pointAt(page, GRASS_BEFORE_ZOOM)
  await expectAiming(page)

  await zoomFully(page, ZOOM_IN)
  await expectNoAim(page)

  await zoomFully(page, ZOOM_OUT)
  await expectAiming(page)
})

/** Middle-drags from the pointer onto `target`, then wiggles to keep zooming. */
async function dragZoomOnto(page: Page, target: Locator): Promise<void> {
  await page.mouse.down({ button: 'middle' })
  await target.hover()
  await target.hover({ position: { x: DRAG_POINT_PX, y: DRAG_POINT_PX } })
  await target.hover()
  await page.mouse.up({ button: 'middle' })
}

test('keeps the aim cleared while a zoom drag is over the band', async ({
  page,
}) => {
  await openGame(page)
  await pointAt(page, GRASS_BEFORE_ZOOM)
  await expectAiming(page)

  await dragZoomOnto(page, page.getByRole('region', { name: 'Your run' }))
  await expectNoAim(page)
})

/** Points at the middle of a hex's button and finds that hex's grass there. */
async function expectButtonOverGrass(page: Page): Promise<void> {
  const button = page.locator('.hex[tabindex="0"]')
  // The name goes on to say where on the road, which the screen shows instead.
  const [label] = String(await button.getAttribute('aria-label')).split(',')
  const { x, y, width, height } = await boxOf(button)
  await page.mouse.move(0, 0)

  await expect(page.getByText(label)).toBeHidden()

  await page.mouse.move(x + width / 2, y + height / 2)

  await expect(page.getByText(label)).toBeVisible()
}

test('shows the whole island when the keyboard takes over a closer view', async ({
  page,
}) => {
  await openGame(page)
  await page.mouse.move(700, 300)
  await zoomFully(page, ZOOM_IN)

  await page.keyboard.press('Tab')
  await page.keyboard.press('ArrowRight')

  await expect(page.locator('.hex:focus')).toBeInViewport({ ratio: 1 })

  await page.keyboard.press('Escape')
  await expectButtonOverGrass(page)
})

test('keeps the hex buttons over the grass through a zoom and a resize', async ({
  page,
}) => {
  await openGame(page)
  await page.mouse.move(700, 300)
  await zoomFully(page, ZOOM_IN)
  await expectButtonOverGrass(page)

  await page.setViewportSize({ width: 900, height: 620 })
  await expectButtonOverGrass(page)
})
