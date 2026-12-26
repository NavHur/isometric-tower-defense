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

/** Whether the run has the gold for one more tower of this kind. */
export function canAffordTower(
  { currency }: Pick<SimulationState, 'currency'>,
  kind: TowerKind,
): boolean {
  return currency >= TOWER_STATS[kind].cost
}

/**
 * The placement verdict: why a tower cannot go on this hex now, or null when
 * it can. Short gold blocks every hex, so it is reported before the hex's own
 * reason.
 */
export function getPlacementFailure(
  state: SimulationState,
  kind: TowerKind,
  position: HexPosition,
): PlacementFailure | null {
  if (hasRunEnded(state.phase)) return 'game-ended'
  if (!canAffordTower(state, kind)) return 'insufficient-funds'
  if (terrainAt(position).kind !== 'open') return 'not-buildable'
  if (state.towers.some((tower) => positionsMatch(tower.position, position))) {
    return 'occupied'
  }
  return null
}
