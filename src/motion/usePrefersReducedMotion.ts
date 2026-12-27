import { useSyncExternalStore } from 'react'

const query = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')

function subscribe(onChange: () => void) {
  query?.addEventListener('change', onChange)
  return () => query?.removeEventListener('change', onChange)
}

function prefersReducedMotion() {
  return query?.matches ?? false
}

/** Whether the player asked their system to keep motion to a minimum. */
export function usePrefersReducedMotion() {
  return useSyncExternalStore(subscribe, prefersReducedMotion)
}
