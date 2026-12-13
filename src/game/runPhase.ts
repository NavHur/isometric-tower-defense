/** Where a run stands between its first wave and its end. */
export type RunPhase =
  | 'ready'
  | 'wave-active'
  | 'intermission'
  | 'victory'
  | 'defeat'

/** How a run ended. */
export type RunOutcome = Extract<RunPhase, 'victory' | 'defeat'>

/** Whether the run is over: won or lost, waiting only for a restart. */
export function hasRunEnded(phase: RunPhase): phase is RunOutcome {
  return phase === 'victory' || phase === 'defeat'
}

/** Whether the player may start the next wave from this phase. */
export function canStartWave(phase: RunPhase): boolean {
  return phase === 'ready' || phase === 'intermission'
}

/** Whether a wave is under way, so the player may pause or resume it. */
export function canTogglePause(phase: RunPhase): boolean {
  return phase === 'wave-active'
}
