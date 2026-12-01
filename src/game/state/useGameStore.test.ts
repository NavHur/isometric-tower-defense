import { beforeEach, describe, expect, it } from 'vite-plus/test'
import { buildCursor } from '../buildMode/buildMode'
import { FIXED_STEP_SECONDS } from '../config/balance'
import { ROUTE_LENGTH } from '../route'
import { WAVES } from '../config/waves'
import type { ProjectileState, StepEvent } from '../types/towerDefense'
import { useGameStore } from './useGameStore'

function projectileLandingIn(
  id: string,
  travelRemaining: number,
): ProjectileState {
  return {
    id,
    sourceTowerId: 'tower-1',
    targetEnemyId: 'enemy-1',
    damage: 1,
    travelDuration: 1,
    travelRemaining,
  }
}

describe('useGameStore placements and restart', () => {
  beforeEach(() => useGameStore.getState().restart())

  it('builds the selected tower on the activated tile', () => {
    useGameStore.getState().selectBuild('pulseTower')
    const result = useGameStore.getState().activateTile({ q: -4, r: 1 })
    expect(result.ok).toBe(true)
    expect(useGameStore.getState().currency).toBe(100)
    expect(useGameStore.getState().towers).toHaveLength(1)
  })

  it('restarts the complete run', () => {
    useGameStore.getState().selectBuild('pulseTower')
    useGameStore.getState().activateTile({ q: -4, r: 1 })
    useGameStore.getState().startWave()
    useGameStore.getState().restart()
    expect(useGameStore.getState()).toMatchObject({
      phase: 'ready',
      currency: 150,
      lives: 10,
      currentWave: 0,
      towers: [],
      enemies: [],
    })
    expect(useGameStore.getState().buildMode.selectedBuild).toBeNull()
  })

  it('restarts with an idle build mode, forgetting hover and outcome', () => {
    useGameStore.getState().enterTile({ q: -4, r: 1 })
    useGameStore.getState().selectBuild('pulseTower')
    useGameStore.getState().activateTile({ q: -4, r: 1 })
    expect(useGameStore.getState().buildMode.lastOutcome).not.toBeNull()
    useGameStore.getState().restart()
    expect(useGameStore.getState().buildMode).toStrictEqual({
      selectedBuild: null,
      hoveredTile: null,
      lastOutcome: null,
    })
    useGameStore.getState().selectBuild('pulseTower')
    expect(buildCursor(useGameStore.getState().buildMode)).toBe('default')
  })
})

describe('useGameStore ignored build interactions', () => {
  beforeEach(() => useGameStore.getState().restart())

  it('rejects placement without a selected tool and leaves state unchanged', () => {
    const state = useGameStore.getState()
    expect(state.activateTile({ q: -4, r: 1 })).toStrictEqual({
      ok: false,
      reason: 'no-build-selected',
    })
    expect(useGameStore.getState()).toBe(state)
  })

  it('keeps the build mode untouched by transitions that change nothing', () => {
    const state = useGameStore.getState()
    state.cancelBuild()
    state.leaveTile({ q: -4, r: 1 })
    expect(useGameStore.getState()).toBe(state)
  })
})

describe('useGameStore build mode through waves', () => {
  beforeEach(() => useGameStore.getState().restart())

  it.each([
    [
      'defeat',
      {
        lives: 1,
        enemies: [
          {
            id: 'enemy-1',
            kind: 'normal' as const,
            health: 60,
            pathProgress: ROUTE_LENGTH - 0.01,
          },
        ],
      },
    ],
    ['victory', { currentWave: WAVES.length }],
  ])('puts the build tool away when the run ends in %s', (phase, setup) => {
    useGameStore.getState().selectBuild('pulseTower')
    useGameStore.setState({ phase: 'wave-active', ...setup })
    useGameStore.getState().advanceGame(FIXED_STEP_SECONDS)
    expect(useGameStore.getState().phase).toBe(phase)
    expect(useGameStore.getState().buildMode.selectedBuild).toBeNull()
  })

  it('keeps the build tool through a step that does not end the run', () => {
    useGameStore.getState().selectBuild('pulseTower')
    useGameStore.getState().startWave()
    useGameStore.getState().advanceGame(FIXED_STEP_SECONDS)
    expect(useGameStore.getState().phase).toBe('wave-active')
    expect(useGameStore.getState().buildMode.selectedBuild).toBe('pulseTower')
  })
})

describe('useGameStore wave controls', () => {
  beforeEach(() => useGameStore.getState().restart())

  it('drops the last placement outcome when a wave starts', () => {
    useGameStore.getState().selectBuild('pulseTower')
    useGameStore.getState().activateTile({ q: -4, r: 1 })
    expect(useGameStore.getState().buildMode.lastOutcome).not.toBeNull()
    useGameStore.getState().startWave()
    expect(useGameStore.getState().buildMode.lastOutcome).toBeNull()
    expect(useGameStore.getState().buildMode.selectedBuild).toBe('pulseTower')
  })

  it('only toggles pause during an active wave', () => {
    const ready = useGameStore.getState()
    ready.togglePause()
    expect(useGameStore.getState()).toBe(ready)
    ready.startWave()
    useGameStore.getState().togglePause()
    expect(useGameStore.getState().isPaused).toBe(true)
    useGameStore.getState().togglePause()
    expect(useGameStore.getState().isPaused).toBe(false)
  })

  it('ignores simulation steps while paused', () => {
    useGameStore.getState().startWave()
    useGameStore.getState().togglePause()
    const paused = useGameStore.getState()
    paused.advanceGame(1)
    expect(useGameStore.getState()).toBe(paused)
  })
})

describe('useGameStore event subscribers', () => {
  beforeEach(() => useGameStore.getState().restart())

  it('keeps the events of every fixed step in a frame for subscribers', () => {
    useGameStore.setState({
      phase: 'wave-active',
      enemies: [{ id: 'enemy-1', kind: 'normal', health: 60, pathProgress: 4 }],
      projectiles: [
        projectileLandingIn('projectile-1', FIXED_STEP_SECONDS / 2),
        projectileLandingIn('projectile-2', FIXED_STEP_SECONDS * 1.5),
      ],
    })
    const reported: (readonly StepEvent[])[] = []
    const unsubscribe = useGameStore.subscribe((state) => {
      reported.push(state.stepEvents)
    })
    // GameLoop runs several fixed steps back to back when a frame runs long.
    useGameStore.getState().advanceGame(FIXED_STEP_SECONDS)
    useGameStore.getState().advanceGame(FIXED_STEP_SECONDS)
    unsubscribe()

    expect(reported).toMatchObject([
      [{ kind: 'impact', projectileId: 'projectile-1' }],
      [{ kind: 'impact', projectileId: 'projectile-2' }],
    ])
  })
})

describe('useGameStore event reset', () => {
  beforeEach(() => useGameStore.getState().restart())

  it('clears stale step events when a later step is ignored', () => {
    useGameStore.setState({
      phase: 'wave-active',
      enemies: [{ id: 'enemy-1', kind: 'normal', health: 60, pathProgress: 4 }],
      projectiles: [projectileLandingIn('projectile-1', 0)],
    })
    useGameStore.getState().advanceGame(FIXED_STEP_SECONDS)
    expect(useGameStore.getState().stepEvents).not.toHaveLength(0)

    useGameStore.getState().togglePause()
    useGameStore.getState().advanceGame(FIXED_STEP_SECONDS)
    expect(useGameStore.getState().stepEvents).toStrictEqual([])

    // Once clear, further paused frames do not notify subscribers.
    const settled = useGameStore.getState()
    useGameStore.getState().advanceGame(FIXED_STEP_SECONDS)
    expect(useGameStore.getState()).toBe(settled)
  })

  it('clears the last step events on restart', () => {
    useGameStore.setState({
      phase: 'wave-active',
      enemies: [{ id: 'enemy-1', kind: 'normal', health: 60, pathProgress: 4 }],
      projectiles: [projectileLandingIn('projectile-1', 0)],
    })
    useGameStore.getState().advanceGame(FIXED_STEP_SECONDS)
    expect(useGameStore.getState().stepEvents).not.toHaveLength(0)
    useGameStore.getState().restart()
    expect(useGameStore.getState().stepEvents).toStrictEqual([])
  })
})
