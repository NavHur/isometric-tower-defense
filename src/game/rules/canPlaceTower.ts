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

/** The gold the run still needs for one more tower of this kind, or zero. */
export function goldShort(
  { currency }: Pick<SimulationState, 'currency'>,
  kind: TowerKind,
): number {
  return Math.max(0, TOWER_STATS[kind].cost - currency)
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
  if (goldShort(state, kind) > 0) return 'insufficient-funds'
  if (terrainAt(position).kind !== 'open') return 'not-buildable'
  if (state.towers.some((tower) => positionsMatch(tower.position, position))) {
    return 'occupied'
  }
  return null
}
