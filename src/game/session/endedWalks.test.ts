import { describe, expect, it } from 'vite-plus/test'
import { FIXED_STEP_SECONDS } from '../config/balance'
import { ROUTE_LENGTH } from '../route'
import type { EnemyState, ProjectileState } from '../types/towerDefense'
import { advanceFrame, newRunSession, startWave } from './runSession'

const FALLING: EnemyState = {
  id: 'falling',
  kind: 'normal',
  health: 20,
  pathProgress: 4,
}
const LEAKING: EnemyState = {
  id: 'leaking',
  kind: 'fast',
  health: 35,
  pathProgress: ROUTE_LENGTH - 0.01,
}
const LANDING: ProjectileState = {
  id: 'projectile-1',
  sourceTowerId: 'tower-1',
  targetEnemyId: FALLING.id,
  damage: 20,
  travelDuration: 1,
  travelRemaining: 0,
}

/** The second wave, with one creature about to fall and one about to leak. */
const secondWave = {
  ...startWave(newRunSession()),
  currentWave: 2,
  pendingSpawns: [],
  enemies: [FALLING, LEAKING],
  projectiles: [LANDING],
}

describe('endedWalks', () => {
  it('records the wave, the creature, and where its walk ended', () => {
    const { endedWalks } = advanceFrame(secondWave, FIXED_STEP_SECONDS)
    const fell = endedWalks.find(({ enemyKind }) => enemyKind === 'normal')
    const leaked = endedWalks.find(({ enemyKind }) => enemyKind === 'fast')

    expect(endedWalks).toHaveLength(2)
    expect(leaked).toStrictEqual({
      wave: 2,
      enemyKind: 'fast',
      pathProgress: ROUTE_LENGTH,
    })
    expect(fell?.wave).toBe(2)
    expect(fell?.pathProgress).toBeCloseTo(4, 0)
  })

  it('stays the same array through a frame that ends no walk', () => {
    const session = { ...secondWave, enemies: [{ ...FALLING, health: 60 }] }
    const next = advanceFrame(session, FIXED_STEP_SECONDS)

    expect(next.frameEvents).toHaveLength(1)
    expect(next.endedWalks).toBe(session.endedWalks)
  })
})
