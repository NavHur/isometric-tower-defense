import { beforeEach, describe, expect, it } from 'vite-plus/test'
import { FIXED_STEP_SECONDS } from '../config/balance'
import { ROUTE_LENGTH } from '../route'
import type { StepEvent } from '../types/towerDefense'
import { useGameStore } from './useGameStore'

const OPEN_TILE = { q: -4, r: 1 }

describe('useGameStore actions', () => {
  beforeEach(() => useGameStore.setState(useGameStore.getInitialState()))

  it('returns the placement attempt and keeps the built tower', () => {
    useGameStore.getState().selectBuild('pulseTower')
    const attempt = useGameStore.getState().activateTile(OPEN_TILE)
    expect(attempt.ok).toBe(true)
    expect(useGameStore.getState().towers).toHaveLength(1)
  })

  it('does not notify subscribers of transitions that change nothing', () => {
    let notified = 0
    const unsubscribe = useGameStore.subscribe(() => {
      notified += 1
    })
    const state = useGameStore.getState()
    state.cancelBuild()
    state.leaveTile(OPEN_TILE)
    state.togglePause()
    state.activateTile(OPEN_TILE)
    state.advanceFrame(FIXED_STEP_SECONDS)
    unsubscribe()
    expect(notified).toBe(0)
  })
})

describe('useGameStore restart', () => {
  beforeEach(() => useGameStore.setState(useGameStore.getInitialState()))

  it('restarts the complete run', () => {
    useGameStore.getState().startWave()
    useGameStore.getState().selectBuild('pulseTower')
    useGameStore.getState().enterTile(OPEN_TILE)
    useGameStore.getState().activateTile(OPEN_TILE)
    useGameStore.setState({
      enemies: [
        {
          id: 'leaking-enemy',
          kind: 'normal',
          health: 60,
          pathProgress: ROUTE_LENGTH,
        },
      ],
    })
    useGameStore.getState().advanceFrame(FIXED_STEP_SECONDS * 1.5)
    expect(useGameStore.getState()).toMatchObject({
      currentWave: 1,
      lives: 9,
      enemies: [expect.objectContaining({ id: 'enemy-1' })],
      frameEvents: [expect.objectContaining({ kind: 'leak' })],
      buildMode: { hoveredTile: OPEN_TILE, lastOutcome: { kind: 'placed' } },
    })
    useGameStore.getState().restart()
    expect(useGameStore.getState()).toMatchObject({
      phase: 'ready',
      currency: 150,
      lives: 10,
      currentWave: 0,
      towers: [],
      enemies: [],
      frameEvents: [],
      buildMode: { selectedBuild: null, hoveredTile: null, lastOutcome: null },
    })
  })

  it('preserves the step cadence through restart', () => {
    useGameStore.getState().startWave()
    useGameStore.getState().advanceFrame(FIXED_STEP_SECONDS * 1.5)
    useGameStore.getState().restart()
    useGameStore.getState().startWave()
    useGameStore.getState().advanceFrame(FIXED_STEP_SECONDS * 0.6)
    expect(useGameStore.getState().enemies).toHaveLength(1)
  })
})

describe('useGameStore frames', () => {
  beforeEach(() => useGameStore.setState(useGameStore.getInitialState()))

  it('notifies subscribers once per frame with all of its events', () => {
    useGameStore.getState().startWave()
    useGameStore.setState({
      pendingSpawns: [],
      enemies: [{ id: 'enemy-1', kind: 'normal', health: 60, pathProgress: 4 }],
      projectiles: [0.5, 1.5].map((steps, index) => ({
        id: `projectile-${index + 1}`,
        sourceTowerId: 'tower-1',
        targetEnemyId: 'enemy-1',
        damage: 1,
        travelDuration: 1,
        travelRemaining: FIXED_STEP_SECONDS * steps,
      })),
    })
    const reported: (readonly StepEvent[])[] = []
    const unsubscribe = useGameStore.subscribe((state) => {
      reported.push(state.frameEvents)
    })
    useGameStore.getState().advanceFrame(FIXED_STEP_SECONDS * 2)
    unsubscribe()

    expect(reported).toMatchObject([
      [
        { kind: 'impact', projectileId: 'projectile-1' },
        { kind: 'impact', projectileId: 'projectile-2' },
      ],
    ])
  })
})
