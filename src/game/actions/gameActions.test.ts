import { describe, expect, it } from 'vite-plus/test'
import { ENEMY_STATS, TOWER_STATS } from '../config/balance'
import { WAVES } from '../config/waves'
import { ROUTE_LENGTH } from '../route'
import { createInitialState } from '../session/runSession'
import type { HexPosition, SimulationState } from '../types/towerDefense'
import { advanceGame, startNextWave } from './advanceGame'
import { placeTower } from './placeTower'

const PLANNED_TOWERS: readonly HexPosition[] = [
  { q: -7, r: 3 },
  { q: -5, r: 3 },
  { q: -4, r: 4 },
  { q: -2, r: 3 },
  { q: 0, r: 1 },
  { q: 3, r: 0 },
]
const TICK_SECONDS = 0.05
const MAX_TICKS_PER_WAVE = 900

/** A planned run's state and how many of PLANNED_TOWERS it has built. */
interface PlannedRun {
  state: SimulationState
  built: number
}

function canBuildNext({ state, built }: PlannedRun) {
  return (
    state.phase !== 'wave-active' &&
    state.currency >= TOWER_STATS.pulseTower.cost &&
    built < PLANNED_TOWERS.length
  )
}

/** Spends gold on the next planned hexes until it runs out. */
function buildWhileAffordable(run: PlannedRun): PlannedRun {
  let next = run
  while (canBuildNext(next)) {
    const position = PLANNED_TOWERS[next.built]
    const { state, result } = placeTower(next.state, 'pulseTower', position)

    expect(
      result,
      `planned tower ${next.built} at ${position.q},${position.r}`,
    ).toMatchObject({ ok: true })

    next = { state, built: next.built + 1 }
  }
  return next
}

/** Starts the next wave and ticks until it ends or times out. */
function playWave(state: SimulationState): SimulationState {
  let next = startNextWave(state)
  for (
    let tick = 0;
    next.phase === 'wave-active' && tick < MAX_TICKS_PER_WAVE;
    tick += 1
  ) {
    next = advanceGame(next, TICK_SECONDS).state
  }
  return next
}

describe('tower placement and wave control', () => {
  it('places a tower and deducts its cost once', () => {
    const outcome = placeTower(createInitialState(), 'pulseTower', {
      q: -4,
      r: 1,
    })

    expect(outcome.result).toStrictEqual({ ok: true, towerId: 'tower-1' })
    expect(outcome.state.currency).toBe(100)
    expect(outcome.state.towers).toHaveLength(1)
  })

  it('starts the first configured wave', () => {
    const state = startNextWave(createInitialState())

    expect(state.phase).toBe('wave-active')
    expect(state.currentWave).toBe(1)
    expect(state.pendingSpawns).toHaveLength(8)
  })

  it('does not advance while paused', () => {
    const state = {
      ...startNextWave(createInitialState()),
      phase: 'paused' as const,
    }

    expect(advanceGame(state, 1).state).toBe(state)
  })
})

describe('combat outcomes', () => {
  it('leaks enemies and ends the run at zero lives', () => {
    const state = {
      ...createInitialState(),
      phase: 'wave-active' as const,
      lives: 1,
      pendingSpawns: [{ kind: 'normal' as const, delay: 5 }],
      spawnCountdown: 5,
      enemies: [
        {
          id: 'enemy-1',
          kind: 'normal' as const,
          health: 60,
          pathProgress: ROUTE_LENGTH - 0.01,
        },
      ],
    }
    const result = advanceGame(state, 0.05).state

    expect(result).toMatchObject({
      lives: 0,
      phase: 'defeat',
      pendingSpawns: [],
    })
  })
})

describe('projectile outcomes', () => {
  it('resolves projectile damage and grants a reward once', () => {
    const state = {
      ...createInitialState(),
      phase: 'wave-active' as const,
      currency: 0,
      enemies: [
        { id: 'enemy-1', kind: 'fast' as const, health: 20, pathProgress: 4 },
      ],
      projectiles: [
        {
          id: 'projectile-1',
          sourceTowerId: 'tower-1',
          targetEnemyId: 'enemy-1',
          damage: 20,
          travelDuration: 0.1,
          travelRemaining: 0.01,
        },
      ],
    }
    const result = advanceGame(state, 0.05).state

    expect(result.enemies).toHaveLength(0)
    expect(result.currency).toBe(9)
  })
})

/** One enemy, with a killing shot landing now and another behind. */
function enemyUnderTwoShots(currentWave: number): SimulationState {
  const shot = {
    sourceTowerId: 'tower-1',
    targetEnemyId: 'enemy-1',
    damage: 20,
    travelDuration: 0.2,
  }
  return {
    ...createInitialState(),
    phase: 'wave-active',
    currentWave,
    currency: 0,
    enemies: [{ id: 'enemy-1', kind: 'fast', health: 20, pathProgress: 4 }],
    projectiles: [
      { ...shot, id: 'projectile-1', travelRemaining: 0.05 },
      { ...shot, id: 'projectile-2', travelRemaining: 0.15 },
    ],
  }
}

describe('shots at an enemy that dies', () => {
  it('keeps a shot in flight toward a surviving enemy', () => {
    const initial = enemyUnderTwoShots(1)
    const shot = {
      id: 'projectile-3',
      sourceTowerId: 'tower-1',
      targetEnemyId: 'enemy-2',
      damage: 20,
      travelDuration: 0.2,
      travelRemaining: 0.15,
    }
    const { state } = advanceGame(
      {
        ...initial,
        enemies: [
          ...initial.enemies,
          { id: 'enemy-2', kind: 'fast', health: 20, pathProgress: 2 },
        ],
        projectiles: [...initial.projectiles, shot],
      },
      TICK_SECONDS,
    )

    expect(state.projectiles).toStrictEqual([
      { ...shot, travelRemaining: shot.travelRemaining - TICK_SECONDS },
    ])
    expect(state.phase).toBe('wave-active')
  })

  it.each([
    ['an intermediate wave', 1, 'intermission'],
    ['the final wave', WAVES.length, 'victory'],
  ])(
    'settles the second shot with the kill and ends %s at once',
    (_, currentWave, endPhase) => {
      const { state, events } = advanceGame(
        enemyUnderTwoShots(currentWave),
        TICK_SECONDS,
      )

      expect(state.projectiles).toStrictEqual([])
      expect(state.currency).toBe(ENEMY_STATS.fast.reward)
      expect(events.map((event) => event.kind)).toStrictEqual([
        'impact',
        'kill',
      ])
      expect(state.phase).toBe(endPhase)
    },
  )
})

describe('victory conditions', () => {
  it('enters victory when the final wave is clear', () => {
    const result = advanceGame(
      { ...createInitialState(), phase: 'wave-active', currentWave: 3 },
      0.05,
    )

    expect(result.state.phase).toBe('victory')
  })

  it('supports a complete winnable three-wave run with planned placements', () => {
    let run: PlannedRun = { state: createInitialState(), built: 0 }
    for (let wave = 0; wave < 3; wave += 1) {
      const prepared = buildWhileAffordable(run)
      run = { ...prepared, state: playWave(prepared.state) }
    }

    expect(run.state.phase).toBe('victory')
    expect(run.state.lives).toBeGreaterThan(0)
  })
})
