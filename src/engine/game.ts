import type { Cell, GameState, Move, PlacedPiece } from './types'
import type { Ruleset } from '~/hash/schema'
import { isFarEdge, toCoords } from './board'
import { getPieceById } from './pieces'

export const createGame = (ruleset: Ruleset): GameState => {
  const board: Cell[] = new Array(ruleset.board.width * ruleset.board.height).fill(
    undefined,
  )
  for (const { square, pieceId, owner } of ruleset.placement) {
    board[square] = { pieceId, owner, hasMoved: false }
  }
  return { ruleset, board, turn: 0, eliminated: [], winner: undefined }
}

const ownsRoyal = (board: Cell[], ruleset: Ruleset, owner: number): boolean =>
  board.some((cell) => {
    if (!cell || cell.owner !== owner) return false
    return getPieceById(ruleset.pieces, cell.pieceId)?.isRoyal ?? false
  })

const nextTurn = (from: number, eliminated: number[], playerCount: number): number => {
  for (let step = 1; step <= playerCount; step++) {
    const candidate = (from + step) % playerCount
    if (!eliminated.includes(candidate)) return candidate
  }
  return from
}

const maybePromote = (
  piece: PlacedPiece,
  to: number,
  state: GameState,
): PlacedPiece => {
  const definition = getPieceById(state.ruleset.pieces, piece.pieceId)
  const promotion = definition?.promotion
  if (!promotion) return piece

  const [x, y] = toCoords(to, state.ruleset.board.width)
  const facing = state.ruleset.players[piece.owner].facing
  if (!isFarEdge(x, y, facing, state.ruleset.board)) return piece

  return { ...piece, pieceId: promotion.becomes }
}

// After a capture, any player no longer holding a royal piece is eliminated;
// a single survivor wins. Kept separate from applyMove so the elimination
// rule can be reasoned about (and tested) independently of move application.
const checkEliminations = (
  board: Cell[],
  ruleset: Ruleset,
  previouslyEliminated: number[],
): { eliminated: number[]; winner: number | undefined } => {
  const eliminated = [...previouslyEliminated]
  for (let owner = 0; owner < ruleset.players.length; owner++) {
    if (eliminated.includes(owner)) continue
    if (!ownsRoyal(board, ruleset, owner)) eliminated.push(owner)
  }

  const alive = ruleset.players
    .map((_, index) => index)
    .filter((index) => !eliminated.includes(index))

  return { eliminated, winner: alive.length === 1 ? alive[0] : undefined }
}

// Apply an already-validated move. Returns the next state; does not mutate.
// History/undo is the reducer's concern, not the engine's.
export const applyMove = (state: GameState, move: Move): GameState => {
  if (state.winner !== undefined) return state

  const mover = state.board[move.from]
  if (!mover) return state

  const board = state.board.slice()
  board[move.from] = undefined
  board[move.to] = maybePromote({ ...mover, hasMoved: true }, move.to, state)

  const { eliminated, winner } =
    move.kind === 'capture'
      ? checkEliminations(board, state.ruleset, state.eliminated)
      : { eliminated: state.eliminated, winner: state.winner }

  return {
    ...state,
    board,
    eliminated,
    winner,
    turn: winner === undefined
      ? nextTurn(state.turn, eliminated, state.ruleset.players.length)
      : state.turn,
  }
}
