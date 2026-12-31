import { describe, expect, it } from 'vite-plus/test'
import { ROUTE_LENGTH, routePointAt } from '../../game/route'
import { hexToWorld } from '../../game/utils/hexCoordinates'
import { roadRibbon } from './roadRibbon'

/** The ribbon's left and right edge at each of its evenly spaced samples. */
function edges(widthAt: (pathProgress: number) => number) {
  const { positions } = roadRibbon(widthAt)
  const samples = positions.length / 6
  return Array.from({ length: samples }, (_, sample) => {
    const [leftX, , leftZ, rightX, , rightZ] = positions.slice(sample * 6)
    const pathProgress = (sample / (samples - 1)) * ROUTE_LENGTH
    return { leftX, leftZ, rightX, rightZ, pathProgress }
  })
}

type Edge = ReturnType<typeof edges>[number]

function widthOf({ leftX, leftZ, rightX, rightZ }: Edge): number {
  return Math.hypot(leftX - rightX, leftZ - rightZ)
}

describe('roadRibbon', () => {
  it('follows the walk from the gate to the castle', () => {
    const strayed = edges(() => 0.4).map((edge) => {
      const [x, , z] = hexToWorld(routePointAt(edge.pathProgress))
      const middleX = (edge.leftX + edge.rightX) / 2
      const middleZ = (edge.leftZ + edge.rightZ) / 2
      return Math.hypot(middleX - x, middleZ - z)
    })

    // A bend is drawn round, so it cuts a little inside the walked corner.
    expect(Math.max(...strayed)).toBeLessThan(0.15)
  })

  it('closes to nothing where the width is zero', () => {
    const HALF_WAY = ROUTE_LENGTH / 2
    const samples = edges((progress) => Number(progress < HALF_WAY) * 0.4)
    const held = samples.filter(({ pathProgress }) => pathProgress < HALF_WAY)
    const open = samples.filter(({ pathProgress }) => pathProgress > HALF_WAY)

    expect(Math.min(...held.map((edge) => widthOf(edge)))).toBeCloseTo(0.4)
    expect(Math.max(...open.map((edge) => widthOf(edge)))).toBe(0)
  })
})
