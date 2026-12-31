import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import type { Group } from 'three'
import { routeHeadingAt, routePointAt } from '../../game/route'
import type { EnemyState } from '../../game/types/towerDefense'
import { HEX_STEPS, hexToWorld } from '../../game/utils/hexCoordinates'
import { usePrefersReducedMotion } from '../../motion/usePrefersReducedMotion'
import { TabletopShadow } from '../effects/TabletopShadow'

type EnemyProps = {
  enemy: EnemyState
}

function Goblin() {
  return (
    <group>
      <mesh position={[0, 0.25, 0]} castShadow>
        <dodecahedronGeometry args={[0.2, 0]} />
        <meshStandardMaterial color="#5f9f4a" roughness={0.86} />
      </mesh>
      <mesh position={[0, 0.49, 0.015]} castShadow>
        <dodecahedronGeometry args={[0.18, 0]} />
        <meshStandardMaterial color="#78b958" roughness={0.84} />
      </mesh>
      {[-1, 1].map((side) => (
        <mesh
          key={side}
          position={[side * 0.19, 0.51, 0]}
          rotation={[0, 0, (side * -Math.PI) / 2]}
          castShadow
        >
          <coneGeometry args={[0.075, 0.2, 4]} />
          <meshStandardMaterial color="#78b958" roughness={0.84} />
        </mesh>
      ))}
      {[-1, 1].map((side) => (
        <mesh key={side} position={[side * 0.065, 0.53, 0.16]}>
          <sphereGeometry args={[0.026, 6, 4]} />
          <meshBasicMaterial color="#243247" />
        </mesh>
      ))}
      <mesh position={[0.21, 0.24, 0]} rotation={[0, 0, -0.28]} castShadow>
        <cylinderGeometry args={[0.025, 0.035, 0.46, 5]} />
        <meshStandardMaterial color="#7a5036" roughness={0.95} />
      </mesh>
      <mesh position={[0.26, 0.45, 0]} castShadow>
        <dodecahedronGeometry args={[0.08, 0]} />
        <meshStandardMaterial color="#66739a" roughness={0.9} />
      </mesh>
    </group>
  )
}

function SlimeEye({ side }: { side: number }) {
  return (
    <group position={[side * 0.08, 0.3, 0.235]}>
      <mesh>
        <sphereGeometry args={[0.045, 8, 6]} />
        <meshBasicMaterial color="#f9fcfb" />
      </mesh>
      <mesh position={[0, 0, 0.038]}>
        <sphereGeometry args={[0.02, 6, 4]} />
        <meshBasicMaterial color="#243247" />
      </mesh>
    </group>
  )
}

function Slime() {
  return (
    <group>
      <mesh position={[0, 0.23, 0]} scale={[1, 0.78, 1]} castShadow>
        <icosahedronGeometry args={[0.27, 2]} />
        <meshStandardMaterial color="#55b9df" roughness={0.55} />
      </mesh>
      {[-1, 1].map((side) => (
        <SlimeEye key={side} side={side} />
      ))}
    </group>
  )
}

const CREATURES = {
  normal: { Model: Goblin, speed: 6, shadowRadius: 0.34, scale: 0.88 },
  fast: { Model: Slime, speed: 8.5, shadowRadius: 0.3, scale: 0.82 },
}

/** Hops a creature along, unless the player asked for less motion. */
function useHop(speed: number) {
  const creature = useRef<Group>(null)
  const elapsed = useRef(0)
  const prefersReducedMotion = usePrefersReducedMotion()

  useFrame((_, delta) => {
    if (!creature.current) return
    elapsed.current = prefersReducedMotion ? 0 : elapsed.current + delta
    creature.current.position.y =
      Math.abs(Math.sin(elapsed.current * speed)) * 0.055
  })

  return creature
}

export function Enemy({ enemy }: EnemyProps) {
  const { Model, speed, shadowRadius, scale } = CREATURES[enemy.kind]
  const creature = useHop(speed)
  const [x, , z] = hexToWorld(routePointAt(enemy.pathProgress))
  const heading = HEX_STEPS[routeHeadingAt(enemy.pathProgress)]
  const [headingX, , headingZ] = hexToWorld(heading)
  const rotation = Math.atan2(headingX, headingZ)

  return (
    <group position={[x, 0.215, z]} rotation={[0, rotation, 0]}>
      <TabletopShadow radius={shadowRadius} y={0.008} />
      <group ref={creature} scale={scale}>
        <Model />
      </group>
    </group>
  )
}
