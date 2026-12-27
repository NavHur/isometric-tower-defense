import { useRef } from 'react'
import type { ThreeEvent } from '@react-three/fiber'
import { isAimedAt } from '../../game/session/runSession'
import { useGameStore } from '../../game/state/useGameStore'
import type { HexPosition } from '../../game/types/towerDefense'
import { HEX_RADIUS, HEX_TARGET_LIFT } from '../camera/boardView'

/** A target covers the grass of its hex, or the tower that stands there. */
const SIZES = {
  grass: { radius: HEX_RADIUS, height: 0.055, middle: HEX_TARGET_LIFT },
  tower: { radius: 0.25, height: 1.17, middle: 0.585 },
}

/** A finger lifting is no change of mind, so a tapped hex stays aimed at. */
function leaveUnlessTouch(event: ThreeEvent<PointerEvent>, hex: HexPosition) {
  if (event.pointerType !== 'touch') useGameStore.getState().leaveHex(hex)
}

type HexTargetProps = {
  position: HexPosition
  on: keyof typeof SIZES
}

/**
 * An unseen pointer target for an open hex. Pointing at it aims there. A press
 * builds only where the player was aiming when it began: a mouse click builds
 * at once, and a first tap only aims, so no tap spends gold unseen.
 *
 * The nearest target keeps the pointer from those behind it, so a press on a
 * tower's roof never builds on the grass the roof hides.
 */
export function HexTarget({ position, on }: HexTargetProps) {
  const pressBuilds = useRef(false)
  const { radius, height, middle } = SIZES[on]

  // Leaving a target behind can drop the aim, so that comes before aiming.
  function aimHere(event: ThreeEvent<PointerEvent>) {
    event.stopPropagation()
    useGameStore.getState().aimAt(position)
  }

  function beginPress(event: ThreeEvent<PointerEvent>) {
    event.stopPropagation()
    pressBuilds.current = isAimedAt(useGameStore.getState(), position)
  }

  function finishPress(event: ThreeEvent<MouseEvent>) {
    event.stopPropagation()
    const run = useGameStore.getState()
    // The keyboard can move the aim while the press is held.
    if (pressBuilds.current && isAimedAt(run, position)) run.buildAtAim()
    else run.aimAt(position)
  }

  return (
    <mesh
      visible={false}
      position={[0, middle, 0]}
      onPointerEnter={aimHere}
      onPointerLeave={(event) => leaveUnlessTouch(event, position)}
      onPointerDown={beginPress}
      onClick={finishPress}
    >
      <cylinderGeometry args={[radius, radius, height, 6]} />
    </mesh>
  )
}
