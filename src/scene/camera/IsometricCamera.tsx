import { MapControls, OrthographicCamera } from '@react-three/drei'
import { useThree } from '@react-three/fiber'
import type { OrthographicCamera as OrthographicCameraObject } from 'three'
import { usePrefersReducedMotion } from '../../motion/usePrefersReducedMotion'
import { fitBoard } from './boardView'

const CLOSEST_ZOOM = 1.6

type IsometricCameraProps = {
  /** Told how many times larger than the fitted island the view now is. */
  onZoom: (magnification: number) => void
  /** A new number shows the whole island again. */
  fits: number
}

export function IsometricCamera({ onZoom, fits }: IsometricCameraProps) {
  const size = useThree((state) => state.size)
  const getScene = useThree((state) => state.get)
  const prefersReducedMotion = usePrefersReducedMotion()
  const { view, zoom } = fitBoard(size)
  const [targetX, targetY, targetZ] = view.target
  const [cameraX, cameraY, cameraZ] = view.camera

  // Runs when a new fit sets the camera up, which the controls don't report.
  function settle(camera: OrthographicCameraObject) {
    camera.lookAt(targetX, targetY, targetZ)
    onZoom(camera.zoom / zoom)
  }

  // Zooming moves the board under a still pointer, so raycast the hover again.
  // A middle drag keeps zooming off the canvas, where the last position is stale.
  function followZoom() {
    const { camera, events, gl } = getScene()
    onZoom(camera.zoom / zoom)
    if (gl.domElement.matches(':hover')) events.update?.()
  }

  return (
    <>
      <OrthographicCamera
        key={fits}
        makeDefault
        position={[targetX + cameraX, targetY + cameraY, targetZ + cameraZ]}
        zoom={zoom}
        near={0.1}
        far={100}
        onUpdate={settle}
      />
      <MapControls
        enablePan={false}
        enableRotate={false}
        enableDamping={!prefersReducedMotion}
        dampingFactor={0.08}
        minZoom={zoom}
        maxZoom={zoom * CLOSEST_ZOOM}
        target={[targetX, targetY, targetZ]}
        onChange={followZoom}
      />
    </>
  )
}
