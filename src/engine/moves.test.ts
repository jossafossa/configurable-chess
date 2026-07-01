import { describe, expect, it } from 'vitest'
import { createGame } from './game'
import { generateMoves } from './moves'
import { toIndex } from './board'
import { standardChess } from '~/presets/standardChess'
import type { Piece, Ruleset } from '~/hash/schema'

const targetSet = (game: ReturnType<typeof createGame>, from: number) =>
  new Set(generateMoves(game, from).map((move) => move.to))

describe('generateMoves — standard chess opening', () => {
  const game = createGame(standardChess)

  it('gives a first-move pawn one- and two-step advances', () => {
    const pawn = toIndex(4, 1, 8) // e2
    expect(targetSet(game, pawn)).toEqual(
      new Set([toIndex(4, 2, 8), toIndex(4, 3, 8)]),
    )
  })

  it('gives a knight its two open jumps', () => {
    const knight = toIndex(1, 0, 8) // b1
    expect(targetSet(game, knight)).toEqual(
      new Set([toIndex(0, 2, 8), toIndex(2, 2, 8)]),
    )
  })

  it('gives a back-rank rook no moves through its own pawns', () => {
    const rook = toIndex(0, 0, 8)
    expect(generateMoves(game, rook)).toHaveLength(0)
  })

  it('returns nothing for an opponent piece on player 0 turn', () => {
    const blackPawn = toIndex(4, 6, 8)
    expect(generateMoves(game, blackPawn)).toHaveLength(0)
  })
})

// A 5x1 strip (squares 0-4) with a void at square 2, used to isolate
// hop/void/capture/action semantics without an 8x8 board's noise.
const SLIDER: Piece = {
  id: 'slider',
  name: 'Slider',
  glyph: 'S',
  isRoyal: false,
  moves: [{ vectors: [[1, 0]], range: 'infinite', hop: false, action: 'both' }],
}
const HOPPER: Piece = {
  id: 'hopper',
  name: 'Hopper',
  glyph: 'H',
  isRoyal: false,
  moves: [{ vectors: [[1, 0]], range: 'infinite', hop: true, action: 'both' }],
}
const MOVE_ONLY: Piece = {
  id: 'move-only',
  name: 'MoveOnly',
  glyph: 'M',
  isRoyal: false,
  moves: [{ vectors: [[1, 0]], range: 'infinite', hop: false, action: 'move' }],
}
const CAPTURE_ONLY: Piece = {
  id: 'capture-only',
  name: 'CaptureOnly',
  glyph: 'C',
  isRoyal: false,
  moves: [{ vectors: [[1, 0]], range: 'infinite', hop: false, action: 'capture' }],
}
const FIRST_MOVE_ONLY: Piece = {
  id: 'first-move-only',
  name: 'FirstMoveOnly',
  glyph: 'F',
  isRoyal: false,
  moves: [
    { vectors: [[1, 0]], range: 1, hop: false, action: 'move', condition: 'firstMove' },
  ],
}

const stripRuleset = (pieces: Piece[]): Ruleset => ({
  version: 1,
  board: { width: 5, height: 1, voids: [2] },
  players: [
    { id: 'p0', name: 'P0', color: '#fff', facing: 0 },
    { id: 'p1', name: 'P1', color: '#000', facing: 180 },
  ],
  pieces,
  placement: [],
})

describe('generateMoves — hop, void, capture and action semantics', () => {
  it('returns nothing if the board cell references an unknown piece id', () => {
    const state = {
      ruleset: stripRuleset([SLIDER]),
      board: [{ pieceId: 'ghost', owner: 0, hasMoved: false }, undefined, undefined, undefined, undefined],
      turn: 0,
      eliminated: [],
      winner: undefined,
    }
    expect(generateMoves(state, 0)).toHaveLength(0)
  })

  it('stops a non-hopping slider before a void square', () => {
    const state = {
      ruleset: stripRuleset([SLIDER]),
      board: [{ pieceId: 'slider', owner: 0, hasMoved: false }, undefined, undefined, undefined, undefined],
      turn: 0,
      eliminated: [],
      winner: undefined,
    }
    expect(generateMoves(state, 0).map((m) => m.to)).toEqual([1])
  })

  it('lets a hopper jump the void and land beyond it', () => {
    const state = {
      ruleset: stripRuleset([HOPPER]),
      board: [{ pieceId: 'hopper', owner: 0, hasMoved: false }, undefined, undefined, undefined, undefined],
      turn: 0,
      eliminated: [],
      winner: undefined,
    }
    expect(generateMoves(state, 0).map((m) => m.to)).toEqual([1, 3, 4])
  })

  it('captures an enemy and stops the ray there', () => {
    const state = {
      ruleset: stripRuleset([SLIDER]),
      board: [
        { pieceId: 'slider', owner: 0, hasMoved: false },
        { pieceId: 'slider', owner: 1, hasMoved: false },
        undefined,
        undefined,
        undefined,
      ],
      turn: 0,
      eliminated: [],
      winner: undefined,
    }
    expect(generateMoves(state, 0)).toEqual([{ from: 0, to: 1, kind: 'capture' }])
  })

  it('refuses to capture its own piece and still stops the ray', () => {
    const state = {
      ruleset: stripRuleset([SLIDER]),
      board: [
        { pieceId: 'slider', owner: 0, hasMoved: false },
        { pieceId: 'slider', owner: 0, hasMoved: false },
        undefined,
        undefined,
        undefined,
      ],
      turn: 0,
      eliminated: [],
      winner: undefined,
    }
    expect(generateMoves(state, 0)).toHaveLength(0)
  })

  it('a move-only piece never captures the enemy blocking its ray', () => {
    const state = {
      ruleset: stripRuleset([MOVE_ONLY]),
      board: [
        { pieceId: 'move-only', owner: 0, hasMoved: false },
        { pieceId: 'move-only', owner: 1, hasMoved: false },
        undefined,
        undefined,
        undefined,
      ],
      turn: 0,
      eliminated: [],
      winner: undefined,
    }
    expect(generateMoves(state, 0)).toHaveLength(0)
  })

  it('a capture-only piece never moves onto an empty square', () => {
    const state = {
      ruleset: stripRuleset([CAPTURE_ONLY]),
      board: [{ pieceId: 'capture-only', owner: 0, hasMoved: false }, undefined, undefined, undefined, undefined],
      turn: 0,
      eliminated: [],
      winner: undefined,
    }
    expect(generateMoves(state, 0)).toHaveLength(0)
  })

  it('a firstMove-conditioned rule is inactive once the piece has moved', () => {
    const board = [{ pieceId: 'first-move-only', owner: 0, hasMoved: true }, undefined, undefined, undefined, undefined]
    const state = { ruleset: stripRuleset([FIRST_MOVE_ONLY]), board, turn: 0, eliminated: [], winner: undefined }
    expect(generateMoves(state, 0)).toHaveLength(0)
  })
})
