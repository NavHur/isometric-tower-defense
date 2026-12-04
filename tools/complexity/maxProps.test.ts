// @vitest-environment node
import { Effect, FileSystem, Path, Schema, Stream } from 'effect'
import { ChildProcess } from 'effect/process'
import { ChildProcessSpawner } from 'effect/process/ChildProcessSpawner'
import { beforeAll, describe, expect, it } from 'vite-plus/test'
import { boundaryForms, neverReported } from './maxPropsFixtures.ts'
import { nodePlatform } from './nodePlatform.ts'

const LIMIT = 8
const ABOVE_LIMIT = LIMIT + 1
const REPORT =
  /^Component `.+` has (?<count>\d+) application-defined props, above the limit of \d+\.$/u

const boundaryFiles = Object.keys(boundaryForms)
const expectations: [string, number][] = [
  ...boundaryFiles.map((file): [string, number] => [`bad/${file}`, 1]),
  ...boundaryFiles.map((file): [string, number] => [`ok/${file}`, 0]),
  ...Object.keys(neverReported).map((file): [string, number] => [
    `ok/${file}`,
    0,
  ]),
]

const diagnosticSchema = Schema.Struct({
  filename: Schema.String,
  message: Schema.String,
  code: Schema.Literal('pbp(max-props)'),
  severity: Schema.Literal('error'),
})
const fixtureOutput = Schema.Struct({
  diagnostics: Schema.Array(diagnosticSchema),
  number_of_files: Schema.Literal(expectations.length),
  number_of_rules: Schema.Literal(1),
})
const decodeOutput = Schema.decodeUnknownSync(
  Schema.fromJsonString(fixtureOutput),
)

function fixtureFiles() {
  return [
    ...Object.entries(boundaryForms).flatMap(([file, render]) => [
      [`ok/${file}`, render(LIMIT)],
      [`bad/${file}`, render(ABOVE_LIMIT)],
    ]),
    ...Object.entries(neverReported).map(([file, source]) => [
      `ok/${file}`,
      source,
    ]),
  ]
}

function configFor(plugin: string) {
  return JSON.stringify({
    categories: { correctness: 'off' },
    jsPlugins: [{ name: 'pbp', specifier: plugin }],
    rules: { 'pbp/max-props': ['error', { max: LIMIT }] },
  })
}

const writeConfig = (root: string) =>
  Effect.gen(function* writeMaxPropsConfig() {
    const fs = yield* FileSystem.FileSystem
    const path = yield* Path.Path
    const config = path.join(root, '.oxlintrc.json')
    const plugin = path.resolve('tools/oxlint-plugin/pbp.ts')
    yield* fs.writeFileString(config, configFor(plugin))
    return config
  })

const prepareFixtures = Effect.gen(function* prepareMaxPropsFixtures() {
  const fs = yield* FileSystem.FileSystem
  const path = yield* Path.Path
  const root = yield* fs.makeTempDirectoryScoped({ prefix: 'max-props-' })
  for (const dir of ['ok', 'bad']) yield* fs.makeDirectory(path.join(root, dir))
  for (const [file, source] of fixtureFiles())
    yield* fs.writeFileString(path.join(root, file), source)
  const config = yield* writeConfig(root)
  const oxlint = path.resolve('node_modules/oxlint/bin/oxlint')
  return ChildProcess.make(process.execPath, [
    oxlint,
    '-c',
    config,
    '-f',
    'json',
    root,
  ])
})

const lintFixtures = Effect.gen(function* runMaxPropsFixtures() {
  const spawner = yield* ChildProcessSpawner
  const child = yield* spawner.spawn(yield* prepareFixtures)
  const [stdout, stderr, exitCode] = yield* Effect.all(
    [
      child.stdout.pipe(Stream.decodeText, Stream.mkString),
      child.stderr.pipe(Stream.decodeText, Stream.mkString),
      child.exitCode,
    ],
    { concurrency: 'unbounded' },
  )
  if (exitCode !== 1)
    throw new Error(
      `Unexpected lint exit code ${exitCode}: ${stdout} ${stderr}`,
    )
  return { diagnostics: decodeOutput(stdout).diagnostics, stderr }
})

// The prop count a report names, or NaN for any other diagnostic.
function reportedCount(message: string) {
  return Number(REPORT.exec(message)?.groups?.count)
}

async function reportsByFixture() {
  const { diagnostics, stderr } = await Effect.runPromise(
    lintFixtures.pipe(Effect.scoped, Effect.provide(nodePlatform)),
  )
  const byFile = new Map<string, number[]>(
    expectations.map(([file]) => [file, []]),
  )
  for (const { filename, message } of diagnostics) {
    const key = filename.split(/[\\/]/u).slice(-2).join('/')
    byFile.set(key, [...(byFile.get(key) ?? []), reportedCount(message)])
  }
  return { byFile, stderr }
}

describe('max-props plugin rule', () => {
  let byFixture = new Map<string, number[]>()
  let lintStderr = ''

  beforeAll(async () => {
    const { byFile, stderr } = await reportsByFixture()
    byFixture = byFile
    lintStderr = stderr
  })

  it('lints the fixtures without oxlint errors', () => {
    expect(lintStderr).toBe('')
  })

  it.each(expectations)('%s reports %i time(s)', (file, count) => {
    expect(byFixture.get(file)).toStrictEqual(
      Array.from({ length: count }, () => ABOVE_LIMIT),
    )
  })

  it('reports nothing outside the expected fixtures', () => {
    expect(byFixture.size).toBe(expectations.length)
  })
})
