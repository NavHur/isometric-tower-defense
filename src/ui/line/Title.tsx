import type { CSSProperties } from 'react'
import type { CustomProperties } from '../customProperties'
import { letterWeight } from './linePath'

const TITLE = 'Hold the Line'
const LETTERS = Array.from(TITLE, (letter, place) => ({ letter, place }))

function letterStyle(
  profile: readonly number[],
  place: number,
): CSSProperties & CustomProperties {
  return {
    '--place': place,
    fontWeight: letterWeight(profile, place, LETTERS.length),
  }
}

type TitleProps = {
  /** The road's hold by the towers that stand. */
  profile: readonly number[]
  /** The letters stand on the line until the first wave needs the room. */
  isShown: boolean
}

export function Title({ profile, isShown }: TitleProps) {
  return (
    <h1 className="title">
      <span className="unseen">{TITLE}</span>
      <span
        className="letters"
        aria-hidden="true"
        data-down={!isShown || undefined}
      >
        {LETTERS.map(({ letter, place }) => (
          <span key={place} style={letterStyle(profile, place)}>
            {letter}
          </span>
        ))}
      </span>
    </h1>
  )
}
