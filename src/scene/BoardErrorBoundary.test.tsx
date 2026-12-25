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

  it('replaces a board that throws with a reload prompt', () => {
    render(
      <BoardErrorBoundary>
        <BrokenBoard />
      </BoardErrorBoundary>,
    )

    expect(screen.getByRole('alert')).toHaveTextContent(
      'The game board could not load.',
    )
    expect(screen.getByRole('button', { name: 'Reload' })).toBeInTheDocument()
  })

  it('shows a board that renders', () => {
    render(
      <BoardErrorBoundary>
        <p>Board</p>
      </BoardErrorBoundary>,
    )

    expect(screen.getByText('Board')).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })
})
