import { beforeEach, describe, expect, it } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { App } from './App'
import { toIndex } from '~/engine/board'
import { encodeRuleset } from '~/hash/encode'
import { blackhole } from '~/presets/blackhole'

beforeEach(() => {
  window.location.hash = ''
})

describe('App', () => {
  it('renders the board and side panel for the default (standard chess) ruleset', () => {
    render(<App />)
    expect(screen.getByRole('button', { name: 'Play' })).toBeInTheDocument()
    expect(screen.getByText('White to move')).toBeInTheDocument()
  })

  it('loads whatever ruleset is encoded in the URL hash on first render', () => {
    window.location.hash = encodeRuleset(blackhole)
    render(<App />)
    expect(screen.getByText('Nova to move')).toBeInTheDocument()
  })

  it('a move made on the board is reflected in the side panel turn indicator', () => {
    render(<App />)
    const squares = screen.getAllByRole('button').filter((b) => b.className.includes('_square_'))
    fireEvent.click(squares[toIndex(4, 1, 8)])
    fireEvent.click(squares[toIndex(4, 3, 8)])

    expect(screen.getByText('Black to move')).toBeInTheDocument()
  })

  it('editing the ruleset via the side panel updates the board', () => {
    render(<App />)
    fireEvent.change(screen.getByLabelText('Load preset'), { target: { value: 'blackhole' } })

    expect(screen.getByText('Nova to move')).toBeInTheDocument()
    expect(screen.getByText('Pulsar')).toBeInTheDocument()
  })
})
