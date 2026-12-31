/** Where a run stands between its first wave and its end. */
export type RunPhase =
  | 'ready'
  | 'wave-active'
  /** A wave under way that the player paused; its time stands still. */
  | 'paused'
  | 'intermission'
  | 'victory'
  | 'defeat'

/** How a run ended. */
export type RunOutcome = Extract<RunPhase, 'victory' | 'defeat'>

/** Whether the run is over: won or lost, waiting only for a restart. */
export function hasRunEnded(phase: RunPhase): phase is RunOutcome {
  return hasPlayerWon(phase) || phase === 'defeat'
}

/** Whether the run has yet to send its first wave. */
export function isBeforeFirstWave(phase: RunPhase): boolean {
  return phase === 'ready'
}

/** Whether the player may start the next wave from this phase. */
export function canStartWave(phase: RunPhase): boolean {
  return phase === 'ready' || phase === 'intermission'
}

/** Whether a wave is under way, so the player may pause or resume it. */
export function canTogglePause(phase: RunPhase): boolean {
  return isWaveRunning(phase) || isWavePaused(phase)
}

/** Pauses a running wave or resumes a paused one; other phases stay put. */
export function pauseToggled(phase: RunPhase): RunPhase {
  if (isWaveRunning(phase)) return 'paused'
  if (isWavePaused(phase)) return 'wave-active'
  return phase
}

/** Whether time moves for the run: a wave is under way and not paused. */
export function isWaveRunning(phase: RunPhase): boolean {
  return phase === 'wave-active'
}

export function isWavePaused(phase: RunPhase): boolean {
  return phase === 'paused'
}

export function hasPlayerWon(phase: RunPhase): boolean {
  return phase === 'victory'
}
