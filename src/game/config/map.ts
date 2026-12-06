import { MAP_POSITIONS } from '../terrain'
import { hexToWorld } from '../utils/hexCoordinates'

const worldPositions = MAP_POSITIONS.map((position) => hexToWorld(position))
const minX = Math.min(...worldPositions.map(([x]) => x))
const maxX = Math.max(...worldPositions.map(([x]) => x))
const minZ = Math.min(...worldPositions.map((position) => position[2]))
const maxZ = Math.max(...worldPositions.map((position) => position[2]))

export const BOARD_CENTER_OFFSET: readonly [number, number, number] = [
  -(minX + maxX) / 2,
  0,
  -(minZ + maxZ) / 2,
]
