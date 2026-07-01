import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import type { Ruleset } from '~/hash/schema'
import { PlacementEditor } from './PlacementEditor'

const ROOK = { id: 'rook', name: 'Rook', glyph: '♜', isRoyal: false, moves: [] }
const KING = { id: 'king', name: 'King', glyph: '♚', isRoyal: true, moves: [] }

const RULESET: Ruleset = {
  version: 1,
  board: { width: 3, height: 3, voids: [4] },
  players: [
    { id: 'white', name: 'White', color: '#fff', facing: 0 },
    { id: 'black', name: 'Black', color: '#000', facing: 180 },
  ],
  pieces: [ROOK, KING],
  placement: [{ square: 0, pieceId: 'rook', owner: 0 }],
}

// Palette renders 2 players x 2 pieces = 4 chips, then 1 eraser, then the
// 9 board-square buttons — so board square N is button[BOARD_START + N].
const BOARD_START = RULESET.players.length * RULESET.pieces.length + 1

describe('PlacementEditor', () => {
  it('shows a palette chip per player-piece pair and highlights the placed piece', () => {
    render(<PlacementEditor ruleset={RULESET} onChange={vi.fn()} />)
    expect(screen.getAllByTitle(/Rook|King/)).toHaveLength(4)
    expect(screen.getAllByRole('button')[BOARD_START]).toHaveTextContent('♜')
  })

  it('does nothing on a board click before a brush is picked', () => {
    const onChange = vi.fn()
    render(<PlacementEditor ruleset={RULESET} onChange={onChange} />)
    fireEvent.pointerDown(screen.getAllByRole('button')[BOARD_START + 3])
    expect(onChange).not.toHaveBeenCalled()
  })

  it('painting with a picked piece stamps it on the clicked square', () => {
    const onChange = vi.fn()
    render(<PlacementEditor ruleset={RULESET} onChange={onChange} />)

    fireEvent.click(screen.getByTitle('White Rook'))
    fireEvent.pointerDown(screen.getAllByRole('button')[BOARD_START + 1])

    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({
        placement: expect.arrayContaining([{ square: 1, pieceId: 'rook', owner: 0 }]),
      }),
    )
  })

  it('the eraser brush clears whatever is on the clicked square', () => {
    const onChange = vi.fn()
    render(<PlacementEditor ruleset={RULESET} onChange={onChange} />)

    fireEvent.click(screen.getByRole('button', { name: 'Eraser' }))
    fireEvent.pointerDown(screen.getAllByRole('button')[BOARD_START]) // square 0, holds the rook

    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ placement: [] }))
  })

  it('refuses to stamp a piece onto a void square', () => {
    const onChange = vi.fn()
    render(<PlacementEditor ruleset={RULESET} onChange={onChange} />)

    fireEvent.click(screen.getByTitle('White Rook'))
    fireEvent.pointerDown(screen.getAllByRole('button')[BOARD_START + 4]) // square 4 is voided

    expect(onChange).not.toHaveBeenCalled()
  })

  it('drag-paints while the pointer stays down across cells', () => {
    const onChange = vi.fn()
    render(<PlacementEditor ruleset={RULESET} onChange={onChange} />)

    fireEvent.click(screen.getByTitle('Black King'))
    const cells = screen.getAllByRole('button')
    fireEvent.pointerDown(cells[BOARD_START]) // square 0
    fireEvent.pointerEnter(cells[BOARD_START + 1]) // square 1, dragged over while painting

    expect(onChange).toHaveBeenCalledTimes(2)
    expect(onChange).toHaveBeenLastCalledWith(
      expect.objectContaining({
        placement: expect.arrayContaining([{ square: 1, pieceId: 'king', owner: 1 }]),
      }),
    )
  })

  it('stops drag-painting once the pointer is released', () => {
    const onChange = vi.fn()
    render(<PlacementEditor ruleset={RULESET} onChange={onChange} />)

    fireEvent.click(screen.getByTitle('Black King'))
    const cells = screen.getAllByRole('button')
    fireEvent.pointerDown(cells[BOARD_START])
    fireEvent.pointerUp(cells[BOARD_START])
    onChange.mockClear()
    fireEvent.pointerEnter(cells[BOARD_START + 1])

    expect(onChange).not.toHaveBeenCalled()
  })
})
