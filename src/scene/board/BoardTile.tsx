import { terrainAt } from '../../game/terrain'
import type { HexPosition } from '../../game/types/towerDefense'
import { hexKey } from '../../game/utils/hexCoordinates'
import { BuildTile } from './BuildTile'
import { HoverTarget } from './HoverTarget'
import { PathTile } from './PathTile'
import { SceneryTile } from './SceneryTile'

type TileProps = {
  position: HexPosition
}

/** The land tile for one map hex: castle, path, scenery, or open grass. */
export function BoardTile({ position }: TileProps) {
  const terrain = terrainAt(position)
  if (terrain.kind === 'route') {
    return (
      <>
        <PathTile position={position} sides={terrain.sides} />
        <HoverTarget position={position} />
      </>
    )
  }
  if (terrain.kind === 'scenery') {
    return (
      <>
        <SceneryTile scenery={terrain.scenery} position={position} />
        <HoverTarget position={position} />
      </>
    )
  }
  if (terrain.kind === 'water') {
    throw new Error(`Board hex ${hexKey(position)} is not land`)
  }
  return <BuildTile position={position} />
}
