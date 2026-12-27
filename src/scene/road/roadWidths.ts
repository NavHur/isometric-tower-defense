import { holdAt } from '../../game/rules/roadReach'
import type { Stretch } from '../../game/rules/roadReach'
import { heldShare } from './heldShare'

export const AIMED_WIDTH = 0.42
/** Narrower than the aimed stretch, so white always shows around the ink. */
const WIDEST_HOLD = 0.36

/** How wide the ink for the towers already standing is along the road. */
export function heldWidth(held: readonly Stretch[]) {
  return (pathProgress: number) =>
    WIDEST_HOLD * heldShare(holdAt(held, pathProgress))
}
