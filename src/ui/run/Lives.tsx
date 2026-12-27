import { STARTING_LIVES } from '../../game/config/balance'
import { useGameStore } from '../../game/state/useGameStore'
import { livesLeft } from '../words'

/** One pip per life, hollow once lost, where the road meets the castle. */
export function Lives() {
  const lives = useGameStore((state) => state.lives)
  return (
    <div className="lives">
      <div className="pictured pips" aria-hidden="true">
        {Array.from({ length: STARTING_LIVES }, (_, pip) => (
          <i key={pip} data-lost={pip >= lives || undefined} />
        ))}
      </div>
      <p>
        <strong>{livesLeft(lives)}</strong>
      </p>
    </div>
  )
}
