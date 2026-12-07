import { routeSidesAt } from './route'
import type { RouteSides } from './route'
import type { HexPosition } from './types/towerDefense'
import {
  HEX_DIRECTIONS,
  hexDistance,
  hexKey,
  hexNeighbour,
} from './utils/hexCoordinates'

/** What stands on a scenery hex; the scene picks a model for each. */
export type SceneryKind =
  | 'forest'
  | 'hill'
  | 'rocks'
  | 'mountain'
  | 'village'
  | 'farm'
  | 'archery'
  | 'cabin'
  | 'mill'
  | 'mine'
  | 'market'
  | 'sheepfold'
  | 'wizardTower'

/**
 * What a hex is. Land is the route, scenery, or open ground; every other hex
 * is water, whether it borders the island or lies far out at sea.
 */
export type Terrain =
  | { kind: 'route'; sides: RouteSides }
  | { kind: 'scenery'; scenery: SceneryKind }
  | { kind: 'open' }
  | { kind: 'water' }

const ISLAND_LOBES = [
  { center: { q: -5, r: 2 }, radius: 4 },
  { center: { q: -1, r: 3 }, radius: 3 },
  { center: { q: 1, r: 1 }, radius: 3 },
  { center: { q: 5, r: -2 }, radius: 4 },
  { center: { q: 7, r: -6 }, radius: 2 },
] as const

/** Every land hex of the island. */
export const MAP_POSITIONS: readonly HexPosition[] = Array.from(
  { length: 21 * 21 },
  (_, index) => ({ q: (index % 21) - 10, r: Math.floor(index / 21) - 10 }),
).filter((position) =>
  ISLAND_LOBES.some(
    ({ center, radius }) => hexDistance(position, center) <= radius,
  ),
)

const SCENERY: readonly { position: HexPosition; scenery: SceneryKind }[] = [
  { position: { q: -8, r: 4 }, scenery: 'forest' },
  { position: { q: -7, r: 0 }, scenery: 'village' },
  { position: { q: -7, r: 5 }, scenery: 'hill' },
  { position: { q: -6, r: 1 }, scenery: 'forest' },
  { position: { q: -5, r: -1 }, scenery: 'rocks' },
  { position: { q: -4, r: 3 }, scenery: 'farm' },
  { position: { q: -4, r: 6 }, scenery: 'archery' },
  { position: { q: -3, r: 1 }, scenery: 'forest' },
  { position: { q: -3, r: 4 }, scenery: 'mountain' },
  { position: { q: -2, r: 0 }, scenery: 'hill' },
  { position: { q: 0, r: 4 }, scenery: 'cabin' },
  { position: { q: 0, r: -1 }, scenery: 'forest' },
  { position: { q: 1, r: 3 }, scenery: 'mill' },
  { position: { q: 3, r: 1 }, scenery: 'rocks' },
  { position: { q: 3, r: -2 }, scenery: 'mine' },
  { position: { q: 4, r: 0 }, scenery: 'forest' },
  { position: { q: 4, r: -4 }, scenery: 'market' },
  { position: { q: 5, r: 2 }, scenery: 'hill' },
  { position: { q: 6, r: -1 }, scenery: 'sheepfold' },
  { position: { q: 6, r: -6 }, scenery: 'forest' },
  { position: { q: 7, r: -3 }, scenery: 'wizardTower' },
  { position: { q: 7, r: -7 }, scenery: 'rocks' },
  { position: { q: 8, r: -5 }, scenery: 'hill' },
  { position: { q: 9, r: -7 }, scenery: 'forest' },
]

const LAND_KEYS = new Set(MAP_POSITIONS.map((position) => hexKey(position)))
const SCENERY_BY_KEY = new Map(
  SCENERY.map(({ position, scenery }) => [hexKey(position), scenery]),
)

const waterByKey = new Map<string, HexPosition>()
for (const position of MAP_POSITIONS) {
  for (const direction of HEX_DIRECTIONS) {
    const neighbor = hexNeighbour(position, direction)
    if (!LAND_KEYS.has(hexKey(neighbor)))
      waterByKey.set(hexKey(neighbor), neighbor)
  }
}
/** The ring of water hexes bordering the island, which the board shows. */
export const WATER_POSITIONS: readonly HexPosition[] = [...waterByKey.values()]

/** What stands at `position`, for any hex on or off the island. */
export function terrainAt(position: HexPosition): Terrain {
  const key = hexKey(position)
  if (!LAND_KEYS.has(key)) return { kind: 'water' }
  const sides = routeSidesAt(position)
  if (sides) return { kind: 'route', sides }
  const scenery = SCENERY_BY_KEY.get(key)
  if (scenery) return { kind: 'scenery', scenery }
  return { kind: 'open' }
}
