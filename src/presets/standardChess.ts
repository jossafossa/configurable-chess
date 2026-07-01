import type { Placed, Ruleset } from '~/hash/schema'
import { RULESET_VERSION } from '~/hash/schema'
import { BACK_RANK, CHESS_PIECES } from './pieces'

const buildPlacement = (): Placed[] => {
  const placement: Placed[] = []
  // Player 0 home ranks 0 (back) and 1 (pawns); player 1 home ranks 7 and 6.
  for (let file = 0; file < 8; file++) {
    placement.push({ square: file, pieceId: BACK_RANK[file], owner: 0 })
    placement.push({ square: 8 + file, pieceId: 'pawn', owner: 0 })
    placement.push({ square: 48 + file, pieceId: 'pawn', owner: 1 })
    placement.push({ square: 56 + file, pieceId: BACK_RANK[file], owner: 1 })
  }
  return placement
}

export const standardChess: Ruleset = {
  version: RULESET_VERSION,
  board: { width: 8, height: 8, voids: [] },
  players: [
    { id: 'white', name: 'White', color: '#f0f0f0', facing: 0 },
    { id: 'black', name: 'Black', color: '#333333', facing: 180 },
  ],
  pieces: CHESS_PIECES,
  placement: buildPlacement(),
}
