import { render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vite-plus/test'
import { useGameStore } from '../../game/state/useGameStore'
import { Stage } from './Stage'
import type { BoardStatus } from './Stage'

describe('Stage when the island fails', () => {
  // jsdom has no ResizeObserver or WebGL, so the island cannot be drawn.
  afterEach(() => {
    vi.restoreAllMocks()
    useGameStore.getState().restart()
  })

  it('drops the aim, so nothing builds on an unseen island', () => {
    // React logs every error a boundary catches.
    vi.spyOn(console, 'error').mockReturnValue()
    useGameStore.getState().aimAt({ q: 3, r: 0 })
    const onStatus = vi.fn<(status: BoardStatus) => void>()
    render(<Stage status="loading" onStatus={onStatus} />)

    expect(screen.getByRole('alert')).toBeInTheDocument()
    expect(onStatus).toHaveBeenCalledWith('failed')
    expect(useGameStore.getState().aim).toBeNull()
  })
})
