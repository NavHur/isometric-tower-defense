import { TOWER_STATS } from '../config/balance'
import { hasRunEnded } from '../runPhase'
import { terrainAt } from '../terrain'
import { positionsMatch } from '../utils/hexCoordinates'
import type {
  HexPosition,
  PlacementFailure,
  SimulationState,
  TowerKind,
} from '../types/towerDefense'

export function getPlacementFailure(
  state: SimulationState,
  kind: TowerKind,
  position: HexPosition,
): PlacementFailure | null {
  if (hasRunEnded(state.phase)) return 'game-ended'
  if (terrainAt(position).kind !== 'open') return 'not-buildable'
  if (state.towers.some((tower) => positionsMatch(tower.position, position))) {
    return 'occupied'
  }
  if (state.currency < TOWER_STATS[kind].cost) return 'insufficient-funds'
  return null
}
