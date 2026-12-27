import type { KeyboardEvent } from 'react'
import { useShallow } from 'zustand/react/shallow'
import { readHex } from '../../game/session/aimReading'
import { isAimedAt } from '../../game/session/runSession'
import { useGameStore } from '../../game/state/useGameStore'
import type { HexPosition } from '../../game/types/towerDefense'
import { hexOffset } from '../../scene/camera/boardView'
import type { BoardFit } from '../../scene/camera/boardView'
import type { CustomProperties } from '../customProperties'
import { hexSentence } from '../words'

function aimAt(position: HexPosition) {
  useGameStore.getState().aimAt(position)
}

function leaveHex(position: HexPosition) {
  useGameStore.getState().leaveHex(position)
}

/** Builds where the player already aims, and otherwise aims there. */
function pressHex(position: HexPosition) {
  const run = useGameStore.getState()
  if (isAimedAt(run, position)) run.buildAtAim()
  else run.aimAt(position)
}

type HexButtonProps = {
  position: HexPosition
  fit: BoardFit
  isTabStop: boolean
  onVisit: () => void
  onArrow: (event: KeyboardEvent) => void
}

export function HexButton({
  position,
  fit,
  isTabStop,
  onVisit,
  onArrow,
}: HexButtonProps) {
  const reading = useGameStore(useShallow((run) => readHex(run, position)))
  const { right, up } = hexOffset(fit.view, position)
  const style: CustomProperties = {
    '--right': `${(right * fit.zoom).toFixed(1)}px`,
    '--down': `${(-up * fit.zoom).toFixed(1)}px`,
  }
  return (
    <button
      type="button"
      className="hex"
      style={style}
      aria-label={hexSentence(reading)}
      tabIndex={isTabStop ? 0 : -1}
      onFocus={() => {
        onVisit()
        aimAt(position)
      }}
      onBlur={() => leaveHex(position)}
      onKeyDown={onArrow}
      onClick={() => pressHex(position)}
    />
  )
}
