import { z } from 'zod'

// Current ruleset schema version. Bump when the shape changes and add a
// migration path in decode() so old shared links keep working.
export const RULESET_VERSION = 1

const vectorSchema = z.tuple([z.number().int(), z.number().int()])

const moveRuleSchema = z.object({
  vectors: z.array(vectorSchema).min(1),
  range: z.union([z.number().int().positive(), z.literal('infinite')]),
  hop: z.boolean(),
  action: z.enum(['move', 'capture', 'both']),
  condition: z.literal('firstMove').optional(),
})

const promotionRuleSchema = z.object({
  onFarEdge: z.literal(true),
  becomes: z.string(),
})

const pieceSchema = z.object({
  id: z.string(),
  name: z.string(),
  glyph: z.string(),
  isRoyal: z.boolean(),
  moves: z.array(moveRuleSchema),
  promotion: promotionRuleSchema.optional(),
})

const facingSchema = z.union([
  z.literal(0),
  z.literal(90),
  z.literal(180),
  z.literal(270),
])

const playerSchema = z.object({
  id: z.string(),
  name: z.string(),
  color: z.string(),
  facing: facingSchema,
})

const boardSchema = z.object({
  width: z.number().int().positive(),
  height: z.number().int().positive(),
  voids: z.array(z.number().int().nonnegative()),
})

const placedSchema = z.object({
  square: z.number().int().nonnegative(),
  pieceId: z.string(),
  owner: z.number().int().nonnegative(),
})

export const rulesetSchema = z.object({
  version: z.number().int(),
  board: boardSchema,
  players: z.array(playerSchema).min(2).max(4),
  pieces: z.array(pieceSchema),
  placement: z.array(placedSchema),
})

export type Vector = z.infer<typeof vectorSchema>
export type MoveRule = z.infer<typeof moveRuleSchema>
export type Piece = z.infer<typeof pieceSchema>
export type Facing = z.infer<typeof facingSchema>
export type Player = z.infer<typeof playerSchema>
export type Board = z.infer<typeof boardSchema>
export type Placed = z.infer<typeof placedSchema>
export type Ruleset = z.infer<typeof rulesetSchema>
