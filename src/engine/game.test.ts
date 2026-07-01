import { describe, expect, it } from 'vitest'
import { applyMove, createGame } from './game'
import { toIndex } from './board'
import { standardChess } from '~/presets/standardChess'
import type { Piece, Ruleset } from '~/hash/schema'

describe('createGame', () => {
  it('places every ruleset piece and starts on player 0 with no eliminations', () => {
    const game = createGame(standardChess)
    expect(game.turn).toBe(0)
    expect(game.eliminated).toEqual([])
    expect(game.winner).toBeUndefined()
    expect(game.board[toIndex(4, 0, 8)]).toEqual({
      pieceId: 'king',
      owner: 0,
      hasMoved: false,
    })
  })

  it('leaves unplaced squares empty', () => {
    const game = createGame(standardChess)
    expect(game.board[toIndex(4, 4, 8)]).toBeUndefined()
  })
})

describe('applyMove — basic move', () => {
  it('relocates the piece and marks it as moved', () => {
    const game = createGame(standardChess)
    const from = toIndex(4, 1, 8) // e2
    const to = toIndex(4, 3, 8) // e4
    const next = applyMove(game, { from, to, kind: 'move' })

    expect(next.board[from]).toBeUndefined()
    expect(next.board[to]).toEqual({ pieceId: 'pawn', owner: 0, hasMoved: true })
  })

  it('advances the turn to the next player', () => {
    const game = createGame(standardChess)
    const next = applyMove(game, {
      from: toIndex(4, 1, 8),
      to: toIndex(4, 3, 8),
      kind: 'move',
    })
    expect(next.turn).toBe(1)
  })

  it('is a no-op when there is no piece on the from-square', () => {
    const game = createGame(standardChess)
    const next = applyMove(game, { from: toIndex(4, 4, 8), to: toIndex(4, 5, 8), kind: 'move' })
    expect(next).toBe(game)
  })

  it('refuses further moves once a winner is declared', () => {
    const game = createGame(standardChess)
    const won = { ...game, winner: 0 }
    const next = applyMove(won, {
      from: toIndex(4, 1, 8),
      to: toIndex(4, 3, 8),
      kind: 'move',
    })
    expect(next).toBe(won)
  })
})

// Minimal two-piece, two-player ruleset for exercising promotion and
// elimination without standard chess's 32-piece noise.
const ROYAL: Piece = { id: 'royal', name: 'Royal', glyph: 'R', isRoyal: true, moves: [] }
const PAWN_PROMOTES: Piece = {
  id: 'pawn',
  name: 'Pawn',
  glyph: 'P',
  isRoyal: false,
  moves: [],
  promotion: { onFarEdge: true, becomes: 'royal' },
}

const duelRuleset = (pieces: Piece[]): Ruleset => ({
  version: 1,
  board: { width: 3, height: 3, voids: [] },
  players: [
    { id: 'p0', name: 'P0', color: '#fff', facing: 0 },
    { id: 'p1', name: 'P1', color: '#000', facing: 180 },
  ],
  pieces,
  placement: [],
})

describe('applyMove — promotion', () => {
  it('promotes a piece that reaches its player-relative far edge', () => {
    const game = createGame(duelRuleset([PAWN_PROMOTES, ROYAL]))
    const from = toIndex(0, 1, 3)
    const to = toIndex(0, 2, 3) // far edge for facing 0 is the last row
    const board = game.board.slice()
    board[from] = { pieceId: 'pawn', owner: 0, hasMoved: false }
    const next = applyMove({ ...game, board }, { from, to, kind: 'move' })

    expect(next.board[to]).toEqual({ pieceId: 'royal', owner: 0, hasMoved: true })
  })

  it('does not promote before reaching the far edge', () => {
    const game = createGame(duelRuleset([PAWN_PROMOTES, ROYAL]))
    const from = toIndex(0, 0, 3)
    const to = toIndex(0, 1, 3)
    const board = game.board.slice()
    board[from] = { pieceId: 'pawn', owner: 0, hasMoved: false }
    const next = applyMove({ ...game, board }, { from, to, kind: 'move' })

    expect(next.board[to]).toEqual({ pieceId: 'pawn', owner: 0, hasMoved: true })
  })
})

describe('applyMove — elimination and winner', () => {
  it('treats a stale piece id (no matching piece definition) as non-royal, not a crash', () => {
    // Player 0's only piece references a piece id absent from the ruleset.
    // An unrelated capture between players 1 and 2 still re-checks everyone,
    // so this proves the ghost cell resolves to "no royal" instead of throwing.
    const ruleset: Ruleset = {
      version: 1,
      board: { width: 3, height: 1, voids: [] },
      players: [
        { id: 'p0', name: 'P0', color: '#fff', facing: 0 },
        { id: 'p1', name: 'P1', color: '#000', facing: 180 },
        { id: 'p2', name: 'P2', color: '#f00', facing: 90 },
      ],
      pieces: [ROYAL],
      placement: [],
    }
    const game = createGame(ruleset)
    const board = game.board.slice()
    board[0] = { pieceId: 'ghost', owner: 0, hasMoved: false }
    board[1] = { pieceId: 'royal', owner: 1, hasMoved: false }
    board[2] = { pieceId: 'royal', owner: 2, hasMoved: false }
    const next = applyMove({ ...game, board }, { from: 1, to: 2, kind: 'capture' })

    expect(next.eliminated).toContain(0)
  })

  it('eliminates a player whose last royal piece is captured', () => {
    const game = createGame(duelRuleset([ROYAL]))
    const from = toIndex(0, 0, 3)
    const to = toIndex(1, 0, 3)
    const board = game.board.slice()
    board[from] = { pieceId: 'royal', owner: 0, hasMoved: false }
    board[to] = { pieceId: 'royal', owner: 1, hasMoved: false }
    const next = applyMove({ ...game, board }, { from, to, kind: 'capture' })

    expect(next.eliminated).toEqual([1])
    expect(next.winner).toBe(0)
  })

  it('does not eliminate on a move that is not a capture', () => {
    const game = createGame(duelRuleset([ROYAL]))
    const from = toIndex(0, 0, 3)
    const to = toIndex(1, 0, 3)
    const board = game.board.slice()
    board[from] = { pieceId: 'royal', owner: 0, hasMoved: false }
    const next = applyMove({ ...game, board }, { from, to, kind: 'move' })

    expect(next.eliminated).toEqual([])
    expect(next.winner).toBeUndefined()
  })

  it('skips already-eliminated players and stops on the sole survivor', () => {
    // Three players; player 1 is already out. Player 2 captures player 0's
    // royal, so play should land on player 2 (the only one left) and declare them winner.
    const ruleset: Ruleset = {
      version: 1,
      board: { width: 3, height: 1, voids: [] },
      players: [
        { id: 'p0', name: 'P0', color: '#fff', facing: 0 },
        { id: 'p1', name: 'P1', color: '#000', facing: 180 },
        { id: 'p2', name: 'P2', color: '#f00', facing: 90 },
      ],
      pieces: [ROYAL],
      placement: [],
    }
    const game = createGame(ruleset)
    const board = game.board.slice()
    board[0] = { pieceId: 'royal', owner: 0, hasMoved: false }
    board[2] = { pieceId: 'royal', owner: 2, hasMoved: false }
    const next = applyMove(
      { ...game, board, turn: 2, eliminated: [1] },
      { from: 2, to: 0, kind: 'capture' },
    )

    expect(next.eliminated.sort()).toEqual([0, 1])
    expect(next.winner).toBe(2)
  })

  it('advances turn to the next non-eliminated player after a non-winning capture', () => {
    // Four players; player 1 is already out. Player 0 captures one of player
    // 2's two royals, so nobody new is eliminated and turn should skip
    // straight past the already-eliminated player 1 to player 2.
    const ruleset: Ruleset = {
      version: 1,
      board: { width: 4, height: 1, voids: [] },
      players: [
        { id: 'p0', name: 'P0', color: '#fff', facing: 0 },
        { id: 'p1', name: 'P1', color: '#000', facing: 180 },
        { id: 'p2', name: 'P2', color: '#f00', facing: 90 },
        { id: 'p3', name: 'P3', color: '#00f', facing: 270 },
      ],
      pieces: [ROYAL],
      placement: [],
    }
    const game = createGame(ruleset)
    const board = game.board.slice()
    board[0] = { pieceId: 'royal', owner: 0, hasMoved: false }
    board[1] = { pieceId: 'royal', owner: 2, hasMoved: false } // captured
    board[2] = { pieceId: 'royal', owner: 2, hasMoved: false } // player 2's spare royal
    board[3] = { pieceId: 'royal', owner: 3, hasMoved: false }
    const next = applyMove(
      { ...game, board, turn: 0, eliminated: [1] },
      { from: 0, to: 1, kind: 'capture' },
    )

    expect(next.eliminated).toEqual([1])
    expect(next.winner).toBeUndefined()
    expect(next.turn).toBe(2)
  })
})
