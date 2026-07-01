import type { GameState, Move } from '~/engine/types'
import type { Ruleset } from '~/hash/schema'
import { applyMove, createGame } from '~/engine/game'

export type GameHistory = {
  past: GameState[]
  present: GameState
  future: GameState[]
}

export type GameAction =
  | { type: 'move'; move: Move }
  | { type: 'undo' }
  | { type: 'redo' }
  | { type: 'reset' }
  | { type: 'loadRuleset'; ruleset: Ruleset }

export const initHistory = (ruleset: Ruleset): GameHistory => ({
  past: [],
  present: createGame(ruleset),
  future: [],
})

export const gameReducer = (state: GameHistory, action: GameAction): GameHistory => {
  switch (action.type) {
    case 'move': {
      const next = applyMove(state.present, action.move)
      if (next === state.present) return state
      return { past: [...state.past, state.present], present: next, future: [] }
    }
    case 'undo': {
      if (state.past.length === 0) return state
      const previous = state.past[state.past.length - 1]
      return {
        past: state.past.slice(0, -1),
        present: previous,
        future: [state.present, ...state.future],
      }
    }
    case 'redo': {
      if (state.future.length === 0) return state
      const [next, ...rest] = state.future
      return { past: [...state.past, state.present], present: next, future: rest }
    }
    case 'reset':
      return initHistory(state.present.ruleset)
    case 'loadRuleset':
      return initHistory(action.ruleset)
  }
}
