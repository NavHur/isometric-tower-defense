import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vite-plus/test'
import { useGameStore } from '../game/state/useGameStore'
import { GameHud } from './GameHud'

const selectionPrompt = 'Select the tower, then choose an open grass hex.'

function resetGame() {
  useGameStore.getState().restart()
}

describe('GameHud', () => {
  beforeEach(resetGame)

  it('renders the initial run resources', () => {
    render(<GameHud />)

    expect(
      screen.getByRole('heading', { name: 'Hold the Line' }),
    ).toBeInTheDocument()
    expect(screen.getByText('150')).toBeInTheDocument()
    expect(screen.getByText('10')).toBeInTheDocument()
    expect(screen.getByText('0/3')).toBeInTheDocument()
  })

  it('selects and cancels the tower build tool', () => {
    render(<GameHud />)
    fireEvent.click(screen.getByRole('button', { name: 'Build tower' }))

    expect(screen.getByRole('button', { name: 'Building…' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    expect(screen.getByText('Choose an open grass hex.')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))

    expect(
      screen.getByRole('button', { name: 'Build tower' }),
    ).toBeInTheDocument()
    expect(screen.getByText(selectionPrompt)).toBeInTheDocument()
  })
})

describe('GameHud run controls', () => {
  beforeEach(resetGame)

  it.each(['victory', 'defeat'] as const)(
    'disables building and clears the prompt after %s until restart',
    (phase) => {
      useGameStore.setState({ phase })
      render(<GameHud />)

      expect(screen.getByRole('button', { name: 'Build tower' })).toBeDisabled()
      expect(screen.queryByText(selectionPrompt)).not.toBeInTheDocument()

      fireEvent.click(screen.getByRole('button', { name: 'Play again' }))

      expect(screen.getByText(selectionPrompt)).toBeInTheDocument()
    },
  )

  it('starts and pauses a wave', () => {
    render(<GameHud />)
    fireEvent.click(screen.getByRole('button', { name: 'Start wave 1' }))
    fireEvent.click(screen.getByRole('button', { name: 'Pause' }))

    expect(screen.getByRole('button', { name: 'Resume' })).toBeInTheDocument()
    expect(screen.getByText('Simulation paused')).toBeInTheDocument()
  })
})

describe('GameHud victory summary', () => {
  beforeEach(resetGame)

  it.each([
    [10, 'Every creature was stopped before the castle gate.'],
    [7, 'The stronghold held with 7 of 10 lives left.'],
  ])('describes a victory with %i lives left', (lives, summary) => {
    useGameStore.setState({ phase: 'victory', lives })
    render(<GameHud />)

    expect(screen.getByText(summary)).toBeInTheDocument()
  })
})
