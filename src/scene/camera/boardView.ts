import { BOARD_CENTER_OFFSET } from '../../game/config/map'
import { MAP_POSITIONS, WATER_POSITIONS } from '../../game/terrain'
import type { HexPosition } from '../../game/types/towerDefense'
import { hexToWorld } from '../../game/utils/hexCoordinates'

export type Size = { readonly width: number; readonly height: number }
export type Vector = readonly [x: number, y: number, z: number]
/** A point on the screen, in world units right of and above another. */
type ScreenOffset = { readonly right: number; readonly up: number }

/** The distance from a hex's centre to its corners; neighbours are 1 apart. */
export const HEX_RADIUS = 1 / Math.sqrt(3)
/** How far above its tile a land hex's unseen pointer target sits. */
export const HEX_TARGET_LIFT = 0.245
/** The top of a rune tower, the tallest piece the player can add. */
const TOWER_TOP = 1.55
/** Clear ground kept around the island, in world units. */
const MARGIN = 0.25

/** Where `point` shows from a camera standing at `camera` from the board. */
function screenOffset(camera: Vector, point: Vector): ScreenOffset {
  const [cameraX, cameraY, cameraZ] = camera
  const [x, y, z] = point
  const ground = Math.hypot(cameraX, cameraZ)
  const distance = Math.hypot(ground, cameraY)
  const away = -(x * cameraX + z * cameraZ) / ground
  return {
    right: (x * cameraZ - z * cameraX) / ground,
    up: (away * cameraY + y * ground) / distance,
  }
}

/** The world point that shows at `offset`, on the plane the camera faces. */
function pointShownAt(camera: Vector, { right, up }: ScreenOffset): Vector {
  const [x, y, z] = camera
  const ground = Math.hypot(x, z)
  const distance = Math.hypot(ground, y)
  const lean = (up * y) / (ground * distance)
  return [
    (right * z) / ground - lean * x,
    (up * ground) / distance,
    (-right * x) / ground - lean * z,
  ]
}

/** The point `height` above the centre of `position`, as the board places it. */
function boardPoint(position: HexPosition, height: number): Vector {
  const [x, , z] = hexToWorld(position)
  return [x + BOARD_CENTER_OFFSET[0], height, z + BOARD_CENTER_OFFSET[2]]
}

function hexCorners(position: HexPosition): readonly Vector[] {
  const [x, y, z] = boardPoint(position, 0)
  return Array.from({ length: 6 }, (_, corner) => {
    const angle = (corner * Math.PI) / 3
    return [
      x + Math.sin(angle) * HEX_RADIUS,
      y,
      z + Math.cos(angle) * HEX_RADIUS,
    ]
  })
}

const LAND_EDGE = MAP_POSITIONS.flatMap((position) => hexCorners(position))
/** Everything drawn: the water around the land and the towers on it. */
const ISLAND_EDGE = [
  ...WATER_POSITIONS.flatMap((position) => hexCorners(position)),
  ...MAP_POSITIONS.map((position) => boardPoint(position, TOWER_TOP)),
]

/** One way to look at the island, with the space the island takes from there. */
export type BoardView = {
  /** Where the camera stands, seen from the point it looks at. */
  readonly camera: Vector
  /** The point that shows at the middle of the island. */
  readonly target: Vector
  readonly centre: ScreenOffset
  /** The room the island needs on screen, in world units. */
  readonly extent: Size
}

/**
 * The view from `camera`. It keeps all the land on screen from side to side,
 * and lets a narrow window's own edges cut the water. Top to bottom it keeps
 * everything, because the band below would cut a straight line through it.
 */
function viewFrom(camera: Vector): BoardView {
  const rights = LAND_EDGE.map((point) => screenOffset(camera, point).right)
  const ups = ISLAND_EDGE.map((point) => screenOffset(camera, point).up)
  const [left, right] = [Math.min(...rights), Math.max(...rights)]
  const [bottom, top] = [Math.min(...ups), Math.max(...ups)]
  const centre = { right: (left + right) / 2, up: (bottom + top) / 2 }
  return {
    camera,
    target: pointShownAt(camera, centre),
    centre,
    extent: {
      width: right - left + MARGIN * 2,
      height: top - bottom + MARGIN * 2,
    },
  }
}

/** The road runs left to right. */
export const LANDSCAPE_VIEW = viewFrom([11, 12, 12])
/** The road runs top to bottom, so the island fills a tall window. */
export const PORTRAIT_VIEW = viewFrom([14, 12, -8])

/** Pixels per world unit that fit the whole island in `stage` from `view`. */
function zoomToFit({ extent }: BoardView, stage: Size): number {
  return Math.min(stage.width / extent.width, stage.height / extent.height)
}

export type BoardFit = { readonly view: BoardView; readonly zoom: number }

/** The view that draws the island larger in `stage`, and how large. */
export function fitBoard(stage: Size): BoardFit {
  const landscape = zoomToFit(LANDSCAPE_VIEW, stage)
  const portrait = zoomToFit(PORTRAIT_VIEW, stage)
  return portrait > landscape
    ? { view: PORTRAIT_VIEW, zoom: portrait }
    : { view: LANDSCAPE_VIEW, zoom: landscape }
}

/** Where a hex's pointer target shows, from the middle of the stage. */
export function hexOffset(view: BoardView, position: HexPosition) {
  const { right, up } = screenOffset(
    view.camera,
    boardPoint(position, HEX_TARGET_LIFT),
  )
  return { right: right - view.centre.right, up: up - view.centre.up }
}

/** How far `view` is turned around the island from the landscape view. */
export function turnFromLandscape({ camera }: BoardView): number {
  const [x, , z] = camera
  const [landscapeX, , landscapeZ] = LANDSCAPE_VIEW.camera
  return Math.atan2(x, z) - Math.atan2(landscapeX, landscapeZ)
}
