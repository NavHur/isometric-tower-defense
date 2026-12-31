import { act, fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vite-plus/test'
import { useGameStore } from '../game/state/useGameStore'
import { Band } from './Band'

const GOOD_HEX = { q: 3, r: 0 }

function press(name: string) {
  fireEvent.click(screen.getByRole('button', { name }))
}

function runButton() {
  return screen.getByRole('button', { name: /wave|Pause|Resume|again/u })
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

/** The weights of the title's letters, from the gate on. */
function titleWeights(): number[] {
  const letters = document.querySelectorAll<HTMLElement>('.letters > span')
  return Array.from(letters, (letter) => Number(letter.style.fontWeight))
}

describe('Band title', () => {
  beforeEach(() => useGameStore.getState().restart())

  it('grows heavy for a tower that stands, not for one aimed at', () => {
    render(<Band isBoardReady />)
    const bare = titleWeights()
    act(() => useGameStore.getState().aimAt(GOOD_HEX))

    expect(titleWeights()).toStrictEqual(bare)

    act(() => useGameStore.getState().buildAtAim())
    const built = titleWeights()

    expect(built).not.toStrictEqual(bare)

    act(() => useGameStore.getState().dropAim())

    expect(titleWeights()).toStrictEqual(built)
  })
})

describe('Band marks after the run', () => {
  beforeEach(() => useGameStore.getState().restart())

  it('lays an earlier wave down without another fall', () => {
    const fell = { enemyKind: 'normal', pathProgress: 9 } as const
    useGameStore.setState({
      phase: 'defeat',
      currentWave: 2,
      endedWalks: [
        { ...fell, wave: 1 },
        { ...fell, wave: 2 },
      ],
    })
    render(<Band isBoardReady />)
    const marks = document.querySelectorAll<HTMLElement>('.mark')

    expect(Array.from(marks, (mark) => mark.dataset.earlier)).toStrictEqual([
      'true',
      undefined,
    ])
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
      screen.getByText(
        'Paused. You can still build. 0 on the road, 8 still to come.',
      ),
    ).toBeInTheDocument()

    press('Resume')

    expect(useGameStore.getState().phase).toBe('wave-active')
  })

  it('counts who is on the road and who is still to come', () => {
    render(<Band isBoardReady />)
    press('Start wave 1')
    act(() => useGameStore.getState().advanceFrame(0.25))

    expect(
      screen.getByText('1 on the road, 7 still to come.'),
    ).toBeInTheDocument()
  })
})

describe('Band walkers', () => {
  beforeEach(() => useGameStore.getState().restart())

  it('says where each creature is and its hits left, even paused', () => {
    useGameStore.setState({
      phase: 'paused',
      currentWave: 1,
      enemies: [
        { id: 'a', kind: 'normal', health: 60, pathProgress: 13 },
        { id: 'b', kind: 'fast', health: 10, pathProgress: 0 },
      ],
    })
    render(<Band isBoardReady />)
    const goblin = screen.getByText(
      'A goblin, 13 of 25 steps along the road, 3 hits left.',
    )

    expect(
      screen.getByText(
        'A fast slime, 0 of 25 steps along the road, 1 hit left.',
      ),
    ).toBeInTheDocument()
    expect(goblin.closest('[aria-live], [aria-hidden], output')).toBeNull()
  })
})

describe('Band when the wave ends under a press', () => {
  beforeEach(() => {
    useGameStore.getState().restart()
    useGameStore.setState({ phase: 'wave-active', currentWave: 1 })
  })

  it.each([
    ['a pointer', () => fireEvent.pointerDown(runButton())],
    ['the space bar', () => fireEvent.keyDown(runButton(), { key: ' ' })],
  ])('starts nothing when %s was pressing Pause', (_, beginPress) => {
    render(<Band isBoardReady />)
    beginPress()
    act(() => useGameStore.setState({ phase: 'intermission' }))
    press('Start wave 2')

    expect(useGameStore.getState().phase).toBe('intermission')

    press('Start wave 2')

    expect(useGameStore.getState().phase).toBe('wave-active')
  })

  it('takes a held Enter for one press', () => {
    render(<Band isBoardReady />)

    // Preventing the key's default is what keeps the browser from clicking.
    const isClicking = fireEvent.keyDown(runButton(), {
      key: 'Enter',
      repeat: true,
    })

    expect(isClicking).toBe(false)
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
