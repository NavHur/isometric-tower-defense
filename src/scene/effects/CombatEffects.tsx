import { useFrame } from '@react-three/fiber'
import { useCallback, useEffect, useRef, useState } from 'react'
import type { Ref } from 'react'
import { AdditiveBlending } from 'three'
import type {
  BufferGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  PointLight,
} from 'three'
import { useGameStore } from '../../game/state/useGameStore'
import type { StepEvent } from '../../game/types/towerDefense'
import { hexToWorld } from '../../game/utils/hexCoordinates'
import { usePrefersReducedMotion } from '../../motion/usePrefersReducedMotion'
import { BloomMaterial } from './BloomMaterial'
import { MAGIC_LIGHT_COLOR } from './effectPalette'

const IMPACT_DURATION_SECONDS = 0.3
const IMPACT_HEIGHT = 0.78
const MAX_IMPACTS = 20
const LIGHT_PEAK_INTENSITY = 2.4
const SHARD_DIRECTIONS = [
  [0.78, 0.48, 0.12],
  [-0.56, 0.64, 0.42],
  [0.22, 0.72, -0.68],
  [-0.7, 0.38, -0.44],
] as const

type BloomMesh = Mesh<BufferGeometry, MeshBasicMaterial>

/** How one glow mesh grows and fades over a burst. */
type Pulse = {
  baseScale: number
  growth: number
  peakOpacity: number
}

const CORE_PULSE: Pulse = { baseScale: 0.7, growth: 2.8, peakOpacity: 0.82 }
const HALO_PULSE: Pulse = { baseScale: 0.8, growth: 3.8, peakOpacity: 0.18 }
const RING_PULSE: Pulse = { baseScale: 0.7, growth: 5, peakOpacity: 0.7 }

/** The same glow at one size, for players who asked for less motion. */
function stillPulse({ baseScale, growth, peakOpacity }: Pulse): Pulse {
  return { baseScale: baseScale + growth / 2, growth: 0, peakOpacity }
}

const MOVING_BURST = { core: CORE_PULSE, halo: HALO_PULSE, ring: RING_PULSE }
const STILL_BURST = {
  core: stillPulse(CORE_PULSE),
  halo: stillPulse(HALO_PULSE),
  ring: stillPulse(RING_PULSE),
}

type ImpactEffect = {
  id: string
  position: readonly [number, number, number]
}

type ImpactBurstProps = ImpactEffect & {
  onComplete: (id: string) => void
}

function applyPulse(mesh: BloomMesh | null, pulse: Pulse, progress: number) {
  if (!mesh) return
  mesh.scale.setScalar(pulse.baseScale + progress * pulse.growth)
  mesh.material.opacity = (1 - progress) * pulse.peakOpacity
}

function applyLightPulse(light: PointLight | null, progress: number) {
  if (!light) return
  const fade = 1 - progress
  light.intensity = fade * fade * LIGHT_PEAK_INTENSITY
}

function scatterShards(shards: Group | null, progress: number) {
  if (!shards) return
  for (const [index, shard] of shards.children.entries()) {
    const [x, y, z] = SHARD_DIRECTIONS[index]
    shard.position.set(
      x * progress * 0.72,
      y * progress * 0.55,
      z * progress * 0.72,
    )
    shard.scale.setScalar((1 - progress) * 0.85)
  }
}

function ImpactShards({ ref }: { ref: Ref<Group> }) {
  return (
    <group ref={ref}>
      {SHARD_DIRECTIONS.map((direction, index) => (
        <mesh
          key={direction.join(',')}
          rotation={[index, index * 0.7, index * 0.35]}
        >
          <octahedronGeometry args={[0.055, 0]} />
          <BloomMaterial opacity={0.9} blending={AdditiveBlending} />
        </mesh>
      ))}
    </group>
  )
}

/** Drives one burst's meshes frame by frame and reports when it finishes. */
function useImpactAnimation(burst: typeof MOVING_BURST, onFinish: () => void) {
  const elapsed = useRef(0)
  const finished = useRef(false)
  const core = useRef<BloomMesh>(null)
  const halo = useRef<BloomMesh>(null)
  const ring = useRef<BloomMesh>(null)
  const light = useRef<PointLight>(null)
  const shards = useRef<Group>(null)

  useFrame((_, delta) => {
    elapsed.current += delta
    const progress = Math.min(elapsed.current / IMPACT_DURATION_SECONDS, 1)
    applyPulse(core.current, burst.core, progress)
    applyPulse(halo.current, burst.halo, progress)
    applyPulse(ring.current, burst.ring, progress)
    applyLightPulse(light.current, progress)
    scatterShards(shards.current, progress)

    if (progress === 1 && !finished.current) {
      finished.current = true
      onFinish()
    }
  })

  return { core, halo, ring, light, shards }
}

function ImpactBurst({ id, position, onComplete }: ImpactBurstProps) {
  const prefersReducedMotion = usePrefersReducedMotion()
  const { core, halo, ring, light, shards } = useImpactAnimation(
    prefersReducedMotion ? STILL_BURST : MOVING_BURST,
    () => onComplete(id),
  )

  return (
    <group position={position}>
      <pointLight
        ref={light}
        color={MAGIC_LIGHT_COLOR}
        intensity={LIGHT_PEAK_INTENSITY}
        distance={2.2}
        decay={2}
      />
      <mesh ref={core}>
        <icosahedronGeometry args={[0.13, 1]} />
        <BloomMaterial opacity={CORE_PULSE.peakOpacity} />
      </mesh>
      <mesh ref={halo}>
        <icosahedronGeometry args={[0.2, 2]} />
        <BloomMaterial
          opacity={HALO_PULSE.peakOpacity}
          blending={AdditiveBlending}
        />
      </mesh>
      <mesh ref={ring} position={[0, -0.54, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.08, 0.13, 24]} />
        <BloomMaterial
          opacity={RING_PULSE.peakOpacity}
          blending={AdditiveBlending}
        />
      </mesh>
      {prefersReducedMotion ? null : <ImpactShards ref={shards} />}
    </group>
  )
}

/** One burst per impact the frame reported, keyed apart from earlier runs. */
function impactBursts(
  events: readonly StepEvent[],
  batch: number,
): ImpactEffect[] {
  return events.flatMap((event) => {
    if (event.kind !== 'impact') return []
    const [x, , z] = hexToWorld(event.at)
    return [
      {
        id: `${event.projectileId}:${batch}`,
        position: [x, IMPACT_HEIGHT, z] as const,
      },
    ]
  })
}

export function CombatEffects() {
  const frameEvents = useGameStore((state) => state.frameEvents)
  // Events already on the store at mount belong to a frame before this one.
  const shownEvents = useRef(frameEvents)
  const nextImpactBatch = useRef(0)
  const [impacts, setImpacts] = useState<readonly ImpactEffect[]>([])

  useEffect(() => {
    if (frameEvents === shownEvents.current) return
    shownEvents.current = frameEvents
    const landed = impactBursts(frameEvents, nextImpactBatch.current)
    if (landed.length === 0) return
    nextImpactBatch.current += 1
    setImpacts((current) => [...current, ...landed].slice(-MAX_IMPACTS))
  }, [frameEvents])

  const removeImpact = useCallback((id: string) => {
    setImpacts((current) => current.filter((impact) => impact.id !== id))
  }, [])

  return impacts.map((impact) => (
    <ImpactBurst
      key={impact.id}
      id={impact.id}
      position={impact.position}
      onComplete={removeImpact}
    />
  ))
}
