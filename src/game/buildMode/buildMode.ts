import { placeTower } from '../actions/placeTower'
import { getPlacementFailure, positionsMatch } from '../rules/canPlaceTower'
import type {
  GamePhase,
  HexPosition,
  PlacementAttempt,
  PlacementFailure,
  SimulationState,
  TowerKind,
} from '../types/towerDefense'

/** What happened the last time the player tried to build with this tool. */
type PlacementOutcome =
  | { readonly kind: 'placed'; readonly position: HexPosition }
  | { readonly kind: 'rejected'; readonly reason: PlacementFailure }

/**
 * The build tool's interface state: kept beside the simulation snapshot, not
 * inside it, because the simulation never reads it.
 */
export interface BuildMode {
  readonly selectedBuild: TowerKind | null
  /** The build target under the pointer, whether or not a build is selected. */
  readonly hoveredTile: HexPosition | null
  readonly lastOutcome: PlacementOutcome | null
}

export type BuildCursor = 'crosshair' | 'default'

/** How one build target looks: hidden unless it is the previewed tile. */
export type BuildTargetView = 'hidden' | 'legal' | 'blocked'

export interface PlacementPreview {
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
const FAILURE_MESSAGES: Record<PlacementFailure, string> = {
  'not-buildable': TARGET_PROMPT,
  occupied: 'A tower already occupies that hex.',
  'insufficient-funds': 'Not enough gold for this tower.',
  'game-ended': 'Start a new run before building.',
}

export function selectBuild(mode: BuildMode, kind: TowerKind): BuildMode {
  return { ...mode, selectedBuild: kind, lastOutcome: null }
}

/** Puts the build tool away; the pointer's hover survives it. */
export function cancelBuild(mode: BuildMode): BuildMode {
  if (mode.selectedBuild === null && mode.lastOutcome === null) return mode
  return { ...mode, selectedBuild: null, lastOutcome: null }
}

export function enterTile(mode: BuildMode, position: HexPosition): BuildMode {
  return { ...mode, hoveredTile: position }
}

/** Clears the hover only if it is still on `position`: a late leave is stale. */
export function leaveTile(mode: BuildMode, position: HexPosition): BuildMode {
  const { hoveredTile } = mode
  if (hoveredTile === null || !positionsMatch(hoveredTile, position)) {
    return mode
  }
  return { ...mode, hoveredTile: null }
}

/** Forgets the last placement outcome, so the prompt no longer reports it. */
export function clearOutcome(mode: BuildMode): BuildMode {
  return mode.lastOutcome === null ? mode : { ...mode, lastOutcome: null }
}

/** Puts the build tool away once the run is won or lost. */
export function followPhase(mode: BuildMode, phase: GamePhase): BuildMode {
  const runEnded = phase === 'victory' || phase === 'defeat'
  return runEnded ? cancelBuild(mode) : mode
}

/** Builds the selected tower on `position`, recording the outcome. */
export function activateTile(
  mode: BuildMode,
  simulation: SimulationState,
  position: HexPosition,
): { mode: BuildMode; simulation: SimulationState; attempt: PlacementAttempt } {
  const kind = mode.selectedBuild
  if (kind === null) {
    return {
      mode,
      simulation,
      attempt: { ok: false, reason: 'no-build-selected' },
    }
  }
  const { state, result } = placeTower(simulation, kind, position)
  const lastOutcome: PlacementOutcome = result.ok
    ? { kind: 'placed', position }
    : { kind: 'rejected', reason: result.reason }
  return { mode: { ...mode, lastOutcome }, simulation: state, attempt: result }
}

export function placementMessage(mode: BuildMode): string {
  const { selectedBuild, lastOutcome } = mode
  if (selectedBuild === null) return SELECT_PROMPT
  if (lastOutcome === null) return TARGET_PROMPT
  return lastOutcome.kind === 'placed'
    ? PLACED_MESSAGE
    : FAILURE_MESSAGES[lastOutcome.reason]
}

export function buildCursor(mode: BuildMode): BuildCursor {
  return mode.selectedBuild !== null && mode.hoveredTile !== null
    ? 'crosshair'
    : 'default'
}

function justBuiltOn(mode: BuildMode, tile: HexPosition) {
  const { lastOutcome } = mode
  return (
    lastOutcome?.kind === 'placed' && positionsMatch(lastOutcome.position, tile)
  )
}

/**
 * The hovered tile and selected tower, while a build is selected. The tile a
 * tower was just placed on is not previewed: it would only show as blocked.
 */
export function placementPreview(
  mode: BuildMode,
  simulation: SimulationState,
): PlacementPreview | null {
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
  const { hoveredTile } = mode
  if (hoveredTile === null || !positionsMatch(hoveredTile, position)) {
    return 'hidden'
  }
  const preview = placementPreview(mode, simulation)
  if (preview === null) return 'hidden'
  return preview.legal ? 'legal' : 'blocked'
}
