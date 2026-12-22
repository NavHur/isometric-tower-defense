import { describe, expect, it } from 'vite-plus/test'
import { BOARD_CENTER_OFFSET } from '../config/map'
import { MAP_POSITIONS } from '../terrain'
import {
  directionSeparation,
  HEX_DIRECTIONS,
  hexDistance,
  hexNeighbour,
  hexToWorld,
  oppositeDirection,
  rotateDirection,
} from './hexCoordinates'

describe('axial coordinates', () => {
  it('maps axial neighbors to Kenney pointy-hex spacing', () => {
    expect(hexToWorld({ q: 1, r: 0 })).toStrictEqual([1, 0, 0])

    const [x, y, z] = hexToWorld({ q: 0, r: 1 })

    expect(x).toBe(0.5)
    expect(y).toBe(0)
    expect(z).toBeCloseTo(Math.sqrt(3) / 2)
  })

  it('supports fractional and scaled coordinates', () => {
    const [x, , z] = hexToWorld({ q: -1, r: 0.5 }, 2)

    expect(x).toBe(-1.5)
    expect(z).toBeCloseTo(Math.sqrt(3) / 2)
  })

  it('measures distance across all three axial axes', () => {
    expect(hexDistance({ q: 0, r: 0 }, { q: 2, r: -2 })).toBe(2)
    expect(hexDistance({ q: -1, r: -1 }, { q: 1, r: 1 })).toBe(4)
  })
})

describe('hex directions', () => {
  it('steps to the neighbour in each direction', () => {
    expect(hexNeighbour({ q: 2, r: 3 }, 'northeast')).toStrictEqual({
      q: 3,
      r: 2,
    })

    for (const direction of HEX_DIRECTIONS) {
      const there = hexNeighbour({ q: 0, r: 0 }, direction)

      expect(hexDistance({ q: 0, r: 0 }, there)).toBe(1)
      expect(hexNeighbour(there, oppositeDirection(direction))).toStrictEqual({
        q: 0,
        r: 0,
      })
    }
  })

  it('rotates directions counterclockwise and wraps in both ways', () => {
    expect(rotateDirection('east', 1)).toBe('northeast')
    expect(rotateDirection('southeast', 1)).toBe('east')
    expect(rotateDirection('east', -1)).toBe('southeast')
    expect(rotateDirection('west', 6)).toBe('west')
    expect(oppositeDirection('northwest')).toBe('southeast')
  })

  it('measures direction separation from 0 to 3 sixths of a turn', () => {
    expect(directionSeparation('east', 'east')).toBe(0)
    expect(directionSeparation('east', 'southeast')).toBe(1)
    expect(directionSeparation('east', 'northwest')).toBe(2)
    expect(directionSeparation('east', 'west')).toBe(3)
  })
})

describe('island centering', () => {
  it('centers the complete island around the scene origin', () => {
    const positions = MAP_POSITIONS.map((position) => {
      const [x, , z] = hexToWorld(position)
      return {
        x: x + BOARD_CENTER_OFFSET[0],
        z: z + BOARD_CENTER_OFFSET[2],
      }
    })
    const minX = Math.min(...positions.map(({ x }) => x))
    const maxX = Math.max(...positions.map(({ x }) => x))
    const minZ = Math.min(...positions.map(({ z }) => z))
    const maxZ = Math.max(...positions.map(({ z }) => z))

    expect(minX + maxX).toBeCloseTo(0)
    expect(minZ + maxZ).toBeCloseTo(0)
  })
})
