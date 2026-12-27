import { holdAt } from '../../game/rules/roadReach'
import type { Stretch } from '../../game/rules/roadReach'

export const AIMED_WIDTH = 0.42
const HELD_WIDTH_PER_TOWER = 0.12
/** Narrower than the aimed stretch, so white always shows around the ink. */
const HELD_WIDTH_MAX = 0.36

/** How wide the ink for the towers already standing is along the road. */
export function heldWidth(held: readonly Stretch[]) {
  return (pathProgress: number) =>
    Math.min(holdAt(held, pathProgress) * HELD_WIDTH_PER_TOWER, HELD_WIDTH_MAX)
}
