import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'
import { expectPartsApart } from './band.ts'
import { BUILD_HEX, buildWithMouse, openGame } from './gameActions.ts'

/** Twice the browser's usual 16 px, as a player sets it for every page. */
test.use({
  launchOptions: { args: ['--blink-settings=defaultFontSize=32'] },
})

/** What in the band runs past either side of the window. */
function cutOff(page: Page): Promise<string[]> {
  return page.evaluate<string[]>(
    `[...document.querySelectorAll('.band *')].filter((part) => {
      const { left, right } = part.getBoundingClientRect()
      return left < 0 || right > innerWidth + 1
    }).map((part) => part.outerHTML.slice(0, 80))`,
  )
}

async function expectReadable(page: Page): Promise<void> {
  await expectPartsApart(page)

  expect(await cutOff(page)).toEqual([])
}

for (const viewport of [
  { width: 320, height: 568 },
  { width: 390, height: 844 },
  { width: 844, height: 390 },
]) {
  test(`keeps every word apart in large type at ${viewport.width}x${viewport.height}`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport)
    await openGame(page)
    await expectReadable(page)

    await buildWithMouse(page, BUILD_HEX)

    await expect(page.getByText('This tower holds 6 steps.')).toBeVisible()

    await expectReadable(page)
  })
}
