import { hasRunEnded } from '../game/runPhase'
import { useGameStore } from '../game/state/useGameStore'
import { RoadLine } from './line/RoadLine'
import { ComingWave } from './run/ComingWave'
import { Lives } from './run/Lives'
import { BuildButton, Purse } from './run/Purse'
import { Result } from './run/Result'
import { RunButton } from './run/RunButton'
import { RunNews } from './run/RunNews'

function RunParts() {
  const hasEnded = useGameStore((state) => hasRunEnded(state.phase))
  if (hasEnded) return <Result />
  return (
    <>
      <ComingWave />
      <Purse />
      <BuildButton />
    </>
  )
}

/** Everything about the run, in a band under the island it never covers. */
export function Band({ isBoardReady }: { isBoardReady: boolean }) {
  return (
    <section className="band" aria-label="Your run">
      <RoadLine />
      <div className="run-row">
        <RunButton isBoardReady={isBoardReady} />
        <RunParts />
        <Lives />
      </div>
      <RunNews />
    </section>
  )
}
