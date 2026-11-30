import { describe, expect, it } from 'vite-plus/test'
import type { RouteSides } from '../../game/route'
import { getPathPresentation } from './boardPresentation'

describe('getPathPresentation', () => {
  it.each<[RouteSides, string, number]>([
    [{ entry: null, exit: 'east' }, 'start', Math.PI],
    [{ entry: 'west', exit: 'east' }, 'straight', 0],
    [{ entry: 'west', exit: 'southeast' }, 'corner', (Math.PI * 2) / 3],
    [{ entry: 'west', exit: 'northeast' }, 'corner', 0],
    [{ entry: 'west', exit: 'northwest' }, 'cornerSharp', 0],
    [{ entry: 'southwest', exit: null }, 'end', Math.PI / 3],
  ])('presents route sides %o', (sides, kind, rotation) => {
    expect(getPathPresentation(sides)).toStrictEqual({ kind, rotation })
  })

  it('refuses a cell that enters and exits through one side', () =>
    expect(() => getPathPresentation({ entry: 'east', exit: 'east' })).toThrow(
      'A path cannot enter and exit through east',
    ))
})
