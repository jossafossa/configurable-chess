import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { GameProvider } from '~/state/GameContext'
import { useGame } from '~/state/useGame'
import { standardChess } from '~/presets/standardChess'
import type { Ruleset } from '~/hash/schema'
import { SidePanel } from './SidePanel'

// A 2-square ruleset where the only legal move is a game-winning capture, so
// a single click can drive SidePanel into its "eliminated"/"wins" states.
const DUEL_RULESET: Ruleset = {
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

const WinningMoveButton = () => {
  const { dispatch } = useGame()
  return (
    <button onClick={() => dispatch({ type: 'move', move: { from: 0, to: 1, kind: 'capture' } })}>
      trigger win
    </button>
  )
}

// jsdom has no Clipboard implementation; baseline a stub every test can rely on.
beforeEach(() => {
  Object.assign(navigator, { clipboard: { writeText: vi.fn().mockResolvedValue(undefined) } })
})

const renderPanel = (ruleset: Ruleset = standardChess) => {
  const onRulesetChange = vi.fn()
  render(
    <GameProvider ruleset={ruleset}>
      <SidePanel ruleset={ruleset} shareUrl="https://example.com/#abc" onRulesetChange={onRulesetChange} />
    </GameProvider>,
  )
  return onRulesetChange
}

describe('SidePanel', () => {
  it('shows the Play tab by default with both players and whose turn it is', () => {
    renderPanel()
    expect(screen.getByText('White')).toBeInTheDocument()
    expect(screen.getByText('Black')).toBeInTheDocument()
    expect(screen.getByText('White to move')).toBeInTheDocument()
  })

  it('shows no eliminated players in a fresh game', () => {
    renderPanel()
    expect(screen.queryByText('— out', { exact: false })).not.toBeInTheDocument()
  })

  it('marks an eliminated player as out and declares the winner once the game ends', () => {
    render(
      <GameProvider ruleset={DUEL_RULESET}>
        <WinningMoveButton />
        <SidePanel ruleset={DUEL_RULESET} shareUrl="https://example.com/#abc" onRulesetChange={vi.fn()} />
      </GameProvider>,
    )

    fireEvent.click(screen.getByText('trigger win'))

    expect(screen.getByText('— out', { exact: false })).toBeInTheDocument()
    expect(screen.getByText('P0 wins')).toBeInTheDocument()
  })

  it('switching tabs renders that editor', () => {
    renderPanel()
    fireEvent.click(screen.getByRole('button', { name: 'Pieces' }))
    expect(screen.getByRole('button', { name: '+ New piece' })).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Board' }))
    expect(screen.getByText('Click a cell to toggle it on/off.')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Players' }))
    expect(screen.getByRole('button', { name: '+ Add player' })).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Start' }))
    expect(screen.getByText(/Pick a piece above/)).toBeInTheDocument()
  })

  it('loading a preset calls onRulesetChange with its ruleset', () => {
    const onRulesetChange = renderPanel()
    fireEvent.change(screen.getByLabelText('Load preset'), { target: { value: 'blackhole' } })

    expect(onRulesetChange).toHaveBeenCalledWith(
      expect.objectContaining({ players: expect.arrayContaining([expect.objectContaining({ name: 'Nova' })]) }),
    )
  })

  it('undo is a no-op with no move history yet', () => {
    renderPanel()
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }))
    expect(screen.getByText('White to move')).toBeInTheDocument()
  })

  it('undo reverts a move, redo reapplies it, and reset restarts the game', () => {
    const MoveButton = () => {
      const { dispatch } = useGame()
      return (
        <button onClick={() => dispatch({ type: 'move', move: { from: 12, to: 28, kind: 'move' } })}>
          e2-e4
        </button>
      )
    }
    render(
      <GameProvider ruleset={standardChess}>
        <MoveButton />
        <SidePanel ruleset={standardChess} shareUrl="https://example.com/#abc" onRulesetChange={vi.fn()} />
      </GameProvider>,
    )

    fireEvent.click(screen.getByText('e2-e4'))
    expect(screen.getByText('Black to move')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Undo' }))
    expect(screen.getByText('White to move')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Redo' }))
    expect(screen.getByText('Black to move')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Reset' }))
    expect(screen.getByText('White to move')).toBeInTheDocument()
  })

  it('copying the share link writes it to the clipboard and shows confirmation', async () => {
    renderPanel()
    fireEvent.click(screen.getByRole('button', { name: 'Copy share link' }))

    expect(navigator.clipboard.writeText).toHaveBeenCalledWith('https://example.com/#abc')
    await waitFor(() => expect(screen.getByText('Link copied')).toBeInTheDocument())
  })
})
