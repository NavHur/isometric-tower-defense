import type { HexPosition } from '../types/towerDefense'
import { HEX_STEPS } from './hexCoordinates'
import type { HexDirection } from './hexCoordinates'

type PathLeg = readonly [direction: HexDirection, cells: number]

/** Walk each leg one axial neighbor at a time, emitting its endpoint once. */
export function expandPath(
  start: HexPosition,
  legs: readonly PathLeg[],
): readonly HexPosition[] {
  let position = start
  const cells = [position]
  for (const [direction, length] of legs) {
    const step = HEX_STEPS[direction]
    for (let index = 0; index < length; index += 1) {
      position = { q: position.q + step.q, r: position.r + step.r }
      cells.push(position)
    }
  }
  return cells
}
