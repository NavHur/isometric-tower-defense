import type { RunPhase } from '../runPhase'

export type HexPosition = {
  q: number
  r: number
}

export type HexPoint = {
  q: number
  r: number
}

export type EnemyKind = 'normal' | 'fast'
export type TowerKind = 'pulseTower'

export type TowerState = {
  id: string
  kind: TowerKind
  position: HexPosition
  cooldownRemaining: number
  targetEnemyId: string | null
}

export type EnemyState = {
  id: string
  kind: EnemyKind
  health: number
  pathProgress: number
}

export type ProjectileState = {
  id: string
  sourceTowerId: string
  targetEnemyId: string
  damage: number
  travelDuration: number
  travelRemaining: number
}

export type PendingSpawn = {
  kind: EnemyKind
  delay: number
}

export type PlacementFailure =
  | 'not-buildable'
  | 'occupied'
  | 'insufficient-funds'
  | 'game-ended'

export type PlacementResult =
  | { ok: true; towerId: string }
  | { ok: false; reason: PlacementFailure }

/** A placement request from the build tool, which may have nothing selected. */
export type PlacementAttempt =
  | PlacementResult
  | { ok: false; reason: 'no-build-selected' }

export type SimulationState = {
  phase: RunPhase
  currency: number
  lives: number
  currentWave: number
  towers: readonly TowerState[]
  enemies: readonly EnemyState[]
  projectiles: readonly ProjectileState[]
  pendingSpawns: readonly PendingSpawn[]
  spawnCountdown: number
  nextTowerId: number
  nextEnemyId: number
  nextProjectileId: number
}

/** A projectile reached its living target and dealt its damage. */
export type ImpactEvent = {
  kind: 'impact'
  projectileId: string
  targetEnemyId: string
  /** Where the target stood when the projectile landed. */
  at: HexPoint
}

/** An enemy's health reached zero and its reward was paid. */
export type KillEvent = {
  kind: 'kill'
  enemyId: string
  reward: number
}

/** An enemy reached the end of the route and took lives with it. */
export type LeakEvent = {
  kind: 'leak'
  enemyId: string
  livesLost: number
}

/** Something one fixed step of the simulation made happen. */
export type StepEvent = ImpactEvent | KillEvent | LeakEvent

/** The state after one fixed step and what happened during it, in order. */
export type StepOutcome = {
  state: SimulationState
  events: readonly StepEvent[]
}
