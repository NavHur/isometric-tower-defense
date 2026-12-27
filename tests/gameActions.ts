import { expect } from '@playwright/test'
import type { Page } from '@playwright/test'
import type { HexPosition } from '../src/game/types/towerDefense.ts'
import { hexOnPage } from './hexOnPage.ts'

/** Grass beside the road, where a rune tower holds some of it. */
export const BUILD_HEX: HexPosition = { q: -1, r: 3 }
/** CI renders in software at about one frame a second, so loading is slow. */
const LOAD_TIMEOUT_MS = 30_000

/** The first wave can start once the island's models are on the page. */
export async function waitForIsland(page: Page): Promise<void> {
  await expect(page.getByRole('button', { name: 'Start wave 1' })).toBeEnabled({
    timeout: LOAD_TIMEOUT_MS,
  })
}

/** Opens the game and waits until it can be played. */
export async function openGame(page: Page): Promise<void> {
  await page.goto('/')
  await waitForIsland(page)
}

/** Reads the gold the player has left. */
export async function readGold(page: Page): Promise<number> {
  const gold = await page.getByText(/^\d+ gold$/u).textContent()
  return Number(String(gold).replace(' gold', ''))
}

export async function pointAt(page: Page, hex: HexPosition): Promise<void> {
  const { x, y } = await hexOnPage(page, hex)
  await page.mouse.move(x, y)
}

export async function tapHex(page: Page, hex: HexPosition): Promise<void> {
  const { x, y } = await hexOnPage(page, hex)
  await page.touchscreen.tap(x, y)
}

/** Clicks the hex on the canvas, where the raycaster finds it. */
export async function buildWithMouse(
  page: Page,
  hex: HexPosition,
): Promise<void> {
  const gold = await readGold(page)
  const { x, y } = await hexOnPage(page, hex)
  await page.mouse.click(x, y)

  await expect(
    page.getByText(`${gold - 50} gold`, { exact: true }),
  ).toBeVisible()
}
