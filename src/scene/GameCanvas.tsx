import { Canvas } from '@react-three/fiber'
import { Suspense } from 'react'
import { GameScene } from './GameScene'
import { useGameStore } from '../game/state/useGameStore'
import { BuildCursorAdapter } from './useBuildCursorAdapter'

function SceneCanvas() {
  return (
    <Canvas
      dpr={[1, 2]}
      shadows="basic"
      gl={{ antialias: true }}
      fallback={
        <p className="webgl-fallback">
          WebGL is required to view the game board.
        </p>
      }
    >
      <Suspense fallback={null}>
        <GameScene />
      </Suspense>
    </Canvas>
  )
}

export function GameCanvas() {
  return (
    <div
      className="game-canvas"
      data-testid="game-container"
      onContextMenu={(event) => {
        event.preventDefault()
        useGameStore.getState().cancelBuild()
      }}
    >
      <SceneCanvas />
      <BuildCursorAdapter />
    </div>
  )
}
