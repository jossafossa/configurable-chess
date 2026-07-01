import { describe, expect, it } from 'vitest'
import { getPieceById, toPieceMap, toPlacementMap } from './pieces'
import type { Piece, Placed } from '~/hash/schema'

const ROOK: Piece = { id: 'rook', name: 'Rook', glyph: '♜', isRoyal: false, moves: [] }
const KING: Piece = { id: 'king', name: 'King', glyph: '♚', isRoyal: true, moves: [] }

describe('getPieceById', () => {
  it('finds a piece by id', () => {
    expect(getPieceById([ROOK, KING], 'king')).toBe(KING)
  })

  it('returns undefined for an unknown id', () => {
    expect(getPieceById([ROOK], 'king')).toBeUndefined()
  })
})

describe('toPieceMap', () => {
  it('indexes pieces by id', () => {
    const map = toPieceMap([ROOK, KING])
    expect(map.get('rook')).toBe(ROOK)
    expect(map.get('king')).toBe(KING)
    expect(map.size).toBe(2)
  })
})

describe('toPlacementMap', () => {
  it('indexes placements by square', () => {
    const placement: Placed[] = [
      { square: 0, pieceId: 'rook', owner: 0 },
      { square: 7, pieceId: 'king', owner: 1 },
    ]
    const map = toPlacementMap(placement)
    expect(map.get(0)).toEqual({ square: 0, pieceId: 'rook', owner: 0 })
    expect(map.get(7)).toEqual({ square: 7, pieceId: 'king', owner: 1 })
    expect(map.has(1)).toBe(false)
  })
})
