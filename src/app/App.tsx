import { useEffect, useState } from 'react'
import { useGameStore } from '../game/state/useGameStore'
import { Band } from '../ui/Band'
import { Stage } from '../ui/island/Stage'
import type { BoardStatus } from '../ui/island/Stage'

function useEscapeDropsAim() {
  useEffect(() => {
    function dropAim(event: KeyboardEvent) {
      if (event.key === 'Escape') useGameStore.getState().dropAim()
    }
    globalThis.addEventListener('keydown', dropAim)
    return () => globalThis.removeEventListener('keydown', dropAim)
  }, [])
}

export function App() {
  const [status, setStatus] = useState<BoardStatus>('loading')
  useEscapeDropsAim()

  return (
    <main className="game">
      <Stage status={status} onStatus={setStatus} />
      <Band isBoardReady={status === 'ready'} />
    </main>
  )
}
