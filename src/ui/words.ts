import { ENEMY_STATS, TOWER_STATS } from '../game/config/balance'
import type { HexReading } from '../game/session/aimReading'
import type { EndedWalk } from '../game/session/runSession'
import type { EnemyKind } from '../game/types/towerDefense'
import { hasReachedCastle } from '../game/route'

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

export function livesLeft(lives: number): string {
  return count(lives, 'life', 'lives')
}

/** How many rune tower hits a creature takes from this health. */
export function hitsToFell(health: number): number {
  return Math.ceil(health / damage)
}

/** What a tower at the hex would do, or what the one there does. */
export function hexSentence(hex: HexReading): string {
  const held = stepsOfRoad(hex.steps)
  if (hex.kind === 'tower')
    return `This tower holds ${held}. Every ${cooldown} s it hits the creature there nearest the castle.`
  if (hex.steps === 0)
    return 'No road in reach. A rune tower here would hold nothing.'
  if (hex.goldShort > 0)
    return `A rune tower here would hold ${held}. You need ${hex.goldShort} more gold.`
  return `A rune tower here would hold ${held}.`
}

type CreatureGroup = { readonly words: string; readonly hits: number }

function creatureGroups(kinds: readonly EnemyKind[]): CreatureGroup[] {
  return (['normal', 'fast'] as const).flatMap((kind) => {
    const { one, many } = CREATURE_NAMES[kind]
    const amount = kinds.filter((other) => other === kind).length
    const hits = hitsToFell(ENEMY_STATS[kind].health)
    return amount === 0 ? [] : [{ words: count(amount, one, many), hits }]
  })
}

/** Who is in a group of creatures: "6 goblins and 6 fast slimes". */
export function creatureCount(kinds: readonly EnemyKind[]): string {
  return creatureGroups(kinds)
    .map(({ words }) => words)
    .join(' and ')
}

/** Who a wave sends, and the hits that stop each: "8 goblins, 3 hits each." */
export function waveForecast(kinds: readonly EnemyKind[]): string {
  return creatureGroups(kinds)
    .map(({ words, hits }) => `${words}, ${hits} hits each.`)
    .join(' ')
}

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
  return `${fell} fell, ${reached} reached the castle, and your towers held ${stepsOfRoad(steps)}.`
}
