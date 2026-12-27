import { expect, test } from '@playwright/test'
import {
  BUILD_HEX,
  buildWithMouse,
  openGame,
  pointAt,
  readGold,
  tapHex,
} from './gameActions.ts'
import { hexOnPage } from './hexOnPage.ts'

/** From the middle of a tower's hex up to its roof, over the hex behind. */
const ROOF_PX = 25

test('builds from the keyboard alone', async ({ page }) => {
  await openGame(page)

  await page.keyboard.press('Tab')
  await page.keyboard.press('ArrowDown')
  const hex = page.locator('.hex:focus')

  await expect(hex).toHaveAccessibleName(/would hold/u)

  await page.keyboard.press('Enter')

  await expect(page.getByText('100 gold', { exact: true })).toBeVisible()
  await expect(hex).toHaveAccessibleName(/^This tower holds/u)
})

test('starts a wave from the keyboard and keeps the focus', async ({
  page,
}) => {
  await openGame(page)

  // The whole island is one tab stop.
  await page.keyboard.press('Tab')
  await page.keyboard.press('Tab')
  await page.keyboard.press('Enter')

  await expect(page.getByRole('button', { name: 'Pause' })).toBeFocused()
})

test('drops the aim on Escape', async ({ page }) => {
  await openGame(page)
  await pointAt(page, BUILD_HEX)

  await expect(page.getByText('would hold 6 steps')).toBeVisible()

  await page.keyboard.press('Escape')

  await expect(page.getByText('would hold 6 steps')).toBeHidden()
})

test('shows what a standing tower does', async ({ page }) => {
  await openGame(page)
  await buildWithMouse(page, BUILD_HEX)

  await expect(page.getByText('This tower holds 6 steps.')).toBeVisible()
})

test("a press on a tower's roof leaves the grass behind it alone", async ({
  page,
}) => {
  await openGame(page)
  await buildWithMouse(page, BUILD_HEX)
  const { x, y } = await hexOnPage(page, BUILD_HEX)
  await page.mouse.click(x, y - ROOF_PX)

  await expect(page.getByText('This tower holds 6 steps.')).toBeVisible()
  expect(await readGold(page)).toBe(100)
})

test.describe('with a finger', () => {
  test.use({
    hasTouch: true,
    isMobile: true,
    viewport: { width: 390, height: 844 },
  })

  test('spends gold on the button and never on the first tap', async ({
    page,
  }) => {
    await openGame(page)
    await tapHex(page, BUILD_HEX)

    await expect(page.getByText('would hold 6 steps')).toBeVisible()
    expect(await readGold(page)).toBe(150)

    await page.getByRole('button', { name: 'Build, 50 gold' }).tap()

    await expect(page.getByText('100 gold', { exact: true })).toBeVisible()
  })

  test('builds on a second tap where the first one aimed', async ({ page }) => {
    await openGame(page)
    await tapHex(page, BUILD_HEX)

    await expect(page.getByText('would hold 6 steps')).toBeVisible()

    await tapHex(page, BUILD_HEX)

    await expect(page.getByText('100 gold', { exact: true })).toBeVisible()
  })
})
