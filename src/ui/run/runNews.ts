import { WAVES } from '../../game/config/waves'
import { hasPlayerWon, hasRunEnded } from '../../game/runPhase'
import type { RunSession } from '../../game/session/runSession'
import { heldSteps, roadReach } from '../../game/rules/roadReach'
import {
  PAUSED_NEWS,
  livesLeft,
  runResult,
  runSummary,
  stepsOfRoad,
} from '../words'

function towerNews({ towers, currency }: RunSession): string | null {
  const built = towers.at(-1)
  if (!built) return null
  const steps = stepsOfRoad(heldSteps(roadReach(built)))
  return `Rune tower built. It holds ${steps}. ${currency} gold left.`
}

function endNews({ phase, currentWave, endedWalks, towers }: RunSession) {
  const held = heldSteps(towers.flatMap((tower) => roadReach(tower)))
  const result = runResult(hasPlayerWon(phase), currentWave)
  return `${result}. ${runSummary(endedWalks, held)}`
}

function phaseNews(run: RunSession): string | null {
  if (hasRunEnded(run.phase)) return endNews(run)
  const wave = `Wave ${run.currentWave} of ${WAVES.length}`
  const news = {
    ready: 'New run. Nothing is built yet.',
    'wave-active': `${wave} is on the road.`,
    paused: PAUSED_NEWS,
    intermission: `${wave} is over. ${run.currency} gold, ${livesLeft(run.lives)}.`,
  }
  return news[run.phase]
}

function leakNews(lost: number): string | null {
  if (lost <= 0) return null
  const who = lost === 1 ? 'A creature' : `${lost} creatures`
  return `${who} reached the castle.`
}

/** What to say aloud after a change, or null when nothing needs saying. */
export function runNews(run: RunSession, before: RunSession): string | null {
  const leak = leakNews(before.lives - run.lives)
  // The leak that ends a wave or the run changes both at once.
  if (run.phase !== before.phase)
    return [leak, phaseNews(run)].filter(Boolean).join(' ')
  if (run.towers.length > before.towers.length) return towerNews(run)
  return leak === null ? null : `${leak} ${livesLeft(run.lives)} left.`
}
