import { useEffect, useRef } from 'react'
import { useShallow } from 'zustand/react/shallow'
import { useGameStore } from '../../game/state/useGameStore'
import { ROUTE_LENGTH } from '../../game/route'
import type { EnemyKind } from '../../game/types/towerDefense'
import { Piece } from '../Piece'
import { hitsToFell, walkerSentence } from '../words'

function findEnemy(id: string) {
  return useGameStore.getState().enemies.find((enemy) => enemy.id === id)
}

function roadShare(pathProgress: number): number {
  return pathProgress / ROUTE_LENGTH
}

/** Moves an element along the line with a creature, without rendering it. */
function useWalk(id: string) {
  const walker = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    function keepUp() {
      const enemy = findEnemy(id)
      if (!enemy || !walker.current) return
      const share = roadShare(enemy.pathProgress)
      walker.current.style.translate = `${(share * 100).toFixed(2)}%`
    }
    keepUp()
    return useGameStore.subscribe(keepUp)
  }, [id])
  return walker
}

function HitsLeft({ id }: { id: string }) {
  const hits = useGameStore((state) =>
    hitsToFell(state.enemies.find((enemy) => enemy.id === id)?.health ?? 0),
  )
  return (
    <span className="hits">
      {Array.from({ length: hits }, (_, hit) => (
        <i key={hit} />
      ))}
    </span>
  )
}

/** The walker in words, for screen readers. It is never announced by itself. */
function WalkerWords({ id }: { id: string }) {
  const words = useGameStore((state) => {
    const enemy = state.enemies.find((other) => other.id === id)
    return enemy
      ? walkerSentence(enemy, roadShare(enemy.pathProgress))
      : undefined
  })
  return <span className="unseen">{words}</span>
}

function Walker({ id, kind }: { id: string; kind: EnemyKind }) {
  const walker = useWalk(id)
  return (
    <span className="walker" ref={walker}>
      <span className="creature">
        <HitsLeft id={id} />
        <Piece piece={kind} />
      </span>
      <WalkerWords id={id} />
    </span>
  )
}

/** Every creature on the road, at its true place along it. */
export function Walkers() {
  const ids = useGameStore(
    useShallow((state) => state.enemies.map((enemy) => enemy.id)),
  )
  const kinds = useGameStore(
    useShallow((state) => state.enemies.map((enemy) => enemy.kind)),
  )
  return ids.map((id, index) => <Walker key={id} id={id} kind={kinds[index]} />)
}
