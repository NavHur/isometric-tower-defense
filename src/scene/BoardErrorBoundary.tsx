import { Component } from 'react'
import type { ReactNode } from 'react'

type BoardErrorBoundaryProps = {
  children: ReactNode
  /** Shown in place of a board that failed. */
  fallback: ReactNode
  onFail: () => void
}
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

  override componentDidCatch() {
    this.props.onFail()
  }

  override render() {
    return this.state.hasFailed ? this.props.fallback : this.props.children
  }
}
