import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'
import type { HexPosition } from '../src/game/types/towerDefense.ts'
import {
  BUILD_HEX,
  buildWithMouse,
  openGame,
  pointAt,
  readGold,
} from './gameActions.ts'

/** Collects uncaught page errors and console errors as they happen. */
function collectBrowserErrors(page: Page): string[] {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text())
  })
  return errors
}

const ROUTE_HEX: HexPosition = { q: 0, r: 3 }

/** Counts the animation frames the page renders in one second, in the page. */
const COUNT_FRAMES_FOR_ONE_SECOND = `new Promise((resolve) => {
  const start = performance.now()
  let frames = 0
  const tick = () => {
    frames += 1
    if (performance.now() - start < 1000) requestAnimationFrame(tick)
    else resolve(frames)
  }
  requestAnimationFrame(tick)
})`

/**
 * Wave 1's first kill from the build hex takes 11.05 s of game time
 * (simulated in advanceGame). The run session advances at most 0.25 s per
 * frame, so the kill needs at least 44 frames: about 11 s at 4 fps or more,
 * but 44 s at 1 fps on a software-rendered CI runner.
 */
const FIRST_KILL_TIMEOUT_MS = 80_000
/** Loading the island, building on it, and the one-second frame-rate probe. */
const SETUP_HEADROOM_MS = 40_000
/** Sums every wait, so the kill poll can use all of its budget before the test aborts. */
const COMBAT_TEST_TIMEOUT_MS = SETUP_HEADROOM_MS + FIRST_KILL_TIMEOUT_MS

async function recordFrameRate(page: Page): Promise<void> {
  // Distinguishes a slow kill poll from a combat regression.
  const framesPerSecond = await page.evaluate<number>(
    COUNT_FRAMES_FOR_ONE_SECOND,
  )

  test.info().annotations.push({
    type: 'frame rate before wave 1',
    description: `${framesPerSecond} fps`,
  })
}

test('places a tower and fights a wave without browser errors', async ({
  page,
}) => {
  test.setTimeout(COMBAT_TEST_TIMEOUT_MS)

  const errors = collectBrowserErrors(page)
  await openGame(page)
  await buildWithMouse(page, BUILD_HEX)
  const goldAfterBuild = await readGold(page)
  await recordFrameRate(page)
  await page.getByRole('button', { name: 'Start wave 1' }).click()

  // Gold only rises above the post-build balance when the tower's shots land
  // and kill an enemy, so this proves projectiles and impacts ran.
  await expect
    .poll(() => readGold(page), { timeout: FIRST_KILL_TIMEOUT_MS })
    .toBeGreaterThan(goldAfterBuild)
  expect(errors).toEqual([])
})

test('aims where the mouse points and nowhere else', async ({ page }) => {
  await openGame(page)

  await pointAt(page, BUILD_HEX)

  await expect(
    page.getByText('A rune tower here would hold 6 steps. Click to build.'),
  ).toBeVisible()
  await expect(page.locator('body')).toHaveCSS('cursor', 'pointer')

  await pointAt(page, ROUTE_HEX)

  await expect(page.getByText('Point at the grass')).toBeVisible()
  await expect(page.locator('body')).toHaveCSS('cursor', 'auto')
})

test('pauses and resumes a wave without browser errors', async ({ page }) => {
  const errors = collectBrowserErrors(page)
  await openGame(page)

  await expect(
    page.getByRole('heading', { name: 'Hold the Line' }),
  ).toBeVisible()

  await page.getByRole('button', { name: 'Start wave 1' }).click()
  await page.getByRole('button', { name: 'Pause' }).click()

  await expect(
    page.getByRole('paragraph').filter({ hasText: 'You can still build.' }),
  ).toBeVisible()

  await page.getByRole('button', { name: 'Resume' }).click()

  await expect(page.getByRole('button', { name: 'Pause' })).toBeVisible()
  expect(errors).toEqual([])
})
