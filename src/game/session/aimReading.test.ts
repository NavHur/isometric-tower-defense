import { describe, expect, it } from 'vite-plus/test'
import { heldSteps } from '../rules/roadReach'
import { aimedReach, canBuildAt, otherReaches, readAim } from './aimReading'
import { aimAt, buildAtAim, newRunSession } from './runSession'

const GOOD_HEX = { q: 3, r: 0 }
const OTHER_HEX = { q: -5, r: 4 }

const aiming = aimAt(newRunSession(), GOOD_HEX)
const built = buildAtAim(aiming)

describe('readAim', () => {
  it('reads nothing without an aim', () => {
    expect(readAim(newRunSession())).toBeNull()
  })

  it('counts the road a tower on open grass would hold', () => {
    expect(readAim(aiming)).toStrictEqual({
      kind: 'site',
      steps: heldSteps(aimedReach(aiming)),
      goldShort: 0,
    })
  })

  it('says how much gold is missing for a tower', () => {
    expect(readAim({ ...aiming, currency: 38 })).toMatchObject({
      kind: 'site',
      goldShort: 12,
    })
  })

  it('reads the tower that stands where the player aims', () => {
    expect(readAim(built)).toMatchObject({ kind: 'tower' })
  })
})

describe('canBuildAt', () => {
  it('takes only open ground with the gold for a tower', () => {
    expect(canBuildAt(readAim(aiming))).toBe(true)
    expect(canBuildAt(readAim({ ...aiming, currency: 38 }))).toBe(false)
    expect(canBuildAt(readAim(built))).toBe(false)
    expect(canBuildAt(null)).toBe(false)
  })
})

describe('the road held', () => {
  it('sets the aimed-at tower apart from the others', () => {
    const second = buildAtAim(aimAt(built, OTHER_HEX))

    expect(otherReaches(second)).toStrictEqual([aimedReach(built)])
    expect(otherReaches(aimAt(second, { q: 0, r: 2 }))).toHaveLength(2)
  })

  it('is empty before anything is aimed at or built', () => {
    expect(aimedReach(newRunSession())).toStrictEqual([])
    expect(otherReaches(newRunSession())).toStrictEqual([])
  })
})
