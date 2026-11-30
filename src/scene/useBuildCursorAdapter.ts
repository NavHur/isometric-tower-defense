import { useEffect } from 'react'
import { useBuildCursor } from '../game/buildMode/useBuildMode'

/** Mirrors the build tool's cursor onto the page, its only DOM writer. */
export function useBuildCursorAdapter() {
  const cursor = useBuildCursor()
  useEffect(() => {
    const previous = document.body.style.cursor
    document.body.style.cursor = cursor
    return () => {
      document.body.style.cursor = previous
    }
  }, [cursor])
}

/** Hosts the adapter, so a cursor change rerenders only this null render. */
export function BuildCursorAdapter() {
  useBuildCursorAdapter()
  return null
}
