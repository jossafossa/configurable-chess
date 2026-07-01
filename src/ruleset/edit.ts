import type { Piece, Placed, Player, Ruleset } from '~/hash/schema'

const PLAYER_DEFAULTS: Omit<Player, 'id'>[] = [
  { name: 'White', color: '#f0f0f0', facing: 0 },
  { name: 'Black', color: '#333333', facing: 180 },
  { name: 'Red', color: '#c0392b', facing: 90 },
  { name: 'Blue', color: '#2980b9', facing: 270 },
]

const MIN_PLAYERS = 2
const MAX_PLAYERS = 4

// Both a board resize (square indices) and a player removal/reorder (owner
// indices) boil down to the same shape: run one field of every placement
// through a transform, dropping entries the transform can't map anywhere.
const remapPlacements = (
  placement: Placed[],
  field: 'square' | 'owner',
  transform: (value: number) => number | undefined,
): Placed[] =>
  placement
    .map((placed) => {
      const next = transform(placed[field])
      return next === undefined ? undefined : { ...placed, [field]: next }
    })
    .filter((placed): placed is Placed => placed !== undefined)

// Square indices are width-dependent (index = y * width + x), so any resize must
// remap by coordinate and drop whatever falls outside the new bounds.
const remapIndex = (
  index: number,
  oldWidth: number,
  newWidth: number,
  newHeight: number,
): number | undefined => {
  const x = index % oldWidth
  const y = Math.floor(index / oldWidth)
  if (x >= newWidth || y >= newHeight) return undefined
  return y * newWidth + x
}

export const resizeBoard = (
  ruleset: Ruleset,
  width: number,
  height: number,
): Ruleset => {
  const oldWidth = ruleset.board.width
  const remap = (square: number) => remapIndex(square, oldWidth, width, height)

  const voids = ruleset.board.voids
    .map(remap)
    .filter((square): square is number => square !== undefined)

  return {
    ...ruleset,
    board: { width, height, voids },
    placement: remapPlacements(ruleset.placement, 'square', remap),
  }
}

// Voiding a square also clears any piece placed on it — pieces can't sit on a void.
export const toggleVoid = (ruleset: Ruleset, square: number): Ruleset => {
  const isVoid = ruleset.board.voids.includes(square)
  const voids = isVoid
    ? ruleset.board.voids.filter((value) => value !== square)
    : [...ruleset.board.voids, square]
  const placement = isVoid
    ? ruleset.placement
    : ruleset.placement.filter((placed) => placed.square !== square)

  return { ...ruleset, board: { ...ruleset.board, voids }, placement }
}

// Stamp a piece onto a square (one piece per square). Voids can't hold pieces.
export const setPlacement = (
  ruleset: Ruleset,
  square: number,
  pieceId: string,
  owner: number,
): Ruleset => {
  if (ruleset.board.voids.includes(square)) return ruleset
  const placement = ruleset.placement.filter((placed) => placed.square !== square)
  return { ...ruleset, placement: [...placement, { square, pieceId, owner }] }
}

export const clearPlacement = (ruleset: Ruleset, square: number): Ruleset => ({
  ...ruleset,
  placement: ruleset.placement.filter((placed) => placed.square !== square),
})

export const addPlayer = (ruleset: Ruleset): Ruleset => {
  if (ruleset.players.length >= MAX_PLAYERS) return ruleset
  const next: Player = {
    ...PLAYER_DEFAULTS[ruleset.players.length],
    id: crypto.randomUUID(),
  }
  return { ...ruleset, players: [...ruleset.players, next] }
}

// Owners are player indices, so removing a player drops their pieces and shifts
// every higher owner index down by one to stay in sync with the players array.
const shiftOwnerDown = (owner: number, removedIndex: number): number | undefined => {
  if (owner === removedIndex) return undefined
  if (owner > removedIndex) return owner - 1
  return owner
}

export const removePlayer = (ruleset: Ruleset, index: number): Ruleset => {
  if (ruleset.players.length <= MIN_PLAYERS) return ruleset
  return {
    ...ruleset,
    players: ruleset.players.filter((_, i) => i !== index),
    placement: remapPlacements(ruleset.placement, 'owner', (owner) =>
      shiftOwnerDown(owner, index),
    ),
  }
}

const arrayMove = <T>(items: T[], from: number, to: number): T[] => {
  const next = [...items]
  const [moved] = next.splice(from, 1)
  next.splice(to, 0, moved)
  return next
}

// Move a player to a new position in turn order. Owners are player indices, so
// every placement's owner is remapped through the same permutation to stay
// attached to the right side.
export const reorderPlayers = (ruleset: Ruleset, from: number, to: number): Ruleset => {
  if (from === to) return ruleset
  const count = ruleset.players.length
  if (from < 0 || to < 0 || from >= count || to >= count) return ruleset

  const players = arrayMove(ruleset.players, from, to)
  // perm[newIndex] = oldIndex; invert to map old owner indices onto new ones.
  const perm = arrayMove([...Array(count).keys()], from, to)
  const oldToNew: number[] = []
  perm.forEach((oldIndex, newIndex) => {
    oldToNew[oldIndex] = newIndex
  })

  return {
    ...ruleset,
    players,
    placement: remapPlacements(ruleset.placement, 'owner', (owner) => oldToNew[owner]),
  }
}

export const updatePlayer = (
  ruleset: Ruleset,
  index: number,
  changes: Partial<Player>,
): Ruleset => ({
  ...ruleset,
  players: ruleset.players.map((player, i) =>
    i === index ? { ...player, ...changes } : player,
  ),
})

const uniquePieceId = (ruleset: Ruleset): string => {
  const existing = new Set(ruleset.pieces.map((piece) => piece.id))
  let index = ruleset.pieces.length + 1
  while (existing.has(`piece-${index}`)) index++
  return `piece-${index}`
}

export const addPiece = (ruleset: Ruleset): { ruleset: Ruleset; piece: Piece } => {
  const piece: Piece = {
    id: uniquePieceId(ruleset),
    name: 'New Piece',
    glyph: '★',
    isRoyal: false,
    moves: [],
  }
  return { ruleset: { ...ruleset, pieces: [...ruleset.pieces, piece] }, piece }
}

// Piece order is purely presentational (palette + promotion lists); pieces are
// referenced by id, so no remapping is needed.
export const reorderPieces = (ruleset: Ruleset, from: number, to: number): Ruleset => {
  if (from === to) return ruleset
  const count = ruleset.pieces.length
  if (from < 0 || to < 0 || from >= count || to >= count) return ruleset
  return { ...ruleset, pieces: arrayMove(ruleset.pieces, from, to) }
}

export const updatePiece = (ruleset: Ruleset, piece: Piece): Ruleset => ({
  ...ruleset,
  pieces: ruleset.pieces.map((current) => (current.id === piece.id ? piece : current)),
})

// Deleting a piece cascades: remove its placements and drop any promotion
// targets that pointed at it, so no rule references a piece that's gone.
export const deletePiece = (ruleset: Ruleset, pieceId: string): Ruleset => ({
  ...ruleset,
  pieces: ruleset.pieces
    .filter((piece) => piece.id !== pieceId)
    .map((piece) =>
      piece.promotion?.becomes === pieceId
        ? { ...piece, promotion: undefined }
        : piece,
    ),
  placement: ruleset.placement.filter((placed) => placed.pieceId !== pieceId),
})
