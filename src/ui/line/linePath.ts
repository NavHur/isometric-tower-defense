import { ROUTE_LENGTH } from '../../game/route'
import { holdAt } from '../../game/rules/roadReach'
import type { Stretch } from '../../game/rules/roadReach'
import { heldShare } from '../../scene/road/heldShare'

/** The drawing's own units: the road runs its width, gate to castle. */
export const LINE_WIDTH = 1000
export const LINE_DEPTH = 46

const SAMPLES = 400
/** How far to either side a sample looks, so a stretch ends in a shoulder. */
const SHOULDER_SAMPLES = 5
const OPEN_DEPTH = 7
/** What held road adds at its full width. As many towers as a run buys just fit. */
const HELD_DEPTH = 46
/** The least white that shows below the ink where the aim adds a tower. */
const LEAST_WHITE = 8
/**
 * The hold an aim must add for all of that white to show. It is less than a whole
 * tower because the shoulders of a short stretch leave no sample fully held.
 */
const ENOUGH_ADDED = 0.5
/** The hold at which a letter is as heavy as the typeface goes. */
const HEAVIEST_HOLD = 1.6
const LIGHTEST_WEIGHT = 200
const HEAVIEST_WEIGHT = 1000

/** How strongly the road is held at each sample, from the gate on. */
export function holdProfile(stretches: readonly Stretch[]): readonly number[] {
  const held = Array.from({ length: SAMPLES + 1 }, (_, sample) =>
    holdAt(stretches, (sample / SAMPLES) * ROUTE_LENGTH),
  )
  return held.map((_, sample) => {
    const near = held.slice(
      Math.max(0, sample - SHOULDER_SAMPLES),
      sample + SHOULDER_SAMPLES + 1,
    )
    return near.reduce((sum, hold) => sum + hold, 0) / near.length
  })
}

/** How deep the line hangs at each sample of a hold profile. */
export function lineDepths(profile: readonly number[]): readonly number[] {
  return profile.map((hold) => OPEN_DEPTH + HELD_DEPTH * heldShare(hold))
}

/**
 * How deep to draw the ink over a white preview. Where many towers overlap, one
 * more adds little, so the ink draws back to let the white show.
 */
export function inkUnderAim(
  held: readonly number[],
  withAim: readonly number[],
): readonly number[] {
  const preview = lineDepths(withAim)
  return lineDepths(held).map((depth, sample) => {
    const added = (withAim[sample] - held[sample]) / ENOUGH_ADDED
    return Math.min(depth, preview[sample] - LEAST_WHITE * Math.min(1, added))
  })
}

/** The outline of a line that hangs from its top edge to these depths. */
export function linePath(depths: readonly number[]): string {
  const lowerEdge = depths.map((depth, sample) => {
    const x = (sample / SAMPLES) * LINE_WIDTH
    return `L${x.toFixed(1)} ${depth.toFixed(1)}`
  })
  return `M${LINE_WIDTH} 0L0 0${lowerEdge.join('')}Z`
}

/** The weight of letter `index` of `letters`: heavy over road that is held. */
export function letterWeight(
  profile: readonly number[],
  index: number,
  letters: number,
): number {
  const sample = Math.round(((index + 0.5) / letters) * SAMPLES)
  const strength = Math.min(1, profile[sample] / HEAVIEST_HOLD)
  return Math.round(
    LIGHTEST_WEIGHT + Math.sqrt(strength) * (HEAVIEST_WEIGHT - LIGHTEST_WEIGHT),
  )
}
