// @vitest-environment node
// oxlint-disable-next-line import/no-nodejs-modules -- CI policy tests read the workflow from disk.
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vite-plus/test'

const workflow = readFileSync(
  new URL('../../.github/workflows/ci.yml', import.meta.url),
  'utf8',
)
const steps = workflow.split('      - name: ')

function step(name: string) {
  const section = steps.find((candidate) => candidate.startsWith(`${name}\n`))
  if (section === undefined) throw new Error(`Missing CI step: ${name}`)
  return section
}

describe('CI browser provisioning isolation', () => {
  it('installs dependencies without provisioning Chromium', () => {
    expect(step('Set up Vite+ and install dependencies')).not.toContain(
      'install-playwright:',
    )
  })

  it.each(['Format, lint, typecheck and unit tests', 'React Doctor', 'Build'])(
    '%s runs independently of Chromium provisioning',
    (name) => {
      expect(step(name)).toMatch(
        /if: \$\{\{ !cancelled\(\) && (?:github.event_name != 'pull_request' && )?steps.install.outcome == 'success' \}\}/u,
      )
    },
  )

  it('fails CI on provisioning failure and gates only browser tests on it', () => {
    expect(step('Install Playwright browser')).not.toContain(
      'continue-on-error',
    )
    expect(step('Browser tests')).toContain(
      "steps.playwright-cache.outcome == 'success' && (steps.playwright-install.outcome == 'success' || steps.playwright-install.outcome == 'skipped')",
    )
  })
})
