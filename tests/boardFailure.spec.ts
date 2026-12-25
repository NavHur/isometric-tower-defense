import { expect, test } from '@playwright/test'
import type { Locator, Page } from '@playwright/test'
import { Data } from 'effect'
import { buildAndReadGold, readResource } from './boardActions.ts'

class MissingBounds extends Data.TaggedError('MissingBounds') {
  override get message() {
    return 'element has no bounding box'
  }
}

/** A tower can only be placed once the board's models have mounted. */
async function expectBoardMounted(page: Page): Promise<void> {
  const startingGold = await readResource(page, 'Gold')
  await page.getByRole('button', { name: 'Build tower' }).click()

  await expect
    .poll(() => buildAndReadGold(page), { timeout: 15_000 })
    .toBeLessThan(startingGold)
}

test('explains a board that cannot load and keeps the page up', async ({
  page,
}) => {
  await page.route('**/building-mill.glb', (route) => route.abort())
  await page.goto('/')

  await expect(page.getByRole('alert')).toContainText(
    'The game board could not load.',
  )
  await expect(
    page.getByRole('heading', { name: 'Hold the Line' }),
  ).toBeVisible()

  await page.unroute('**/building-mill.glb')
  const reloaded = page.waitForEvent('load')
  await page.getByRole('button', { name: 'Reload' }).click()
  await reloaded

  await expectBoardMounted(page)

  await expect(page.getByRole('alert')).toBeHidden()
})

/**
 * Fails when another element would receive a click near any edge. Edge
 * midpoints catch a partial cover that a centre click misses.
 */
async function expectUncovered(locator: Locator): Promise<void> {
  const box = await locator.boundingBox()
  if (!box) throw new MissingBounds()
  const middle = { x: box.width / 2, y: box.height / 2 }
  // Click positions start inside the border, so the inset must exceed it.
  const inset = 3
  const points = [
    { x: middle.x, y: inset },
    { x: middle.x, y: box.height - inset },
    { x: inset, y: middle.y },
    { x: box.width - inset, y: middle.y },
  ]

  await Promise.all(
    points.map((position) =>
      locator.click({ position, trial: true, timeout: 5000 }),
    ),
  )
}

/** Narrow or short windows where the HUD panels reach the middle of the page. */
const CRAMPED_VIEWPORTS = [
  { width: 667, height: 375 },
  { width: 640, height: 360 },
  { width: 568, height: 320 },
  { width: 721, height: 360 },
  { width: 667, height: 280 },
  { width: 375, height: 320 },
]

for (const viewport of CRAMPED_VIEWPORTS) {
  test(`keeps the failure prompt clear of the HUD at ${viewport.width}x${viewport.height}`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport)
    await page.route('**/building-mill.glb', (route) => route.abort())
    await page.goto('/')

    await expectUncovered(page.getByText('The game board could not load.'))
    await expectUncovered(page.getByRole('button', { name: 'Reload' }))
  })
}
