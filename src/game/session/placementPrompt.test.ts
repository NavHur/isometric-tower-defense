import { describe, expect, it } from 'vite-plus/test'
import { buildTargetView } from '../buildMode/buildMode'
import { TOWER_STATS } from '../config/balance'
import type { HexPosition } from '../types/towerDefense'
import {
  activateTile,
  enterTile,
  leaveTile,
  newRunSession,
  placementMessage,
  selectBuild,
  startWave,
} from './runSession'
import type { RunSession } from './runSession'

const FIRST: HexPosition = { q: -4, r: 1 }
const SECOND: HexPosition = { q: -5, r: 3 }
const PATH: HexPosition = { q: -6, r: 3 }
const { cost } = TOWER_STATS.pulseTower

const CHOOSE = 'Choose an open grass hex.'
const OCCUPIED = 'A tower already occupies that hex.'
const SHORT_OF_GOLD = 'Not enough gold for this tower.'
const PLACED = 'Rune tower placed. Choose another hex or cancel.'
const PLACED_LAST_GOLD = 'Rune tower placed. Not enough gold for another.'

function selectingWith(currency: number): RunSession {
  return selectBuild({ ...newRunSession(), currency }, 'pulseTower')
}

/** Points at `position` and clicks it, as a mouse does. */
function clickOn(session: RunSession, position: HexPosition): RunSession {
  return activateTile(enterTile(session, position), position).session
}

/** Prompt and hovered hex as the player sees them together. */
function shownAt(session: RunSession, position: HexPosition) {
  return {
    prompt: placementMessage(session),
    hex: buildTargetView(session.buildMode, session, position),
  }
}

describe('placement prompt over a hex', () => {
  it('says why the hovered hex is blocked, before any click on it', () => {
    const built = clickOn(selectingWith(cost * 3), FIRST)
    const away = enterTile(built, SECOND)

    expect(shownAt(enterTile(away, FIRST), FIRST)).toStrictEqual({
      prompt: OCCUPIED,
      hex: 'blocked',
    })
  })

  it('drops an occupied rejection once the pointer is on open ground', () => {
    const built = clickOn(selectingWith(cost * 3), FIRST)
    const rejected = clickOn(leaveTile(built, FIRST), FIRST)

    expect(shownAt(rejected, FIRST)).toStrictEqual({
      prompt: OCCUPIED,
      hex: 'blocked',
    })
    expect(shownAt(enterTile(rejected, SECOND), SECOND)).toStrictEqual({
      prompt: CHOOSE,
      hex: 'legal',
    })
  })

  it('describes a hovered route hex rather than the last clicked one', () => {
    const built = leaveTile(clickOn(selectingWith(cost * 3), FIRST), FIRST)
    const rejected = clickOn(built, FIRST)

    expect(shownAt(enterTile(rejected, PATH), PATH)).toStrictEqual({
      prompt: CHOOSE,
      hex: 'hidden',
    })
  })

  it('explains the last clicked hex when a tap leaves no hover', () => {
    const built = leaveTile(clickOn(selectingWith(cost * 3), FIRST), FIRST)
    const tapped = leaveTile(clickOn(built, FIRST), FIRST)

    expect(placementMessage(built)).toBe(PLACED)
    expect(placementMessage(tapped)).toBe(OCCUPIED)
  })
})

describe('placement prompt after building', () => {
  it('keeps the placed report over open ground until a blocked hex', () => {
    const built = clickOn(selectingWith(cost * 3), FIRST)
    const onOpen = enterTile(built, SECOND)

    expect(shownAt(onOpen, SECOND)).toStrictEqual({
      prompt: PLACED,
      hex: 'legal',
    })

    const backOnOpen = enterTile(enterTile(onOpen, FIRST), SECOND)

    expect(placementMessage(backOnOpen)).toBe(CHOOSE)
  })

  it('reports the last gold spent, on every hex', () => {
    const built = clickOn(selectingWith(cost), FIRST)
    const onOpen = enterTile(built, SECOND)

    expect(placementMessage(built)).toBe(PLACED_LAST_GOLD)
    expect(shownAt(onOpen, SECOND)).toStrictEqual({
      prompt: PLACED_LAST_GOLD,
      hex: 'blocked',
    })
    expect(shownAt(enterTile(onOpen, FIRST), FIRST)).toStrictEqual({
      prompt: PLACED_LAST_GOLD,
      hex: 'blocked',
    })
  })

  it('invites another tower once kills pay for it', () => {
    const built = enterTile(clickOn(selectingWith(cost), FIRST), SECOND)

    expect(shownAt({ ...built, currency: cost }, SECOND)).toStrictEqual({
      prompt: PLACED,
      hex: 'legal',
    })
  })
})

describe('placement prompt when short of gold', () => {
  it('names the gold with no hex under the pointer and after a wave starts', () => {
    const built = clickOn(selectingWith(cost), FIRST)

    expect(placementMessage(selectingWith(cost - 1))).toBe(SHORT_OF_GOLD)
    expect(placementMessage(startWave(built))).toBe(SHORT_OF_GOLD)
  })

  it('drops a gold rejection once the tower is affordable', () => {
    const rejected = clickOn(selectingWith(cost - 1), FIRST)

    expect(shownAt(rejected, FIRST)).toStrictEqual({
      prompt: SHORT_OF_GOLD,
      hex: 'blocked',
    })
    expect(shownAt({ ...rejected, currency: cost }, FIRST)).toStrictEqual({
      prompt: CHOOSE,
      hex: 'legal',
    })
  })
})
