import type { MoveRule, Piece } from '~/hash/schema'

const ORTHOGONAL: [number, number][] = [[0, 1], [0, -1], [1, 0], [-1, 0]]
const DIAGONAL: [number, number][] = [[1, 1], [1, -1], [-1, 1], [-1, -1]]
const KNIGHT: [number, number][] = [
  [1, 2], [2, 1], [-1, 2], [-2, 1],
  [1, -2], [2, -1], [-1, -2], [-2, -1],
]

const slide = (vectors: [number, number][]): MoveRule => ({
  vectors,
  range: 'infinite',
  hop: false,
  action: 'both',
})

export const pawn: Piece = {
  id: 'pawn',
  name: 'Pawn',
  glyph: '♟',
  isRoyal: false,
  moves: [
    { vectors: [[0, 1]], range: 1, hop: false, action: 'move' },
    { vectors: [[0, 1]], range: 2, hop: false, action: 'move', condition: 'firstMove' },
    { vectors: [[1, 1], [-1, 1]], range: 1, hop: false, action: 'capture' },
  ],
  promotion: { onFarEdge: true, becomes: 'queen' },
}

export const knight: Piece = {
  id: 'knight',
  name: 'Knight',
  glyph: '♞',
  isRoyal: false,
  moves: [{ vectors: KNIGHT, range: 1, hop: true, action: 'both' }],
}

export const bishop: Piece = {
  id: 'bishop',
  name: 'Bishop',
  glyph: '♝',
  isRoyal: false,
  moves: [slide(DIAGONAL)],
}

export const rook: Piece = {
  id: 'rook',
  name: 'Rook',
  glyph: '♜',
  isRoyal: false,
  moves: [slide(ORTHOGONAL)],
}

export const queen: Piece = {
  id: 'queen',
  name: 'Queen',
  glyph: '♛',
  isRoyal: false,
  moves: [slide([...ORTHOGONAL, ...DIAGONAL])],
}

export const king: Piece = {
  id: 'king',
  name: 'King',
  glyph: '♚',
  isRoyal: true,
  moves: [{ vectors: [...ORTHOGONAL, ...DIAGONAL], range: 1, hop: false, action: 'both' }],
}

export const CHESS_PIECES: Piece[] = [pawn, knight, bishop, rook, queen, king]

export const BACK_RANK = [
  'rook', 'knight', 'bishop', 'queen', 'king', 'bishop', 'knight', 'rook',
]
