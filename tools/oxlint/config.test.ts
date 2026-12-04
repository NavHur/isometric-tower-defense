// @vitest-environment node
import { describe, expect, it } from 'vite-plus/test'
import viteConfig from '../../vite.config.ts'
import { lint } from './config.ts'

const sizeAndComplexityRules = {
  complexity: ['error', { max: 18, variant: 'classic' }],
  'pbp/cognitive-complexity': ['error', { max: 6 }],
  'pbp/max-props': ['error', { max: 8 }],
  'max-statements': ['error', { max: 10 }],
  'max-lines-per-function': ['error', { max: 50, IIFEs: true }],
  'react/jsx-max-depth': ['error', { max: 2 }],
}

const overriddenRules = lint.overrides?.flatMap((override) =>
  Object.keys(override.rules ?? {}),
)

describe('size and complexity policy', () => {
  it.each(Object.entries(sizeAndComplexityRules))(
    'enforces the exact %s configuration in all first-party sources',
    (rule, configuration) => {
      expect(lint.rules?.[rule]).toStrictEqual(configuration)
    },
  )

  it.each(Object.keys(sizeAndComplexityRules))(
    'does not override %s for any file glob',
    (rule) => {
      expect(overriddenRules).not.toContain(rule)
    },
  )

  it('only ignores generated build and test output', () => {
    expect(lint.ignorePatterns).toStrictEqual([
      'dist',
      'playwright-report',
      'test-results',
    ])
  })

  it('formats all first-party sources', () => {
    expect(viteConfig.fmt?.ignorePatterns).toStrictEqual([
      'dist',
      'node_modules',
      'playwright-report',
      'test-results',
      'bun.lock',
    ])
  })
})
