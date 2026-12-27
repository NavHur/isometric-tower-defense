import { BOARD_CENTER_OFFSET } from '../game/config/map'
import { CombatEffects } from './effects/CombatEffects'
import { Enemies } from './enemies/Enemies'
import { Projectiles } from './projectiles/Projectiles'
import { RoadHold } from './road/RoadHold'
import { AimMarker } from './towers/AimMarker'
import { Towers } from './towers/Towers'

/** What stands on the island and changes during a run. */
export function Pieces() {
  return (
    <group position={BOARD_CENTER_OFFSET}>
      <RoadHold />
      <Towers />
      <Enemies />
      <Projectiles />
      <CombatEffects />
      <AimMarker />
    </group>
  )
}
