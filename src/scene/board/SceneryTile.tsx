import type { SceneryKind } from '../../game/terrain'
import type { HexPosition } from '../../game/types/towerDefense'
import { hexToWorld } from '../../game/utils/hexCoordinates'
import { KenneyModel } from '../assets/KenneyModel'
import { MODEL_PATHS } from '../assets/modelPaths'

const SCENERY_MODELS = {
  forest: MODEL_PATHS.grassForest,
  hill: MODEL_PATHS.grassHill,
  rocks: MODEL_PATHS.stoneRocks,
  mountain: MODEL_PATHS.stoneMountain,
  village: MODEL_PATHS.village,
  farm: MODEL_PATHS.farm,
  archery: MODEL_PATHS.archery,
  cabin: MODEL_PATHS.cabin,
  mill: MODEL_PATHS.mill,
  mine: MODEL_PATHS.mine,
  market: MODEL_PATHS.market,
  sheepfold: MODEL_PATHS.sheep,
  wizardTower: MODEL_PATHS.wizardTower,
} satisfies Record<SceneryKind, string>

type SceneryTileProps = {
  scenery: SceneryKind
  position: HexPosition
}

export function SceneryTile({ scenery, position }: SceneryTileProps) {
  const [x, , z] = hexToWorld(position)
  return (
    <group position={[x, 0, z]} scale={1.025}>
      <KenneyModel path={SCENERY_MODELS[scenery]} />
    </group>
  )
}
