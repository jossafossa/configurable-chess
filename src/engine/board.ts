import type { Board, Facing } from '~/hash/schema'

export const toIndex = (x: number, y: number, width: number): number =>
  y * width + x

export const toCoords = (index: number, width: number): [number, number] => [
  index % width,
  Math.floor(index / width),
]

export const isInBounds = (x: number, y: number, board: Board): boolean =>
  x >= 0 && y >= 0 && x < board.width && y < board.height

export const isVoid = (index: number, board: Board): boolean =>
  board.voids.includes(index)

// The far edge for promotion is the edge in the player's forward direction.
export const isFarEdge = (
  x: number,
  y: number,
  facing: Facing,
  board: Board,
): boolean => {
  switch (facing) {
    case 0:
      return y === board.height - 1
    case 180:
      return y === 0
    case 90:
      return x === board.width - 1
    case 270:
      return x === 0
  }
}
