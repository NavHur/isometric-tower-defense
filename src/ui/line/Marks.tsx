import { useShallow } from 'zustand/react/shallow'
import { hasRunEnded } from '../../game/runPhase'
import type { RunSession } from '../../game/session/runSession'
import { useGameStore } from '../../game/state/useGameStore'
import type { CustomProperties } from '../customProperties'
import { Piece } from '../Piece'
import { fallenMarks, tallestPile } from './fallenMarks'
import type { FallenMark } from './fallenMarks'

function markStyle({ at, under }: FallenMark): CustomProperties {
  return { '--at': at, '--under': under }
}

/** The latest wave's walks, or the whole run's once it has ended. */
function walksShown({ phase, currentWave, endedWalks }: RunSession) {
  if (hasRunEnded(phase)) return endedWalks
  return endedWalks.filter(({ wave }) => wave === currentWave)
}

/** Where the creatures were stopped, a bar for each. */
export function Marks() {
  const walks = useGameStore(useShallow(walksShown))
  const currentWave = useGameStore((state) => state.currentWave)
  const marks = fallenMarks(walks)
  const pileStyle: CustomProperties = { '--tallest': tallestPile(marks) }
  return (
    <div className="marks" style={pileStyle}>
      {marks.map((mark) => (
        <span
          key={mark.key}
          className="mark"
          style={markStyle(mark)}
          data-earlier={mark.wave < currentWave || undefined}
        >
          <Piece piece={mark.enemyKind} />
        </span>
      ))}
    </div>
  )
}
