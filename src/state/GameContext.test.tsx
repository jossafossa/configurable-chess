import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { GameProvider } from './GameContext'
import { useGame } from './useGame'
import { standardChess } from '~/presets/standardChess'
import { toIndex } from '~/engine/board'
import type { Ruleset } from '~/hash/schema'

const SMALL_RULESET: Ruleset = { ...standardChess, board: { width: 4, height: 4, voids: [] }, placement: [] }
const E2_E4 = { from: toIndex(4, 1, 8), to: toIndex(4, 3, 8), kind: 'move' as const }

const Consumer = () => {
  const { history, dispatch } = useGame()
  return (
    <>
      <div data-testid="state">{`turn:${history.present.turn} cells:${history.present.board.length}`}</div>
      <button onClick={() => dispatch({ type: 'move', move: E2_E4 })}>move</button>
    </>
  )
}

describe('GameProvider', () => {
  it('seeds the game from the initial ruleset on mount', () => {
    render(
      <GameProvider ruleset={standardChess}>
        <Consumer />
      </GameProvider>,
    )
    expect(screen.getByTestId('state')).toHaveTextContent('turn:0 cells:64')
  })

  it('restarts the game when the ruleset prop changes', () => {
    const { rerender } = render(
      <GameProvider ruleset={standardChess}>
        <Consumer />
      </GameProvider>,
    )
    expect(screen.getByTestId('state')).toHaveTextContent('cells:64')

    rerender(
      <GameProvider ruleset={SMALL_RULESET}>
        <Consumer />
      </GameProvider>,
    )
    expect(screen.getByTestId('state')).toHaveTextContent('turn:0 cells:16')
  })

  it('does not restart on a re-render with the same ruleset reference', async () => {
    const user = userEvent.setup()
    const { rerender } = render(
      <GameProvider ruleset={standardChess}>
        <Consumer />
      </GameProvider>,
    )
    await user.click(screen.getByRole('button', { name: 'move' }))
    expect(screen.getByTestId('state')).toHaveTextContent('turn:1')

    rerender(
      <GameProvider ruleset={standardChess}>
        <Consumer />
      </GameProvider>,
    )
    expect(screen.getByTestId('state')).toHaveTextContent('turn:1')
  })
})
