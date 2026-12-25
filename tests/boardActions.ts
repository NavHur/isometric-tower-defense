import type { Page } from '@playwright/test'
import type { HexPosition } from '../src/game/types/towerDefense.ts'
import { hexOnPage } from './hexOnPage.ts'

/** Grass hex beside the path cells (-1, 4) and (0, 3). */
const BUILD_HEX: HexPosition = { q: -1, r: 3 }

/** Clicks the build hex through the canvas, where the raycaster finds it. */
async function clickBuildHex(page: Page): Promise<void> {
  const { x, y } = await hexOnPage(page, BUILD_HEX)
  await page.mouse.click(x, y)
}

/** Reads the number shown under the HUD label, such as Gold or Threats. */
export async function readResource(page: Page, label: string): Promise<number> {
  const text = await page
    .getByRole('term')
    .filter({ hasText: label })
    .locator('xpath=following-sibling::dd')
    .textContent()
  return Number(text)
}

/**
 * Clicks the build hex and returns the gold left. The board's models load
 * asynchronously with no DOM signal, so a click before they mount is a no-op;
 * polling this retries until the tower is placed. Clicking an occupied hex
 * does nothing, so repeats cannot build twice.
 */
export async function buildAndReadGold(page: Page): Promise<number> {
  await clickBuildHex(page)
  return readResource(page, 'Gold')
}
