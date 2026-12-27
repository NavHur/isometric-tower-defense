import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'
import { MAP_POSITIONS, terrainAt } from '../src/game/terrain.ts'
import { expectPartsApart, partsOfTheBand } from './band.ts'
import { BUILD_HEX, buildWithMouse, openGame, pointAt } from './gameActions.ts'
import { boxOf, hexesOnPage } from './hexOnPage.ts'
import type { Box, Point } from './hexOnPage.ts'

/** A page load, a build and a wave on a slow software renderer. */
const LAYOUT_TEST_TIMEOUT_MS = 60_000

test.describe.configure({ timeout: LAYOUT_TEST_TIMEOUT_MS })

/** Every hex the player builds on or watches. */
const PLAYED_HEXES = MAP_POSITIONS.filter((hex) =>
  ['open', 'route'].includes(terrainAt(hex).kind),
)

/** The hexes where something other than the island would receive a tap. */
async function coveredHexes(page: Page): Promise<Point[]> {
  const points = await hexesOnPage(page, PLAYED_HEXES)
  return page.evaluate<Point[]>(
    `(${JSON.stringify(points)}).filter(
      ({ x, y }) => document.elementFromPoint(x, y)?.tagName !== 'CANVAS',
    )`,
  )
}

/** Finds the whole band in the window with no part over another. */
async function expectBandReadable(page: Page): Promise<void> {
  await Promise.all(
    partsOfTheBand(page).map((part) =>
      expect(part).toBeInViewport({ ratio: 1 }),
    ),
  )
  await expectPartsApart(page)
}

async function expectWholeGameOnShow(page: Page): Promise<void> {
  const covered = await coveredHexes(page)

  expect(covered).toEqual([])

  await expectBandReadable(page)
}

/** Finds the whole game on show, with the island where it was. */
async function expectWholeGameAt(page: Page, place: Box): Promise<void> {
  await expectWholeGameOnShow(page)

  expect(await boxOf(page.getByTestId('stage'))).toEqual(place)
}

async function startFirstWave(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Start wave 1' }).click()

  await expect(page.getByRole('button', { name: 'Pause' })).toBeVisible()
}

/**
 * Checks the layout at each step of a first wave. The band says more or less
 * as it goes, and the island never moves.
 */
async function expectWholeGameThroughWave(page: Page): Promise<void> {
  const place = await boxOf(page.getByTestId('stage'))
  await expectWholeGameAt(page, place)

  await pointAt(page, BUILD_HEX)

  await expect(page.getByText('would hold 6 steps')).toBeVisible()

  await expectWholeGameAt(page, place)

  await buildWithMouse(page, BUILD_HEX)

  await expect(page.getByText('This tower holds 6 steps.')).toBeVisible()

  await expectWholeGameAt(page, place)

  await startFirstWave(page)
  await expectWholeGameAt(page, place)
}

for (const viewport of [
  { width: 320, height: 568 },
  { width: 390, height: 844 },
  { width: 480, height: 320 },
  { width: 540, height: 360 },
  { width: 568, height: 300 },
  { width: 667, height: 375 },
  { width: 740, height: 360 },
  { width: 932, height: 430 },
  { width: 844, height: 600 },
  // Short windows just over 1024 px, where panels used to cover hexes (#79).
  { width: 1025, height: 300 },
  { width: 1025, height: 320 },
  { width: 1025, height: 360 },
  { width: 1025, height: 390 },
  { width: 1025, height: 430 },
  { width: 1025, height: 480 },
  { width: 1100, height: 390 },
  { width: 1280, height: 600 },
  { width: 1280, height: 720 },
]) {
  test(`shows the whole game at once at ${viewport.width}x${viewport.height}`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport)
    await openGame(page)
    await expectWholeGameThroughWave(page)
  })
}

test('scrolls down to every control in a window too small for them', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 256 })
  await openGame(page)
  const overflow = await page.evaluate<number>(
    'document.documentElement.scrollWidth - innerWidth',
  )
  const start = page.getByRole('button', { name: 'Start wave 1' })
  await start.scrollIntoViewIfNeeded()

  expect(overflow).toBe(0)
  await expect(start).toBeInViewport({ ratio: 1 })
})
