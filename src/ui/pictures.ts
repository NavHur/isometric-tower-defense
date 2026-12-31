/** The pictures of the game's own pieces, which `bun run pictures` takes. */
export const PICTURES = {
  tower: { file: '/pieces/tower.webp', width: 91, height: 120 },
  normal: { file: '/pieces/goblin.webp', width: 142, height: 144 },
  fast: { file: '/pieces/slime.webp', width: 142, height: 121 },
  gate: { file: '/pieces/gate.webp', width: 190, height: 230 },
  castle: { file: '/pieces/castle.webp', width: 260, height: 288 },
} as const

export type PictureName = keyof typeof PICTURES
