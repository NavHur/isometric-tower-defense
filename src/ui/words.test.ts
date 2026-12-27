import { describe, expect, it } from 'vite-plus/test'
import { ROUTE_LENGTH } from '../game/route'
import { hexSentence, runSummary, stepsOfRoad, waveForecast } from './words'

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
      { kind: 'tower', steps: 7.5 } as const,
      'This tower holds 8 steps. Every 0.75 s it hits the creature there nearest the castle.',
    ],
  ])('says what the aim offers', (aim, sentence) => {
    expect(hexSentence(aim)).toBe(sentence)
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

describe('runSummary', () => {
  const fell = { wave: 1, enemyKind: 'normal', pathProgress: 9 } as const
  const throughGate = { ...fell, pathProgress: ROUTE_LENGTH }

  it.each([
    [
      [fell, fell, throughGate],
      '2 creatures fell, 1 reached the castle, and your towers held 8 steps.',
    ],
    [
      [fell],
      '1 creature fell, none reached the castle, and your towers held 8 steps.',
    ],
  ])('counts who fell and who got through', (walks, summary) => {
    expect(runSummary(walks, 8)).toBe(summary)
  })
})
