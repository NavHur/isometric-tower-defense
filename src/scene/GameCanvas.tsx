import { useCursor } from '@react-three/drei'
import { Canvas } from '@react-three/fiber'
import { Suspense } from 'react'
import { GameScene } from './GameScene'
import { useGameStore } from '../game/state/useGameStore'

/** Shows a hand over any hex the pointer can act on. */
function AimCursor() {
  useCursor(useGameStore((state) => state.aim !== null))
  return null
}

type GameCanvasProps = {
  onReady: () => void
  onZoom: (magnification: number) => void
  fits: number
}

export function GameCanvas({ onReady, onZoom, fits }: GameCanvasProps) {
  const dropAim = useGameStore((state) => state.dropAim)
  return (
    <Canvas
      dpr={[1, 2]}
      shadows="basic"
      gl={{ antialias: true }}
      // Out of the layout's flow, so its size can never hold the stage open.
      style={{ position: 'absolute' }}
      onPointerMissed={dropAim}
    >
      <Suspense fallback={null}>
        <GameScene onReady={onReady} onZoom={onZoom} fits={fits} />
      </Suspense>
      <AimCursor />
    </Canvas>
  )
}
