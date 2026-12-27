import { memo, useCallback, useRef, useState } from 'react'
import { useGameStore } from '../../game/state/useGameStore'
import { BoardErrorBoundary } from '../../scene/BoardErrorBoundary'
import { GameCanvas } from '../../scene/GameCanvas'
import { HexButtons } from './HexButtons'

/** Whether the island can be played on yet. */
export type BoardStatus = 'loading' | 'ready' | 'failed'

const Island = memo(GameCanvas)

function BoardFailure() {
  return (
    <div className="board-note" role="alert">
      <p>The island could not load. It needs WebGL and a working connection.</p>
      <button
        type="button"
        className="action"
        onClick={() => globalThis.location.reload()}
      >
        Reload
      </button>
    </div>
  )
}

type StageProps = {
  status: BoardStatus
  onStatus: (status: BoardStatus) => void
}

/** How far the player has zoomed in, and the way back to the whole island. */
function useZoom() {
  const stage = useRef<HTMLDivElement>(null)
  const magnification = useRef(1)
  const [fits, setFits] = useState(0)
  const onZoom = useCallback((zoomed: number) => {
    magnification.current = zoomed
    stage.current?.style.setProperty('--magnification', String(zoomed))
  }, [])

  // Arrow keys reach every hex, and a closer view leaves some out of sight.
  function showWholeIsland() {
    if (magnification.current > 1) setFits((count) => count + 1)
  }

  return { stage, fits, onZoom, showWholeIsland }
}

/** The island and nothing else: no panel is ever drawn over it. */
export function Stage({ status, onStatus }: StageProps) {
  const { stage, fits, onZoom, showWholeIsland } = useZoom()
  const reportReady = useCallback(() => onStatus('ready'), [onStatus])

  // Nothing may be built on an island that is no longer on show.
  function reportFailure() {
    useGameStore.getState().dropAim()
    onStatus('failed')
  }

  return (
    <div className="stage" ref={stage} data-testid="stage">
      <BoardErrorBoundary fallback={<BoardFailure />} onFail={reportFailure}>
        <Island onReady={reportReady} onZoom={onZoom} fits={fits} />
      </BoardErrorBoundary>
      {status === 'loading' ? (
        <p className="board-note">Setting out the island</p>
      ) : null}
      {status === 'ready' ? <HexButtons onFocus={showWholeIsland} /> : null}
    </div>
  )
}
