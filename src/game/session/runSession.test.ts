import { describe, expect, it } from 'vite-plus/test'
import { FIXED_STEP_SECONDS, MAX_FRAME_DELTA_SECONDS } from '../config/balance'
import { WAVES } from '../config/waves'
import { ROUTE_LENGTH } from '../route'
import type {
  EnemyState,
  HexPosition,
  ProjectileState,
} from '../types/towerDefense'
import {
  advanceFrame,
  aimAt,
  buildAtAim,
  dropAim,
  leaveHex,
  newRunSession,
  restart,
  startWave,
  togglePause,
} from './runSession'
import type { RunSession } from './runSession'

const OPEN_HEX = { q: -4, r: 1 }
const OTHER_OPEN_HEX = { q: 3, r: 0 }

const LEAKING_ENEMY: EnemyState = {
  id: 'leaking-enemy',
  kind: 'fast',
  health: 35,
  pathProgress: ROUTE_LENGTH - 0.01,
}

function aimingAt(hex: HexPosition, session: RunSession = newRunSession()) {
  return aimAt(session, hex)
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

describe('advanceFrame and the aim', () => {
  it.each([
    ['defeat', { lives: 1, enemies: [LEAKING_ENEMY] }],
    ['victory', { currentWave: WAVES.length, enemies: [] }],
  ])('drops the aim when the run ends in %s', (phase, ending) => {
    const session = { ...aimingAt(OPEN_HEX, waveUnderFire()), ...ending }
    const next = advanceFrame(session, FIXED_STEP_SECONDS)

    expect(next.phase).toBe(phase)
    expect(next.aim).toBeNull()
  })

  it('keeps the aim through a frame that does not end the run', () => {
    const next = advanceFrame(startWave(aimingAt(OPEN_HEX)), FIXED_STEP_SECONDS)

    expect(next.phase).toBe('wave-active')
    expect(next.aim).toStrictEqual(OPEN_HEX)
  })
})

describe('run session aiming', () => {
  it('starts a run with wave one ready, nothing built, and no aim', () => {
    expect(newRunSession()).toMatchObject({
      phase: 'ready',
      currency: 150,
      lives: 10,
      currentWave: 0,
      towers: [],
      frameEvents: [],
      unsteppedSeconds: 0,
      aim: null,
      endedWalks: [],
    })
  })

  it.each([
    ['road', { q: -8, r: 2 }],
    ['open water', { q: 40, r: 0 }],
  ])('takes no aim at %s', (_, hex) => {
    const session = newRunSession()

    expect(aimAt(session, hex)).toBe(session)
  })

  it.each(['victory', 'defeat'] as const)(
    'takes no aim once the run ends in %s',
    (phase) => {
      const ended = { ...newRunSession(), phase }

      expect(aimAt(ended, OPEN_HEX)).toBe(ended)
    },
  )

  it('ignores a late leave from a hex the aim has moved on from', () => {
    const moved = aimAt(aimingAt(OPEN_HEX), OTHER_OPEN_HEX)

    expect(leaveHex(moved, OPEN_HEX)).toBe(moved)
    expect(leaveHex(moved, OTHER_OPEN_HEX).aim).toBeNull()
    expect(dropAim(moved).aim).toBeNull()
  })
})

describe('run session building', () => {
  it('builds a rune tower where the player aims and keeps aiming at it', () => {
    const built = buildAtAim(aimingAt(OPEN_HEX))

    expect(built.currency).toBe(100)
    expect(built.towers).toMatchObject([
      { kind: 'pulseTower', position: OPEN_HEX },
    ])
    expect(built.aim).toStrictEqual(OPEN_HEX)
  })

  it('builds while the wave is paused', () => {
    const paused = togglePause(startWave(newRunSession()))

    expect(buildAtAim(aimingAt(OPEN_HEX, paused)).towers).toHaveLength(1)
  })

  it.each([
    ['nothing is aimed at', newRunSession()],
    ['a tower stands there', buildAtAim(aimingAt(OPEN_HEX))],
    ['gold is short', { ...aimingAt(OPEN_HEX), currency: 49 }],
  ])('changes nothing when %s', (_, session) => {
    expect(buildAtAim(session)).toBe(session)
  })
})

describe('run session wave controls', () => {
  it('only pauses during an active wave', () => {
    const ready = newRunSession()

    expect(togglePause(ready)).toBe(ready)

    const paused = togglePause(startWave(ready))

    expect(paused.phase).toBe('paused')
    expect(togglePause(paused).phase).toBe('wave-active')
  })
})

describe('run session restart', () => {
  it('starts a fresh run, dropping the wave, towers, events, and record', () => {
    const wave = startWave(newRunSession())
    const built = buildAtAim(aimingAt(OPEN_HEX, wave))
    const defeated = advanceFrame(
      { ...built, lives: 1, enemies: [LEAKING_ENEMY] },
      FIXED_STEP_SECONDS,
    )

    expect(defeated).toMatchObject({
      phase: 'defeat',
      towers: [expect.anything()],
      frameEvents: [expect.objectContaining({ kind: 'leak' })],
      endedWalks: [expect.anything()],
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
