import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { SortableList } from './SortableList'

type Item = { id: string; label: string }
const ITEMS: Item[] = [
  { id: 'a', label: 'Alpha' },
  { id: 'b', label: 'Beta' },
  { id: 'c', label: 'Gamma' },
]

describe('SortableList', () => {
  it('renders one row per item, in order, each with a drag handle', () => {
    render(
      <SortableList
        items={ITEMS}
        getId={(item) => item.id}
        onReorder={vi.fn()}
        renderItem={(item, _index, handle) => (
          <>
            {handle}
            <span>{item.label}</span>
          </>
        )}
      />,
    )

    expect(screen.getAllByLabelText('Drag to reorder')).toHaveLength(3)
    const labels = screen.getAllByText(/Alpha|Beta|Gamma/).map((el) => el.textContent)
    expect(labels).toEqual(['Alpha', 'Beta', 'Gamma'])
  })

  it('passes each item its real array index to renderItem', () => {
    render(
      <SortableList
        items={ITEMS}
        getId={(item) => item.id}
        onReorder={vi.fn()}
        renderItem={(item, index) => <span>{`${index}:${item.id}`}</span>}
      />,
    )

    expect(screen.getByText('0:a')).toBeInTheDocument()
    expect(screen.getByText('1:b')).toBeInTheDocument()
    expect(screen.getByText('2:c')).toBeInTheDocument()
  })
})
