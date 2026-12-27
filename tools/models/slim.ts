import { runMain } from '@effect/platform-node-shared/NodeRuntime'
import { Effect, FileSystem } from 'effect'
import { MODEL_PATHS } from '../../src/scene/assets/modelPaths.ts'
import { nodePlatform } from '../complexity/nodePlatform.ts'
import { slimModel } from './slimModel.ts'

/** Leaves out of each model the game loads whatever the game never reads. */
const slim = Effect.gen(function* slimLoadedModels() {
  const fs = yield* FileSystem.FileSystem
  for (const path of Object.values(MODEL_PATHS)) {
    const model = yield* fs.readFile(`public${path}`)
    yield* fs.writeFile(`public${path}`, yield* slimModel(model))
  }
})

runMain(slim.pipe(Effect.provide(nodePlatform)))
