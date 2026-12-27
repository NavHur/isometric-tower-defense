import type { HexPosition } from '../../game/types/towerDefense'
import { hexToWorld } from '../../game/utils/hexCoordinates'
import { KenneyModel } from '../assets/KenneyModel'
import { MODEL_PATHS } from '../assets/modelPaths'
import { HexTarget } from './HexTarget'

type BuildTileProps = {
  position: HexPosition
}

export function BuildTile({ position }: BuildTileProps) {
  const [x, , z] = hexToWorld(position)

  return (
    <group position={[x, 0, z]}>
      <group scale={1.025}>
        <KenneyModel
          path={MODEL_PATHS.grass}
          castShadow={false}
          receiveShadow
        />
      </group>
      <HexTarget position={position} on="grass" />
    </group>
  )
}
