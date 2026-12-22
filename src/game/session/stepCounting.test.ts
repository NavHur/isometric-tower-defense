import { describe, expect, it } from 'vite-plus/test'
import {
  advanceFrame,
  newRunSession,
  restart,
  startWave,
  togglePause,
} from './runSession'
import type { RunSession } from './runSession'

function afterFrames(session: RunSession, frames: readonly number[]) {
  let advanced = session
  for (const frame of frames) advanced = advanceFrame(advanced, frame)
  return advanced
}

/** What a frame sequence did to the run: where the enemies got, what carried. */
function clockOutcome(session: RunSession) {
  return {
    progress: session.enemies.map((enemy) => enemy.pathProgress),
    unsteppedSeconds: session.unsteppedSeconds,
  }
}

describe('advanceFrame fixed-step boundaries', () => {
  it('runs two steps in 100 ms', () => {
    const wave = startWave(newRunSession())

    expect(clockOutcome(advanceFrame(wave, 0.1))).toStrictEqual({
      progress: [0.085],
      unsteppedSeconds: 0,
    })
  })

  it('leaves no carry after spending 150 ms in three steps', () => {
    const wave = startWave(newRunSession())
    const whole = advanceFrame(wave, 0.15)

    expect(whole.unsteppedSeconds).toBe(0)
    expect(clockOutcome(whole)).toStrictEqual(
      clockOutcome(afterFrames(wave, [0.1, 0.05])),
    )
  })

  it('waits for the last 10 µs before spawning the first enemy', () => {
    const short = advanceFrame(startWave(newRunSession()), 0.04999)

    expect(clockOutcome(short)).toStrictEqual({
      progress: [],
      unsteppedSeconds: 0.04999,
    })
    expect(clockOutcome(advanceFrame(short, 0.00001))).toStrictEqual({
      progress: [0.0425],
      unsteppedSeconds: 0,
    })
  })
})

describe('advanceFrame step counting', () => {
  it.each([
    [[0.051, 0.049]],
    [[0.03, 0.03, 0.04]],
    [[0.01, 0.02, 0.03, 0.04]],
    [Array.from({ length: 10 }, () => 0.01)],
  ])('runs as many steps for frames %j as for one 100 ms frame', (frames) => {
    const wave = startWave(newRunSession())

    expect(clockOutcome(afterFrames(wave, frames))).toStrictEqual(
      clockOutcome(advanceFrame(wave, 0.1)),
    )
  })

  it('keeps split and whole frames in step through a pause', () => {
    const wave = advanceFrame(startWave(newRunSession()), 0.05)
    const paused = togglePause(wave)
    const split = togglePause(afterFrames(paused, [0.051, 0.049]))
    const whole = togglePause(advanceFrame(paused, 0.1))

    expect(clockOutcome(advanceFrame(split, 0.05))).toStrictEqual(
      clockOutcome(advanceFrame(whole, 0.05)),
    )
  })

  it('keeps split and whole frames in step across a restart', () => {
    const waiting = advanceFrame(newRunSession(), 0.051)
    const split = advanceFrame(startWave(restart(waiting)), 0.049)
    const whole = advanceFrame(startWave(newRunSession()), 0.05)

    expect(clockOutcome(split)).toStrictEqual(clockOutcome(whole))
  })
})
