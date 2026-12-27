import { describe, expect, it } from 'vite-plus/test'
import { glowScale } from './glowScale'

const GLOW = { base: 0.16, growth: 0.22 }

describe('glowScale', () => {
  it('grows with progress', () => {
    expect(glowScale(GLOW, 1, false)).toBeGreaterThan(glowScale(GLOW, 0, false))
  })

  it('holds one size for less motion', () => {
    expect(glowScale(GLOW, 1, true)).toBe(glowScale(GLOW, 0, true))
  })
})
