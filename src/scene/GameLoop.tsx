import { useFrame } from '@react-three/fiber'
import { useGameStore } from '../game/state/useGameStore'

/** Hands each rendered frame's time to the run session. */
export function GameLoop() {
  useFrame((_, delta) => useGameStore.getState().advanceFrame(delta))
  return null
}
