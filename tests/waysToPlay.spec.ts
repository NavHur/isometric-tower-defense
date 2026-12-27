import { expect, test } from '@playwright/test'
import type { Locator, Page } from '@playwright/test'
import {
  BUILD_HEX,
  buildWithMouse,
  openGame,
  pointAt,
  readGold,
  tapHex,
} from './gameActions.ts'
import { boxOf, hexOnPage } from './hexOnPage.ts'

/** From the middle of a tower's hex up to its roof, over the hex behind. */
const ROOF_PX = 25

test('builds from the keyboard alone', async ({ page }) => {
  await openGame(page)

  await page.keyboard.press('Tab')
  await page.keyboard.press('ArrowDown')
  const hex = page.locator('.hex:focus')

  await expect(hex).toHaveAccessibleName(
    /would hold \d+ steps?, around steps? \d+/u,
  )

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

/** Aims from the keyboard at the first hex to the right. */
async function aimWithKeys(page: Page): Promise<Locator> {
  await page.keyboard.press('Tab')
  await page.keyboard.press('ArrowRight')

  await expect(page.locator('.hex:focus')).toHaveAccessibleName(/would hold/u)

  return page.locator('.hex:focus')
}

test('builds with one click where the keyboard aimed', async ({ page }) => {
  await openGame(page)
  const box = await boxOf(await aimWithKeys(page))
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2)

  await expect(page.getByText('100 gold', { exact: true })).toBeVisible()
})

test('spends nothing when the aim moves under a held press', async ({
  page,
}) => {
  await openGame(page)
  await pointAt(page, BUILD_HEX)
  await page.mouse.down()
  await page.keyboard.press('Tab')

  await expect(page.locator('.hex:focus')).toBeVisible()

  await page.mouse.up()

  expect(await readGold(page)).toBe(150)
})

test.describe('with a finger and a keyboard', () => {
  test.use({ hasTouch: true, isMobile: true })

  test('builds from the button with the keys alone', async ({ page }) => {
    await openGame(page)
    await aimWithKeys(page)
    await page.keyboard.press('Tab')
    await page.keyboard.press('Tab')

    await expect(
      page.getByRole('button', { name: 'Build, 50 gold' }),
    ).toBeFocused()

    await page.keyboard.press('Enter')

    await expect(page.getByText('100 gold', { exact: true })).toBeVisible()
  })

  test('builds from a tap on the button after aiming with keys', async ({
    page,
  }) => {
    await openGame(page)
    await aimWithKeys(page)
    await page.getByRole('button', { name: 'Build, 50 gold' }).tap()

    await expect(page.getByText('100 gold', { exact: true })).toBeVisible()
  })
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

  test('keeps the run button its size when the run ends', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await openGame(page)
    const run = page.getByRole('button', { name: 'Start wave 1' })
    const during = await boxOf(run)
    // Only the style rule for a result is under test, so one is stood in.
    await page.evaluate(
      "document.querySelector('.run-row').insertAdjacentHTML('beforeend', '<div class=result></div>')",
    )

    const after = await boxOf(run)

    expect(after.width).toBe(during.width)
  })
})
