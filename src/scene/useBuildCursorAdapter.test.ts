import { act, renderHook } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vite-plus/test'
import { useGameStore } from '../game/state/useGameStore'
import { useBuildCursorAdapter } from './useBuildCursorAdapter'

describe('useBuildCursorAdapter', () => {
  beforeEach(() => {
    useGameStore.getState().restart()
    document.body.style.cursor = ''
  })

  it("mirrors the build tool's cursor onto the page body", () => {
    renderHook(useBuildCursorAdapter)

    expect(document.body.style.cursor).toBe('default')

    act(() => {
      useGameStore.getState().enterTile({ q: -4, r: 1 })
      useGameStore.getState().selectBuild('pulseTower')
    })

    expect(document.body.style.cursor).toBe('crosshair')

    act(() => useGameStore.getState().cancelBuild())

    expect(document.body.style.cursor).toBe('default')
  })

  it('restores the previous body cursor on unmount', () => {
    document.body.style.cursor = 'wait'
    const { unmount } = renderHook(useBuildCursorAdapter)
    act(() => {
      useGameStore.getState().enterTile({ q: -4, r: 1 })
      useGameStore.getState().selectBuild('pulseTower')
    })

    expect(document.body.style.cursor).toBe('crosshair')

    unmount()

    expect(document.body.style.cursor).toBe('wait')
  })
})
