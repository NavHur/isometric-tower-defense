import { useRef } from 'react'
import type { KeyboardEvent } from 'react'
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

/**
 * Takes a step on a full press. A wave can end while the button is down, and it
 * then says something else, so a press takes the step the button named when it
 * began: a **Pause** let go too late pauses nothing, and never starts a wave.
 */
function usePress(take: () => void) {
  const begun = useRef<(() => void) | null>(null)

  function beginPress() {
    begun.current = take
  }

  // A held Enter clicks over and over, and would flick between the two steps.
  function pressKey(event: KeyboardEvent) {
    if (event.key !== 'Enter' && event.key !== ' ') return
    if (event.repeat) event.preventDefault()
    else beginPress()
  }

  function finishPress() {
    const step = begun.current ?? take
    begun.current = null
    step()
  }

  return { beginPress, pressKey, finishPress }
}

/** One button moves the run on, so it never changes place or loses focus. */
export function RunButton({ isBoardReady }: { isBoardReady: boolean }) {
  const phase = useGameStore((state) => state.phase)
  const currentWave = useGameStore((state) => state.currentWave)
  const { label, take } = runStep(phase, currentWave)
  const { beginPress, pressKey, finishPress } = usePress(take)
  return (
    <button
      type="button"
      className="action run"
      disabled={!isBoardReady}
      onPointerDown={beginPress}
      onKeyDown={pressKey}
      onClick={finishPress}
    >
      {label}
    </button>
  )
}
