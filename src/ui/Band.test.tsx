import { act, fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vite-plus/test'
import { useGameStore } from '../game/state/useGameStore'
import { Band } from './Band'

const GOOD_HEX = { q: 3, r: 0 }

function press(name: string) {
  fireEvent.click(screen.getByRole('button', { name }))
}

describe('Band before the first wave', () => {
  beforeEach(() => useGameStore.getState().restart())

  it('shows the title, the gold, the lives, and who is coming', () => {
    render(<Band isBoardReady />)

    expect(
      screen.getByRole('heading', { name: 'Hold the Line' }),
    ).toBeInTheDocument()
    expect(screen.getByText('150 gold')).toBeInTheDocument()
    expect(screen.getByText('10 lives')).toBeInTheDocument()
    expect(screen.getByText('Wave 1 of 3')).toBeInTheDocument()
    expect(screen.getByText('8 goblins, 3 hits each.')).toBeInTheDocument()
  })

  it('keeps the run from starting until the island is there', () => {
    render(<Band isBoardReady={false} />)

    expect(screen.getByRole('button', { name: 'Start wave 1' })).toBeDisabled()
  })
})

describe('Band building', () => {
  beforeEach(() => useGameStore.getState().restart())

  it('builds from the button once the player aims where one can go', () => {
    render(<Band isBoardReady />)
    press('Build, 50 gold')

    expect(useGameStore.getState().towers).toHaveLength(0)

    act(() => useGameStore.getState().aimAt(GOOD_HEX))
    press('Build, 50 gold')

    expect(useGameStore.getState().towers).toHaveLength(1)
    expect(screen.getByText('100 gold')).toBeInTheDocument()
  })
})

describe('Band during a wave', () => {
  beforeEach(() => useGameStore.getState().restart())

  it('starts, pauses, and resumes from the same button', () => {
    render(<Band isBoardReady />)
    press('Start wave 1')

    expect(useGameStore.getState().phase).toBe('wave-active')

    press('Pause')

    expect(
      screen.getByText('Paused. You can still build.', { selector: 'p' }),
    ).toBeInTheDocument()

    press('Resume')

    expect(useGameStore.getState().phase).toBe('wave-active')
  })
})

describe('Band after the run', () => {
  beforeEach(() => useGameStore.getState().restart())

  it.each([
    ['victory', 3, 'You held the line'],
    ['defeat', 2, 'The line broke in wave 2'],
  ] as const)('says how a run in %s ended', (phase, currentWave, heading) => {
    useGameStore.setState({ phase, currentWave })
    render(<Band isBoardReady />)

    expect(screen.getByRole('heading', { name: heading })).toBeInTheDocument()

    press('Play again')

    expect(useGameStore.getState().phase).toBe('ready')
    expect(
      screen.queryByRole('heading', { name: heading }),
    ).not.toBeInTheDocument()
  })
})
