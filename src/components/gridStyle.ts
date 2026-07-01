import type { CSSProperties } from 'react'

// Board-shaped grids (Board, BoardEditor, PlacementEditor) all size cells the
// same way: equal rows/columns plus a --aspect custom property so CSS can fit
// the grid to its container without distorting square cells.
export const boardGridStyle = (width: number, height: number): CSSProperties =>
  ({
    '--aspect': `${width} / ${height}`,
    gridTemplateColumns: `repeat(${width}, 1fr)`,
    gridTemplateRows: `repeat(${height}, 1fr)`,
  }) as CSSProperties
