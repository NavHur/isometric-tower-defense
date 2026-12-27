import { useEffect } from 'react'
import { Board } from './board/Board'
import { IsometricCamera } from './camera/IsometricCamera'
import { Lighting } from './environment/Lighting'
import { GameLoop } from './GameLoop'
import { MODEL_PATHS } from './assets/modelPaths'
import { useKenneyModel } from './assets/useKenneyModel'
import { CLAY } from './palette'
import { Pieces } from './Pieces'

type GameSceneProps = {
  /** Told once every model is on the board. */
  onReady: () => void
  onZoom: (magnification: number) => void
  fits: number
}

export function GameScene({ onReady, onZoom, fits }: GameSceneProps) {
  // The one model a new board does not show yet; the rest suspend on their own.
  useKenneyModel(MODEL_PATHS.arcaneTower)
  useEffect(onReady, [onReady])

  return (
    <>
      <color attach="background" args={[CLAY]} />
      <IsometricCamera onZoom={onZoom} fits={fits} />
      <Lighting />
      <GameLoop />
      <Board />
      <Pieces />
    </>
  )
}
