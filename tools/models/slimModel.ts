import { Effect, Schema } from 'effect'

/** Where a GLB file's bytes are: a header, the model as JSON, its numbers. */
const TOTAL_LENGTH_AT = 8
const JSON_LENGTH_AT = 12
const JSON_START = 20
const NUMBERS_HEADER_LENGTH = 8

function splitAt(glb: Buffer) {
  const jsonEnd = JSON_START + glb.readUInt32LE(JSON_LENGTH_AT)
  return { jsonEnd, numbersStart: jsonEnd + NUMBERS_HEADER_LENGTH }
}

/** An object with these keys. Any others stay as they are. */
function openStruct<const Fields extends Schema.Struct.Fields>(fields: Fields) {
  const others = Schema.Record(Schema.String, Schema.Unknown)
  return Schema.StructWithRest(Schema.Struct(fields), [others])
}

/** The place of a list of numbers among all the lists of a model. */
const Place = Schema.Int
const Primitive = openStruct({
  attributes: Schema.Record(Schema.String, Place),
  indices: Place,
})
const Mesh = openStruct({ primitives: Schema.Array(Primitive) })
const NumberBytes = openStruct({
  byteOffset: Schema.optionalKey(Schema.Int),
  byteLength: Schema.Int,
})
/** The kit's files give each accessor the buffer view in the same place. */
const Model = openStruct({
  accessors: Schema.Array(openStruct({ bufferView: Place })),
  bufferViews: Schema.Array(NumberBytes),
  meshes: Schema.Array(Mesh),
})
const ModelText = Schema.fromJsonString(Model)
type KitModel = typeof Model.Type
type KitPrimitive = typeof Primitive.Type

/**
 * The corners without their tangents. Only a normal map reads those, and the
 * kit has none.
 */
function readAttributes({ attributes }: KitPrimitive) {
  return Object.entries(attributes).filter(([name]) => name !== 'TANGENT')
}

/** The places of the lists the game reads, in the order the file has them. */
function placesRead({ accessors, meshes }: KitModel): number[] {
  const primitives = meshes.flatMap((mesh) => mesh.primitives)
  const read = new Set(primitives.map(({ indices }) => indices))
  for (const [, place] of primitives.flatMap((one) => readAttributes(one))) {
    read.add(place)
  }
  return [...accessors.keys()].filter((place) => read.has(place))
}

function movePrimitive(primitive: KitPrimitive, kept: readonly number[]) {
  const attributes = readAttributes(primitive).map(
    ([name, place]) => [name, kept.indexOf(place)] as const,
  )
  return {
    ...primitive,
    attributes: Object.fromEntries(attributes),
    indices: kept.indexOf(primitive.indices),
  }
}

/** The kept lists, one after another from the start of the numbers. */
function packViews({ bufferViews }: KitModel, kept: readonly number[]) {
  let byteOffset = 0
  return kept.map((place) => {
    const view = { ...bufferViews[place], byteOffset }
    byteOffset += view.byteLength
    return view
  })
}

/** The game plays no animation, so the windmill's leaves too. */
function keepLists(model: KitModel, kept: readonly number[]) {
  const bufferViews = packViews(model, kept)
  const last = bufferViews.at(-1)
  return {
    ...model,
    animations: undefined,
    accessors: kept.map((place, bufferView) => ({
      ...model.accessors[place],
      bufferView,
    })),
    bufferViews,
    buffers: [{ byteLength: last ? last.byteOffset + last.byteLength : 0 }],
    meshes: model.meshes.map((mesh) => ({
      ...mesh,
      primitives: mesh.primitives.map((one) => movePrimitive(one, kept)),
    })),
  }
}

function keepNumbers(
  { bufferViews }: KitModel,
  kept: readonly number[],
  numbers: Buffer,
) {
  const lists = kept.map((place) => {
    const { byteOffset = 0, byteLength } = bufferViews[place]
    return numbers.subarray(byteOffset, byteOffset + byteLength)
  })
  return Buffer.concat(lists)
}

/** The file again, with another model and other numbers in it. */
function refill(glb: Buffer, model: string, numbers: Buffer) {
  const json = Buffer.from(model.padEnd(Math.ceil(model.length / 4) * 4))
  const { jsonEnd, numbersStart } = splitAt(glb)
  const filled = Buffer.concat([
    glb.subarray(0, JSON_START),
    json,
    glb.subarray(jsonEnd, numbersStart),
    numbers,
  ])
  filled.writeUInt32LE(filled.length, TOTAL_LENGTH_AT)
  filled.writeUInt32LE(json.length, JSON_LENGTH_AT)
  filled.writeUInt32LE(numbers.length, JSON_START + json.length)
  return filled
}

/** One of the kit's GLB files with only what the game reads. */
export const slimModel = Effect.fn('slimModel')(function* slimGlb(
  file: Uint8Array,
) {
  const glb = Buffer.from(file)
  const { jsonEnd, numbersStart } = splitAt(glb)
  const model = yield* Schema.decodeEffect(ModelText)(
    glb.toString('utf8', JSON_START, jsonEnd),
  )
  const kept = placesRead(model)
  if (kept.length === model.accessors.length) return file
  return refill(
    glb,
    JSON.stringify(keepLists(model, kept)),
    keepNumbers(model, kept, glb.subarray(numbersStart)),
  )
})
