import { runMain } from '@effect/platform-node-shared/NodeRuntime'
import { chromium } from '@playwright/test'
import react from '@vitejs/plugin-react'
import { Effect, FileSystem, Path } from 'effect'
import { build, preview } from 'vite-plus'
import type { InlineConfig } from 'vite-plus'
import { PICTURES } from '../../src/ui/pictures.ts'
import { nodePlatform } from '../complexity/nodePlatform.ts'
import { pictureBytes } from './pictureBytes.ts'

const PORT = 4174

type Closable = { close: () => Promise<void> }

/** What `open` opens, closed again once the pictures are saved. */
function opened<Opened extends Closable>(open: () => Promise<Opened>) {
  return Effect.acquireRelease(Effect.promise(open), (resource) =>
    Effect.promise(() => resource.close()),
  )
}

/** The studio page, built and open in a browser. */
const openStudio = Effect.gen(function* openStudioPage() {
  const path = yield* Path.Path
  const studio: InlineConfig = {
    configFile: false,
    root: path.resolve('tools/pieces/studio'),
    publicDir: path.resolve('public'),
    build: {
      outDir: path.resolve('node_modules/.tmp/pieces'),
      emptyOutDir: true,
    },
    preview: { port: PORT, strictPort: true },
    plugins: [react()],
  }
  yield* Effect.promise(() => build(studio))
  yield* opened(() => preview(studio))
  const browser = yield* opened(() => chromium.launch())
  // Creatures hop and the tower's stone turns unless less motion is asked for.
  const page = yield* opened(() => browser.newPage({ reducedMotion: 'reduce' }))
  yield* Effect.promise(() => page.goto(`http://localhost:${PORT}`))
  return page
})

const photograph = Effect.gen(function* savePictures() {
  const fs = yield* FileSystem.FileSystem
  const page = yield* openStudio
  for (const [piece, { file }] of Object.entries(PICTURES)) {
    const response = yield* Effect.promise(async () => {
      const picture = await page.getByAltText(piece).getAttribute('src')
      return fetch(picture ?? '')
    })
    const image = yield* pictureBytes(response)
    yield* fs.writeFile(`public${file}`, image)
  }
})

runMain(photograph.pipe(Effect.scoped, Effect.provide(nodePlatform)))
