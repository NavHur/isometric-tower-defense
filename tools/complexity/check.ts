import { runMain } from '@effect/platform-node-shared/NodeRuntime'
import { Effect, FileSystem, Path } from 'effect'
import { ChildProcess } from 'effect/process'
import { ChildProcessSpawner } from 'effect/process/ChildProcessSpawner'
import { effectiveRules } from '../oxlint/config.ts'
import { nodePlatform } from './nodePlatform.ts'
import { requireComplexityRules } from './rules.ts'
import { trackedSources } from './trackedSources.ts'

const check = Effect.gen(function* checkComplexity() {
  const fs = yield* FileSystem.FileSystem
  const path = yield* Path.Path
  const spawner = yield* ChildProcessSpawner
  const files = yield* trackedSources
  const directory = yield* fs.makeTempDirectoryScoped({
    prefix: 'tower-defense-complexity-',
  })
  const config = path.join(directory, '.oxlintrc.json')
  // The config sits in a temporary directory, so the plugin resolves from here.
  const plugin = yield* path.fromFileUrl(
    new URL(import.meta.resolve('@navhur/oxlint-rules/cognitive-complexity')),
  )
  yield* fs.writeFileString(
    config,
    JSON.stringify({
      categories: { correctness: 'off' },
      jsPlugins: [{ name: 'pbp', specifier: plugin }],
      rules: yield* requireComplexityRules(effectiveRules),
    }),
  )
  const oxlint = ChildProcess.make(
    process.execPath,
    [
      path.resolve('node_modules/oxlint/bin/oxlint'),
      '--config',
      config,
      '--no-ignore',
      ...files,
    ],
    { stdin: 'inherit', stdout: 'inherit', stderr: 'inherit' },
  )
  process.exitCode = yield* spawner.exitCode(oxlint)
})

runMain(check.pipe(Effect.scoped, Effect.provide(nodePlatform)))
