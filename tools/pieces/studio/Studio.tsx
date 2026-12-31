import { OrthographicCamera } from '@react-three/drei'
import { Canvas, useFrame } from '@react-three/fiber'
import { Suspense, useState } from 'react'
import type { ReactNode } from 'react'
import { LANDSCAPE_VIEW } from '../../../src/scene/camera/boardView'
import { Lighting } from '../../../src/scene/environment/Lighting'
import { PICTURES } from '../../../src/ui/pictures'
import type { PictureName } from '../../../src/ui/pictures'
import { cutOut } from './cutOut'

/** Wider than tall, so the light falls as it does on the landscape island. */
const CANVAS_SIZE = { width: 1024, height: 512 }
/** Pixels per world unit. Every piece fits, larger than its picture. */
const ZOOM = 260
/** How high the camera looks, halfway up the tallest piece. */
const MIDDLE = 0.7

const [CAMERA_X, CAMERA_Y, CAMERA_Z] = LANDSCAPE_VIEW.camera

type ShutterProps = { onFrame: (canvas: HTMLCanvasElement) => void }

/** Draws one frame once the models have loaded, and hands it over. */
function Shutter({ onFrame }: ShutterProps) {
  useFrame(({ gl, scene, camera }) => {
    gl.render(scene, camera)
    onFrame(gl.domElement)
  }, 1)
  return null
}

type StudioProps = {
  piece: PictureName
  children: ReactNode
}

/** Shows `children` on a clear ground, and then the picture it took of them. */
export function Studio({ piece, children }: StudioProps) {
  const [picture, setPicture] = useState<string | null>(null)
  if (picture !== null) return <img src={picture} alt={piece} />
  return (
    <Canvas dpr={1} style={CANVAS_SIZE}>
      <Suspense fallback={null}>
        <OrthographicCamera
          makeDefault
          position={[CAMERA_X, CAMERA_Y + MIDDLE, CAMERA_Z]}
          zoom={ZOOM}
          onUpdate={(camera) => {
            camera.lookAt(0, MIDDLE, 0)
          }}
        />
        <Lighting />
        {children}
        <Shutter
          onFrame={(canvas) => {
            setPicture(cutOut(canvas, PICTURES[piece]))
          }}
        />
      </Suspense>
    </Canvas>
  )
}
