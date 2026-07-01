import { useReducer, useRef, type ReactNode } from 'react'
import type { Ruleset } from '~/hash/schema'
import { gameReducer, initHistory } from './gameReducer'
import { GameContext } from './useGame'

type GameProviderProps = {
  ruleset: Ruleset
  children: ReactNode
}

export const GameProvider = ({ ruleset, children }: GameProviderProps) => {
  const [history, dispatch] = useReducer(gameReducer, ruleset, initHistory)

  // Editing the ruleset (or loading a shared link) restarts the game from the
  // new rules. Comparing against the previous render's ruleset and dispatching
  // inline is React's documented way to sync state to a prop change without
  // an extra effect (useReducer's lazy init already seeded the first render).
  const previousRuleset = useRef(ruleset)
  if (previousRuleset.current !== ruleset) {
    previousRuleset.current = ruleset
    dispatch({ type: 'loadRuleset', ruleset })
  }

  return <GameContext value={{ history, dispatch }}>{children}</GameContext>
}
