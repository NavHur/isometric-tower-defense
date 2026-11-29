import { useEffect } from 'react'
import { useBuildCursor } from '../game/buildMode/useBuildMode'

/** Mirrors the build tool's cursor onto the page, its only DOM writer. */
export function useBuildCursorAdapter() {
  const cursor = useBuildCursor()
  useEffect(() => {
    document.body.style.cursor = cursor
  }, [cursor])
}
