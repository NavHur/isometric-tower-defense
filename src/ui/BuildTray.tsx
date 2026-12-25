import { TOWER_STATS } from '../game/config/balance'
import { usePlacementMessage } from '../game/buildMode/useBuildMode'
import { canAffordTower } from '../game/rules/canPlaceTower'
import { canSelectBuild } from '../game/session/runSession'
import { useGameStore } from '../game/state/useGameStore'

type BuildButtonState = {
  isSelected: boolean
  canAfford: boolean
}

function buildButtonLabel({ isSelected, canAfford }: BuildButtonState) {
  if (isSelected) return 'Building…'
  return canAfford ? 'Build tower' : 'Need gold'
}

function BuildHeading() {
  return (
    <div className="build-heading">
      <div>
        <p className="utility-label">Build</p>
        <h2>Rune tower</h2>
      </div>
      <span className="tower-cost">{TOWER_STATS.pulseTower.cost} gold</span>
    </div>
  )
}

export function BuildTray() {
  const selectedBuild = useGameStore((state) => state.buildMode.selectedBuild)
  const placementMessage = usePlacementMessage()
  const currency = useGameStore((state) => state.currency)
  const canBuild = useGameStore(canSelectBuild)
  const selectBuild = useGameStore((state) => state.selectBuild)
  const cancelBuild = useGameStore((state) => state.cancelBuild)
  const isSelected = selectedBuild === 'pulseTower'
  const canAfford = canAffordTower({ currency }, 'pulseTower')

  return (
    <section className="build-tray" aria-label="Build towers">
      <BuildHeading />
      <p className="tower-summary">
        A focused crystal spire that strikes the lead creature.
      </p>
      <div className="build-actions">
        <button
          type="button"
          className={`build-button${isSelected ? ' is-selected' : ''}`}
          aria-pressed={isSelected}
          disabled={!canBuild || (!canAfford && !isSelected)}
          onClick={() =>
            isSelected ? cancelBuild() : selectBuild('pulseTower')
          }
        >
          {buildButtonLabel({ isSelected, canAfford })}
        </button>
        {isSelected ? (
          <button type="button" className="text-button" onClick={cancelBuild}>
            Cancel
          </button>
        ) : null}
      </div>
      <p className="placement-message" aria-live="polite">
        {placementMessage}
      </p>
    </section>
  )
}
