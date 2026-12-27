import { goldShort } from '../rules/canPlaceTower'
import { heldSteps, roadReach } from '../rules/roadReach'
import type { Stretch } from '../rules/roadReach'
import type { HexPosition } from '../types/towerDefense'
import { positionsMatch } from '../utils/hexCoordinates'
import { isAimedAt } from './runSession'
import type { RunSession } from './runSession'

type AimedRun = Pick<RunSession, 'aim' | 'towers' | 'currency'>

/** What an open hex offers, with the road steps a tower there holds. */
export type HexReading =
  /** Open ground. `goldShort` is the gold still missing for a tower, or zero. */
  | {
      readonly kind: 'site'
      readonly steps: number
      readonly goldShort: number
    }
  | { readonly kind: 'tower'; readonly steps: number }

const NO_ROAD: readonly Stretch[] = []

/** The road a tower on the aimed-at hex holds or would hold. */
export function aimedReach({ aim }: AimedRun): readonly Stretch[] {
  if (aim === null) return NO_ROAD
  return roadReach({ kind: 'pulseTower', position: aim })
}

/** What each standing tower holds, leaving out the one aimed at. */
export function otherReaches(run: AimedRun): readonly (readonly Stretch[])[] {
  return run.towers
    .filter((tower) => !isAimedAt(run, tower.position))
    .map((tower) => roadReach(tower))
}

/** What the player would find at an open hex. */
export function readHex(run: AimedRun, position: HexPosition): HexReading {
  const steps = heldSteps(roadReach({ kind: 'pulseTower', position }))
  if (run.towers.some((tower) => positionsMatch(tower.position, position)))
    return { kind: 'tower', steps }
  return { kind: 'site', steps, goldShort: goldShort(run, 'pulseTower') }
}

/** Whether a press would build a tower where the player aims. */
export function canBuildAt(reading: HexReading | null): boolean {
  return reading?.kind === 'site' && reading.goldShort === 0
}

/** What the player is aiming at, or null when it is nothing. */
export function readAim(run: AimedRun): HexReading | null {
  return run.aim === null ? null : readHex(run, run.aim)
}
