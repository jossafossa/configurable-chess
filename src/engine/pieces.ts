import type { Piece, Placed } from '~/hash/schema'

export const getPieceById = (pieces: Piece[], id: string): Piece | undefined =>
  pieces.find((piece) => piece.id === id)

export const toPieceMap = (pieces: Piece[]): Map<string, Piece> =>
  new Map(pieces.map((piece) => [piece.id, piece]))

export const toPlacementMap = (placement: Placed[]): Map<number, Placed> =>
  new Map(placement.map((placed) => [placed.square, placed]))
