export interface HexPosition {
  q: number
  r: number
}

export interface HexPoint {
  q: number
  r: number
}

export type GamePhase =
  | 'ready'
  | 'wave-active'
  | 'intermission'
  | 'victory'
  | 'defeat'

export type EnemyKind = 'normal' | 'fast'
export type TowerKind = 'pulseTower'

export interface TowerState {
  id: string
  kind: TowerKind
  position: HexPosition
  cooldownRemaining: number
  targetEnemyId: string | null
}

export interface EnemyState {
  id: string
  kind: EnemyKind
  health: number
  pathProgress: number
}

export interface ProjectileState {
  id: string
  sourceTowerId: string
  targetEnemyId: string
  damage: number
  travelDuration: number
  travelRemaining: number
}

export interface PendingSpawn {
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

export interface SimulationState {
  phase: GamePhase
  isPaused: boolean
  currency: number
  lives: number
  currentWave: number
  selectedBuild: TowerKind | null
  hoveredTile: HexPosition | null
  placementMessage: string | null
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
export interface ImpactEvent {
  kind: 'impact'
  projectileId: string
  targetEnemyId: string
  /** Where the target stood when the projectile landed. */
  at: HexPoint
}

/** An enemy's health reached zero and its reward was paid. */
export interface KillEvent {
  kind: 'kill'
  enemyId: string
  reward: number
}

/** An enemy reached the end of the route and took lives with it. */
export interface LeakEvent {
  kind: 'leak'
  enemyId: string
  livesLost: number
}

/** Something one fixed step of the simulation made happen. */
export type StepEvent = ImpactEvent | KillEvent | LeakEvent

/** The state after one fixed step and what happened during it, in order. */
export interface StepOutcome {
  state: SimulationState
  events: readonly StepEvent[]
}
