import { DECORATION_CELLS } from '../../game/config/map'
import { routeSidesAt } from '../../game/route'
import { positionsMatch } from '../../game/utils/hexCoordinates'
import type { HexPosition } from '../../game/types/towerDefense'
import { BuildTile } from './BuildTile'
import { PathTile } from './PathTile'
import { SceneryTile } from './SceneryTile'

interface TileProps {
  position: HexPosition
}

/** The land tile for one map hex: castle, path, scenery, or open grass. */
export function BoardTile({ position }: TileProps) {
  const routeSides = routeSidesAt(position)
  if (routeSides) {
    return <PathTile position={position} sides={routeSides} />
  }
  const sceneryIndex = DECORATION_CELLS.findIndex((cell) =>
    positionsMatch(cell, position),
  )
  if (sceneryIndex !== -1) {
    return <SceneryTile index={sceneryIndex} position={position} />
  }
  return <BuildTile position={position} />
}
