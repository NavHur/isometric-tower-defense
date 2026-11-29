import { DECORATION_CELLS } from '../config/map'
import { TOWER_STATS } from '../config/balance'
import { isOnRoute } from '../route'
import { hexKey } from '../utils/hexCoordinates'
import type {
  HexPosition,
  PlacementFailure,
  SimulationState,
  TowerKind,
} from '../types/towerDefense'

const DECORATION_KEYS = new Set(DECORATION_CELLS.map((cell) => hexKey(cell)))

export function positionsMatch(left: HexPosition, right: HexPosition) {
  return left.q === right.q && left.r === right.r
}

export function getPlacementFailure(
  state: SimulationState,
  kind: TowerKind,
  position: HexPosition,
): PlacementFailure | null {
  if (state.phase === 'victory' || state.phase === 'defeat') return 'game-ended'
  if (isOnRoute(position) || DECORATION_KEYS.has(hexKey(position))) {
    return 'not-buildable'
  }
  if (state.towers.some((tower) => positionsMatch(tower.position, position))) {
    return 'occupied'
  }
  if (state.currency < TOWER_STATS[kind].cost) return 'insufficient-funds'
  return null
}
