import { z } from 'zod'
import type { MoveRule, Piece, Ruleset } from './schema'
import { RULESET_VERSION } from './schema'

// Compact wire format for the URL hash. Design goals:
// - Small: short keys, ids stripped (regenerated on decode), pieces/players
//   referenced by index, enums numeric.
// - Forward-compatible: every field is optional on decode with a sensible
//   default, so adding a new field later never breaks existing links. Only
//   change `version` for a genuinely incompatible reshuffle.

const ACTIONS = ['move', 'capture', 'both'] as const

const vector = z.tuple([z.number().int(), z.number().int()])

const compactMove = z.object({
  d: z.array(vector).min(1), // vectors
  r: z.number().int().min(0).default(1), // range; 0 = infinite
  h: z.literal(1).optional(), // hop
  a: z.number().int().min(0).max(2).default(0), // action index
  c: z.literal(1).optional(), // firstMove condition
})

const compactPiece = z.object({
  n: z.string().default('Piece'), // name
  g: z.string().default('?'), // glyph
  r: z.literal(1).optional(), // royal
  m: z.array(compactMove).default([]), // moves
  o: z.number().int().nonnegative().optional(), // promotion target index
})

const compactPlayer = z.object({
  n: z.string().default('Player'), // name
  k: z.string().default('#888888'), // colour
  f: z.union([z.literal(0), z.literal(90), z.literal(180), z.literal(270)]).default(0),
})

const compactPlacement = z.tuple([
  z.number().int().nonnegative(), // square
  z.number().int().nonnegative(), // piece index
  z.number().int().nonnegative(), // owner index
])

export const compactSchema = z.object({
  v: z.number().int(),
  b: z.tuple([z.number().int().positive(), z.number().int().positive()]),
  z: z.array(z.number().int().nonnegative()).default([]), // voids
  p: z.array(compactPlayer).min(2).max(4),
  c: z.array(compactPiece).default([]),
  l: z.array(compactPlacement).default([]), // placement
})

type Compact = z.infer<typeof compactSchema>
type CompactInput = z.input<typeof compactSchema>

const packMove = (rule: MoveRule): z.input<typeof compactMove> => ({
  d: rule.vectors,
  r: rule.range === 'infinite' ? 0 : rule.range,
  ...(rule.hop ? { h: 1 as const } : {}),
  a: ACTIONS.indexOf(rule.action),
  ...(rule.condition === 'firstMove' ? { c: 1 as const } : {}),
})

export const pack = (ruleset: Ruleset): CompactInput => {
  const pieceIndex = new Map(ruleset.pieces.map((piece, index) => [piece.id, index]))

  return {
    v: RULESET_VERSION,
    b: [ruleset.board.width, ruleset.board.height],
    z: ruleset.board.voids,
    p: ruleset.players.map((player) => ({
      n: player.name,
      k: player.color,
      f: player.facing,
    })),
    c: ruleset.pieces.map((piece) => {
      const promotionIndex = piece.promotion
        ? pieceIndex.get(piece.promotion.becomes)
        : undefined
      return {
        n: piece.name,
        g: piece.glyph,
        ...(piece.isRoyal ? { r: 1 as const } : {}),
        m: piece.moves.map(packMove),
        ...(promotionIndex === undefined ? {} : { o: promotionIndex }),
      }
    }),
    l: ruleset.placement.map((placed) => [
      placed.square,
      pieceIndex.get(placed.pieceId) ?? 0,
      placed.owner,
    ]),
  }
}

const unpackMove = (move: Compact['c'][number]['m'][number]): MoveRule => ({
  vectors: move.d,
  range: move.r === 0 ? 'infinite' : move.r,
  hop: move.h === 1,
  action: ACTIONS[move.a],
  ...(move.c === 1 ? { condition: 'firstMove' as const } : {}),
})

export const unpack = (compact: Compact): Ruleset => {
  const pieces: Piece[] = compact.c.map((piece, index) => ({
    id: `piece-${index}`,
    name: piece.n,
    glyph: piece.g,
    isRoyal: piece.r === 1,
    moves: piece.m.map(unpackMove),
    ...(piece.o !== undefined && piece.o < compact.c.length
      ? { promotion: { onFarEdge: true as const, becomes: `piece-${piece.o}` } }
      : {}),
  }))

  const players = compact.p.map((player, index) => ({
    id: `player-${index}`,
    name: player.n,
    color: player.k,
    facing: player.f,
  }))

  // Drop placements that reference a piece or player that isn't there.
  const placement = compact.l
    .filter(([, pieceIdx, owner]) => pieceIdx < pieces.length && owner < players.length)
    .map(([square, pieceIdx, owner]) => ({
      square,
      pieceId: `piece-${pieceIdx}`,
      owner,
    }))

  return {
    version: RULESET_VERSION,
    board: { width: compact.b[0], height: compact.b[1], voids: compact.z },
    players,
    pieces,
    placement,
  }
}
