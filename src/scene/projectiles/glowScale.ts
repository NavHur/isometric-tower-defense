type Glow = { readonly base: number; readonly growth: number }

/**
 * A glow's size, `progress` of the way through its growth. With less motion it
 * holds halfway and only its opacity changes.
 */
export function glowScale(
  { base, growth }: Glow,
  progress: number,
  isStill: boolean,
): number {
  return base + growth * (isStill ? 0.5 : progress)
}
