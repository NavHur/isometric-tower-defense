import { describe, expect, it } from 'vite-plus/test'
import { ROUTE_LENGTH } from '../game/route'
import {
  LONGEST_HEX_SENTENCE,
  LONGEST_WAVE_NEWS,
  hexSentence,
  pausedWave,
  runSummary,
  stepsInPlace,
  stepsOfRoad,
  waveForecast,
  waveLeft,
} from './words'

describe('hexSentence', () => {
  it.each([
    [
      { kind: 'site', steps: 5.2, goldShort: 0 } as const,
      'A rune tower here would hold 5 steps.',
    ],
    [
      { kind: 'site', steps: 5.2, goldShort: 12 } as const,
      'A rune tower here would hold 5 steps. You need 12 more gold.',
    ],
    [
      { kind: 'site', steps: 0, goldShort: 0 } as const,
      'No road in reach. A rune tower here would hold nothing.',
    ],
    [
      { kind: 'site', steps: 0, goldShort: 47 } as const,
      'No road in reach. A rune tower here would hold nothing. You need 47 more gold.',
    ],
    [
      { kind: 'tower', steps: 7.5 } as const,
      'This tower holds 8 steps. It fires every 0.75 s at the creature nearest the castle.',
    ],
  ])('says what the aim offers', (aim, sentence) => {
    expect(hexSentence(aim)).toBe(sentence)
  })
})

describe('the room kept for a sentence', () => {
  it('holds the longest a hex can say', () => {
    const poorest = { kind: 'site', steps: 0, goldShort: 50 } as const

    expect(hexSentence(poorest).length).toBeLessThanOrEqual(
      LONGEST_HEX_SENTENCE.length,
    )
  })

  it('holds the longest a paused wave can say', () => {
    expect(pausedWave(20, 19).length).toBeLessThanOrEqual(
      LONGEST_WAVE_NEWS.length,
    )
  })
})

describe('stepsInPlace', () => {
  const near = { from: 8.2, to: 10.6 }

  it('says how much road is held, and around where', () => {
    expect(stepsInPlace([near])).toBe('2 steps, around step 9')
  })

  it('names no place when no road is held', () => {
    expect(stepsInPlace([])).toBe('0 steps')
  })

  it('says how much of it lies where when the road comes back into reach', () => {
    const [short, long] = [
      { from: 12.9, to: 14.4 },
      { from: 15.6, to: 20.1 },
    ]

    expect(stepsInPlace([short, long])).toBe(
      '6 steps, 1.5 around step 14 and 4.5 around step 18',
    )
  })
})

describe('stepsOfRoad', () => {
  it.each([
    [0, '0 steps'],
    [0.3, 'less than 1 step'],
    [1.2, '1 step'],
    [6.6, '7 steps'],
  ])('puts %d as %s', (steps, words) => {
    expect(stepsOfRoad(steps)).toBe(words)
  })
})

describe('waveForecast', () => {
  it('says who comes and how many hits stop each', () => {
    expect(waveForecast(['normal', 'fast', 'normal'])).toBe(
      '2 goblins, 3 hits each. 1 fast slime, 2 hits each.',
    )
  })
})

describe('waveLeft', () => {
  it.each([
    [3, 5, '3 on the road, 5 still to come.'],
    [4, 0, '4 on the road, none still to come.'],
  ])('counts %d on the road and %d to come', (onRoad, toCome, sentence) => {
    expect(waveLeft(onRoad, toCome)).toBe(sentence)
  })
})

describe('runSummary', () => {
  const fell = { wave: 1, enemyKind: 'normal', pathProgress: 9 } as const
  const throughGate = { ...fell, pathProgress: ROUTE_LENGTH }

  it.each([
    [
      [fell, fell, throughGate],
      '2 creatures fell, 1 reached the castle, and your towers held 8 of 25 steps.',
    ],
    [
      [fell],
      '1 creature fell, none reached the castle, and your towers held 8 of 25 steps.',
    ],
  ])('counts who fell and who got through', (walks, summary) => {
    expect(runSummary(walks, 8)).toBe(summary)
  })
})
