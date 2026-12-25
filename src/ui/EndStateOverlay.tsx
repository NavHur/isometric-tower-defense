import { STARTING_LIVES } from '../game/config/balance'
import { hasPlayerWon, hasRunEnded } from '../game/runPhase'
import { useGameStore } from '../game/state/useGameStore'

function outcomeSummary(won: boolean, lives: number) {
  if (!won) return 'Rebuild your formation and protect the enchanted pass.'
  return lives === STARTING_LIVES
    ? 'Every creature was stopped before the castle gate.'
    : `The stronghold held with ${lives} of ${STARTING_LIVES} lives left.`
}

export function EndStateOverlay() {
  const phase = useGameStore((state) => state.phase)
  const lives = useGameStore((state) => state.lives)
  const restart = useGameStore((state) => state.restart)
  if (!hasRunEnded(phase)) return null

  const won = hasPlayerWon(phase)
  return (
    <dialog open className="end-overlay" aria-labelledby="end-title">
      <p className="utility-label">{won ? 'Realm secure' : 'Defense failed'}</p>
      <h2 id="end-title">
        {won ? 'All waves cleared' : 'The stronghold was breached'}
      </h2>
      <p>{outcomeSummary(won, lives)}</p>
      <button type="button" className="primary-action" onClick={restart}>
        Play again
      </button>
    </dialog>
  )
}
