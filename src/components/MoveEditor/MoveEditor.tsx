import { useState } from 'react'
import classNames from 'classnames'
import type { MoveRule } from '~/hash/schema'
import {
  MOVE_RADIUS,
  cellKey,
  compileGrid,
  decompileMoves,
  isOnRay,
  parseKey,
  type CellAction,
  type EditorCell,
  type EditorGrid,
} from '~/ruleset/movement'
import styles from './MoveEditor.module.scss'

const ACTIONS: { id: CellAction; label: string }[] = [
  { id: 'move', label: 'Move' },
  { id: 'capture', label: 'Capture' },
  { id: 'both', label: 'Both' },
]

const OFFSETS = Array.from({ length: 2 * MOVE_RADIUS + 1 }, (_, i) => i - MOVE_RADIUS)

const newCell = (): EditorCell => ({
  action: 'move',
  hop: false,
  extend: false,
  firstMove: false,
})

type MoveEditorProps = {
  glyph: string
  moves: MoveRule[]
  onChange: (moves: MoveRule[]) => void
}

export const MoveEditor = ({ glyph, moves, onChange }: MoveEditorProps) => {
  const { grid, hasAdvanced } = decompileMoves(moves)
  const [selected, setSelected] = useState<string | undefined>(undefined)

  const selectedCell = selected ? grid.get(selected) : undefined

  const commit = (next: EditorGrid) => onChange(compileGrid(next))

  const handleCellClick = (dx: number, dy: number) => {
    if (dx === 0 && dy === 0) return
    const key = cellKey(dx, dy)
    setSelected(key)
    if (!grid.has(key)) {
      const next = new Map(grid)
      next.set(key, newCell())
      commit(next)
    }
  }

  const patchSelected = (changes: Partial<EditorCell>) => {
    if (!selected || !selectedCell) return
    const next = new Map(grid)
    next.set(selected, { ...selectedCell, ...changes })
    commit(next)
  }

  const removeSelected = () => {
    if (!selected) return
    const next = new Map(grid)
    next.delete(selected)
    commit(next)
    setSelected(undefined)
  }

  const selectedOnRay = selected ? isOnRay(...parseKey(selected)) : false

  return (
    <div className={styles.editor}>
      <p className={styles.hint}>Click a square to add or select a move.</p>

      <div className={styles.grid}>
        {[...OFFSETS].reverse().map((dy) =>
          OFFSETS.map((dx) => {
            const key = cellKey(dx, dy)
            const isCenter = dx === 0 && dy === 0
            const cell = grid.get(key)
            return (
              <button
                key={key}
                type="button"
                disabled={isCenter}
                onClick={() => handleCellClick(dx, dy)}
                className={classNames(styles.cell, {
                  [styles.center]: isCenter,
                  [styles.ray]: !isCenter && isOnRay(dx, dy),
                  [styles.selected]: key === selected,
                })}
              >
                {isCenter && <span className={styles.glyph}>{glyph}</span>}
                {cell && (
                  <span
                    className={classNames(styles.mark, {
                      [styles.move]: cell.action === 'move' || cell.action === 'both',
                      [styles.capture]:
                        cell.action === 'capture' || cell.action === 'both',
                    })}
                  >
                    {cell.hop && <em className={styles.badge}>H</em>}
                    {cell.firstMove && <em className={styles.badgeFirst}>1</em>}
                    {cell.extend && <em className={styles.badgeExtend}>∞</em>}
                  </span>
                )}
              </button>
            )
          }),
        )}
      </div>

      {selectedCell ? (
        <div className={styles.detail}>
          <div className={styles.detailHead}>
            <span>Selected square</span>
            <button type="button" className={styles.remove} onClick={removeSelected}>
              Remove
            </button>
          </div>

          <div className={styles.actions}>
            {ACTIONS.map(({ id, label }) => (
              <label key={id} className={styles.radio}>
                <input
                  type="radio"
                  name="cell-action"
                  checked={selectedCell.action === id}
                  onChange={() => patchSelected({ action: id })}
                />
                {label}
              </label>
            ))}
          </div>

          <label className={styles.check}>
            <input
              type="checkbox"
              checked={selectedCell.hop}
              onChange={(e) => patchSelected({ hop: e.target.checked })}
            />
            Hop (jump over blockers)
          </label>

          <label
            className={classNames(styles.check, { [styles.disabled]: !selectedOnRay })}
          >
            <input
              type="checkbox"
              disabled={!selectedOnRay}
              checked={selectedCell.extend}
              onChange={(e) => patchSelected({ extend: e.target.checked })}
            />
            Extend to edge {selectedOnRay ? '' : '(straight-line squares only)'}
          </label>

          <label className={styles.check}>
            <input
              type="checkbox"
              checked={selectedCell.firstMove}
              onChange={(e) => patchSelected({ firstMove: e.target.checked })}
            />
            First move only
          </label>
        </div>
      ) : (
        <p className={styles.empty}>No square selected.</p>
      )}

      {hasAdvanced && (
        <p className={styles.warning}>
          This piece uses advanced rules (long-range slides or first-move
          conditions). The grid shows an approximation — editing here will
          normalize them to single steps or edge-slides.
        </p>
      )}
    </div>
  )
}
