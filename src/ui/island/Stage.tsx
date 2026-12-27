import { memo, useCallback, useRef } from 'react'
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

/** The island and nothing else: no panel is ever drawn over it. */
export function Stage({ status, onStatus }: StageProps) {
  const stage = useRef<HTMLDivElement>(null)
  const reportReady = useCallback(() => onStatus('ready'), [onStatus])
  const followZoom = useCallback((magnification: number) => {
    stage.current?.style.setProperty('--magnification', String(magnification))
  }, [])

  return (
    <div className="stage" ref={stage} data-testid="stage">
      <BoardErrorBoundary
        fallback={<BoardFailure />}
        onFail={() => onStatus('failed')}
      >
        <Island onReady={reportReady} onZoom={followZoom} />
      </BoardErrorBoundary>
      {status === 'loading' ? (
        <p className="board-note">Setting out the island</p>
      ) : null}
      {status === 'ready' ? <HexButtons /> : null}
    </div>
  )
}
