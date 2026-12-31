import { render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test'
import { BoardErrorBoundary } from './BoardErrorBoundary'

function BrokenBoard(): never {
  throw new Error('Error creating WebGL context.')
}

describe('BoardErrorBoundary', () => {
  beforeEach(() => {
    // React logs every error a boundary catches.
    vi.spyOn(console, 'error').mockReturnValue()
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('shows the fallback and reports a board that throws', () => {
    const onFail = vi.fn<() => void>()
    render(
      <BoardErrorBoundary fallback={<p>No board</p>} onFail={onFail}>
        <BrokenBoard />
      </BoardErrorBoundary>,
    )

    expect(screen.getByText('No board')).toBeInTheDocument()
    expect(onFail).toHaveBeenCalledTimes(1)
  })

  it('shows a board that renders', () => {
    const onFail = vi.fn<() => void>()
    render(
      <BoardErrorBoundary fallback={<p>No board</p>} onFail={onFail}>
        <p>Board</p>
      </BoardErrorBoundary>,
    )

    expect(screen.getByText('Board')).toBeInTheDocument()
    expect(screen.queryByText('No board')).not.toBeInTheDocument()
    expect(onFail).not.toHaveBeenCalled()
  })
})
