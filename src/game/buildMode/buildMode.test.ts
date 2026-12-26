import { describe, expect, it } from 'vite-plus/test'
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
    expect(buildCursor(enterTile(selecting, SIMULATION, GRASS))).toBe(
      'crosshair',
    )
  })

  it('returns to the default cursor when the build is cancelled mid-hover', () => {
    const hovering = enterTile(selecting, SIMULATION, GRASS)

    expect(buildCursor(cancelBuild(hovering))).toBe('default')
  })

  it('shows a crosshair when a build is selected while already hovering', () => {
    const hovering = enterTile(IDLE_BUILD_MODE, SIMULATION, GRASS)

    expect(buildCursor(hovering)).toBe('default')
    expect(buildCursor(selectBuild(hovering, 'pulseTower'))).toBe('crosshair')
  })

  it('returns to the default cursor when the pointer leaves the tile', () => {
    const hovering = enterTile(selecting, SIMULATION, GRASS)

    expect(buildCursor(leaveTile(hovering, SIMULATION, GRASS))).toBe('default')
  })
})

describe('hovered tile', () => {
  it('ignores a stale leave from a tile the pointer already left', () => {
    const moved = enterTile(
      enterTile(selecting, SIMULATION, GRASS),
      SIMULATION,
      OTHER_GRASS,
    )
    const staleLeave = leaveTile(moved, SIMULATION, GRASS)

    expect(staleLeave.hoveredTile).toStrictEqual(OTHER_GRASS)
    expect(buildCursor(staleLeave)).toBe('crosshair')
  })

  it('shows only the hovered build target, coloured by legality', () => {
    const onGrass = enterTile(selecting, SIMULATION, GRASS)

    expect(buildTargetView(onGrass, SIMULATION, GRASS)).toBe('legal')
    expect(buildTargetView(onGrass, SIMULATION, OTHER_GRASS)).toBe('hidden')

    const onPath = enterTile(selecting, SIMULATION, PATH)

    expect(buildTargetView(onPath, SIMULATION, PATH)).toBe('hidden')
    expect(buildCursor(onPath)).toBe('default')

    const idle = enterTile(IDLE_BUILD_MODE, SIMULATION, GRASS)

    expect(buildTargetView(idle, SIMULATION, GRASS)).toBe('hidden')
  })

  it('previews the selected tower on a hovered build target only', () => {
    expect(placementPreview(selecting, SIMULATION)).toBeNull()
    expect(
      placementPreview(enterTile(selecting, SIMULATION, GRASS), SIMULATION),
    ).toStrictEqual({
      kind: 'pulseTower',
      tile: GRASS,
      legal: true,
    })
    expect(
      placementPreview(enterTile(selecting, SIMULATION, PATH), SIMULATION),
    ).toBeNull()
  })
})

describe('placement activation and previews', () => {
  it('rejects activation with nothing selected and changes nothing', () => {
    const idle = enterTile(IDLE_BUILD_MODE, SIMULATION, GRASS)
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
    const hovering = enterTile(selecting, SIMULATION, GRASS)
    const outcome = place(hovering, GRASS)

    expect(outcome.attempt).toStrictEqual({ ok: true, towerId: 'tower-1' })
    expect(outcome.simulation.towers).toHaveLength(1)
    expect(buildTargetView(outcome.mode, outcome.simulation, GRASS)).toBe(
      'hidden',
    )
    expect(buildCursor(outcome.mode)).toBe('crosshair')

    const next = enterTile(outcome.mode, outcome.simulation, OTHER_GRASS)

    expect(buildTargetView(next, outcome.simulation, OTHER_GRASS)).toBe('legal')
  })
})

describe('previews of built tiles', () => {
  it('previews the built tile as blocked again on re-entering it', () => {
    const built = place(enterTile(selecting, SIMULATION, GRASS), GRASS)
    const { simulation } = built
    const left = leaveTile(built.mode, built.simulation, GRASS)

    expect(placementMessage(left, simulation)).toBe(
      'Rune tower placed. Choose another hex or cancel.',
    )

    const reentered = enterTile(left, simulation, GRASS)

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
    const built = place(enterTile(selecting, SIMULATION, GRASS), GRASS)
    const elsewhere = enterTile(built.mode, built.simulation, OTHER_GRASS)
    const back = enterTile(elsewhere, built.simulation, GRASS)

    expect(buildTargetView(back, built.simulation, GRASS)).toBe('blocked')
  })

  it('keeps the built tile hidden through a stale leave from another tile', () => {
    const built = place(enterTile(selecting, SIMULATION, GRASS), GRASS)
    const staleLeave = leaveTile(built.mode, built.simulation, OTHER_GRASS)

    expect(buildTargetView(staleLeave, built.simulation, GRASS)).toBe('hidden')
  })

  it('keeps the built tile hidden when it is clicked again unmoved', () => {
    const built = place(enterTile(selecting, SIMULATION, GRASS), GRASS)
    const again = activateTile(built.mode, built.simulation, GRASS)

    expect(again.attempt).toStrictEqual({ ok: false, reason: 'occupied' })
    expect(again.simulation).toBe(built.simulation)
    expect(buildTargetView(again.mode, again.simulation, GRASS)).toBe('hidden')
    expect(placementPreview(again.mode, again.simulation)).toBeNull()
    expect(placementMessage(again.mode, again.simulation)).toBe(
      'A tower already occupies that hex.',
    )
  })

  it('reports occupied when the built tile is clicked after the pointer revisits it', () => {
    const built = place(enterTile(selecting, SIMULATION, GRASS), GRASS)
    const revisited = enterTile(
      leaveTile(built.mode, built.simulation, GRASS),
      built.simulation,
      GRASS,
    )
    const again = activateTile(revisited, built.simulation, GRASS)

    expect(placementMessage(again.mode, again.simulation)).toBe(
      'A tower already occupies that hex.',
    )
  })
})

describe('repeat clicks on a built tile', () => {
  it('stays hidden through a third click, until the pointer moves', () => {
    const built = place(enterTile(selecting, SIMULATION, GRASS), GRASS)
    const again = activateTile(built.mode, built.simulation, GRASS)
    const third = activateTile(again.mode, again.simulation, GRASS)

    expect(buildTargetView(third.mode, third.simulation, GRASS)).toBe('hidden')

    const left = leaveTile(third.mode, third.simulation, GRASS)
    const back = enterTile(left, third.simulation, GRASS)

    expect(buildTargetView(back, third.simulation, GRASS)).toBe('blocked')
  })
})

describe('build mode and run completion', () => {
  it('reports the ended run before short gold', () => {
    const lost = { ...SIMULATION, phase: 'defeat' as const, currency: 0 }

    expect(placementMessage(selecting, lost)).toBe(
      'Start a new run before building.',
    )
  })

  it('puts the build tool away when the run ends', () => {
    expect(followPhase(selecting, 'intermission')).toBe(selecting)
    expect(followPhase(selecting, 'victory').selectedBuild).toBeNull()
    expect(followPhase(selecting, 'defeat').selectedBuild).toBeNull()
  })
})
