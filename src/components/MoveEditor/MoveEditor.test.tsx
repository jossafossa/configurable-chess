import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import type { MoveRule } from '~/hash/schema'
import { MOVE_RADIUS } from '~/ruleset/movement'
import { MoveEditor } from './MoveEditor'

// Mirrors MoveEditor's own row/column construction so tests can address a
// specific (dx, dy) offset without hardcoding brittle flat indices.
const OFFSETS = Array.from({ length: 2 * MOVE_RADIUS + 1 }, (_, i) => i - MOVE_RADIUS)
const ROWS = [...OFFSETS].reverse()
const cellAt = (dx: number, dy: number) =>
  screen.getAllByRole('button')[ROWS.indexOf(dy) * OFFSETS.length + OFFSETS.indexOf(dx)]

// MoveEditor is controlled: selecting a square only shows the detail panel
// once `moves` (the prop) reflects that square. This harness plays the part
// of the real parent (PieceManager), feeding each onChange back in as the
// new prop, while still recording every call for assertions.
const renderControlled = (initialMoves: MoveRule[], glyph = '♜') => {
  const onChange = vi.fn()
  const Harness = () => {
    const [moves, setMoves] = useState(initialMoves)
    return (
      <MoveEditor
        glyph={glyph}
        moves={moves}
        onChange={(next) => {
          onChange(next)
          setMoves(next)
        }}
      />
    )
  }
  render(<Harness />)
  return onChange
}

describe('MoveEditor', () => {
  it('renders a 7x7 grid with the piece glyph on the disabled center cell', () => {
    render(<MoveEditor glyph="♜" moves={[]} onChange={vi.fn()} />)
    expect(screen.getAllByRole('button')).toHaveLength(49)
    expect(cellAt(0, 0)).toBeDisabled()
    expect(cellAt(0, 0)).toHaveTextContent('♜')
  })

  it('shows "no square selected" until a square is picked', () => {
    render(<MoveEditor glyph="♜" moves={[]} onChange={vi.fn()} />)
    expect(screen.getByText('No square selected.')).toBeInTheDocument()
  })

  it('clicking an empty square adds a default move rule there and selects it', () => {
    const onChange = renderControlled([])
    fireEvent.click(cellAt(0, 1))

    expect(onChange).toHaveBeenCalledWith([
      { vectors: [[0, 1]], range: 1, hop: false, action: 'move' },
    ])
    expect(screen.getByText('Selected square')).toBeInTheDocument()
  })

  it('clicking an already-painted square only selects it, without re-adding it', () => {
    const moves: MoveRule[] = [{ vectors: [[0, 1]], range: 1, hop: false, action: 'move' }]
    const onChange = renderControlled(moves)

    fireEvent.click(cellAt(0, 1))

    expect(onChange).not.toHaveBeenCalled()
    expect(screen.getByText('Selected square')).toBeInTheDocument()
  })

  it('switching a selected square to "capture" patches its action', () => {
    const moves: MoveRule[] = [{ vectors: [[0, 1]], range: 1, hop: false, action: 'move' }]
    const onChange = renderControlled(moves)
    fireEvent.click(cellAt(0, 1))

    fireEvent.click(screen.getByRole('radio', { name: 'Capture' }))

    expect(onChange).toHaveBeenLastCalledWith([
      { vectors: [[0, 1]], range: 1, hop: false, action: 'capture' },
    ])
  })

  it('toggling hop patches the selected square', () => {
    const moves: MoveRule[] = [{ vectors: [[0, 1]], range: 1, hop: false, action: 'move' }]
    const onChange = renderControlled(moves)
    fireEvent.click(cellAt(0, 1))

    fireEvent.click(screen.getByLabelText(/Hop/))

    expect(onChange).toHaveBeenLastCalledWith([
      { vectors: [[0, 1]], range: 1, hop: true, action: 'move' },
    ])
  })

  it('toggling firstMove patches the selected square', () => {
    const moves: MoveRule[] = [{ vectors: [[0, 1]], range: 1, hop: false, action: 'move' }]
    const onChange = renderControlled(moves)
    fireEvent.click(cellAt(0, 1))

    fireEvent.click(screen.getByLabelText('First move only'))

    expect(onChange).toHaveBeenLastCalledWith([
      { vectors: [[0, 1]], range: 1, hop: false, action: 'move', condition: 'firstMove' },
    ])
  })

  it('extending an on-ray square slides it to the edge', () => {
    const moves: MoveRule[] = [{ vectors: [[0, 1]], range: 1, hop: false, action: 'move' }]
    const onChange = renderControlled(moves)
    fireEvent.click(cellAt(0, 1))

    fireEvent.click(screen.getByLabelText(/Extend to edge/))

    expect(onChange).toHaveBeenLastCalledWith([
      { vectors: [[0, 1]], range: 'infinite', hop: false, action: 'move' },
    ])
  })

  it('disables extend for an off-ray (knight-shaped) square', () => {
    const moves: MoveRule[] = [{ vectors: [[1, 2]], range: 1, hop: true, action: 'both' }]
    renderControlled(moves, '♞')
    fireEvent.click(cellAt(1, 2))

    expect(screen.getByLabelText(/Extend to edge/)).toBeDisabled()
    expect(screen.getByText(/straight-line squares only/)).toBeInTheDocument()
  })

  it('removing a selected square deletes it and clears the selection', () => {
    const moves: MoveRule[] = [{ vectors: [[0, 1]], range: 1, hop: false, action: 'move' }]
    const onChange = renderControlled(moves)
    fireEvent.click(cellAt(0, 1))

    fireEvent.click(screen.getByRole('button', { name: 'Remove' }))

    expect(onChange).toHaveBeenLastCalledWith([])
    expect(screen.getByText('No square selected.')).toBeInTheDocument()
  })

  it('warns when the underlying rules cannot be represented faithfully by the grid', () => {
    const advanced: MoveRule[] = [
      { vectors: [[0, 1]], range: 2, hop: false, action: 'move', condition: 'firstMove' },
    ]
    render(<MoveEditor glyph="♟" moves={advanced} onChange={vi.fn()} />)
    expect(screen.getByText(/uses advanced rules/)).toBeInTheDocument()
  })

  it('shows no warning for grid-representable rules', () => {
    const simple: MoveRule[] = [{ vectors: [[0, 1]], range: 1, hop: false, action: 'move' }]
    render(<MoveEditor glyph="♜" moves={simple} onChange={vi.fn()} />)
    expect(screen.queryByText(/uses advanced rules/)).not.toBeInTheDocument()
  })
})
