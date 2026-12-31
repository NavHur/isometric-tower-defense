import { hasPlayerWon } from '../../game/runPhase'
import { heldSteps } from '../../game/rules/roadReach'
import { useRoadHold } from '../../game/state/useAim'
import { useGameStore } from '../../game/state/useGameStore'
import { runResult, runSummary } from '../words'

/** How the run ended, under the line that shows where. */
export function Result() {
  const hasWon = useGameStore((state) => hasPlayerWon(state.phase))
  const wave = useGameStore((state) => state.currentWave)
  const walks = useGameStore((state) => state.endedWalks)
  const { held } = useRoadHold()
  return (
    <div className="result">
      <h2>{runResult(hasWon, wave)}</h2>
      <p>{runSummary(walks, heldSteps(held))}</p>
    </div>
  )
}
