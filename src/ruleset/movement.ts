import type { MoveRule, Vector } from '~/hash/schema'

// The movement grid is a (2R+1)×(2R+1) square centered on the piece.
export const MOVE_RADIUS = 3

export type CellAction = 'move' | 'capture' | 'both'

export type EditorCell = {
  action: CellAction
  hop: boolean
  extend: boolean // slide to the board edge along this cell's direction
  firstMove: boolean // only available on the piece's first move
}

// Keyed by "dx,dy" offset from the piece (center excluded).
export type EditorGrid = Map<string, EditorCell>

export const cellKey = (dx: number, dy: number): string => `${dx},${dy}`

export const parseKey = (key: string): Vector => {
  const [dx, dy] = key.split(',').map(Number)
  return [dx, dy]
}

// A cell lies on a straight ray through the center — the only cells that can
// be extended to an infinite slide.
export const isOnRay = (dx: number, dy: number): boolean =>
  dx === 0 || dy === 0 || Math.abs(dx) === Math.abs(dy)

const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b))

const reduce = ([dx, dy]: Vector): Vector => {
  const divisor = gcd(Math.abs(dx), Math.abs(dy)) || 1
  return [dx / divisor, dy / divisor]
}

// Compile the painted grid into MoveRule[], grouping cells that share
// (range, hop, action) into a single rule with multiple vectors.
export const compileGrid = (grid: EditorGrid): MoveRule[] => {
  const groups = new Map<string, MoveRule>()

  for (const [key, cell] of grid) {
    const offset = parseKey(key)
    const vector = cell.extend ? reduce(offset) : offset
    const range = cell.extend ? 'infinite' : 1
    const condition = cell.firstMove ? 'firstMove' : undefined
    const groupKey = `${range}|${cell.hop}|${cell.action}|${condition ?? ''}`

    const existing = groups.get(groupKey)
    if (existing) {
      const seen = existing.vectors.some((v) => v[0] === vector[0] && v[1] === vector[1])
      if (!seen) existing.vectors.push(vector)
    } else {
      groups.set(groupKey, {
        vectors: [vector],
        range,
        hop: cell.hop,
        action: cell.action,
        ...(condition ? { condition } : {}),
      })
    }
  }

  return [...groups.values()]
}

const withinRadius = (dx: number, dy: number): boolean =>
  Math.abs(dx) <= MOVE_RADIUS && Math.abs(dy) <= MOVE_RADIUS

const mergeAction = (a: CellAction, b: CellAction): CellAction =>
  a === b ? a : 'both'

const paint = (grid: EditorGrid, dx: number, dy: number, cell: EditorCell) => {
  const key = cellKey(dx, dy)
  const existing = grid.get(key)
  if (!existing) {
    grid.set(key, cell)
    return
  }
  grid.set(key, {
    action: mergeAction(existing.action, cell.action),
    hop: existing.hop || cell.hop,
    extend: existing.extend || cell.extend,
    // A square is first-move-only only if EVERY rule reaching it is conditional;
    // if any unconditional rule also reaches it, it stays always-available.
    firstMove: existing.firstMove && cell.firstMove,
  })
}

// Best-effort inverse of compileGrid. `hasAdvanced` flags rules the grid can't
// represent faithfully (finite range > 1, or a firstMove condition), so the UI
// can warn that grid edits will normalize them.
export const decompileMoves = (
  moves: MoveRule[],
): { grid: EditorGrid; hasAdvanced: boolean } => {
  const grid: EditorGrid = new Map()
  let hasAdvanced = false

  for (const rule of moves) {
    const firstMove = rule.condition === 'firstMove'

    for (const vector of rule.vectors) {
      const [dx, dy] = vector

      if (rule.range === 'infinite') {
        if (withinRadius(dx, dy)) {
          paint(grid, dx, dy, { action: rule.action, hop: rule.hop, extend: true, firstMove })
        } else {
          hasAdvanced = true
        }
        continue
      }

      if (rule.range > 1) hasAdvanced = true
      for (let step = 1; step <= rule.range; step++) {
        const px = dx * step
        const py = dy * step
        if (withinRadius(px, py)) {
          paint(grid, px, py, { action: rule.action, hop: rule.hop, extend: false, firstMove })
        }
      }
    }
  }

  return { grid, hasAdvanced }
}
