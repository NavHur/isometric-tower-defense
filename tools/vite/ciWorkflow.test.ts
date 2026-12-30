// @vitest-environment node
// oxlint-disable-next-line import/no-nodejs-modules -- CI policy tests execute the deployment shell step.
import { execFileSync } from 'node:child_process'
// oxlint-disable-next-line import/no-nodejs-modules -- CI policy tests read the workflow from disk.
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
// oxlint-disable-next-line import/no-nodejs-modules -- CI policy tests place a marker file in the temp directory.
import { tmpdir } from 'node:os'
// oxlint-disable-next-line import/no-nodejs-modules -- CI policy tests build the marker file path.
import { join } from 'node:path'
import { Schema } from 'effect'
import { parse } from 'yaml'
import { describe, expect, it, onTestFinished } from 'vite-plus/test'

const optionalString = Schema.optionalKey(Schema.String)
const scalar = Schema.Union([Schema.String, Schema.Number, Schema.Boolean])
const stepInputs = Schema.Record(Schema.String, scalar)

const WorkflowStep = Schema.Struct({
  name: optionalString,
  id: optionalString,
  if: optionalString,
  run: optionalString,
  with: Schema.optionalKey(stepInputs),
  'continue-on-error': Schema.optionalKey(Schema.Boolean),
})
const workflowSteps = Schema.Array(WorkflowStep)

const Environment = Schema.Struct({
  name: Schema.String,
  deployment: Schema.Boolean,
})

const Concurrency = Schema.Struct({
  group: Schema.String,
  queue: Schema.String,
  'cancel-in-progress': Schema.Boolean,
})

const Deploy = Schema.Struct({
  environment: Environment,
  if: Schema.String,
  concurrency: Concurrency,
  steps: workflowSteps,
})

const Verify = Schema.Struct({ steps: workflowSteps })
const CiJobs = Schema.Struct({ verify: Verify })
const CiWorkflow = Schema.Struct({ jobs: CiJobs })
const PushBranches = Schema.Struct({ branches: Schema.Array(Schema.String) })
const DeployTriggers = Schema.Struct({
  push: PushBranches,
  workflow_dispatch: Schema.Null,
})
const DeployJobs = Schema.Struct({ deploy: Deploy })
const DeployWorkflow = Schema.Struct({ on: DeployTriggers, jobs: DeployJobs })

const Keys = Schema.Record(Schema.String, Schema.Unknown)
// The schemas above strip unknown keys, so the job and trigger sets are read apart.
const WorkflowKeys = Schema.Struct({ on: Keys, jobs: Keys })

function workflowSource(name: string): string {
  const url = new URL(`../../.github/workflows/${name}`, import.meta.url)
  return readFileSync(url, 'utf8')
}

const { steps } = Schema.decodeUnknownSync(CiWorkflow)(
  parse(workflowSource('ci.yml')),
).jobs.verify
const deployWorkflow = Schema.decodeUnknownSync(DeployWorkflow)(
  parse(workflowSource('deploy.yml')),
)
const { deploy } = deployWorkflow.jobs

function step(name: string): typeof WorkflowStep.Type {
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

describe('CI tiers', () => {
  it.each([
    ['React Doctor', "github.event_name != 'pull_request'"],
    ['Build', "github.event_name == 'workflow_dispatch'"],
    ['Read Playwright version', "github.event_name == 'workflow_dispatch'"],
  ])('gates %s on %s', (name, event) => {
    expect(step(name).if).toBe(
      `\${{ !cancelled() && ${event} && steps.install.outcome == 'success' }}`,
    )
  })

  it.each([
    ['ci.yml', ['verify'], ['push', 'pull_request', 'workflow_dispatch']],
    ['deploy.yml', ['deploy'], ['push', 'workflow_dispatch']],
  ])('%s has only the expected jobs and triggers', (name, jobs, triggers) => {
    const workflow = Schema.decodeUnknownSync(WorkflowKeys)(
      parse(workflowSource(name)),
    )

    expect(Object.keys(workflow.jobs)).toStrictEqual(jobs)
    expect(Object.keys(workflow.on)).toStrictEqual(triggers)
  })
})

const releaseRef = 'refs/heads/release'

function deployScript(name: string): string {
  const script = deploy.steps.find((candidate) => candidate.name === name)?.run
  if (script === undefined) throw new Error(`Missing deploy step: ${name}`)
  return script
}

function runDeployStep(
  headSha: string,
  ref = releaseRef,
  {
    name = 'Deploy Cloudflare Worker',
    releaseSha = headSha,
    movedMarker = '',
  } = {},
): string {
  return execFileSync(
    'bash',
    [
      '-e',
      '-c',
      `
    git() {
      [[ "$1 $2 $3" == "ls-remote --exit-code origin" ]] || return 2
      local sha="$HEAD_SHA"
      [[ "$4" == refs/heads/release ]] && sha="$RELEASE_SHA"
      [[ -n "$sha" ]] || return 2
      if [[ -n "$MOVED_MARKER" ]]; then
        [[ -e "$MOVED_MARKER" ]] && sha=newer-sha
        : > "$MOVED_MARKER"
      fi
      printf '%s\\t%s\\n' "$sha" "$4"
    }
    vp() { echo "Published $GITHUB_SHA"; }
    ${deployScript(name)}
  `,
    ],
    {
      encoding: 'utf8',
      env: {
        ...process.env,
        GITHUB_SHA: 'verified-sha',
        GITHUB_REF: ref,
        HEAD_SHA: headSha,
        RELEASE_SHA: releaseSha,
        MOVED_MARKER: movedMarker,
      },
    },
  )
}

describe('production deployment gate', () => {
  it('deploys on pushes to release only', () => {
    expect(deployWorkflow.on.push.branches).toStrictEqual(['release'])
  })

  it('deploys by hand from release or main only', () => {
    expect(deploy.if).toBe(
      "github.ref == 'refs/heads/release' || github.ref == 'refs/heads/main'",
    )
  })

  it('retains the production environment without recording skipped publishes', () => {
    expect(deploy.environment).toMatchObject({
      name: 'production',
      deployment: false,
    })
  })

  it('serializes all production deployments in one shared group', () => {
    expect(deploy.concurrency).toHaveProperty('group', 'deploy-production')
  })

  it('queues retries without replacing pending deployments', () => {
    expect(deploy.concurrency).toHaveProperty('queue', 'max')
  })

  it('skips a stale retry once release has moved on', () => {
    expect(runDeployStep('new-release-sha')).not.toContain('Published')
  })

  it.each([releaseRef, 'refs/heads/main'])(
    'publishes the commit while it is the head of %s',
    (ref) => {
      expect(runDeployStep('verified-sha', ref)).toContain(
        'Published verified-sha',
      )
    },
  )

  it('fails rather than publishing when the branch cannot be read', () => {
    expect(() => runDeployStep('')).toThrow('Command failed')
  })

  it('never cancels a deployment in flight', () => {
    expect(deploy.concurrency).toHaveProperty('cancel-in-progress', false)
  })
})

describe('manual deploy refusals', () => {
  it('refuses a differently cased ref before building', () => {
    const guard = { name: 'Refuse other refs' }

    expect(() =>
      runDeployStep('verified-sha', 'refs/heads/MAIN', guard),
    ).toThrow('Command failed')
    expect(deploy.steps[0]?.name).toBe(guard.name)
  })

  it('refuses a main head that release does not point at', () => {
    expect(() =>
      runDeployStep('verified-sha', 'refs/heads/main', {
        releaseSha: 'older-release-sha',
      }),
    ).toThrow('Command failed')
  })
})

describe('release and main deploys', () => {
  it('publishes when release moves just after the head check', () => {
    const directory = mkdtempSync(join(tmpdir(), 'deploy-'))
    onTestFinished(() => rmSync(directory, { recursive: true }))
    const movedMarker = join(directory, 'read')

    expect(
      runDeployStep('verified-sha', releaseRef, { movedMarker }),
    ).toContain('Published verified-sha')
  })

  it.each([releaseRef, 'refs/heads/main'])('lets %s past the guard', (ref) => {
    expect(() =>
      runDeployStep('verified-sha', ref, { name: 'Refuse other refs' }),
    ).not.toThrow()
  })
})
