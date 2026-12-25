import { placeTower } from '../actions/placeTower'
import { canAffordTower, getPlacementFailure } from '../rules/canPlaceTower'
import { hasRunEnded } from '../runPhase'
import type { RunPhase } from '../runPhase'
import type {
  HexPosition,
  PlacementAttempt,
  PlacementFailure,
  SimulationState,
  TowerKind,
} from '../types/towerDefense'
import { positionsMatch } from '../utils/hexCoordinates'

/** What happened the last time the player tried to build with this tool. */
type PlacementOutcome =
  | {
      readonly kind: 'placed'
      readonly position: HexPosition
      /** Holds until the pointer next enters or leaves a tile. */
      readonly previewHidden: boolean
    }
  | { readonly kind: 'rejected'; readonly reason: PlacementFailure }

/**
 * The build tool's interface state: kept beside the simulation snapshot, not
 * inside it, because the simulation never reads it.
 */
export type BuildMode = {
  readonly selectedBuild: TowerKind | null
  /** The build target under the pointer, whether or not a build is selected. */
  readonly hoveredTile: HexPosition | null
  readonly lastOutcome: PlacementOutcome | null
}

export type BuildCursor = 'crosshair' | 'default'

/** How one build target looks: hidden unless it is the previewed tile. */
export type BuildTargetView = 'hidden' | 'legal' | 'blocked'

export type BuildPreview = {
  readonly kind: TowerKind
  readonly tile: HexPosition
  readonly legal: boolean
}

export const IDLE_BUILD_MODE: BuildMode = {
  selectedBuild: null,
  hoveredTile: null,
  lastOutcome: null,
}

const SELECT_PROMPT = 'Select the tower, then choose an open grass hex.'
const TARGET_PROMPT = 'Choose an open grass hex.'
const PLACED_MESSAGE = 'Rune tower placed. Choose another hex or cancel.'
const FAILURE_MESSAGES = {
  'not-buildable': TARGET_PROMPT,
  occupied: 'A tower already occupies that hex.',
  'insufficient-funds': 'Not enough gold for this tower.',
  'game-ended': 'Start a new run before building.',
} satisfies Record<PlacementFailure, string>

export function selectBuild(mode: BuildMode, kind: TowerKind): BuildMode {
  return { ...mode, selectedBuild: kind, lastOutcome: null }
}

/** Puts the build tool away; the pointer's hover survives it. */
export function cancelBuild(mode: BuildMode): BuildMode {
  if (mode.selectedBuild === null && mode.lastOutcome === null) return mode
  return { ...mode, selectedBuild: null, lastOutcome: null }
}

/** Ends the hover visit that hid the just-built tile's preview. */
function showBuiltPreview(mode: BuildMode): BuildMode {
  const { lastOutcome } = mode
  if (lastOutcome?.kind !== 'placed' || !lastOutcome.previewHidden) return mode
  return { ...mode, lastOutcome: { ...lastOutcome, previewHidden: false } }
}

export function enterTile(mode: BuildMode, position: HexPosition): BuildMode {
  return { ...showBuiltPreview(mode), hoveredTile: position }
}

function isHovering(mode: BuildMode, position: HexPosition) {
  const { hoveredTile } = mode
  return hoveredTile !== null && positionsMatch(hoveredTile, position)
}

/** Clears the hover only if it is still on `position`: a late leave is stale. */
export function leaveTile(mode: BuildMode, position: HexPosition): BuildMode {
  if (!isHovering(mode, position)) return mode
  return { ...showBuiltPreview(mode), hoveredTile: null }
}

/** Forgets the last placement outcome, so the prompt no longer reports it. */
export function clearOutcome(mode: BuildMode): BuildMode {
  return mode.lastOutcome === null ? mode : { ...mode, lastOutcome: null }
}

/** Puts the build tool away once the run is won or lost. */
export function followPhase(mode: BuildMode, phase: RunPhase): BuildMode {
  return hasRunEnded(phase) ? cancelBuild(mode) : mode
}

type TileActivation = {
  mode: BuildMode
  simulation: SimulationState
  attempt: PlacementAttempt
}

/** Builds the selected tower on `position`, recording the outcome. */
export function activateTile(
  mode: BuildMode,
  simulation: SimulationState,
  position: HexPosition,
): TileActivation {
  const kind = mode.selectedBuild
  if (kind === null) {
    return {
      mode,
      simulation,
      attempt: { ok: false, reason: 'no-build-selected' },
    }
  }
  const { state, result } = placeTower(simulation, kind, position)
  // A repeat click on the just-built tile must not bring its preview back.
  if (!result.ok && justBuiltOn(mode, position)) {
    return { mode, simulation: state, attempt: result }
  }
  const lastOutcome: PlacementOutcome = result.ok
    ? { kind: 'placed', position, previewHidden: true }
    : { kind: 'rejected', reason: result.reason }
  return { mode: { ...mode, lastOutcome }, simulation: state, attempt: result }
}

/** The build prompt; a gold rejection stops applying once the gold is there. */
export function placementMessage(
  mode: BuildMode,
  simulation: Pick<SimulationState, 'currency'>,
): string {
  const { selectedBuild, lastOutcome } = mode
  if (selectedBuild === null) return SELECT_PROMPT
  if (lastOutcome === null) return TARGET_PROMPT
  if (lastOutcome.kind === 'placed') return PLACED_MESSAGE
  const { reason } = lastOutcome
  return reason === 'insufficient-funds' &&
    canAffordTower(simulation, selectedBuild)
    ? TARGET_PROMPT
    : FAILURE_MESSAGES[reason]
}

export function buildCursor(mode: BuildMode): BuildCursor {
  return mode.selectedBuild !== null && mode.hoveredTile !== null
    ? 'crosshair'
    : 'default'
}

function justBuiltOn(mode: BuildMode, tile: HexPosition) {
  const { lastOutcome } = mode
  return (
    lastOutcome?.kind === 'placed' &&
    lastOutcome.previewHidden &&
    positionsMatch(lastOutcome.position, tile)
  )
}

/**
 * The hovered tile and selected tower, while a build is selected. The tile a
 * tower was just placed on is not previewed until the pointer next leaves or
 * enters a tile: it would only show as blocked.
 */
export function placementPreview(
  mode: BuildMode,
  simulation: SimulationState,
): BuildPreview | null {
  const { selectedBuild: kind, hoveredTile: tile } = mode
  if (kind === null || tile === null || justBuiltOn(mode, tile)) return null
  const legal = getPlacementFailure(simulation, kind, tile) === null
  return { kind, tile, legal }
}

export function buildTargetView(
  mode: BuildMode,
  simulation: SimulationState,
  position: HexPosition,
): BuildTargetView {
  if (!isHovering(mode, position)) return 'hidden'
  const preview = placementPreview(mode, simulation)
  if (preview === null) return 'hidden'
  return preview.legal ? 'legal' : 'blocked'
}
