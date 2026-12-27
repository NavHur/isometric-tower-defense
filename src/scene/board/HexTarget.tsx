import { useRef } from 'react'
import type { ThreeEvent } from '@react-three/fiber'
import { isAimedAt } from '../../game/session/runSession'
import { useGameStore } from '../../game/state/useGameStore'
import type { HexPosition } from '../../game/types/towerDefense'
import { HEX_RADIUS, HEX_TARGET_LIFT } from '../camera/boardView'

function aimAt(position: HexPosition) {
  useGameStore.getState().aimAt(position)
}

/** A finger lifting is no change of mind, so a tapped hex stays aimed at. */
function leaveUnlessTouch(event: ThreeEvent<PointerEvent>, hex: HexPosition) {
  if (event.pointerType !== 'touch') useGameStore.getState().leaveHex(hex)
}

/**
 * The unseen pointer target over an open hex. Pointing at it aims there. A
 * press builds only where the player was aiming when it began: a mouse click
 * builds at once, and a first tap only aims, so no tap spends gold unseen.
 */
export function HexTarget({ position }: { position: HexPosition }) {
  const pressBuilds = useRef(false)

  function finishPress() {
    if (pressBuilds.current) useGameStore.getState().buildAtAim()
    else aimAt(position)
  }

  return (
    <mesh
      visible={false}
      position={[0, HEX_TARGET_LIFT, 0]}
      onPointerEnter={() => aimAt(position)}
      onPointerLeave={(event) => leaveUnlessTouch(event, position)}
      onPointerDown={() => {
        pressBuilds.current = isAimedAt(useGameStore.getState(), position)
      }}
      onClick={finishPress}
    >
      <cylinderGeometry args={[HEX_RADIUS, HEX_RADIUS, 0.055, 6]} />
    </mesh>
  )
}
