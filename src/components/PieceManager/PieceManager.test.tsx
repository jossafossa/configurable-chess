import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import type { Ruleset } from '~/hash/schema'
import { PieceManager } from './PieceManager'

const ROOK = { id: 'rook', name: 'Rook', glyph: '♜', isRoyal: false, moves: [] }
const KING = { id: 'king', name: 'King', glyph: '♚', isRoyal: true, moves: [] }

const RULESET: Ruleset = {
  version: 1,
  board: { width: 3, height: 3, voids: [] },
  players: [{ id: 'white', name: 'White', color: '#fff', facing: 0 }],
  pieces: [ROOK, KING],
  placement: [],
}

// PieceManager derives its detail form from the `ruleset` prop, so patches
// only render back once the parent (here, this harness) applies the onChange
// result — exactly like the real SidePanel would.
const renderControlled = (initialRuleset: Ruleset) => {
  const onChange = vi.fn()
  const Harness = () => {
    const [ruleset, setRuleset] = useState(initialRuleset)
    return (
      <PieceManager
        ruleset={ruleset}
        onChange={(next) => {
          onChange(next)
          setRuleset(next)
        }}
      />
    )
  }
  render(<Harness />)
  return onChange
}

describe('PieceManager', () => {
  it('lists every piece and selects the first one by default', () => {
    render(<PieceManager ruleset={RULESET} onChange={vi.fn()} />)
    expect(screen.getByText('Rook')).toBeInTheDocument()
    expect(screen.getByText('King')).toBeInTheDocument()
    expect(screen.getByDisplayValue('Rook')).toBeInTheDocument() // form pre-filled
  })

  it('flags a royal piece in its list entry', () => {
    render(<PieceManager ruleset={RULESET} onChange={vi.fn()} />)
    expect(screen.getByText('royal')).toBeInTheDocument()
  })

  it('selecting another piece swaps the detail form', () => {
    render(<PieceManager ruleset={RULESET} onChange={vi.fn()} />)
    fireEvent.click(screen.getByText('King'))
    expect(screen.getByDisplayValue('King')).toBeInTheDocument()
  })

  it('renaming the selected piece patches only it', () => {
    const onChange = renderControlled(RULESET)
    fireEvent.change(screen.getByDisplayValue('Rook'), { target: { value: 'Castle' } })

    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({ pieces: [expect.objectContaining({ id: 'rook', name: 'Castle' }), KING] }),
    )
  })

  it('toggling royal patches the selected piece', () => {
    const onChange = renderControlled(RULESET)
    fireEvent.click(screen.getByLabelText(/Royal/))

    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({ pieces: [expect.objectContaining({ id: 'rook', isRoyal: true }), KING] }),
    )
  })

  it('enabling promotion defaults its target to the first piece', () => {
    const onChange = renderControlled(RULESET)
    fireEvent.click(screen.getByLabelText(/Promotes on reaching/))

    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({
        pieces: [
          expect.objectContaining({ promotion: { onFarEdge: true, becomes: 'rook' } }),
          KING,
        ],
      }),
    )
  })

  it('changing the promotion target patches it', () => {
    const withPromotion: Ruleset = {
      ...RULESET,
      pieces: [{ ...ROOK, promotion: { onFarEdge: true, becomes: 'rook' } }, KING],
    }
    const onChange = renderControlled(withPromotion)

    fireEvent.change(screen.getByLabelText('Promotes to'), { target: { value: 'king' } })

    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({
        pieces: [
          expect.objectContaining({ promotion: { onFarEdge: true, becomes: 'king' } }),
          KING,
        ],
      }),
    )
  })

  it('adding a piece appends and selects a new default piece', () => {
    const onChange = renderControlled(RULESET)
    fireEvent.click(screen.getByRole('button', { name: '+ New piece' }))

    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({
        pieces: expect.arrayContaining([expect.objectContaining({ name: 'New Piece' })]),
      }),
    )
    expect(screen.getByDisplayValue('New Piece')).toBeInTheDocument()
  })

  it('deleting the selected piece falls back to selecting another one', () => {
    const onChange = renderControlled(RULESET)
    fireEvent.click(screen.getByLabelText('Delete Rook'))

    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ pieces: [KING] }))
    expect(screen.getByDisplayValue('King')).toBeInTheDocument()
  })

  it('shows no detail form when there are no pieces', () => {
    render(<PieceManager ruleset={{ ...RULESET, pieces: [] }} onChange={vi.fn()} />)
    expect(screen.queryByText('Name')).not.toBeInTheDocument()
  })
})
