import type { Ruleset } from '~/hash/schema'

// A piece as it sits on the live board. hasMoved gates firstMove-conditioned rules.
export type PlacedPiece = {
  pieceId: string
  owner: number
  hasMoved: boolean
}

// Board is a flat array indexed by `y * width + x`; undefined = empty square.
export type Cell = PlacedPiece | undefined

export type MoveKind = 'move' | 'capture'

export type Move = {
  from: number
  to: number
  kind: MoveKind
}

export type GameState = {
  ruleset: Ruleset
  board: Cell[]
  turn: number // index into ruleset.players
  eliminated: number[]
  winner: number | undefined
}
