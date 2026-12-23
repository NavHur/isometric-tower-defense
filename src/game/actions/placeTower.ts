import { TOWER_STATS } from '../config/balance'
import { getPlacementFailure } from '../rules/canPlaceTower'
import type {
  HexPosition,
  PlacementResult,
  SimulationState,
  TowerKind,
} from '../types/towerDefense'

type Placement = { state: SimulationState; result: PlacementResult }

export function placeTower(
  state: SimulationState,
  kind: TowerKind,
  position: HexPosition,
): Placement {
  const failure = getPlacementFailure(state, kind, position)
  if (failure) return { state, result: { ok: false, reason: failure } }

  const towerId = `tower-${state.nextTowerId}`
  return {
    state: {
      ...state,
      currency: state.currency - TOWER_STATS[kind].cost,
      nextTowerId: state.nextTowerId + 1,
      towers: [
        ...state.towers,
        {
          id: towerId,
          kind,
          position: { ...position },
          cooldownRemaining: 0,
          targetEnemyId: null,
        },
      ],
    },
    result: { ok: true, towerId },
  }
}
