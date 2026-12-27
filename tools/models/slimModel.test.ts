// @vitest-environment node
import { Effect, FileSystem } from 'effect'
import { describe, expect, it } from 'vite-plus/test'
import { MODEL_PATHS } from '../../src/scene/assets/modelPaths.ts'
import { nodePlatform } from '../complexity/nodePlatform.ts'
import { slimModel } from './slimModel.ts'

/** A model of the kit that the game doesn't load, as Kenney made it. */
const UNTOUCHED_MODEL = '/models/kenney/hexagon-kit/building-dock.glb'

function textIn(model: Uint8Array): string {
  return Buffer.from(model).toString('latin1')
}

function slimFromDisk(path: string) {
  return FileSystem.FileSystem.pipe(
    Effect.flatMap((fs) => fs.readFile(`public${path}`)),
    Effect.flatMap((kept) =>
      slimModel(kept).pipe(Effect.map((slim) => ({ kept, slim }))),
    ),
    Effect.provide(nodePlatform),
    Effect.runPromise,
  )
}

describe('slimModel', () => {
  it.each(Object.values(MODEL_PATHS))(
    'finds nothing to leave out of %s, which the game loads',
    async (path) => {
      const { kept, slim } = await slimFromDisk(path)

      expect(slim).toBe(kept)
    },
  )

  it('leaves the tangents out of a model straight from the kit', async () => {
    const { kept, slim } = await slimFromDisk(UNTOUCHED_MODEL)

    expect(textIn(kept)).toContain('TANGENT')
    expect(textIn(slim)).not.toContain('TANGENT')
    expect(slim.length).toBeLessThan(kept.length)
  })
})
