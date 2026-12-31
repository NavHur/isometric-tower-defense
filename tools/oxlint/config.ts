import webPreset, {
  browserPreset,
  reactPreset,
  testPreset,
  typeAwareRules,
} from '@navhur/oxlint-rules/web-preset'
import type { OxlintConfig } from 'vite-plus/lint'

/**
 * The shared strict web preset, plus Oxlint's style and pedantic categories.
 * The rules turned off below either fight another enabled rule or the stack
 * (react-three-fiber's props, three.js's mutable types), or flag hundreds of
 * lines of house style with no defect behind them.
 */
const offRules = {
  // react-three-fiber elements take three.js props React does not know.
  'react/no-unknown-property': 'off',
  // three.js objects are mutable by design; readonly params fight every call.
  'typescript/prefer-readonly-parameter-types': 'off',
  // three.js and React use null as their empty value.
  'unicorn/no-null': 'off',
  // Named exports throughout; these pull the other way.
  'import/no-named-export': 'off',
  'import/prefer-default-export': 'off',
  'import/group-exports': 'off',
  'import/exports-last': 'off',
  // Game tuning lives in src/game/config; inline geometry numbers stay inline.
  'no-magic-numbers': 'off',
  // House style the codebase does not follow, with no defect behind it.
  'capitalized-comments': 'off',
  curly: 'off',
  'id-length': 'off',
  'no-ternary': 'off',
  'one-var': 'off',
  'sort-imports': 'off',
  'sort-keys': 'off',
  'unicorn/filename-case': 'off',
  // Tests import their globals from vitest (prefer-importing-vitest-globals).
  'vitest/no-importing-vitest-globals': 'off',
  // Store tests reset state in beforeEach; setup.ts runs afterEach(cleanup).
  'vitest/no-hooks': 'off',
  // Suites keep a plain title naming the function or component under test.
  'vitest/prefer-describe-function-title': 'off',
  // Every test would need an assertion count its straight-line expects already imply.
  'vitest/prefer-expect-assertions': 'off',
  // Only src/main.tsx trips it: the app entry renders at module scope.
  'vitest/require-hook': 'off',
  // prefer-strict-boolean-matchers asks for toBe(true) instead.
  'vitest/prefer-to-be-falsy': 'off',
  'vitest/prefer-to-be-truthy': 'off',
  // prefer-called-times covers the same calls.
  'vitest/prefer-called-once': 'off',
  // Wrapping callback APIs needs `new Promise`.
  'promise/avoid-new': 'off',
} as const satisfies OxlintConfig['rules']

/** The Oxlint config `vp lint` and `vp check` run, type-aware through tsrs-lint. */
export const lint: OxlintConfig = {
  extends: [
    webPreset,
    reactPreset,
    testPreset,
    // `src` is all that ships: the Worker serves static assets and has no script.
    browserPreset({ files: ['src/**'], excludeFiles: ['src/test/**'] }),
  ],
  categories: { pedantic: 'error', style: 'error' },
  ignorePatterns: ['dist', 'playwright-report', 'test-results'],
  rules: {
    ...typeAwareRules,
    ...offRules,
    // Stricter than the preset, whose cap skips blank lines and comments.
    'max-lines': 'error',
    // `style` would ask for interfaces, against the preset's types/prefer-type-alias.
    'typescript/consistent-type-definitions': ['error', 'type'],
  },
  overrides: [
    {
      // The setup file registers a global afterEach(cleanup); it has no suite.
      files: ['src/test/setup.ts'],
      rules: { 'vitest/require-top-level-describe': 'off' },
    },
    {
      files: ['*.config.ts', 'tools/**', 'tests/**'],
      env: { browser: false, node: true },
    },
    {
      // The page that `bun run pictures` opens.
      files: ['tools/pieces/studio/**'],
      env: { browser: true, node: false },
    },
    {
      // Playwright specs, which the vitest plugin mistakes for its own.
      files: ['tests/**/*.spec.ts'],
      rules: {
        'vitest/consistent-test-filename': 'off',
        'vitest/prefer-importing-vitest-globals': 'off',
      },
    },
  ],
  options: { typeAware: true, typeCheck: true },
}

/** `lint.rules` over the preset groups it extends, for tools that skip `extends`. */
export const effectiveRules: NonNullable<OxlintConfig['rules']> = {}
for (const config of [...(lint.extends ?? []), lint]) {
  Object.assign(effectiveRules, config.rules)
}
