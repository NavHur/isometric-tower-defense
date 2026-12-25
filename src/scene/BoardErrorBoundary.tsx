import { Component } from 'react'
import type { ReactNode } from 'react'

function BoardLoadFailure() {
  return (
    <div className="board-failure" role="alert">
      <p>
        The game board could not load. It needs WebGL and a working connection.
      </p>
      <button
        type="button"
        className="primary-action"
        onClick={() => globalThis.location.reload()}
      >
        Reload
      </button>
    </div>
  )
}

type BoardErrorBoundaryProps = { children: ReactNode }
type BoardErrorBoundaryState = { hasFailed: boolean }

/**
 * Keeps a scene error from unmounting the page. React Three Fiber rethrows
 * renderer and model errors from Canvas, and React logs what this catches.
 */
export class BoardErrorBoundary extends Component<
  BoardErrorBoundaryProps,
  BoardErrorBoundaryState
> {
  static getDerivedStateFromError(): BoardErrorBoundaryState {
    return { hasFailed: true }
  }

  constructor(props: BoardErrorBoundaryProps) {
    super(props)
    this.state = { hasFailed: false }
  }

  override render() {
    return this.state.hasFailed ? <BoardLoadFailure /> : this.props.children
  }
}
