/** The game's own pieces, photographed by tools/pieces. */
const PIECES = {
  tower: { width: 124, height: 160 },
  normal: { width: 119, height: 128 },
  fast: { width: 140, height: 128 },
  gate: { width: 172, height: 208 },
  castle: { width: 220, height: 224 },
} as const

const FILES = {
  tower: '/pieces/tower.webp',
  normal: '/pieces/goblin.webp',
  fast: '/pieces/slime.webp',
  gate: '/pieces/gate.webp',
  castle: '/pieces/castle.webp',
} satisfies Record<keyof typeof PIECES, string>

type PieceProps = {
  piece: keyof typeof PIECES
  className?: string
}

/** A picture of one piece. The words beside it always say the same thing. */
export function Piece({ piece, className }: PieceProps) {
  const { width, height } = PIECES[piece]
  return (
    <img
      className={className}
      src={FILES[piece]}
      width={width}
      height={height}
      alt=""
      draggable={false}
    />
  )
}
