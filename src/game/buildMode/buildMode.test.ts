import { describe, expect, it } from 'vite-plus/test'
import { TOWER_STATS } from '../config/balance'
import { createInitialState } from '../session/runSession'
import type { HexPosition } from '../types/towerDefense'
import {
  IDLE_BUILD_MODE,
  activateTile,
  buildCursor,
  buildTargetView,
  cancelBuild,
  enterTile,
  followPhase,
  leaveTile,
  placementMessage,
  placementPreview,
  selectBuild,
} from './buildMode'
import type { BuildMode } from './buildMode'

const GRASS: HexPosition = { q: -4, r: 1 }
const OTHER_GRASS: HexPosition = { q: -5, r: 3 }
const PATH: HexPosition = { q: -6, r: 3 }
const SIMULATION = createInitialState()

const selecting = selectBuild(IDLE_BUILD_MODE, 'pulseTower')

function place(mode: BuildMode, position: HexPosition) {
  return activateTile(mode, SIMULATION, position)
}

describe('build cursor', () => {
  it('shows a crosshair once a selected build hovers a tile', () => {
    expect(buildCursor(selecting)).toBe('default')
    expect(buildCursor(enterTile(selecting, GRASS))).toBe('crosshair')
  })

  it('returns to the default cursor when the build is cancelled mid-hover', () => {
    const hovering = enterTile(selecting, GRASS)

    expect(buildCursor(cancelBuild(hovering))).toBe('default')
  })

  it('shows a crosshair when a build is selected while already hovering', () => {
    const hovering = enterTile(IDLE_BUILD_MODE, GRASS)

    expect(buildCursor(hovering)).toBe('default')
    expect(buildCursor(selectBuild(hovering, 'pulseTower'))).toBe('crosshair')
  })

  it('returns to the default cursor when the pointer leaves the tile', () => {
    const hovering = enterTile(selecting, GRASS)

    expect(buildCursor(leaveTile(hovering, GRASS))).toBe('default')
  })
})

describe('hovered tile', () => {
  it('ignores a stale leave from a tile the pointer already left', () => {
    const moved = enterTile(enterTile(selecting, GRASS), OTHER_GRASS)
    const staleLeave = leaveTile(moved, GRASS)

    expect(staleLeave.hoveredTile).toStrictEqual(OTHER_GRASS)
    expect(buildCursor(staleLeave)).toBe('crosshair')
  })

  it('shows only the hovered build target, coloured by legality', () => {
    const onGrass = enterTile(selecting, GRASS)

    expect(buildTargetView(onGrass, SIMULATION, GRASS)).toBe('legal')
    expect(buildTargetView(onGrass, SIMULATION, OTHER_GRASS)).toBe('hidden')

    const onPath = enterTile(selecting, PATH)

    expect(buildTargetView(onPath, SIMULATION, PATH)).toBe('blocked')

    const idle = enterTile(IDLE_BUILD_MODE, GRASS)

    expect(buildTargetView(idle, SIMULATION, GRASS)).toBe('hidden')
  })

  it('previews the selected tower on the hovered tile', () => {
    expect(placementPreview(selecting, SIMULATION)).toBeNull()
    expect(
      placementPreview(enterTile(selecting, PATH), SIMULATION),
    ).toStrictEqual({
      kind: 'pulseTower',
      tile: PATH,
      legal: false,
    })
  })
})

describe('placement activation and previews', () => {
  it('rejects activation with nothing selected and changes nothing', () => {
    const idle = enterTile(IDLE_BUILD_MODE, GRASS)
    const outcome = place(idle, GRASS)

    expect(outcome.attempt).toStrictEqual({
      ok: false,
      reason: 'no-build-selected',
    })
    expect(outcome.mode).toBe(idle)
    expect(outcome.simulation).toBe(SIMULATION)
    expect(placementMessage(outcome.mode, SIMULATION)).toBe(
      'Select the tower, then choose an open grass hex.',
    )
  })

  it('builds the selected tower and stops previewing the built tile', () => {
    const hovering = enterTile(selecting, GRASS)
    const outcome = place(hovering, GRASS)

    expect(outcome.attempt).toStrictEqual({ ok: true, towerId: 'tower-1' })
    expect(outcome.simulation.towers).toHaveLength(1)
    expect(buildTargetView(outcome.mode, outcome.simulation, GRASS)).toBe(
      'hidden',
    )
    expect(buildCursor(outcome.mode)).toBe('crosshair')

    const next = enterTile(outcome.mode, OTHER_GRASS)

    expect(buildTargetView(next, outcome.simulation, OTHER_GRASS)).toBe('legal')
  })
})

describe('previews of built tiles', () => {
  it('previews the built tile as blocked again on re-entering it', () => {
    const built = place(enterTile(selecting, GRASS), GRASS)
    const { simulation } = built
    const left = leaveTile(built.mode, GRASS)

    expect(placementMessage(left, simulation)).toBe(
      'Rune tower placed. Choose another hex or cancel.',
    )

    const reentered = enterTile(left, GRASS)

    expect(buildTargetView(reentered, simulation, GRASS)).toBe('blocked')
    expect(placementPreview(reentered, simulation)).toStrictEqual({
      kind: 'pulseTower',
      tile: GRASS,
      legal: false,
    })
  })
})

describe('built tile suppression', () => {
  it('ends the built tile suppression when another tile is entered', () => {
    const built = place(enterTile(selecting, GRASS), GRASS)
    const elsewhere = enterTile(built.mode, OTHER_GRASS)
    const back = enterTile(elsewhere, GRASS)

    expect(buildTargetView(back, built.simulation, GRASS)).toBe('blocked')
  })

  it('keeps the built tile hidden through a stale leave from another tile', () => {
    const built = place(enterTile(selecting, GRASS), GRASS)
    const staleLeave = leaveTile(built.mode, OTHER_GRASS)

    expect(buildTargetView(staleLeave, built.simulation, GRASS)).toBe('hidden')
  })

  it('keeps the built tile hidden when it is clicked again unmoved', () => {
    const built = place(enterTile(selecting, GRASS), GRASS)
    const again = activateTile(built.mode, built.simulation, GRASS)

    expect(again.attempt).toStrictEqual({ ok: false, reason: 'occupied' })
    expect(again.simulation).toBe(built.simulation)
    expect(buildTargetView(again.mode, again.simulation, GRASS)).toBe('hidden')
    expect(placementPreview(again.mode, again.simulation)).toBeNull()
    expect(placementMessage(again.mode, again.simulation)).toBe(
      'Rune tower placed. Choose another hex or cancel.',
    )
  })

  it('reports occupied when the built tile is clicked after the pointer revisits it', () => {
    const built = place(enterTile(selecting, GRASS), GRASS)
    const revisited = enterTile(leaveTile(built.mode, GRASS), GRASS)
    const again = activateTile(revisited, built.simulation, GRASS)

    expect(placementMessage(again.mode, again.simulation)).toBe(
      'A tower already occupies that hex.',
    )
  })
})

describe('build mode and run completion', () => {
  it('puts the build tool away when the run ends', () => {
    expect(followPhase(selecting, 'intermission')).toBe(selecting)
    expect(followPhase(selecting, 'victory').selectedBuild).toBeNull()
    expect(followPhase(selecting, 'defeat').selectedBuild).toBeNull()
  })
})

function placeWithoutGold() {
  return activateTile(selecting, { ...SIMULATION, currency: 0 }, GRASS)
}

describe('placement message', () => {
  it('prompts for a tower, then for a hex, and again after cancelling', () => {
    expect(placementMessage(IDLE_BUILD_MODE, SIMULATION)).toBe(
      'Select the tower, then choose an open grass hex.',
    )
    expect(placementMessage(selecting, SIMULATION)).toBe(
      'Choose an open grass hex.',
    )
    expect(placementMessage(cancelBuild(selecting), SIMULATION)).toBe(
      'Select the tower, then choose an open grass hex.',
    )
  })

  it('reports a placed tower and each rejection', () => {
    expect(placementMessage(place(selecting, GRASS).mode, SIMULATION)).toBe(
      'Rune tower placed. Choose another hex or cancel.',
    )
    expect(placementMessage(place(selecting, PATH).mode, SIMULATION)).toBe(
      'Choose an open grass hex.',
    )

    const { mode, simulation } = placeWithoutGold()

    expect(placementMessage(mode, simulation)).toBe(
      'Not enough gold for this tower.',
    )
  })

  it('drops the gold rejection once the tower is affordable', () => {
    const { mode, simulation } = placeWithoutGold()
    const { cost } = TOWER_STATS.pulseTower

    expect(placementMessage(mode, { ...simulation, currency: cost - 1 })).toBe(
      'Not enough gold for this tower.',
    )
    expect(placementMessage(mode, { ...simulation, currency: cost })).toBe(
      'Choose an open grass hex.',
    )
  })
})
