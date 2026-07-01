import { describe, expect, it } from 'vitest'
import { compressToEncodedURIComponent } from 'lz-string'
import { decodeRuleset, encodeRuleset } from './encode'
import { pack } from './codec'
import { standardChess } from '~/presets/standardChess'
import { fourPlayer } from '~/presets/fourPlayer'
import { blackhole } from '~/presets/blackhole'

describe('ruleset hash round-trip', () => {
  it.each([
    ['standard', standardChess],
    ['four-player', fourPlayer],
    ['blackhole', blackhole],
  ])('preserves %s (ids regenerated, so compare the wire form)', (_name, ruleset) => {
    const decoded = decodeRuleset(encodeRuleset(ruleset))
    expect(decoded).toBeDefined()
    expect(pack(decoded!)).toEqual(pack(ruleset))
  })

  it('returns undefined for garbage input', () => {
    expect(decodeRuleset('not-a-real-hash')).toBeUndefined()
  })

  it('returns undefined for a valid-JSON but wrong-shape payload', () => {
    const hash = compressToEncodedURIComponent(JSON.stringify({ nope: true }))
    expect(decodeRuleset(hash)).toBeUndefined()
  })
})
