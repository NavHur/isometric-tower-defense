// @vitest-environment node
import { Effect, FileSystem } from 'effect'
import { describe, expect, it } from 'vite-plus/test'
import { nodePlatform } from '../../tools/complexity/nodePlatform.ts'
import { CLAY, INK, WHITE } from './palette'

function readStyles(): Promise<string> {
  return FileSystem.FileSystem.pipe(
    Effect.flatMap((fs) => fs.readFileString('src/styles/global.css')),
    Effect.provide(nodePlatform),
    Effect.runPromise,
  )
}

describe('palette', () => {
  it('has the colors of the stylesheet', async () => {
    const styles = await readStyles()

    expect(styles).toContain(`--clay: ${CLAY};`)
    expect(styles).toContain(`--ink: ${INK};`)
    expect(styles).toContain(`--white: ${WHITE};`)
  })
})
