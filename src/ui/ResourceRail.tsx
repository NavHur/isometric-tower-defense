import { WAVES } from '../game/config/waves'
import { useGameStore } from '../game/state/useGameStore'

function GameIdentity() {
  return (
    <div className="game-identity">
      <span className="signal-dot" aria-hidden="true" />
      <div>
        <p>Enchanted pass</p>
        <h1>Hold the Line</h1>
      </div>
    </div>
  )
}

interface ResourceProps {
  label: string
  value: number | string
}

function Resource({ label, value }: ResourceProps) {
  return (
    <div>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  )
}

export function ResourceRail() {
  const currency = useGameStore((state) => state.currency)
  const lives = useGameStore((state) => state.lives)
  const currentWave = useGameStore((state) => state.currentWave)
  const enemies = useGameStore((state) => state.enemies.length)

  return (
    <header className="resource-rail">
      <GameIdentity />
      <dl className="resources" aria-label="Run resources">
        <Resource label="Gold" value={currency} />
        <Resource label="Lives" value={lives} />
        <Resource label="Wave" value={`${currentWave}/${WAVES.length}`} />
        <Resource label="Threats" value={enemies} />
      </dl>
    </header>
  )
}
