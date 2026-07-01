import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { GameProvider } from '~/state/GameContext'
import { toIndex } from '~/engine/board'
import { standardChess } from '~/presets/standardChess'
import type { Ruleset } from '~/hash/schema'
import { Board } from './Board'

const squares = () => screen.getAllByRole('button')

describe('Board', () => {
  it('renders one square per board cell, showing each piece glyph', () => {
    render(
      <GameProvider ruleset={standardChess}>
        <Board />
      </GameProvider>,
    )
    expect(squares()).toHaveLength(64)
    expect(squares()[toIndex(4, 0, 8)]).toHaveTextContent('♚')
  })

  it('selecting a piece highlights its legal move targets', async () => {
    const user = userEvent.setup()
    render(
      <GameProvider ruleset={standardChess}>
        <Board />
      </GameProvider>,
    )
    await user.click(squares()[toIndex(4, 1, 8)]) // e2 pawn

    expect(squares()[toIndex(4, 2, 8)].className).toMatch(/moveTarget/)
    expect(squares()[toIndex(4, 3, 8)].className).toMatch(/moveTarget/)
  })

  it('clicking a highlighted target moves the piece and clears the selection', async () => {
    const user = userEvent.setup()
    render(
      <GameProvider ruleset={standardChess}>
        <Board />
      </GameProvider>,
    )
    await user.click(squares()[toIndex(4, 1, 8)])
    await user.click(squares()[toIndex(4, 3, 8)])

    expect(squares()[toIndex(4, 1, 8)]).toHaveTextContent('')
    expect(squares()[toIndex(4, 3, 8)]).toHaveTextContent('♟')
    expect(squares()[toIndex(4, 3, 8)].className).not.toMatch(/moveTarget/)
  })

  it('clicking an opponent piece does not select it (not your turn)', async () => {
    const user = userEvent.setup()
    render(
      <GameProvider ruleset={standardChess}>
        <Board />
      </GameProvider>,
    )
    await user.click(squares()[toIndex(4, 6, 8)]) // black pawn, white's turn
    expect(squares()[toIndex(4, 6, 8)].className).not.toMatch(/selected/)
  })

  it('disables void squares so they cannot be clicked', () => {
    const voided: Ruleset = { ...standardChess, board: { ...standardChess.board, voids: [0] } }
    render(
      <GameProvider ruleset={voided}>
        <Board />
      </GameProvider>,
    )
    expect(squares()[0]).toBeDisabled()
  })

  it('stops accepting clicks once a winner is declared', async () => {
    // A tiny ruleset where the very first move is a capture that wins the game.
    const ruleset: Ruleset = {
      version: 1,
      board: { width: 2, height: 1, voids: [] },
      players: [
        { id: 'p0', name: 'P0', color: '#fff', facing: 0 },
        { id: 'p1', name: 'P1', color: '#000', facing: 180 },
      ],
      pieces: [
        {
          id: 'royal',
          name: 'Royal',
          glyph: 'R',
          isRoyal: true,
          moves: [{ vectors: [[1, 0]], range: 1, hop: false, action: 'capture' }],
        },
      ],
      placement: [
        { square: 0, pieceId: 'royal', owner: 0 },
        { square: 1, pieceId: 'royal', owner: 1 },
      ],
    }
    const user = userEvent.setup()
    render(
      <GameProvider ruleset={ruleset}>
        <Board />
      </GameProvider>,
    )
    await user.click(squares()[0])
    await user.click(squares()[1])
    expect(squares()[1]).toHaveTextContent('R')

    // Winner declared — clicking around should not change anything further.
    await user.click(squares()[1])
    expect(squares()[1].className).not.toMatch(/selected/)
  })
})
