import { expect, test } from '@playwright/test'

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
  await page.getByRole('button', { name: 'Reload' }).click()

  await expect(page.locator('canvas')).toBeVisible()
  await expect(page.getByRole('alert')).toBeHidden()
})
