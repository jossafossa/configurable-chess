import { describe, expect, it } from 'vitest'
import { cellKey, compileGrid, decompileMoves, isOnRay, parseKey } from './movement'
import type { EditorGrid } from './movement'
import { standardChess } from '~/presets/standardChess'

const pieceMoves = (id: string) =>
  standardChess.pieces.find((piece) => piece.id === id)!.moves

describe('movement compile/decompile', () => {
  it('round-trips a rook (infinite orthogonal slide)', () => {
    const { grid, hasAdvanced } = decompileMoves(pieceMoves('rook'))
    expect(hasAdvanced).toBe(false)
    expect(grid.size).toBe(4) // one on-ray cell per orthogonal direction

    const compiled = compileGrid(grid)
    expect(compiled).toHaveLength(1)
    expect(compiled[0].range).toBe('infinite')
    expect(compiled[0].vectors).toHaveLength(4)
  })

  it('round-trips a knight (eight hopping leaps)', () => {
    const { grid, hasAdvanced } = decompileMoves(pieceMoves('knight'))
    expect(hasAdvanced).toBe(false)
    expect(grid.size).toBe(8)

    const compiled = compileGrid(grid)
    expect(compiled).toHaveLength(1)
    expect(compiled[0].range).toBe(1)
    expect(compiled[0].hop).toBe(true)
    expect(compiled[0].vectors).toHaveLength(8)
  })

  it('flags the pawn as advanced (firstMove condition, range-2 slide)', () => {
    const { hasAdvanced } = decompileMoves(pieceMoves('pawn'))
    expect(hasAdvanced).toBe(true)
  })

  it('keeps the pawn forward step unconditional after a round-trip', () => {
    // The forward square is reachable by an unconditional move AND the
    // first-move double-step; normalizing must not make it first-move-only.
    const { grid } = decompileMoves(pieceMoves('pawn'))
    expect(grid.get('0,1')?.firstMove).toBe(false)

    const compiled = compileGrid(grid)
    const forwardStep = compiled.find(
      (rule) => rule.range === 1 && rule.action === 'move' && !rule.condition,
    )
    expect(forwardStep?.vectors).toContainEqual([0, 1])
  })
})

describe('cellKey / parseKey', () => {
  it('round-trips an offset through its string key', () => {
    expect(parseKey(cellKey(-2, 3))).toEqual([-2, 3])
  })
})

describe('isOnRay', () => {
  it('is true along orthogonal and diagonal directions', () => {
    expect(isOnRay(0, 3)).toBe(true)
    expect(isOnRay(-3, 0)).toBe(true)
    expect(isOnRay(2, 2)).toBe(true)
    expect(isOnRay(-2, -2)).toBe(true)
  })

  it('is false for a knight-shaped offset', () => {
    expect(isOnRay(1, 2)).toBe(false)
  })
})

describe('compileGrid — extend reduces to a unit direction', () => {
  it('reduces an extended offset to its lowest-terms vector', () => {
    const grid: EditorGrid = new Map([
      [cellKey(2, 2), { action: 'both', hop: false, extend: true, firstMove: false }],
    ])
    const [rule] = compileGrid(grid)
    expect(rule.vectors).toEqual([[1, 1]])
    expect(rule.range).toBe('infinite')
  })
})
