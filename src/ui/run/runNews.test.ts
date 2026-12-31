import { describe, expect, it } from 'vite-plus/test'
import {
  aimAt,
  buildAtAim,
  newRunSession,
  startWave,
  togglePause,
} from '../../game/session/runSession'
import { runNews } from './runNews'

const fresh = newRunSession()
const aiming = aimAt(fresh, { q: 3, r: 0 })
const active = startWave(fresh)

const NEWS = [
  {
    event: 'a tower is built',
    run: buildAtAim(aiming),
    before: aiming,
    words: 'Rune tower built. It holds 8 steps, around step 16. 100 gold left.',
  },
  {
    event: 'a wave starts',
    run: active,
    before: fresh,
    words: 'Wave 1 of 3 is on the road.',
  },
  {
    event: 'the wave pauses',
    run: togglePause(active),
    before: active,
    words: 'Paused. You can still build.',
  },
  {
    event: 'a creature gets through',
    run: { ...active, lives: 9 },
    before: active,
    words: 'A creature reached the castle. 9 lives left.',
  },
  {
    event: 'the wave ends',
    run: { ...active, phase: 'intermission' as const },
    before: active,
    words: 'Wave 1 of 3 is over. 150 gold, 10 lives.',
  },
  {
    event: 'two creatures get through at once',
    run: { ...active, lives: 8 },
    before: active,
    words: '2 creatures reached the castle. 8 lives left.',
  },
  {
    event: 'a leak ends the wave',
    run: { ...active, lives: 9, phase: 'intermission' as const },
    before: active,
    words:
      'A creature reached the castle. Wave 1 of 3 is over. 150 gold, 9 lives.',
  },
  {
    event: 'a new run starts',
    run: fresh,
    before: { ...active, phase: 'defeat' as const },
    words: 'New run. Nothing is built yet.',
  },
]

describe('runNews', () => {
  it.each(NEWS)('speaks when $event', ({ run, before, words }) => {
    expect(runNews(run, before)).toBe(words)
  })

  it.each([
    { phase: 'victory' as const, words: 'You held the line. ' },
    { phase: 'defeat' as const, words: 'The line broke in wave 1. ' },
  ])('says how the run went after a $phase', ({ phase, words }) => {
    expect(runNews({ ...active, phase }, active)).toContain(words)
  })

  it('stays quiet while nothing the player must know changes', () => {
    expect(runNews(aiming, fresh)).toBeNull()
    expect(runNews({ ...active, unsteppedSeconds: 0.01 }, active)).toBeNull()
  })
})
