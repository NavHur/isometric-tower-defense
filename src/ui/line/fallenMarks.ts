import { ROUTE_LENGTH, hasReachedCastle } from '../../game/route'
import type { EndedWalk } from '../../game/session/runSession'
import type { EnemyKind } from '../../game/types/towerDefense'

/** Creatures that fell this close together, in steps, stand in one pile. */
const PILE_STEPS = 0.72

export type FallenMark = {
  /** Its wave and place in it, the same however many waves are shown. */
  readonly key: string
  readonly wave: number
  readonly enemyKind: EnemyKind
  /** How far along the line the pile stands, from 0 at the gate to 1. */
  readonly at: number
  /** How many marks are under this one. */
  readonly under: number
}

/** A mark for each creature stopped on the road, piled up where it fell. */
export function fallenMarks(walks: readonly EndedWalk[]): FallenMark[] {
  const pileHeights = new Map<number, number>()
  const marksInWave = new Map<number, number>()
  return walks
    .filter(({ pathProgress }) => !hasReachedCastle(pathProgress))
    .map(({ wave, enemyKind, pathProgress }) => {
      const pile = Math.round(pathProgress / PILE_STEPS)
      const under = pileHeights.get(pile) ?? 0
      pileHeights.set(pile, under + 1)
      const place = marksInWave.get(wave) ?? 0
      marksInWave.set(wave, place + 1)
      return {
        key: `${wave}:${place}`,
        wave,
        enemyKind,
        at: (pile * PILE_STEPS) / ROUTE_LENGTH,
        under,
      }
    })
}

/** How many marks the tallest pile holds. */
export function tallestPile(marks: readonly FallenMark[]): number {
  return Math.max(0, ...marks.map(({ under }) => under + 1))
}
