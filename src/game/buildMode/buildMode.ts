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

/**
 * What the player's last click with this tool did. It keeps the hex but no
 * reason: whether a tower can go there now is the placement verdict's to say.
 */
type PlacementOutcome =
  | {
      readonly kind: 'placed'
      readonly position: HexPosition
      /** Holds until the pointer next enters or leaves a tile. */
      readonly previewHidden: boolean
    }
  | { readonly kind: 'rejected'; readonly position: HexPosition }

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
const PLACED_LAST_GOLD_MESSAGE =
  'Rune tower placed. Not enough gold for another.'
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

/**
 * Ends the visit to the hovered tile: a just-built tile may preview again,
 * and a placed report gives way once the prompt has given the hex's own
 * reason. Short gold keeps the report.
 */
function endHoverVisit(
  mode: BuildMode,
  simulation: SimulationState,
): BuildMode {
  const { lastOutcome } = mode
  if (lastOutcome?.kind !== 'placed') return mode
  const hover = readHover(mode, simulation)
  const failure = hover.kind === 'previewed' ? hover.failure : null
  if (failure !== null && failure !== 'insufficient-funds')
    return clearOutcome(mode)
  if (!lastOutcome.previewHidden) return mode
  return { ...mode, lastOutcome: { ...lastOutcome, previewHidden: false } }
}

export function enterTile(
  mode: BuildMode,
  simulation: SimulationState,
  position: HexPosition,
): BuildMode {
  return { ...endHoverVisit(mode, simulation), hoveredTile: position }
}

function isHovering(mode: BuildMode, position: HexPosition) {
  const { hoveredTile } = mode
  return hoveredTile !== null && positionsMatch(hoveredTile, position)
}

/** Clears the hover only if it is still on `position`: a late leave is stale. */
export function leaveTile(
  mode: BuildMode,
  simulation: SimulationState,
  position: HexPosition,
): BuildMode {
  if (!isHovering(mode, position)) return mode
  return { ...endHoverVisit(mode, simulation), hoveredTile: null }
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
    : { kind: 'rejected', position }
  return { mode: { ...mode, lastOutcome }, simulation: state, attempt: result }
}

/** What the build tool shows for the tile under the pointer. */
type Hover =
  /** No build is selected, or the pointer is on no tile. */
  | { readonly kind: 'none' }
  /** The tile a tower was just placed on, which is not previewed. */
  | { readonly kind: 'just-built' }
  | {
      readonly kind: 'previewed'
      readonly tower: TowerKind
      readonly tile: HexPosition
      /** The placement verdict: null when the tower can go here. */
      readonly failure: PlacementFailure | null
    }

function readHover(mode: BuildMode, simulation: SimulationState): Hover {
  const { selectedBuild: tower, hoveredTile: tile } = mode
  if (tower === null || tile === null) return { kind: 'none' }
  if (justBuiltOn(mode, tile)) return { kind: 'just-built' }
  const failure = getPlacementFailure(simulation, tower, tile)
  return { kind: 'previewed', tower, tile, failure }
}

/**
 * Why the player cannot build now: an ended run or short gold wherever the
 * pointer is, else the verdict on the hovered tile, else on the tile last
 * clicked in vain.
 */
function promptVerdict(
  mode: BuildMode,
  simulation: SimulationState,
  kind: TowerKind,
): PlacementFailure | null {
  if (hasRunEnded(simulation.phase)) return 'game-ended'
  if (!canAffordTower(simulation, kind)) return 'insufficient-funds'
  const { hoveredTile, lastOutcome } = mode
  if (hoveredTile === null && lastOutcome?.kind === 'rejected')
    return getPlacementFailure(simulation, kind, lastOutcome.position)
  const hover = readHover(mode, simulation)
  return hover.kind === 'previewed' ? hover.failure : null
}

/** The build prompt, which never contradicts the preview. */
export function placementMessage(
  mode: BuildMode,
  simulation: SimulationState,
): string {
  const { selectedBuild, lastOutcome } = mode
  if (selectedBuild === null) return SELECT_PROMPT
  const verdict = promptVerdict(mode, simulation, selectedBuild)
  const hasPlaced = lastOutcome?.kind === 'placed'
  if (verdict === null) return hasPlaced ? PLACED_MESSAGE : TARGET_PROMPT
  if (hasPlaced && verdict === 'insufficient-funds')
    return PLACED_LAST_GOLD_MESSAGE
  return FAILURE_MESSAGES[verdict]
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
  const hover = readHover(mode, simulation)
  if (hover.kind !== 'previewed') return null
  const { tower: kind, tile, failure } = hover
  return { kind, tile, legal: failure === null }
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
