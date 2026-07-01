import type { GameState, Move } from './types'
import type { MoveRule } from '~/hash/schema'
import { isInBounds, isVoid, toCoords, toIndex } from './board'
import { getPieceById } from './pieces'
import { rotateVector } from './rotate'

const isRuleActive = (rule: MoveRule, hasMoved: boolean): boolean => {
  if (rule.condition === 'firstMove') return !hasMoved
  return true
}

// Generate every geometrically legal move for the piece on `from`, for the
// player whose turn it is. No check/self-check filtering — win is by royal
// capture (see DESIGN §1.3), so any reachable square is legal.
export const generateMoves = (state: GameState, from: number): Move[] => {
  const { board: ruleBoard, players, pieces } = state.ruleset
  const cell = state.board[from]
  if (!cell || cell.owner !== state.turn) return []

  const piece = getPieceById(pieces, cell.pieceId)
  if (!piece) return []

  const facing = players[cell.owner].facing
  const [ox, oy] = toCoords(from, ruleBoard.width)
  const moves: Move[] = []

  for (const rule of piece.moves) {
    if (!isRuleActive(rule, cell.hasMoved)) continue

    const canMove = rule.action === 'move' || rule.action === 'both'
    const canCapture = rule.action === 'capture' || rule.action === 'both'
    const limit = rule.range === 'infinite' ? Infinity : rule.range

    for (const vector of rule.vectors) {
      const [dx, dy] = rotateVector(vector, facing)
      let x = ox
      let y = oy

      for (let step = 0; step < limit; step++) {
        x += dx
        y += dy
        if (!isInBounds(x, y, ruleBoard)) break

        const to = toIndex(x, y, ruleBoard.width)

        // Voids are off-board: sliders stop, hoppers jump over, never land.
        if (isVoid(to, ruleBoard)) {
          if (rule.hop) continue
          break
        }

        const target = state.board[to]
        if (!target) {
          if (canMove) moves.push({ from, to, kind: 'move' })
          continue // empty squares never block
        }

        if (target.owner !== state.turn && canCapture) {
          moves.push({ from, to, kind: 'capture' })
        }
        // An occupied square ends a non-hopping ray regardless of capture.
        if (!rule.hop) break
      }
    }
  }

  return moves
}
