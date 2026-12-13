import { WAVES } from '../game/config/waves'
import { canStartWave, canTogglePause, isWavePaused } from '../game/runPhase'
import { useGameStore } from '../game/state/useGameStore'

const PHASE_LABELS = {
  ready: 'Guardians ready',
  'wave-active': 'Wave in progress',
  paused: 'Simulation paused',
  intermission: 'The pass is clear',
  victory: 'All waves cleared',
  defeat: 'Stronghold breached',
} as const

export function WaveControls() {
  const phase = useGameStore((state) => state.phase)
  const currentWave = useGameStore((state) => state.currentWave)
  const startWave = useGameStore((state) => state.startWave)
  const togglePause = useGameStore((state) => state.togglePause)

  const pauseLabel = isWavePaused(phase) ? 'Resume' : 'Pause'

  return (
    <section className="wave-controls" aria-label="Wave controls">
      <div>
        <p className="utility-label">Status</p>
        <p className="phase-label" aria-live="polite">
          {PHASE_LABELS[phase]}
        </p>
      </div>
      <div className="wave-actions">
        {canStartWave(phase) ? (
          <button type="button" className="primary-action" onClick={startWave}>
            Start wave {Math.min(currentWave + 1, WAVES.length)}
          </button>
        ) : null}
        {canTogglePause(phase) ? (
          <button
            type="button"
            className="secondary-action"
            onClick={togglePause}
          >
            {pauseLabel}
          </button>
        ) : null}
      </div>
    </section>
  )
}
