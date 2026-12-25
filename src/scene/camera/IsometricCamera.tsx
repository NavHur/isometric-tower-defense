import { MapControls, OrthographicCamera } from '@react-three/drei'
import { useThree } from '@react-three/fiber'
import { baselineZoom } from './baselineZoom'
import { CAMERA_POSITION } from './cameraView'

export function IsometricCamera() {
  const { height, width } = useThree((state) => state.size)
  const canvas = useThree((state) => state.gl.domElement)
  const updateHover = useThree((state) => state.events.update)
  const zoom = baselineZoom(width, height)

  // Zooming moves the board under a still pointer, so raycast the hover again.
  // A middle drag keeps zooming over the HUD, where the last position is stale.
  function refreshHover() {
    if (canvas.matches(':hover')) updateHover?.()
  }

  return (
    <>
      <OrthographicCamera
        makeDefault
        position={CAMERA_POSITION}
        zoom={zoom}
        near={0.1}
        far={100}
        onUpdate={(camera) => camera.lookAt(0, 0, 0)}
      />
      <MapControls
        enablePan={false}
        enableRotate={false}
        enableDamping
        dampingFactor={0.08}
        minZoom={zoom}
        maxZoom={zoom * 1.6}
        target={[0, 0, 0]}
        onChange={refreshHover}
      />
    </>
  )
}
