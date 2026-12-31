import { useEffect, useState } from 'react'
import { useGameStore } from '../../game/state/useGameStore'
import { runNews } from './runNews'

/** Says what sighted players see happen: builds, leaks, waves and the end. */
export function RunNews() {
  const [news, setNews] = useState('')
  useEffect(
    () =>
      useGameStore.subscribe((run, before) => {
        const latest = runNews(run, before)
        if (latest !== null) setNews(latest)
      }),
    [],
  )
  return <output className="unseen">{news}</output>
}
