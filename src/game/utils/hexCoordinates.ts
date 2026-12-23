import type { HexPoint } from '../types/towerDefense'

/** The six neighbour directions, counterclockwise from east. */
export const HEX_DIRECTIONS = [
  'east',
  'northeast',
  'northwest',
  'west',
  'southwest',
  'southeast',
] as const
export type HexDirection = (typeof HEX_DIRECTIONS)[number]

/** The axial offset to the neighbour in each direction. */
export const HEX_STEPS = {
  east: { q: 1, r: 0 },
  northeast: { q: 1, r: -1 },
  northwest: { q: 0, r: -1 },
  west: { q: -1, r: 0 },
  southwest: { q: -1, r: 1 },
  southeast: { q: 0, r: 1 },
} as const satisfies Readonly<Record<HexDirection, Readonly<HexPoint>>>

/** The cell one step from `position` in `direction`. */
export function hexNeighbour(
  position: HexPoint,
  direction: HexDirection,
): HexPoint {
  const step = HEX_STEPS[direction]
  return { q: position.q + step.q, r: position.r + step.r }
}

/** `direction` turned counterclockwise by `turns` sixths of a full turn. */
export function rotateDirection(
  direction: HexDirection,
  turns: number,
): HexDirection {
  const index = HEX_DIRECTIONS.indexOf(direction) + turns
  return HEX_DIRECTIONS[((index % 6) + 6) % 6]
}

/** The direction facing away from `direction`. */
export function oppositeDirection(direction: HexDirection): HexDirection {
  return rotateDirection(direction, 3)
}

/** How many sixths of a turn apart two directions are, from 0 to 3. */
export function directionSeparation(
  left: HexDirection,
  right: HexDirection,
): number {
  const apart = Math.abs(
    HEX_DIRECTIONS.indexOf(left) - HEX_DIRECTIONS.indexOf(right),
  )
  return Math.min(apart, 6 - apart)
}

export function hexToWorld(
  position: HexPoint,
  spacing = 1,
): readonly [number, number, number] {
  return [
    (position.q + position.r / 2) * spacing,
    0,
    (Math.sqrt(3) / 2) * position.r * spacing,
  ]
}

export function hexDistance(left: HexPoint, right: HexPoint) {
  const q = left.q - right.q
  const r = left.r - right.r
  return Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r))
}

export function worldDistance(left: HexPoint, right: HexPoint) {
  const [leftX, , leftZ] = hexToWorld(left)
  const [rightX, , rightZ] = hexToWorld(right)
  return Math.hypot(rightX - leftX, rightZ - leftZ)
}

export function hexKey(position: HexPoint) {
  return `${position.q}:${position.r}`
}

/** Whether two positions name the same hex. */
export function positionsMatch(left: HexPoint, right: HexPoint) {
  return left.q === right.q && left.r === right.r
}
