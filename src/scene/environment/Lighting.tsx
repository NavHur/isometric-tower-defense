import { useThree } from '@react-three/fiber'
import { fitBoard, turnFromLandscape } from '../camera/boardView'

export function Lighting() {
  const size = useThree((state) => state.size)
  // The sun turns with the view, so pieces are shaded alike from either side.
  const turn = turnFromLandscape(fitBoard(size).view)
  return (
    <>
      <hemisphereLight color="#f9fcfb" groundColor="#61796f" intensity={1.55} />
      <group rotation={[0, turn, 0]}>
        <directionalLight
          position={[-7, 14, 9]}
          intensity={2.25}
          color="#fff8e8"
          castShadow
          shadow-bias={-0.0004}
          shadow-normalBias={0.035}
          shadow-mapSize={[2048, 2048]}
          shadow-camera-left={-12}
          shadow-camera-right={12}
          shadow-camera-top={12}
          shadow-camera-bottom={-12}
        />
      </group>
    </>
  )
}
