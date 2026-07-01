import { describe, expect, it } from 'vitest'
import { renderHook } from '@testing-library/react'
import { GameContext } from './useGame'
import { useGame } from './useGame'
import { initHistory } from './gameReducer'
import { standardChess } from '~/presets/standardChess'

describe('useGame', () => {
  it('throws when used outside a GameProvider', () => {
    expect(() => renderHook(() => useGame())).toThrow(
      'useGame must be used within a GameProvider',
    )
  })

  it('returns the provided context value inside a provider', () => {
    const history = initHistory(standardChess)
    const dispatch = () => {}
    const { result } = renderHook(() => useGame(), {
      wrapper: ({ children }) => <GameContext value={{ history, dispatch }}>{children}</GameContext>,
    })

    expect(result.current.history).toBe(history)
    expect(result.current.dispatch).toBe(dispatch)
  })
})
