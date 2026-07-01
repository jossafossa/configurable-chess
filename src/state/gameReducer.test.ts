import { describe, expect, it } from 'vitest'
import { gameReducer, initHistory } from './gameReducer'
import { standardChess } from '~/presets/standardChess'
import { toIndex } from '~/engine/board'

const E2_E4 = { from: toIndex(4, 1, 8), to: toIndex(4, 3, 8), kind: 'move' as const }

describe('initHistory', () => {
  it('starts with empty past/future and the fresh game as present', () => {
    const history = initHistory(standardChess)
    expect(history.past).toEqual([])
    expect(history.future).toEqual([])
    expect(history.present.turn).toBe(0)
  })
})

describe('gameReducer', () => {
  it('move: applies the move and pushes the prior state onto past, clearing future', () => {
    const history = initHistory(standardChess)
    const next = gameReducer(history, { type: 'move', move: E2_E4 })

    expect(next.past).toEqual([history.present])
    expect(next.present.board[E2_E4.to]).toBeDefined()
    expect(next.future).toEqual([])
  })

  it('move: a rejected move (applyMove returns the same state) does not touch history', () => {
    const history = initHistory(standardChess)
    const illegal = { from: toIndex(0, 4, 8), to: toIndex(0, 5, 8), kind: 'move' as const }
    const next = gameReducer(history, { type: 'move', move: illegal })
    expect(next).toBe(history)
  })

  it('undo: restores the previous present and queues it onto future', () => {
    const afterMove = gameReducer(initHistory(standardChess), { type: 'move', move: E2_E4 })
    const undone = gameReducer(afterMove, { type: 'undo' })

    expect(undone.past).toEqual([])
    expect(undone.present.turn).toBe(0)
    expect(undone.future).toHaveLength(1)
  })

  it('undo: is a no-op with empty past', () => {
    const history = initHistory(standardChess)
    expect(gameReducer(history, { type: 'undo' })).toBe(history)
  })

  it('redo: reapplies a move that was just undone', () => {
    const afterMove = gameReducer(initHistory(standardChess), { type: 'move', move: E2_E4 })
    const undone = gameReducer(afterMove, { type: 'undo' })
    const redone = gameReducer(undone, { type: 'redo' })

    expect(redone).toEqual(afterMove)
  })

  it('redo: is a no-op with empty future', () => {
    const history = initHistory(standardChess)
    expect(gameReducer(history, { type: 'redo' })).toBe(history)
  })

  it('reset: restarts the current ruleset from scratch', () => {
    const afterMove = gameReducer(initHistory(standardChess), { type: 'move', move: E2_E4 })
    const reset = gameReducer(afterMove, { type: 'reset' })

    expect(reset.past).toEqual([])
    expect(reset.future).toEqual([])
    expect(reset.present.turn).toBe(0)
    expect(reset.present.board[E2_E4.from]).toBeDefined()
  })

  it('loadRuleset: starts a fresh game from the given ruleset', () => {
    const history = initHistory(standardChess)
    const custom = { ...standardChess, board: { width: 4, height: 4, voids: [] }, placement: [] }
    const loaded = gameReducer(history, { type: 'loadRuleset', ruleset: custom })

    expect(loaded.present.board).toHaveLength(16)
    expect(loaded.past).toEqual([])
  })
})
