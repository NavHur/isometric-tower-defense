import { hasRunEnded, isWavePaused, isWaveRunning } from '../../game/runPhase'
import type { RunPhase } from '../../game/runPhase'
import { useGameStore } from '../../game/state/useGameStore'

/** What the player can do with the run itself in each phase. */
function runStep(phase: RunPhase, currentWave: number) {
  const { restart, startWave, togglePause } = useGameStore.getState()
  if (hasRunEnded(phase)) return { label: 'Play again', take: restart }
  if (isWaveRunning(phase)) return { label: 'Pause', take: togglePause }
  if (isWavePaused(phase)) return { label: 'Resume', take: togglePause }
  return { label: `Start wave ${currentWave + 1}`, take: startWave }
}

/** One button moves the run on, so it never changes place or loses focus. */
export function RunButton({ isBoardReady }: { isBoardReady: boolean }) {
  const phase = useGameStore((state) => state.phase)
  const currentWave = useGameStore((state) => state.currentWave)
  const { label, take } = runStep(phase, currentWave)
  return (
    <button
      type="button"
      className="action run"
      disabled={!isBoardReady}
      onClick={take}
    >
      {label}
    </button>
  )
}
