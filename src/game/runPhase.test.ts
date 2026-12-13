import { describe, expect, it } from 'vite-plus/test'
import { canStartWave, canTogglePause, hasRunEnded } from './runPhase'
import type { RunPhase } from './runPhase'

describe('run phase questions', () => {
  it.each<{ phase: RunPhase; ended: boolean; start: boolean; pause: boolean }>([
    { phase: 'ready', ended: false, start: true, pause: false },
    { phase: 'wave-active', ended: false, start: false, pause: true },
    { phase: 'intermission', ended: false, start: true, pause: false },
    { phase: 'victory', ended: true, start: false, pause: false },
    { phase: 'defeat', ended: true, start: false, pause: false },
  ])('$phase: ended $ended, start $start, pause $pause', (row) => {
    expect(hasRunEnded(row.phase)).toBe(row.ended)
    expect(canStartWave(row.phase)).toBe(row.start)
    expect(canTogglePause(row.phase)).toBe(row.pause)
  })
})
