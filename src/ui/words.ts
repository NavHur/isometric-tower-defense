import { ENEMY_STATS, TOWER_STATS } from '../game/config/balance'
import type { HexReading } from '../game/session/aimReading'
import type { EndedWalk } from '../game/session/runSession'
import type { EnemyKind, EnemyState } from '../game/types/towerDefense'
import { WAVES } from '../game/config/waves'
import { ROUTE_LENGTH, hasReachedCastle } from '../game/route'
import { heldSteps } from '../game/rules/roadReach'
import type { Stretch } from '../game/rules/roadReach'

const { cost, damage, cooldown } = TOWER_STATS.pulseTower

/** What the player calls each creature. */
const CREATURE_NAMES = {
  normal: { one: 'goblin', many: 'goblins' },
  fast: { one: 'fast slime', many: 'fast slimes' },
} satisfies Record<EnemyKind, { one: string; many: string }>

function count(amount: number, one: string, many: string): string {
  return `${amount} ${amount === 1 ? one : many}`
}

/** A length of road, such as "5 steps". */
export function stepsOfRoad(steps: number): string {
  if (steps > 0 && steps < 0.5) return 'less than 1 step'
  return count(Math.round(steps), 'step', 'steps')
}

/** A length of road and where it lies, for a player who can't see it drawn. */
export function stepsInPlace(stretches: readonly Stretch[]): string {
  const held = stepsOfRoad(heldSteps(stretches))
  const places = stretches.map(
    ({ from, to }) => `around step ${Math.round((from + to) / 2)}`,
  )
  if (stretches.length < 2) return [held, ...places].join(', ')
  const parts = stretches.map(({ from, to }, index) => {
    const halfSteps = Math.round((to - from) * 2)
    return `${halfSteps / 2} ${places[index]}`
  })
  return `${held}, ${parts.join(' and ')}`
}

export function livesLeft(lives: number): string {
  return count(lives, 'life', 'lives')
}

/** How many rune tower hits a creature takes from this health. */
export function hitsToFell(health: number): number {
  return Math.ceil(health / damage)
}

/** What a tower at the hex would do, or what the one there does. */
export function hexSentence(
  hex: HexReading,
  held = stepsOfRoad(hex.steps),
): string {
  if (hex.kind === 'tower')
    return `This tower holds ${held}. It fires every ${cooldown} s at the creature nearest the castle.`
  const short = hex.goldShort > 0 ? ` You need ${hex.goldShort} more gold.` : ''
  if (hex.steps === 0)
    return `No road in reach. A rune tower here would hold nothing.${short}`
  return `A rune tower here would hold ${held}.${short}`
}

/** No sentence about a hex is longer than this one. */
export const LONGEST_HEX_SENTENCE = hexSentence({ kind: 'tower', steps: 0.4 })

/** Who a wave sends, and the hits that stop each: "8 goblins, 3 hits each." */
export function waveForecast(kinds: readonly EnemyKind[]): string {
  return (['normal', 'fast'] as const)
    .flatMap((kind) => {
      const { one, many } = CREATURE_NAMES[kind]
      const amount = kinds.filter((other) => other === kind).length
      const hits = hitsToFell(ENEMY_STATS[kind].health)
      return amount === 0
        ? []
        : [`${count(amount, one, many)}, ${hits} hits each.`]
    })
    .join(' ')
}

function longestOf(sentences: readonly string[]): string {
  let longest = ''
  for (const sentence of sentences) {
    if (sentence.length > longest.length) longest = sentence
  }
  return longest
}

/** What is left of a wave: "3 on the road, 5 still to come." */
export function waveLeft(onRoad: number, toCome: number): string {
  return `${onRoad} on the road, ${toCome === 0 ? 'none' : toCome} still to come.`
}

export const PAUSED_NEWS = 'Paused. You can still build.'

/** What a paused wave says: that it waits, and what is left of it. */
export function pausedWave(onRoad: number, toCome: number): string {
  return `${PAUSED_NEWS} ${waveLeft(onRoad, toCome)}`
}

/** Where a creature is and what it can take, for a player who can't see it. */
export function walkerSentence({
  kind,
  health,
  pathProgress,
}: Pick<EnemyState, 'kind' | 'health' | 'pathProgress'>): string {
  const along = `${Math.floor(pathProgress)} of ${ROUTE_LENGTH} steps along the road`
  const hits = count(hitsToFell(health), 'hit', 'hits')
  return `A ${CREATURE_NAMES[kind].one}, ${along}, ${hits} left.`
}

const LARGEST_WAVE = Math.max(...WAVES.map((wave) => wave.length))

/** Nothing the band says about a wave is longer than this. */
export const LONGEST_WAVE_NEWS = longestOf([
  ...WAVES.map((wave) => waveForecast(wave.map(({ kind }) => kind))),
  pausedWave(LARGEST_WAVE, LARGEST_WAVE),
])

export const BUILD_LABEL = `Build, ${cost} gold`

/** How a run ended, as its heading. */
export function runResult(hasWon: boolean, wave: number): string {
  return hasWon ? 'You held the line' : `The line broke in wave ${wave}`
}

/** How a run went, once it has ended. */
export function runSummary(walks: readonly EndedWalk[], steps: number): string {
  const through = walks.filter((walk) =>
    hasReachedCastle(walk.pathProgress),
  ).length
  const fell = count(walks.length - through, 'creature', 'creatures')
  const reached = through === 0 ? 'none' : String(through)
  const held = `${Math.round(steps)} of ${ROUTE_LENGTH} steps`
  return `${fell} fell, ${reached} reached the castle, and your towers held ${held}.`
}
