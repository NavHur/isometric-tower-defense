import { routePointAt } from '../../../src/game/route'
import type { EnemyKind } from '../../../src/game/types/towerDefense'
import { hexToWorld } from '../../../src/game/utils/hexCoordinates'
import { KenneyModel } from '../../../src/scene/assets/KenneyModel'
import { MODEL_PATHS } from '../../../src/scene/assets/modelPaths'
import { RuneGate } from '../../../src/scene/board/RuneGate'
import { Enemy } from '../../../src/scene/enemies/Enemy'
import { ArcaneTower } from '../../../src/scene/towers/ArcaneTower'
import { Studio } from './Studio'

const TOWER = {
  id: 'tower',
  kind: 'pulseTower',
  position: { q: 0, r: 0 },
  cooldownRemaining: 0,
  targetEnemyId: null,
} as const

/** A creature as it leaves the gate, moved to the middle of the picture. */
function Creature({ kind }: { kind: EnemyKind }) {
  const [x, , z] = hexToWorld(routePointAt(0))
  return (
    <group position={[-x, 0, -z]}>
      <Enemy enemy={{ id: kind, kind, health: 1, pathProgress: 0 }} />
    </group>
  )
}

/** The gate, raised as the board raises it, because its middle is its ring. */
function Gate() {
  return (
    <group position={[0, 0.52, 0]}>
      <RuneGate />
    </group>
  )
}

/** Every piece the interface has a picture of. */
export function PieceStudios() {
  return (
    <>
      <Studio piece="tower">
        <ArcaneTower tower={TOWER} />
      </Studio>
      <Studio piece="normal">
        <Creature kind="normal" />
      </Studio>
      <Studio piece="fast">
        <Creature kind="fast" />
      </Studio>
      <Studio piece="gate">
        <Gate />
      </Studio>
      <Studio piece="castle">
        <KenneyModel path={MODEL_PATHS.castle} />
      </Studio>
    </>
  )
}
