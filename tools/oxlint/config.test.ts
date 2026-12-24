// @vitest-environment node
import webPreset, {
  browserPreset,
  reactPreset,
  testPreset,
  typeAwareRules,
} from '@navhur/oxlint-rules/web-preset'
import { afterEach, describe, expect, it, vi } from 'vite-plus/test'
import viteConfig from '../../vite.config.ts'
import { effectiveRules, lint } from './config.ts'

const sizeAndComplexityRules = {
  complexity: ['error', { max: 18, variant: 'classic' }],
  'pbp/cognitive-complexity': ['error', { max: 6 }],
  'props/max-props': ['error', { max: 8 }],
  'max-lines': 'error',
  'max-statements': ['error', { max: 10 }],
  'max-lines-per-function': ['error', { max: 50, IIFEs: true }],
  'react/jsx-max-depth': ['error', { max: 2 }],
}

const overriddenRules = [...(lint.extends ?? []), lint]
  .flatMap((config) => config.overrides ?? [])
  .flatMap((override) => Object.keys(override.rules ?? {}))

describe('size and complexity policy', () => {
  it('extends the web, React, test and browser presets in order', () => {
    expect(lint.extends).toStrictEqual([
      webPreset,
      reactPreset,
      testPreset,
      browserPreset({ files: ['src/**'], excludeFiles: ['src/test/**'] }),
    ])
  })

  it.each(Object.entries(sizeAndComplexityRules))(
    'enforces the exact %s configuration in all first-party sources',
    (rule, configuration) => {
      expect(effectiveRules?.[rule]).toStrictEqual(configuration)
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

describe('type-aware policy', () => {
  it('applies every preset type-aware rule as configured', () => {
    expect(lint.rules).toMatchObject(typeAwareRules)
  })

  it.each(Object.keys(typeAwareRules))(
    'does not override %s for any file glob',
    (rule) => {
      expect(overriddenRules).not.toContain(rule)
    },
  )
})

describe('effective lint policy', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
    vi.resetModules()
  })

  it('retains type-aware lint and type checking by default', async () => {
    vi.stubEnv('VP_FAST_LINT', '')
    delete process.env.VP_FAST_LINT
    vi.resetModules()
    const { default: config } = await import('../../vite.config.ts')

    expect(config.lint?.options).toStrictEqual({
      typeAware: true,
      typeCheck: true,
    })
    expect(config.lint).toStrictEqual(lint)
  })

  it('disables only type-aware lint and type checking for staged files', async () => {
    vi.stubEnv('VP_FAST_LINT', '1')
    vi.resetModules()
    const { default: config } = await import('../../vite.config.ts')

    expect(config.lint).toStrictEqual({
      ...lint,
      options: { ...lint.options, typeAware: false, typeCheck: false },
    })
  })

  it('formats and lints every tracked source extension when staged', () => {
    expect(viteConfig.staged).toMatchObject({
      '*.{ts,tsx,mts,cts,js,jsx,mjs,cjs}': [
        'vp fmt --no-error-on-unmatched-pattern',
        'vp lint --fix --deny-warnings --no-error-on-unmatched-pattern',
      ],
    })
  })
})
