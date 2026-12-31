import { describe, expect, it } from 'vite-plus/test'
import {
  canStartWave,
  canTogglePause,
  hasPlayerWon,
  hasRunEnded,
  isBeforeFirstWave,
  isWavePaused,
  isWaveRunning,
  pauseToggled,
} from './runPhase'
import type { RunPhase } from './runPhase'

describe('run phase questions', () => {
  it.each<{ phase: RunPhase; ended: boolean; start: boolean; pause: boolean }>([
    { phase: 'ready', ended: false, start: true, pause: false },
    { phase: 'wave-active', ended: false, start: false, pause: true },
    { phase: 'paused', ended: false, start: false, pause: true },
    { phase: 'intermission', ended: false, start: true, pause: false },
    { phase: 'victory', ended: true, start: false, pause: false },
    { phase: 'defeat', ended: true, start: false, pause: false },
  ])('$phase: ended $ended, start $start, pause $pause', (row) => {
    expect(isWavePaused(row.phase)).toBe(row.phase === 'paused')
    expect(hasPlayerWon(row.phase)).toBe(row.phase === 'victory')
    expect(hasRunEnded(row.phase)).toBe(row.ended)
    expect(canStartWave(row.phase)).toBe(row.start)
    expect(canTogglePause(row.phase)).toBe(row.pause)
  })

  it('counts only the ready phase as before the first wave', () => {
    expect(isBeforeFirstWave('ready')).toBe(true)
    expect(isBeforeFirstWave('intermission')).toBe(false)
  })

  it('runs time only in an unpaused wave', () => {
    expect(isWaveRunning('wave-active')).toBe(true)
    expect(isWaveRunning('paused')).toBe(false)
  })

  it.each<RunPhase>(['ready', 'intermission', 'victory', 'defeat'])(
    'leaves %s alone when asked to pause',
    (phase) => expect(pauseToggled(phase)).toBe(phase),
  )

  it('pauses and resumes a wave', () => {
    expect(pauseToggled('wave-active')).toBe('paused')
    expect(pauseToggled('paused')).toBe('wave-active')
  })
})
