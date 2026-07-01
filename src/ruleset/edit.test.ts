import { describe, expect, it } from 'vitest'
import {
  addPiece,
  addPlayer,
  clearPlacement,
  deletePiece,
  removePlayer,
  reorderPieces,
  reorderPlayers,
  resizeBoard,
  setPlacement,
  toggleVoid,
  updatePiece,
  updatePlayer,
} from './edit'
import type { Piece, Ruleset } from '~/hash/schema'

const ROOK: Piece = { id: 'rook', name: 'Rook', glyph: '♜', isRoyal: false, moves: [] }
const KING: Piece = { id: 'king', name: 'King', glyph: '♚', isRoyal: true, moves: [] }

// 3x3 board, two players, a rook for player 0 and a king for player 1.
const BASE_RULESET: Ruleset = {
  version: 1,
  board: { width: 3, height: 3, voids: [] },
  players: [
    { id: 'white', name: 'White', color: '#fff', facing: 0 },
    { id: 'black', name: 'Black', color: '#000', facing: 180 },
  ],
  pieces: [ROOK, KING],
  placement: [
    { square: 0, pieceId: 'rook', owner: 0 },
    { square: 8, pieceId: 'king', owner: 1 },
  ],
}

describe('resizeBoard', () => {
  it('remaps voids and placement by coordinate, dropping what falls outside the new bounds', () => {
    // Square 8 is (x:2, y:2) on a 3-wide board — outside a 2x2 board.
    const withVoid = { ...BASE_RULESET, board: { ...BASE_RULESET.board, voids: [4] } } // (1,1)
    const next = resizeBoard(withVoid, 2, 2)

    expect(next.board).toEqual({ width: 2, height: 2, voids: [3] }) // (1,1) -> index 3 on width 2
    expect(next.placement).toEqual([{ square: 0, pieceId: 'rook', owner: 0 }])
  })

  it('keeps in-bounds squares at their recomputed index when growing', () => {
    const next = resizeBoard(BASE_RULESET, 4, 4)
    // (2,2) on width 3 -> (2,2) on width 4 -> index 10
    expect(next.placement).toContainEqual({ square: 10, pieceId: 'king', owner: 1 })
  })
})

describe('toggleVoid', () => {
  it('voids an empty square', () => {
    const next = toggleVoid(BASE_RULESET, 4)
    expect(next.board.voids).toEqual([4])
  })

  it('voiding an occupied square also clears its placement', () => {
    const next = toggleVoid(BASE_RULESET, 0)
    expect(next.board.voids).toEqual([0])
    expect(next.placement).toEqual([{ square: 8, pieceId: 'king', owner: 1 }])
  })

  it('un-voids an already-void square', () => {
    const voided = { ...BASE_RULESET, board: { ...BASE_RULESET.board, voids: [4] } }
    const next = toggleVoid(voided, 4)
    expect(next.board.voids).toEqual([])
  })
})

describe('setPlacement', () => {
  it('stamps a piece onto an empty square', () => {
    const next = setPlacement(BASE_RULESET, 4, 'king', 0)
    expect(next.placement).toContainEqual({ square: 4, pieceId: 'king', owner: 0 })
  })

  it('replaces whatever was already on that square', () => {
    const next = setPlacement(BASE_RULESET, 0, 'king', 1)
    expect(next.placement.filter((p) => p.square === 0)).toEqual([
      { square: 0, pieceId: 'king', owner: 1 },
    ])
  })

  it('refuses to place a piece on a void square', () => {
    const voided = { ...BASE_RULESET, board: { ...BASE_RULESET.board, voids: [4] } }
    const next = setPlacement(voided, 4, 'king', 0)
    expect(next).toBe(voided)
  })
})

describe('clearPlacement', () => {
  it('removes whatever piece sits on the square', () => {
    const next = clearPlacement(BASE_RULESET, 0)
    expect(next.placement).toEqual([{ square: 8, pieceId: 'king', owner: 1 }])
  })

  it('is a no-op for an already-empty square', () => {
    const next = clearPlacement(BASE_RULESET, 4)
    expect(next.placement).toEqual(BASE_RULESET.placement)
  })
})

describe('addPlayer', () => {
  it('appends a player with a fresh id', () => {
    const next = addPlayer(BASE_RULESET)
    expect(next.players).toHaveLength(3)
    expect(next.players[2].name).toBe('Red')
    expect(next.players[2].id).not.toBe('white')
    expect(next.players[2].id).not.toBe('black')
  })

  it('refuses to add a 5th player', () => {
    const fourPlayers: Ruleset = {
      ...BASE_RULESET,
      players: [
        ...BASE_RULESET.players,
        { id: 'red', name: 'Red', color: '#f00', facing: 90 },
        { id: 'blue', name: 'Blue', color: '#00f', facing: 270 },
      ],
    }
    const next = addPlayer(fourPlayers)
    expect(next).toBe(fourPlayers)
    expect(next.players).toHaveLength(4)
  })
})

describe('removePlayer', () => {
  const threePlayers: Ruleset = {
    ...BASE_RULESET,
    players: [...BASE_RULESET.players, { id: 'red', name: 'Red', color: '#f00', facing: 90 }],
    placement: [
      { square: 0, pieceId: 'rook', owner: 0 },
      { square: 4, pieceId: 'king', owner: 1 },
      { square: 8, pieceId: 'rook', owner: 2 },
    ],
  }

  it('drops the removed player and their pieces, shifting higher owners down', () => {
    const next = removePlayer(threePlayers, 1)
    expect(next.players.map((p) => p.id)).toEqual(['white', 'red'])
    expect(next.placement).toEqual([
      { square: 0, pieceId: 'rook', owner: 0 },
      { square: 8, pieceId: 'rook', owner: 1 }, // owner 2 shifted down to 1
    ])
  })

  it('leaves lower-owner placements untouched', () => {
    const next = removePlayer(threePlayers, 2)
    expect(next.placement).toEqual([
      { square: 0, pieceId: 'rook', owner: 0 },
      { square: 4, pieceId: 'king', owner: 1 },
    ])
  })

  it('refuses to go below the minimum of 2 players', () => {
    const next = removePlayer(BASE_RULESET, 0)
    expect(next).toBe(BASE_RULESET)
    expect(next.players).toHaveLength(2)
  })
})

describe('reorderPlayers', () => {
  const threePlayers: Ruleset = {
    ...BASE_RULESET,
    players: [...BASE_RULESET.players, { id: 'red', name: 'Red', color: '#f00', facing: 90 }],
    placement: [
      { square: 0, pieceId: 'rook', owner: 0 },
      { square: 4, pieceId: 'king', owner: 1 },
      { square: 8, pieceId: 'rook', owner: 2 },
    ],
  }

  it('moves a player to a new position and remaps every placement owner along with it', () => {
    const next = reorderPlayers(threePlayers, 0, 2)
    expect(next.players.map((p) => p.id)).toEqual(['black', 'red', 'white'])
    // owner 0 (white) moved to index 2; owner 1 (black) shifted to 0; owner 2 (red) shifted to 1.
    expect(next.placement).toEqual([
      { square: 0, pieceId: 'rook', owner: 2 },
      { square: 4, pieceId: 'king', owner: 0 },
      { square: 8, pieceId: 'rook', owner: 1 },
    ])
  })

  it('is a no-op when from equals to', () => {
    const next = reorderPlayers(threePlayers, 1, 1)
    expect(next).toBe(threePlayers)
  })

  it('is a no-op for an out-of-range index', () => {
    const next = reorderPlayers(threePlayers, 0, 5)
    expect(next).toBe(threePlayers)
  })
})

describe('updatePlayer', () => {
  it('patches only the targeted player', () => {
    const next = updatePlayer(BASE_RULESET, 1, { name: 'Midnight' })
    expect(next.players[0].name).toBe('White')
    expect(next.players[1].name).toBe('Midnight')
  })
})

describe('addPiece', () => {
  it('appends a new default piece and returns it', () => {
    const { ruleset, piece } = addPiece(BASE_RULESET)
    expect(ruleset.pieces).toHaveLength(3)
    expect(piece.name).toBe('New Piece')
    expect(piece.isRoyal).toBe(false)
    expect(ruleset.pieces[2]).toBe(piece)
  })

  it('skips past an id that would collide with an existing piece', () => {
    // With 2 pieces, the first guess is 'piece-3' — pre-occupy it so addPiece
    // must advance to 'piece-4'.
    const withPieceThree: Ruleset = {
      ...BASE_RULESET,
      pieces: [{ id: 'piece-3', name: 'X', glyph: 'X', isRoyal: false, moves: [] }, KING],
    }
    const { piece } = addPiece(withPieceThree)
    expect(piece.id).toBe('piece-4')
  })
})

describe('reorderPieces', () => {
  it('moves a piece to a new position in the array', () => {
    const threePieces = { ...BASE_RULESET, pieces: [ROOK, KING, { id: 'q', name: 'Q', glyph: 'Q', isRoyal: false, moves: [] }] }
    const next = reorderPieces(threePieces, 0, 2)
    expect(next.pieces.map((p) => p.id)).toEqual(['king', 'q', 'rook'])
  })

  it('is a no-op when from equals to', () => {
    const next = reorderPieces(BASE_RULESET, 0, 0)
    expect(next).toBe(BASE_RULESET)
  })

  it('is a no-op for an out-of-range index', () => {
    const next = reorderPieces(BASE_RULESET, 0, 5)
    expect(next).toBe(BASE_RULESET)
  })
})

describe('updatePiece', () => {
  it('replaces the piece with a matching id', () => {
    const renamed: Piece = { ...ROOK, name: 'Castle' }
    const next = updatePiece(BASE_RULESET, renamed)
    expect(next.pieces[0].name).toBe('Castle')
    expect(next.pieces[1]).toBe(KING)
  })
})

describe('deletePiece', () => {
  it('removes the piece, its placements, and clears any promotion pointing at it', () => {
    const withPromotion: Ruleset = {
      ...BASE_RULESET,
      pieces: [
        { ...ROOK, promotion: { onFarEdge: true, becomes: 'king' } },
        KING,
      ],
    }
    const next = deletePiece(withPromotion, 'king')
    expect(next.pieces.map((p) => p.id)).toEqual(['rook'])
    expect(next.pieces[0].promotion).toBeUndefined()
    expect(next.placement).toEqual([{ square: 0, pieceId: 'rook', owner: 0 }])
  })

  it('leaves other pieces and their promotions untouched', () => {
    const withPromotion: Ruleset = {
      ...BASE_RULESET,
      pieces: [{ ...ROOK, promotion: { onFarEdge: true, becomes: 'rook' } }, KING],
    }
    const next = deletePiece(withPromotion, 'king')
    expect(next.pieces[0].promotion).toEqual({ onFarEdge: true, becomes: 'rook' })
  })
})
