import type { Piece, Placed, Ruleset } from '~/hash/schema'
import { RULESET_VERSION } from '~/hash/schema'

const ORTHOGONAL: [number, number][] = [[0, 1], [0, -1], [1, 0], [-1, 0]]
const DIAGONAL: [number, number][] = [[1, 1], [1, -1], [-1, 1], [-1, -1]]
const ALL8: [number, number][] = [...ORTHOGONAL, ...DIAGONAL]
const KNIGHT: [number, number][] = [
  [1, 2], [2, 1], [-1, 2], [-2, 1],
  [1, -2], [2, -1], [-1, -2], [-2, -1],
]

// Royal. Steps one square anywhere, or teleports two squares orthogonally,
// leaping whatever is between.
const saucer: Piece = {
  id: 'saucer',
  name: 'Saucer',
  glyph: '🛸',
  isRoyal: true,
  moves: [
    { vectors: ALL8, range: 1, hop: false, action: 'both' },
    { vectors: ORTHOGONAL, range: 2, hop: true, action: 'move' },
  ],
}

// Slides forever diagonally, and rockets forever orthogonally straight through
// any blockers.
const comet: Piece = {
  id: 'comet',
  name: 'Comet',
  glyph: '☄',
  isRoyal: false,
  moves: [
    { vectors: DIAGONAL, range: 'infinite', hop: false, action: 'both' },
    { vectors: ORTHOGONAL, range: 'infinite', hop: true, action: 'both' },
  ],
}

// Leaps like a knight (over anything), and may shuffle one square diagonally.
const cyclone: Piece = {
  id: 'cyclone',
  name: 'Cyclone',
  glyph: '🌀',
  isRoyal: false,
  moves: [
    { vectors: KNIGHT, range: 1, hop: true, action: 'both' },
    { vectors: DIAGONAL, range: 1, hop: false, action: 'move' },
  ],
}

// Glides up to two squares in any direction.
const star: Piece = {
  id: 'star',
  name: 'Star',
  glyph: '⭐',
  isRoyal: false,
  moves: [{ vectors: ALL8, range: 2, hop: false, action: 'both' }],
}

const BACK_RANK = [
  'comet', 'cyclone', 'star', 'saucer', 'star', 'cyclone', 'comet', 'star',
]

// The 2×2 heart of the board is a black hole — impassable, uncapturable.
const VOIDS = [27, 28, 35, 36]

const buildPlacement = (): Placed[] => {
  const placement: Placed[] = []
  for (let file = 0; file < 8; file++) {
    placement.push({ square: file, pieceId: BACK_RANK[file], owner: 0 })
    placement.push({ square: 56 + file, pieceId: BACK_RANK[file], owner: 1 })
  }
  return placement
}

export const blackhole: Ruleset = {
  version: RULESET_VERSION,
  board: { width: 8, height: 8, voids: VOIDS },
  players: [
    { id: 'nova', name: 'Nova', color: '#e67e22', facing: 0 },
    { id: 'pulsar', name: 'Pulsar', color: '#9b59b6', facing: 180 },
  ],
  pieces: [saucer, comet, cyclone, star],
  placement: buildPlacement(),
}
