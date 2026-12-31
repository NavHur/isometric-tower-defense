/** Where this many towers overlap, held road has half of its full width. */
const HALF_FULL = 2

/**
 * How much of its full width held road is drawn with, from 0 to 1. Each tower
 * adds less than the one before but never nothing, and none thins another's road.
 */
export function heldShare(towers: number): number {
  return towers / (towers + HALF_FULL)
}
