import { useCursor } from '@react-three/drei'
import { Canvas } from '@react-three/fiber'
import { Suspense, startTransition, useEffect, useState } from 'react'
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

/**
 * Mounts the scene in a transition, so the island goes up as soon as its models
 * arrive. Had React shown a fallback first, it would hold them back for 300 ms.
 */
function SceneOnceLoaded({ onReady, onZoom, fits }: GameCanvasProps) {
  const [isMounted, setIsMounted] = useState(false)
  useEffect(() => startTransition(() => setIsMounted(true)), [])
  if (!isMounted) return null
  return <GameScene onReady={onReady} onZoom={onZoom} fits={fits} />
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
        <SceneOnceLoaded onReady={onReady} onZoom={onZoom} fits={fits} />
      </Suspense>
      <AimCursor />
    </Canvas>
  )
}
