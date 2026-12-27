// @vitest-environment node
import { Effect, FileSystem, Schema } from 'effect'
import { describe, expect, it } from 'vite-plus/test'
import { MODEL_PATHS } from '../../src/scene/assets/modelPaths.ts'
import { nodePlatform } from '../complexity/nodePlatform.ts'
import { slimModel } from './slimModel.ts'

/** A model of the kit that the game doesn't load, as Kenney made it. */
const UNTOUCHED_MODEL = '/models/kenney/hexagon-kit/building-dock.glb'

function textIn(model: Uint8Array): string {
  return Buffer.from(model).toString('latin1')
}

const Place = Schema.Int
const View = Schema.Struct({
  byteOffset: Schema.optionalKey(Schema.Int),
  byteLength: Schema.Int,
})
const Primitive = Schema.Struct({
  attributes: Schema.Record(Schema.String, Place),
  indices: Place,
})
const Accessor = Schema.Struct({ bufferView: Place })
const Mesh = Schema.Struct({ primitives: Schema.Array(Primitive) })
const Model = Schema.Struct({
  accessors: Schema.Array(Accessor),
  bufferViews: Schema.Array(View),
  meshes: Schema.Array(Mesh),
})
const Glb = Schema.fromJsonString(Model)

function glbParts(file: Uint8Array) {
  const glb = Buffer.from(file)
  const jsonEnd = 20 + glb.readUInt32LE(12)
  const json = glb.toString('utf8', 20, jsonEnd)
  const model = Schema.decodeSync(Glb)(json)
  return { model, numbers: glb.subarray(jsonEnd + 8) }
}

/** The bytes of every list the game reads, found through its references. */
function listsRead(file: Uint8Array) {
  const { model, numbers } = glbParts(file)
  function bytesAt(place: number) {
    const view = model.bufferViews[model.accessors[place].bufferView]
    const { byteOffset = 0, byteLength } = view
    return numbers.toString('hex', byteOffset, byteOffset + byteLength)
  }
  const primitives = model.meshes.flatMap((mesh) => mesh.primitives)
  return primitives.map(({ attributes, indices }) => ({
    indices: bytesAt(indices),
    attributes: Object.entries(attributes)
      .filter(([name]) => name !== 'TANGENT')
      .map(([name, place]) => [name, bytesAt(place)]),
  }))
}

function chunk(bytes: Buffer) {
  const header = Buffer.alloc(8)
  header.writeUInt32LE(bytes.length)
  return Buffer.concat([header, bytes])
}

/** A triangle whose three short indices end off a float boundary. */
function oddModel(): Buffer {
  const lengths = [6, 36, 48]
  const offsets = [0, 8, 44]
  const json = JSON.stringify({
    accessors: lengths.map((_, bufferView) => ({ bufferView })),
    bufferViews: lengths.map((byteLength, index) => ({
      byteLength,
      byteOffset: offsets[index],
    })),
    meshes: [
      { primitives: [{ indices: 0, attributes: { POSITION: 1, TANGENT: 2 } }] },
    ],
  })
  const padded = json.padEnd(Math.ceil(json.length / 4) * 4)
  const header = Buffer.alloc(12)
  const numbers = Buffer.alloc(92, 1)
  return Buffer.concat([header, chunk(Buffer.from(padded)), chunk(numbers)])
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

  it('keeps every byte the game reads, and settles in one pass', async () => {
    const { kept, slim } = await slimFromDisk(UNTOUCHED_MODEL)
    const again = await Effect.runPromise(slimModel(slim))

    expect(listsRead(slim)).toStrictEqual(listsRead(kept))
    expect(Buffer.from(again)).toStrictEqual(Buffer.from(slim))
  })

  it('starts each list it keeps on a float boundary', async () => {
    const slim = await Effect.runPromise(slimModel(oddModel()))
    const { model, numbers } = glbParts(slim)

    expect(model.bufferViews.map((view) => view.byteOffset)).toStrictEqual([
      0, 8,
    ])
    expect(numbers.length % 4).toBe(0)
  })
})
