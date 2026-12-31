import { useMemo } from 'react'
import { isBeforeFirstWave } from '../../game/runPhase'
import { useRoadHold, useStandingHold } from '../../game/state/useAim'
import { useGameStore } from '../../game/state/useGameStore'
import { Piece } from '../Piece'
import {
  LINE_DEPTH,
  LINE_WIDTH,
  holdProfile,
  inkUnderAim,
  lineDepths,
  linePath,
} from './linePath'
import { Marks } from './Marks'
import { Title } from './Title'
import { Walkers } from './Walkers'

type Profile = readonly number[]

/** Ink is what is held. White, behind it, is what the aim adds. */
function LineDrawing({ held, withAim }: { held: Profile; withAim: Profile }) {
  return (
    <svg
      className="drawing"
      viewBox={`0 0 ${LINE_WIDTH} ${LINE_DEPTH}`}
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <path className="aimed" d={linePath(lineDepths(withAim))} />
      <path className="held" d={linePath(inkUnderAim(held, withAim))} />
    </svg>
  )
}

function Line() {
  const isTitleShown = useGameStore((state) => isBeforeFirstWave(state.phase))
  const standing = useStandingHold()
  const titleProfile = useMemo(() => holdProfile(standing), [standing])
  const { held, aimed } = useRoadHold()
  const heldProfile = useMemo(() => holdProfile(held), [held])
  const aimProfile = useMemo(
    () => holdProfile([...held, ...aimed]),
    [held, aimed],
  )
  return (
    <div className="line">
      <Title profile={titleProfile} isShown={isTitleShown} />
      <Marks />
      <Walkers />
      <LineDrawing held={heldProfile} withAim={aimProfile} />
    </div>
  )
}

/** The road drawn straight, from the rune gate to the castle. */
export function RoadLine() {
  return (
    <div className="road-line">
      <Piece piece="gate" className="gate" />
      <Line />
      <Piece piece="castle" className="castle" />
    </div>
  )
}
