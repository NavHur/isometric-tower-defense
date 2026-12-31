import { useMemo } from 'react'
import { useShallow } from 'zustand/react/shallow'
import { roadReach } from '../rules/roadReach'
import type { Stretch } from '../rules/roadReach'
import { aimedReach, otherReaches, readAim } from '../session/aimReading'
import { useGameStore } from './useGameStore'

/** What the player is aiming at, renewed only when the reading changes. */
export function useAimReading() {
  return useGameStore(useShallow(readAim))
}

/** The road as towers hold it, and what the aim adds or stands for. */
export type RoadHold = {
  /** Held by every tower but the one aimed at; overlaps stay separate. */
  readonly held: readonly Stretch[]
  /** Held by the tower aimed at, or by one built where the player aims. */
  readonly aimed: readonly Stretch[]
}

export function useRoadHold(): RoadHold {
  const reaches = useGameStore(useShallow(otherReaches))
  const aimed = useGameStore(aimedReach)
  return useMemo(() => ({ held: reaches.flat(), aimed }), [reaches, aimed])
}

/** What the towers that stand hold, whatever the player is aiming at. */
export function useStandingHold(): readonly Stretch[] {
  const reaches = useGameStore(
    useShallow((run) => run.towers.map((tower) => roadReach(tower))),
  )
  return useMemo(() => reaches.flat(), [reaches])
}
