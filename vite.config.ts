import { defineConfig, lazyPlugins } from 'vite-plus'
import { lint } from './tools/oxlint/config.ts'
import { runsUnderVitest } from './tools/vite/vitestMarker.ts'

// The pre-commit hook sets VP_FAST_LINT=1 to lint staged files without type
// information in about a second; pre-push and CI run the type-aware lint.
const fastLint = process.env.VP_FAST_LINT === '1'

// Vite+ loads this file for every vp command, so the plugins load only when a
// dev server, build, or test run asks for them.
async function loadPlugins() {
  const { default: react } = await import('@vitejs/plugin-react')
  // The unit tests run in jsdom; the Worker runtime would claim Vitest's server.
  if (runsUnderVitest(process.env)) return [react()]
  const { cloudflare } = await import('@cloudflare/vite-plugin')
  return [react(), cloudflare()]
}

// https://viteplus.dev/config/
export default defineConfig({
  lint: fastLint
    ? { ...lint, options: { typeAware: false, typeCheck: false } }
    : lint,
  staged: {
    '*.{ts,tsx,mts,cts,js,jsx,mjs,cjs}': [
      'vp fmt --no-error-on-unmatched-pattern',
      'vp lint --fix --deny-warnings --no-error-on-unmatched-pattern',
    ],
    '*.{json,jsonc,css,yaml,yml,md,html}':
      'vp fmt --no-error-on-unmatched-pattern',
  },
  test: {
    environment: 'jsdom',
    setupFiles: './src/test/setup.ts',
    css: true,
    // Playwright runs the specs.
    exclude: ['tests/**/*.spec.ts', 'node_modules/**', 'dist/**'],
  },
  fmt: {
    semi: false,
    singleQuote: true,
    trailingComma: 'all',
    printWidth: 80,
    sortPackageJson: false,
    ignorePatterns: [
      'dist',
      'node_modules',
      'playwright-report',
      'test-results',
      'bun.lock',
    ],
  },
  plugins: lazyPlugins(loadPlugins),
})
