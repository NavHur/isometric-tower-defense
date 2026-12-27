import { useShallow } from 'zustand/react/shallow'
import { WAVES } from '../../game/config/waves'
import { canStartWave, isWavePaused } from '../../game/runPhase'
import type { RunSession } from '../../game/session/runSession'
import { useGameStore } from '../../game/state/useGameStore'
import type { EnemyKind } from '../../game/types/towerDefense'
import { Piece } from '../Piece'
import { LONGEST_WAVE_NEWS, pausedWave, waveForecast, waveLeft } from '../words'
import { Sentence } from './Sentence'

/** Who has yet to step out of the gate, in order, this wave or the next. */
function creaturesToCome({
  phase,
  currentWave,
  pendingSpawns,
}: RunSession): EnemyKind[] {
  const spawns = canStartWave(phase) ? WAVES[currentWave] : pendingSpawns
  return spawns.map(({ kind }) => kind)
}

function waveNews(run: RunSession): string {
  if (canStartWave(run.phase)) return waveForecast(creaturesToCome(run))
  const say = isWavePaused(run.phase) ? pausedWave : waveLeft
  return say(run.enemies.length, run.pendingSpawns.length)
}

/** The wave under way, or the next one before it starts. */
function shownWave({ phase, currentWave }: RunSession): number {
  return canStartWave(phase) ? currentWave + 1 : currentWave
}

function Queue({ kinds }: { kinds: readonly EnemyKind[] }) {
  // The queue only ever loses its first creature, so places count from the end.
  const queue = kinds.map((kind, index) => ({
    kind,
    place: kinds.length - index,
  }))
  return (
    <span className="queue">
      {queue.map(({ kind, place }) => (
        <span key={place}>
          <Piece piece={kind} />
        </span>
      ))}
    </span>
  )
}

export function ComingWave() {
  const kinds = useGameStore(useShallow(creaturesToCome))
  const news = useGameStore(waveNews)
  const wave = useGameStore(shownWave)
  return (
    <div className="coming">
      <div className="pictured">
        <strong>
          Wave {wave} of {WAVES.length}
        </strong>
        <Queue kinds={kinds} />
      </div>
      <Sentence longest={LONGEST_WAVE_NEWS}>{news}</Sentence>
    </div>
  )
}
