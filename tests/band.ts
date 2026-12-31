import { expect } from '@playwright/test'
import type { Locator, Page } from '@playwright/test'
import { boxOf } from './hexOnPage.ts'
import type { Box } from './hexOnPage.ts'

/** Everything the player reads or presses during the first wave. */
export function partsOfTheBand(page: Page): Locator[] {
  return [
    page.getByRole('button', { name: /^(?:Start wave 1|Pause)$/u }),
    page.getByText(/^\d+ gold$/u),
    page.getByText('10 lives', { exact: true }),
    page.getByText('Wave 1 of 3', { exact: true }),
    page.getByText(/rune tower here|This tower|to try a rune tower/u),
    page.getByText(/^8 goblins|still to come/u),
  ]
}

function overlaps(a: Box, b: Box): boolean {
  return (
    a.x < b.x + b.width &&
    b.x < a.x + a.width &&
    a.y < b.y + b.height &&
    b.y < a.y + a.height
  )
}

/** Finds no part of the band over another. */
export async function expectPartsApart(page: Page): Promise<void> {
  const parts = partsOfTheBand(page)
  const boxes = await Promise.all(parts.map((part) => boxOf(part)))
  const crossings = boxes.filter((box, index) =>
    boxes.slice(index + 1).some((other) => overlaps(box, other)),
  )

  expect(crossings).toEqual([])
}
