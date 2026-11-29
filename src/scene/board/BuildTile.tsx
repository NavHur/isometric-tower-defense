import type { ThreeEvent } from '@react-three/fiber'
import { useBuildTargetView } from '../../game/buildMode/useBuildMode'
import { useGameStore } from '../../game/state/useGameStore'
import type { HexPosition } from '../../game/types/towerDefense'
import { hexToWorld } from '../../game/utils/hexCoordinates'
import { KenneyModel } from '../assets/KenneyModel'
import { MODEL_PATHS } from '../assets/modelPaths'
import { BUILD_TARGET_LIFT } from './buildTarget'

const HOVER_OPACITY = 0.34

interface BuildTileProps {
  position: HexPosition
}

function stopPropagation(event: ThreeEvent<MouseEvent>) {
  event.stopPropagation()
}

/** Pointer handlers that hover, and on click build on, one grass hex. */
function useBuildTargetHandlers(position: HexPosition) {
  const enterTile = useGameStore((state) => state.enterTile)
  const leaveTile = useGameStore((state) => state.leaveTile)
  const activateTile = useGameStore((state) => state.activateTile)

  return {
    onClick: (event: ThreeEvent<MouseEvent>) => {
      event.stopPropagation()
      activateTile(position)
    },
    onPointerEnter: (event: ThreeEvent<PointerEvent>) => {
      event.stopPropagation()
      const building = useGameStore.getState().buildMode.selectedBuild !== null
      document.body.style.cursor = building ? 'crosshair' : 'default'
      enterTile(position)
    },
    onPointerLeave: () => {
      document.body.style.cursor = 'default'
      leaveTile(position)
    },
  }
}

function BuildTarget({ position }: BuildTileProps) {
  const view = useBuildTargetView(position)
  const { onClick, onPointerEnter, onPointerLeave } =
    useBuildTargetHandlers(position)

  return (
    <mesh
      position={[0, BUILD_TARGET_LIFT, 0]}
      onClick={onClick}
      onContextMenu={stopPropagation}
      onPointerEnter={onPointerEnter}
      onPointerLeave={onPointerLeave}
    >
      <cylinderGeometry args={[0.55, 0.55, 0.055, 6]} />
      <meshBasicMaterial
        transparent
        opacity={view === 'hidden' ? 0 : HOVER_OPACITY}
        color={view === 'blocked' ? '#c84c4c' : '#f9fcfb'}
        depthWrite={false}
      />
    </mesh>
  )
}

export function BuildTile({ position }: BuildTileProps) {
  const [x, , z] = hexToWorld(position)

  return (
    <group position={[x, 0, z]}>
      <group scale={1.025}>
        <KenneyModel
          path={MODEL_PATHS.grass}
          castShadow={false}
          receiveShadow
        />
      </group>
      <BuildTarget position={position} />
    </group>
  )
}
