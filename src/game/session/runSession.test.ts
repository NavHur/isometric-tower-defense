import { describe, expect, it } from 'vite-plus/test'
import { FIXED_STEP_SECONDS, MAX_FRAME_DELTA_SECONDS } from '../config/balance'
import { WAVES } from '../config/waves'
import { ROUTE_LENGTH } from '../route'
import type { ProjectileState } from '../types/towerDefense'
import {
  activateTile,
  advanceFrame,
  canSelectBuild,
  cancelBuild,
  enterTile,
  newRunSession,
  placementMessage,
  restart,
  selectBuild,
  startWave,
  togglePause,
} from './runSession'
import type { RunSession } from './runSession'

const OPEN_TILE = { q: -4, r: 1 }

function withTool(session: RunSession = newRunSession()) {
  return selectBuild(session, 'pulseTower')
}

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

/** A wave under way with one sturdy enemy and these projectiles flying at it. */
function waveUnderFire(...projectiles: ProjectileState[]): RunSession {
  return {
    ...startWave(newRunSession()),
    pendingSpawns: [],
    enemies: [{ id: 'enemy-1', kind: 'normal', health: 60, pathProgress: 4 }],
    projectiles,
  }
}

function travelLeft(session: RunSession) {
  return session.projectiles[0].travelRemaining
}

describe('advanceFrame timing', () => {
  it('carries frame time short of a fixed step into the next frame', () => {
    const frame = FIXED_STEP_SECONDS * 0.4
    const once = advanceFrame(waveUnderFire(projectileLandingIn('p', 1)), frame)
    const twice = advanceFrame(once, frame)

    expect(travelLeft(twice)).toBe(1)

    const thrice = advanceFrame(twice, frame)

    expect(travelLeft(thrice)).toBeCloseTo(1 - FIXED_STEP_SECONDS)
    expect(thrice.unsteppedSeconds).toBeCloseTo(FIXED_STEP_SECONDS * 0.2)
  })

  it('caps a long frame at the most catch-up one frame may run', () => {
    const next = advanceFrame(waveUnderFire(projectileLandingIn('p', 1)), 10)

    expect(travelLeft(next)).toBeCloseTo(1 - MAX_FRAME_DELTA_SECONDS)
  })

  it('consumes paused steps without simulating and keeps the clock phase', () => {
    const paused = togglePause(waveUnderFire(projectileLandingIn('p', 1)))
    const waited = advanceFrame(paused, FIXED_STEP_SECONDS * 2.8)

    expect(travelLeft(waited)).toBe(1)

    const resumed = advanceFrame(togglePause(waited), FIXED_STEP_SECONDS * 0.4)

    expect(travelLeft(resumed)).toBeCloseTo(1 - FIXED_STEP_SECONDS)
  })

  it.each([
    newRunSession(),
    { ...newRunSession(), phase: 'intermission' as const, currentWave: 1 },
  ])('carries inactive frame time into the next wave ($phase)', (session) => {
    const waiting = advanceFrame(session, FIXED_STEP_SECONDS * 1.8)

    expect(waiting.enemies).toHaveLength(0)

    const started = startWave(waiting)

    expect(
      advanceFrame(started, FIXED_STEP_SECONDS * 0.4).enemies,
    ).toHaveLength(1)
  })
})

describe('advanceFrame events', () => {
  it('reports the events of every fixed step the frame ran, in order', () => {
    const session = waveUnderFire(
      projectileLandingIn('p-1', FIXED_STEP_SECONDS / 2),
      projectileLandingIn('p-2', FIXED_STEP_SECONDS * 1.5),
    )
    const next = advanceFrame(session, FIXED_STEP_SECONDS * 2)

    expect(next.frameEvents).toMatchObject([
      { kind: 'impact', projectileId: 'p-1' },
      { kind: 'impact', projectileId: 'p-2' },
    ])
  })

  it('clears stale events on a frame that runs no step', () => {
    const hit = advanceFrame(
      waveUnderFire(projectileLandingIn('p', 0)),
      FIXED_STEP_SECONDS,
    )

    expect(hit.frameEvents).not.toHaveLength(0)

    const quiet = advanceFrame(hit, FIXED_STEP_SECONDS / 2)

    expect(quiet.frameEvents).toStrictEqual([])
  })

  it('clears stale events once paused, then returns the same session', () => {
    const hit = advanceFrame(
      waveUnderFire(projectileLandingIn('p', 0)),
      FIXED_STEP_SECONDS,
    )
    const cleared = advanceFrame(togglePause(hit), FIXED_STEP_SECONDS)

    expect(cleared.frameEvents).toStrictEqual([])
    expect(advanceFrame(cleared, FIXED_STEP_SECONDS)).toBe(cleared)
  })
})

describe('advanceFrame and the build tool', () => {
  const leakingEnemy = {
    id: 'enemy-1',
    kind: 'normal' as const,
    health: 60,
    pathProgress: ROUTE_LENGTH - 0.01,
  }

  it.each([
    ['defeat', { lives: 1, enemies: [leakingEnemy] }],
    ['victory', { currentWave: WAVES.length }],
  ])('puts the tool away when the run ends in %s', (phase, ending) => {
    const session = { ...withTool(waveUnderFire()), enemies: [], ...ending }
    const next = advanceFrame(session, FIXED_STEP_SECONDS)

    expect(next.phase).toBe(phase)
    expect(next.buildMode.selectedBuild).toBeNull()
  })

  it('keeps the tool through a frame that does not end the run', () => {
    const next = advanceFrame(startWave(withTool()), FIXED_STEP_SECONDS)

    expect(next.phase).toBe('wave-active')
    expect(next.buildMode.selectedBuild).toBe('pulseTower')
  })
})

describe('run session building', () => {
  it('starts a run with wave one ready, nothing built, and the tool idle', () => {
    expect(newRunSession()).toMatchObject({
      phase: 'ready',
      currency: 150,
      lives: 10,
      currentWave: 0,
      towers: [],
      frameEvents: [],
      unsteppedSeconds: 0,
      buildMode: { selectedBuild: null, hoveredTile: null, lastOutcome: null },
    })
  })

  it('builds the selected tower on the activated tile', () => {
    const { session, attempt } = activateTile(withTool(), OPEN_TILE)

    expect(attempt.ok).toBe(true)
    expect(session.currency).toBe(100)
    expect(session.towers).toHaveLength(1)
  })

  it('rejects activation without a tool and keeps the same session', () => {
    const session = newRunSession()

    expect(activateTile(session, OPEN_TILE)).toStrictEqual({
      session,
      attempt: { ok: false, reason: 'no-build-selected' },
    })
  })
})

describe('run session build tool', () => {
  it.each(['victory', 'defeat'] as const)(
    'refuses the build tool once the run ends in %s',
    (phase) => {
      const ended = { ...newRunSession(), phase }

      expect(selectBuild(ended, 'pulseTower')).toBe(ended)
      expect(canSelectBuild(ended)).toBe(false)
      expect(placementMessage(ended)).toBeNull()
    },
  )

  it('offers the build tool and its prompt while the run is live', () => {
    const session = newRunSession()

    expect(canSelectBuild(session)).toBe(true)
    expect(placementMessage(session)).toBeTypeOf('string')
  })

  it('keeps the same session when the tool does not change', () => {
    const session = newRunSession()

    expect(cancelBuild(session)).toBe(session)
  })
})

describe('run session wave controls', () => {
  it('drops the last placement outcome when a wave starts', () => {
    const built = activateTile(withTool(), OPEN_TILE).session

    expect(built.buildMode.lastOutcome).not.toBeNull()

    const started = startWave(built)

    expect(started.buildMode.lastOutcome).toBeNull()
    expect(started.buildMode.selectedBuild).toBe('pulseTower')
  })

  it('only pauses during an active wave', () => {
    const ready = newRunSession()

    expect(togglePause(ready)).toBe(ready)

    const paused = togglePause(startWave(ready))

    expect(paused.phase).toBe('paused')
    expect(togglePause(paused).phase).toBe('wave-active')
  })
})

describe('run session restart', () => {
  it('starts a fresh run, dropping the wave, towers, events, and hover', () => {
    const hovering = enterTile(startWave(withTool()), OPEN_TILE)
    const built = activateTile(hovering, OPEN_TILE).session
    const leaking = {
      ...built,
      lives: 1,
      enemies: [
        {
          id: 'leaking-enemy',
          kind: 'normal' as const,
          health: 60,
          pathProgress: ROUTE_LENGTH,
        },
      ],
    }
    const defeated = advanceFrame(leaking, FIXED_STEP_SECONDS)

    expect(defeated).toMatchObject({
      phase: 'defeat',
      towers: [expect.anything()],
      frameEvents: [expect.objectContaining({ kind: 'leak' })],
      buildMode: { hoveredTile: OPEN_TILE },
    })
    expect(restart(defeated)).toStrictEqual(newRunSession())
  })

  it('carries frame time not yet stepped into the new run', () => {
    const midStep = advanceFrame(
      startWave(newRunSession()),
      FIXED_STEP_SECONDS * 1.5,
    )
    const restarted = startWave(restart(midStep))

    expect(restarted.unsteppedSeconds).toBeCloseTo(FIXED_STEP_SECONDS / 2)
    expect(
      advanceFrame(restarted, FIXED_STEP_SECONDS * 0.6).enemies,
    ).toHaveLength(1)
  })
})
