import { ROUTE_LENGTH } from '../../game/route'
import { holdAt } from '../../game/rules/roadReach'
import type { Stretch } from '../../game/rules/roadReach'

/** The drawing's own units: the road runs its width, gate to castle. */
export const LINE_WIDTH = 1000
export const LINE_DEPTH = 46

const SAMPLES = 400
/** How far to either side a sample looks, so a stretch ends in a shoulder. */
const SHOULDER_SAMPLES = 5
const OPEN_THICKNESS = 7
const THICKNESS_PER_TOWER = 13
const TOWERS_DRAWN_FULL = 3
/** The share of a tower's depth that stays white under a full line. */
const AIM_MARGIN = 0.5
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

/**
 * The hold to draw in ink over a white preview. Where the line is nearly full,
 * it stops short of full wherever the aim adds, so the white still shows.
 */
export function inkUnderAim(
  held: readonly number[],
  withAim: readonly number[],
): readonly number[] {
  return held.map((hold, sample) => {
    const added = Math.min(1, withAim[sample] - hold)
    return Math.min(hold, TOWERS_DRAWN_FULL - AIM_MARGIN * added)
  })
}

/**
 * The outline of a line that hangs from its top edge and is thicker where the
 * road is better held, up to the hold that takes its full depth.
 */
export function linePath(profile: readonly number[]): string {
  const lowerEdge = profile.map((hold, sample) => {
    const x = (sample / SAMPLES) * LINE_WIDTH
    return `L${x.toFixed(1)} ${(OPEN_THICKNESS + Math.min(hold, TOWERS_DRAWN_FULL) * THICKNESS_PER_TOWER).toFixed(1)}`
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
