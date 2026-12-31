import { Clone } from '@react-three/drei'
import type { ReactElement } from 'react'
import { useKenneyModel } from './useKenneyModel'

type KenneyModelProps = {
  path: string
  castShadow?: boolean
  receiveShadow?: boolean
  /** Covers the whole model in place of its own colors. */
  material?: ReactElement
}

/** A copy of one kit model, which suspends until the file has loaded. */
export function KenneyModel({
  path,
  castShadow = true,
  receiveShadow = true,
  material,
}: KenneyModelProps) {
  const { scene } = useKenneyModel(path)
  return (
    <Clone
      object={scene}
      castShadow={castShadow}
      receiveShadow={receiveShadow}
      inject={material}
    />
  )
}
