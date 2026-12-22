// @vitest-environment node
// oxlint-disable-next-line import/no-nodejs-modules -- CI policy tests execute the deployment shell step.
import { execFileSync } from 'node:child_process'
// oxlint-disable-next-line import/no-nodejs-modules -- CI policy tests read the workflow from disk.
import { readFileSync } from 'node:fs'
import { parse } from 'yaml'
import { describe, expect, it } from 'vite-plus/test'

interface WorkflowStep {
  readonly name?: string
  readonly id?: string
  readonly if?: string
  readonly run?: string
  readonly with?: Record<string, unknown>
  readonly 'continue-on-error'?: unknown
}

interface Workflow {
  readonly jobs: {
    readonly verify: { readonly steps: WorkflowStep[] }
    readonly deploy: {
      readonly needs: string
      readonly environment: {
        readonly name: string
        readonly deployment: boolean
      }
      readonly if: string
      readonly concurrency: { readonly 'cancel-in-progress': boolean }
      readonly steps: WorkflowStep[]
    }
  }
}

function isWorkflow(value: unknown): value is Workflow {
  return typeof value === 'object' && value !== null && 'jobs' in value
}

const parsed: unknown = parse(
  readFileSync(
    new URL('../../.github/workflows/ci.yml', import.meta.url),
    'utf8',
  ),
)
if (!isWorkflow(parsed)) throw new Error('ci.yml is not a workflow')
const workflow = parsed
const { steps } = workflow.jobs.verify

function step(name: string): WorkflowStep {
  const found = steps.find((candidate) => candidate.name === name)
  if (found === undefined) throw new Error(`Missing CI step: ${name}`)
  return found
}

const playwrightStepIds = steps
  .filter((candidate) => candidate.id?.startsWith('playwright') === true)
  .map((candidate) => candidate.id)

const playwrightReference = new RegExp(
  `steps\\.(?:${playwrightStepIds.join('|')})\\.`,
  'u',
)

describe('CI browser provisioning isolation', () => {
  it('installs dependencies without provisioning Chromium', () => {
    expect(
      step('Set up Vite+ and install dependencies').with,
    ).not.toHaveProperty('install-playwright')
  })

  it.each(['Format, lint, typecheck and unit tests', 'React Doctor', 'Build'])(
    '%s runs independently of Chromium provisioning',
    (name) => {
      expect(step(name).if).not.toMatch(playwrightReference)
    },
  )

  it('fails CI on provisioning failure and gates browser tests on it', () => {
    expect(step('Install Playwright browser')).not.toHaveProperty(
      'continue-on-error',
    )
    expect(step('Browser tests').if).toContain('steps.playwright-cache.outcome')
    expect(step('Browser tests').if).toContain(
      'steps.playwright-install.outcome',
    )
  })

  it('installs system dependencies even on a cache hit', () => {
    const install = step('Install Playwright browser')

    expect(install.if).not.toContain('cache-hit')
    expect(install.run).toContain('--with-deps')
  })

  it('keys the browser cache on the runner image', () => {
    expect(step('Restore Playwright browser').with?.key).toContain(
      'steps.playwright.outputs.image',
    )
  })
})

function runDeployStep(mainSha: string): string {
  const script = workflow.jobs.deploy.steps.find(
    (candidate) => candidate.name === 'Deploy Cloudflare Worker',
  )?.run
  if (script === undefined) throw new Error('Missing deployment script')
  return execFileSync(
    'bash',
    [
      '-e',
      '-c',
      `
    git() { [[ "$*" == "ls-remote --exit-code origin refs/heads/main" && -n "$MAIN_SHA" ]] || return 2; printf '%s\\trefs/heads/main\\n' "$MAIN_SHA"; }
    vp() { echo "Published $GITHUB_SHA"; }
    ${script}
  `,
    ],
    {
      encoding: 'utf8',
      env: { ...process.env, GITHUB_SHA: 'verified-sha', MAIN_SHA: mainSha },
    },
  )
}

describe('CI production deployment gate', () => {
  it('requires successful verification', () => {
    expect(workflow.jobs.deploy.needs).toBe('verify')
  })

  it('deploys only on main pushes', () => {
    expect(workflow.jobs.deploy.if).toBe(
      "github.ref == 'refs/heads/main' && github.event_name == 'push'",
    )
  })

  it('retains the production environment without recording skipped publishes', () => {
    expect(workflow.jobs.deploy.environment).toMatchObject({
      name: 'production',
      deployment: false,
    })
  })

  it('serializes all production deployments in one shared group', () => {
    expect(workflow.jobs.deploy.concurrency).toHaveProperty(
      'group',
      'deploy-production',
    )
  })

  it('queues retries without replacing pending deployments', () => {
    expect(workflow.jobs.deploy.concurrency).toHaveProperty('queue', 'max')
  })

  it('skips a stale retry even if newer main has not passed verification', () => {
    expect(runDeployStep('new-main-sha')).not.toContain('Published')
  })

  it('publishes the verified commit when it is still main', () => {
    expect(runDeployStep('verified-sha')).toContain('Published verified-sha')
  })

  it('fails rather than publishing when main cannot be read', () => {
    expect(() => runDeployStep('')).toThrow('Command failed')
  })

  it('never cancels a deployment in flight', () => {
    expect(workflow.jobs.deploy.concurrency).toHaveProperty(
      'cancel-in-progress',
      false,
    )
  })
})
