import { PICTURES } from './pictures'
import type { PictureName } from './pictures'

type PieceProps = {
  piece: PictureName
  className?: string
}

/** A picture of one piece. The words beside it always say the same thing. */
export function Piece({ piece, className }: PieceProps) {
  const { file, width, height } = PICTURES[piece]
  return (
    <img
      className={className}
      src={file}
      width={width}
      height={height}
      alt=""
      draggable={false}
    />
  )
}
