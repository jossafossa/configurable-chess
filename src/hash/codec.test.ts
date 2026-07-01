import { describe, expect, it } from 'vitest'
import { pack, unpack } from './codec'
import type { Ruleset } from './schema'

const ROOK = { id: 'rook', name: 'Rook', glyph: '♜', isRoyal: false, moves: [] }
const KING = { id: 'king', name: 'King', glyph: '♚', isRoyal: true, moves: [] }

const BASE_RULESET: Ruleset = {
  version: 1,
  board: { width: 3, height: 3, voids: [] },
  players: [
    { id: 'white', name: 'White', color: '#fff', facing: 0 },
    { id: 'black', name: 'Black', color: '#000', facing: 180 },
  ],
  pieces: [ROOK, KING],
  placement: [{ square: 0, pieceId: 'rook', owner: 0 }],
}

describe('pack', () => {
  it('falls back to piece index 0 for a placement referencing an unknown piece id', () => {
    const withDangling: Ruleset = {
      ...BASE_RULESET,
      placement: [{ square: 0, pieceId: 'ghost', owner: 0 }],
    }
    const compact = pack(withDangling)
    expect(compact.l).toEqual([[0, 0, 0]])
  })

  it('omits the promotion field when the piece has none', () => {
    const compact = pack(BASE_RULESET)
    expect(compact.c![0].o).toBeUndefined()
  })

  it('includes the resolved promotion index', () => {
    const withPromotion: Ruleset = {
      ...BASE_RULESET,
      pieces: [{ ...ROOK, promotion: { onFarEdge: true, becomes: 'king' } }, KING],
    }
    const compact = pack(withPromotion)
    expect(compact.c![0].o).toBe(1)
  })
})

describe('unpack', () => {
  it('drops a placement whose piece index is out of range', () => {
    const compact = {
      v: 1,
      b: [3, 3] as [number, number],
      z: [],
      p: [
        { n: 'White', k: '#fff', f: 0 as const },
        { n: 'Black', k: '#000', f: 180 as const },
      ],
      c: [{ n: 'Rook', g: '♜', m: [] }],
      l: [[0, 5, 0]] as [number, number, number][],
    }
    expect(unpack(compact).placement).toEqual([])
  })

  it('drops a placement whose owner index is out of range', () => {
    const compact = {
      v: 1,
      b: [3, 3] as [number, number],
      z: [],
      p: [
        { n: 'White', k: '#fff', f: 0 as const },
        { n: 'Black', k: '#000', f: 180 as const },
      ],
      c: [{ n: 'Rook', g: '♜', m: [] }],
      l: [[0, 0, 9]] as [number, number, number][],
    }
    expect(unpack(compact).placement).toEqual([])
  })

  it('drops a promotion target that points past the end of the piece list', () => {
    const compact = {
      v: 1,
      b: [3, 3] as [number, number],
      z: [],
      p: [
        { n: 'White', k: '#fff', f: 0 as const },
        { n: 'Black', k: '#000', f: 180 as const },
      ],
      c: [{ n: 'Rook', g: '♜', m: [], o: 9 }],
      l: [],
    }
    expect(unpack(compact).pieces[0].promotion).toBeUndefined()
  })
})
