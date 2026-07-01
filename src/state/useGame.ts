import { createContext, useContext } from 'react'
import type { GameAction, GameHistory } from './gameReducer'

export type GameContextValue = {
  history: GameHistory
  dispatch: (action: GameAction) => void
}

export const GameContext = createContext<GameContextValue | undefined>(undefined)

export const useGame = (): GameContextValue => {
  const value = useContext(GameContext)
  if (!value) throw new Error('useGame must be used within a GameProvider')
  return value
}
