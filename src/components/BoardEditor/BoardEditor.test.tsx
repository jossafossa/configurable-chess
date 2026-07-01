import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import type { Ruleset } from '~/hash/schema'
import { BoardEditor } from './BoardEditor'

const ROOK = { id: 'rook', name: 'Rook', glyph: '♜', isRoyal: false, moves: [] }

const RULESET: Ruleset = {
  version: 1,
  board: { width: 3, height: 3, voids: [] },
  players: [
    { id: 'white', name: 'White', color: '#fff', facing: 0 },
    { id: 'black', name: 'Black', color: '#000', facing: 180 },
  ],
  pieces: [ROOK],
  placement: [{ square: 0, pieceId: 'rook', owner: 0 }],
}

describe('BoardEditor', () => {
  it('renders one cell per board square and shows a placed piece glyph', () => {
    render(<BoardEditor ruleset={RULESET} onChange={vi.fn()} />)
    const cells = screen.getAllByRole('button')
    expect(cells).toHaveLength(9)
    expect(cells[0]).toHaveTextContent('♜')
  })

  it('clicking a cell toggles it void', () => {
    const onChange = vi.fn()
    render(<BoardEditor ruleset={RULESET} onChange={onChange} />)
    screen.getAllByRole('button')[4].click()

    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({ board: expect.objectContaining({ voids: [4] }) }),
    )
  })

  it('changing the width input resizes the board', () => {
    const onChange = vi.fn()
    render(<BoardEditor ruleset={RULESET} onChange={onChange} />)

    fireEvent.change(screen.getByLabelText('Width'), { target: { value: '5' } })

    expect(onChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ board: expect.objectContaining({ width: 5, height: 3 }) }),
    )
  })

  it('clamps a width entry above the maximum', () => {
    const onChange = vi.fn()
    render(<BoardEditor ruleset={RULESET} onChange={onChange} />)

    fireEvent.change(screen.getByLabelText('Width'), { target: { value: '99' } })

    expect(onChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ board: expect.objectContaining({ width: 16 }) }),
    )
  })

  it('ignores a non-numeric width entry', () => {
    const onChange = vi.fn()
    render(<BoardEditor ruleset={RULESET} onChange={onChange} />)

    fireEvent.change(screen.getByLabelText('Width'), { target: { value: '' } })

    expect(onChange).not.toHaveBeenCalled()
  })
})
