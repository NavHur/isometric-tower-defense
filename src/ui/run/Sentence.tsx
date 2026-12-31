import type { ReactNode } from 'react'

type SentenceProps = {
  /** The longest thing it ever says. Its room stays open, unseen. */
  longest: string
  children: ReactNode
}

/** Words that change without moving anything around them. */
export function Sentence({ longest, children }: SentenceProps) {
  return (
    <p className="sentence" data-longest={longest}>
      <span>{children}</span>
    </p>
  )
}
