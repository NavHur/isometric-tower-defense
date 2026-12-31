import { ENEMY_STATS, TOWER_STATS } from '../config/balance'
import { WAVES } from '../config/waves'
import { hasReachedCastle, routePointAt } from '../route'
import { selectTarget } from '../rules/selectTarget'
import { canStartWave, hasRunEnded, isWaveRunning } from '../runPhase'
import type { RunOutcome } from '../runPhase'
import type {
  EnemyState,
  ImpactEvent,
  KillEvent,
  LeakEvent,
  ProjectileState,
  SimulationState,
  StepEvent,
  StepOutcome,
  TowerState,
} from '../types/towerDefense'
import { worldDistance } from '../utils/hexCoordinates'

/** Shared by every step that reports nothing, so the reference stays stable. */
export const NO_STEP_EVENTS: readonly StepEvent[] = []

/** Ends the run: nothing more spawns and nothing still in flight lands. */
function endRun(state: SimulationState, outcome: RunOutcome): SimulationState {
  return { ...state, phase: outcome, pendingSpawns: [], projectiles: [] }
}

function spawnEnemies(state: SimulationState, delta: number): SimulationState {
  let countdown = state.spawnCountdown - delta
  const pending = [...state.pendingSpawns]
  const enemies = [...state.enemies]
  let { nextEnemyId } = state

  while (pending.length > 0 && countdown <= 0) {
    enemies.push({
      id: `enemy-${nextEnemyId}`,
      kind: pending[0].kind,
      health: ENEMY_STATS[pending[0].kind].health,
      pathProgress: 0,
    })
    pending.shift()
    nextEnemyId += 1
    countdown += pending[0]?.delay ?? 0
  }

  return {
    ...state,
    enemies,
    pendingSpawns: pending,
    spawnCountdown: Math.max(0, countdown),
    nextEnemyId,
  }
}

type EnemyMovement = { state: SimulationState; leaks: LeakEvent[] }

function moveEnemies(state: SimulationState, delta: number): EnemyMovement {
  let { lives } = state
  const leaks: LeakEvent[] = []
  const enemies = state.enemies.flatMap((enemy) => {
    const pathProgress =
      enemy.pathProgress + ENEMY_STATS[enemy.kind].speed * delta
    if (hasReachedCastle(pathProgress)) {
      // A leak cannot cost more lives than remain, so reports sum to the drop.
      const livesLost = Math.min(ENEMY_STATS[enemy.kind].leakDamage, lives)
      lives -= livesLost
      leaks.push({
        kind: 'leak',
        enemyId: enemy.id,
        enemyKind: enemy.kind,
        livesLost,
      })
      return []
    }
    return [{ ...enemy, pathProgress }]
  })

  const moved = { ...state, enemies, lives }
  return { state: lives === 0 ? endRun(moved, 'defeat') : moved, leaks }
}

/** Advances projectiles in flight; one whose target is gone vanishes unreported. */
function landProjectiles(state: SimulationState, delta: number) {
  const enemiesById = new Map(state.enemies.map((enemy) => [enemy.id, enemy]))
  const impacts: ImpactEvent[] = []
  const damageByEnemy = new Map<string, number>()
  const projectiles = state.projectiles.flatMap((projectile) => {
    const target = enemiesById.get(projectile.targetEnemyId)
    if (!target) return []
    const travelRemaining = projectile.travelRemaining - delta
    if (travelRemaining > 0) return [{ ...projectile, travelRemaining }]
    damageByEnemy.set(
      target.id,
      (damageByEnemy.get(target.id) ?? 0) + projectile.damage,
    )
    impacts.push({
      kind: 'impact',
      projectileId: projectile.id,
      targetEnemyId: target.id,
      at: routePointAt(target.pathProgress),
    })
    return []
  })
  return { projectiles, impacts, damageByEnemy }
}

function resolveProjectiles(
  state: SimulationState,
  delta: number,
): StepOutcome {
  const { projectiles, impacts, damageByEnemy } = landProjectiles(state, delta)

  let { currency } = state
  const kills: KillEvent[] = []
  const enemies = state.enemies.flatMap((enemy) => {
    const health = enemy.health - (damageByEnemy.get(enemy.id) ?? 0)
    if (health <= 0) {
      const { reward } = ENEMY_STATS[enemy.kind]
      currency += reward
      kills.push({
        kind: 'kill',
        enemyId: enemy.id,
        enemyKind: enemy.kind,
        pathProgress: enemy.pathProgress,
        reward,
      })
      return []
    }
    return [{ ...enemy, health }]
  })
  const killedEnemyIds = new Set(kills.map((kill) => kill.enemyId))

  return {
    state: {
      ...state,
      enemies,
      // Shots settle in the same step that kills their target.
      projectiles: projectiles.filter(
        (projectile) => !killedEnemyIds.has(projectile.targetEnemyId),
      ),
      currency,
    },
    events: [...impacts, ...kills],
  }
}

function withCooldownAndTarget(
  tower: TowerState,
  cooldownRemaining: number,
  targetEnemyId: string | null,
): TowerState {
  if (
    cooldownRemaining === tower.cooldownRemaining &&
    targetEnemyId === tower.targetEnemyId
  ) {
    return tower
  }
  return { ...tower, cooldownRemaining, targetEnemyId }
}

function createProjectile(
  tower: TowerState,
  target: EnemyState,
  nextProjectileId: number,
): ProjectileState {
  const stats = TOWER_STATS[tower.kind]
  const targetPoint = routePointAt(target.pathProgress)
  const distance = worldDistance(targetPoint, tower.position)
  const travelDuration = Math.max(0.05, distance / stats.projectileSpeed)
  return {
    id: `projectile-${nextProjectileId}`,
    sourceTowerId: tower.id,
    targetEnemyId: target.id,
    damage: stats.damage,
    travelDuration,
    travelRemaining: travelDuration,
  }
}

function fireTowers(state: SimulationState, delta: number): SimulationState {
  let { nextProjectileId } = state
  const projectiles: ProjectileState[] = [...state.projectiles]
  const towers: TowerState[] = state.towers.map((tower) => {
    const stats = TOWER_STATS[tower.kind]
    const cooldownRemaining = Math.max(0, tower.cooldownRemaining - delta)
    const target = selectTarget(tower, state.enemies)
    if (!target || cooldownRemaining > 0) {
      return withCooldownAndTarget(tower, cooldownRemaining, target?.id ?? null)
    }

    projectiles.push(createProjectile(tower, target, nextProjectileId))
    nextProjectileId += 1
    return {
      ...tower,
      cooldownRemaining: stats.cooldown,
      targetEnemyId: target.id,
    }
  })

  return { ...state, towers, projectiles, nextProjectileId }
}

function resolveWave(state: SimulationState): SimulationState {
  if (
    !isWaveRunning(state.phase) ||
    state.pendingSpawns.length > 0 ||
    state.enemies.length > 0
  ) {
    return state
  }
  if (state.currentWave >= WAVES.length) return endRun(state, 'victory')
  return { ...state, phase: 'intermission' }
}

function reported(events: readonly StepEvent[]): readonly StepEvent[] {
  return events.length === 0 ? NO_STEP_EVENTS : events
}

/**
 * Runs one fixed step and reports what happened in it. A step that ends the
 * run in defeat stops after movement, so it reports leaks but no impacts.
 */
export function advanceGame(
  state: SimulationState,
  delta: number,
): StepOutcome {
  if (!isWaveRunning(state.phase) || delta <= 0)
    return { state, events: NO_STEP_EVENTS }
  const spawned = spawnEnemies(state, delta)
  const moved = moveEnemies(spawned, delta)
  if (hasRunEnded(moved.state.phase))
    return { state: moved.state, events: reported(moved.leaks) }
  const hit = resolveProjectiles(moved.state, delta)
  const fired = fireTowers(hit.state, delta)
  return {
    state: resolveWave(fired),
    events: reported([...moved.leaks, ...hit.events]),
  }
}

export function startNextWave(state: SimulationState): SimulationState {
  if (!canStartWave(state.phase)) return state
  const wave = WAVES.at(state.currentWave)
  if (wave === undefined) return state
  return {
    ...state,
    phase: 'wave-active',
    currentWave: state.currentWave + 1,
    pendingSpawns: wave,
    spawnCountdown: wave[0]?.delay ?? 0,
  }
}
