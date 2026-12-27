import { TOWER_STATS } from '../../game/config/balance'
import { goldShort } from '../../game/rules/canPlaceTower'
import type { HexReading } from '../../game/session/aimReading'
import { useAimReading } from '../../game/state/useAim'
import { useGameStore } from '../../game/state/useGameStore'
import type { CustomProperties } from '../customProperties'
import { Piece } from '../Piece'
import { BUILD_LABEL, LONGEST_HEX_SENTENCE, hexSentence } from '../words'
import { Sentence } from './Sentence'

const { cost } = TOWER_STATS.pulseTower

function canBuildAt(aim: HexReading | null): boolean {
  return aim?.kind === 'site' && aim.goldShort === 0
}

/** One rune tower's worth of gold, filled from the ground up. */
function GoldTower({ share, isNext }: { share: number; isNext: boolean }) {
  const style: CustomProperties = { '--share': share }
  return (
    <span className="gold-tower" style={style} data-next={isNext || undefined}>
      <Piece piece="tower" className="empty" />
      <Piece piece="tower" className="full" />
    </span>
  )
}

/** The gold as the towers it buys, with one more filling up. */
function GoldTowers({ isSpending }: { isSpending: boolean }) {
  const currency = useGameStore((state) => state.currency)
  const whole = Math.floor(currency / cost)
  const towers = Math.max(1, Math.ceil(currency / cost))
  return (
    <span className="gold-towers">
      {Array.from({ length: towers }, (_, tower) => (
        <GoldTower
          key={tower}
          share={Math.min(1, currency / cost - tower)}
          isNext={isSpending && tower === whole - 1}
        />
      ))}
    </span>
  )
}

/** What to do with the gold when nothing is aimed at. */
function GoldHint() {
  const short = useGameStore((state) => goldShort(state, 'pulseTower'))
  if (short > 0) return `${short} more buys a rune tower.`
  return (
    <>
      <span className="for-pointer">Point at the grass</span>
      <span className="for-touch">Tap the grass</span>
      <span className="for-keys">Press an arrow key</span> to try a rune tower.
      Each costs {cost}.
    </>
  )
}

/** How to build here, for the hand the player is using. */
function BuildHint() {
  return (
    <>
      <span className="for-pointer"> Click to build.</span>
      <span className="for-keys"> Arrow keys move, Enter builds.</span>
    </>
  )
}

export function Purse() {
  const currency = useGameStore((state) => state.currency)
  const aim = useAimReading()
  const canBuild = canBuildAt(aim)
  return (
    <div className="purse">
      <div className="pictured">
        <strong>{currency} gold</strong>
        <GoldTowers isSpending={canBuild} />
      </div>
      <Sentence longest={LONGEST_HEX_SENTENCE}>
        {aim === null ? <GoldHint /> : hexSentence(aim)}
        {canBuild ? <BuildHint /> : null}
      </Sentence>
    </div>
  )
}

/**
 * Fingers get a button, because a tap on the island only aims. It keeps its
 * place when it has nothing to build, so a second tap can't land on another.
 */
export function BuildButton() {
  const aim = useAimReading()
  const buildAtAim = useGameStore((state) => state.buildAtAim)
  return (
    <button
      type="button"
      className="action build"
      aria-disabled={!canBuildAt(aim)}
      onClick={buildAtAim}
    >
      {BUILD_LABEL}
    </button>
  )
}
