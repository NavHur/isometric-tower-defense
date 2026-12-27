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

/** How far down the page the main button stands, however far it scrolled. */
function buttonTop(page: Page): Promise<number> {
  return page.evaluate<number>(
    "document.querySelector('.run').getBoundingClientRect().top + scrollY",
  )
}

/** A result as long as they come, stood in for a run played to its end. */
const RESULT = `<div class="result"><h2>The line broke in wave 3</h2><p>40 creatures fell, 10 reached the castle, and your towers held 25 of 25 steps.</p></div>`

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
    const top = await buttonTop(page)

    await buildWithMouse(page, BUILD_HEX)

    await expect(page.getByText('This tower holds 6 steps.')).toBeVisible()

    await expectReadable(page)

    expect(await buttonTop(page)).toBe(top)
  })

  test(`holds the main button still through a run at ${viewport.width}x${viewport.height}`, async ({
    page,
  }) => {
    // A wave on a slow software renderer.
    test.setTimeout(90_000)

    await page.setViewportSize(viewport)
    await openGame(page)
    const top = await buttonTop(page)

    await page.getByRole('button', { name: 'Start wave 1' }).click()

    // The queue empties as the creatures leave the gate.
    await expect(page.getByText(/none still to come/u)).toBeVisible({
      timeout: 60_000,
    })

    expect(await buttonTop(page)).toBe(top)

    await page.evaluate(
      `document.querySelector('.run-row').insertAdjacentHTML('beforeend', ${JSON.stringify(RESULT)})`,
    )

    expect(await buttonTop(page)).toBe(top)
  })
}
