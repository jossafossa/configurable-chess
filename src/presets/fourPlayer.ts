import type { Placed, Ruleset } from '~/hash/schema'
import { RULESET_VERSION } from '~/hash/schema'
import { BACK_RANK, CHESS_PIECES } from './pieces'

const SIZE = 14
const at = (x: number, y: number): number => y * SIZE + x

// The 3×3 corners are off-board, giving the classic cross-shaped 4-player board.
const buildVoids = (): number[] => {
  const voids: number[] = []
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      const inCorner = (x < 3 || x > 10) && (y < 3 || y > 10)
      if (inCorner) voids.push(at(x, y))
    }
  }
  return voids
}

// Each player lines up on their own edge across the eight central files/ranks,
// with pawns one step in. Facing points toward the centre.
const buildPlacement = (): Placed[] => {
  const placement: Placed[] = []
  for (let i = 0; i < 8; i++) {
    const back = BACK_RANK[i]
    const c = 3 + i
    // Bottom (owner 0) and top (owner 1).
    placement.push({ square: at(c, 13), pieceId: back, owner: 0 })
    placement.push({ square: at(c, 12), pieceId: 'pawn', owner: 0 })
    placement.push({ square: at(c, 0), pieceId: back, owner: 1 })
    placement.push({ square: at(c, 1), pieceId: 'pawn', owner: 1 })
    // Left (owner 2) and right (owner 3).
    placement.push({ square: at(0, c), pieceId: back, owner: 2 })
    placement.push({ square: at(1, c), pieceId: 'pawn', owner: 2 })
    placement.push({ square: at(13, c), pieceId: back, owner: 3 })
    placement.push({ square: at(12, c), pieceId: 'pawn', owner: 3 })
  }
  return placement
}

export const fourPlayer: Ruleset = {
  version: RULESET_VERSION,
  board: { width: SIZE, height: SIZE, voids: buildVoids() },
  players: [
    { id: 'white', name: 'White', color: '#f0f0f0', facing: 180 },
    { id: 'black', name: 'Black', color: '#333333', facing: 0 },
    { id: 'red', name: 'Red', color: '#c0392b', facing: 90 },
    { id: 'blue', name: 'Blue', color: '#2980b9', facing: 270 },
  ],
  pieces: CHESS_PIECES,
  placement: buildPlacement(),
}
