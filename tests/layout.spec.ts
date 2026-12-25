import { expect, test } from '@playwright/test'
import type { Locator, Page } from '@playwright/test'
import { TOWER_STATS } from '../src/game/config/balance.ts'
import { MAP_POSITIONS, terrainAt } from '../src/game/terrain.ts'
import type { HexPosition } from '../src/game/types/towerDefense.ts'
import { hexInCanvas, hexOnPage } from './hexOnPage.ts'

type Viewport = { width: number; height: number }
type PagePoint = { x: number; y: number }

/** Grass in the middle of the island. */
const BUILD_HEX: HexPosition = { q: -1, r: 3 }
/** CI renders in software at about one frame a second, so loading is slow. */
const BOARD_LOAD_TIMEOUT_MS = 30_000
const COVERAGE_TEST_TIMEOUT_MS = 60_000

/** Every open and route hex centre, and every build target. */
function playableHexPoints(viewport: Viewport): PagePoint[] {
  return MAP_POSITIONS.flatMap((hex) => {
    const { kind } = terrainAt(hex)
    if (kind !== 'open' && kind !== 'route') return []
    const centre = hexInCanvas(hex, viewport, 0)
    return kind === 'open' ? [centre, hexInCanvas(hex, viewport)] : [centre]
  })
}

/** The points where something other than the board would receive a tap. */
function coveredPoints(page: Page, points: PagePoint[]): Promise<PagePoint[]> {
  return page.evaluate<PagePoint[]>(
    `(${JSON.stringify(points)}).filter(
      ({ x, y }) => document.elementFromPoint(x, y)?.tagName !== 'CANVAS',
    )`,
  )
}

/** Waits for the canvas to take the viewport's size, then finds no cover. */
async function expectBoardUncovered(
  page: Page,
  viewport: Viewport,
): Promise<void> {
  await expect
    .poll(() => coveredPoints(page, playableHexPoints(viewport)))
    .toEqual([])
}

/** Clicks the build hex until the loaded board places a tower there. */
async function placeTower(page: Page): Promise<void> {
  const { x, y } = await hexOnPage(page, BUILD_HEX)

  await expect(async () => {
    await page.mouse.click(x, y)

    await expect(page.getByText('Rune tower placed.')).toBeVisible({
      timeout: 500,
    })
  }).toPass({ timeout: BOARD_LOAD_TIMEOUT_MS })
}

for (const viewport of [
  { width: 320, height: 568 },
  { width: 390, height: 844 },
  { width: 568, height: 300 },
  { width: 568, height: 320 },
  { width: 667, height: 375 },
  { width: 740, height: 360 },
  { width: 844, height: 390 },
  { width: 932, height: 430 },
  { width: 844, height: 600 },
  { width: 1280, height: 720 },
]) {
  test(`leaves the board uncovered at ${viewport.width}x${viewport.height}`, async ({
    page,
  }) => {
    test.setTimeout(COVERAGE_TEST_TIMEOUT_MS)

    await page.setViewportSize(viewport)
    await page.goto('/')

    // Each step shows a prompt of a different length in the build tray.
    await expectBoardUncovered(page, viewport)

    await page.getByRole('button', { name: 'Build tower' }).click()
    await expectBoardUncovered(page, viewport)

    await placeTower(page)
    await expectBoardUncovered(page, viewport)
  })
}

type Box = { x: number; y: number; width: number; height: number }

async function boxOf(locator: Locator): Promise<Box> {
  const box = await locator.boundingBox()
  if (!box) throw new Error('Expected the element to have a box')
  return box
}

function overlaps(a: Box, b: Box): boolean {
  return (
    a.x < b.x + b.width &&
    b.x < a.x + a.width &&
    a.y < b.y + b.height &&
    b.y < a.y + a.height
  )
}

for (const viewport of [
  { width: 390, height: 844 },
  { width: 667, height: 375 },
]) {
  test(`keeps the tower price clear at ${viewport.width}x${viewport.height}`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport)
    await page.goto('/')
    await page.getByRole('button', { name: 'Build tower' }).click()

    const price = await boxOf(
      page.getByText(`${TOWER_STATS.pulseTower.cost} gold`),
    )

    const others = await Promise.all(
      [
        page.getByRole('button', { name: 'Building' }),
        page.getByRole('button', { name: 'Cancel' }),
        page.locator('.placement-message'),
      ].map((other) => boxOf(other)),
    )

    expect(others.filter((other) => overlaps(price, other))).toEqual([])
  })
}

for (const viewport of [
  { width: 320, height: 256 },
  { width: 480, height: 320 },
  { width: 540, height: 360 },
]) {
  test(`keeps the build controls readable at ${viewport.width}x${viewport.height}`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport)
    await page.goto('/')
    await page.getByRole('button', { name: 'Build tower' }).click()

    const heading = await boxOf(
      page.getByRole('heading', { name: 'Rune tower' }),
    )

    const buttons = ['Building', 'Cancel'].map((name) =>
      page.getByRole('button', { name }),
    )

    await Promise.all(
      buttons.map((button) => expect(button).toBeInViewport({ ratio: 1 })),
    )
    const boxes = await Promise.all(buttons.map((button) => boxOf(button)))

    expect(boxes.filter((box) => overlaps(heading, box))).toEqual([])
  })
}
