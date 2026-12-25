import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'
import { buildAndReadGold, readResource } from './boardActions.ts'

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

/** Narrow or short windows where the HUD panels reach the middle of the page. */
const CRAMPED_VIEWPORTS = [
  { width: 667, height: 375 },
  { width: 640, height: 360 },
  { width: 568, height: 320 },
  { width: 721, height: 360 },
]

for (const viewport of CRAMPED_VIEWPORTS) {
  test(`keeps the failure prompt clear of the HUD at ${viewport.width}x${viewport.height}`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport)
    await page.route('**/building-mill.glb', (route) => route.abort())
    await page.goto('/')

    // A trial click fails when another element would receive it.
    await page
      .getByText('The game board could not load.')
      .click({ trial: true, timeout: 5000 })
    await page
      .getByRole('button', { name: 'Reload' })
      .click({ trial: true, timeout: 5000 })
  })
}
