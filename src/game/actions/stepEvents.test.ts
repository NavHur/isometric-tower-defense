import { describe, expect, it } from 'vite-plus/test'
import { ENEMY_STATS } from '../config/balance'
import { ROUTE_LENGTH, routePointAt } from '../route'
import { createInitialState } from '../session/runSession'
import type {
  EnemyState,
  ProjectileState,
  SimulationState,
} from '../types/towerDefense'
import { advanceGame } from './advanceGame'

const STEP = 0.05
const TARGET_PROGRESS = 4

function enemy(overrides: Partial<EnemyState> = {}): EnemyState {
  return {
    id: 'enemy-1',
    kind: 'normal',
    health: 60,
    pathProgress: TARGET_PROGRESS,
    ...overrides,
  }
}

function projectile(overrides: Partial<ProjectileState> = {}): ProjectileState {
  return {
    id: 'projectile-1',
    sourceTowerId: 'tower-1',
    targetEnemyId: 'enemy-1',
    damage: 20,
    travelDuration: 0.1,
    travelRemaining: 0.03,
    ...overrides,
  }
}

function combat(overrides: Partial<SimulationState>): SimulationState {
  return { ...createInitialState(), phase: 'wave-active', ...overrides }
}

const ESCAPING = enemy({ id: 'enemy-2', pathProgress: ROUTE_LENGTH - 0.01 })

describe('projectile impact and kill events', () => {
  it('reports one impact where the target stands when a projectile lands', () => {
    const { state, events } = advanceGame(
      combat({ enemies: [enemy()], projectiles: [projectile()] }),
      STEP,
    )
    const [movedTarget] = state.enemies

    expect(movedTarget.health).toBe(40)
    expect(events).toStrictEqual([
      {
        kind: 'impact',
        projectileId: 'projectile-1',
        targetEnemyId: 'enemy-1',
        at: routePointAt(movedTarget.pathProgress),
      },
    ])
  })

  it('reports nothing for a projectile still in flight', () => {
    const { events } = advanceGame(
      combat({
        enemies: [enemy()],
        projectiles: [projectile({ travelRemaining: 0.08 })],
      }),
      STEP,
    )

    expect(events).toStrictEqual([])
  })

  it('reports the kill and its reward after the killing impact', () => {
    const { events } = advanceGame(
      combat({
        enemies: [enemy({ health: 20 })],
        projectiles: [projectile()],
      }),
      STEP,
    )

    expect(events.map((event) => event.kind)).toStrictEqual(['impact', 'kill'])
    expect(events[1]).toStrictEqual({
      kind: 'kill',
      enemyId: 'enemy-1',
      enemyKind: 'normal',
      pathProgress: TARGET_PROGRESS + ENEMY_STATS.normal.speed * STEP,
      reward: ENEMY_STATS.normal.reward,
    })
  })
})

describe('enemy leak events', () => {
  it('reports the leak but no impact on the step that ends the run in defeat', () => {
    const { state, events } = advanceGame(
      combat({
        lives: ENEMY_STATS.normal.leakDamage,
        enemies: [enemy(), ESCAPING],
        projectiles: [projectile()],
      }),
      STEP,
    )

    expect(state.phase).toBe('defeat')
    expect(state.projectiles).toHaveLength(0)
    expect(events).toStrictEqual([
      {
        kind: 'leak',
        enemyId: 'enemy-2',
        enemyKind: 'normal',
        livesLost: ENEMY_STATS.normal.leakDamage,
      },
    ])
  })

  it('caps reported lives lost at the lives remaining across leaks in one step', () => {
    const lives = ENEMY_STATS.normal.leakDamage
    const { state, events } = advanceGame(
      combat({
        lives,
        enemies: [ESCAPING, { ...ESCAPING, id: 'enemy-3' }],
      }),
      STEP,
    )

    expect(state.lives).toBe(0)
    expect(events).toStrictEqual([
      {
        kind: 'leak',
        enemyId: 'enemy-2',
        enemyKind: 'normal',
        livesLost: lives,
      },
      { kind: 'leak', enemyId: 'enemy-3', enemyKind: 'normal', livesLost: 0 },
    ])
  })
})

describe('leaked projectile targets', () => {
  it('reports no impact for a projectile whose target leaked this step', () => {
    const { state, events } = advanceGame(
      combat({
        enemies: [ESCAPING],
        projectiles: [projectile({ targetEnemyId: 'enemy-2' })],
      }),
      STEP,
    )

    expect(state.projectiles).toStrictEqual([])
    expect(events.map((event) => event.kind)).toStrictEqual(['leak'])
  })
})

describe('ignored step events', () => {
  it('reports no impact for a projectile whose target is already gone', () => {
    const { state, events } = advanceGame(
      combat({ enemies: [], projectiles: [projectile()] }),
      STEP,
    )

    expect(state.projectiles).toStrictEqual([])
    expect(events).toStrictEqual([])
  })

  it('reports nothing while paused', () => {
    const { events } = advanceGame(
      combat({
        phase: 'paused',
        enemies: [enemy()],
        projectiles: [projectile()],
      }),
      STEP,
    )

    expect(events).toStrictEqual([])
  })
})
