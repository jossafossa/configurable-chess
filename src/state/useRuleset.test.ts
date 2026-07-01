import { afterEach, describe, expect, it } from 'vitest'
import { act, renderHook } from '@testing-library/react'
import { useRuleset } from './useRuleset'
import { encodeRuleset } from '~/hash/encode'
import { standardChess } from '~/presets/standardChess'
import { blackhole } from '~/presets/blackhole'

afterEach(() => {
  window.location.hash = ''
})

describe('useRuleset', () => {
  it('falls back to standard chess when the URL has no hash', () => {
    const { result } = renderHook(() => useRuleset())
    expect(result.current.ruleset).toEqual(standardChess)
  })

  it('loads the ruleset encoded in the URL hash on mount', () => {
    window.location.hash = encodeRuleset(blackhole)
    const { result } = renderHook(() => useRuleset())
    // Piece/player ids aren't part of the wire format (see hash/codec.ts) and
    // are regenerated on decode, so compare names rather than ids.
    expect(result.current.ruleset.pieces.map((p) => p.name)).toEqual(
      blackhole.pieces.map((p) => p.name),
    )
    expect(result.current.ruleset.board).toEqual(blackhole.board)
  })

  it('setRuleset updates state and writes the encoded ruleset back to the URL hash', () => {
    const { result } = renderHook(() => useRuleset())

    act(() => {
      result.current.setRuleset(blackhole)
    })

    expect(result.current.ruleset).toEqual(blackhole)
    expect(window.location.hash.slice(1)).toBe(encodeRuleset(blackhole))
  })

  it('shareUrl reflects the current ruleset as a full URL with hash', () => {
    const { result } = renderHook(() => useRuleset())
    expect(result.current.shareUrl).toContain(`#${encodeRuleset(standardChess)}`)
    expect(result.current.shareUrl).toMatch(/^https?:\/\//)
  })
})
