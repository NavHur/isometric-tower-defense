import { expect, test } from '@playwright/test'
import type { Locator, Page } from '@playwright/test'
import { MAP_POSITIONS, terrainAt } from '../src/game/terrain.ts'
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

function overlaps(a: Box, b: Box): boolean {
  return (
    a.x < b.x + b.width &&
    b.x < a.x + a.width &&
    a.y < b.y + b.height &&
    b.y < a.y + a.height
  )
}

/** The hexes where something other than the island would receive a tap. */
async function coveredHexes(page: Page): Promise<Point[]> {
  const points = await hexesOnPage(page, PLAYED_HEXES)
  return page.evaluate<Point[]>(
    `(${JSON.stringify(points)}).filter(
      ({ x, y }) => document.elementFromPoint(x, y)?.tagName !== 'CANVAS',
    )`,
  )
}

/** Everything the player reads or presses during a run. */
function partsOfTheBand(page: Page): Locator[] {
  return [
    page.getByRole('button', { name: /^(?:Start wave 1|Pause)$/u }),
    page.getByText(/^\d+ gold$/u),
    page.getByText('10 lives', { exact: true }),
    page.getByText('Wave 1 of 3', { exact: true }),
    page.getByText(/rune tower here|This tower|to try a rune tower/u),
    page.getByText(/^8 goblins|goblins? still to come/u),
  ]
}

/** Finds the whole band in the window with no part over another. */
async function expectBandReadable(page: Page): Promise<void> {
  const parts = partsOfTheBand(page)

  await Promise.all(
    parts.map((part) => expect(part).toBeInViewport({ ratio: 1 })),
  )
  const boxes = await Promise.all(parts.map((part) => boxOf(part)))
  const crossings = boxes.filter((box, index) =>
    boxes.slice(index + 1).some((other) => overlaps(box, other)),
  )

  expect(crossings).toEqual([])
}

async function expectWholeGameOnShow(page: Page): Promise<void> {
  const covered = await coveredHexes(page)

  expect(covered).toEqual([])

  await expectBandReadable(page)
}

/** Checks the layout with nothing aimed at, while aiming, and in a wave. */
async function expectWholeGameThroughWave(page: Page): Promise<void> {
  await expectWholeGameOnShow(page)

  await pointAt(page, BUILD_HEX)

  await expect(page.getByText('would hold 6 steps')).toBeVisible()

  await expectWholeGameOnShow(page)

  await buildWithMouse(page, BUILD_HEX)
  await page.getByRole('button', { name: 'Start wave 1' }).click()

  await expect(page.getByRole('button', { name: 'Pause' })).toBeVisible()

  await expectWholeGameOnShow(page)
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
    const stage = await boxOf(page.getByTestId('stage'))

    await expectWholeGameThroughWave(page)

    // The band says more or less as it goes, and the island never moves.
    const stageAfter = await boxOf(page.getByTestId('stage'))

    expect(stageAfter).toEqual(stage)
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
