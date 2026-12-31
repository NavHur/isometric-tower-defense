import { expect, test } from '@playwright/test'
import type { Locator, Page } from '@playwright/test'
import { waitForIsland } from './gameActions.ts'
import { boxOf } from './hexOnPage.ts'

/** Opens the game without one of the island's models. */
async function openBrokenGame(page: Page): Promise<void> {
  await page.route('**/building-mill.glb', (route) => route.abort())
  await page.goto('/')

  await expect(page.getByRole('alert')).toContainText(
    'The island could not load.',
  )
}

test('explains an island that cannot load and starts nothing', async ({
  page,
}) => {
  await openBrokenGame(page)

  await expect(
    page.getByRole('heading', { name: 'Hold the Line' }),
  ).toBeVisible()
  await expect(
    page.getByRole('button', { name: 'Start wave 1' }),
  ).toBeDisabled()

  await page.unroute('**/building-mill.glb')
  const reloaded = page.waitForEvent('load')
  await page.getByRole('button', { name: 'Reload' }).click()
  await reloaded
  await waitForIsland(page)

  await expect(page.getByRole('alert')).toBeHidden()
})

/**
 * Fails when another element would receive a click near any edge. Edge
 * midpoints catch a partial cover that a centre click misses.
 */
async function expectUncovered(locator: Locator): Promise<void> {
  const box = await boxOf(locator)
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

/** Narrow or short windows, which leave the island the least room. */
const CRAMPED_VIEWPORTS = [
  { width: 667, height: 375 },
  { width: 480, height: 320 },
  { width: 568, height: 320 },
  { width: 721, height: 360 },
  { width: 667, height: 280 },
  { width: 375, height: 320 },
]

for (const viewport of CRAMPED_VIEWPORTS) {
  test(`keeps the failure prompt clear at ${viewport.width}x${viewport.height}`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport)
    await openBrokenGame(page)

    await expectUncovered(page.getByText('The island could not load.'))
    await expectUncovered(page.getByRole('button', { name: 'Reload' }))
  })
}
