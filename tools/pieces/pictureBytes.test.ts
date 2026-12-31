// @vitest-environment node
import { Effect } from 'effect'
import { describe, expect, it } from 'vite-plus/test'
import { pictureBytes } from './pictureBytes.ts'

describe('pictureBytes', () => {
  it('reads the picture the studio sent', async () => {
    const image = await Effect.runPromise(pictureBytes(new Response('webp')))

    expect(Buffer.from(image).toString()).toBe('webp')
  })

  it('refuses the body of an error', async () => {
    const reading = Effect.runPromise(
      pictureBytes(new Response('<h1>Not found</h1>', { status: 404 })),
    )

    await expect(reading).rejects.toThrow('404')
  })
})
