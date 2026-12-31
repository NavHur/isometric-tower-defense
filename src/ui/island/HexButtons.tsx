import { useEffect, useRef, useState } from 'react'
import type { KeyboardEvent, RefObject } from 'react'
import { hexKey } from '../../game/utils/hexCoordinates'
import { fitBoard } from '../../scene/camera/boardView'
import type { Size } from '../../scene/camera/boardView'
import type { CustomProperties } from '../customProperties'
import { HexButton } from './HexButton'
import { OPEN_HEXES, hexTowards } from './hexNavigation'

function useSize(element: RefObject<HTMLElement | null>): Size {
  const [size, setSize] = useState<Size>({ width: 0, height: 0 })
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => {
      setSize(entry.contentRect)
    })
    if (element.current) observer.observe(element.current)
    return () => observer.disconnect()
  }, [element])
  return size
}

/**
 * A button over every open hex, for the keyboard and for screen readers. The
 * pointer passes through to the island. Together they are one tab stop.
 */
export function HexButtons({ onFocus }: { onFocus: () => void }) {
  const hexes = useRef<HTMLFieldSetElement>(null)
  const [visited, setVisited] = useState(0)
  const fit = fitBoard(useSize(hexes))
  const style: CustomProperties = { '--hex': `${fit.zoom.toFixed(1)}px` }

  function moveAlong(event: KeyboardEvent) {
    const next = hexTowards(visited, event.key, fit.view)
    if (next === null) return
    event.preventDefault()
    const button = hexes.current?.children.item(next)
    if (button instanceof HTMLElement) button.focus()
  }

  return (
    <fieldset
      className="hexes"
      ref={hexes}
      aria-label="Grass on the island. Arrow keys move, Enter builds."
      style={style}
    >
      {OPEN_HEXES.map((position, index) => (
        <HexButton
          key={hexKey(position)}
          position={position}
          fit={fit}
          isTabStop={index === visited}
          onVisit={() => {
            setVisited(index)
            onFocus()
          }}
          onArrow={moveAlong}
        />
      ))}
    </fieldset>
  )
}
