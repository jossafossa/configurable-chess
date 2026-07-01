import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import type { Ruleset } from '~/hash/schema'
import { PlayerEditor } from './PlayerEditor'

const RULESET: Ruleset = {
  version: 1,
  board: { width: 3, height: 3, voids: [] },
  players: [
    { id: 'white', name: 'White', color: '#ffffff', facing: 0 },
    { id: 'black', name: 'Black', color: '#000000', facing: 180 },
  ],
  pieces: [],
  placement: [],
}

describe('PlayerEditor', () => {
  it('renders a row per player with their name and color', () => {
    render(<PlayerEditor ruleset={RULESET} onChange={vi.fn()} />)
    expect(screen.getByDisplayValue('White')).toBeInTheDocument()
    expect(screen.getByDisplayValue('Black')).toBeInTheDocument()
  })

  it('renaming a player patches only that player', () => {
    const onChange = vi.fn()
    render(<PlayerEditor ruleset={RULESET} onChange={onChange} />)

    fireEvent.change(screen.getByDisplayValue('Black'), { target: { value: 'Midnight' } })

    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({
        players: [RULESET.players[0], expect.objectContaining({ id: 'black', name: 'Midnight' })],
      }),
    )
  })

  it('changing facing updates that player only', () => {
    const onChange = vi.fn()
    render(<PlayerEditor ruleset={RULESET} onChange={onChange} />)

    const selects = screen.getAllByRole('combobox')
    fireEvent.change(selects[0], { target: { value: '90' } })

    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({
        players: [expect.objectContaining({ id: 'white', facing: 90 }), RULESET.players[1]],
      }),
    )
  })

  it('disables remove at the minimum of 2 players', () => {
    render(<PlayerEditor ruleset={RULESET} onChange={vi.fn()} />)
    expect(screen.getByLabelText('Remove White')).toBeDisabled()
    expect(screen.getByLabelText('Remove Black')).toBeDisabled()
  })

  it('removing a player (above the minimum) drops them', () => {
    const threePlayers: Ruleset = {
      ...RULESET,
      players: [...RULESET.players, { id: 'red', name: 'Red', color: '#ff0000', facing: 90 }],
    }
    const onChange = vi.fn()
    render(<PlayerEditor ruleset={threePlayers} onChange={onChange} />)

    fireEvent.click(screen.getByLabelText('Remove Red'))

    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({ players: [RULESET.players[0], RULESET.players[1]] }),
    )
  })

  it('disables add at the maximum of 4 players', () => {
    const fourPlayers: Ruleset = {
      ...RULESET,
      players: [
        ...RULESET.players,
        { id: 'red', name: 'Red', color: '#f00', facing: 90 },
        { id: 'blue', name: 'Blue', color: '#00f', facing: 270 },
      ],
    }
    render(<PlayerEditor ruleset={fourPlayers} onChange={vi.fn()} />)
    expect(screen.getByRole('button', { name: '+ Add player' })).toBeDisabled()
  })

  it('adding a player appends one', () => {
    const onChange = vi.fn()
    render(<PlayerEditor ruleset={RULESET} onChange={onChange} />)

    fireEvent.click(screen.getByRole('button', { name: '+ Add player' }))

    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({ players: expect.arrayContaining([expect.objectContaining({ name: 'Red' })]) }),
    )
  })
})
