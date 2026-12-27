/** Up to about this many towers, each adds nearly as much as the one before. */
const EVEN_UNTIL = 3

/**
 * How much of its full width held road is drawn with, from 0 to 1. Every tower
 * adds some, though less once a few overlap, and none thins another's road.
 */
export function heldShare(towers: number): number {
  return Math.tanh(towers / EVEN_UNTIL)
}
